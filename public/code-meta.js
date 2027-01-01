/* global state, subjectFromTxt, setLocaleRawContent, persistNamespaceScope, saveAuxiliarySourceFile, rebuildSourceEmail, userNamespaces */
/**
 * «Код»: поля SUBJECT и PREHEADER для открытой локали — как в конструкторе.
 *
 *  • Тема живёт в txt локали строкой «Subject: …» (Assunto/Asunto/Тема — подпись
 *    сохраняется). Правка переписывает эту строку; нет строки — добавляется
 *    «Subject: …» первой. Уходит в ZIP (subjects.csv), в UCC и в MoEngage.
 *  • Прехедер живёт в templates/helpers/preheader.pug письма.
 *    - Там плейсхолдер ${{ ns.block_NN }}$ → поле правит этот блок открытой локали.
 *    - Там обычный текст → он общий для всех языков; кнопка «🌐 по локалям»
 *      делает его блоком локалей (в каждую локаль — текущий текст, дальше
 *      переводите по языкам).
 */
(function codeMeta(root) {
  const FILE = 'templates/helpers/preheader.pug';
  const FILE_JADE = 'templates/helpers/preheader.jade';
  const TOKEN_RE = /\$\{\{\s*([\w-]+)\.block_(\d+)\s*\}\}\$/;
  const LABEL_RE = /^(\s*)([\p{L}][\p{L}\p{M} ]{0,29}):[ \t]*(.+)$/u;
  let bar = null;
  let lastKey = '';
  let pre = { ctxKey: '', text: '', token: null, exists: false, loading: false };
  let tSubj = null; let tPre = null;

  const ctxOf = () => (typeof state !== 'undefined' ? state.srcCtx : null);
  const code = () => String((typeof state !== 'undefined' && state.activeLocale) || 'original');
  const userNs = () => (typeof userNamespaces === 'function' ? userNamespaces() : (state.namespaces || []).filter((n) => !n.builtin));
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Набор, в котором у локали лежит тема (или первый пользовательский). */
  function subjectNs(c) {
    const list = userNs();
    return list.find((ns) => subjectFromTxt(ns.localeRaw?.[c])) || list.find((ns) => ns.localeRaw?.[c] != null || ns.locales?.[c]) || null;
  }

  /** Заменить / добавить строку темы в txt, не трогая блоки {{…}}. */
  function setSubjectInTxt(raw, value) {
    const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n');
    let depth = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (depth === 0 && !line.includes('{{')) {
        const m = line.match(LABEL_RE);
        if (m) { lines[i] = `${m[1]}${m[2]}: ${value}`; return lines.join('\n'); }
      }
      depth += (line.match(/\{\{/g) || []).length - (line.match(/\}\}/g) || []).length;
      if (depth < 0) depth = 0;
    }
    return `Subject: ${value}\n\n${lines.join('\n')}`.replace(/\n{3,}$/, '\n');
  }

  /** Заменить текст N-го блока {{…}} в txt (подписи и пустые строки на месте). */
  function setBlockInTxt(raw, n, value) {
    let i = -1;
    let hit = false;
    const out = String(raw || '').replace(/\{\{([\s\S]*?)\}\}/g, (all) => { i += 1; if (i !== n) return all; hit = true; return `{{${value}}}`; });
    return hit ? out : null;
  }

  function persist() {
    const ctx = ctxOf();
    if (ctx) persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);
  }

  function parsePug(src) {
    const m = String(src || '').match(/div\.preheader=\s*("(?:[^"\\]|\\.)*")/);
    let text = '';
    if (m) { try { text = JSON.parse(m[1]); } catch { text = ''; } }
    text = text.replace(/\u00a0+$/, '').trim();
    const t = text.match(TOKEN_RE);
    return { text, token: t ? { ns: t[1], n: Number(t[2]) } : null };
  }
  const pugFor = (text) => `div.preheader= ${JSON.stringify(`${text}${text ? ' ' : ''}${'\u00a0'.repeat(120)}`)}\n`;

  async function loadPreheader(ctx) {
    const key = `${ctx.brand}/${ctx.mail}`;
    pre = { ctxKey: key, text: '', token: null, exists: false, loading: true };
    try {
      const r = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(FILE)}`).then((x) => (x.ok ? x.json() : null));
      if (pre.ctxKey !== key) return;
      if (r?.ok) pre = { ctxKey: key, ...parsePug(r.content), exists: true, loading: false };
      else pre = { ctxKey: key, text: '', token: null, exists: false, loading: false };
    } catch {
      pre.loading = false;
    }
    lastKey = ''; tick();
  }

  async function writePreheader(text) {
    const ctx = ctxOf();
    if (!ctx) return;
    const body = pugFor(text);
    await saveAuxiliarySourceFile(ctx, FILE, body);
    // Старые сборки читают .jade — держим копию в том же виде.
    fetch('/api/wb/email-file', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, file: FILE_JADE, content: body }) }).catch(() => {});
  }

  function preheaderValue(c) {
    if (!pre.token) return pre.text;
    const ns = (state.namespaces || []).find((x) => x.name === pre.token.ns);
    return String(ns?.locales?.[c]?.[pre.token.n] ?? '');
  }

  function render() {
    const ctx = ctxOf();
    if (!bar) return;
    if (!ctx) { bar.hidden = true; return; }
    bar.hidden = false;
    const c = code();
    const isOrig = c === 'original';
    const ns = isOrig ? null : subjectNs(c);
    const subj = ns ? subjectFromTxt(ns.localeRaw?.[c]) : '';
    const pv = isOrig && pre.token ? '' : preheaderValue(c);
    const preHint = pre.loading ? 'загрузка…'
      : !pre.exists ? 'у этого письма нет прехедера (собрано не в конструкторе)'
        : pre.token ? `локаль ${c.toUpperCase()} · блок ${String(pre.token.n).padStart(2, '0')}`
          : 'общий для всех языков';
    bar.innerHTML = `
      <label class="cm-row"><span class="cm-label">SUBJECT</span>
        <input id="cmSubject" class="cm-input" ${isOrig || !ns ? 'disabled' : ''} value="${esc(subj)}" placeholder="${isOrig ? 'выберите язык — тема у каждой локали своя' : ns ? 'тема письма для этой локали' : 'у локали нет txt — загрузите локали'}">
        <span class="cm-note" id="cmSubjNote">${isOrig ? '' : esc(c.toUpperCase())}</span></label>
      <label class="cm-row"><span class="cm-label">PREHEADER</span>
        <input id="cmPre" class="cm-input" ${!pre.exists || pre.loading || (isOrig && pre.token) ? 'disabled' : ''} value="${esc(pv)}" placeholder="${isOrig && pre.token ? 'выберите язык — прехедер у каждой локали свой' : 'скрытая строка рядом с темой во входящих'}">
        <span class="cm-note">${esc(preHint)}</span>
        ${pre.exists && !pre.token && userNs().length ? '<button type="button" class="cm-btn" id="cmPreLoc" title="Сделать прехедер блоком локалей: в каждую локаль ляжет текущий текст, дальше правите по языкам">🌐 по локалям</button>' : ''}
      </label>`;
    const si = bar.querySelector('#cmSubject');
    si?.addEventListener('input', () => {
      clearTimeout(tSubj);
      tSubj = setTimeout(() => {
        const n = subjectNs(c);
        if (!n) return;
        setLocaleRawContent(n, c, setSubjectInTxt(n.localeRaw?.[c] ?? '', si.value.trim()));
        persist();
        lastKey = keyNow();
        const note = bar.querySelector('#cmSubjNote'); if (note) note.textContent = `${c.toUpperCase()} · сохранено`;
      }, 400);
    });
    const pi = bar.querySelector('#cmPre');
    pi?.addEventListener('input', () => {
      clearTimeout(tPre);
      tPre = setTimeout(async () => {
        const v = pi.value.trim();
        if (pre.token) {
          const n = (state.namespaces || []).find((x) => x.name === pre.token.ns);
          if (!n) return;
          const raw = setBlockInTxt(n.localeRaw?.[c] ?? '', pre.token.n, v);
          if (raw == null) { root.alert?.(`В локали ${c.toUpperCase()} нет блока ${pre.token.n} — откройте локаль и добавьте его`); return; }
          setLocaleRawContent(n, c, raw);
          persist();
          lastKey = keyNow();
          rebuildSourceEmail();
        } else {
          pre.text = v;
          await writePreheader(v);
        }
      }, 600);
    });
    bar.querySelector('#cmPreLoc')?.addEventListener('click', async () => {
      const n = userNs()[0];
      if (!n) return;
      const codes = Object.keys(n.locales || {});
      if (!codes.length) return;
      const idx = Math.max(...codes.map((k) => (n.locales[k] || []).length));
      const text = pre.text || '';
      for (const k of codes) {
        let raw = String(n.localeRaw?.[k] ?? '');
        const have = (raw.match(/\{\{/g) || []).length;
        for (let j = have; j < idx; j += 1) raw += `\n\n{{}}`; // выровнять номера, если локаль короче
        raw = `${raw.replace(/\s+$/, '')}\n\nPreheader: {{${text}}}\n`;
        setLocaleRawContent(n, k, raw);
      }
      persist();
      pre.token = { ns: n.name, n: idx };
      await writePreheader(`\${{ ${n.name}.block_${String(idx).padStart(2, '0')} }}$`);
      lastKey = ''; tick();
    });
  }

  function keyNow() {
    const ctx = ctxOf();
    if (!ctx) return 'none';
    const c = code();
    const ns = subjectNs(c);
    return [ctx.brand, ctx.mail, c, ns?.name || '', subjectFromTxt(ns?.localeRaw?.[c]), pre.ctxKey, pre.loading, pre.token ? preheaderValue(c) : pre.text].join('|');
  }

  function tick() {
    if (typeof state === 'undefined') return;
    const ctx = ctxOf();
    if (ctx && pre.ctxKey !== `${ctx.brand}/${ctx.mail}` && !pre.loading) loadPreheader(ctx);
    if (bar && bar.contains(document.activeElement)) return; // человек печатает — не перерисовываем
    const k = keyNow();
    if (k === lastKey) return;
    lastKey = k;
    render();
  }

  function mount() {
    const anchor = document.getElementById('namespaceBar') || document.getElementById('localeBar');
    if (!anchor) return;
    bar = document.createElement('div');
    bar.id = 'codeMetaBar';
    bar.hidden = true;
    anchor.after(bar);
    const css = document.createElement('style');
    css.textContent = `#codeMetaBar{display:flex;flex-direction:column;gap:6px;padding:8px 16px;border-bottom:1px solid var(--border,#1f2a3a);background:var(--bg-2,#0d141f)}
#codeMetaBar[hidden]{display:none}
#codeMetaBar .cm-row{display:flex;align-items:center;gap:10px}
#codeMetaBar .cm-label{width:96px;flex:none;font:600 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#8b97ab}
#codeMetaBar .cm-input{flex:1;min-width:0;background:#0f1722;border:1px solid #2a3647;border-radius:8px;color:#e6edf7;padding:7px 10px;font:13px ui-monospace,Menlo,monospace}
#codeMetaBar .cm-input:disabled{opacity:.55}
#codeMetaBar .cm-input:focus{outline:none;border-color:#3b82f6}
#codeMetaBar .cm-note{flex:none;color:#8b97ab;font-size:11px;max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#codeMetaBar .cm-btn{flex:none;background:#162132;border:1px solid #2a3647;color:#e6edf7;border-radius:7px;padding:5px 9px;font-size:12px;cursor:pointer}`;
    document.head.appendChild(css);
    setInterval(tick, 600);
    tick();
  }

  root.RetKitCodeMeta = { setSubjectInTxt, setBlockInTxt, parsePug, pugFor, refresh: () => { lastKey = ''; tick(); } };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
