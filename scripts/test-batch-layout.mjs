// Пакет в конструкторе: тексты писем раскладываются по ролям в копию мастера.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document = { querySelector: () => null, getElementById: () => null };
await import("../public/batch-layout.js");
await import("../public/constructor-locales.js");
const L = globalThis.RetKitBatchLayout;
const api = globalThis.RetKitConstructorLocales;

// Мастер как в студии: лого, заголовок, приветствие, абзац, картинка, абзац, подсветка, кнопка, футер.
const master = [
  { uid: 1, blockId: "sys-outer", parentUid: null, slotId: "root", slots: { preheader: "" } },
  { uid: 2, blockId: "sys-section", parentUid: 1, slotId: "content", slots: {} },
  { uid: 3, blockId: "sys-logo", parentUid: 2, slotId: "content", slots: { alt: "IQ Option" } },
  { uid: 4, blockId: "sys-title", parentUid: 2, slotId: "content", slots: { text: "Заголовок письма" } },
  { uid: 5, blockId: "sys-subtitle", parentUid: 2, slotId: "content", slots: { text: "Здравствуйте!" } },
  { uid: 6, blockId: "sys-text", parentUid: 2, slotId: "content", slots: { text: "Первый абзац" } },
  { uid: 7, blockId: "sys-image", parentUid: 2, slotId: "content", slots: { alt: "Картинка" } },
  { uid: 8, blockId: "sys-text", parentUid: 2, slotId: "content", slots: { text: "Второй абзац" } },
  { uid: 9, blockId: "sys-callout", parentUid: 2, slotId: "content", slots: { text: "Подсветка" } },
  { uid: 10, blockId: "sys-button", parentUid: 2, slotId: "content", slots: { label: "Перейти", href: "#" } },
  { uid: 11, blockId: "sys-footer", parentUid: 1, slotId: "content", slots: { company_address: "${{ footer_upload.block_00 }}$" } },
];
let uid = 100;
const nextUid = () => uid++;
const shape = (canvas) => canvas.filter((e) => !/outer|section|logo|footer|image/.test(e.blockId))
  .map((e) => `${e.blockId.replace("sys-", "")}:${String(e.slots.text || e.slots.label || "").replace(/\$\{\{ batch\.block_(\d+) \}\}\$/, "#$1")}`).join(" ");

// Роли по смыслу.
assert.deepEqual(L.guessRoles(["Deposit received", "Dear Trader,", "We got it.", "See history.", "View history"]), ["title", "greeting", "text", "text", "button"]);
assert.deepEqual(L.guessRoles(["Bienvenido", "Estimado trader:", "Tu cuenta.", "Abrir plataforma"]), ["title", "greeting", "text", "button"]);
assert.deepEqual(L.guessRoles(["Hi there,", "Text one.", "Text two."]), ["greeting", "text", "text"]);
// Подписи в txt.
assert.deepEqual(L.rolesFromTxt("Subject: S\nTitle: {{T}}\n{{Dear,}}\nHighlight: {{H}}\nКнопка: {{Go}}"), ["title", "", "highlight", "button"]);

// 5 текстов: подсветка убрана, 2 абзаца на месте.
let r = L.layout({ canvas: master, blocks: ["Deposit received", "Dear Trader,", "A.", "B.", "View history"], ns: "batch", nextUid });
assert.equal(shape(r.canvas), "title:#00 subtitle:#01 text:#02 text:#03 button:#04");
assert.deepEqual(r.warnings, []);
// 4 абзаца: блок абзаца скопирован дважды.
r = L.layout({ canvas: master, blocks: ["T", "Dear Trader,", "1.", "2.", "3.", "4.", "Go"], ns: "batch", nextUid });
assert.equal(shape(r.canvas), "title:#00 subtitle:#01 text:#02 text:#03 text:#04 text:#05 button:#06");
assert.equal(new Set(r.canvas.map((e) => e.uid)).size, r.canvas.length, "у копий свои uid");
// Без приветствия и с одним абзацем.
r = L.layout({ canvas: master, blocks: ["Welcome", "Your account is ready.", "Open platform"], ns: "batch", nextUid });
assert.equal(shape(r.canvas), "title:#00 text:#01 button:#02");
// Подсветка по подписи.
r = L.layout({ canvas: master, blocks: ["T", "Dear,", "a.", "Важно", "Go"], labels: ["title", "", "text", "highlight", "button"], ns: "batch", nextUid });
assert.equal(shape(r.canvas), "title:#00 subtitle:#01 text:#02 callout:#03 button:#04");
// Роли, которой нет в мастере, — предупреждение.
r = L.layout({ canvas: master.filter((e) => e.blockId !== "sys-callout"), blocks: ["T", "a.", "Важно", "Go"], labels: ["", "", "highlight", ""], ns: "batch", nextUid });
assert.match(r.warnings.join(" "), /нет места для «highlight»/);
// Футер и мастер не тронуты.
assert.equal(r.canvas.find((e) => e.blockId === "sys-footer").slots.company_address, "${{ footer_upload.block_00 }}$");
assert.equal(master[5].slots.text, "Первый абзац");

