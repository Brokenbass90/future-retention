// Пакет писем в конструкторе: папка с папками → вкладки писем на одном мастере.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document = { querySelector: () => null, getElementById: () => null };
await import("../public/constructor-locales.js");
const api = globalThis.RetKitConstructorLocales;

// Мастер: 5 текстов на холсте (тайтл, приветствие, 2 абзаца, кнопка) + ссылка (не текст).
const canvas = [
  { slots: { title: "Заголовок письма", greeting: "Привет", p1: "Первый абзац", p2: "Второй абзац", btn: "Перейти", href: "https://x.com" } },
];
const slotKinds = { title: "text", greeting: "text", p1: "richtext", p2: "text", btn: "text", href: "url" };
const textSlots = () => canvas.flatMap((entry) => Object.keys(entry.slots).map((id) => ({ entry, slot: { id }, value: entry.slots[id], kind: slotKinds[id], group: "content" })));
let mailName = "master-system";
const toasts = [];
api.mount({
  toast: (t) => toasts.push(t),
  stats: () => api.bindingStats(textSlots()),
  mailName: () => mailName,
  boundNamespace: () => "",
  bindInOrder: (ns, count) => {
    const c = textSlots().filter((i) => ["text", "richtext"].includes(i.kind) && /\p{L}/u.test(i.value));
    if (c.length !== count) return { bound: 0, candidates: c.length };
    c.forEach((i, n) => { i.entry.slots[i.slot.id] = "${{ " + ns + ".block_" + String(n).padStart(2, "0") + " }}$"; });
    return { bound: c.length, candidates: c.length };
  },
  onBatchSwitch: (item) => { mailName = item.slug; },
});

// Пакет из настоящих тестовых папок.
const root = "batch-samples/system-5";
const files = [];
for (const mail of readdirSync(root)) for (const f of readdirSync(path.join(root, mail))) files.push({ path: `system-5/${mail}/${f}`, name: f, text: readFileSync(path.join(root, mail, f), "utf8") });
await api.importDropped(files);

const b = api.batch;
assert.equal(b.items.length, 5);
assert.equal(b.ns, "batch");
assert.equal(b.master, "master-system");
assert.deepEqual(b.items.map((i) => i.slug), ["deposit-received", "email-confirmed", "password-changed", "welcome", "withdrawal-completed"]);
assert.ok(b.items.every((i) => !i.problems.length), JSON.stringify(b.items.map((i) => i.problems)));
assert.equal(canvas[0].slots.title, "${{ batch.block_00 }}$");
assert.equal(canvas[0].slots.btn, "${{ batch.block_04 }}$");
assert.equal(canvas[0].slots.href, "https://x.com");
assert.equal(mailName, "deposit-received");
assert.match(toasts.at(-1), /Пакет: писем 5, локалей 3\. Тексты мастера привязаны по порядку: 5/);

const blocks = [{ uid: 1, slots: { ...canvas[0].slots } }];
const kindOf = (_u, id) => slotKinds[id];
assert.equal(api.localizeBlocks(blocks, "es", kindOf)[0].slots.title, "Depósito recibido");
assert.equal(api.data.subjects.pt, "Recebemos seu depósito");

api.switchItem(3);
assert.equal(mailName, "welcome");
assert.equal(api.localizeBlocks(blocks, "en", kindOf)[0].slots.btn, "Open platform");
assert.equal(api.localizeBlocks(blocks, "pt", kindOf)[0].slots.title, "Bem-vindo a bordo");
assert.equal(api.data.subjects.es, "Bienvenido a IQ Broker");

// Правка темы остаётся у своего письма.
api.setSubject("en", "Welcome, trader");
api.switchItem(0);
assert.equal(api.data.subjects.en, "Your deposit has been received");
api.switchItem(3);
assert.equal(api.data.subjects.en, "Welcome, trader");

// Пакет переживает перезагрузку страницы (localStorage).
assert.ok(store.get("retkit-constructor-batch-v1"));

// Письма с разным числом блоков — норма (раскладка по ролям, scripts/test-batch-layout.mjs).
await api.importDropped([
  ...files.filter((f) => f.path.includes("/welcome/")),
  { path: "x/short/en.txt", name: "en.txt", text: "Subject: S\n{{a}}\n{{b}}" },
]);
const short = api.batch.items.find((i) => i.slug === "short");
assert.ok(!short.problems.some((p) => /разное число блоков/.test(p)));
assert.equal(api.batch.ns, "batch", "холст уже привязан — тот же namespace");

// Одна папка — обычный набор локалей, пакет закрывается.
await api.importDropped(files.filter((f) => f.path.includes("/welcome/")));
assert.equal(api.batch, null);
assert.equal(api.data.order.join(","), "en,es,pt");

api.closeBatch();
console.log("test-constructor-batch: ok");
