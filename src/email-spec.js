/**
 * src/email-spec.js — спек (бриф) письма: один документ, по которому письмо
 * собирается от начала до конца без вопросов по ходу.
 *
 * Зачем. Письмо ломается не на вёрстке, а на недосказанном: не сказали, какие
 * локали; ссылка без UTM; тема на 90 символов; не указали, нужен ли риск-блок;
 * в UCC письмо одно, а в MoEngage его ждут в Flow. Агент либо спрашивает по
 * ходу (человек раздражается), либо додумывает (ошибается). Спек снимает оба:
 * проверка говорит, чего не хватает, ДО начала работы.
 *
 * Формат — обычный объект (JSON). Человеку отдаём шаблон-текст, агент
 * переводит ответ человека в объект и проверяет checkSpec.
 */
import "../public/text-quality.js";

const TQ = globalThis.RetKitTextQuality;

export const SPEC_FIELDS = [
  { id: "brand", required: true, hint: "бренд: X_IQ, IQBroker…" },
  { id: "name", required: true, hint: "имя письма / кампании" },
  { id: "goal", required: true, hint: "зачем письмо: одна фраза (что должен сделать клиент)" },
  { id: "audience", required: true, hint: "кому: сегмент / событие-триггер" },
  { id: "kind", required: true, hint: "promo | system | digest | flow" },
  { id: "destination", required: true, hint: "куда: studio | ucc | moengage (можно несколько)" },
  { id: "send", required: false, hint: "когда: дата/время или триггер" },
  { id: "locales", required: true, hint: "список локалей, например [en, es, pt, ar]" },
  { id: "referenceLocale", required: false, hint: "эталон перевода, по умолчанию en" },
  { id: "subject", required: true, hint: "тема на эталонном языке" },
  { id: "preheader", required: false, hint: "прехедер" },
  { id: "sections", required: true, hint: "секции по порядку: [{type: hero|text|cta|image|list|digest_item, heading, text, cta, url, image}]" },
  { id: "placeholders", required: false, hint: "переменные: [{{first_name}}, {{level_name}}…]" },
  { id: "utm", required: false, hint: "UTM: {source, medium, campaign} — добавятся к ссылкам" },
  { id: "riskWarning", required: true, hint: "нужен ли риск-блок (для брокерских писем — да)" },
  { id: "design", required: false, hint: "макет: ссылка Figma / фрейм из плагина / скрин" },
  { id: "deadline", required: false, hint: "срок" },
  { id: "requester", required: false, hint: "кто попросил (для вопросов)" },
];

const KINDS = new Set(["promo", "system", "digest", "flow"]);
const DESTINATIONS = new Set(["studio", "ucc", "moengage"]);
const SECTION_TYPES = new Set(["hero", "text", "cta", "image", "list", "digest_item", "header", "footer", "banner", "cards", "divider"]);
const LOCALE_RE = /^[a-z]{2}(?:[-_][A-Za-z]{2,4})?$/;

/** Шаблон для человека — заполнить и прислать (текстом, как удобно). */
export function specTemplate() {
  return [
    "СПЕК ПИСЬМА — заполните, что знаете; обязательные помечены *",
    "",
    ...SPEC_FIELDS.map((f) => `${f.required ? "*" : " "} ${f.id}: — ${f.hint}`),
    "",
    "Пример секций:",
    "  1. hero — heading: «Your weekly cashback is here», image: (из макета)",
    "  2. text — «We've credited {{cashback_amount}}…»",
    "  3. cta — «Grab cashback» → https://iqbroker.com/…",
  ].join("\n");
}

function asList(value) {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === "string") return value.split(/[\s,;]+/).map((v) => v.trim()).filter(Boolean);
  return [];
}

/**
 * Проверить спек.
 * @param {object} spec
 * @param {{brands?: string[]}} [opts]
 * @returns {{ready:boolean, missing:string[], errors:string[], warnings:string[], texts:object, summary:string}}
 */
