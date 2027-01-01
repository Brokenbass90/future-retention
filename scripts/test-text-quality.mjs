// Редакторская проверка текста, проверка «влезает ли в блок» и спек письма.
import assert from "node:assert/strict";
import "../public/text-quality.js";
import { checkCanvasFit, slotRole } from "../src/block-fit.js";
import { checkSpec, specTemplate } from "../src/email-spec.js";

const T = globalThis.RetKitTextQuality;
const rules = (list) => list.map((i) => `${i.level}:${i.rule}`);

// Живой случай дайджеста: +0.54%, а в тексте «упали».
assert.deepEqual(rules(T.check("ExxonMobil +0.54%: shares fell after the report.", { role: "body" })), ["warn:direction"]);
assert.deepEqual(T.check("Gold rose to $2,345.60 (+1.2%) this week. NVDA and AAPL gained.", { role: "body" }), []);
// Комплаенс брокера.
assert.ok(rules(T.check("Guaranteed profit, trade now", { role: "subject" })).includes("error:compliance"));
assert.ok(rules(T.check("Торгуйте без риска", { role: "body" })).includes("error:compliance"));
assert.ok(rules(T.check("Opera sin riesgo hoy", { role: "body", locale: "es" })).includes("error:compliance"));
// Длины по роли.
assert.ok(rules(T.check("Start trading today and grab your welcome bonus", { role: "cta" })).includes("error:length"));
assert.deepEqual(T.check("Grab cashback", { role: "cta" }), []);
assert.ok(rules(T.check("Click here", { role: "cta" })).includes("warn:generic_cta"));
// Сломанная подстановка.
assert.ok(rules(T.check("Hi undefined, your {{ }} bonus", { role: "body" })).includes("error:template"));
// Типографика: французский пробел перед «!» — норма.
assert.ok(rules(T.check("Привет , мир", { role: "body", locale: "ru" })).includes("warn:typography"));
assert.deepEqual(T.check("Bonjour !", { role: "body", locale: "fr" }), []);
// Числа в разных записях одинаковы.
assert.deepEqual(T.keyNumbers("Gold 2.345,60 $ (+1,2 %)"), T.keyNumbers("Gold $2,345.60 (+1.2%)"));
assert.deepEqual(T.keyNumbers("21–27/12 2026"), []);

// Локали: другой процент и раздутая кнопка.
const loc = T.checkLocales({ locales: {
  en: ["Trade now", "Gold rose to $2,345.60 (+1.2%) this week."],
  de: ["Jetzt mit dem Handel beginnen und profitieren", "Gold stieg auf 2.345,60 $ (+1,2 %)."],
  es: ["Opera ya", "El oro subió a 2345,6 $ (+1,5%)."],
} });
assert.equal(loc.refCode, "en");
assert.ok(loc.locales.de.some((r) => r.issues.some((i) => i.rule === "overflow")));
assert.ok(loc.locales.es.some((r) => r.issues.some((i) => i.rule === "numbers")));
assert.equal(loc.locales.de.some((r) => r.issues.some((i) => i.rule === "numbers")), false);
assert.match(T.format(loc), /es 🔴1/);

// Блоки холста.
assert.equal(slotRole("button_text"), "cta");
assert.equal(slotRole("button_href"), "url");
assert.equal(slotRole("image_src"), "image");
assert.equal(slotRole("image_alt"), "alt");
assert.equal(slotRole("padding_top"), null);
const fit = checkCanvasFit({ canvas: [
  { uid: 1, blockId: "cta", slots: { button_text: "Start trading today and grab your welcome bonus", button_href: "#" } },
  { uid: 2, blockId: "hero", slots: { title: "Your weekly cashback", image_src: "http://cdn.x/a.png", image_alt: "" } },
  { uid: 3, blockId: "cta", slots: { button_text: "Grab cashback", button_href: "https://iqbroker.com/?utm_source=email" } },
  { uid: 4, blockId: "text", slots: { text: "${{ digest.block_03 }}$" } },
] });
const kinds = fit.issues.map((i) => `${i.uid}:${i.rule}`);
assert.ok(kinds.includes("1:length"));
assert.ok(kinds.includes("1:cta_link"));
assert.ok(kinds.includes("2:insecure"));
assert.ok(kinds.includes("2:alt_missing"));
assert.equal(kinds.filter((k) => k.startsWith("3:") || k.startsWith("4:")).length, 0);

// Спек.
assert.match(specTemplate(), /\* brand:/);
const empty = checkSpec({});
assert.equal(empty.ready, false);
assert.ok(empty.missing.some((m) => m.startsWith("locales")));
const spec = {
  brand: "X_IQ", name: "weekly cashback", goal: "забрать кешбэк", audience: "трейдеры с кешбэком",
  kind: "promo", destination: ["studio", "moengage"], locales: ["en", "es", "pt"],
  subject: "Your weekly cashback is here", preheader: "We've credited {{cashback_amount}} to your account",
  placeholders: ["{{cashback_amount}}"], riskWarning: true,
  sections: [
    { type: "hero", heading: "Your weekly cashback" },
    { type: "cta", cta: "Grab cashback", url: "https://iqoption.com/?utm_source=moengage" },
  ],
};
const ok = checkSpec(spec, { brands: ["X_IQ"] });
assert.equal(ok.ready, true, JSON.stringify(ok));
const bad = checkSpec({ ...spec, locales: ["en", "english"], sections: [{ type: "cta", cta: "Guaranteed profit" }] }, { brands: ["X_IQ"] });
assert.equal(bad.ready, false);
assert.ok(bad.errors.some((e) => /english/.test(e)));
assert.ok(bad.errors.some((e) => /без ссылки/.test(e)));
assert.ok(bad.errors.some((e) => /без риска|guaranteed/i.test(e)));
const undeclared = checkSpec({ ...spec, placeholders: [] }, { brands: ["X_IQ"] });
assert.ok(undeclared.warnings.some((w) => /cashback_amount/.test(w)));

console.log("test-text-quality: ok");

// Пакет: известные роли и съехавшие локали.
{
  const shifted = T.checkLocales({ locales: { en: ["Account blocked", "Dear Trader,", "We noticed.", "Contact support"], pt: ["Conta bloqueada", "Detectamos atividade incomum.", "Falar com o suporte"] } });
  assert.equal(shifted.errors + shifted.warnings, 0, "локаль без блока — поблочно не сравниваем (ошибку даёт проверка локалей)");
  const withRoles = T.checkLocales({ locales: { en: ["Password reset", "Text.", "Reset"], fr: ["Réinitialisation du mot de passe", "Texte.", "Réinitialiser"] }, roles: ["title", "text", "button"] });
  assert.equal(withRoles.warnings, 0, "заголовок — не кнопка, если роль известна");
  console.log("test-text-quality (roles): ok");
}
