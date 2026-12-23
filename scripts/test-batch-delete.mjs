// Удаление: письмо уходит в корзину вместе со своими локалями; общий набор остаётся.
// Пакет в конструкторе: удалить всё одной кнопкой, убрать одно письмо, сводка для агента.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { trashMail } from "../src/mail-store.js";

const root = mkdtempSync(path.join(tmpdir(), "batch-del-"));
const base = path.join(root, "email-base");
const mk = (brand, mail, pug) => {
  const dir = path.join(base, brand, `mail-${mail}`, "app", "templates");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.pug"), pug);
};
mk("X_T", "welcome", "p ${{ welcome.block_00 }}$\np ${{ shared.block_00 }}$\np ${{ footer_upload.block_00 }}$\n");
mk("X_T", "other", "p ${{ shared.block_01 }}$\n");
for (const loc of ["en", "es"]) {
  mkdirSync(path.join(base, "vendor", "data", loc), { recursive: true });
  for (const ns of ["welcome", "shared", "footer_upload"]) writeFileSync(path.join(base, "vendor", "data", loc, `${ns}.json`), "{}");
}
const r = await trashMail(root, { brand: "X_T", mail: "welcome" });
assert.deepEqual(r.locales.sort(), ["en/welcome", "es/welcome"]);
assert.ok(!existsSync(path.join(base, "vendor", "data", "en", "welcome.json")), "свой набор ушёл");
assert.ok(existsSync(path.join(base, "vendor", "data", "en", "shared.json")), "общий набор (нужен mail-other) остался");
assert.ok(existsSync(path.join(base, "vendor", "data", "en", "footer_upload.json")), "футер не трогаем");
assert.ok(existsSync(path.join(r.trashDest + "__locales", "es", "welcome.json")), "локали лежат в корзине рядом с письмом");
assert.ok(!existsSync(path.join(base, "X_T", "mail-welcome")));

// Конструктор.
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document = { querySelector: () => null, getElementById: () => null };
await import("../public/locale-lint-data.js");
await import("../public/locale-lint.js");
await import("../public/text-quality.js");
await import("../public/batch-layout.js");
await import("../public/constructor-locales.js");
const api = globalThis.RetKitConstructorLocales;
const L = globalThis.RetKitBatchLayout;
const master = [
  { uid: 1, blockId: "sys-title", slots: { text: "Заголовок" } },
  { uid: 2, blockId: "sys-subtitle", slots: { text: "Здравствуйте!" } },
  { uid: 3, blockId: "sys-text", slots: { text: "Абзац" } },
  { uid: 4, blockId: "sys-text", slots: { text: "Абзац 2" } },
  { uid: 5, blockId: "sys-button", slots: { label: "Перейти" } },
];
let canvas = JSON.parse(JSON.stringify(master));
let uid = 100;
let mailName = "master-system";
api.mount({
  toast: () => {}, stats: () => ({ bound: 0, plain: 0 }), mailName: () => mailName, boundNamespace: () => "",
  getCanvas: () => JSON.parse(JSON.stringify(canvas)), setCanvas: (c) => { canvas = JSON.parse(JSON.stringify(c)); },
  layout: (m, blocks, labels, ns) => L.layout({ canvas: m, blocks, labels, ns, nextUid: () => uid++ }),
  onBatchSwitch: (item) => { if (item?.slug) mailName = item.slug; },
});
const dir = "batch-samples/system-5";
const files = [];
for (const mail of readdirSync(dir)) for (const f of readdirSync(path.join(dir, mail))) files.push({ path: `system-5/${mail}/${f}`, name: f, text: readFileSync(path.join(dir, mail, f), "utf8") });
await api.importDropped(files);
assert.equal(api.batch.items.length, 5);

// Сводка для агента.
const rep = api.batchReport();
assert.equal(rep.items.length, 5);
assert.equal(rep.items[0].open, true);
assert.match(rep.items[0].texts[0], /^block_00 \[title\]: Deposit received/);
assert.match(rep.items[0].texts[4], /\[button\]: View history/);
assert.ok(rep.items.every((it) => /es ✓/.test(it.localeLint) || /✓/.test(it.localeLint)), rep.items.map((i) => i.localeLint).join(" | "));
assert.equal(rep.items[3].subjects.es, "Bienvenido a IQ Broker");

// Убрать одно письмо (открытое) — открывается соседнее.
api.removeItem(0);
assert.equal(api.batch.items.length, 4);
assert.equal(api.batch.items[api.batch.current].slug, "email-confirmed");
assert.equal(mailName, "email-confirmed");
// Убрать не открытое.
api.removeItem(2);
assert.deepEqual(api.batch.items.map((i) => i.slug), ["email-confirmed", "password-changed", "withdrawal-completed"]);

// Удалить пакет: письма и локали ушли, мастер на холсте.
api.deleteBatch();
assert.equal(api.batch, null);
assert.equal(api.data, null);
assert.equal(canvas[0].slots.text, "Заголовок");
assert.equal(mailName, "master-system");
assert.equal(store.get("retkit-constructor-batch-v1"), undefined);
console.log("test-batch-delete: ok");
