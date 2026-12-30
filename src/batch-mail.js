/**
 * src/batch-mail.js — пакетная сборка однотипных писем по эталону.
 *
 * Задача. Двадцать простых писем одной формы (системные, уведомления):
 * вёрстка у всех одна, отличаются только тексты. Верстать каждое руками —
 * двадцать раз одно и то же, и двадцать мест для ошибки. Здесь вёрстка
 * берётся один раз — из эталона, — а письма собираются из текстов.
 *
 * Вход:
 *   - эталон: письмо студии, в котором тексты стоят плейсхолдерами
 *     ${{ <ns>.block_NN }}$ одного своего namespace (футер и прочие
 *     встроенные namespace не в счёт — они общие);
 *   - папки писем: <имя-письма>/<локаль>.txt (как в базе: «Subject: …»
 *     первой строкой, дальше блоки {{ … }}) или <локаль>.json
 *     ({ subject?, block_00, block_01, … });
 *   - фиксированный список локалей.
 *
 * Для каждого письма: копия эталона под новым именем → namespace эталона
 * заменён на свой → тексты в vendor/data/<локаль>/<ns>.json → сборка всех
 * локалей → проверки (локали, текст, HTML) → карточка с вердиктом.
 *
 * Ничего не перезаписывается молча: письмо или namespace с таким именем уже
 * есть — это конфликт в плане, и решает человек (overwrite).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { copyMail, mailPaths, mailExists, localeDataDir } from "./mail-store.js";
import { validateHtml } from "./html-validate.js";
import "../public/locale-lint-data.js";
import "../public/locale-lint.js";
import "../public/text-quality.js";

const LocaleLint = globalThis.RetKitLocaleLint;
const TQ = globalThis.RetKitTextQuality;

const LOCALE_RE = /^[a-z]{2}(?:_[A-Za-z]{2,4})?$/;
const TOKEN_RE = /\$\{\{\s*([A-Za-z0-9_-]+)\.block_(\d+)\s*\}\}\$/g;
const TEMPLATE_EXT = /\.(?:pug|jade|html)$/i;

const TRANSLIT = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };

/** Имя письма из имени папки: «Password Reset» → password-reset. */
export function mailSlug(name) {
  return String(name || "").trim().toLowerCase().normalize("NFC")
    .replace(/[а-яё]/g, (c) => TRANSLIT[c] ?? "") // «Депозит» → depozit, как в конструкторе
    .normalize("NFKD").replace(/\p{M}/gu, "") // Depósito → deposito, а не dep-sito
    .replace(/^mail-/, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
/** Namespace письма: тот же slug, но через подчёркивание (как в базе). */
export function namespaceFor(slug) {
  return String(slug || "").replace(/-/g, "_");
}

/** Код локали из имени файла: en.txt, EN_US.json, pt-BR.txt → en, en_US, pt_BR. */
export function localeFromFile(fileName) {
  const base = path.basename(String(fileName || "")).replace(/\.(txt|json)$/i, "");
  const m = base.match(/^([A-Za-z]{2})(?:[-_]([A-Za-z]{2,4}))?$/);
  if (!m) return "";
  return m[2] ? `${m[1].toLowerCase()}_${m[2].length === 2 ? m[2].toUpperCase() : m[2]}` : m[1].toLowerCase();
}

/** Тема из txt: первая строка вида «Subject: …» / «Тема: …» / «Assunto: …» вне блоков. */
export function subjectFromTxt(raw) {
  const text = String(raw || "").replace(/\r\n?/g, "\n");
  const outside = text.replace(/\{\{[\s\S]*?\}\}/g, "\n");
  for (const line of outside.split("\n")) {
    // (\S.*?) — подпись блока «Title: {{…}}» без самого блока пуста и темой не считается.
    const m = line.match(/^\s*[\p{L}][\p{L}\p{M} ]{0,29}:\s*(\S.*?)\s*$/u);
    if (m && m[1]) return m[1];
  }
  return "";
}

/** Один файл локали → { blocks[], subject }. */
export function parseLocaleText(fileName, text) {
  const raw = String(text || "");
  if (/\.json$/i.test(fileName)) {
    let data;
    try { data = JSON.parse(raw); } catch (error) { return { error: `не JSON: ${error.message}` }; }
    const keys = Object.keys(data || {}).filter((k) => /^block_\d+$/.test(k)).sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)));
    return { blocks: keys.map((k) => String(data[k] ?? "")), subject: String(data.subject || "") };
  }
  const blocks = [];
  const re = /\{\{([\s\S]*?)\}\}/g;
  let m;
  const norm = raw.replace(/\r\n?/g, "\n");
  while ((m = re.exec(norm))) blocks.push(m[1].trim());
  return { blocks, subject: subjectFromTxt(norm) };
}

