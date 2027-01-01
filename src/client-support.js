/**
 * src/client-support.js — как HTML письма поддерживают почтовые клиенты.
 *
 * Офлайн и бесплатно: база caniemail.com (npm caniemail, MIT) — 48 клиентов
 * (Gmail, Apple Mail, Outlook всех видов, Yahoo, Samsung, Mail.ru, …). По каждой
 * CSS/HTML-фиче письма: где не работает, где частично, строка в коде.
 *
 * Уровни для человека:
 *   🔴 error — фича не работает в крупном клиенте (Gmail, Apple Mail, Outlook.com/
 *              iOS/Android/Mac, Yahoo, Samsung) и это не известный «безопасный» приём;
 *   🟡 warn  — не работает в Outlook для Windows (Word) или частично в крупных;
 *   ℹ️ info  — только мелкие клиенты, или приём с обычным запасным вариантом
 *              (@media, border-radius, <style>, классы…) — стоит знать, не ошибка.
 *
 * Глубокая проверка Mailgun (Code Analysis, все версии клиентов) — src/inbox-test.js.
 */
import { caniemail, rawData } from "caniemail";

export const CLIENTS = [
  "aol.android", "aol.desktop-webmail", "aol.ios", "apple-mail.ios", "apple-mail.macos", "fastmail.desktop-webmail",
  "free-fr.desktop-webmail", "gmail.android", "gmail.desktop-webmail", "gmail.ios", "gmail.mobile-webmail", "gmx.android",
  "gmx.desktop-webmail", "gmx.ios", "hey.desktop-webmail", "ionos-1and1.android", "ionos-1and1.desktop-webmail",
  "laposte.android", "laposte.desktop-webmail", "laposte.ios", "mail-ru.desktop-webmail", "orange.android",
  "orange.desktop-webmail", "orange.ios", "outlook.android", "outlook.ios", "outlook.macos", "outlook.outlook-com",
  "outlook.windows", "outlook.windows-mail", "protonmail.android", "protonmail.desktop-webmail", "protonmail.ios",
  "rainloop.desktop-webmail", "samsung-email.android", "sfr.android", "sfr.desktop-webmail", "sfr.ios",
  "t-online-de.desktop-webmail", "thunderbird.macos", "thunderbird.windows", "web-de.android", "web-de.desktop-webmail",
  "web-de.ios", "wp-pl.desktop-webmail", "yahoo.android", "yahoo.desktop-webmail", "yahoo.ios",
];

/** Крупные клиенты (основная аудитория): «не работает» здесь заметно людям. */
const MAJOR = new Set([
  "gmail.android", "gmail.desktop-webmail", "gmail.ios",
  "apple-mail.ios", "apple-mail.macos",
  "outlook.outlook-com", "outlook.ios", "outlook.android",
  "yahoo.desktop-webmail", "samsung-email.android",
]);
const OUTLOOK_WORD = new Set(["outlook.windows", "outlook.windows-mail"]);

/**
 * Приёмы, которые ломают вёрстку, если клиент их не понимает: 🔴 при «не работает» в крупном клиенте.
 * Остальное клиент просто игнорирует без вреда (target, комбинаторы, opacity прехедера…) — максимум 🟡.
 */
