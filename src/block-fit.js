/**
 * src/block-fit.js — влезает ли содержимое в блоки холста.
 *
 * check_canvas_ready ловит образцовый текст, который забыли заменить. Здесь —
 * следующий шаг: текст заменили, но он не годится для своего места. Кнопка на
 * 40 символов переносится в две строки и ломает 600px-письмо; у кнопки нет
 * ссылки; у картинки нет alt или адрес не https. Всё это видно по слотам без
 * рендера — значит, проверять это нужно до того, как человек увидит письмо.
 *
 * Роль слота берём по имени (button_text → кнопка, title → заголовок…),
 * бюджеты длины и редакторские правила — из public/text-quality.js, чтобы
 * у студии, расширения и агента была одна мерка.
 */
import "../public/text-quality.js";

const TQ = globalThis.RetKitTextQuality;

const ROLE_BY_SLOT = [
  [/(^|_)(alt|alt_text)(_|$)/i, "alt"],
  [/(^|_)(btn|button|cta)(_|$)/i, "cta"],
  [/(^|_)(subtitle|subheading|subhead|lead|kicker|eyebrow)(_|$)/i, "subheading"],
  [/(^|_)(title|heading|headline|h1|h2|h3)(_|$)/i, "heading"],
  [/(^|_)(text|body|paragraph|desc|description|content|copy|note|caption)(_|$)/i, "body"],
];
const URL_SLOT = /(^|_)(href|url|link)(_|$)/i;
const IMAGE_SLOT = /(^|_)(img|image|src|banner|picture|photo|icon|logo)(_|$)/i;
const SETTING = /(^|_)(padding|margin|size|height|width|css|border|radius|color|colour|align|pt|pb|number|tail|tone|style|bg|font|weight|gap)(_|$)/i;
const PLACEHOLDER_ONLY = /^\s*\$\{\{[^}]*\}\}\$\s*$/;

export function slotRole(slotId, kind = "") {
  const id = String(slotId || "");
  if (String(kind) === "image" || (IMAGE_SLOT.test(id) && !/alt/i.test(id))) return "image";
  if (String(kind) === "url" || URL_SLOT.test(id)) return "url";
  if (SETTING.test(id)) return null;
  for (const [re, role] of ROLE_BY_SLOT) if (re.test(id)) return role;
  return null;
}

/**
 * @param {object} input
 * @param {Array} input.canvas — дерево холста: uid, blockId, slots, slotSchema?
 * @param {Array} [input.blocks] — каталог блоков (виды слотов)
 * @returns {{ok:boolean, errors:number, warnings:number, issues:Array}}
 */
export function checkCanvasFit({ canvas = [], blocks = [] } = {}) {
  const kinds = new Map();
  for (const block of blocks || []) {
    const byId = new Map();
    for (const slot of block?.slots || []) byId.set(String(slot?.id || ""), String(slot?.kind || ""));
    kinds.set(String(block?.id || ""), byId);
  }
  const issues = [];
  const push = (entry, slot, level, rule, message) => issues.push({
    uid: entry?.uid ?? null, blockId: String(entry?.blockId || entry?.id || ""), slot, level, rule, message,
  });

  for (const entry of canvas || []) {
    const blockId = String(entry?.blockId || entry?.id || "");
    const schema = new Map((Array.isArray(entry?.slotSchema) ? entry.slotSchema : []).map((s) => [String(s?.id || ""), String(s?.kind || "")]));
    const slots = entry?.slots && typeof entry.slots === "object" ? entry.slots : {};
    const kindOf = (id) => schema.get(id) || kinds.get(blockId)?.get(id) || "";
    const byRole = { cta: [], url: [], image: [], alt: [] };

    for (const [slotId, rawValue] of Object.entries(slots)) {
      const value = String(rawValue ?? "");
      const role = slotRole(slotId, kindOf(slotId));
      if (!role) continue;
      if (byRole[role]) byRole[role].push({ slotId, value });
      if (role === "url" || role === "image") continue;
      if (!value.trim() || PLACEHOLDER_ONLY.test(value)) continue;
      for (const it of TQ.check(value, { role })) push(entry, slotId, it.level, it.rule, it.message);
    }

    // Кнопка с текстом, но без ссылки.
    const hasCtaText = byRole.cta.some((s) => s.value.trim());
    if (hasCtaText && byRole.url.length) {
      const live = byRole.url.filter((s) => s.value.trim() && !/^#?$/.test(s.value.trim()));
      if (!live.length) push(entry, byRole.url[0].slotId, "error", "cta_link", "у кнопки нет ссылки");
    }
    for (const s of byRole.url) {
      const v = s.value.trim();
      if (/^http:\/\//i.test(v)) push(entry, s.slotId, "warn", "insecure", "ссылка http:// — нужна https://");
      if (/\s/.test(v) && !/\{\{|\$\{\{/.test(v)) push(entry, s.slotId, "error", "bad_url", "пробел в ссылке");
    }
    // Картинки.
    for (const s of byRole.image) {
      const v = s.value.trim();
      if (!v) { push(entry, s.slotId, "warn", "image_missing", "картинки нет"); continue; }
      if (/^http:\/\//i.test(v)) push(entry, s.slotId, "warn", "insecure", "картинка по http:// — Gmail её не покажет");
      else if (!/^(https:)?\/\/|^\{\{|^\$\{\{|^data:/i.test(v)) push(entry, s.slotId, "warn", "image_relative", "адрес картинки не абсолютный — в рассылке не откроется");
    }
    if (byRole.image.some((s) => s.value.trim()) && byRole.alt.length && !byRole.alt.some((s) => s.value.trim())) {
      push(entry, byRole.alt[0].slotId, "warn", "alt_missing", "у картинки пустой alt");
    }
  }
  const errors = issues.filter((i) => i.level === "error").length;
  return { ok: errors === 0, errors, warnings: issues.length - errors, issues };
}

export function describeFit(result) {
  if (!result || !result.issues.length) return "Содержимое блоков: ✓";
  return [
    `Содержимое блоков: 🔴${result.errors} 🟡${result.warnings}`,
    ...result.issues.slice(0, 40).map((i) => `${i.level === "error" ? "🔴" : "🟡"} блок ${i.blockId} (uid ${i.uid}), «${i.slot}»: ${i.message}`),
  ].join("\n");
}