/**
 * Файлы, как их отдал браузер (перетащили папку) или агент:
 * [{ path: "Password reset/en.txt", text }] → [{ name, slug, locales: { en: {blocks, subject} }, problems[] }]
 * Папка верхнего уровня (сама «пачка») отбрасывается: письмо — это папка, в которой лежат файлы локалей.
 */
export function parseBatchFiles(files) {
  const byMail = new Map();
  const loose = [];
  for (const file of Array.isArray(files) ? files : []) {
    const parts = String(file?.path || "").replace(/\\/g, "/").split("/").filter(Boolean);
    if (parts.length < 2) { loose.push(parts.join("/")); continue; }
    const fileName = parts[parts.length - 1];
    if (/^\./.test(fileName) || !/\.(txt|json)$/i.test(fileName)) continue;
    const mailName = parts[parts.length - 2];
    const locale = localeFromFile(fileName);
    if (!byMail.has(mailName)) byMail.set(mailName, { name: mailName, slug: mailSlug(mailName), locales: {}, problems: [] });
    const item = byMail.get(mailName);
    if (!locale) { item.problems.push(`${fileName}: имя файла не похоже на локаль (en.txt, es.json…)`); continue; }
    const parsed = parseLocaleText(fileName, file?.text);
    if (parsed.error) { item.problems.push(`${fileName}: ${parsed.error}`); continue; }
    item.locales[locale] = { blocks: parsed.blocks, subject: parsed.subject };
  }
  const items = [...byMail.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { items, loose };
}

/** Встроенные namespace (футер и т.п.) — общие, их эталон не делит с письмами. */
export function builtinNamespaces(repoRoot) {
  try {
    const data = JSON.parse(readFileSync(path.join(repoRoot, "data", "builtin-namespaces.json"), "utf8"));
    return new Set((data?.namespaces || []).map((n) => String(n?.name || "")).filter(Boolean));
  } catch { return new Set(); }
}

function listTemplateFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listTemplateFiles(full));
    else if (TEMPLATE_EXT.test(entry.name)) out.push(full);
  }
  return out;
}

/**
 * Что за эталон: его собственный namespace и сколько в нём блоков.
 * Тексты эталона (vendor/data/<локаль>/<ns>.json) — образец для сверки.
 */
export function masterInfo(repoRoot, brand, master) {
  const paths = mailPaths(repoRoot, brand, master);
  if (!existsSync(paths.mailRoot)) throw new Error(`эталон ${paths.brand}/${paths.mail} не найден`);
  const builtin = builtinNamespaces(repoRoot);
  const used = new Map();
  for (const file of listTemplateFiles(path.join(paths.mailRoot, "app"))) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(TOKEN_RE)) {
      if (builtin.has(m[1])) continue;
      const set = used.get(m[1]) || new Set();
      set.add(Number(m[2]));
      used.set(m[1], set);
    }
  }
  if (!used.size) throw new Error(`в эталоне ${paths.mail} нет плейсхолдеров \${{ ns.block_NN }}$ — сначала расставьте их (retkit_place_placeholders)`);
  if (used.size > 1) throw new Error(`в эталоне несколько своих namespace (${[...used.keys()].join(", ")}) — нужен один`);
  const [ns, indexes] = [...used.entries()][0];
  const sorted = [...indexes].sort((a, b) => a - b);
  const count = sorted[sorted.length - 1] + 1;
  const gaps = [];
  for (let i = 0; i < count; i += 1) if (!indexes.has(i)) gaps.push(i);
  const dataDir = localeDataDir(repoRoot);
  const sample = {};
  try {
    const en = JSON.parse(readFileSync(path.join(dataDir, "en", `${ns}.json`), "utf8"));
    for (let i = 0; i < count; i += 1) sample[i] = String(en[`block_${String(i).padStart(2, "0")}`] ?? "");
  } catch { /* у эталона может не быть текстов — не страшно */ }
  return { brand: paths.brand, mail: paths.mail, namespace: ns, blockCount: count, gaps, sample };
}

/**
 * План пакета без записи: что соберётся, чего не хватает, где конфликт.
 * @returns {{ok, master, locales, items:[{name, mail, namespace, status, problems[], missingLocales[], extraLocales[]}]}}
 */
