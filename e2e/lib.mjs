// Общие помощники e2e: копия студии на свободном порту, браузер, мастер, пакет.
// Студия всегда поднимается КОПИЕЙ во временной папке: база писем, SQLite и
// превью рабочей папки не меняются. Порт 3001 не используется никогда.
import { spawn } from "node:child_process";
import { cpSync, constants, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set([".git", "node_modules", "tmp", "tmp_exec_probe", "Copy", "Claude outputs", "tests", ".env", ".env.local", ".retkit"]);

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => (port === 3001 ? freePort().then(resolve, reject) : resolve(port)));
    });
  });
}

/** Копия студии во временной папке + её сервер. */
export async function startStudio({ verbose = false } = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "retkit-e2e-"));
  for (const name of readdirSync(root)) {
    if (SKIP.has(name)) continue;
    cpSync(path.join(root, name), path.join(dir, name), { recursive: true, mode: constants.COPYFILE_FICLONE });
  }
  symlinkSync(path.join(root, "node_modules"), path.join(dir, "node_modules"), "dir");
  const port = await freePort();
  const env = { ...process.env, PORT: String(port), RETKIT_AUTO_PREVIEWS: "0" };
  // Ключи человека в тестах не нужны: ни одного платного или внешнего вызова.
  for (const key of ["OPENAI_API_KEY", "DEEPL_API_KEY", "FIGMA_API_TOKEN", "MAILGUN_API_KEY", "APP_AUTH_USER", "APP_AUTH_PASSWORD"]) delete env[key];
  const child = spawn(process.execPath, ["server.js"], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  const keep = (d) => { log = (log + d).slice(-20000); if (verbose) process.stderr.write(d); };
  child.stdout.on("data", keep);
  child.stderr.on("data", keep);
  const base = `http://localhost:${port}`;
  const stop = async () => {
    if (child.exitCode === null) { child.kill(); await new Promise((r) => { child.once("exit", r); setTimeout(r, 3000); }); }
    rmSync(dir, { recursive: true, force: true });
  };
  for (let i = 0; i < 120; i += 1) {
    if (child.exitCode !== null) { await stop(); throw new Error(`студия не запустилась:\n${log}`); }
    try { if ((await fetch(`${base}/constructor`)).ok) return { base, dir, stop, log: () => log }; } catch { /* ещё стартует */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  await stop();
  throw new Error(`студия не ответила за 30 с:\n${log}`);
}

export async function launchBrowser() {
  const candidates = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
  const executablePath = candidates.find((file) => existsSync(file) && statSync(file).isFile());
  return chromium.launch({ headless: true, ...(executablePath ? { executablePath } : { channel: "chrome" }) });
}

const CDN = ["cdnjs.cloudflare.com", "cdn.jsdelivr.net", "unpkg.com"];
/** Чистый браузерный профиль + вкладка. Ошибки страницы копятся в page.errors. */
export async function newPage(browser) {
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 }, acceptDownloads: true });
  // Только своя студия: шрифты и картинки из сети результат не меняют, а ждать их — минуты.
  // Исключение — CDN с редактором кода: вкладка «Код» берёт CodeMirror оттуда.
  await context.route((url) => !["localhost", "127.0.0.1", ...CDN].includes(url.hostname), (route) => route.abort());
  const page = await context.newPage();
  page.errors = [];
  page.dialogs = [];
  let cdnDown = false;
  page.on("requestfailed", (r) => { if (CDN.includes(new URL(r.url()).hostname)) cdnDown = true; });
  // Без интернета CodeMirror не загрузится — это не ошибка студии; всё остальное — ошибка.
  page.on("pageerror", (e) => { if (!(cdnDown && /CodeMirror is not defined/.test(e.message))) page.errors.push(e.message); });
  page.on("dialog", (d) => { page.dialogs.push(d.message()); d.accept().catch(() => {}); });
  return page;
}

export async function openConstructor(page, base) {
  await page.goto(`${base}/constructor`);
  await page.waitForFunction(() => typeof state !== "undefined" && state.library.length > 50 && window.RetKitConstructorLocales);
}

/** Ждём, пока превью соберётся по последнему холсту. */
export async function settle(page) {
  await page.waitForTimeout(80);
  await page.waitForFunction(() => !/ожидание|сборка…/.test(document.getElementById("livePreviewStatus").textContent), null, { timeout: 30_000 });
}

/** Мастер системного письма: заголовок, приветствие, абзац, подсветка, кнопка, футер. */
export async function buildMaster(page, blocks = ["sys-logo", "sys-title", "sys-subtitle", "sys-text", "sys-callout", "sys-button", "sys-footer"]) {
  await page.evaluate((ids) => {
    RetkitKit.setKit("system");
    state.canvas = [];
    for (const id of ids) addToCanvas(blockById(id), { quiet: true });
    document.getElementById("mailName").value = "master-system";
    const button = state.canvas.find((e) => e.blockId === "sys-button");
    if (button) button.slots.href = "https://iqbroker.com/multi-links?afftrack=mail_master&retrack=master";
    renderCanvas(); renderInspector(); scheduleLivePreview(0);
  }, blocks);
  await settle(page);
}

/** Папка с папками из репозитория → [{ path, name, text }], как её отдаёт браузер. */
export function readPack(rel) {
  const dir = path.join(root, rel);
  const out = [];
  for (const mail of readdirSync(dir)) {
    if (!statSync(path.join(dir, mail)).isDirectory()) continue;
    for (const f of readdirSync(path.join(dir, mail))) out.push({ path: `${path.basename(rel)}/${mail}/${f}`, name: f, text: readFileSync(path.join(dir, mail, f), "utf8") });
  }
  return out;
}
/** { "welcome/en": "Subject: …" } → файлы пакета. */
export function pack(map) {
  return Object.entries(map).map(([key, text]) => { const file = /\.(txt|json)$/.test(key) ? key : `${key}.txt`; return { path: `pack/${file}`, name: file.split("/").pop(), text }; });
}
export async function dropPack(page, files) {
  await page.evaluate((list) => RetKitConstructorLocales.importDropped(list), files);
  await settle(page);
}
export const txt = (subject, ...blocks) => `Subject: ${subject}\n\n${blocks.map((b) => `{{${b}}}`).join("\n\n")}\n`;
/** Пакет, как он сохранён в этом браузере (то, что останется после F5), плюс живое «не встали». */
export const batchState = (page) => page.evaluate(() => {
  const b = JSON.parse(localStorage.getItem("retkit-constructor-batch-v1") || "null");
  return b && { current: b.current, ns: b.ns, items: b.items.map((it, i) => ({ title: it.title, slug: it.slug, problems: RetKitConstructorLocales.batch.items[i].problems, notes: it.notes, order: it.data.order, locales: it.data.locales, subjects: it.data.subjects, qa: it.qa, unplaced: RetKitConstructorLocales.unplaced(i), blocks: (i === b.current ? state.canvas : it.canvas).map((e) => e.blockId) })) };
});
