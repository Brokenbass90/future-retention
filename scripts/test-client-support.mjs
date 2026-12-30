// Совместимость кода с почтовыми клиентами: офлайн (caniemail) + разбор Mailgun Code Analysis.
import assert from "node:assert/strict";
import fs from "node:fs";
import { clientSupport, formatClientSupport, clientLabel, clientCatalog } from "../src/client-support.js";
import { normalizeAnalysis, createMockInspect } from "../src/inbox-test.js";

// Опасная вёрстка ловится, с уровнями.
{
  const r = clientSupport('<html><body><div style="display:flex;gap:8px"><img src="a.webp"><div style="position:absolute;background-image:url(a.png)"></div></div></body></html>');
  const by = Object.fromEntries(r.features.map((f) => [f.title, f]));
  assert.equal(by["gap, column-gap, row-gap"].level, "error", "gap не работает в крупном клиенте");
  assert.equal(by["display:flex"].level, "warn", "flex — только Outlook Windows");
  assert.ok(by["display:flex"].outlookWindows);
  assert.ok(by["webP image format"]);
  assert.ok(r.features.every((f) => f.line), "у каждой фичи есть строка");
  assert.match(formatClientSupport(r), /🔴 gap/);
}
// Обычное письмо из базы: безвредное не кричит.
{
  const html = fs.readFileSync(new URL("./fixtures/client-support-mail.html", import.meta.url), "utf8");
  const r = clientSupport(html);
  assert.equal(r.errors, 0, formatClientSupport(r));
  const target = r.features.find((f) => f.title === "target attribute");
  assert.equal(target?.level, "info", "target Gmail просто игнорирует");
  assert.equal(r.features.find((f) => f.title === "position")?.level, "info", "position: relative — без вреда");
}
assert.equal(clientLabel("outlook.windows"), "Outlook Windows");
assert.equal(clientLabel("gmail.desktop-webmail"), "Gmail веб");
assert.equal(clientSupport("").features.length, 0);

// Mailgun Code Analysis → понятный вид.
{
  const a = normalizeAnalysis("t1", {
    meta: { status: "Completed" },
    items: { features: [
      { slug: "css-gap", name: "gap", category: "css", notes_lookup: { 1: "Only in flex" }, instances: [{ id: "i1", line: 12, column: 3 }],
        support: { n: [{ id: "v1" }, { id: "v2" }], a: [{ id: "v3", notes: [1] }], y: [{ id: "v4" }] } },
    ] },
  }, { variants: { v1: { client: "outlook", platform: "windows", version: "2019" }, v2: { client: "outlook", platform: "windows", version: "2021" }, v3: { client: "gmail", platform: "android", version: "1" }, v4: { client: "apple-mail", platform: "ios", version: "17" } }, clients: { outlook: { name: "Outlook" }, gmail: "Gmail" } });
  assert.equal(a.finished, true);
  assert.deepEqual(a.features[0].none, ["Outlook · windows"], "версии одного клиента сводятся");
  assert.deepEqual(a.features[0].partial, ["Gmail · android"]);
  assert.deepEqual(a.features[0].lines, [12]);
  assert.equal(a.features[0].notes[0], "Only in flex");
}
// Подставной провайдер — для окна без ключа.
{
  const m = createMockInspect();
  const id = await m.analyzeCreate('<div style="display:flex"></div>');
  await new Promise((r) => setTimeout(r, 1600));
  const a = await m.analyzeResult(id);
  assert.equal(a.finished, true);
  assert.equal(a.features[0].name, "display:flex");
}
// Выключенные клиенты не проверяются.
{
  const h = '<div style="display:flex;gap:4px"></div>';
  const all = clientSupport(h);
  const r = clientSupport(h, { exclude: ["yahoo.desktop-webmail", "outlook.windows", "outlook.windows-mail"] });
  assert.equal(all.errors, 1);
  assert.equal(r.errors, 0, "gap без Yahoo — уже не 🔴");
  assert.match(r.summary, /45 почтовых клиентов \(выключено 3\)/);
  assert.equal(clientSupport(h, { exclude: clientCatalog().map((c) => c.id) }).summary, "все клиенты выключены");
}
console.log("test-client-support: ok");
