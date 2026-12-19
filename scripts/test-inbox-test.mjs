// Инбокс-тесты (Mailgun Inspect): клиент API, разбор результатов, лимит превью, ручки, окно студии.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createMailgunInspect, normalizeTest, createSpendGuard, inboxConfig, createMockInspect } from "../src/inbox-test.js";
import { createRouter } from "../src/router.js";
import { registerInboxRoutes } from "../src/routes/inbox-routes.js";

// 1. Клиент Mailgun: адрес региона, basicAuth api:<ключ>, тело создания теста.
{
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    const ok = (data) => ({ status: 200, text: async () => JSON.stringify(data) });
    if (url.endsWith("/v1/preview/tests/clients")) return ok({ clients: { ol16: { id: "ol16", client: "Outlook 2016", os: "Windows", category: "Application", default: true }, gm: { id: "gm", client: "Gmail App Pixel 4", os: "Android", category: "Mobile", default: false } } });
    if (url.endsWith("/v2/preview/tests") && opts.method === "POST") return ok({ id: "T1", warnings: [] });
    if (url.endsWith("/v2/preview/tests/T1")) return ok({ subject: "S", date: 1765700000, completed: ["ol16"], processing: ["gm"], bounced: [] });
    if (url.endsWith("/v1/preview/tests/T1/results")) return ok({ ol16: { id: "ol16", displayname: "Outlook 2016", os: "Windows", category: "Application", screenshots: { default: "https://x.s3.amazonaws.com/full.png" }, thumbnail: "https://x.s3.amazonaws.com/t.png", status: "Complete", statusdetails: {} } });
    if (url.endsWith("/v2/preview/tests")) return ok({ items: [{ id: "T1", subject: "S", date: 1765700000 }] });
    return { status: 404, text: async () => "{}" };
  };
  const mg = createMailgunInspect({ apiKey: "key-123", region: "eu", fetchImpl });
  const clients = await mg.clients();
  assert.equal(calls[0].url, "https://api.eu.mailgun.net/v1/preview/tests/clients");
  assert.equal(calls[0].opts.headers.Authorization, `Basic ${Buffer.from("api:key-123").toString("base64")}`);
  assert.deepEqual(clients.map((c) => [c.id, c.isDefault]), [["ol16", true], ["gm", false]]);
  const t = await mg.createTest({ subject: "Hi", html: "<p>x</p>", clients: ["ol16", "gm"] });
  assert.equal(t.id, "T1");
  assert.deepEqual(JSON.parse(calls[1].opts.body), { subject: "Hi", html: "<p>x</p>", charset: "utf-8", clients: ["ol16", "gm"] });
  const r = await mg.test("T1");
  assert.equal(r.total, 2); assert.equal(r.done, 1); assert.equal(r.finished, false);
  assert.equal(r.shots.find((s) => s.client === "ol16").full, "https://x.s3.amazonaws.com/full.png");
  assert.equal(r.shots.find((s) => s.client === "gm").status, "processing");
  assert.equal((await mg.list())[0].date, 1765700000 * 1000);
  // 401 — понятная ошибка про ключ и регион.
  const bad = createMailgunInspect({ apiKey: "x", fetchImpl: async () => ({ status: 401, text: async () => '{"Reason":"Unauthorized"}' }) });
  await assert.rejects(bad.clients(), /ключ.*регион/);
  assert.throws(() => createMailgunInspect({ apiKey: "" }), /MAILGUN_API_KEY/);
}

// 2. Разбор: bounced, порядок, «готово» только когда все клиенты завершены.
{
  const r = normalizeTest("X", { completed: ["a"], bounced: ["b"] }, { a: { id: "a", displayname: "A", status: "Complete", thumbnail: "t" } });
  assert.equal(r.finished, true);
  assert.equal(r.shots.find((s) => s.client === "b").status, "bounced");
}

// 3. Лимит превью за сутки.
{
  const g = createSpendGuard(10);
  g.take(6);
  assert.throws(() => g.take(5), /осталось 4 из 10/);
  assert.equal(g.status().left, 4);
}

// 4. Конфиг: без ключа — не подключено; ключ только на сервере.
assert.equal(inboxConfig({}).configured, false);
assert.equal(inboxConfig({ MAILGUN_API_KEY: "k", MAILGUN_REGION: "EU" }).region, "eu");