export function checkSpec(spec, opts = {}) {
  const s = spec && typeof spec === "object" ? spec : {};
  const missing = [];
  const errors = [];
  const warnings = [];
  const empty = (v) => v == null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
  for (const f of SPEC_FIELDS) if (f.required && empty(s[f.id])) missing.push(`${f.id} — ${f.hint}`);

  const brands = Array.isArray(opts.brands) ? opts.brands : [];
  if (s.brand && brands.length && !brands.some((b) => b.toLowerCase() === String(s.brand).toLowerCase())) {
    warnings.push(`brand «${s.brand}» нет в студии (есть: ${brands.join(", ")})`);
  }
  if (s.kind && !KINDS.has(String(s.kind))) errors.push(`kind «${s.kind}» — одно из: ${[...KINDS].join(", ")}`);
  const dest = asList(s.destination);
  for (const d of dest) if (!DESTINATIONS.has(d)) errors.push(`destination «${d}» — одно из: ${[...DESTINATIONS].join(", ")}`);
  if (String(s.kind) === "flow" && !dest.includes("moengage")) warnings.push("kind flow — это цепочка MoEngage, а destination без moengage");

  const locales = asList(s.locales);
  const bad = locales.filter((l) => !LOCALE_RE.test(l));
  if (bad.length) errors.push(`непонятные локали: ${bad.join(", ")}`);
  const ref = String(s.referenceLocale || (locales.find((l) => /^en/i.test(l)) || locales[0] || "en"));
  if (locales.length && !locales.includes(ref)) warnings.push(`эталон ${ref} не входит в locales`);

  // Тексты: тема, прехедер, заголовки, кнопки — через ту же мерку, что и письмо.
  const items = [];
  if (s.subject) items.push({ id: "subject", role: "subject", text: s.subject, locale: ref });
  if (s.preheader) items.push({ id: "preheader", role: "preheader", text: s.preheader, locale: ref });
  else warnings.push("нет прехедера — почтовик покажет первую строку письма");

  const sections = Array.isArray(s.sections) ? s.sections : [];
  let ctaCount = 0;
  sections.forEach((sec, i) => {
    const n = i + 1;
    if (!sec || typeof sec !== "object") { errors.push(`секция ${n}: не объект`); return; }
    if (sec.type && !SECTION_TYPES.has(String(sec.type))) warnings.push(`секция ${n}: тип «${sec.type}» студии неизвестен — подберу ближайший блок`);
    if (sec.heading) items.push({ id: `s${n}.heading`, role: "heading", text: sec.heading, locale: ref });
    if (sec.text) items.push({ id: `s${n}.text`, role: "body", text: sec.text, locale: ref });
    if (sec.cta) {
      ctaCount += 1;
      items.push({ id: `s${n}.cta`, role: "cta", text: sec.cta, locale: ref });
      if (!sec.url) errors.push(`секция ${n}: кнопка «${sec.cta}» без ссылки`);
    }
    if (sec.url) {
      const u = String(sec.url);
      if (/^http:\/\//i.test(u)) warnings.push(`секция ${n}: ссылка http:// — нужна https://`);
      if (!/^https?:\/\/|^\{\{/.test(u)) errors.push(`секция ${n}: ссылка «${u}» не похожа на адрес`);
      if (!/[?&]utm_/.test(u) && !s.utm && !/\{\{/.test(u)) warnings.push(`секция ${n}: ссылка без UTM и в спеке нет utm`);
    }
    if (sec.type === "image" && !sec.image && !s.design) warnings.push(`секция ${n}: картинка — нет ни файла, ни макета`);
  });
  if (sections.length && !ctaCount && String(s.kind) !== "system") warnings.push("в письме нет ни одной кнопки");
  if (ctaCount > 3) warnings.push(`${ctaCount} кнопок — главное действие теряется`);

  // Переменные: всё, что встречается в текстах, должно быть объявлено.
  const declared = new Set(asList(s.placeholders).map((p) => p.replace(/[{}\s]/g, "")));
  const used = new Set();
  for (const it of items) for (const m of String(it.text).matchAll(/\{\{\s*([^}\s]+)\s*\}\}/g)) used.add(m[1]);
  const undeclared = [...used].filter((v) => !declared.has(v));
  if (undeclared.length) warnings.push(`переменные без описания в placeholders: ${undeclared.join(", ")} — уточните, что подставит платформа`);

  if (s.riskWarning === false && ["promo", "digest"].includes(String(s.kind))) warnings.push("riskWarning: нет — для брокерского промо/дайджеста риск-блок обычно обязателен");

  const texts = TQ.checkItems(items);
  for (const it of texts.items) for (const x of it.issues) (x.level === "error" ? errors : warnings).push(`${it.id}: ${x.message}`);

  const ready = !missing.length && !errors.length;
  const summary = ready
    ? `Спек готов${warnings.length ? `, замечаний ${warnings.length}` : ""}.`
    : `Спек не готов: не хватает ${missing.length}, ошибок ${errors.length}.`;
  return { ready, summary, missing, errors, warnings, referenceLocale: ref, locales, destination: dest };
}

/** Компактный текст для агента и человека. */
export function formatSpecCheck(r) {
  return [
    r.summary,
    ...r.missing.map((m) => `❔ ${m}`),
    ...r.errors.map((e) => `🔴 ${e}`),
    ...r.warnings.map((w) => `🟡 ${w}`),
  ].join("\n");
}
