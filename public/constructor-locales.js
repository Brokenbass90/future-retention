/**
 * constructor-locales.js — локали прямо в конструкторе, без вкладки «Код».
 *
 * Как во вкладке «Код» и в RetKit для MoEngage:
 *   📁 папка с локалями (en.txt, fr.txt… или JSON из email-base/vendor/data) →
 *   тексты блоков привязываются к строкам локали плейсхолдером ${{ ns.block_NN }}$
 *   (вручную в свойствах блока, кнопкой «Расставить» или агентом через
 *   retkit_update_canvas_block) → превью на любой локали (ar/ur — сразу RTL) →
 *   «⬇ ZIP» — готовый HTML каждой локали.
 *
 * Плейсхолдер — тот же, что пишет «✱ Плейсхолдеры» во вкладке «Код», поэтому
 * письмо, сохранённое из конструктора, в «Коде» подставляет локали само.
 * Проверка локалей — общая public/locale-lint.js: красная точка = есть 🔴.
 *
 * Хранение: localStorage этого браузера (как всё в студии — у каждого своё).
 * Конструктор подключает модуль через mount({...}) — сам модуль canvas не трогает.
 */
(function (root) {
  'use strict';

  const STORE_KEY = 'retkit-constructor-locales-v1';
  const RTL = new Set(['ar', 'ur', 'fa', 'he']);
  const LANG_CODES = [
    'ar', 'az', 'bg', 'bn', 'cs', 'da', 'de', 'el', 'en', 'es', 'et', 'fa', 'fi', 'fr', 'he', 'hi', 'hl', 'hr', 'hu',
    'id', 'it', 'ja', 'ka', 'kk', 'ko', 'lt', 'lv', 'mk', 'ms', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl', 'sq',
    'sr', 'sv', 'th', 'tl', 'tr', 'uk', 'ur', 'uz', 'vi', 'zh', 'cn', 'ge', 'se',
  ];
  const TOKEN_RE = /\$\{\{\s*([A-Za-z0-9_-]+)\.block_(\d+)\s*\}\}\$/g;

  let data = load();       // { name, ref, locales: {code: string[]}, order: [code] } | null
  let active = 'original'; // 'original' = эталон без пометки локали
  let host = null;         // колбэки конструктора из mount()
  let lint = null;         // результат RetKitLocaleLint.lint

  function load() {
    try {
      const raw = JSON.parse(root.localStorage?.getItem(STORE_KEY) || 'null');
      if (raw && raw.name && raw.locales && typeof raw.locales === 'object') return raw;
    } catch {}
    return null;
  }
  function save() {
    try {
      if (data) root.localStorage?.setItem(STORE_KEY, JSON.stringify(data));
      else root.localStorage?.removeItem(STORE_KEY);
    } catch {}
    // Пакет: правки локалей (✎, тема) остаются у того письма, которое сейчас открыто.
    if (batch && data && batch.items[batch.current]) { batch.items[batch.current].data = JSON.parse(JSON.stringify(data)); saveBatch(); }
  }

  // ─── Пакет писем на одном мастере ─────────────────────────────────────────
  // На холсте — мастер-шаблон, его тексты привязаны к ${{ ns.block_NN }}$. Перетащили
  // папку с папками писем (<письмо>/<локаль>.txt) — каждое письмо становится вкладкой
  // со своим набором локалей под тем же ns. Переключили вкладку — превью, ZIP и
  // «→ UCC» работают с этим письмом. Хранится в этом браузере, как и локали.
  const BATCH_KEY = 'retkit-constructor-batch-v1';
  let batch = loadBatch(); // { ns, master, items: [{ title, slug, data, problems[] }], current }
  function loadBatch() {
    try {
      const b = JSON.parse(root.localStorage?.getItem(BATCH_KEY) || 'null');
      if (b && Array.isArray(b.items) && b.items.length) return b;
    } catch {}
    return null;
  }
  function saveBatch() {
    try {
      if (batch) root.localStorage?.setItem(BATCH_KEY, JSON.stringify(batch));
      else root.localStorage?.removeItem(BATCH_KEY);
      storeWarned = false;
    } catch {
      // Место в браузере кончилось: пакет живёт только до закрытия вкладки. Молчать нельзя.
      if (!storeWarned) { storeWarned = true; host?.toast?.('⚠ Пакет не помещается в память браузера: после F5 правки пропадут. Выгрузите ZIP или разбейте пакет на части.'); }
    }
  }
  let storeWarned = false;
  // Кириллица в имени папки («Депозит») — латиницей: иначе у всех таких писем было бы одно имя «mail».
  const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  const slugOf = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[а-яё]/g, (c) => TRANSLIT[c] ?? '')
    .normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'mail';
  /** Имя письма, которого ещё нет в пакете: одинаковые имена затёрли бы друг друга в ZIP, «Коде» и UCC. */
  function uniqueSlug(title, taken) {
    const base = slugOf(title);
    let slug = base;
    for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
    taken.add(slug);
    return slug;
  }
  const clone = (v) => JSON.parse(JSON.stringify(v));

  const pad = (n) => String(n).padStart(2, '0');
  const token = (name, i) => '${{ ' + name + '.block_' + pad(i) + ' }}$';
  const norm = (s) => String(s || '').replace(/@@/g, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const short = (s, n = 42) => { const t = String(s || '').replace(/@@/g, '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n)}…` : t; };

  // ─── Чтение папки ──────────────────────────────────────────────────────────

  function safeName(value) {
    const cleaned = String(value || '').normalize('NFKD').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    return cleaned || 'mail-locales';
  }

  /** 10651_TR_TR_APPROVED.txt → tr, en_US.txt → en, email_DE.txt → de (как во вкладке «Код»). */
  function localeCodeOf(filename) {
    const base = String(filename || '').replace(/\.(txt|json)$/i, '').toLowerCase();
    let m = base.match(/^\d+_([a-z]{2})_[a-z]{2,3}(?:_|$)/);
    if (m && LANG_CODES.includes(m[1])) return m[1];
    m = base.match(/^([a-z]{2})[-_][a-z]{2,3}(?:[-_]|$)/);
    if (m && LANG_CODES.includes(m[1])) return m[1];
    for (const code of LANG_CODES) if (new RegExp(`(?:^|[_\\-])${code}(?:[_\\-]|$)`, 'i').test(base)) return code;
    m = base.match(/^([a-z]+)/);
    return m ? m[1] : base;
  }

  /** Локаль с регионом из имени файла: pt_BR.txt → pt_BR, 10651_PT_BR_APPROVED.txt → pt_BR, pt.txt → ''. */
  function regionalCodeOf(filename) {
    const base = String(filename || '').replace(/\.(txt|json)$/i, '');
    const m = base.match(/^(?:\d+_)?([a-z]{2})[-_]([a-z]{2})(?:[-_]|$)/i);
    return m && LANG_CODES.includes(m[1].toLowerCase()) ? `${m[1].toLowerCase()}_${m[2].toUpperCase()}` : '';
  }
  /**
   * Файлы письма → локали. Регион отбрасывается (en_US → en), пока он не нужен, чтобы различить
   * два файла одного языка: pt.txt и pt_BR.txt — это две локали, а не одна поверх другой.
   */
  function assignLocales(entries) {
    const groups = new Map();
    for (const file of entries) {
      const code = localeCodeOf(file.name);
      if (!groups.has(code)) groups.set(code, []);
      groups.get(code).push(file);
    }
    const out = []; const dropped = [];
    for (const [code, list] of groups) {
      // Имя без региона — главное (pt.txt), дальше «родной» регион (pt_PT), дальше по порядку.
      const rank = (f) => { const r = regionalCodeOf(f.name); return !r ? 0 : r.toLowerCase() === `${code}_${code}` ? 1 : 2; };
      const sorted = [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
      const taken = new Set();
      sorted.forEach((file, i) => {
        const as = i === 0 ? code : regionalCodeOf(file.name);
        if (!as || taken.has(as)) { dropped.push(`${file.name}: локаль ${code} уже взята из ${sorted[0].name} — файл не загружен`); return; }
        taken.add(as);
        out.push({ file, code: as });
      });
    }
    return { files: out, dropped };
  }

  /** То, что при загрузке молча сдвинуло бы или обрезало тексты: {{переменная}} в теме или внутри блока. */
  function txtProblems(text) {
    const out = [];
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    const first = lines.find((l) => l.trim()) || '';
    const m = first.match(/^\s*[\p{L}][\p{L}\p{M} ]{0,29}:\s*(.*)$/u);
    if (m && /\{\{[^{}]*\}\}/.test(m[1]) && m[1].replace(/\{\{[^{}]*\}\}/g, '').trim()) out.push('в теме {{переменная}} — она встала отдельным текстом и сдвинула остальные; уберите её из файла и впишите тему в поле Subject');
    if (/\{\{(?:(?!\}\})[\s\S])*\{\{/.test(String(text || ''))) out.push('{{ внутри {{ }} — текст обрезан на вложенной или незакрытой скобке');
    return out;
  }

  /** TXT: {{ блок }} {{ блок }}…; JSON (email-base): значения по порядку ключей. */
  function parseLocale(text, filename) {
    if (/\.json$/i.test(filename)) {
      const out = [];
      const walk = (v) => {
        if (typeof v === 'string') out.push(v);
        else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') Object.keys(v).sort().forEach((k) => walk(v[k]));
      };
      const json = JSON.parse(text);
      // Формат базы: block_00, block_01… + subject. Тема — не текст письма, порядок — по номеру.
      const keys = json && typeof json === 'object' && !Array.isArray(json) ? Object.keys(json).filter((k) => /^block_\d+$/.test(k)) : [];
      if (keys.length) return keys.sort((a, b) => Number(a.slice(6)) - Number(b.slice(6))).map((k) => String(json[k] ?? ''));
      if (json && typeof json === 'object' && !Array.isArray(json)) delete json.subject;
      walk(json);
      return out;
    }
    const blocks = [];
    const re = /\{\{([\s\S]*?)\}\}/g;
    let m;
    const normalized = String(text || '').replace(/\r\n?/g, '\n')
      .split('\n').filter((line) => !LABEL_LINE_RE.test(line) || line.includes('{{')).join('\n');
    while ((m = re.exec(normalized)) !== null) blocks.push(m[1].trim());
    return blocks;
  }

  // «Subject: …», «Assunto: …», «Тема: …» — подпись первой строкой txt: тема письма для UCC.
  const LABEL_LINE_RE = /^\s*[\p{L}][\p{L}\p{M} ]{0,29}:(\s|$)/u;
  function subjectFromTxt(text) {
    for (const line of String(text || '').replace(/\r\n?/g, '\n').split('\n')) {
      if (line.includes('{{')) continue;
      const m = line.match(/^\s*[\p{L}][\p{L}\p{M} ]{0,29}:\s*(.+?)\s*$/u);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  /** Номер блока, который идёт строкой «Preheader: {{…}}» в txt (или -1). */
  function preheaderIndexFromTxt(text) {
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    let count = 0;
    for (const line of lines) {
      const label = line.match(/^\s*([\p{L}][\p{L}\p{M} ]{0,29}):\s*\{\{/u);
      if (label && /^(pre-?header|прехедер|preheader text)$/i.test(label[1].trim())) return count;
      count += (line.match(/\{\{/g) || []).length;
    }
    return -1;
  }

  async function importFiles(fileList) {
    const files = [...(fileList || [])].filter((f) => /\.(txt|json)$/i.test(f.name));
    if (!files.length) { host?.toast?.('В папке нет .txt / .json локалей'); return; }
    // Выбрали папку с папками писем (или пакет уже открыт) — это пакет, как при перетаскивании.
    // Иначе одинаковые en.txt разных писем легли бы один поверх другого.
    const folders = new Set(files.map((f) => String(f.webkitRelativePath || '').split('/').slice(0, -1).join('/')));
    if (folders.size > 1 || batch) {
      const list = [];
      for (const f of files) list.push({ path: f.webkitRelativePath || f.name, name: f.name, text: await f.text() });
      await importDropped(list);
      return;
    }
    const first = files[0].webkitRelativePath || '';
    const name = safeName(first.includes('/') ? first.split('/')[0] : 'mail-locales');
    const locales = {};
    const subjects = {};
    const preheaders = {};
    const assigned = assignLocales(files);
    const rejected = [...assigned.dropped];
    for (const { file, code } of assigned.files) {
      const text = await file.text();
      if (/\.txt$/i.test(file.name) && root.LocaleValidator) {
        const v = root.LocaleValidator.validate(text, file.name);
        if (!v.ok) { rejected.push(`${file.name}: ${v.reason}`); continue; }
      }
      try {
        const blocks = parseLocale(text, file.name);
        if (blocks.length) {
          locales[code] = blocks;
          if (/\.txt$/i.test(file.name)) {
            subjects[code] = subjectFromTxt(text);
            const pre = preheaderIndexFromTxt(text);
            if (pre >= 0) preheaders[code] = pre;
          } else {
            try { const j = JSON.parse(text); if (typeof j?.subject === 'string') subjects[code] = j.subject; } catch {}
          }
        }
        else rejected.push(`${file.name}: нет блоков {{ }}`);
      } catch (error) { rejected.push(`${file.name}: ${error.message}`); }
    }
    const codes = Object.keys(locales);
    if (!codes.length) { host?.toast?.(`Локали не загружены. ${rejected.join('; ')}`); return; }
    const ref = codes.includes('en') ? 'en' : codes.find((c) => /^en/.test(c)) || codes[0];
    const order = [ref, ...codes.filter((c) => c !== ref).sort()];
    data = { name, ref, locales, order, subjects, preheaderBlock: preheaders[ref] ?? Object.values(preheaders)[0] ?? null };
    active = 'original';
    save();
    relint();
    render();
    host?.toast?.(`Локали «${name}»: ${codes.length}${rejected.length ? `, отвергнуто ${rejected.length}` : ''}. Клик по имени набора — block_00 в буфер; наведите на текст в письме и ⌘V.`);
    host?.onChange?.();
    host?.onImported?.(data);
  }

  /** Тексты одной папки письма ([{ name, text }]) → локали, темы, прехедер. */
  function buildSet(entries) {
    const assigned = assignLocales(entries);
    const locales = {}; const subjects = {}; const preheaders = {}; const rejected = [...assigned.dropped]; const labels = {};
    for (const { file, code } of assigned.files) {
      const text = String(file.text || '');
      if (/\.txt$/i.test(file.name)) for (const p of txtProblems(text)) rejected.push(`${file.name}: ${p}`);
      if (/\.txt$/i.test(file.name) && root.RetKitBatchLayout) labels[code] = root.RetKitBatchLayout.rolesFromTxt(text);
      if (/\.txt$/i.test(file.name) && root.LocaleValidator) {
        const v = root.LocaleValidator.validate(text, file.name);
        if (!v.ok) { rejected.push(`${file.name}: ${v.reason}`); continue; }
      }
      try {
        const blocks = parseLocale(text, file.name);
        if (!blocks.length) { rejected.push(`${file.name}: нет блоков {{ }}`); continue; }
        locales[code] = blocks;
        if (/\.txt$/i.test(file.name)) {
          subjects[code] = subjectFromTxt(text);
          const pre = preheaderIndexFromTxt(text);
          if (pre >= 0) preheaders[code] = pre;
        } else {
          try { const j = JSON.parse(text); if (j && typeof j.subject === 'string') subjects[code] = j.subject; } catch {}
        }
      } catch (error) { rejected.push(`${file.name}: ${error.message}`); }
    }
    const codes = Object.keys(locales);
    const ref = codes.includes('en') ? 'en' : codes.find((c) => /^en/.test(c)) || codes[0];
    const order = ref ? [ref, ...codes.filter((c) => c !== ref).sort()] : [];
    return { locales, subjects, preheaderBlock: preheaders[ref] ?? Object.values(preheaders)[0] ?? null, ref, order, rejected, labels: labels[ref] || null };
  }

  /** Тексты мастера ещё не привязаны — привязать по порядку (block_00 → первый текст…). */
  function ensureBound() {
    if (!data) return '';
    const stats = host?.stats?.() || { bound: 0 };
    if (stats.bound) return '';
    const count = (data.locales[data.ref] || []).length;
    const r = host?.bindInOrder?.(data.name, count);
    if (!r) return '';
    if (r.bound) return ` Тексты мастера привязаны по порядку: ${r.bound}.`;
    return ` ⚠ На холсте текстов ${r.candidates}, в письмах блоков ${count} — привяжите тексты вручную (🌐 в свойствах блока) или попросите агента.`;
  }

  /**
   * Перетащили файлы/папки на конструктор: [{ path, name, text }].
   * Одна папка — обычный набор локалей (как 📁). Папка с папками — пакет писем.
   */
  async function importDropped(list) {
    const files = (list || []).filter((f) => /\.(txt|json)$/i.test(f.name) && !/^\./.test(f.name));
    if (!files.length) { host?.toast?.('В перетащенном нет .txt / .json локалей'); return; }
    const groups = new Map();
    for (const f of files) {
      const parts = String(f.path || f.name).split('/').filter(Boolean);
      const folder = parts.slice(0, -1).join('/') || 'mail-locales'; // полный путь: promo/welcome и system/welcome — разные письма
      if (!groups.has(folder)) groups.set(folder, []);
      groups.get(folder).push(f);
    }
    // Название письма — имя папки; совпало у двух — с родительской папкой.
    const leaf = (folder) => folder.split('/').pop();
    const titleOf = (folder) => ([...groups.keys()].filter((g) => leaf(g) === leaf(folder)).length > 1 ? folder.split('/').slice(-2).join('/') : leaf(folder));
    const ns = host?.boundNamespace?.() || '';
    if (groups.size === 1) {
      const [folder, entries] = [...groups][0];
      const title = titleOf(folder);
      const set = buildSet(entries);
      if (!set.order.length) { host?.toast?.(`Локали не загружены. ${set.rejected.join('; ')}`); return; }
      // Одна папка закрывает пакет — но не молча: вместе с ним уходят правки всех его писем.
      if (batch && typeof root.confirm === 'function' && !root.confirm(`Открыт пакет: ${batch.items.length} писем. Одна папка «${title}» откроется отдельным письмом, а пакет со всеми правками закроется. Продолжить?`)) return;
      const master = batch?.masterCanvas ? { canvas: batch.masterCanvas, name: batch.master } : null;
      batch = null; saveBatch();
      // На холсте было письмо пакета, а не мастер — раскладываем на мастер.
      if (master) { host?.setCanvas?.(master.canvas, { undo: 'reset' }); if (master.name) host?.onBatchSwitch?.({ slug: master.name, master: true }); }
      data = { name: ns || 'batch', ref: set.ref, locales: set.locales, order: set.order, subjects: set.subjects, preheaderBlock: set.preheaderBlock };
      active = 'original';
      save(); relint(); render();
      let bound = '';
      const laid = host?.layout?.(host.getCanvas(), set.locales[set.ref], set.labels, data.name);
      if (laid) { host.setCanvas(laid.canvas, { undo: 'push' }); bound = ` Тексты разложены по ролям: ${laid.bound}.${laid.warnings.length ? ` ⚠ ${laid.warnings.join('; ')}` : ''}`; }
      else bound = ensureBound();
      host?.toast?.(`Локали «${title}»: ${set.order.length}.${bound}${set.rejected.length ? ` ⚠ ${set.rejected.join('; ')}` : ''}`);
      host?.onChange?.(); host?.onImported?.(data);
      return;
    }
    const name = ns || 'batch';
    // Пакет уже открыт — на холсте не мастер, а письмо (часть блоков мастера в нём убрана).
    // Новый пакет раскладываем на тот же мастер, а не на это письмо.
    const masterCanvas = batch?.masterCanvas || host?.getCanvas?.() || null;
    const masterName = batch ? batch.master : host?.mailName?.() || '';
    const items = [];
    const skipped = [];
    const taken = new Set();
    for (const [folder, entries] of [...groups].sort((a, b) => titleOf(a[0]).localeCompare(titleOf(b[0])))) {
      const title = titleOf(folder);
      const set = buildSet(entries);
      if (!set.order.length) { skipped.push(title); continue; }
      items.push(makeItem(title, set, name, masterCanvas, taken));
    }
    if (!items.length) { host?.toast?.('Ни в одной папке нет локалей'); return; }
    batch = { ns: name, master: masterName, masterCanvas, items, current: 0 };
    data = clone(items[0].data);
    active = data.ref;
    if (items[0].canvas) host.setCanvas(items[0].canvas, { undo: 'reset', key: items[0].slug });
    save(); saveBatch(); relint(); render();
    const bound = items[0].canvas ? ' Тексты разложены по ролям, у каждого письма своя копия мастера.' : ensureBound();
    host?.onBatchSwitch?.(items[0]);
    host?.onChange?.();
    const bad = items.filter((it) => it.problems.length || it.notes?.length).length;
    host?.toast?.(`📦 Пакет: писем ${items.length}, локалей ${new Set(items.flatMap((it) => it.data.order)).size}.${bound}${bad ? ` С замечаниями: ${bad} (наведите на вкладку).` : ''}${skipped.length ? ` Без локалей: ${skipped.join(', ')}.` : ''}`);
  }

  /** Письмо пакета: локали + своя копия мастера, разложенная по ролям текстов. */
  function makeItem(title, set, name, masterCanvas, taken) {
    const slug = uniqueSlug(title, taken);
    const problems = [...set.rejected];
    const refCount = set.locales[set.ref].length;
    for (const code of set.order) if (set.locales[code].length !== refCount) problems.push(`${code}: блоков ${set.locales[code].length}, в ${set.ref} — ${refCount}`);
    const it = { title, slug, problems, labels: set.labels,
      data: { name, ref: set.ref, locales: set.locales, order: set.order, subjects: set.subjects, preheaderBlock: set.preheaderBlock } };
    const notes = slug !== slugOf(title) ? [`имя «${slugOf(title)}» в пакете уже есть — письмо выгрузится как «${slug}»`] : [];
    // Абзацев больше — блоки копируются, меньше — лишние убираются.
    if (masterCanvas && host?.layout) {
      // slug — трекинг ссылок письма: afftrack=mail_<письмо>, retrack=<письмо>.
      const laid = host.layout(masterCanvas, it.data.locales[it.data.ref], it.labels, name, slug);
      it.canvas = laid.canvas;
      it.notes = [...notes, ...laid.warnings];
      it.roles = laid.roles;
    } else it.notes = notes;
    return it;
  }

  /** Открытое письмо — из живого холста и локалей в пакет. */
  function stashCurrent() {
    const it = batch?.items[batch.current];
    if (!it) return;
    if (data) it.data = clone(data);
    if (it.canvas && host?.getCanvas) it.canvas = host.getCanvas();
  }

  /**
   * Собрать много «письмо × локаль» по две сборки сразу (столько же одновременно ведёт
   * сервер) — пакет проверяется и выгружается вдвое быстрее. Порядок итогов — как в jobs.
   */
  async function inParallel(jobs, run, width = 2) {
    const out = new Array(jobs.length);
    let next = 0; let failed = false;
    await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, async () => {
      while (next < jobs.length && !failed) {
        const i = next; next += 1;
        try { out[i] = await run(jobs[i], i); } catch (error) { failed = true; throw error; }
      }
    }));
    return out;
  }

  /**
   * HTML письма пакета на локали code. Холст и локали на экране не трогаем: подмена
   * живёт только внутри синхронной части buildHtml (она собирает запрос), поэтому во
   * время проверки и выгрузки человек спокойно работает с открытым письмом.
   */
  function buildItemHtml(it, code) {
    const shown = data;
    data = it.data;
    try { return host.buildHtml(code, it.canvas ? { canvas: it.canvas, name: it.slug } : {}); }
    finally { data = shown; }
  }

  function switchItem(i) {
    if (!batch || !batch.items[i] || i === batch.current) return;
    stashCurrent();
    const from = batch.items[batch.current].slug;
    batch.current = i;
    data = clone(batch.items[i].data);
    if (batch.items[i].canvas && host?.setCanvas) host.setCanvas(batch.items[i].canvas, { undo: 'switch', from, key: batch.items[i].slug });
    if (active !== 'original' && !data.order.includes(active)) active = data.ref;
    save(); saveBatch(); relint(); render();
    host?.onBatchSwitch?.(batch.items[i]);
    host?.onChange?.();
  }

  function closeBatch() {
    if (!batch) return;
    const master = batch.master;
    const masterCanvas = batch.masterCanvas;
    batch = null; saveBatch();
    if (masterCanvas && host?.setCanvas) host.setCanvas(masterCanvas, { undo: 'reset' });
    if (master) host?.onBatchSwitch?.({ slug: master, master: true });
    render();
  }

  /** Удалить пакет целиком: все письма и их локали. Мастер возвращается на холст. */
  function deleteBatch() {
    if (!batch) return;
    const master = batch.master;
    const masterCanvas = batch.masterCanvas;
    batch = null; saveBatch();
    data = null; active = 'original'; lint = null; save();
    if (masterCanvas && host?.setCanvas) host.setCanvas(masterCanvas, { undo: 'reset' });
    if (master) host?.onBatchSwitch?.({ slug: master, master: true });
    render(); host?.onChange?.();
  }

  /** Убрать одно письмо из пакета (с его локалями). Последнее — удаляет пакет. */
  function removeItem(i) {
    if (!batch || !batch.items[i]) return;
    if (batch.items.length === 1) { deleteBatch(); return; }
    const wasCurrent = i === batch.current;
    if (!wasCurrent && data) batch.items[batch.current].data = clone(data);
    if (!wasCurrent && batch.items[batch.current].canvas && host?.getCanvas) batch.items[batch.current].canvas = host.getCanvas();
    batch.items.splice(i, 1);
    if (wasCurrent) {
      batch.current = Math.min(i, batch.items.length - 1);
      data = clone(batch.items[batch.current].data);
      if (batch.items[batch.current].canvas && host?.setCanvas) host.setCanvas(batch.items[batch.current].canvas, { undo: 'switch', key: batch.items[batch.current].slug });
      host?.onBatchSwitch?.(batch.items[batch.current]);
    } else if (i < batch.current) batch.current -= 1;
    save(); saveBatch(); relint(); render(); host?.onChange?.();
  }

  /** Холст письма пакета (открытое — живой холст). */
  function itemCanvas(i) {
    if (!batch?.items[i]) return null;
    return i === batch.current && host?.getCanvas ? host.getCanvas() : batch.items[i].canvas;
  }
  /** Порядок текстов письма против файла (см. RetKitBatchLayout.orderIssues). */
  function orderOf(i) {
    const it = batch?.items[i];
    const canvas = itemCanvas(i);
    if (!it || !canvas || !root.RetKitBatchLayout) return { ok: true, swaps: [], sequence: [] };
    return root.RetKitBatchLayout.orderIssues(canvas, it.data.name);
  }
  /** Выстроить тексты открытого письма по порядку файла. */
  function fixOrder() {
    if (!batch || !host?.getCanvas || !root.RetKitBatchLayout) return 0;
    const r = root.RetKitBatchLayout.fixOrder(host.getCanvas(), batch.items[batch.current].data.name);
    if (r.changed) { host.setCanvas(r.canvas, { undo: 'push' }); batch.items[batch.current].canvas = r.canvas; saveBatch(); render(); host?.onChange?.(); }
    return r;
  }

  let reviewOpen = false; // по умолчанию — одна строка; разворачивает человек (или клик в окне 🧪)
  const ROLE_RU = { title: 'заголовок', heading: 'заголовок', subtitle: 'подзаголовок', greeting: 'приветствие', text: 'абзац', body: 'абзац', highlight: 'выделение', note: 'примечание', button: 'кнопка', cta: 'кнопка' };

  /** Где в письме стоит текст block_NN: uid блока холста. */
  function uidOfText(canvas, ns, n) {
    const re = new RegExp('\\$\\{\\{\\s*' + String(ns).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.block_0*' + n + '\\s*\\}\\}\\$');
    const e = (canvas || []).find((x) => Object.values(x?.slots || {}).some((v) => re.test(String(v ?? ''))));
    return e ? e.uid : null;
  }

  /** Живые проблемы локалей письма (без сборки): пропуски, лишние блоки, язык, числа, длины, темы. */
  function liveIssues(it) {
    const out = [];
    const LL = root.RetKitLocaleLint; const TQ = root.RetKitTextQuality;
    const loc = it.data.locales; const ref = it.data.ref;
    const seen = new Set();
    const add = (level, where, block, message) => { const k = `${where}|${block}|${message}`; if (!seen.has(k)) { seen.add(k); out.push({ level, where, block, message }); } };
    if (LL && Object.keys(loc).length > 1) for (const x of LL.lint({ locales: loc, refCode: ref }).issues || []) add(x.severity === 'error' ? 'error' : 'warn', x.locale, x.block ?? null, x.message || x.code);
    if (TQ) {
      const r = TQ.checkLocales({ locales: loc, refCode: ref, roles: it.roles });
      for (const [code, rows] of Object.entries(r.locales)) for (const row of rows) for (const x of row.issues) add(x.level, code, row.block - 1, x.message);
      for (const code of it.data.order) for (const x of TQ.check(it.data.subjects?.[code] || '', { role: 'subject', locale: code })) add(x.level, code, null, `тема: ${x.message}`);
    }
    return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));
  }

  function renderReview(i) {
    const it = batch?.items[i];
    const canvas = itemCanvas(i);
    if (!it || !canvas || typeof document === 'undefined') return null;
    const ns = it.data.name; const ref = it.data.ref;
    const texts = it.data.locales[ref] || [];
    const miss = new Set(unplaced(i));
    const ord = orderOf(i);
    const badOrder = new Set(ord.swaps.flat());
    const issues = liveIssues(it);
    const html = (it.qa?.lines || []).filter((l) => l.src === 'html');
    const errors = issues.filter((x) => x.level === 'error').length + html.filter((x) => x.level === 'error').length + (miss.size ? 1 : 0);
    const warns = issues.length + html.length - errors + (miss.size ? 1 : 0) + (ord.ok ? 0 : 1);
    const placed = texts.length - miss.size;
    const box = document.createElement('div');
    box.className = 'c-batch-review';
    const tone = errors ? '#ef4444' : warns ? '#f59e0b' : '#22c55e';
    box.style.cssText = `flex-basis:100%;margin:0 0 6px;border:1px solid ${tone}66;border-left:4px solid ${tone};border-radius:8px;background:#0f1722;font:12.5px/1.45 Inter,system-ui,sans-serif;color:#e6edf7`;
    const head = `<button type="button" data-review-toggle style="all:unset;cursor:pointer;display:flex;gap:10px;align-items:center;width:100%;padding:7px 10px;box-sizing:border-box">
      <b>📋 Разбор письма «${esc(it.title)}»</b>
      <span style="color:${miss.size ? '#fbbf24' : '#86efac'}">тексты в письме ${placed}/${texts.length}</span>
      ${errors ? `<span style="color:#fca5a5">🔴 ${errors}</span>` : ''}${warns ? `<span style="color:#fcd34d">🟡 ${warns}</span>` : ''}${!errors && !warns ? '<span style="color:#86efac">✓ всё на месте</span>' : ''}
      <span style="margin-left:auto;color:#8b97ab">${reviewOpen ? 'свернуть ▾' : 'развернуть ▸'}</span></button>`;
    if (!reviewOpen) { box.innerHTML = head; box.querySelector('[data-review-toggle]').addEventListener('click', () => { reviewOpen = true; render(); }); return box; }
    const sec = (title, body) => body ? `<div style="padding:4px 10px 8px"><div style="color:#8b97ab;font-size:11px;letter-spacing:.04em;text-transform:uppercase;margin:4px 0">${title}</div>${body}</div>` : '';
    const rowsTexts = texts.map((t, n) => {
      const role = ROLE_RU[it.roles?.[n]] || it.roles?.[n] || 'текст';
      const num = String(n).padStart(2, '0');
      if (miss.has(n)) {
        return `<div style="display:flex;gap:6px;align-items:center;margin:3px 0;padding:5px 7px;border-radius:6px;background:rgba(245,158,11,.14);border:1px dashed #f59e0b">
          <span draggable="true" data-token="${esc(token(ns, n))}" title="Тяните на текст в превью: на верх текста — новый блок выше, на низ — ниже, в середину — заменить. Встанет во всех локалях." style="cursor:grab;flex:1;min-width:0">⠿ <b style="color:#fbbf24">⚠ ${num} ${esc(role)}</b> — нет в письме · ${esc(short(t, 120))}</span>
          <button type="button" class="c-loc-btn" data-add="${n}" title="Добавить отдельным абзацем после последнего абзаца">＋ абзацем</button></div>`;
      }
      const warnOrd = badOrder.has(n);
      return `<div data-show="${n}" title="Показать в письме" style="cursor:pointer;margin:2px 0;padding:4px 7px;border-radius:6px;background:${warnOrd ? 'rgba(234,179,8,.12)' : 'rgba(34,197,94,.10)'}">
        <b style="color:${warnOrd ? '#fcd34d' : '#86efac'}">${warnOrd ? '↕' : '✓'} ${num} ${esc(role)}</b> · ${esc(short(t, 120))}</div>`;
    }).join('');
    const orderBar = ord.ok ? '' : `<div style="display:flex;gap:8px;align-items:center;margin-top:6px;color:#fcd34d">↕ Порядок не как в файле: ${ord.swaps.map(([a, b]) => `${String(a).padStart(2, '0')} стоит выше ${String(b).padStart(2, '0')}`).join(', ')} <button type="button" class="c-loc-btn" data-fix-order>Выстроить по порядку</button></div>`;
    const hint = miss.size ? '<div style="color:#8b97ab;margin-top:4px">Оранжевые строки тяните мышкой на текст в превью письма. Зелёные — клик покажет, где текст стоит.</div>' : '';
    const issueRow = (x) => {
      const where = String(x.where || '');
      const isLoc = it.data.order.includes(where);
      const b = x.block != null && x.block >= 0 ? ` · блок ${String(x.block).padStart(2, '0')}` : '';
      return `<div ${isLoc ? `data-goto="${esc(where)}" data-block="${x.block ?? ''}" title="Открыть эту локаль${b ? ' и показать блок' : ''}"` : ''} style="${isLoc ? 'cursor:pointer;' : ''}margin:2px 0;padding:4px 7px;border-radius:6px;background:${x.level === 'error' ? 'rgba(239,68,68,.12)' : 'rgba(234,179,8,.10)'};display:flex;gap:6px;align-items:center">
        <span style="flex:1">${x.level === 'error' ? '🔴' : '🟡'} <b>${esc(where.toUpperCase())}</b>${b} — ${esc(x.message)}</span>${isLoc ? `<button type="button" class="c-loc-btn" data-edit-loc="${esc(where)}" title="Открыть текст локали и поправить">✎ ${esc(where.toUpperCase())}</button>` : ''}</div>`;
    };
    const locBody = issues.length ? issues.slice(0, 30).map(issueRow).join('') : '';
    const qaBody = it.qa ? (html.length ? html.slice(0, 20).map(issueRow).join('') : '<div style="color:#86efac">✓ собранный HTML на всех локалях без ошибок</div>') : '<div style="color:#8b97ab">ещё не запускали — кнопка 🧪 Проверить пакет</div>';
    box.innerHTML = head
      + sec(`Тексты файла (${esc(ref.toUpperCase())}) по порядку`, rowsTexts + orderBar + hint)
      + sec('Локали — клик: открыть локаль, ✎ — поправить текст', locBody)
      + sec(`🧪 Собранные письма${it.qa ? ` · ${new Date(it.qa.at).toLocaleTimeString().slice(0, 5)}` : ''}`, qaBody);
    box.querySelector('[data-review-toggle]').addEventListener('click', () => { reviewOpen = false; render(); });
    box.querySelectorAll('[data-show]').forEach((el) => el.addEventListener('click', () => {
      const uid = uidOfText(host?.getCanvas?.(), ns, Number(el.dataset.show));
      if (uid != null) host?.selectUid?.(uid);
    }));
    box.querySelectorAll('[data-goto]').forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-edit-loc]')) return;
      const code = el.dataset.goto; const blk = el.dataset.block;
      setActive(code);
      if (blk !== '') { const uid = uidOfText(host?.getCanvas?.(), ns, Number(blk)); if (uid != null) host?.selectUid?.(uid); }
    }));
    box.querySelectorAll('[data-edit-loc]').forEach((el) => el.addEventListener('click', () => openEditor(el.dataset.editLoc)));
    box.querySelector('[data-fix-order]')?.addEventListener('click', () => {
      const r = fixOrder();
      host?.toast?.(r?.after?.ok ? 'Тексты выстроены по порядку файла' : 'Абзацы выстроены; остальное (между заголовком, абзацами и кнопкой) поправьте вручную');
    });
    box.querySelectorAll('[data-token]').forEach((el) => el.addEventListener('dragstart', (ev) => {
      ev.dataTransfer.setData('application/x-retkit-token', el.dataset.token);
      ev.dataTransfer.setData('text/plain', el.dataset.token);
      ev.dataTransfer.effectAllowed = 'copy';
    }));
    box.querySelectorAll('[data-add]').forEach((el) => el.addEventListener('click', () => {
      if (host?.addTextBlock?.(token(ns, Number(el.dataset.add)))) { render(); host?.onChange?.(); }
    }));
    return box;
  }

  /** Тексты письма, которые не встали ни в один блок (номера блоков эталона). */
  function unplaced(i) {
    const it = batch?.items[i];
    const canvas = itemCanvas(i);
    if (!it || !canvas || !root.RetKitBatchLayout) return [];
    return root.RetKitBatchLayout.unplacedOf(canvas, it.data.name, (it.data.locales[it.data.ref] || []).length);
  }

  /**
   * 🧪 Проверка пакета: каждое письмо собирается на каждой локали и проверяется
   * целиком — локали (язык, пропуски, перевод, переменные), текст (длины, числа,
   * комплаенс), темы, собранный HTML (теги, несобранные плейсхолдеры, вес для
   * Gmail, картинки, ссылки и трекинг, RTL) и тексты, не вставшие в письмо.
   * Итог — у каждого письма: ✓ / 🟡 / 🔴 и строки «что не так».
   */
  let qaRun = null; // { promise, label } — второй запуск (человек + агент) ждёт первый, а не идёт поверх
  function qaBatch(onProgress = () => {}) {
    if (!batch || !host?.buildHtml) return Promise.resolve(null);
    if (qaRun) return qaRun.promise;
    qaRun = { label: '🧪 …', promise: null };
    qaRun.promise = runQa((done, total, ...rest) => {
      qaRun.label = `🧪 ${done}/${total}`;
      const button = typeof document !== 'undefined' ? document.querySelector('[data-act="batch-qa"]') : null;
      if (button) button.textContent = qaRun.label;
      onProgress(done, total, ...rest);
    }).finally(() => { qaRun = null; saveBatch(); relint(); render(); host?.onChange?.(); });
    return qaRun.promise;
  }
  async function runQa(onProgress) {
    const LL = root.RetKitLocaleLint; const TQ = root.RetKitTextQuality; const BL = root.RetKitBatchLayout;
    stashCurrent();
    // Снимок: пока идёт проверка, письма могут править, переключать и убирать.
    const items = batch.items.map((it) => ({ target: it, it: { ...it, data: clone(it.data) } }));
    const total = items.reduce((n, { it }) => n + it.data.order.length, 0);
    let done = 0;
      for (const { target, it } of items) {
        const lines = [];
        const add = (level, where, message) => lines.push({ level, where, message });
        const loc = it.data.locales;
        const ref = it.data.ref;
        if (LL && Object.keys(loc).length > 1) {
          const r = LL.lint({ locales: loc, refCode: ref });
          for (const x of r.issues || []) add(x.severity === 'error' ? 'error' : 'warn', x.locale, `${x.block != null ? `блок ${x.block + 1}: ` : ''}${x.code}${x.message ? ` — ${x.message}` : ''}`);
        }
        if (TQ) {
          const r = TQ.checkLocales({ locales: loc, refCode: ref, roles: it.roles });
          for (const [code, rows] of Object.entries(r.locales)) for (const row of rows) for (const x of row.issues) add(x.level, code, `блок ${row.block}: ${x.message}`);
          for (const code of it.data.order) for (const x of TQ.check(it.data.subjects?.[code] || '', { role: 'subject', locale: code })) add(x.level, code, `тема: ${x.message}`);
        }
        // Холст именно этого письма (во время проверки на экране по очереди холсты всех писем).
        const miss = it.canvas && BL ? BL.unplacedOf(it.canvas, it.data.name, (loc[ref] || []).length) : [];
        if (miss.length) add('error', 'письмо', `не встали в письмо: ${miss.map((n) => `block_${String(n).padStart(2, '0')} «${String(loc[ref][n] || '').slice(0, 40)}»`).join(', ')}`);
        const ord = it.canvas && BL ? BL.orderIssues(it.canvas, it.data.name) : { ok: true, swaps: [] };
        if (!ord.ok) add('warn', 'письмо', `порядок текстов не как в файле: ${ord.swaps.map(([a, b]) => `block_${String(a).padStart(2, '0')} стоит выше block_${String(b).padStart(2, '0')}`).join(', ')} — «Выстроить по порядку»`);
        // Замечания раскладки «нет места для…» устарели, если все тексты уже стоят.
        for (const n of it.notes || []) if (miss.length || !/нет места/.test(n)) add('warn', 'письмо', n);
        // Сборка каждой локали и проверка готового HTML.
        // Две локали сразу; строки складываем по порядку локалей, а не по тому, кто успел первым.
        const built = await inParallel(it.data.order, async (code) => {
          const lines = [];
          try {
            let html = await buildItemHtml(it, code);
            if (host.applyRtl) html = host.applyRtl(html, code);
            for (const x of BL ? BL.htmlIssues(html, { locale: code, slug: it.slug }) : []) lines.push({ level: x.level, where: code, message: x.message, src: 'html' });
          } catch (error) {
            lines.push({ level: 'error', where: code, message: `не собралось: ${error.message}`, src: 'html' });
          }
          done += 1; onProgress(done, total, it.title, code);
          return lines;
        });
        lines.push(...built.flat());
        const errors = lines.filter((l) => l.level === 'error').length;
        target.qa = { at: Date.now(), errors, warnings: lines.length - errors, lines: lines.slice(0, 80) };
      }
    return items.map(({ target }) => ({ slug: target.slug, title: target.title, ...target.qa }));
  }

  function showQa() {
    if (!batch || typeof document === 'undefined') return;
    document.getElementById('cBatchQa')?.remove();
    const box = document.createElement('div');
    box.id = 'cBatchQa';
    box.style.cssText = 'position:fixed;right:24px;top:90px;z-index:9999;width:min(620px,94vw);max-height:76vh;overflow:auto;background:#0f1722;color:#e6edf7;border:1px solid #334155;border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.5);font:12.5px/1.45 Inter,system-ui,sans-serif;padding:14px 16px';
    const rows = batch.items.map((it, i) => {
      const q = it.qa;
      const mark = !q ? '…' : q.errors ? '🔴' : q.warnings ? '🟡' : '✓';
      const lines = (q?.lines || []).map((l) => `<div data-open="${i}" data-loc-go="${esc(it.data.order.includes(l.where) ? l.where : '')}" style="cursor:pointer;margin-left:18px;color:${l.level === 'error' ? '#fca5a5' : '#fcd34d'}">${l.level === 'error' ? '🔴' : '🟡'} <b>${esc(String(l.where).toUpperCase())}</b> ${esc(l.message)}</div>`).join('');
      return `<div style="margin:8px 0"><a href="#" data-open="${i}" style="color:#e6edf7;font-weight:700;text-decoration:none">${mark} ${esc(it.title)}</a>${q ? ` <span style="color:#8b97ab">🔴${q.errors} 🟡${q.warnings}</span>` : ''}${lines}</div>`;
    }).join('');
    const bad = batch.items.filter((it) => it.qa?.errors).length;
    box.innerHTML = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b style="font-size:14px">🧪 Проверка пакета</b><span style="color:#8b97ab">${bad ? `с ошибками: ${bad} из ${batch.items.length}` : 'ошибок нет'}</span><button type="button" data-x style="margin-left:auto;background:none;border:0;color:#8b97ab;font-size:18px;cursor:pointer">×</button></div>
      <div style="color:#8b97ab;margin-bottom:6px">Клик по строке — откроется это письмо и нужная локаль, а над превью — «📋 Разбор письма» с тем же списком. 🔴 — исправить до выгрузки, 🟡 — посмотреть.</div>${rows}`;
    document.body.appendChild(box);
    box.querySelector('[data-x]').addEventListener('click', () => box.remove());
    box.querySelectorAll('[data-open]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      reviewOpen = true;
      const i = Number(a.dataset.open);
      if (i !== batch.current) switchItem(i); else render();
      if (a.dataset.locGo) setActive(a.dataset.locGo);
    }));
  }

  /**
   * Сводка пакета для агента: по каждому письму — локали, роли текстов, замечания
   * раскладки, проверка локалей (язык, пропуски) и текста (длины, числа, комплаенс).
   */
  function batchReport() {
    if (!batch) return null;
    if (data) batch.items[batch.current].data = clone(data);
    const LL = root.RetKitLocaleLint; const TQ = root.RetKitTextQuality;
    return {
      ns: batch.ns, master: batch.master, current: batch.current,
      items: batch.items.map((it, i) => {
        const loc = it.data.locales;
        const ll = LL && Object.keys(loc).length > 1 ? LL.lint({ locales: loc, refCode: it.data.ref }) : null;
        const tq = TQ ? TQ.checkLocales({ locales: loc, refCode: it.data.ref }) : null;
        const subj = TQ ? TQ.checkItems(it.data.order.map((c) => ({ id: c, role: 'subject', locale: c, text: it.data.subjects?.[c] || '' }))) : null;
        const canvas = i === batch.current && host?.getCanvas ? host.getCanvas() : it.canvas;
        const links = canvas && root.RetKitBatchLayout ? root.RetKitBatchLayout.linksOf(canvas, it.slug) : [];
        return {
          index: i, title: it.title, slug: it.slug, open: i === batch.current,
          locales: it.data.order, ref: it.data.ref,
          texts: (it.data.locales[it.data.ref] || []).map((t, n) => `block_${String(n).padStart(2, '0')} [${it.roles?.[n] || '?'}]: ${String(t).slice(0, 120)}`),
          subjects: it.data.subjects || {},
          problems: it.problems || [], notes: it.notes || [],
          localeLint: ll ? (LL.format(ll, { detail: 'errors' }) || ll.summary) : 'одна локаль',
          textCheck: tq && TQ ? TQ.format(tq, { detail: 'all', limit: 12 }) : '',
          subjectCheck: subj && TQ ? TQ.format(subj, { detail: 'all', limit: 6 }) : '',
          links: { total: links.length, problems: links.filter((l) => l.issues.length).map((l) => `uid ${l.uid} ${l.blockId}.${l.slot}: ${l.issues.join('; ')} — ${l.url}`) },
          unplaced: unplaced(i).map((n) => `block_${String(n).padStart(2, '0')}: ${String(it.data.locales[it.data.ref][n] || '').slice(0, 120)}`),
          order: (() => { const o = orderOf(i); return o.ok ? 'как в файле' : { sequence: o.sequence, swaps: o.swaps }; })(),
          qa: it.qa ? { errors: it.qa.errors, warnings: it.qa.warnings, lines: it.qa.lines.map((l) => `${l.level === 'error' ? '🔴' : '🟡'} ${l.where}: ${l.message}`) } : 'не запускалась — retkit_batch_tabs с qa=true или кнопка 🧪',
        };
      }),
    };
  }

  /**
   * HTML всех локалей для переноса (UCC): пакет — каждое письмо (only — список slug),
   * без пакета — открытое письмо. → [{ slug, title, locales: [{ code, subject, html }] }]
   */
  async function exportHtml({ only = null, current = false, onProgress = () => {} } = {}) {
    if (current && batch) only = [batch.items[batch.current].slug];
    if (!host?.buildHtml) throw new Error('конструктор не готов');
    const rtl = (html, code) => (host.applyRtl ? host.applyRtl(html, code) : applyRtl(html, code));
    if (!batch) {
      if (!data) throw new Error('в конструкторе нет локалей: перетащите папку письма или пакет');
      const name = (typeof document !== 'undefined' && document.getElementById('mailName')?.value?.trim()) || data.name;
      const locales = [];
      const set = clone(data);
      let ready = 0;
      locales.push(...await inParallel(set.order, async (code) => {
        const html = rtl(await host.buildHtml(code), code);
        onProgress(ready += 1, set.order.length);
        return { code, subject: set.subjects?.[code] || '', html };
      }));
      return [{ slug: name, title: name, locales }];
    }
    const want = Array.isArray(only) && only.length ? only.map(String) : null;
    const lost = (want || []).filter((w) => !batch.items.some((it) => it.slug === w || it.title === w));
    if (lost.length) throw new Error(`в пакете нет писем: ${lost.join(', ')}. Есть: ${batch.items.map((it) => it.slug).join(', ')}`);
    const out = [];
    const items = itemsSnapshot().filter((item) => !want || want.includes(item.slug) || want.includes(item.title));
    const total = items.reduce((n, item) => n + item.data.order.length, 0);
    let done = 0;
    for (const item of items) {
      const locales = await inParallel(item.data.order, async (code) => {
        const html = rtl(await buildItemHtml(item, code), code);
        onProgress(done += 1, total);
        return { code, subject: item.data.subjects?.[code] || '', html };
      });
      out.push({ slug: item.slug, title: item.title, problems: item.problems || [], locales });
    }
    return out;
  }

  /** Письма пакета, как они есть сейчас (открытое — с живым холстом). Для выгрузки: дальше их можно править. */
  function itemsSnapshot() {
    if (!batch) return [];
    stashCurrent();
    return clone(batch.items);
  }

  /** ZIP всего пакета: <письмо>/<локаль>/index.html + subjects.csv. */
  async function exportBatchZip() {
    if (!batch || !host?.buildHtml) return;
    const bar = document.getElementById('cLocalesBar');
    const button = bar?.querySelector('[data-act="batch-zip"]');
    const items = itemsSnapshot();
    const master = batch.master;
    const csv = [['mail', 'locale', 'subject']];
    try {
      const JSZip = await loadJsZip();
      const zip = new JSZip();
      const total = items.reduce((n, it) => n + it.data.order.length, 0);
      let done = 0;
      for (const item of items) {
        await inParallel(item.data.order, async (code) => {
          const html = await buildItemHtml(item, code);
          zip.file(`${item.slug}/${code}/index.html`, host.applyRtl ? host.applyRtl(html, code) : applyRtl(html, code));
          done += 1;
          if (button) button.textContent = `⬇ ${done}/${total}`;
          if (done % 5 === 0) host?.toast?.(`ZIP пакета: собрано ${done} из ${total}`);
        });
        for (const code of item.data.order) csv.push([item.slug, code, item.data.subjects?.[code] || '']);
      }
      zip.file('subjects.csv', '\ufeff' + csv.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href: url, download: `${safeName(master || 'batch')}-pack.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      host?.toast?.(`ZIP пакета: писем ${items.length}, файлов ${total}`);
    } catch (error) {
      host?.toast?.(`ZIP пакета не собран: ${error.message}`);
    } finally {
      if (button) button.textContent = '⬇ ZIP пакета';
    }
  }

  // ─── Проверка и подстановка ───────────────────────────────────────────────

  // «Не ошибка» — по набору локалей; тот же ключ читает вкладка «Код» (один origin).
  const ignoreKey = (name) => `retkit-lint-ignore:ns:${name}`;
  function ignoredKeys() {
    if (!data) return [];
    try { const list = JSON.parse(root.localStorage?.getItem(ignoreKey(data.name)) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
  }
  function setIgnored(list) {
    if (!data) return;
    try { root.localStorage?.setItem(ignoreKey(data.name), JSON.stringify([...new Set(list.filter(Boolean))])); } catch {}
    relint(); render(); host?.onChange?.();
  }

  function relint() {
    lint = null;
    if (!data || !root.RetKitLocaleLint || Object.keys(data.locales).length < 2) return;
    try { lint = root.RetKitLocaleLint.lint({ locales: data.locales, refCode: data.ref, ignore: ignoredKeys() }); } catch (e) { console.warn('[constructor-locales]', e); }
  }

  /** Текст слота на локали: плейсхолдеры этого набора → строки локали. */
  function resolveText(value, code, { rich = false } = {}) {
    // Original — само письмо: плейсхолдеры видны как есть, чтобы было видно, где какой.
    if (!data || code === 'original' || typeof value !== 'string' || !value.includes('${{')) return value;
    const locale = data.locales[code] || data.locales[data.ref] || [];
    return value.replace(TOKEN_RE, (m, ns, n) => {
      if (ns !== data.name) return m;
      const text = locale[Number(n)];
      if (text === undefined) return m; // строки нет — пусть будет видно
      return rich ? String(text).replace(/@@([\s\S]*?)@@/g, '<b>$1</b>') : String(text).replace(/@@/g, '');
    });
  }

  /** Блоки для сборки на локали code. kindOf(uid, slotId) → kind слота. */
  function localizeBlocks(blocks, code, kindOf) {
    if (!data) return blocks;
    return blocks.map((b) => {
      const slots = {};
      let changed = false;
      for (const [id, value] of Object.entries(b.slots || {})) {
        const kind = String(kindOf?.(b.uid, id) || 'text').toLowerCase();
        const next = resolveText(value, code, { rich: kind === 'richtext' });
        if (next !== value) changed = true;
        slots[id] = next;
      }
      return changed ? { ...b, slots } : b;
    });
  }

  /** Original: плейсхолдеры в превью — синие плашки с номером строки и её текстом в подсказке. */
  function markTokens(doc) {
    if (!data || !doc?.body || active !== 'original') return 0;
    const ref = data.locales[data.ref] || [];
    const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
    const nodes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) if (node.nodeValue.includes('${{')) nodes.push(node);
    let count = 0;
    for (const node of nodes) {
      const parts = node.nodeValue.split(/(\$\{\{\s*[A-Za-z0-9_.-]+\s*\}\}\$)/);
      if (parts.length < 2) continue;
      const frag = doc.createDocumentFragment();
      for (const part of parts) {
        const m = part.match(/^\$\{\{\s*([A-Za-z0-9_-]+)\.block_(\d+)\s*\}\}\$$/);
        if (!m) { if (part) frag.appendChild(doc.createTextNode(part)); continue; }
        const chip = doc.createElement('span');
        chip.textContent = part;
        const own = m[1] === data.name;
        chip.title = own ? `block_${m[2]} · ${data.ref.toUpperCase()}: ${ref[Number(m[2])] ?? '— нет строки —'}` : 'плейсхолдер другого набора';
        chip.setAttribute('style', `background:${own ? '#e8efff' : '#fff1e0'};color:${own ? '#1d4ed8' : '#9a4b00'};border:1px solid ${own ? '#9db7ff' : '#f2c08a'};border-radius:4px;padding:0 3px;font:600 0.85em ui-monospace,Menlo,monospace;white-space:nowrap`);
        frag.appendChild(chip);
        count += 1;
      }
      node.parentNode.replaceChild(frag, node);
    }
    return count;
  }

  function applyRtl(html, code) {
    const lang = String(code || '').toLowerCase().split(/[_-]/)[0];
    if (!RTL.has(lang) || !root.RetKitRtlCore?.applyRtl) return html;
    try { return root.RetKitRtlCore.applyRtl(html, { mode: 'document', lang }); } catch { return html; }
  }

  /** Сколько текстов письма привязано к локали / сколько ещё нет. */
  function bindingStats(entries) {
    const HAS_TOKEN = /\$\{\{\s*[A-Za-z0-9_-]+\.block_\d+\s*\}\}\$/;
    let bound = 0; let plain = 0;
    for (const { value, kind, group } of entries) {
      if (group !== 'content' || !['text', 'richtext'].includes(kind)) continue;
      const v = String(value ?? '');
      if (HAS_TOKEN.test(v)) bound += 1;
      else if (/\p{L}/u.test(v)) plain += 1;
    }
    return { bound, plain };
  }

  /** Автопривязка: текст слота совпадает с блоком эталона → плейсхолдер. */
  function autoBindValue(value) {
    if (!data) return null;
    const v = norm(value);
    if (!v || String(value).includes('${{')) return null;
    const ref = data.locales[data.ref] || [];
    const i = ref.findIndex((t) => norm(t) === v);
    return i >= 0 ? token(data.name, i) : null;
  }

  // ─── Интерфейс: строка над превью ─────────────────────────────────────────

  function ensureBar() {
    if (typeof document === 'undefined') return null;
    const header = document.querySelector('.preview-pane-header');
    if (!header) return null;
    let bar = document.getElementById('cLocalesBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'cLocalesBar';
      bar.className = 'c-locales-bar';
      header.insertAdjacentElement('afterend', bar);
      const input = document.createElement('input');
      input.type = 'file';
      input.id = 'cLocalesFolder';
      input.hidden = true;
      input.setAttribute('webkitdirectory', '');
      input.multiple = true;
      input.addEventListener('change', (e) => { importFiles(e.target.files).finally(() => { e.target.value = ''; }); });
      document.body.appendChild(input);
    }
    return bar;
  }

  /** Subject локали (из txt или вписанный вручную в поле Subject над письмом). */
  function setSubject(code, text) {
    if (!data || !code) return;
    data.subjects = { ...(data.subjects || {}), [code]: String(text || '') };
    save();
    if (batch) { clearTimeout(subjectTimer); subjectTimer = setTimeout(render, 400); } // точка «нет темы» на вкладке письма
  }
  let subjectTimer = 0;

  /** «Локали ▾»: загрузить папку, новый набор, добавить/убрать — одно меню вместо ряда кнопок. */
  function localesMenu(hasData) {
    return `<span class="c-loc-menu-wrap tb-menu-wrap">
        <button type="button" class="c-loc-btn" data-act="menu" aria-haspopup="true">Локали ▾</button>
        <span class="tb-menu hidden" data-loc-menu role="menu" style="left:0;right:auto">
          <button type="button" class="tb-menu-item" data-act="folder">📁 Загрузить папку…</button>
          <button type="button" class="tb-menu-item" data-act="new-set">＋ Новый набор (тексты с нуля)</button>
          ${hasData ? `<button type="button" class="tb-menu-item" data-act="add-locale">＋ Добавить локаль</button>
          <span class="tb-menu-sep"></span>
          <button type="button" class="tb-menu-item danger" data-act="close">✕ Убрать локали из письма</button>` : ''}
        </span>
      </span>`;
  }

  function render() {
    const bar = ensureBar();
    if (!bar) return;
    if (!data) {
      bar.innerHTML = `${localesMenu(false)}
        <span class="c-loc-hint">Локали не загружены — письмо на одном языке. «Локали ▾» → загрузить папку или начать набор</span>`;
    } else {
      const tabs = ['original', ...data.order].map((code) => {
        const s = code === 'original' ? null : lint?.locales?.[code];
        const dot = s && s.status !== 'ok' ? `<i class="c-loc-dot ${s.status}"></i>` : '';
        const title = code === 'original' ? 'Письмо с плейсхолдерами: видно, где какой block_NN' : tabTitle(code, s);
        const pencil = code === 'original' ? '' : `<span class="c-loc-edit" data-edit="${esc(code)}" title="Редактировать тексты ${esc(code.toUpperCase())}">✎</span>`;
        const rtl = /^(?:ar|ur|fa|he)$/.test(String(code).toLowerCase().split(/[_-]/)[0]) ? ' <span class="c-loc-rtl" title="Справа налево — включается само">⇆</span>' : '';
        return `<button type="button" class="c-loc-tab${code === active ? ' active' : ''}" data-loc="${esc(code)}" title="${esc(title)}">${code === 'original' ? 'Original' : esc(code.toUpperCase())}${rtl}${dot}${pencil}</button>`;
      }).join('');
      const stats = host?.stats?.() || { bound: 0, plain: 0 };
      bar.innerHTML = `${localesMenu(true)}
        <button type="button" class="c-loc-name" data-act="copy-first" title="Набор локалей${batch ? ' пакета (общий для всех писем пакета)' : ''} — это имя стоит в плейсхолдерах ${esc(token(data.name, 0))}. Клик — плейсхолдер в буфер">${batch ? 'набор: ' : ''}${esc(data.name)}</button>
        <div class="c-loc-tabs">${tabs}</div>
        <span class="c-loc-stat${stats.plain ? ' warn' : ''}" title="Тексты письма, привязанные к локалям">🔗 ${stats.bound}${stats.plain ? ` · без локали ${stats.plain}` : ''}</span>`;
    }
    if (batch) {
      const tabs = batch.items.map((it, i) => {
        const miss = unplaced(i);
        const ord = orderOf(i);
        const notes = [...(it.notes || []).filter((n) => miss.length || !/нет места/.test(n)), ...(ord.ok ? [] : [`порядок текстов не как в файле: ${ord.swaps.map(([a, b]) => `${a}↔${b}`).join(', ')}`])];
        // Число блоков локалей — по текущим текстам (после правки ✎ или агентом точка уходит).
        {
          const refN = (it.data.locales[it.data.ref] || []).length;
          const counts = it.data.order.filter((c) => c !== it.data.ref && (it.data.locales[c] || []).length !== refN).map((c) => `${c}: блоков ${(it.data.locales[c] || []).length}, в ${it.data.ref} — ${refN}`);
          // Темы — тоже по текущим: вписали Subject — замечание уходит.
          const subjects = i === batch.current && data ? data.subjects : it.data.subjects;
          const noSubject = it.data.order.filter((c) => !String(subjects?.[c] || '').trim()).map((c) => `${c}: нет темы (Subject: …)`);
          it.problems = [...(it.problems || []).filter((p) => !/^[\w-]+: (?:блоков \d+, в [\w-]+ — \d+|нет темы \(Subject: …\))$/.test(p)), ...counts, ...noSubject];
        }
        if (miss.length) it.problems = [...(it.problems || []).filter((p) => !/^не встали/.test(p)), `не встали в письмо: ${miss.map((n) => `block_${String(n).padStart(2, '0')}`).join(', ')}`];
        else it.problems = (it.problems || []).filter((p) => !/^не встали/.test(p));
        it.problems = it.problems.filter((p) => !/^проверка:/.test(p));
        if (it.qa?.errors) it.problems.push(`проверка: 🔴${it.qa.errors} 🟡${it.qa.warnings}`);
        const roles = it.roles ? `\nТексты: ${it.roles.map((r, n) => `${String(n).padStart(2, '0')} ${r}`).join(' · ')}` : '';
        const tip = [...it.problems, ...notes].join('\n') || `${it.title}: ${it.data.order.join(', ')}${roles}`;
        const dot = it.problems.length ? '<i class="c-loc-dot error"></i>' : notes.length ? '<i class="c-loc-dot warn"></i>' : '';
        const del = i === batch.current ? `<span class="c-loc-edit" data-batch-del="${i}" title="Убрать письмо «${esc(it.title)}» из пакета (вместе с его локалями)">×</span>` : '';
        return `<button type="button" class="c-loc-tab${i === batch.current ? ' active' : ''}" data-batch="${i}" title="${esc(tip)}">${esc(it.title)}${dot}${del}</button>`;
      }).join('');
      const row = document.createElement('div');
      row.className = 'c-batch-row';
      row.style.cssText = 'flex-basis:100%;display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 6px';
      row.innerHTML = `<b style="font-size:12px;white-space:nowrap">📦 Пакет · ${batch.items.length}</b><div class="c-loc-tabs" style="flex-wrap:wrap">${tabs}</div>
        <button type="button" class="c-loc-btn" data-act="batch-qa" title="Собрать каждое письмо на каждой локали и проверить всё: локали, текст, темы, HTML, ссылки, тексты, не вставшие в письмо"${qaRun ? ' disabled' : ''}>${qaRun ? qaRun.label : '🧪 Проверить пакет'}</button>
        <button type="button" class="c-loc-btn" data-act="batch-close" title="Удалить пакет: все письма и их локали. Мастер останется на холсте">🗑 Удалить пакет</button>`;
      bar.style.flexWrap = 'wrap';
      bar.prepend(row);
      row.querySelectorAll('[data-batch]').forEach((el) => el.addEventListener('click', (event) => {
        const del = event.target.closest('[data-batch-del]');
        if (del) {
          event.stopPropagation();
          const it = batch.items[Number(del.dataset.batchDel)];
          if (it && confirm(`Убрать письмо «${it.title}» из пакета? Его локали тоже удалятся.`)) removeItem(Number(del.dataset.batchDel));
          return;
        }
        switchItem(Number(el.dataset.batch));
      }));
      row.querySelector('[data-act="batch-qa"]')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        await qaBatch();
        showQa();
      });
      // 📋 Разбор открытого письма: все тексты файла по порядку (где стоят в письме),
      // что не встало (тянуть на письмо), порядок, проблемы локалей и итог 🧪 — всё кликабельно.
      const panel = renderReview(batch.current);
      if (panel) row.after(panel);
      row.querySelector('[data-act="batch-close"]')?.addEventListener('click', () => {
        if (confirm(`Удалить пакет: ${batch.items.length} писем и все их локали? Мастер останется на холсте.`)) deleteBatch();
      });
    }
    bar.querySelectorAll('[data-loc]').forEach((el) => el.addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edit]');
      if (edit) { event.stopPropagation(); openEditor(edit.dataset.edit); return; }
      setActive(el.dataset.loc);
    }));
    const menu = bar.querySelector('[data-loc-menu]');
    bar.querySelector('[data-act="menu"]')?.addEventListener('click', (e) => { e.stopPropagation(); menu?.classList.toggle('hidden'); });
    menu?.querySelectorAll('.tb-menu-item').forEach((el) => el.addEventListener('click', () => menu.classList.add('hidden')));
    bar.querySelector('[data-act="folder"]')?.addEventListener('click', () => document.getElementById('cLocalesFolder')?.click());
    bar.querySelector('[data-act="bind"]')?.addEventListener('click', () => {
      const n = host?.autoBind?.() || 0;
      host?.toast?.(n ? `Привязано текстов: ${n}` : `Нечего привязывать: тексты письма не совпадают с ${data.ref.toUpperCase()} — привяжите в свойствах блока (🌐) или попросите агента`);
      render();
    });
    bar.querySelector('[data-act="zip"]')?.addEventListener('click', () => exportZip());
    bar.querySelector('[data-act="zip-single"]')?.addEventListener('click', () => exportSingleZip());
    bar.querySelector('[data-act="to-ucc"]')?.addEventListener('click', () => {
      const bridge = root.__retkitUccBridge;
      if (!bridge?.openFromStudio) {
        // Окно переноса рисует userscript — без него кнопке нечего открыть. Говорим громко, а не подсказкой внизу.
        const msg = `Перенос в UCC: на этой странице (${location.host}) не запущен RetKit UCC Export (нужна версия 0.13.2+).\n\n1. Tampermonkey → RetKit UCC Export: версия 0.13.2 и включён.\n2. Если версия старая — переустановите по ссылке из инструкции.\n3. Chrome/Arc: chrome://extensions → Tampermonkey → «Allow User Scripts» включён, доступ к сайтам — «На всех сайтах».\n4. Обновите страницу (Cmd+Shift+R).`;
        console.warn('[RetKit → UCC]', msg);
        (root.alert || ((m) => host?.toast?.(m)))(msg);
        return;
      }
      bridge.openFromStudio();
    });
    bar.querySelector('[data-act="add-locale"]')?.addEventListener('click', () => addLocale());
    bar.querySelector('[data-act="new-set"]')?.addEventListener('click', () => newSet());
    bar.querySelector('[data-act="strings"]')?.addEventListener('click', (event) => { event.stopPropagation(); toggleStrings(); });
    bar.querySelector('[data-act="copy-first"]')?.addEventListener('click', (event) => { event.stopPropagation(); copyPlaceholder(0); });
    bar.querySelector('[data-act="close"]')?.addEventListener('click', () => {
      if (!confirm('Убрать локали из конструктора? Плейсхолдеры в тексте блоков останутся.')) return;
      data = null; active = 'original'; lint = null; save(); closeBatch(); render(); host?.onChange?.();
    });
  }

  // ─── Строки локали → буфер обмена ─────────────────────────────────────────

  /** Список строк эталона (и активной локали): клик копирует ${{ ns.block_NN }}$. */
  function toggleStrings(forceOpen) {
    const holder = document.querySelector('#cLocalesBar .c-loc-strings');
    if (!holder || !data) return;
    const open = holder.querySelector('.c-loc-panel');
    if (open && !forceOpen) { open.remove(); return; }
    open?.remove();
    const ref = data.locales[data.ref] || [];
    const shown = active !== 'original' && active !== data.ref ? active : '';
    const local = shown ? data.locales[shown] || [] : [];
    const bad = new Set((lint?.issues || []).filter((x) => x.locale === (shown || data.ref) && typeof x.block === 'number').map((x) => x.block));
    const panel = document.createElement('div');
    panel.className = 'c-loc-panel';
    panel.innerHTML = `<button type="button" class="c-loc-row add" data-add-string="1"><code>＋</code><span>Новая строка во все локали — плейсхолдер сразу в буфер</span></button>` + ref.map((text, i) => `<button type="button" class="c-loc-row${bad.has(i) ? ' bad' : ''}" data-copy="${i}" title="Скопировать ${esc(token(data.name, i))}">
        <code>block_${pad(i)}</code><span>${esc(short(text, 120))}${shown ? `<small>${esc(shown.toUpperCase())}: ${esc(short(local[i] ?? '— нет строки —', 120))}</small>` : ''}</span></button>`).join('')
      || '<div class="c-loc-hint">В эталоне нет строк</div>';
    panel.addEventListener('click', async (event) => {
      if (event.target.closest('[data-add-string]')) { panel.remove(); await addString(); return; }
      const row = event.target.closest('[data-copy]');
      if (!row) return;
      await copyPlaceholder(Number(row.dataset.copy));
    });
    holder.appendChild(panel);
    const closeOnOutside = (event) => {
      if (!holder.contains(event.target)) { panel.remove(); document.removeEventListener('mousedown', closeOnOutside); }
    };
    setTimeout(() => document.addEventListener('mousedown', closeOnOutside), 0);
  }

  // ─── Плейсхолдер в буфер + «следующий сам» (как во вкладке «Код») ─────────

  let armed = null; // { index } — после вставки в буфер ляжет следующий

  async function copyPlaceholder(index) {
    if (!data) return false;
    const value = token(data.name, index);
    try {
      await navigator.clipboard.writeText(value);
      armed = { index };
      host?.toast?.(`В буфере ${value}. Наведите на текст в письме и нажмите ⌘V / Ctrl+V — следующий block_${pad(index + 1)} ляжет в буфер сам`);
      return true;
    } catch {
      host?.toast?.(`Буфер недоступен. Плейсхолдер: ${value}`);
      return false;
    }
  }

  /** Вставили armed-плейсхолдер — кладём в буфер следующий. */
  async function afterPaste(text) {
    if (!data || !armed) return;
    if (String(text || '').trim() !== token(data.name, armed.index)) { armed = null; return; }
    const total = (data.locales[data.ref] || []).length;
    const next = armed.index + 1;
    if (next >= total) { armed = null; return; }
    try {
      await navigator.clipboard.writeText(token(data.name, next));
      armed = { index: next };
      host?.toast?.(`В буфере block_${pad(next)}: «${short((data.locales[data.ref] || [])[next], 50)}»`);
    } catch { armed = null; }
  }

  // ─── Редактор локали: ✎ на вкладке (как во вкладке «Код») ───────────────

  /**
   * Подсветка разметки локали (как в «Коде»): парные {{ }} и @@ @@ — синие,
   * незакрытые, лишние или вложенные — красные; жирный текст между @@ — голубой.
   */
  function highlightTxt(text, issues) {
    const src = String(text || '');
    const n = src.length;
    const cls = new Array(n).fill('');
    let open = -1;
    let blockIdx = 0; // как в parseLocale: блоки по порядку закрытых {{ }}
    for (let k = 0; k < n - 1; k += 1) {
      const two = src[k] + src[k + 1];
      if (two === '{{') {
        if (open >= 0) { cls[open] = cls[open + 1] = 'hl-bad'; }
        open = k; k += 1;
      } else if (two === '}}') {
        if (open < 0) { cls[k] = cls[k + 1] = 'hl-bad'; k += 1; continue; }
        cls[open] = cls[open + 1] = cls[k] = cls[k + 1] = 'hl-ok';
        const ats = [];
        for (let j = open + 2; j < k - 1; j += 1) if (src[j] === '@' && src[j + 1] === '@') { ats.push(j); j += 1; }
        for (let a = 0; a < ats.length; a += 1) {
          const j = ats[a];
          if (a === ats.length - 1 && ats.length % 2) { cls[j] = cls[j + 1] = 'hl-bad'; continue; }
          cls[j] = cls[j + 1] = 'hl-at';
          if (a % 2 === 0 && a + 1 < ats.length) for (let t = j + 2; t < ats[a + 1]; t += 1) cls[t] = 'hl-bold';
        }
        const sev = issues?.get?.(blockIdx);
        if (sev) for (let t = open + 2; t < k; t += 1) if (!cls[t] || cls[t] === 'hl-bold') cls[t] = `${cls[t] ? `${cls[t]} ` : ''}hl-issue-${sev}`;
        blockIdx += 1;
        open = -1; k += 1;
      }
    }
    if (open >= 0) cls[open] = cls[open + 1] = 'hl-bad';
    let html = '';
    let run = '';
    let current = '';
    const flush = () => { if (run) html += current ? `<span class="${current}">${esc(run)}</span>` : esc(run); run = ''; };
    for (let k = 0; k < n; k += 1) {
      if (cls[k] !== current) { flush(); current = cls[k]; }
      run += src[k];
    }
    flush();
    return html + (src.endsWith('\n') || !src ? ' ' : '');
  }

  const serializeTxt = (blocks) => (blocks || []).map((b) => `{{${b}}}`).join('\n\n');

  function openEditor(code) {
    if (!data || !data.locales[code] || typeof document === 'undefined') return;
    document.getElementById('cLocEditor')?.remove();
    const refCount = (data.locales[data.ref] || []).length;
    const overlay = document.createElement('div');
    overlay.id = 'cLocEditor';
    overlay.className = 'c-loc-editor-backdrop';
    overlay.innerHTML = `<div class="c-loc-editor" role="dialog">
        <div class="c-loc-editor-head"><strong>${esc(code.toUpperCase())} — тексты «${esc(data.name)}»</strong>
          <span class="c-loc-hint">Каждый блок — в {{ }}; @@жирный@@. Клик по block_NN — плейсхолдер в буфер.</span>
          <button type="button" class="c-loc-btn ghost" data-ed="close" title="Закрыть без сохранения">✕</button></div>
        <div class="c-loc-editor-body">
          <div class="c-loc-keys">${Array.from({ length: Math.max(refCount, data.locales[code].length) }, (_, i) => `<button type="button" class="c-loc-key" data-key="${i}" title="${esc(short((data.locales[data.ref] || [])[i] ?? '', 80))}">block_${pad(i)}</button>`).join('')}</div>
          <div class="c-loc-hl-wrap"><pre class="c-loc-hl" aria-hidden="true"></pre><textarea class="c-loc-text" spellcheck="false">${esc(serializeTxt(data.locales[code]))}</textarea></div>
        </div>
        <div class="c-loc-issues"></div>
        <div class="c-loc-editor-foot"><span class="c-loc-check"></span>
          <button type="button" class="c-loc-btn" data-ed="download" title="Скачать ${esc(code)}.txt">⬇ TXT</button>
          <button type="button" class="c-loc-btn primary" data-ed="save">Сохранить</button></div>
      </div>`;
    document.body.appendChild(overlay);
    const area = overlay.querySelector('textarea');
    const check = overlay.querySelector('.c-loc-check');
    const hl = overlay.querySelector('.c-loc-hl');
    let issueMap = new Map();
    let shownIssues = [];
    const paint = () => { hl.innerHTML = highlightTxt(area.value, issueMap); hl.scrollTop = area.scrollTop; hl.scrollLeft = area.scrollLeft; };
    area.addEventListener('input', paint);
    area.addEventListener('scroll', () => { hl.scrollTop = area.scrollTop; hl.scrollLeft = area.scrollLeft; });
    paint();
    const parsedNow = () => parseLocale(area.value, `${code}.txt`);
    const issuesBox = overlay.querySelector('.c-loc-issues');
    // Валидаторы как в «Коде»: число строк против эталона + та же проверка локалей
    // (язык и алфавит, непереведённое, мусор, переменные) — на лету, до сохранения.
    const refresh = () => {
      const blocks = parsedNow();
      const refBlocks = code === data.ref ? blocks : (data.locales[data.ref] || []);
      const trialLocales = { ...data.locales, [code]: blocks };
      let mine = [];
      if (root.RetKitLocaleLint) {
        try { mine = root.RetKitLocaleLint.lint({ locales: trialLocales, refCode: data.ref, ignore: ignoredKeys() }).issues.filter((x) => x.locale === code); } catch {}
      }
      issueMap = new Map();
      for (const x of mine) if (typeof x.block === 'number') issueMap.set(x.block, x.severity === 'error' || issueMap.get(x.block) === 'error' ? 'error' : 'warn');
      const errors = mine.filter((x) => x.severity === 'error');
      const warns = mine.length - errors.length;
      const langBad = mine.find((x) => x.block === null && /wrong_(lang|script)/.test(x.code));
      const info = root.RetKitLocaleLint?.langOf?.(code);
      const countOk = blocks.length === refBlocks.length;
      check.className = `c-loc-check ${errors.length || !countOk ? 'bad' : warns ? 'warn' : 'ok'}`;
      check.textContent = [
        code === data.ref ? `${blocks.length} строк (эталон)` : `${countOk ? '✓' : '✗'} строк ${blocks.length} из ${refBlocks.length}`,
        info?.lang || info?.script ? (langBad ? `✗ язык: ${langBad.message}` : '✓ язык') : 'язык не проверяется',
        errors.length ? `🔴 ${errors.length}` : '',
        warns ? `🟡 ${warns}` : '',
      ].filter(Boolean).join(' · ');
      // Клик по строке — к этому блоку в тексте; «игнор» — скрыть случай во всех локалях набора.
      shownIssues = mine;
      const hidden = ignoredKeys().length;
      issuesBox.innerHTML = mine.slice(0, 30).map((x, n) => `<div class="${x.severity} c-loc-issue" data-issue="${n}">${x.severity === 'error' ? '●' : '○'} ${typeof x.block === 'number' ? `block_${pad(x.block)}` : 'локаль'} — ${esc(x.code)}: ${esc(x.message)}${x.sample ? ` «${esc(x.sample)}»` : ''}<button type="button" class="c-loc-ign" data-ignore="${n}" title="Это не ошибка — скрыть этот случай во всех локалях набора">☐ игнор</button></div>`).join('')
        + (mine.length > 30 ? `<div>… ещё ${mine.length - 30}</div>` : '')
        + (hidden ? `<div class="c-loc-hidden">Скрыто как «не ошибка»: ${hidden} <button type="button" class="c-loc-ign" data-unhide="1">Показать скрытые</button></div>` : '');
      paint();
    };
    let timer = null;
    area.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(refresh, 250); });
    refresh();
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (event) => { if (event.key === 'Escape') close(); if ((event.metaKey || event.ctrlKey) && event.key === 's') { event.preventDefault(); saveNow(); } };
    document.addEventListener('keydown', onKey);
    const saveNow = () => {
      const blocks = parsedNow();
      if (!blocks.length) { host?.toast?.('Нет ни одного блока {{ }} — не сохранено'); return; }
      data.locales[code] = blocks;
      save(); relint(); render(); host?.onChange?.();
      host?.toast?.(`${code.toUpperCase()}: сохранено ${blocks.length} блоков`);
      close();
    };
    overlay.addEventListener('click', async (event) => {
      if (event.target === overlay) { close(); return; }
      const ign = event.target.closest('[data-ignore]');
      if (ign) { const x = shownIssues[Number(ign.dataset.ignore)]; if (x) { setIgnored([...ignoredKeys(), x.key]); refresh(); } return; }
      if (event.target.closest('[data-unhide]')) { setIgnored([]); refresh(); return; }
      const row = event.target.closest('[data-issue]');
      if (row) {
        const x = shownIssues[Number(row.dataset.issue)];
        if (x && typeof x.block === 'number') selectBlock(area, x.block);
        return;
      }
      const key = event.target.closest('[data-key]');
      if (key) { await copyPlaceholder(Number(key.dataset.key)); return; }
      const act = event.target.closest('[data-ed]')?.dataset.ed;
      if (act === 'close') close();
      if (act === 'save') saveNow();
      if (act === 'download') {
        const url = URL.createObjectURL(new Blob([area.value], { type: 'text/plain;charset=utf-8' }));
        Object.assign(document.createElement('a'), { href: url, download: `${code}.txt` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    });
    setTimeout(() => area.focus(), 30);
  }

  /** Номер строки, если значение слота — ровно один плейсхолдер этого набора. */
  function tokenIndex(value) {
    if (!data) return -1;
    const m = String(value || '').trim().match(/^\$\{\{\s*([A-Za-z0-9_-]+)\.block_(\d+)\s*\}\}\$$/);
    return m && m[1] === data.name ? Number(m[2]) : -1;
  }

  /** Правка одной строки одной локали (из письма, не открывая редактор). */
  function setLocaleString(code, index, text) {
    if (!data || !data.locales[code] || index < 0) return false;
    const blocks = data.locales[code].slice();
    while (blocks.length <= index) blocks.push('');
    blocks[index] = String(text ?? '');
    data.locales[code] = blocks;
    save(); relint(); render(); host?.onChange?.();
    return true;
  }

  /** Код локали, как он записан в наборе: PT_BR, pt-br → pt_BR; нет такой — ''. */
  function localeKey(code) {
    const want = String(code || '').toLowerCase().replace('-', '_');
    return Object.keys(data?.locales || {}).find((k) => k.toLowerCase().replace('-', '_') === want) || '';
  }

  /** Агент: вся локаль открытого письма целиком (порядок блоков как в эталоне) и/или тема. */
  function setLocaleBlocks(code, blocks, subject) {
    if (!data || !code) return { ok: false, error: 'нет открытых локалей' };
    const c = localeKey(code) || String(code);
    if (!data.locales[c]) return { ok: false, error: `локали ${c} нет. Есть: ${Object.keys(data.locales).join(', ')}` };
    if (Array.isArray(blocks)) {
      if (!blocks.length) return { ok: false, error: 'пустой список блоков' };
      data.locales[c] = blocks.map((t) => String(t ?? ''));
    }
    if (typeof subject === 'string') data.subjects = { ...(data.subjects || {}), [c]: subject };
    save(); relint(); render(); host?.onChange?.();
    return { ok: true, locale: c, blocks: data.locales[c].length, reference: (data.locales[data.ref] || []).length, subject: data.subjects?.[c] || '' };
  }

  function refStrings() {
    return data ? (data.locales[data.ref] || []).map((t, i) => ({ index: i, label: `block_${pad(i)} · ${short(t)}` })) : [];
  }

  // ─── Добавить вручную: набор, локаль, строку ──────────────────────────────

  function newSet() {
    const name = safeName(prompt('Имя набора локалей (из него плейсхолдеры: ${{ имя.block_00 }}$):', safeName(host?.mailName?.() || 'mail-locales')) || '');
    if (!name) return;
    data = { name, ref: 'en', locales: { en: [] }, order: ['en'] };
    active = 'original';
    save(); relint(); render(); host?.onChange?.();
    openEditor('en');
  }

  function addLocale() {
    if (!data) return;
    const raw = prompt(`Код новой локали (fr, de, es, ar, pt_BR…). Начнётся как копия ${data.ref.toUpperCase()} — переводите строки в редакторе.`, '');
    const code = String(raw || '').trim().replace('-', '_').replace(/^([a-z]{2})_([a-z]{2})$/i, (m, a, b) => `${a.toLowerCase()}_${b.toUpperCase()}`).replace(/^([A-Z]{2})$/, (m) => m.toLowerCase());
    if (!code) return;
    if (!/^[a-z]{2}(?:_[A-Z]{2})?$/.test(code)) { host?.toast?.(`«${raw}» — не код локали: две латинские буквы, например fr или pt_BR`); return; }
    if (!data.locales[code]) {
      data.locales[code] = (data.locales[data.ref] || []).slice();
      data.order = [...data.order.filter((c) => c !== code), code];
      save(); relint(); render(); host?.onChange?.();
      const known = root.RetKitLocaleLint?.langOf?.(code);
      host?.toast?.(`${code.toUpperCase()} добавлена копией ${data.ref.toUpperCase()}${known?.lang || known?.script ? '' : ' (язык этой локали проверка не знает — проверит только строки и мусор)'}`);
    }
    openEditor(code);
  }

  /** Новая строка во все локали (в эталоне — текст, в остальных пусто → подсветится). */
  async function addString() {
    if (!data) return;
    const text = prompt(`Текст новой строки (${data.ref.toUpperCase()}):`, '');
    if (!text) return;
    for (const code of Object.keys(data.locales)) data.locales[code] = [...data.locales[code], code === data.ref ? text : ''];
    save(); relint(); render(); host?.onChange?.();
    await copyPlaceholder(data.locales[data.ref].length - 1);
  }

  /** Выделить в редакторе n-й блок {{ … }} и прокрутить к нему. */
  function selectBlock(area, n) {
    const re = /\{\{([\s\S]*?)\}\}/g;
    let m; let i = 0;
    while ((m = re.exec(area.value)) !== null) {
      if (i === n) {
        area.focus();
        area.setSelectionRange(m.index + 2, m.index + m[0].length - 2);
        const before = area.value.slice(0, m.index).split('\n').length - 1;
        const lineHeight = parseFloat(getComputedStyle(area).lineHeight) || 20;
        area.scrollTop = Math.max(0, before * lineHeight - area.clientHeight / 3);
        area.dispatchEvent(new Event('scroll'));
        return true;
      }
      i += 1;
    }
    return false;
  }

  function tabTitle(code, s) {
    if (!s) return code.toUpperCase();
    const issues = (lint?.issues || []).filter((x) => x.locale === code).slice(0, 10)
      .map((x) => `${x.severity === 'error' ? '●' : '○'} ${typeof x.block === 'number' ? `block_${pad(x.block)}` : 'локаль'} — ${x.code}: ${x.message}${x.sample ? ` «${x.sample}»` : ''}`);
    return [`${code.toUpperCase()}${s.reference ? ' (эталон)' : ''}: ошибок ${s.errors}, предупреждений ${s.warnings}`, ...issues].join('\n');
  }

  function setActive(code) {
    if (!data) return;
    active = code === 'original' || data.locales[code] ? code : 'original';
    render();
    host?.onChange?.();
  }

  // ─── Привязка в свойствах блока ───────────────────────────────────────────

  /** Выпадашка «🌐 из локали» под текстовым полем слота (только текст/richText контента). */
  function slotPickerHtml(slotId, value, kind) {
    if (!data || !['text', 'richtext'].includes(String(kind || 'text').toLowerCase())) return '';
    const ref = data.locales[data.ref] || [];
    const m = String(value || '').match(/\$\{\{\s*([A-Za-z0-9_-]+)\.block_(\d+)\s*\}\}\$/);
    const current = m && m[1] === data.name ? Number(m[2]) : -1;
    const options = ref.map((t, i) => `<option value="${i}"${i === current ? ' selected' : ''}>block_${pad(i)} · ${esc(short(t))}</option>`).join('');
    return `<div class="c-loc-pick"><span title="Текст из локали «${esc(data.name)}»">🌐</span>
      <select data-locale-bind-for="${esc(slotId)}"><option value="">— свой текст —</option>${options}</select></div>`;
  }

  function valueForPick(index, previous) {
    if (index === '' || index === null || index === undefined) {
      // Отвязать: оставить текст эталона, чтобы поле не стало пустым.
      return resolveText(String(previous || ''), data.ref);
    }
    return token(data.name, Number(index));
  }

  // ─── ZIP ──────────────────────────────────────────────────────────────────

  async function loadJsZip() {
    if (root.JSZip) return root.JSZip;
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/vendor/jszip.min.js';
      s.onload = resolve; s.onerror = () => reject(new Error('JSZip не загрузился'));
      document.head.appendChild(s);
    });
    return root.JSZip;
  }

  async function exportZip() {
    if (!data || !host?.buildHtml) return;
    const errors = (lint?.issues || []).filter((x) => x.severity === 'error').length;
    if (errors && !confirm(`В локалях ${errors} 🔴 ошибок (наведите на вкладки). Всё равно скачать?`)) return;
    const { plain } = host?.stats?.() || {};
    if (plain && !confirm(`${plain} текстов письма не привязаны к локалям — во всех языках они останутся как есть. Скачать?`)) return;
    const bar = document.getElementById('cLocalesBar');
    const button = bar?.querySelector('[data-act="zip"]');
    try {
      const JSZip = await loadJsZip();
      const zip = new JSZip();
      const mail = safeName(host.mailName?.() || data.name);
      for (let i = 0; i < data.order.length; i += 1) {
        const code = data.order[i];
        if (button) button.textContent = `⬇ ${i + 1}/${data.order.length}`;
        const html = await host.buildHtml(code);
        zip.file(`${mail}/${code}/index.html`, host.applyRtl ? host.applyRtl(html, code) : applyRtl(html, code));
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href: url, download: `${mail}-locales.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      host?.toast?.(`ZIP: ${data.order.length} локалей`);
    } catch (error) {
      host?.toast?.(`ZIP не собран: ${error.message}`);
    } finally {
      if (button) button.textContent = '⬇ ZIP';
    }
  }

  /** Язык письма по его текстам: двухбуквенный код локали или ''. */
  function guessLocale(text) {
    const L = root.RetKitLocaleLint;
    if (!L?.detect || String(text || '').trim().length < 20) return '';
    const ranked = L.detect(text);
    const iso3 = ranked?.[0]?.[0];
    if (!iso3) return '';
    for (const code of ['en', 'ru', 'de', 'es', 'fr', 'it', 'pt', 'tr', 'ar', 'th', 'vi', 'id', 'ms', 'ko', 'ja', 'zh', 'pl', 'uk', 'nl', 'se', 'no', 'hi', 'ka']) {
      if (L.langOf(code)?.lang === iso3) return code;
    }
    return '';
  }

  /**
   * Письмо без локалей: один язык. ZIP с <mail>/<locale>/index.html —
   * тот же читаемый (не минифицированный) HTML, что и при работе с локалями.
   */
  async function exportSingleZip() {
    if (!host?.buildHtml) return;
    const guessed = guessLocale(host.canvasText?.() || '') || 'en';
    const answer = prompt('Язык письма (код локали: en, ru, fr, ar…) — по нему футер и RTL:', guessed);
    if (answer === null) return;
    const code = String(answer).trim().toLowerCase() || guessed;
    if (!/^[a-z]{2,3}(?:[_-][a-z0-9]{2,4})?$/.test(code)) { host?.toast?.(`Непонятный код локали: ${code}`); return; }
    const button = document.getElementById('cLocalesBar')?.querySelector('[data-act="zip-single"]');
    try {
      if (button) button.textContent = '⬇ …';
      const JSZip = await loadJsZip();
      const zip = new JSZip();
      const mail = safeName(host.mailName?.() || 'mail');
      const html = await host.buildHtml(code);
      zip.file(`${mail}/${code}/index.html`, host.applyRtl ? host.applyRtl(html, code) : applyRtl(html, code));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href: url, download: `${mail}-${code}.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      host?.toast?.(`ZIP: ${code.toUpperCase()}`);
    } catch (error) {
      host?.toast?.(`ZIP не собран: ${error.message}`);
    } finally {
      if (button) button.textContent = '⬇ ZIP';
    }
  }

  // ─── Подключение ─────────────────────────────────────────────────────────

  function mount(callbacks) {
    host = callbacks || {};
    relint();
    render();
  }

  root.RetKitConstructorLocales = {
    mount, render, importFiles, importDropped, switchItem, closeBatch, deleteBatch, removeItem, batchReport, exportBatchZip, qaBatch, showQa, unplaced, orderOf, fixOrder, localizeBlocks, resolveText, applyRtl, autoBindValue, bindingStats,
    slotPickerHtml, valueForPick, setActive, exportZip, exportSingleZip, guessLocale, subjectFromTxt, preheaderIndexFromTxt, setSubject, toggleStrings, openEditor, copyPlaceholder, afterPaste, highlightTxt,
    markTokens, tokenIndex, setLocaleString, setLocaleBlocks, localeKey, itemsSnapshot, exportHtml, ignoredKeys, setIgnored, refStrings, addLocale, newSet, addString, token: (i) => (data ? token(data.name, i) : ''),
    get active() { return data ? active : 'original'; },
    get data() { return data ? JSON.parse(JSON.stringify(data)) : null; },
    get lint() { return lint; },
    get batch() { return batch ? { ns: batch.ns, master: batch.master, current: batch.current, items: batch.items.map((it) => ({ title: it.title, slug: it.slug, locales: it.data.order, problems: it.problems })) } : null; },
    _parseLocale: parseLocale, _localeCodeOf: localeCodeOf,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