// 5. Ручки на подставном провайдере: статус → клиенты → тест → скриншоты; лимит; пустой HTML.
{
  const router = createRouter({ name: "t" });
  const sent = [];
  const sendJson = (res, status, data) => { res.status = status; res.data = data; sent.push(data); };
  let body = null;
  registerInboxRoutes(router, { sendJson, readRequestBody: async () => body, env: { INBOX_TEST_MOCK: "1", INBOX_TEST_DAILY_LIMIT: "5" } });
  const call = async (method, url, b) => { body = b; const res = {}; await router.dispatch({ method, url }, res); return res; };
  let res = await call("GET", "/api/inbox/status");
  assert.equal(res.data.configured, true); assert.equal(res.data.provider, "mock"); assert.equal(res.data.spend.left, 5);
  res = await call("GET", "/api/inbox/clients");
  const defaults = res.data.clients.filter((c) => c.isDefault).map((c) => c.id);
  assert.ok(defaults.length >= 3);
  res = await call("POST", "/api/inbox/tests", { subject: "S", html: "", clients: defaults });
  assert.equal(res.status, 400);
  res = await call("POST", "/api/inbox/tests", { subject: "S", html: "<p>x</p>", clients: defaults.slice(0, 3), label: "mail EN" });
  assert.equal(res.status, 200); assert.equal(res.data.spend.left, 2);
  const id = res.data.id;
  res = await call("POST", "/api/inbox/tests", { subject: "S", html: "<p>x</p>", clients: defaults.slice(0, 3) });
  assert.equal(res.status, 429, "лимит превью не даёт потратить больше");
  res = await call("GET", `/api/inbox/tests/${id}`);
  assert.equal(res.data.test.total, 3);
  assert.equal(res.data.test.finished, false, "сначала рендерится");
  res = await call("GET", "/api/inbox/tests/../../etc");
  assert.equal(res.status, 400);
  res = await call("GET", "/api/inbox/shot?u=https://evil.example.com/x.png");
  assert.equal(res.status, 400, "прокси скриншотов — только хосты Mailgun/хранилищ");
  // Только чтение — тест не создаётся.
  const r2 = createRouter({ name: "ro" });
  registerInboxRoutes(r2, { sendJson, readRequestBody: async () => ({ subject: "S", html: "<p>x</p>", clients: ["a"] }), env: { INBOX_TEST_MOCK: "1" }, isReadOnly: () => true });
  const ro = {}; await r2.dispatch({ method: "POST", url: "/api/inbox/tests" }, ro);
  assert.equal(ro.status, 403);
}

// 5б. У каждого свой Mailgun: ключ из заголовка (браузер человека) — свой клиент, свой лимит; без ключа — «подключите».
{
  const router = createRouter({ name: "own" });
  const seen = [];
  const fetchImpl = async (url, opts) => { seen.push({ url, auth: opts.headers.Authorization }); return { status: 200, text: async () => JSON.stringify(url.endsWith("/clients") ? { clients: { a: { id: "a", client: "A", default: true } } } : { id: "T9" }) }; };
  const sendJson = (res, status, data) => { res.status = status; res.data = data; };
  let body = null;
  registerInboxRoutes(router, { sendJson, readRequestBody: async () => body, env: { INBOX_TEST_DAILY_LIMIT: "3" }, fetchImpl });
  const call = async (method, url, headers = {}, b) => { body = b; const res = {}; await router.dispatch({ method, url, headers }, res); return res; };
  let res = await call("GET", "/api/inbox/status");
  assert.equal(res.data.configured, false); assert.equal(res.data.account, "none");
  const alice = { "x-mailgun-key": "alice-key", "x-mailgun-region": "eu" };
  const bob = { "x-mailgun-key": "bob-key" };
  res = await call("GET", "/api/inbox/status", alice);
  assert.equal(res.data.account, "own"); assert.equal(res.data.region, "eu");
  res = await call("GET", "/api/inbox/clients", alice);
  assert.equal(seen[0].url, "https://api.eu.mailgun.net/v1/preview/tests/clients");
  assert.equal(seen[0].auth, `Basic ${Buffer.from("api:alice-key").toString("base64")}`);
  res = await call("POST", "/api/inbox/tests", alice, { subject: "S", html: "<p>x</p>", clients: ["a", "b", "c"] });
  assert.equal(res.data.spend.left, 0, "лимит Алисы исчерпан");
  res = await call("POST", "/api/inbox/tests", bob, { subject: "S", html: "<p>x</p>", clients: ["a"] });
  assert.equal(res.status, 200, "у Боба свой лимит");
  assert.equal(seen.at(-1).auth, `Basic ${Buffer.from("api:bob-key").toString("base64")}`);
  assert.equal(seen.at(-1).url, "https://api.mailgun.net/v2/preview/tests");
}

// 6. Студия: пункт меню, модуль подключён до workbench.js, ключ не уходит в браузер.
{
  const html = fs.readFileSync(new URL("../public/workbench.html", import.meta.url), "utf8");
  assert.match(html, /id="inboxTestBtn"/);
  assert.ok(html.indexOf('/inbox-test.js') < html.indexOf('/workbench.js'));
  const ui = fs.readFileSync(new URL("../public/inbox-test.js", import.meta.url), "utf8");
  assert.doesNotMatch(ui, /MAILGUN_API_KEY|fetch\([^)]*api\.mailgun\.net/, "в браузере нет общего ключа и прямых вызовов Mailgun");
  assert.match(ui, /'X-Mailgun-Key': a\.key/, "свой ключ — заголовком");
  assert.doesNotMatch(ui, /shot\?u=[^`]*key/i, "ключ не попадает в адрес");
  assert.match(ui, /root\.RetKitInboxTest = \{ open \}/);
  const server = fs.readFileSync(new URL("../server.js", import.meta.url), "utf8");
  assert.match(server, /registerInboxRoutes\(studioRouter/);
}
console.log("✓ inbox tests: Mailgun Inspect клиент, разбор, лимит превью, ручки, окно студии");
