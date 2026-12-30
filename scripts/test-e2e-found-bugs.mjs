// Юнит-проверки багов, найденных браузерным набором (npm run e2e): быстрые, идут в npm test.
import assert from "node:assert/strict";
import { mailSlug, parseBatchFiles, subjectFromTxt } from "../src/batch-mail.js";
import { createPreviewBuildKey } from "../src/preview-build-coordinator.js";
import { uccItems, uccLocaleCode } from "../src/routes/agent-routes.js";

// Локаль — не код: обычные слова let, var, function, import не отвергаются.
const { validate } = await (async () => {
  const module = { exports: {} };
  const { readFileSync } = await import("node:fs");
  new Function("module", readFileSync(new URL("../public/locale-validator.js", import.meta.url), "utf8"))(module);
  return module.exports;
})();
for (const text of ["{{Please let us know.}}", "{{Hesabınızda para var.}}", "{{The function is ready}}", "{{Import your data, const rates}}", "{{A => B}}", "Text\n{{Note: a; b}}"]) {
  assert.equal(validate(text, "en.txt").ok, true, text);
}
for (const text of ["const a = 1; // {{x}}", "function go() { return 1 } {{x}}", "import x from 'y'; {{x}}", "list.map((a) => { a }) {{x}}", ".a { color: red; } {{x}}"]) {
  assert.equal(validate(text, "en.txt").ok, false, text);
}

// Имена писем и тема серверного пакета.
assert.equal(mailSlug("Depósito recibido"), "deposito-recibido");
assert.equal(mailSlug("Депозит получен"), "depozit-poluchen");
assert.equal(mailSlug("Password Reset"), "password-reset");
assert.equal(subjectFromTxt("Title: {{Hi}}\nButton: {{Go}}"), "", "подпись блока — не тема");
assert.equal(subjectFromTxt("Preheader: {{Hi}}\nSubject: Real one\n{{A}}"), "Real one");
assert.equal(parseBatchFiles([{ path: "x/a/en.txt", text: "Title: {{Hi}}" }]).items[0].locales.en.subject, "");

// Другая метка кампании — другая сборка (не из кэша).
const key = (campaign) => createPreviewBuildKey({ blocks: [{ id: "a" }], campaign });
assert.notEqual(key("spring"), key(""));
assert.equal(key(""), createPreviewBuildKey({ blocks: [{ id: "a" }] }));

// Мост UCC: коды локалей, имена, несобранный текст.
assert.deepEqual(["zh", "sv", "nb", "pt_BR", "en"].map(uccLocaleCode), ["cn", "se", "no", "pt", "en"]);
const loc = (code, html = "<p>ok</p>") => ({ code, subject: "S", html });
const good = uccItems([{ slug: "a", locales: [loc("en"), loc("zh")] }], { prefix: "t-" });
assert.deepEqual(good.items.map((i) => [i.name, i.locales.map((l) => l.code).join()]), [["t-a", "en,cn"]]);
assert.deepEqual(good.blockers, []);
assert.match(uccItems([{ slug: "a", locales: [loc("pt", "<p>${{ batch.block_03 }}$</p>")] }]).blockers[0], /a\/pt: нет текста для \$\{\{ batch\.block_03 \}\}\$/);
assert.equal(uccItems([{ slug: "a", locales: [loc("en", "<p>{{embedded.company_address}}</p>")] }]).blockers.length, 0, "переменные UCC — не ошибка");
assert.match(uccItems([{ slug: "a", locales: [] }, { slug: "b", locales: [] }], { names: { a: "x", b: "x" } }).blockers[0], /под одним именем/);
assert.deepEqual(uccItems([{ slug: "a", locales: [{ ...loc("en"), subject: " " }] }]).blockers, ["a/en: нет темы"], "без темы осталась бы тема образца");
console.log("✓ баги, найденные e2e: валидатор локалей, имена писем, тема, метка кампании, мост UCC");
