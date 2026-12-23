/**
 * src/routes/batch-mail-routes.js — пакетная сборка писем по эталону (src/batch-mail.js).
 *
 *   POST /api/batch-mail/plan   { brand, master, locales, files | items, overwrite } → план без записи
 *   POST /api/batch-mail/run    { … то же … }                                         → { job }
 *   GET  /api/batch-mail/job?id=                                                      → прогресс / итог
 *   GET  /api/batch-mail/html?brand=&mail=&locale=                                     → собранный HTML (превью, ZIP, UCC)
 *
 * Сборка двадцати писем идёт дольше 30 секунд, которые даёт Heroku на запрос,
 * поэтому run отвечает сразу номером задачи, а итог забирается по job.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseBatchFiles, planBatch, runBatch, formatBatch } from "../batch-mail.js";
import { mailPaths, trashMail, mailStoreStatus } from "../mail-store.js";

const JOBS = new Map();
const KEEP_MS = 60 * 60 * 1000;
let running = false;

function itemsFrom(body) {
  if (Array.isArray(body?.items) && body.items.length) {
    // Агент присылает уже разобранное: [{ name, locales: { en: { subject, blocks[] } } }]
    return { items: body.items.map((it) => ({ name: String(it?.name || ""), slug: it?.slug, locales: it?.locales || {}, problems: [] })), loose: [] };
  }
  return parseBatchFiles(Array.isArray(body?.files) ? body.files.slice(0, 2000) : []);
}

export function registerBatchMailRoutes(router, { repoRoot, sendJson, readRequestBody, isReadOnly = () => false, nodeBinary, buildEnv }) {
  const emailBaseDir = path.join(repoRoot, "email-base");

  const build = ({ brand, mail, locales }) => new Promise((resolve, reject) => {
    const args = ["tools/build-mail.js", "--category", brand, "--mail", mail, "--pretty"];
    if (locales?.length) args.push("--locales", locales.join(","));
    const child = spawn(nodeBinary(), args, { cwd: emailBaseDir, stdio: ["ignore", "pipe", "pipe"], env: buildEnv() });
    let err = "";
    child.stderr.on("data", (d) => { err += d.toString(); });
    child.on("close", (code) => (code === 0 ? resolve({ stderr: err }) : reject(new Error(err.trim().split("\n").pop() || `сборка: код ${code}`))));
    child.on("error", reject);
  });

  router.post("/api/batch-mail/plan", async (request, response) => {
    try {
      const body = await readRequestBody(request);
      const { items, loose } = itemsFrom(body);
      if (!items.length) { sendJson(response, 400, { ok: false, error: "нет писем: нужна папка, где внутри папки писем с файлами локалей (en.txt, es.txt…)" }); return; }
      const plan = planBatch({ repoRoot, brand: body?.brand, master: body?.master, locales: body?.locales, items, overwrite: body?.overwrite === true });
      sendJson(response, 200, { ok: true, plan, loose, report: formatBatch(plan), items: body?.withItems ? items : undefined });
    } catch (error) {
      sendJson(response, 400, { ok: false, error: error.message });
    }
  });

  router.post("/api/batch-mail/run", async (request, response) => {
    try {
      if (isReadOnly()) { sendJson(response, 403, { ok: false, error: "студия в режиме только чтения" }); return; }
      if (running) { sendJson(response, 409, { ok: false, error: "уже собирается другой пакет — дождитесь его" }); return; }
      const body = await readRequestBody(request);
      const { items } = itemsFrom(body);
      if (!items.length) { sendJson(response, 400, { ok: false, error: "нет писем" }); return; }
      // План до старта: эталон и локали проверяются сразу, а не через минуту в задаче.
      planBatch({ repoRoot, brand: body?.brand, master: body?.master, locales: body?.locales, items, overwrite: body?.overwrite === true });
      const id = `batch-${Date.now().toString(36)}`;
      const job = { id, startedAt: Date.now(), done: false, progress: { index: 0, total: items.length, stage: "старт" }, result: null, error: null };
      JOBS.set(id, job);
      for (const [key, value] of JOBS) if (value.done && Date.now() - value.startedAt > KEEP_MS) JOBS.delete(key);
      running = true;
      runBatch({
        repoRoot, brand: body.brand, master: body.master, locales: body.locales, items,
        overwrite: body?.overwrite === true, actor: request.retkitActor || null, readOnly: isReadOnly(),
        build, onProgress: (p) => { job.progress = p; },
      }).then((result) => { job.result = result; }).catch((error) => { job.error = error.message; })
        .finally(() => { job.done = true; running = false; });
      sendJson(response, 200, { ok: true, job: id, total: items.length });
    } catch (error) {
      running = false;
      sendJson(response, 400, { ok: false, error: error.message });
    }
  });

  router.get("/api/batch-mail/job", (request, response) => {
    const id = new URL(request.url, "http://studio").searchParams.get("id") || "";
    const job = JOBS.get(id);
    if (!job) { sendJson(response, 404, { ok: false, error: "такой задачи нет (или она старше часа)" }); return; }
    if (!job.done) { sendJson(response, 200, { ok: true, done: false, progress: job.progress }); return; }
    if (job.error) { sendJson(response, 200, { ok: false, done: true, error: job.error }); return; }
    sendJson(response, 200, { ok: true, done: true, result: job.result, report: formatBatch(job.result) });
  });

  /** Удалить собранные письма пакета: письма и их локали уходят в корзину (email-base/_trash). */
  router.post("/api/batch-mail/delete", async (request, response) => {
    try {
      if (isReadOnly()) { sendJson(response, 403, { ok: false, error: "студия в режиме только чтения" }); return; }
      const body = await readRequestBody(request);
      const mails = (Array.isArray(body?.mails) ? body.mails : []).map(String).filter(Boolean).slice(0, 200);
      if (!mails.length) { sendJson(response, 400, { ok: false, error: "нет писем" }); return; }
      const results = [];
      for (const mail of mails) {
        try {
          const r = await trashMail(repoRoot, { brand: body?.brand, mail, actor: request.retkitActor || null, readOnly: isReadOnly() });
          results.push({ mail, ok: true, locales: r.locales?.length || 0 });
        } catch (error) {
          results.push({ mail, ok: false, error: error.message, status: mailStoreStatus(error) });
        }
      }
      sendJson(response, 200, { ok: results.every((r) => r.ok), results });
    } catch (error) {
      sendJson(response, 400, { ok: false, error: error.message });
    }
  });

  router.get("/api/batch-mail/html", async (request, response) => {
    try {
      const q = new URL(request.url, "http://studio").searchParams;
      const locale = String(q.get("locale") || "");
      if (!/^[a-z]{2}(?:_[A-Za-z]{2,4})?$/.test(locale)) { sendJson(response, 400, { ok: false, error: "locale?" }); return; }
      const paths = mailPaths(repoRoot, q.get("brand"), q.get("mail"));
      const pretty = path.join(paths.distRoot, locale, "index.pretty.html");
      const file = existsSync(pretty) && q.get("pretty") !== "0" ? pretty : path.join(paths.distRoot, locale, "index.html");
      if (!existsSync(file)) { sendJson(response, 404, { ok: false, error: "не собрано" }); return; }
      const html = await readFile(file, "utf8");
      let subject = "";
      try {
        const nsJson = JSON.parse(await readFile(path.join(paths.base, "vendor", "data", locale, `${paths.shortName.replace(/-/g, "_")}.json`), "utf8"));
        subject = String(nsJson.subject || "");
      } catch { /* темы может не быть */ }
      sendJson(response, 200, { ok: true, mail: paths.mail, locale, subject, html });
    } catch (error) {
      sendJson(response, 400, { ok: false, error: error.message });
    }
  });
}