export function planBatch({ repoRoot, brand, master, locales, items, overwrite = false }) {
  const info = masterInfo(repoRoot, brand, master);
  const wanted = (Array.isArray(locales) ? locales : []).map(String).filter((l) => LOCALE_RE.test(l));
  if (!wanted.length) throw new Error("нужен список локалей, например [en, es, pt]");
  const dataDir = localeDataDir(repoRoot);
  const seen = new Set();
  const planned = (items || []).map((item) => {
    const slug = mailSlug(item.slug || item.name);
    const ns = namespaceFor(slug);
    const problems = [...(item.problems || [])];
    const given = Object.keys(item.locales || {});
    const missingLocales = wanted.filter((l) => !item.locales?.[l]);
    const extraLocales = given.filter((l) => !wanted.includes(l));
    if (!slug) problems.push("пустое имя письма");
    if (seen.has(slug)) problems.push(`имя ${slug} повторяется в пакете`);
    seen.add(slug);
    if (slug && slug === mailSlug(info.mail)) problems.push("имя совпадает с эталоном");
    for (const l of wanted) {
      const loc = item.locales?.[l];
      if (!loc) continue;
      if (loc.blocks.length !== info.blockCount) problems.push(`${l}: блоков ${loc.blocks.length}, в эталоне ${info.blockCount}`);
      if (!loc.subject) problems.push(`${l}: нет темы (строка «Subject: …» в начале файла)`);
    }
    const conflicts = [];
    if (slug && mailExists(repoRoot, brand, slug)) conflicts.push(`письмо mail-${slug} уже есть в ${info.brand}`);
    if (ns && wanted.some((l) => existsSync(path.join(dataDir, l, `${ns}.json`))) && !mailExists(repoRoot, brand, slug)) conflicts.push(`namespace ${ns} уже занят другим письмом`);
    const blocked = problems.length > 0 || (conflicts.length > 0 && !overwrite);
    const needsTranslation = missingLocales.length > 0;
    return {
      name: item.name, mail: `mail-${slug}`, slug, namespace: ns,
      status: blocked ? "blocked" : needsTranslation ? "needs_translation" : "ready",
      problems, conflicts, missingLocales, extraLocales,
      hasReference: Boolean(item.locales?.en || item.locales?.[wanted[0]]),
    };
  });
  return {
    ok: planned.every((p) => p.status === "ready"),
    master: info,
    locales: wanted,
    items: planned,
    summary: `${planned.length} писем: готовы ${planned.filter((p) => p.status === "ready").length}, нужен перевод ${planned.filter((p) => p.status === "needs_translation").length}, ошибки ${planned.filter((p) => p.status === "blocked").length}`,
  };
}

async function rewriteNamespace(dir, from, to) {
  const re = new RegExp(`(\\$\\{\\{\\s*)${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\.block_\\d+\\s*\\}\\}\\$)`, "g");
  let changed = 0;
  for (const file of listTemplateFiles(dir)) {
    const text = await readFile(file, "utf8");
    const next = text.replace(re, `$1${to}$2`);
    if (next !== text) { await writeFile(file, next); changed += 1; }
  }
  return changed;
}

function localeJson(loc) {
  const out = {};
  loc.blocks.forEach((text, i) => { out[`block_${String(i).padStart(2, "0")}`] = text; });
  if (loc.subject) out.subject = loc.subject;
  return out;
}

/** Проверки собранного письма: локали (язык, пропуски, перевод), редактура, HTML. */
export function reviewBuilt({ item, locales, htmlByLocale }) {
  const blocksByLocale = {};
  for (const l of locales) if (item.locales?.[l]) blocksByLocale[l] = item.locales[l].blocks;
  const lint = Object.keys(blocksByLocale).length > 1 && LocaleLint ? LocaleLint.lint({ locales: blocksByLocale }) : null;
  const text = TQ ? TQ.checkLocales({ locales: blocksByLocale }) : null;
  const subjects = TQ ? TQ.checkItems(locales.filter((l) => item.locales?.[l]).map((l) => ({ id: l, role: "subject", locale: l, text: item.locales[l].subject }))) : null;
  const html = {};
  let htmlErrors = 0;
  for (const [l, h] of Object.entries(htmlByLocale)) {
    const v = validateHtml(h);
    const leftover = (h.match(/\$\{\{[^}]*\}\}\$/g) || []).length;
    const kb = Math.round(Buffer.byteLength(h, "utf8") / 1024);
    html[l] = { ok: v.ok && !leftover, issues: v.count, leftoverPlaceholders: leftover, kb };
    if (!html[l].ok) htmlErrors += 1;
    if (kb >= 102) htmlErrors += 1;
  }
  const errors = (lint && !lint.ok ? 1 : 0) + (text?.errors || 0) + (subjects?.errors || 0) + htmlErrors;
  const warnings = (text?.warnings || 0) + (subjects?.warnings || 0);
  return {
    verdict: errors ? "red" : warnings ? "yellow" : "green",
    errors, warnings,
    lint: lint ? (LocaleLint.format(lint, { detail: "errors" }) || lint.summary) : "одна локаль — сравнивать не с чем",
    text: text && TQ ? TQ.format(text, { detail: "all", limit: 20 }) : "",
    subjects: subjects && TQ ? TQ.format(subjects, { detail: "all", limit: 20 }) : "",
    html,
  };
}

