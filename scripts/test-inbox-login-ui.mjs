// Окно «Инбокс-тесты» в режиме «вход в свой Mailgun» (расширение даёт window.RetKitMailgun).
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { parseHTML } from "linkedom";

const { window, document } = parseHTML("<!doctype html><html><body></body></html>");
const calls = [];
const clients = [
  { name: "Gmail App Pixel 6", os: "Android 12" }, { name: "Gmail App Pixel 6", os: "Android 12 (Dark Mode)" },
  { name: "Gmail App iPhone 16", os: "iOS 18" }, { name: "Outlook App iPhone 13", os: "iOS 17" },
];
const key = (c) => `${c.name}|${c.os}`.toLowerCase();
window.RetKitMailgun = {
  version: 1, clientKey: key,
  pickDefaults: (cs) => cs.slice(0, 3).map(key),
  status: async (on) => { calls.push("status"); on?.({ state: "need_login" }); return { quota: { left: 90, overage: 0.15 }, clients }; },
  run: async (job, on) => { calls.push(["run", job.clients.length, job.html]); on?.({ state: "rendering" }); return { shots: job.clients.map((c) => ({ ...c, data: "data:image/jpeg;base64,AAA" })), testUrl: "https://app.mailgun.com/inspect/email-testing/test-results/X", quota: { left: 87 } }; },
  login() {},
};
const ctx = { window, document, setTimeout, clearTimeout, fetch: async () => ({ ok: false, json: async () => ({}) }), localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, confirm: () => true, URL };
ctx.window.document = document;
vm.runInNewContext(fs.readFileSync(new URL("../public/inbox-test.js", import.meta.url), "utf8"), Object.assign(window, { document, setTimeout, clearTimeout }));
window.RetKitInboxTest.open({ title: "mail-x", getLocales: async () => [{ code: "en", subject: "Hi", html: "<p>EN</p>" }, { code: "de", subject: "Hallo", html: "<p>DE</p>" }], current: "en" });
await new Promise((r) => setTimeout(r, 300));
const root = document.getElementById("retkit-inbox");
const text = () => root.textContent;
assert.ok(calls.includes("status"), "проверка входа вызвана");
assert.match(text(), /Превью: осталось 90/);
// Попап «Превью заканчиваются» (осталось < 100)
assert.match(document.body.textContent, /Превью заканчиваются/);
[...document.querySelectorAll("button")].find((b) => b.textContent === "Понятно").click();
assert.match(text(), /Будет потрачено превью: 3 \(1 лок\. × 3 клиент\.\)/);
assert.match(text(), /Светлая тема/); assert.match(text(), /Тёмная тема/);
[...root.querySelectorAll("button")].find((b) => /Запустить тест/.test(b.textContent)).click();
await new Promise((r) => setTimeout(r, 300));
assert.deepEqual(calls[1], ["run", 3, "<p>EN</p>"]);
assert.equal(root.querySelectorAll('img[src^="data:image/jpeg"]').length, 3, "скриншоты в окне");
assert.match(text(), /Превью: осталось 87/);
assert.match(text(), /открыть в Mailgun/);
console.log("test-inbox-login-ui: ok");
