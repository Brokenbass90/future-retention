// Окно инбокс-теста в расширениях: режимы плейсхолдеров (UCC) и локали «по требованию» (MoEngage).
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { parseHTML } from "linkedom";

const { window, document } = parseHTML("<!doctype html><html><head></head><body></body></html>");
const runs = [];
const clients = [{ id: "c1", name: "Gmail App iPhone 16", os: "iOS 26" }];
window.RetKitMailgun = {
  version: 1, extVersion: "0.27.0", clientKey: (c) => c.id, pickDefaults: (cs) => cs.map((c) => c.id),
  cached: () => null,
  status: async () => ({ quota: { left: 500 }, clients }),
  run: async (job) => { runs.push(job); return { shots: [{ name: "Gmail App iPhone 16", os: "iOS 26", data: "data:image/jpeg;base64,AA" }], testUrl: "https://app.mailgun.com/x", quota: { left: 499 } }; },
};
vm.runInNewContext(fs.readFileSync(new URL("../public/inbox-test.js", import.meta.url), "utf8"), Object.assign(window, { document, setTimeout, clearTimeout, setInterval, clearInterval }));
const asked = [];
let loaded = 0;
window.RetKitInboxTest.open({
  title: "ucc-mail", current: "en", loginOnly: true, mode: "filled",
  modes: [{ id: "filled", label: "Тестовые данные" }, { id: "empty", label: "Пустые" }, { id: "raw", label: "Как в коде" }],
  getLocales: async (mode) => { asked.push(mode); return [
    { code: "en", subject: `S-${mode}`, html: `<p>${mode}</p>` },
    { code: "de", subject: "", load: async () => { loaded += 1; return { html: "<p>de</p>", subject: "DE" }; } },
  ]; },
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(300);
const root = document.getElementById("retkit-inbox");
const click = (re) => [...root.querySelectorAll("button")].find((b) => re.test(b.textContent)).click();
assert.deepEqual(asked, ["filled"]);
assert.match(root.textContent, /Плейсхолдеры/);
assert.doesNotMatch(root.textContent, /Через API-ключ/, "в расширении нет пути с ключом");
click(/^Как в коде$/); await wait(100);
assert.deepEqual(asked, ["filled", "raw"]);
click(/^DE$/); await wait(50);
click(/Запустить тест/); await wait(600);
assert.equal(runs.length, 2);
assert.equal(runs.find((r) => /EN/.test(r.name)).html, "<p>raw</p>", "режим «как в коде» ушёл в Mailgun");
assert.equal(runs.find((r) => /DE/.test(r.name)).html, "<p>de</p>", "локаль прочитана по требованию");
assert.equal(loaded, 1);
assert.match(root.textContent, /Как в коде/);
console.log("test-inbox-modes-ui: ok");
