// Одно письмо в конструкторе: метка кампании, разделители, RTL, локали.
import assert from "node:assert/strict";
import { buildMaster, openConstructor, settle } from "../lib.mjs";

const open = async ({ page, base }) => { await openConstructor(page, base); await buildMaster(page); };
const SPACERS = ["iq-section-spacer", "iq-spacer", "sys-space", "sys-divider"];

export default {
  "метка кампании попадает в выгрузку (ZIP, UCC, MoEngage) и переживает F5": async (t) => {
    const { page, base } = t;
    await open(t);
    await page.click("#settingsMenuBtn");
    await page.fill("#campaignName", "spring-2027");
    await settle(page);
    const html = await page.evaluate(() => buildLocaleHtml("en"));
    assert.match(html, /afftrack=spring-2027/);
    assert.doesNotMatch(html, /afftrack=mail_master/);
    await openConstructor(page, base);
    await settle(page);
    assert.equal(await page.inputValue("#campaignName"), "spring-2027");
    assert.match(await page.evaluate(() => buildLocaleHtml("en")), /afftrack=spring-2027/);
  },

  "неверная метка кампании: превью живо, выгрузка объясняет ошибку": async (t) => {
    const { page } = t;
    await open(t);
    await page.click("#settingsMenuBtn");
    await page.fill("#campaignName", "весна 2027");
    await settle(page);
    assert.doesNotMatch(await page.textContent("#livePreviewStatus"), /ошибка/i);
    assert.match(await page.evaluate(() => buildLocaleHtml("en").catch((e) => e.message)), /метка кампании/);
  },

  "разделители: промо-секции из каталога — один между секциями, после удаления секции — ни пары, ни хвоста": async (t) => {
    const { page, base } = t;
    await openConstructor(page, base);
    const run = await page.evaluate((spacers) => {
      RetkitKit.setKit("promo");
      state.canvas = [];
      for (const id of ["iq-combo-card-cta", "iq-combo-promo-card", "iq-combo-hero-233", "iq-combo-promo-steps"]) addToCanvas(blockById(id), { origin: "catalog", quiet: true });
      const top = () => state.canvas.filter((e) => placementOf(blockForEntry(e)) === "section");
      const ids = () => top().map((e) => e.blockId);
      const pairs = () => ids().filter((id, i, list) => i && spacers.includes(id) && spacers.includes(list[i - 1])).length;
      const content = () => top().filter((e) => !spacers.includes(e.blockId));
      const out = { added: ids().join(" "), sections: content().length, pairsAdded: pairs() };
      removeFromCanvas(content()[1].uid);
      Object.assign(out, { middle: ids().join(" "), pairsMiddle: pairs() });
      removeFromCanvas(content().at(-1).uid);
      Object.assign(out, { last: ids().join(" "), pairsLast: pairs() });
      return out;
    }, SPACERS);
    assert.equal(run.sections, 4, run.added);
    assert.equal(run.pairsAdded + run.pairsMiddle + run.pairsLast, 0, JSON.stringify(run, null, 1));
    assert.ok(!SPACERS.includes(run.last.split(" ").at(-1)), `письмо не кончается разделителем: ${run.last}`);
  },

  "ar и ur: RTL в превью и в выгрузке; en — слева направо": async (t) => {
    const { page } = t;
    await open(t);
    const out = await page.evaluate(async () => {
      const txt = (s) => `Subject: ${s}\n\n{{${s}}}\n\n{{${s},}}\n\n{{${s} ${s}.}}\n\n{{${s}}}`;
      await RetKitConstructorLocales.importDropped([["en", "Hello trader"], ["ar", "مرحبا بك"], ["ur", "خوش آمدید"]].map(([c, s]) => ({ path: `one/${c}.txt`, name: `${c}.txt`, text: txt(s) })));
      const items = await RetKitConstructorLocales.exportHtml();
      return Object.fromEntries(items[0].locales.map((l) => [l.code, /dir="rtl"/.test(l.html)]));
    });
    assert.deepEqual(out, { en: false, ar: true, ur: true });
    await page.evaluate(() => RetKitConstructorLocales.setActive("ar"));
    await settle(page);
    // Фрейм превью перезагружается сам — ждём готовый документ.
    await page.waitForFunction(() => /dir="rtl"/.test(document.getElementById("liveFrame")?.contentDocument?.documentElement?.outerHTML || ""), null, { timeout: 15_000 });
  },

  "пустая локаль и файл без текстов: объяснение, остальное загружено": async (t) => {
    const { page } = t;
    await open(t);
    const state1 = await page.evaluate(async () => {
      const ok = "Subject: S\n\n{{Hello there}}\n\n{{Dear Trader,}}\n\n{{Text.}}\n\n{{Go}}";
      await RetKitConstructorLocales.importDropped([
        { path: "p/a/en.txt", name: "en.txt", text: ok }, { path: "p/a/es.txt", name: "es.txt", text: "" }, { path: "p/a/fr.txt", name: "fr.txt", text: "Bonjour sans blocs" },
        { path: "p/b/en.txt", name: "en.txt", text: ok }, { path: "p/empty/en.txt", name: "en.txt", text: "" },
      ]);
      return { order: RetKitConstructorLocales.data.order, items: RetKitConstructorLocales.batch.items };
    });
    assert.deepEqual(state1.order, ["en"]);
    assert.equal(state1.items.length, 2);
    assert.match(state1.items[0].problems.join(" | "), /es\.txt: Файл пустой.*fr\.txt/);
  },
};
