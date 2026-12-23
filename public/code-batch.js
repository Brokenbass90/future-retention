/*
 * code-batch.js — пакет писем во вкладке «Код».
 *
 * Конструктор переносит весь пакет: каждое письмо — своей рабочей копией (X_preview)
 * со своим набором локалей, список — в localStorage (retkit-code-batch-v1). Здесь
 * над письмом строка «📦 Пакет»:
 *   • вкладка письма — открыть его в «Коде» (вся обработка «Кода»: локали,
 *     плейсхолдеры, проверки, «→ UCC»);
 *   • ⬇ ZIP пакета — каждое письмо на всех локалях тем же экспортом, что «→ UCC»
 *     (с правками, сделанными в «Коде»), + subjects.csv;
 *   • 🗑 Закрыть пакет — рабочие копии писем и их локали в корзину, строка исчезает.
 */
(function () {
  'use strict';
  const KEY = 'retkit-code-batch-v1';
  const BAR_ID = 'codeBatchBar';

  const read = () => { try { const b = JSON.parse(localStorage.getItem(KEY) || 'null'); return b && Array.isArray(b.items) && b.items.length ? b : null; } catch { return null; } };
  const write = (b) => { try { b ? localStorage.setItem(KEY, JSON.stringify(b)) : localStorage.removeItem(KEY); } catch {} };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const say = (text, type = 'info', ms = 4000) => { try { (window.toast || console.log)(text, type, ms); } catch {} };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function openMailName() {
    try { return new URLSearchParams(location.search).get('mail') || ''; } catch { return ''; }
  }

  function ensureBar() {
    let bar = document.getElementById(BAR_ID);
    if (bar) return bar;
    const anchor = document.getElementById('localeBar');
    if (!anchor) return null;
    bar = document.createElement('div');
    bar.id = BAR_ID;
    bar.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 14px;border-bottom:1px solid var(--border,#263140);background:var(--bg-1,#0f1722);font:12px/1.3 Inter,system-ui,sans-serif;flex:0 0 auto';
    anchor.parentNode.insertBefore(bar, anchor);
    return bar;
  }

  function render() {
    const b = read();
    const bar = document.getElementById(BAR_ID) || (b ? ensureBar() : null);
    if (!b) { bar?.remove(); return; }
    if (!bar) return;
    const current = b.items.findIndex((it) => it.mail === b.openMail);
    const tabs = b.items.map((it, i) => `<button type="button" data-i="${i}" title="${esc(it.title)}: ${esc(it.locales.join(', '))}" style="border:1px solid ${i === current ? '#4f7cff' : 'transparent'};background:${i === current ? '#4f7cff' : 'transparent'};color:${i === current ? '#fff' : '#9fb0c6'};border-radius:6px;padding:3px 9px;font:600 12px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap">${esc(it.title)}</button>`).join('');
    const btn = 'border:1px solid #334155;background:transparent;color:#9fb0c6;border-radius:6px;padding:3px 8px;font:12px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap';
    bar.innerHTML = `<b style="white-space:nowrap">📦 Пакет · ${b.items.length}</b><div style="display:flex;gap:2px;flex-wrap:wrap;flex:1 1 auto;min-width:0">${tabs}</div>
      <button type="button" data-act="zip" style="${btn}" title="Все письма пакета на всех локалях (с правками «Кода») + subjects.csv">⬇ ZIP пакета</button>
      <button type="button" data-act="close" style="${btn}" title="Удалить рабочие копии писем пакета и их локали">🗑 Закрыть пакет</button>`;
    bar.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => openItem(Number(el.dataset.i))));
    bar.querySelector('[data-act="zip"]').addEventListener('click', (e) => exportZip(e.currentTarget));
    bar.querySelector('[data-act="close"]').addEventListener('click', () => closeBatch());
  }

  async function openItem(i, { quiet = false } = {}) {
    const b = read();
    const it = b?.items?.[i];
    if (!it || typeof window.loadEmailFromBase !== 'function') return false;
    if (typeof window.__retkitRestoreWorkingCopy === 'function') {
      await window.__retkitRestoreWorkingCopy(it.mail, { quietIfPresent: true }).catch(() => false);
    }
    await window.loadEmailFromBase(b.brand, it.mail, null, { initialView: 'html', editHtml: true });
    try { history.replaceState(null, '', `/workbench?brand=${encodeURIComponent(b.brand)}&mail=${encodeURIComponent(it.mail)}`); } catch {}
    write({ ...b, openMail: it.mail, current: i });
    render();
    if (!quiet) say(`Пакет: открыто «${it.title}»`, 'success', 2500);
    return true;
  }

  /** Экспорт открытого письма — тот же, что у «→ UCC»: правки «Кода» и локали на месте. */
  async function waitExport(it, timeoutMs = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const api = window.RetKitStudioExport;
      const info = api?.info?.();
      if (info && (info.locales || []).length && String(info.name || '').includes(it.slug)) return api;
      await sleep(300);
    }
    return window.RetKitStudioExport || null;
  }

  async function loadJsZip() {
    if (window.JSZip) return window.JSZip;
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      s.onload = resolve; s.onerror = () => reject(new Error('JSZip не загрузился'));
      document.head.appendChild(s);
    });
    return window.JSZip;
  }

  async function exportZip(button) {
    const b = read();
    if (!b) return;
    const back = b.items.findIndex((it) => it.mail === b.openMail);
    const label = button?.textContent;
    const csv = [['mail', 'locale', 'subject']];
    const failed = [];
    try {
      const JSZip = await loadJsZip();
      const zip = new JSZip();
      for (let i = 0; i < b.items.length; i += 1) {
        const it = b.items[i];
        if (button) button.textContent = `⬇ ${i + 1}/${b.items.length}`;
        try {
          await openItem(i, { quiet: true });
          const api = await waitExport(it);
          if (!api?.allLocales) throw new Error('экспорт «Кода» не готов');
          const res = await api.allLocales();
          for (const loc of res.locales || []) {
            zip.file(`${it.slug}/${loc.code}/index.html`, loc.html);
            csv.push([it.slug, loc.code, loc.subject || it.subjects?.[loc.code] || '']);
          }
        } catch (error) {
          failed.push(`${it.title}: ${error.message}`);
        }
      }
      zip.file('subjects.csv', '\ufeff' + csv.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href: url, download: `${(b.master || 'batch').replace(/[^\w-]+/g, '-')}-pack.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      say(failed.length ? `ZIP пакета: без ${failed.length} писем — ${failed.join('; ')}` : `ZIP пакета: писем ${b.items.length}`, failed.length ? 'error' : 'success', 6000);
    } catch (error) {
      say(`ZIP пакета не собран: ${error.message}`, 'error', 6000);
    } finally {
      if (button) button.textContent = label;
      if (back >= 0) await openItem(back, { quiet: true });
    }
  }

  async function closeBatch() {
    const b = read();
    if (!b) return;
    if (!confirm(`Закрыть пакет: ${b.items.length} писем? Их рабочие копии в «Коде» и локали уйдут в корзину. Мастер и пакет в конструкторе не трогаются.`)) return;
    let ok = 0;
    for (const it of b.items) {
      try {
        const r = await fetch('/api/wb/email-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: b.brand, mail: it.mail }) });
        if (r.ok) ok += 1;
      } catch {}
      try { localStorage.removeItem(`wb-namespaces:${encodeURIComponent(b.brand)}/${encodeURIComponent(it.mail)}`); } catch {}
    }
    write(null);
    say(`Пакет закрыт: удалено писем ${ok} из ${b.items.length}`, 'success', 4000);
    setTimeout(() => { location.href = '/workbench'; }, 600);
  }

  function boot() {
    const b = read();
    if (!b) return;
    const open = openMailName();
    // Открыли «Код» не из пакета (другое письмо) — строку пакета всё равно показываем:
    // к письмам пакета можно вернуться, пока его не закрыли.
    write({ ...b, openMail: b.items.some((it) => it.mail === open) ? open : b.openMail || '' });
    render();
  }

  window.RetKitCodeBatch = { render, openItem, exportZip, closeBatch, read };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 50));
  else setTimeout(boot, 50);
})();
