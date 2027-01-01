// Пакет писем в конструкторе: загрузка, вкладки, правки, проверка, выгрузка.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { batchState, buildMaster, dropPack, openConstructor, pack, readPack, settle, txt } from "../lib.mjs";

const LETTER = ["Hello there", "Dear Trader,", "Some text here.", "Go now"];
const open = async ({ page, base }) => { await openConstructor(page, base); await buildMaster(page); };
const canvasIds = (page) => page.evaluate(() => state.canvas.map((e) => e.blockId).join(" "));
const two = () => pack({ "a/en": txt("Subject A", ...LETTER), "b/en": txt("Subject B", "Other title", "Dear Trader,", "First.", "Second.", "Third.", "Open it") });

export default {
  "пакет: 8 писем × 6 локалей, число абзацев у каждого своё": async (t) => {
    await open(t);
    await dropPack(t.page, readPack("batch-samples/extended"));
    const b = await batchState(t.page);
    assert.equal(b.items.length, 8);
    const by = Object.fromEntries(b.items.map((i) => [i.slug, i]));
    assert.equal(by["trading-tips"].blocks.filter((x) => x === "sys-text").length, 4);
    assert.ok(!by["trading-tips"].blocks.includes("sys-subtitle"), "нет приветствия — нет его блока");
    assert.ok(by["bonus-gift"].blocks.includes("sys-callout"));
    assert.deepEqual(by["account-blocked"].problems, ["pt: блоков 3, в en — 4"]);
    assert.deepEqual(by["kyc-rejected"].unplaced, [5], "для примечания места в мастере нет — текст виден как висящий");
  },

  "пакет: ⌘Z после переключения письма не приносит чужой холст": async (t) => {
    const { page } = t;
    await open(t);
    await dropPack(page, two());
    const a = await canvasIds(page);
    await page.evaluate(() => removeFromCanvas(state.canvas.find((e) => e.blockId === "sys-text").uid));
    assert.notEqual(await canvasIds(page), a);
    await page.evaluate(() => RetKitConstructorLocales.switchItem(1));
    const b = await canvasIds(page);
    assert.equal(await page.isDisabled("#undoBtn"), true, "во втором письме отменять нечего");
    await page.evaluate(() => undoCanvas());
    assert.equal(await canvasIds(page), b);
    await page.evaluate(() => RetKitConstructorLocales.switchItem(0));
    await page.click("#undoBtn");
    assert.equal(await canvasIds(page), a, "в первом письме его правка отменяется");
  },

  "пакет: второй пакет раскладывается на мастер, а не на открытое письмо": async (t) => {
    await open(t);
    await dropPack(t.page, two()); // в письме a подсветки нет — её блок убран
    await dropPack(t.page, pack({
      "x/en": "Subject: X\n\nTitle: {{Title}}\n\nHighlight: {{Important thing.}}\n\nButton: {{Go}}",
      "y/en": "Subject: Y\n\nTitle: {{Title}}\n\nHighlight: {{Important thing.}}\n\nButton: {{Go}}",
    }));
    const b = await batchState(t.page);
    for (const it of b.items) { assert.deepEqual(it.unplaced, [], it.slug); assert.ok(it.blocks.includes("sys-callout"), it.slug); }
    await t.page.evaluate(() => RetKitConstructorLocales.closeBatch());
    assert.match(await canvasIds(t.page), /sys-callout/);
    assert.equal(await t.page.inputValue("#mailName"), "master-system");
  },

  "пакет: одинаковые, кириллические и вложенные имена папок не затирают друг друга": async (t) => {
    await open(t);
    const letter = txt("Subject", ...LETTER);
    await dropPack(t.page, [
      ...pack({ "Приветствие/en": letter, "Депозит/en": letter, "Welcome/en": letter, "welcome!/en": letter, "Depósito listo/en": letter }),
      { path: "pack/promo/update/en.txt", name: "en.txt", text: letter }, { path: "pack/system/update/en.txt", name: "en.txt", text: letter },
    ]);
    const slugs = (await batchState(t.page)).items.map((i) => i.slug);
    assert.deepEqual([...slugs].sort(), ["deposito-listo", "depozit", "privetstvie", "promo-update", "system-update", "welcome", "welcome-2"]);
  },

  "пакет: «let us know», «var», pt + pt_BR, JSON с темой — ничего не теряется": async (t) => {
    await open(t);
    await dropPack(t.page, pack({
      "a/en": txt("S", "Hello there", "Dear Trader,", "Please let us know the function you need.", "Go"),
      "a/tr": txt("T", "Merhaba", "Merhaba,", "Hesabınızda para var.", "Git"),
      "a/pt": txt("P", "Olá", "Olá,", "Texto.", "Ir"), "a/pt_BR": txt("PB", "Oi", "Oi,", "Texto BR.", "Ir"),
      "b/en.json": JSON.stringify({ subject: "Json subject", block_00: "Title", block_01: "Dear Trader,", block_02: "Text.", block_03: "Go" }),
    }));
    const [a, b] = (await batchState(t.page)).items;
    assert.deepEqual([...a.order].sort(), ["en", "pt", "pt_BR", "tr"]);
    assert.equal(a.locales.pt[0], "Olá");
    assert.equal(a.locales.pt_BR[0], "Oi");
    assert.equal(b.locales.en.length, 4, "тема из JSON — не текст письма");
    assert.equal(b.subjects.en, "Json subject");
    const read = await t.page.evaluate(() => RetKitConstructorLocales.setLocaleBlocks("PT-br", ["1", "2", "3", "4"]));
    assert.equal(read.locale, "pt_BR", "агент правит локаль с регионом");
  },

  "пакет: {{переменная}} в теме и вложенные скобки видны как проблема": async (t) => {
    await open(t);
    await dropPack(t.page, pack({ "a/en": "Subject: {{name}}, hi\n\n{{Title}}\n\n{{Dear {{name}},}}\n\n{{Text.}}\n\n{{Go}}", "b/en": txt("B", ...LETTER) }));
    const [a, b] = (await batchState(t.page)).items;
    assert.match(a.problems.join(" | "), /в теме \{\{переменная\}\}/);
    assert.match(a.problems.join(" | "), /внутри \{\{ \}\}/);
    assert.deepEqual(b.problems, []);
  },

  "пакет: «📁 Загрузить папку» с папками писем — тоже пакет": async (t) => {
    await open(t);
    await t.page.evaluate(async (list) => {
      const files = list.map((x) => { const f = new File([x.text], x.name); Object.defineProperty(f, "webkitRelativePath", { value: x.path }); return f; });
      await RetKitConstructorLocales.importFiles(files);
    }, readPack("batch-samples/system-5"));
    assert.equal((await batchState(t.page)).items.length, 5);
  },

  "пакет: одна папка на открытый пакет — сначала вопрос": async (t) => {
    await open(t);
    await dropPack(t.page, two());
    await dropPack(t.page, pack({ "c/en": txt("C", ...LETTER) }));
    assert.match(t.page.dialogs.join(" "), /Открыт пакет: 2 писем/);
    assert.equal(await batchState(t.page), null);
  },

  "пакет: переключение и правки во время 🧪 не путают письма": async (t) => {
    const { page } = t;
    await open(t);
    await dropPack(page, readPack("batch-samples/system-5"));
    const before = (await batchState(page)).items.map((i) => [i.slug, i.locales.en[0], i.blocks.join()]);
    const qa = page.evaluate(() => RetKitConstructorLocales.qaBatch().then((r) => r.length));
    await page.waitForTimeout(200);
    await page.evaluate(() => { RetKitConstructorLocales.switchItem(3); RetKitConstructorLocales.setSubject("en", "Typed during QA"); });
    assert.equal(await qa, 5);
    const after = await batchState(page);
    assert.deepEqual(after.items.map((i) => [i.slug, i.locales.en[0], i.blocks.join()]), before);
    assert.equal(after.current, 3);
    assert.deepEqual(after.items.map((i) => i.subjects.en === "Typed during QA"), [false, false, false, true, false]);
    assert.equal(await page.evaluate(() => RetKitConstructorLocales.data.locales.en[0]), before[3][1], "на экране — открытое письмо");
    assert.ok(after.items.every((i) => i.qa));
  },

  "пакет: красная точка уходит, когда ошибку исправили": async (t) => {
    const { page } = t;
    await open(t);
    await dropPack(page, pack({ "a/en": "{{Hello there}}\n\n{{Dear Trader,}}\n\n{{Some text here.}}\n\n{{Go now}}", "b/en": txt("Subject B", ...LETTER) }));
    assert.deepEqual((await batchState(page)).items[0].problems, ["en: нет темы (Subject: …)"]);
    await page.fill("#subjectInput", "Now with a subject");
    await page.waitForTimeout(700);
    assert.deepEqual((await batchState(page)).items[0].problems, []);
    const link = (href) => page.evaluate((h) => { state.canvas.find((e) => e.blockId === "sys-button").slots.href = h; scheduleLivePreview(0); }, href);
    await link("https://iqbroker.com/multi-links?afftrack=mail_other");
    await page.evaluate(() => RetKitConstructorLocales.qaBatch());
    assert.match((await batchState(page)).items[0].problems.join(), /проверка: 🔴/);
    await link("https://iqbroker.com/multi-links?afftrack=mail_a");
    await page.evaluate(() => RetKitConstructorLocales.qaBatch());
    const it = (await batchState(page)).items[0];
    assert.equal(it.qa.errors, 0, JSON.stringify(it.qa.lines));
    assert.deepEqual(it.problems, []);
  },

  "пакет: F5 сохраняет письма, открытую вкладку и тему": async (t) => {
    const { page, base } = t;
    await open(t);
    await dropPack(page, readPack("batch-samples/extended"));
    await page.evaluate(() => RetKitConstructorLocales.switchItem(2));
    await settle(page);
    const strip = (b) => b.items.map((i) => [i.slug, i.blocks.join(), i.locales]);
    const before = await batchState(page);
    await openConstructor(page, base);
    await settle(page);
    const after = await batchState(page);
    assert.deepEqual(strip(after), strip(before));
    assert.equal(after.current, 2);
    assert.equal(await page.inputValue("#mailName"), "deposit-failed");
    assert.equal(await page.inputValue("#subjectInput"), "Your deposit did not go through");
  },

  "пакет: ZIP — свой HTML у каждого письма, RTL у арабского, трекинг свой": async (t) => {
    const { page } = t;
    await open(t);
    await dropPack(page, readPack("batch-samples/extended").filter((f) => /kyc-approved|bonus-gift/.test(f.path)));
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), page.evaluate(() => RetKitConstructorLocales.exportBatchZip())]);
    const zip64 = readFileSync(await download.path()).toString("base64");
    const files = await page.evaluate(async (b64) => {
      const zip = await JSZip.loadAsync(b64, { base64: true });
      return Object.fromEntries(await Promise.all(Object.values(zip.files).filter((f) => !f.dir).map(async (f) => [f.name, await f.async("string")])));
    }, zip64);
    assert.equal(Object.keys(files).length, 13); // 2 письма × 6 локалей + subjects.csv
    for (const slug of ["kyc-approved", "bonus-gift"]) {
      const html = files[`${slug}/en/index.html`];
      assert.match(html, new RegExp(`afftrack=mail_${slug}&(amp;)?retrack=${slug}`));
      assert.doesNotMatch(html, /\$\{\{/);
      assert.match(files[`${slug}/ar/index.html`], /dir="rtl"/);
      assert.doesNotMatch(html, /dir="rtl"/);
    }
    assert.match(files["kyc-approved/en/index.html"], /Documents approved/);
    assert.equal(files["subjects.csv"].split("\n").length, 13);
  },

  "пакет → «Код»: каждое письмо со своими локалями, холст на месте": async (t) => {
    const { page } = t;
    await open(t);
    await page.evaluate(() => { document.getElementById("campaignName").value = "master-campaign"; });
    await dropPack(page, readPack("batch-samples/system-5").filter((f) => /welcome|password/.test(f.path)));
    await page.evaluate(() => { transferBatchToCode(); });
    await page.waitForURL(/\/workbench/, { timeout: 120_000 });
    const pack2 = await page.evaluate(() => JSON.parse(localStorage.getItem("retkit-code-batch-v1")));
    assert.deepEqual(pack2.items.map((i) => i.slug), ["password-changed", "welcome"]);
    await page.waitForSelector("#codeBatchBar");
    const html = await page.evaluate(async (it) => {
      const r = await fetch(`/api/constructor/parse-email?brand=X_preview&mail=${encodeURIComponent(it.mail)}`).then((x) => x.json());
      return JSON.stringify(r);
    }, pack2.items[1]);
    assert.match(html, /afftrack=mail_welcome/, "общая метка мастера не затёрла трекинг письма");
    assert.doesNotMatch(html, /afftrack=master-campaign/);
  },
};
