// Студия + НАСТОЯЩЕЕ собранное расширение RetKit UCC Export в двух вкладках «UCC INT».
// Поддельные только сам сайт UCC (его API — в памяти) и функции Tampermonkey.
// Расширение: E2E_EXT=<путь к retkit-ucc-export.user.js> или соседняя папка ../retkit/retkit-moengage.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { buildMaster, dropPack, openConstructor, readPack, root } from "../lib.mjs";

const SCRIPT = process.env.E2E_EXT || path.join(root, "../retkit/retkit-moengage/dist/retkit-ucc-export.user.js");
const HOST = "https://ucc.int.iqoption.com";
const DLG = "#uccCreateDlg";

function fakeUcc() {
  const db = new Map([[10, { id: 10, name: "donor", brand_id: 1, company_id: null, microservice_name: "retention", email_category_id: 1, email_sender_id: 1, status_id: 3, email_preset_id: null, locales: [] }]]);
  const LOC = { en: 1, ar: 2, es: 3, fr: 4, id: 5, pt: 6, de: 7, ru: 8, it: 9, th: 10, vi: 11 };
  const codeOf = (id) => Object.keys(LOC).find((k) => LOC[k] === id);
  let next = 200; const writes = [];
  const rows = (list) => list.map((l) => ({ id: next++, locale_id: l.locale_id, locale: { short_name: codeOf(l.locale_id) }, subject: "", html_body: "" }));
  return { db, writes, answer(method, url, body) {
    const p = url.pathname;
    if (method !== "GET") writes.push([method, p, body]);
    if (p === "/api/init") return { brands: [{ id: 1, name: "IQ Option" }], companies: [], microservices: [{ Name: "retention", Title: "Retention" }], locales: Object.entries(LOC).map(([short_name, id]) => ({ id, short_name })) };
    if (p === "/api/email/categories") return [{ id: 1, name: "System" }];
    if (p.startsWith("/api/email/senders")) return [{ id: 1, email: "noreply@iqoption.com", name: "IQ Option", brand_id: 1 }];
    if (p === "/api/email/presets") return [];
    if (p === "/api/email/templates") return { data: url.searchParams.get("page") === "1" ? [...db.values()] : [] };
    let m = p.match(/^\/api\/email\/templates\/(\d+)$/);
    if (m && db.has(Number(m[1]))) return db.get(Number(m[1]));
    m = p.match(/^\/api\/email\/templates\/(\d+)\/copy$/);
    if (m) { const id = next++; db.set(id, { id, status_id: 1, ...body, locales: rows(body.locales) }); return { id }; }
    m = p.match(/^\/api\/email\/templates\/(\d+)\/locales$/);
    if (m) { db.get(Number(m[1])).locales.push(...rows(body)); return {}; }
    m = p.match(/^\/api\/email\/templates\/(\d+)\/locales\/(\d+)$/);
    if (m) { Object.assign(db.get(Number(m[1])).locales.find((l) => l.id === Number(m[2])), body); return {}; }
    return null;
  } };
}

/** Общее для всех вкладок хранилище и сеть Tampermonkey. */
async function tampermonkey(context, link) {
  const store = { "retkit.direct.link": link };
  const pages = new Set();
  await context.exposeBinding("__gmSet", ({ page }, k, v) => {
    if (v === undefined) delete store[k]; else store[k] = v;
    for (const p of pages) if (p !== page && !p.isClosed()) p.evaluate(([key, value]) => window.__gmRemote?.(key, value), [k, v]).catch(() => {});
  });
  await context.exposeBinding("__gmXhr", async (_, o) => {
    try { const r = await fetch(o.url, { method: o.method, headers: o.headers, body: o.data, signal: AbortSignal.timeout(o.timeout || 30000) }); return { status: r.status, responseText: await r.text() }; } catch { return null; }
  });
  return async (page) => {
    pages.add(page);
    await page.addInitScript((seed) => {
      const mem = seed; const on = [];
      window.unsafeWindow = window;
      window.GM_getValue = (k, d) => (k in mem ? mem[k] : d);
      window.GM_setValue = (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); window.__gmSet(k, mem[k]); };
      window.GM_deleteValue = (k) => { delete mem[k]; window.__gmSet(k); };
      window.GM_listValues = () => Object.keys(mem);
      window.GM_addValueChangeListener = (k, fn) => on.push([k, fn]);
      window.GM_xmlhttpRequest = (o) => { window.__gmXhr({ url: o.url, method: o.method, headers: o.headers, data: o.data, timeout: o.timeout }).then((r) => (r ? o.onload?.(r) : o.onerror?.())); };
      window.__gmRemote = (k, v) => { if (v === undefined) delete mem[k]; else mem[k] = v; for (const [key, fn] of on) if (key === k) fn(k, null, v, true); };
    }, JSON.parse(JSON.stringify(store)));
    await page.addInitScript({ content: `addEventListener("DOMContentLoaded", () => { ${readFileSync(SCRIPT, "utf8")}\n });` });
  };
}

