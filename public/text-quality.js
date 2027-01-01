/*! RetKit text-quality — редакторская проверка текста письма (без модели и сети).
 *  Дополняет locale-lint: тот ловит «не тот язык / не переведено / мусор / пропуски»,
 *  этот — то, что видит читатель и комплаенс:
 *
 *   error  length        — тема/кнопка/заголовок длиннее, чем влезает (по роли)
 *   error  compliance    — обещание дохода без риска: «guaranteed profit», «без риска»…
 *   error  template      — сломанная подстановка в тексте: {{ }}, undefined, NaN, [object Object]
 *   error  numbers       — в переводе другие цены/проценты, чем в эталоне
 *   warn   direction     — «+0.54%», а в тексте «упали» (или наоборот)
 *   warn   length        — длина на грани
 *   warn   overflow      — короткий текст (кнопка/заголовок) в переводе сильно длиннее эталона
 *   warn   typography    — двойной пробел, пробел перед знаком, «слово слово», непарные скобки/кавычки
 *   warn   shouting      — КАПС и «!!!»
 *   warn   generic_cta   — «click here», «нажмите здесь»
 *   warn   raw_url       — голая ссылка в видимом тексте
 *
 *  API (root.RetKitTextQuality):
 *   check(text, { role?, locale? }) → issues[]
 *   checkItems([{ role, text, locale?, id? }]) → { ok, summary, items }
 *   checkLocales({ locales: {code: string[]}, refCode? }) → { ok, summary, locales }
 *   format(result, { detail?: 'errors'|'all', limit? }) → компактный текст для агента
 *   ROLES — бюджеты длины
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';

  /** Бюджеты длины в символах. Источник — как режут почтовики и кнопки 600px-писем. */
  const ROLES = {
    subject:    { warn: 50, error: 80,  label: 'тема' },
    preheader:  { warn: 90, error: 140, label: 'прехедер', min: 20 },
    heading:    { warn: 60, error: 90,  label: 'заголовок' },
    subheading: { warn: 110, error: 160, label: 'подзаголовок' },
    cta:        { warn: 22, error: 32,  label: 'кнопка', words: 5 },
    alt:        { warn: 100, error: 150, label: 'alt картинки' },
    body:       { warn: 900, error: 1600, label: 'текст' },
  };

  const ACRONYMS = new Set(['USD','EUR','GBP','JPY','CHF','AUD','CAD','CNY','BTC','ETH','USDT','CFD','CFDS','ETF','ETFS','GDP','CPI','FOMC','ECB','FED','IPO','CEO','API','VIP','FAQ','KYC','APP','PDF','USA','UK','EU','UAE','OK','AI','NFT','PMI','OPEC','IQ','TV','PIN','SMS','URL','ID','NASDAQ','NYSE','DAX','FTSE','IMF','BOE','BOJ','RBA','SNB','WTI','XAU','XAG','MT4','MT5','IQBR','NVDA','AAPL','TSLA','AMZN','MSFT','META','GOOGL','XOM']);

  // Комплаенс брокера: обещание прибыли без риска. Только однозначные формулировки.
  const COMPLIANCE = [
    /\bguaranteed\s+(?:profit|income|returns?|earnings|win)/i,
    /\b(?:risk[- ]free|no[- ]risk|without\s+(?:any\s+)?risk|zero\s+risk)\b/i,
    /\b(?:can'?t|cannot|never)\s+lose\b/i,
    /\b(?:easy|quick|fast)\s+money\b/i,
    /\b100\s?%\s+(?:profit|win|guaranteed)/i,
    /гарантированн\S*\s+(?:доход|прибыл|заработ|выигрыш)/i,
    /без\s+(?:всякого\s+|какого-либо\s+)?риска/i,
    /(?:лёгкие|легкие|быстрые)\s+деньги/i,
    /\bganancias?\s+garantizad/i, /\bsin\s+riesgo/i,
    /\blucro\s+garantid/i, /\bsem\s+risco/i,
    /\bgain\s+garanti/i, /\bsans\s+risque/i,
    /\bkeuntungan\s+(?:yang\s+)?dijamin/i, /\btanpa\s+risiko/i,
    /\bgaranti\s+kazan/i, /\brisksiz\b/i,
    /\bgarantierte[nr]?\s+gewinn/i, /\bohne\s+risiko/i,
    /\bguadagn\S*\s+garantit/i, /\bsenza\s+rischi/i,
    /lợi nhuận đảm bảo/i, /không\s+(?:có\s+)?rủi\s+ro/i,
  ];

  const GENERIC_CTA = /^(?:click\s+here|here|read\s+more|more|нажмите\s+здесь|здесь|подробнее|далее|clique\s+aqui|haga\s+clic\s+aquí|klik\s+di\s+sini)$/i;

  // Направление движения: корни «рост/падение» на нескольких языках.
  const UP = /\b(?:rose|rise[sn]?|rising|gain(?:s|ed)?|jump(?:s|ed)?|surg(?:e|es|ed)|climb(?:s|ed)?|soar(?:s|ed)?|rall(?:y|ied)|up\s+by|advanced)\b|вырос|подорож|прибав|подскоч|укрепил|subi[óoe]|subiu|ganó|ganhou|augment|hausse|naik|menguat|tăng/i;
  const DOWN = /\b(?:fell|fall(?:s|en)?|drop(?:s|ped)?|declin(?:e|es|ed)|slid|slump(?:s|ed)?|plung(?:e|es|ed)|tumbl(?:e|es|ed)|sank|lost|down\s+by|retreat(?:s|ed)?)\b|упал|подешев|снизил|потерял|просел|рухнул|cay[óo]|caiu|baj[óo]|perdi[óo]|baiss|chut|turun|melemah|giảm/i;

  function strip(text) {
    return String(text == null ? '' : text)
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
      .replace(/@@/g, '');
  }
  /** Длина, как её увидит читатель: подстановка {{x}} ≈ 10 символов. */
  function visibleLength(text) {
    return strip(text).replace(/\$\{\{[^}]*\}\}\$|\{\{[^}]*\}\}/g, '##########').replace(/\s+/g, ' ').trim().length;
  }

  function issue(level, rule, message) { return { level, rule, message }; }

  function check(text, opts) {
    const role = (opts && opts.role) || '';
    const locale = String((opts && opts.locale) || '').toLowerCase();
    const base = locale.split(/[-_]/)[0];
    const raw = String(text == null ? '' : text);
    const plain = strip(raw);
    const out = [];
    if (!plain.trim()) {
      if (role === 'subject' || role === 'cta' || role === 'heading') out.push(issue('error', 'empty', `${(ROLES[role] || {}).label || 'текст'} пустой`));
      return out;
    }

    const budget = ROLES[role];
    if (budget) {
      const len = visibleLength(raw);
      if (len > budget.error) out.push(issue('error', 'length', `${budget.label}: ${len} симв. — не влезет (≤ ${budget.warn})`));
      else if (len > budget.warn) out.push(issue('warn', 'length', `${budget.label}: ${len} симв. — на грани (≤ ${budget.warn})`));
      if (budget.min && len < budget.min) out.push(issue('warn', 'length', `${budget.label}: ${len} симв. — коротко, почтовик дотянет его текстом письма`));
      if (budget.words) {
        const words = plain.trim().split(/\s+/).length;
        if (words > budget.words) out.push(issue('warn', 'length', `${budget.label}: ${words} слов — для кнопки много`));
      }
    }

    if (/\{\{\s*\}\}|\{\s\{|\}\s\}|\bundefined\b|\[object Object\]|\bNaN\b|(?:^|\s)null(?:\s|$)/.test(raw)) out.push(issue('error', 'template', 'сломанная подстановка: пустые {{ }}, undefined, NaN или [object Object]'));
    const o = (raw.match(/\{\{/g) || []).length, c = (raw.match(/\}\}/g) || []).length;
    if (o !== c) out.push(issue('error', 'template', `{{ встречается ${o} раз, }} — ${c}`));

    for (const re of COMPLIANCE) {
      const m = plain.match(re);
      if (m) { out.push(issue('error', 'compliance', `обещание дохода без риска: «${m[0]}» — для брокера нельзя`)); break; }
    }

    for (const sentence of plain.split(/(?<=[.!?。])\s+|\n+/)) {
      const plus = /(?:^|[\s(:])\+\s?\d+(?:[.,]\d+)?\s?%/.test(sentence);
      const minus = /(?:^|[\s(:])[-−–]\s?\d+(?:[.,]\d+)?\s?%/.test(sentence);
      if (plus === minus) continue;
      if (plus && DOWN.test(sentence) && !UP.test(sentence)) out.push(issue('warn', 'direction', `«+…%», а по тексту падение: «${sentence.trim().slice(0, 90)}»`));
      if (minus && UP.test(sentence) && !DOWN.test(sentence)) out.push(issue('warn', 'direction', `«−…%», а по тексту рост: «${sentence.trim().slice(0, 90)}»`));
    }

    const typo = [];
    if (/\S {2,}\S/.test(plain)) typo.push('двойной пробел');
    if (base !== 'fr' && /[\p{L}\d)»"] +[,.;:!?](?:\s|$)/u.test(plain)) typo.push('пробел перед знаком препинания');
    if (/[a-zа-яё][,;][A-Za-zА-Яа-яЁё]/.test(plain)) typo.push('нет пробела после запятой');
    const rep = plain.match(/(?:^|\s)([A-Za-zА-Яа-яЁё]{3,})\s+\1(?=\s|[,.!?]|$)/i);
    if (rep) typo.push(`повтор слова «${rep[1]}»`);
    for (const [a, b] of [['(', ')'], ['[', ']'], ['«', '»']]) {
      if (plain.split(a).length !== plain.split(b).length) typo.push(`непарные ${a}${b}`);
    }
    if (((plain.match(/"/g) || []).length) % 2) typo.push('непарные кавычки "');
    if (typo.length) out.push(issue('warn', 'typography', typo.join(', ')));

    const caps = (plain.match(/(?<![\p{L}\d])[A-ZА-ЯЁ]{3,}(?![\p{L}\d])/gu) || []).filter((w) => !ACRONYMS.has(w.toUpperCase()));
    const letters = (plain.match(/\p{L}/gu) || []).length;
    const upper = (plain.match(/\p{Lu}/gu) || []).length;
    if (caps.length >= 3 || (letters > 20 && upper / letters > 0.6 && role !== 'cta')) out.push(issue('warn', 'shouting', `КАПС: ${caps.slice(0, 4).join(' ') || 'почти весь текст'}`));
    if (/!{2,}/.test(plain) || (plain.match(/!/g) || []).length > (role === 'body' || !role ? 3 : 1)) out.push(issue('warn', 'shouting', 'много «!»'));

    if (role === 'cta' && GENERIC_CTA.test(plain.trim())) out.push(issue('warn', 'generic_cta', `«${plain.trim()}» — кнопка не говорит, что будет`));
    if (role && role !== 'body' && /(?:^|\s)(?:https?:\/\/|www\.)\S+/i.test(plain)) out.push(issue('warn', 'raw_url', 'голая ссылка в тексте'));
    return out;
  }

  /** Число из записи любой локали: 2,345.60 / 2.345,60 / 2 345,6 / 1.2 → Number. */
  function parseNumber(s) {
    const t = s.replace(/[\u00a0\u202f ]/g, '');
    const lastSep = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
    if (lastSep === -1) return Number(t);
    const frac = t.slice(lastSep + 1);
    const seps = (t.match(/[.,]/g) || []).length;
    // Одиночный разделитель и ровно 3 цифры после — тысячи (1,234 / 1.234), иначе дробь.
    if (seps === 1 && frac.length === 3) return Number(t.replace(/[.,]/g, ''));
    return Number(t.slice(0, lastSep).replace(/[.,]/g, '') + '.' + frac);
  }

  /** Числа, по которым перевод сверяется с эталоном: проценты, дроби, всё ≥ 100. Даты (1–31) и годы не трогаем. */
  function keyNumbers(text) {
    const plain = strip(text).replace(/\$\{\{[^}]*\}\}\$|\{\{[^}]*\}\}/g, ' ');
    const out = [];
    const re = /\d[\d.,\u00a0\u202f ]*\d|\d/g;
    let m;
    while ((m = re.exec(plain))) {
      let token = m[0];
      // «21 27» — два числа через пробел, а не тысячи: пробел-тысячи только перед ровно 3 цифрами.
      if (/ /.test(token) && !/^\d{1,3}(?: \d{3})+(?:[.,]\d+)?$/.test(token)) {
        const first = token.split(' ')[0];
        re.lastIndex = m.index + first.length;
        token = first;
      }
      token = token.replace(/[.,]+$/, '');
      const after = plain.slice(m.index + m[0].length, m.index + m[0].length + 2);
      const pct = /^\s?%/.test(plain.slice(m.index + token.length, m.index + token.length + 2)) || (token === m[0] && /^\s?%/.test(after));
      const v = parseNumber(token);
      if (!Number.isFinite(v)) continue;
      const decimal = !Number.isInteger(v);
      if (!pct && !decimal && v < 100) continue;
      if (!pct && Number.isInteger(v) && v >= 1900 && v <= 2100) continue;
      out.push(String(v) + (pct ? '%' : ''));
    }
    return out.sort();
  }

  function diffNumbers(ref, cur) {
    const a = keyNumbers(ref), b = keyNumbers(cur);
    const count = (list, x) => list.filter((y) => y === x).length;
    const missing = [...new Set(a)].filter((x) => count(a, x) > count(b, x));
    const extra = [...new Set(b)].filter((x) => count(b, x) > count(a, x));
    return { missing, extra };
  }

  function tally(issues) {
    let e = 0, w = 0;
    for (const it of issues) it.level === 'error' ? e++ : w++;
    return [e, w];
  }

  function checkItems(list) {
    const items = (Array.isArray(list) ? list : []).map((it, i) => ({
      id: it && it.id != null ? String(it.id) : String(i),
      role: (it && it.role) || 'body',
      locale: (it && it.locale) || '',
      text: String((it && it.text) || ''),
      issues: check(it && it.text, { role: (it && it.role) || 'body', locale: it && it.locale }),
    }));
    let errors = 0, warnings = 0;
    for (const it of items) { const [e, w] = tally(it.issues); errors += e; warnings += w; }
    return { ok: errors === 0, errors, warnings, summary: errors || warnings ? `🔴${errors} 🟡${warnings}` : '✓', items };
  }

  /** Короткий эталонный блок — это кнопка или заголовок: следим за раздуванием перевода. */
  function guessRole(refText) {
    const plain = strip(refText).trim();
    const len = visibleLength(refText);
    if (!plain) return 'body';
    if (len <= 28 && plain.split(/\s+/).length <= 4 && !/[.:]$/.test(plain)) return 'cta';
    if (len <= 70 && !/[.]$/.test(plain)) return 'heading';
    return 'body';
  }

  function checkLocales(opts) {
    const locales = (opts && opts.locales) || {};
    const codes = Object.keys(locales);
    const refCode = (opts && opts.refCode && locales[opts.refCode]) ? opts.refCode
      : codes.find((c) => /^en(?:[-_]|$)/i.test(c)) || codes[0];
    const ref = locales[refCode] || [];
    // Известные роли текстов (пакет: заголовок, приветствие, абзац, кнопка…) — иначе угадываем по длине.
    const ROLE_MAP = { title: 'heading', heading: 'heading', greeting: 'subheading', subheading: 'subheading', button: 'cta', cta: 'cta', text: 'body', body: 'body', highlight: 'body', note: 'body' };
    const known = Array.isArray(opts && opts.roles) ? opts.roles.map((r) => ROLE_MAP[r] || 'body') : null;
    const out = {};
    let errors = 0, warnings = 0;
    for (const code of codes) {
      const blocks = Array.isArray(locales[code]) ? locales[code] : [];
      const rows = [];
      // Блоков не столько, сколько в эталоне: тексты съехали, поблочно сравнивать нельзя
      // (сама ошибка — у проверки локалей). Проверяем только сам текст.
      const aligned = blocks.length === ref.length;
      blocks.forEach((text, i) => {
        const refText = ref[i];
        const issues = check(text, { locale: code });
        if (code !== refCode && refText != null && aligned) {
          const d = diffNumbers(refText, text);
          if (d.missing.length || d.extra.length) issues.push(issue('error', 'numbers', `числа не как в ${refCode}: нет ${d.missing.join(', ') || '—'}, лишние ${d.extra.join(', ') || '—'}`));
          const role = known ? known[i] || 'body' : guessRole(refText);
          if (role !== 'body') {
            const a = visibleLength(refText), b = visibleLength(text);
            if (b > Math.max(a * 1.6, a + 12) && b > ROLES[role].warn) issues.push(issue(b > ROLES[role].error ? 'error' : 'warn', 'overflow', `${ROLES[role].label}? ${b} симв. против ${a} в ${refCode} — может не влезть`));
          }
        }
        if (issues.length) rows.push({ block: i + 1, issues });
      });
      for (const r of rows) { const [e, w] = tally(r.issues); errors += e; warnings += w; }
      out[code] = rows;
    }
    const line = codes.map((c) => {
      let e = 0, w = 0;
      for (const r of out[c]) { const [a, b] = tally(r.issues); e += a; w += b; }
      return `${c} ${e ? '🔴' + e : w ? '🟡' + w : '✓'}`;
    }).join(' · ');
    return { ok: errors === 0, errors, warnings, refCode, summary: line, locales: out };
  }

  function format(result, opts) {
    const detail = (opts && opts.detail) || 'all';
    const limit = (opts && opts.limit) || 60;
    const lines = [];
    const keep = (it) => detail === 'all' || it.level === 'error';
    const mark = (it) => (it.level === 'error' ? '🔴' : '🟡');
    if (result && result.items) {
      lines.push(`Тексты: ${result.summary}`);
      for (const it of result.items) for (const x of it.issues.filter(keep)) lines.push(`${mark(x)} [${it.role}${it.locale ? ' ' + it.locale : ''}${it.id && !/^\d+$/.test(it.id) ? ' ' + it.id : ''}] ${x.message}`);
    } else if (result && result.locales) {
      lines.push(`Текст по локалям (эталон ${result.refCode}): ${result.summary}`);
      for (const [code, rows] of Object.entries(result.locales)) for (const r of rows) for (const x of r.issues.filter(keep)) lines.push(`${mark(x)} ${code} блок ${r.block}: ${x.message}`);
    }
    if (lines.length > limit + 1) return lines.slice(0, limit + 1).concat(`… ещё ${lines.length - limit - 1}`).join('\n');
    return lines.join('\n');
  }

  root.RetKitTextQuality = { VERSION, ROLES, check, checkItems, checkLocales, keyNumbers, visibleLength, guessRole, format };
})(typeof globalThis !== 'undefined' ? globalThis : this);