/**
 * Собрать пакет. build({brand, mail, locales}) → Promise — запускает сборку
 * (в сервере — tools/build-mail.js), в тестах подменяется.
 */
export async function runBatch({ repoRoot, brand, master, locales, items, overwrite = false, actor = null, readOnly = false, build, onProgress = () => {} }) {
  const plan = planBatch({ repoRoot, brand, master, locales, items, overwrite });
  const info = plan.master;
  const dataDir = localeDataDir(repoRoot);
  const results = [];
  for (const [index, p] of plan.items.entries()) {
    const item = items.find((it) => mailSlug(it.slug || it.name) === p.slug) || items[index];
    if (p.status === "blocked") { results.push({ ...p, built: false, review: null }); continue; }
    const present = plan.locales.filter((l) => item.locales?.[l]);
    onProgress({ index, total: plan.items.length, name: p.name, stage: "сборка" });
    try {
      if (overwrite && mailExists(repoRoot, brand, p.slug)) {
        const target = mailPaths(repoRoot, brand, p.slug);
        await rm(target.mailRoot, { recursive: true, force: true });
      }
      const { target } = await copyMail(repoRoot, { brand, mail: info.mail, newName: p.slug, actor, readOnly });
      await rewriteNamespace(path.join(target.mailRoot, "app"), info.namespace, p.namespace);
      for (const l of present) {
        await mkdir(path.join(dataDir, l), { recursive: true });
        await writeFile(path.join(dataDir, l, `${p.namespace}.json`), `${JSON.stringify(localeJson(item.locales[l]), null, 2)}\n`);
      }
      await build({ brand: info.brand, mail: p.slug, locales: present });
      const htmlByLocale = {};
      for (const l of present) {
        const file = path.join(target.distRoot, l, "index.html");
        if (existsSync(file)) htmlByLocale[l] = await readFile(file, "utf8");
      }
      const notBuilt = present.filter((l) => !htmlByLocale[l]);
      const review = reviewBuilt({ item, locales: present, htmlByLocale });
      if (notBuilt.length) { review.verdict = "red"; review.errors += notBuilt.length; review.notBuilt = notBuilt; }
      results.push({ ...p, built: true, builtLocales: Object.keys(htmlByLocale), review });
    } catch (error) {
      results.push({ ...p, built: false, error: error.message, review: { verdict: "red", errors: 1, warnings: 0 } });
    }
  }
  const count = (v) => results.filter((r) => r.review?.verdict === v).length;
  return {
    master: { brand: info.brand, mail: info.mail, namespace: info.namespace, blockCount: info.blockCount },
    locales: plan.locales,
    results,
    summary: `собрано ${results.filter((r) => r.built).length}/${results.length}: ✓${count("green")} 🟡${count("yellow")} 🔴${count("red")}${results.some((r) => r.status === "blocked") ? `, не собраны (ошибки в текстах/конфликт): ${results.filter((r) => r.status === "blocked").length}` : ""}`,
  };
}

/** Короткий отчёт для агента. */
export function formatBatch(result) {
  const mark = { green: "✓", yellow: "🟡", red: "🔴" };
  const lines = [result.summary || ""];
  for (const r of result.results || result.items || []) {
    const v = r.review?.verdict;
    const head = `${v ? mark[v] : r.status === "ready" ? "✓" : r.status === "needs_translation" ? "🌐" : "🔴"} ${r.mail} (${r.name})`;
    const extra = [];
    if (r.problems?.length) extra.push(...r.problems.map((x) => `   🔴 ${x}`));
    if (r.conflicts?.length) extra.push(...r.conflicts.map((x) => `   ⚠ ${x}`));
    if (r.missingLocales?.length) extra.push(`   🌐 нет локалей: ${r.missingLocales.join(", ")}`);
    if (r.error) extra.push(`   🔴 ${r.error}`);
    if (r.review?.notBuilt?.length) extra.push(`   🔴 не собрались: ${r.review.notBuilt.join(", ")}`);
    if (r.review && r.review.verdict !== "green") {
      for (const block of [r.review.lint, r.review.subjects, r.review.text]) {
        for (const line of String(block || "").split("\n").slice(1, 8)) if (line.trim()) extra.push(`   ${line}`);
      }
      for (const [l, h] of Object.entries(r.review.html || {})) if (!h.ok || h.kb >= 102) extra.push(`   🔴 ${l}: HTML ${h.issues} ошибок, несобранных плейсхолдеров ${h.leftoverPlaceholders}, ${h.kb} КБ`);
    }
    lines.push(head, ...extra);
  }
  return lines.join("\n");
}