async function open({ page, base }) {
  const context = page.context();
  await openConstructor(page, base);
  await buildMaster(page);
  await dropPack(page, readPack("batch-samples/system-5").filter((f) => /welcome|password/.test(f.path)));
  const { url } = await page.evaluate(() => fetch("/api/mcp/link").then((r) => r.json()));
  const link = { origin: base, key: url.match(/\/mcp\/([0-9a-f]{48})/)[1], at: Date.now() };
  const ucc = fakeUcc();
  await context.route(`${HOST}/**`, async (route) => {
    const r = route.request(); const u = new URL(r.url());
    if (!u.pathname.startsWith("/api/")) return route.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><title>UCC</title><body><h1>Email templates</h1></body>" });
    const out = ucc.answer(r.method(), u, r.postData() ? JSON.parse(r.postData()) : undefined);
    return route.fulfill({ status: out ? 200 : 404, contentType: "application/json", body: JSON.stringify(out || { error: "nf" }) });
  });
  const install = await tampermonkey(context, link);
  const tab = async () => { const p = await context.newPage(); p.errors = []; p.on("pageerror", (e) => p.errors.push(e.message)); await install(p); await p.goto(`${HOST}/email-templates`); return p; };
  const start = async () => {
    await page.bringToFront();
    await page.click("#exportMenuBtn"); await page.click("#uccCreateBtn");
    await page.waitForFunction(() => /noreply@iqoption/.test(document.querySelector('#uccCreateDlg [data-combo="email_sender_id"]')?.textContent || ""), null, { timeout: 45_000 });
    await page.click(`${DLG} [data-combo="microservice_name"]`); await page.fill(`${DLG} .pop input`, "reten"); await page.press(`${DLG} .pop input`, "Enter");
    await page.click(`${DLG} [data-a=check]`);
    await page.waitForSelector(`${DLG} [data-a=create]:not([disabled])`, { timeout: 45_000 });
  };
  return { ucc, tab, start };
}
const YES = "#retkit-ucc-create button:has-text('Создать в INT')";
const skip = () => { if (existsSync(SCRIPT)) return false; console.log(`      пропущено: нет ${SCRIPT}`); return true; };

export default {
  "настоящее расширение: окно в обеих вкладках UCC, подтвердили во второй → письма созданы": async (t) => {
    if (skip()) return;
    const { page } = t;
    const { ucc, tab, start } = await open(t);
    const one = await tab(); const two = await tab();
    await page.waitForTimeout(1500);
    await start();
    assert.equal(ucc.writes.length, 0);
    await page.click(`${DLG} [data-a=create]`);
    await Promise.all([one, two].map((p) => p.waitForSelector(YES, { timeout: 30_000 })));
    if (process.env.E2E_SHOT) await two.screenshot({ path: process.env.E2E_SHOT });
    await page.waitForSelector(`${DLG} >> text=UCC получил письма`, { timeout: 10_000 });
    assert.equal(ucc.writes.length, 0, "до подтверждения в UCC ничего не пишется");
    await two.click(YES);
    await page.waitForSelector(`${DLG} >> text=Готово: 2 из 2`, { timeout: 45_000 });
    assert.equal(await one.$("#retkit-ucc-create"), null, "окно закрылось везде");
    const made = [...ucc.db.values()].filter((x) => x.id !== 10);
    assert.deepEqual(made.map((x) => [x.name, x.microservice_name, x.status_id, x.locales.length]), [["password-changed", "retention", 1, 3], ["welcome", "retention", 1, 3]]);
    assert.ok(made.every((x) => x.locales.every((l) => l.subject && /<html/i.test(l.html_body))));
    assert.deepEqual([...one.errors, ...two.errors], []);
  },

  "настоящее расширение: вкладку UCC обновили прямо перед «Создать» — команда не теряется": async (t) => {
    if (skip()) return;
    const { page } = t;
    const { ucc, tab, start } = await open(t);
    const one = await tab();
    await page.waitForTimeout(1500);
    await start();
    await one.reload();
    await page.bringToFront();
    await page.click(`${DLG} [data-a=create]`);
    await one.waitForSelector(YES, { timeout: 45_000 });
    await one.click("#retkit-ucc-create button:has-text('Отмена')");
    await page.waitForSelector(`${DLG} >> text=В UCC ничего не изменилось`, { timeout: 20_000 });
    assert.equal(ucc.writes.length, 0);
  },
};