// Пакет в конструкторе: у каждого письма своя копия мастера.
let canvas = JSON.parse(JSON.stringify(master));
let mailName = "master-system";
api.mount({
  toast: () => {}, stats: () => ({ bound: 0, plain: 0 }), mailName: () => mailName,
  boundNamespace: () => "",
  getCanvas: () => JSON.parse(JSON.stringify(canvas)),
  setCanvas: (c) => { canvas = JSON.parse(JSON.stringify(c)); },
  layout: (m, blocks, labels, ns) => L.layout({ canvas: m, blocks, labels, ns, nextUid }),
  onBatchSwitch: (item) => { if (item?.slug) mailName = item.slug; },
});
const root = "batch-samples/system-5";
const files = [];
for (const mail of readdirSync(root)) for (const f of readdirSync(path.join(root, mail))) files.push({ path: `system-5/${mail}/${f}`, name: f, text: readFileSync(path.join(root, mail, f), "utf8") });
// Одно письмо в пакете — с тремя абзацами.
const extra = { path: "system-5/long-one/en.txt", name: "en.txt", text: "Subject: Long\n{{Long title}}\n{{Dear Trader,}}\n{{One.}}\n{{Two.}}\n{{Three.}}\n{{Go now}}" };
await api.importDropped([...files, extra]);
assert.equal(api.batch.ns, "batch");
assert.equal(api.batch.items.length, 6);
assert.equal(shape(canvas), "title:#00 subtitle:#01 text:#02 text:#03 button:#04"); // deposit-received
api.switchItem(api.batch.items.findIndex((i) => i.slug === "long-one"));
assert.equal(shape(canvas), "title:#00 subtitle:#01 text:#02 text:#03 text:#04 button:#05");
// Правка холста письма остаётся у этого письма.
canvas.find((e) => e.blockId === "sys-button").slots.href = "https://iqoption.com/long";
api.switchItem(0);
assert.notEqual(canvas.find((e) => e.blockId === "sys-button").slots.href, "https://iqoption.com/long");
api.switchItem(api.batch.items.findIndex((i) => i.slug === "long-one"));
assert.equal(canvas.find((e) => e.blockId === "sys-button").slots.href, "https://iqoption.com/long");
// Закрыли пакет — на холсте снова мастер.
api.closeBatch();
assert.equal(canvas.find((e) => e.blockId === "sys-title").slots.text, "Заголовок письма");
assert.equal(mailName, "master-system");
console.log("test-batch-layout: ok");

// Трекинг ссылок: afftrack=mail_<письмо>, retrack=<письмо>.
{
  const u = "https://api.iqoption.com/v1/multi-links/deposit?aff=7&afftrack=mail_loyalty-program-gift-box-monthly&retrack=loyalty-program-gift-box-level-up";
  assert.equal(L.retrackValue(u, "withdrawal-completed"), "https://api.iqoption.com/v1/multi-links/deposit?aff=7&afftrack=mail_withdrawal-completed&retrack=withdrawal-completed");
  assert.equal(L.retrackValue("https://x.com/plain", "welcome"), "https://x.com/plain");
  assert.equal(L.retrackValue('<a href="https://x.com/?afftrack=a&amp;retrack=b">x</a>', "Welcome"), '<a href="https://x.com/?afftrack=mail_welcome&amp;retrack=welcome">x</a>');
  const m = [{ uid: 1, blockId: "sys-title", slots: { text: "T" } }, { uid: 2, blockId: "sys-button", slots: { label: "Go", href: u } }, { uid: 3, blockId: "sys-image", slots: { href: "#" } }];
  const laid = L.layout({ canvas: m, blocks: ["Title", "Go now"], ns: "batch", slug: "welcome", nextUid: () => 900 });
  assert.equal(laid.canvas.find((e) => e.blockId === "sys-button").slots.href, u.replace("mail_loyalty-program-gift-box-monthly", "mail_welcome").replace("retrack=loyalty-program-gift-box-level-up", "retrack=welcome"));
  const issues = L.linksOf(laid.canvas, "welcome").filter((l) => l.issues.length);
  assert.deepEqual(issues.map((l) => l.issues.join(";")), [], "картинка без ссылки — не ошибка");
  const btnless = L.linksOf([{ uid: 5, blockId: "sys-button", slots: { href: "#" } }, { uid: 6, blockId: "sys-footer", slots: { link_color: "" } }], "welcome").filter((l) => l.issues.length);
  assert.deepEqual(btnless.map((l) => `${l.uid}:${l.issues}`), ["5:у кнопки нет ссылки"], "кнопка без ссылки — ошибка, цвет ссылки — не ссылка");
  assert.equal(L.linksOf(m, "welcome").find((l) => l.uid === 2).issues.length, 2, "чужой трекинг виден в проверке");
  console.log("test-batch-layout (links): ok");
}

// Порядок текстов: видно нарушение, «выстроить» раскладывает по порядку внутри роли.
{
  const t = (n) => `\${{ batch.block_0${n} }}$`;
  const c = [{ uid: 1, blockId: "sys-title", slots: { text: t(0) } }, { uid: 2, blockId: "sys-text", slots: { text: t(3) } }, { uid: 3, blockId: "sys-text", slots: { text: t(2) } }, { uid: 4, blockId: "sys-button", slots: { label: t(4) } }];
  const o = L.orderIssues(c, "batch");
  assert.equal(o.ok, false);
  assert.deepEqual(o.swaps, [[3, 2]]);
  const f = L.fixOrder(c, "batch");
  assert.equal(f.changed, 2);
  assert.equal(f.after.ok, true);
  assert.equal(c[1].slots.text, t(3), "исходный холст не тронут");
  // Между ролями (кнопка выше заголовка) — не трогаем, только показываем.
  const c2 = [{ uid: 1, blockId: "sys-button", slots: { label: t(1) } }, { uid: 2, blockId: "sys-title", slots: { text: t(0) } }];
  assert.equal(L.fixOrder(c2, "batch").after.ok, false);
  console.log("test-batch-layout (order): ok");
}
