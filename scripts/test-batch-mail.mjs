// Пакетная сборка писем по эталону: разбор папок, план, сборка, проверки.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseBatchFiles, parseLocaleText, localeFromFile, mailSlug, masterInfo, planBatch, runBatch, formatBatch, subjectFromTxt,
} from "../src/batch-mail.js";

// Разбор файлов.
assert.equal(localeFromFile("EN_us.txt"), "en_US");
assert.equal(localeFromFile("pt-BR.json"), "pt_BR");
assert.equal(localeFromFile("readme.txt"), "");
assert.equal(mailSlug("Password Reset"), "password-reset");
assert.equal(subjectFromTxt("Subject: Reset your password\n{{Title: not a subject}}"), "Reset your password");
const t = parseLocaleText("en.txt", "Subject: Hi\n\n{{Reset your password}}\n\n{{Tap the button}}\n{{Reset}}");
assert.deepEqual(t, { blocks: ["Reset your password", "Tap the button", "Reset"], subject: "Hi" });
const j = parseLocaleText("es.json", JSON.stringify({ subject: "Hola", block_01: "b", block_00: "a" }));
assert.deepEqual(j, { blocks: ["a", "b"], subject: "Hola" });

const files = [
  { path: "pack/Password Reset/en.txt", text: "Subject: Reset your password\n{{Reset your password}}\n{{Tap the button below to set a new password.}}\n{{Reset password}}" },
  { path: "pack/Password Reset/es.txt", text: "Asunto: Restablece tu contraseña\n{{Restablece tu contraseña}}\n{{Pulsa el botón para crear una nueva contraseña.}}\n{{Restablecer}}" },
  { path: "pack/Email Confirm/en.txt", text: "Subject: Confirm your email\n{{Confirm your email}}\n{{Tap the button below to confirm your email address.}}\n{{Confirm email}}" },
  { path: "pack/Email Confirm/notes.md", text: "ignore" },
  { path: "pack/Broken/en.txt", text: "Subject: Broken\n{{Only one block}}" },
];
const parsed = parseBatchFiles(files);
assert.deepEqual(parsed.items.map((i) => i.slug), ["broken", "email-confirm", "password-reset"]);

// Песочница: эталон с одним своим namespace и футером.
const root = mkdtempSync(path.join(tmpdir(), "batch-mail-"));
mkdirSync(path.join(root, "data"), { recursive: true });
writeFileSync(path.join(root, "data", "builtin-namespaces.json"), JSON.stringify({ namespaces: [{ name: "footer_upload", builtin: true }] }));
const tpl = path.join(root, "email-base", "X_Test", "mail-master", "app", "templates");
mkdirSync(path.join(tpl, "blocks"), { recursive: true });
writeFileSync(path.join(tpl, "index.pug"), "include blocks/header.pug\np.f ${{ footer_upload.block_00 }}$\n");
writeFileSync(path.join(tpl, "blocks", "header.pug"), "h1 ${{ master.block_00 }}$\np ${{ master.block_01 }}$\na.btn ${{master.block_02}}$\n");
mkdirSync(path.join(root, "email-base", "vendor", "data", "en"), { recursive: true });

const info = masterInfo(root, "X_Test", "master");
assert.equal(info.namespace, "master");
assert.equal(info.blockCount, 3);

const plan = planBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: ["en", "es"], items: parsed.items });
const byName = Object.fromEntries(plan.items.map((p) => [p.slug, p]));
assert.equal(byName["password-reset"].status, "ready");
assert.equal(byName["email-confirm"].status, "needs_translation");
assert.deepEqual(byName["email-confirm"].missingLocales, ["es"]);
assert.equal(byName.broken.status, "blocked");
assert.match(byName.broken.problems.join(" "), /блоков 1, в эталоне 3/);
assert.throws(() => planBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: [], items: parsed.items }), /локалей/);