const RISKY = [
  /^display:(flex|grid)/, /^gap/, /^position/, /^float/, /^background-image/, /^SVG/i, /^<svg>/, /webP/i, /^AVIF/i,
  /^CSS (custom properties|variables)/i, /^calc/, /^object-fit/, /^aspect-ratio/, /^@font-face/, /^<video>/, /^<form>/,
  /^animation/, /^transform/, /^:has/, /^flex/, /^grid/, /^min\(|^max\(|^clamp/, /^<picture>/, /^background-size/,
];
const isRisky = (title) => RISKY.some((re) => re.test(title));
/** Безвредно, если не поддержано: клиент пропускает, письмо выглядит нормально. */
const HARMLESS = new Set([
  "target attribute", "Type selector", "Descendant combinator", "Child combinator", "Adjacent sibling combinator",
  "General sibling combinator", "opacity", "display:none", "word-break", "white-space", "border-spacing",
  "height property", "letter-spacing", "text-transform", "Local anchors", "HTML comments", "<img> element",
  "line-height", "text-decoration", "<body> element", "<head> element", "<html> element", "<meta> element",
  "<style> element", "Class selector", "ID selector", "Attribute selector", "!important", "Comments", ":hover",
  "@media", "prefers-color-scheme", "border-radius", "box-shadow", "max-width", "min-width", "display", "padding",
  "margin", "width property", "border", "background", "background-color", "border-collapse", "font-family",
  "text-align", "vertical-align", "font-weight", "<link> element", "cursor", "outline", "overflow", "visibility",
  "mso-hide", "color-scheme meta tag", "supported-color-schemes meta tag", "position", "clear", "max-height property", "min-width property", "font-size", "align attribute", "!important keyword", "lang attribute", "dir attribute", "role attribute", "aria-label attribute", "title attribute",
]);
const NAMES = {
  aol: "AOL", "apple-mail": "Apple Mail", fastmail: "Fastmail", "free-fr": "Free.fr", gmail: "Gmail", gmx: "GMX",
  hey: "HEY", "ionos-1and1": "IONOS", laposte: "La Poste", "mail-ru": "Mail.ru", orange: "Orange", outlook: "Outlook",
  protonmail: "Proton", rainloop: "RainLoop", "samsung-email": "Samsung Email", sfr: "SFR", "t-online-de": "T-Online",
  thunderbird: "Thunderbird", "web-de": "WEB.DE", "wp-pl": "WP.pl", yahoo: "Yahoo",
};
const PLATFORM = {
  android: "Android", ios: "iOS", macos: "Mac", windows: "Windows", "windows-mail": "Windows Mail",
  "desktop-webmail": "веб", "mobile-webmail": "мобильный веб", "outlook-com": "Outlook.com",
};
export function clientLabel(id) {
  const [family, platform] = String(id).split(".");
  if (id === "outlook.outlook-com") return "Outlook.com";
  return `${NAMES[family] || family} ${PLATFORM[platform] || platform}`.trim();
}

let patched = false;
/** В данных caniemail у части клиентов нет записи по фиче — библиотека тогда падает. Неизвестное = не проверено, не ошибка. */
function patchData() {
  if (patched) return;
  for (const bit of rawData?.data || []) {
    bit.stats ||= {};
    for (const client of CLIENTS) {
      const [family, platform] = client.split(".");
      bit.stats[family] ||= {};
      if (!bit.stats[family][platform]) bit.stats[family][platform] = { 0: "y" };
    }
  }
  patched = true;
}

function lineOf(position) {
  const start = position?.start;
  return start ? { line: start.line, column: start.column } : null;
}

/**
 * html → { ok, summary, features: [{ title, level, line, column, none: [клиенты], partial: [клиенты], notes }], clients: { <id>: { none, partial } } }
 */
/** Клиенты для выбора (что выключить): id, название, группа. */
export function clientCatalog() {
  return CLIENTS.map((id) => ({ id, label: clientLabel(id), family: NAMES[id.split(".")[0]] || id.split(".")[0], major: MAJOR.has(id) || OUTLOOK_WORD.has(id) }));
}

export function clientSupport(html, { clients = ["*"], exclude = [] } = {}) {
  const off = new Set((exclude || []).map(String));
  if (off.size) clients = (clients[0] === "*" ? CLIENTS : clients).filter((c) => !off.has(c));
  if (!clients.length) return { ok: true, features: [], summary: "все клиенты выключены", clients: {}, errors: 0, warnings: 0 };
  const src = String(html || "");
  if (!src.trim()) return { ok: true, features: [], summary: "пустой HTML", clients: {} };
  patchData();
  let result;
  try {
    result = caniemail({ clients, html: src });
  } catch (error) {
    return { ok: false, error: `проверка клиентов не удалась: ${error.message}`, features: [], clients: {} };
  }
  const byTitle = new Map();
  const perClient = {};
  const take = (map, kind) => {
    for (const [client, list] of map || []) {
      for (const issue of list) {
        const key = issue.title;
        if (!byTitle.has(key)) byTitle.set(key, { title: key, none: new Set(), partial: new Set(), notes: new Map(), at: lineOf(issue.position), count: 0 });
        const f = byTitle.get(key);
        f[kind].add(client);
        f.count += 1;
        for (const n of issue.notes || []) if (!f.notes.has(n)) f.notes.set(n, client);
        perClient[client] ||= { none: new Set(), partial: new Set() };
        perClient[client][kind].add(key);
      }
    }
  };
  take(result.issues.errors, "none");
  take(result.issues.warnings, "partial");

  const features = [...byTitle.values()].map((f) => {
    const none = [...f.none]; const partial = [...f.partial].filter((c) => !f.none.has(c));
    const majorNone = none.filter((c) => MAJOR.has(c));
    const wordNone = none.filter((c) => OUTLOOK_WORD.has(c));
    const majorPartial = partial.filter((c) => MAJOR.has(c));
    // position: relative/static клиенты спокойно игнорируют; ломает только absolute/fixed.
    const risky = isRisky(f.title) && !(/^position/.test(f.title) && !/position\s*:\s*(absolute|fixed|sticky)/i.test(src));
    const harmless = !risky && HARMLESS.has(f.title);
    let level = "info";
    if (risky) level = majorNone.length ? "error" : wordNone.length || majorPartial.length ? "warn" : "info";
    else if (!harmless && majorNone.length) level = "warn";
    const progressive = harmless;
    return {
      title: f.title, level, progressive,
      line: f.at?.line ?? null, column: f.at?.column ?? null,
      none: none.map(clientLabel), partial: partial.map(clientLabel),
      majorNone: majorNone.map(clientLabel), outlookWindows: wordNone.length > 0,
      notes: [...f.notes.keys()].slice(0, 3),
    };
  }).sort((a, b) => ({ error: 0, warn: 1, info: 2 }[a.level] - { error: 0, warn: 1, info: 2 }[b.level]) || b.none.length - a.none.length);

  const clientsOut = {};
  for (const [client, v] of Object.entries(perClient)) clientsOut[client] = { label: clientLabel(client), none: [...v.none], partial: [...v.partial].filter((t) => !v.none.has(t)) };
  const errors = features.filter((f) => f.level === "error").length;
  const warns = features.filter((f) => f.level === "warn").length;
  const pool = clients[0] === "*" ? CLIENTS : clients;
  const checked = pool.length;
  const clean = pool.filter((c) => !perClient[c] || !perClient[c].none.size).length;
  return {
    ok: errors === 0,
    source: "caniemail.com",
    summary: `${checked} почтовых клиентов${off.size ? ` (выключено ${off.size})` : ""}: всё работает в ${clean}; 🔴 ${errors} · 🟡 ${warns} · ℹ️ ${features.length - errors - warns}`,
    errors, warnings: warns, features, clients: clientsOut,
  };
}

/** Коротко — для агента и ответов инструментов. */
export function formatClientSupport(r, { limit = 12 } = {}) {
  if (!r || r.error) return r?.error || "нет данных";
  const lines = [r.summary];
  for (const f of r.features.filter((x) => x.level !== "info").slice(0, limit)) {
    const where = f.line ? ` (стр. ${f.line})` : "";
    const who = f.majorNone.length ? f.majorNone.join(", ") : f.outlookWindows ? "Outlook Windows" : f.partial.slice(0, 4).join(", ") + " — частично";
    lines.push(`${f.level === "error" ? "🔴" : "🟡"} ${f.title}${where}: не работает — ${who}${f.progressive ? " (обычно есть запасной вариант)" : ""}`);
  }
  return lines.join("\n");
}
