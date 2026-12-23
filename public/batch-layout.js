/*! RetKit batch-layout — раскладка текстов письма по мастер-шаблону конструктора.
 *
 * Задача. Мастер собран в конструкторе (заголовок, приветствие, абзацы, картинка,
 * подсветка, кнопка, футер). У писем пакета текстов разное количество: где-то три
 * абзаца, где-то один, где-то есть подсветка, где-то нет. Сравнивать «по порядку и
 * по количеству» нельзя — раскладываем по РОЛЯМ:
 *
 *   1. Роль каждого текста письма: подпись в txt («Title: {{…}}», «Button: {{…}}»…)
 *      или по смыслу: первый — заголовок; «Dear Trader,» — приветствие; короткий
 *      последний без точки — кнопка; остальное — абзацы.
 *   2. Роль каждого текстового места мастера — по блоку (sys-title, sys-text…) или по
 *      имени слота (title, text, label…).
 *   3. Своя копия мастера: абзацев больше — блок абзаца копируется (после последнего),
 *      меньше — лишние убираются; роли нет в письме (подсветка) — блок убирается.
 *      Картинки, лого, футер не трогаем.
 *   4. Места получают ${{ ns.block_NN }}$ — NN = номер текста в письме.
 *
 *  API (root.RetKitBatchLayout):
 *   rolesFromTxt(text) → ['title', '', 'button', …] — подписи блоков txt ('' — без подписи)
 *   guessRoles(blocks, labels?) → роль каждого текста
 *   placesOf(canvas) → текстовые места мастера с ролями
 *   layout({ canvas, blocks, labels?, ns, nextUid }) → { canvas, roles, bound, warnings }
 */