// Сборка: подставляем тексты так же, как build-mail (плейсхолдер → vendor/data/<локаль>/<ns>.json).
const built = [];
const fakeBuild = async ({ brand, mail, locales }) => {
  built.push(`${mail}:${locales.join(",")}`);
  const base = path.join(root, "email-base");
  const src = readFileSync(path.join(base, brand, `mail-${mail}`, "app", "templates", "blocks", "header.pug"), "utf8");
  for (const l of locales) {
    const html = src.replace(/\$\{\{\s*([\w-]+)\.(block_\d+)\s*\}\}\$/g, (m, ns, key) => {
      try { return JSON.parse(readFileSync(path.join(base, "vendor", "data", l, `${ns}.json`), "utf8"))[key] ?? m; } catch { return m; }
    }).replace(/^h1 (.*)$/m, "<h1>$1</h1>").replace(/^p (.*)$/m, "<p>$1</p>").replace(/^a\.btn (.*)$/m, '<a href="https://x.com">$1</a>');
    const out = path.join(base, "dist", brand, `mail-${mail}`, l);
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, "index.html"), `<html><body>${html}</body></html>`);
  }
};
const result = await runBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: ["en", "es"], items: parsed.items, build: fakeBuild });
assert.deepEqual(built.sort(), ["email-confirm:en", "password-reset:en,es"]);
const reset = result.results.find((r) => r.slug === "password-reset");
assert.equal(reset.built, true);
assert.equal(reset.review.verdict, "green", JSON.stringify(reset.review));
// namespace эталона заменён на свой, тексты лежат в vendor/data.
const header = readFileSync(path.join(root, "email-base", "X_Test", "mail-password-reset", "app", "templates", "blocks", "header.pug"), "utf8");
assert.match(header, /password_reset\.block_00/);
assert.doesNotMatch(header, /master\./);
assert.match(readFileSync(path.join(root, "email-base", "X_Test", "mail-password-reset", "app", "templates", "index.pug"), "utf8"), /footer_upload\.block_00/);
const esJson = JSON.parse(readFileSync(path.join(root, "email-base", "vendor", "data", "es", "password_reset.json"), "utf8"));
assert.equal(esJson.subject, "Restablece tu contraseña");
assert.equal(esJson.block_02, "Restablecer");
assert.equal(result.results.find((r) => r.slug === "broken").built, false);
assert.match(formatBatch(result), /собрано 2\/3/);

// Повторный запуск без overwrite — конфликт, с overwrite — пересборка.
const again = planBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: ["en", "es"], items: parsed.items });
assert.equal(again.items.find((p) => p.slug === "password-reset").status, "blocked");
const over = planBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: ["en", "es"], items: parsed.items, overwrite: true });
assert.equal(over.items.find((p) => p.slug === "password-reset").status, "ready");
const rerun = await runBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: ["en", "es"], items: parsed.items.filter((i) => i.slug === "password-reset"), overwrite: true, build: fakeBuild });
assert.equal(rerun.results[0].review.verdict, "green");
assert.ok(existsSync(path.join(root, "email-base", "dist", "X_Test", "mail-password-reset", "es", "index.html")));

// Ошибка в тексте перевода видна в карточке.
const bad = parseBatchFiles([
  { path: "p/Promo/en.txt", text: "Subject: Gold +1.2%\n{{Gold rose 1.2%}}\n{{Price $2,345.60 today.}}\n{{Trade}}" },
  { path: "p/Promo/es.txt", text: "Asunto: Oro +1,5%\n{{El oro subió 1,5%}}\n{{Precio 2345,6 $ hoy.}}\n{{Operar}}" },
]);
const badRun = await runBatch({ repoRoot: root, brand: "X_Test", master: "master", locales: ["en", "es"], items: bad.items, build: fakeBuild });
assert.equal(badRun.results[0].review.verdict, "red");
assert.match(formatBatch(badRun), /числа не как в en/);

console.log("test-batch-mail: ok");