(function (root) {
  'use strict';

  const ROLE_BY_BLOCK = {
    'sys-title': [['text', 'title']],
    'sys-subtitle': [['text', 'greeting']],
    'sys-text': [['text', 'text']],
    'sys-button': [['label', 'button']],
    'sys-callout': [['text', 'highlight']],
    'sys-note': [['text', 'note']],
    'sys-outer': [['preheader', 'preheader']],
    'sys-starter': [['title', 'title'], ['hello', 'greeting'], ['body', 'text']],
    'sys-two-buttons': [['primary_label', 'button'], ['secondary_label', 'button']],
  };
  // Не системные блоки — по имени слота.
  const ROLE_BY_SLOT = [
    [/(^|_)preheader(_|$)/i, 'preheader'],
    [/(^|_)(callout|highlight)(_|$)/i, 'highlight'],
    [/(^|_)note(_|$)/i, 'note'],
    [/(^|_)(btn|button|cta)(_|$)|(^|_)label$/i, 'button'],
    [/(^|_)(subtitle|subheading|hello|greeting)(_|$)/i, 'greeting'],
    [/(^|_)(title|heading|headline)(_|$)/i, 'title'],
    [/(^|_)(text|body|paragraph|desc|description|content)(_|$)/i, 'text'],
  ];
  // Роли, блоки которых можно копировать и убирать под количество текстов.
  const ELASTIC = new Set(['text', 'highlight', 'note', 'greeting', 'title', 'button']);
  const LABELS = [
    ['preheader', /^(pre-?header|preheader text|прехедер)$/i],
    ['title', /^(title|heading|headline|заголовок|тайтл)$/i],
    ['greeting', /^(greeting|hello|hi|subtitle|приветствие|подзаголовок)$/i],
    ['button', /^(button|cta|btn|кнопка)$/i],
    ['highlight', /^(highlight|callout|подсветка)$/i],
    ['note', /^(note|footnote|примечание|сноска)$/i],
    ['text', /^(text|body|paragraph|p\s?\d*|текст|абзац)$/i],
  ];
  const GREETING_RE = /^(dear|hi|hello|hey|good (morning|afternoon|evening)|здравствуй|привет|добрый|уважаем|estimad|querid|hola|caro|cara|prezad|olá|ola|cher|chère|bonjour|liebe|lieber|hallo|ciao|gentile|halo|yth|kính|chào|sayın|merhaba|عزيز|مرحب|สวัสดี|เรียน)/i;

  const strip = (t) => String(t == null ? '' : t).replace(/<[^>]+>/g, ' ').replace(/@@/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const token = (ns, i) => '${{ ' + ns + '.block_' + String(i).padStart(2, '0') + ' }}$';
  const clone = (v) => JSON.parse(JSON.stringify(v));

  /** Подписи блоков txt: «Title: {{…}}» → 'title'. По одной на блок {{ }} в порядке файла. */
  function rolesFromTxt(text) {
    const out = [];
    for (const line of String(text || '').replace(/\r\n?/g, '\n').split('\n')) {
      const n = (line.match(/\{\{/g) || []).length;
      if (!n) continue;
      const m = line.match(/^\s*([\p{L}][\p{L}\p{M}\d ]{0,29}):\s*\{\{/u);
      const label = m ? m[1].trim() : '';
      const role = label ? (LABELS.find(([, re]) => re.test(label)) || [''])[0] : '';
      out.push(role);
      for (let i = 1; i < n; i += 1) out.push('');
    }
    return out;
  }

  /** Роль каждого текста письма: подпись, если есть, иначе по смыслу. */
  function guessRoles(blocks, labels) {
    const list = (blocks || []).map(strip);
    const roles = list.map((_, i) => (labels && labels[i]) || '');
    const free = (i) => !roles[i];
    const isButton = (t) => t.length <= 32 && t.split(' ').length <= 5 && !/[.:;,!?]$/.test(t);
    // Заголовок — первый неподписанный, если он не похож на приветствие.
    if (!roles.includes('title')) {
      const i = roles.findIndex((r, n) => !r && list[n]);
      if (i >= 0 && !GREETING_RE.test(list[i]) && list[i].length <= 120) roles[i] = 'title';
    }
    // Приветствие — короткое «Dear Trader,» в начале письма.
    if (!roles.includes('greeting')) {
      for (let i = 0; i < Math.min(3, list.length); i += 1) {
        if (free(i) && list[i].length <= 60 && (GREETING_RE.test(list[i]) || /[,:]$/.test(list[i]))) { roles[i] = 'greeting'; break; }
      }
    }
    // Кнопка — последний короткий текст без точки.
    if (!roles.includes('button')) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        if (!free(i)) continue;
        if (isButton(list[i])) roles[i] = 'button';
        break;
      }
    }
    return roles.map((r, i) => r || (list[i] ? 'text' : 'text'));
  }

  function roleOfSlot(blockId, slotId) {
    const byBlock = ROLE_BY_BLOCK[String(blockId || '')];
    if (byBlock) { const hit = byBlock.find(([s]) => s === slotId); return hit ? hit[1] : null; }
    if (/footer|logo|image|img|social|divider|space/i.test(String(blockId || ''))) return null;
    for (const [re, role] of ROLE_BY_SLOT) if (re.test(String(slotId || ''))) return role;
    return null;
  }

  /** Текстовые места мастера в порядке документа: [{ index, uid, slotId, role }]. */
  function placesOf(canvas) {
    const out = [];
    (canvas || []).forEach((entry, index) => {
      const blockId = entry?.blockId || entry?.id;
      const slotIds = new Set([...Object.keys(entry?.slots || {}), ...(ROLE_BY_BLOCK[blockId] || []).map(([s]) => s)]);
      for (const slotId of slotIds) {
        const role = roleOfSlot(blockId, slotId);
        if (role) out.push({ index, uid: entry.uid, blockId, slotId, role });
      }
    });
    return out;
  }

  function hasChildren(canvas, uid) {
    return canvas.some((e) => String(e?.parentUid) === String(uid));
  }

  /**
   * Своя копия мастера под тексты письма.
   * @param {object} p
   * @param {Array} p.canvas — холст мастера (не меняется)
   * @param {string[]} p.blocks — тексты эталонной локали письма
   * @param {string[]} [p.labels] — подписи из txt (rolesFromTxt)
   * @param {string} p.ns — namespace плейсхолдеров
   * @param {() => number} p.nextUid — новый uid для копий блоков
   */
  function layout({ canvas, blocks, labels, ns, nextUid, slug }) {
    const work = slug ? retrackLinks(clone(canvas || []), slug).canvas : clone(canvas || []);
    const roles = guessRoles(blocks, labels);
    const want = {};
    roles.forEach((r, i) => { (want[r] = want[r] || []).push(i); });
    const warnings = [];
    let uidSeed = 0;
    const newUid = () => (typeof nextUid === 'function' ? nextUid() : `b${Date.now().toString(36)}${(uidSeed += 1)}`);

    // Подгоняем число блоков каждой роли. Только простые блоки (без вложенных) с одной ролью.
    const elasticRoles = new Set([...Object.keys(want), ...placesOf(work).map((p) => p.role)]);
    for (const role of elasticRoles) {
      if (!ELASTIC.has(role)) continue;
      const need = (want[role] || []).length;
      const places = placesOf(work).filter((p) => p.role === role);
      const single = places.filter((p) => (ROLE_BY_BLOCK[p.blockId] || [[p.slotId]]).length === 1 && !hasChildren(work, p.uid));
      if (places.length < need) {
        const last = single[single.length - 1];
        if (!last) {
          if (!places.length) warnings.push(`в мастере нет места для «${role}» — тексты ${want[role].map((i) => `block_${String(i).padStart(2, '0')}`).join(', ')} не попали в письмо`);
          continue;
        }
        let at = work.findIndex((e) => String(e.uid) === String(last.uid));
        for (let k = places.length; k < need; k += 1) {
          const copy = { ...clone(work[at]), uid: newUid() };
          work.splice(at + 1, 0, copy);
          at += 1;
        }
      } else if (places.length > need) {
        let extra = places.length - need;
        for (const p of [...single].reverse()) {
          if (!extra) break;
          const i = work.findIndex((e) => String(e.uid) === String(p.uid));
          if (i >= 0) { work.splice(i, 1); extra -= 1; }
        }
        if (extra) warnings.push(`в мастере остались лишние места «${role}»: ${extra} — уберите вручную`);
      }
    }

    // Привязка: места роли по порядку ← тексты этой роли по порядку.
    const used = {};
    let bound = 0;
    for (const p of placesOf(work)) {
      const list = want[p.role] || [];
      const n = used[p.role] || 0;
      if (n >= list.length) continue;
      used[p.role] = n + 1;
      const entry = work[p.index];
      entry.slots = entry.slots || {};
      entry.slots[p.slotId] = token(ns, list[n]);
      if (!Array.isArray(entry.explicitSlots)) entry.explicitSlots = [];
      if (!entry.explicitSlots.includes(p.slotId)) entry.explicitSlots.push(p.slotId);
      bound += 1;
    }
    return { canvas: work, roles, bound, warnings };
  }

  /**
   * Трекинг ссылок письма: afftrack=mail_<письмо>, retrack=<письмо> — во всех ссылках
   * холста (кнопки, картинки-ссылки, <a href> в тексте). Меняются только эти два
   * параметра и только если они уже есть в ссылке; остальное не трогаем.
   */
  function slugTrack(slug) { return String(slug || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, ''); }
  function retrackValue(value, slug) {
    const s = slugTrack(slug);
    if (!s || typeof value !== 'string' || !/[?&](?:afftrack|retrack)=/i.test(value)) return value;
    return value
      .replace(/([?&](?:amp;)?afftrack=)[^&"'\s<>#]*/gi, `$1mail_${s}`)
      .replace(/([?&](?:amp;)?retrack=)[^&"'\s<>#]*/gi, `$1${s}`);
  }
  function retrackLinks(canvas, slug) {
    let changed = 0;
    const out = (canvas || []).map((entry) => {
      const slots = {};
      let touched = false;
      for (const [id, v] of Object.entries(entry?.slots || {})) {
        const next = retrackValue(v, slug);
        if (next !== v) { touched = true; changed += 1; }
        slots[id] = next;
      }
      return touched ? { ...entry, slots } : entry;
    });
    return { canvas: out, changed };
  }
  /** Ссылки холста и что с ними не так: пустые, «#», http://, трекинг не этого письма. */
  function linksOf(canvas, slug) {
    const s = slugTrack(slug);
    const out = [];
    for (const entry of canvas || []) {
      for (const [id, raw] of Object.entries(entry?.slots || {})) {
        const v = String(raw ?? '');
        // Слот ссылки — href/url/link или …_href/_url/_link (не link_color и прочие настройки).
        const isLinkSlot = /^(href|url|link)$|_(href|url|link)$/i.test(id);
        const urls = isLinkSlot ? [v.trim()] : [...v.matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1]);
        // Пустая ссылка — ошибка только у кнопки: у логотипа и картинки ссылка не обязательна.
        const isButton = /button|cta|btn/i.test(String(entry.blockId || entry.id || '')) || /^(primary|secondary|button|cta)_/i.test(id);
        for (const url of urls) {
          const issues = [];
          if ((!url || url === '#') && isLinkSlot && !isButton) continue;
          if (!url || url === '#') issues.push('у кнопки нет ссылки');
          else if (/^http:\/\//i.test(url)) issues.push('http:// — нужна https://');
          const aff = (url.match(/[?&](?:amp;)?afftrack=([^&"'\s#]*)/i) || [])[1];
          const ret = (url.match(/[?&](?:amp;)?retrack=([^&"'\s#]*)/i) || [])[1];
          if (s && aff != null && aff !== `mail_${s}`) issues.push(`afftrack=${aff}, ждём mail_${s}`);
          if (s && ret != null && ret !== s) issues.push(`retrack=${ret}, ждём ${s}`);
          if (/multi-links/i.test(url) && aff == null) issues.push('multi-links без afftrack');
          out.push({ uid: entry.uid, blockId: entry.blockId || entry.id, slot: id, url: url.slice(0, 200), issues });
        }
      }
    }
    return out;
  }

  /** Тексты письма, которых нет на холсте: номера блоков эталона без плейсхолдера ns. */
  function unplacedOf(canvas, ns, count) {
    const used = new Set();
    const re = new RegExp('\\$\\{\\{\\s*' + String(ns).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.block_(\\d+)\\s*\\}\\}\\$', 'g');
    for (const entry of canvas || []) for (const v of Object.values(entry?.slots || {})) for (const m of String(v ?? '').matchAll(re)) used.add(Number(m[1]));
    const out = [];
    for (let i = 0; i < count; i += 1) if (!used.has(i)) out.push(i);
    return out;
  }

  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  /**
   * Проверка собранного HTML одной локали: то, что ломает письмо в почтовике.
   * → [{ level: 'error'|'warn', message }]
   */
  function htmlIssues(html, { locale = '', slug = '' } = {}) {
    const src = String(html || '');
    const out = [];
    const add = (level, message) => out.push({ level, message });
    if (!src.trim()) { add('error', 'пустой HTML'); return out; }
    const leftover = src.match(/\$\{\{[^}]*\}\}\$/g) || [];
    if (leftover.length) add('error', `несобранные плейсхолдеры: ${[...new Set(leftover)].slice(0, 3).join(', ')}`);
    const o = (src.match(/\{\{/g) || []).length; const c = (src.match(/\}\}/g) || []).length;
    if (o !== c) add('error', `{{ ${o} против }} ${c} — сломана переменная`);
    if (/\{\{\s*\}\}|\bundefined\b|\[object Object\]|>\s*null\s*</.test(src)) add('error', 'в тексте undefined / null / пустая {{ }}');
    // Баланс тегов (комментарии, doctype, conditional comments Outlook — мимо).
    const work = src.replace(/<!--[\s\S]*?-->/g, '').replace(/<!doctype[^>]*>/gi, '').replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '');
    const stack = [];
    let bad = 0;
    for (const m of work.matchAll(/<(\/?)([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
      const tag = m[2].toLowerCase();
      if (VOID.has(tag) || /\/\s*$/.test(m[3])) continue;
      if (!m[1]) { stack.push(tag); continue; }
      const at = stack.lastIndexOf(tag);
      if (at === -1) { bad += 1; continue; }
      if (at !== stack.length - 1) bad += stack.length - 1 - at;
      stack.length = at;
    }
    bad += stack.filter((t) => !['html', 'body', 'head', 'p', 'li', 'td', 'tr'].includes(t)).length;
    if (bad) add('error', `разбалансированы теги: ${bad}`);
    const kb = Math.round(new Blob([src]).size / 1024);
    if (kb >= 102) add('error', `${kb} КБ — Gmail обрежет письмо (лимит ~102 КБ)`);
    else if (kb >= 80) add('warn', `${kb} КБ — близко к обрезке Gmail`);
    // Картинки.
    for (const m of src.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      const srcAttr = (tag.match(/\ssrc=["']([^"']*)["']/i) || [])[1] || '';
      if (!srcAttr) add('error', 'картинка без src');
      else if (/^http:\/\//i.test(srcAttr)) add('warn', `картинка по http:// — ${srcAttr.slice(0, 60)}`);
      else if (!/^(https:)?\/\/|^\{\{|^data:/i.test(srcAttr)) add('error', `картинка с локальным адресом — ${srcAttr.slice(0, 60)}`);
    }
    // Ссылки: трекинг этого письма, https, пустые у кнопок.
    const s = slugTrack(slug);
    for (const m of src.matchAll(/<a\b[^>]*\shref=["']([^"']*)["'][^>]*>/gi)) {
      const url = m[1];
      if (/^(mailto:|tel:|\{\{)/i.test(url)) continue;
      if (/^http:\/\//i.test(url)) add('warn', `ссылка http:// — ${url.slice(0, 70)}`);
      const aff = (url.match(/[?&](?:amp;)?afftrack=([^&"'\s#]*)/i) || [])[1];
      const ret = (url.match(/[?&](?:amp;)?retrack=([^&"'\s#]*)/i) || [])[1];
      if (s && aff != null && aff !== `mail_${s}`) add('error', `afftrack=${aff}, ждём mail_${s}`);
      if (s && ret != null && ret !== s) add('error', `retrack=${ret}, ждём ${s}`);
    }
    // RTL для арабского/урду.
    if (/^(ar|ur|fa|he)(_|$)/i.test(locale) && !/dir=["']rtl["']/i.test(src)) add('error', 'RTL-локаль без dir="rtl"');
    return out;
  }

  /** Номер текста в плейсхолдере слота (или -1). */
  function tokenIndexOf(value, ns) {
    const m = String(value ?? '').match(new RegExp('\\$\\{\\{\\s*' + String(ns).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.block_(\\d+)\\s*\\}\\}\\$'));
    return m ? Number(m[1]) : -1;
  }

  /**
   * Порядок текстов в письме против порядка в файле: тексты идут сверху вниз так же,
   * как блоки в txt? → { ok, sequence: [номера по порядку в письме], swaps: [[выше, ниже]…] }
   */
  function orderIssues(canvas, ns) {
    const sequence = [];
    for (const p of placesOf(canvas)) {
      const n = tokenIndexOf((canvas[p.index]?.slots || {})[p.slotId], ns);
      if (n >= 0) sequence.push(n);
    }
    const swaps = [];
    for (let i = 1; i < sequence.length; i += 1) if (sequence[i] < sequence[i - 1]) swaps.push([sequence[i - 1], sequence[i]]);
    return { ok: !swaps.length, sequence, swaps };
  }

  /**
   * Выстроить тексты по порядку файла: места остаются где были, плейсхолдеры в них
   * раскладываются по возрастанию. Внутри роли (абзацы с абзацами) — чтобы заголовок
   * не стал кнопкой; если порядок нарушен между ролями — это видно в orderIssues, но
   * менять роли местами без человека нельзя.
   */
  function fixOrder(canvas, ns) {
    const work = clone(canvas || []);
    const byRole = {};
    for (const p of placesOf(work)) {
      const n = tokenIndexOf((work[p.index]?.slots || {})[p.slotId], ns);
      if (n >= 0) (byRole[p.role] = byRole[p.role] || []).push({ p, n });
    }
    let changed = 0;
    for (const list of Object.values(byRole)) {
      const sorted = list.map((x) => x.n).sort((a, b) => a - b);
      list.forEach((x, i) => {
        if (x.n === sorted[i]) return;
        const entry = work[x.p.index];
        entry.slots[x.p.slotId] = String(entry.slots[x.p.slotId]).replace(/(block_)\d+/, `$1${String(sorted[i]).padStart(2, '0')}`);
        changed += 1;
      });
    }
    return { canvas: work, changed, after: orderIssues(work, ns) };
  }

  root.RetKitBatchLayout = { rolesFromTxt, guessRoles, placesOf, layout, roleOfSlot, retrackValue, retrackLinks, linksOf, unplacedOf, htmlIssues, orderIssues, fixOrder, tokenIndexOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
