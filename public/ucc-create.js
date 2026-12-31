/**
 * public/ucc-create.js — окно «＋ Создать письма в UCC» конструктора.
 * Пакет (или открытое письмо) → новые шаблоны UCC INT: бренд, компания, микросервис,
 * категория, отправитель, пресет — одни на пачку; имя — у каждого письма своё.
 *
 * Порядок: настройки → «Проверить» (план без записи) → «Создать» → окно подтверждения во
 * вкладке UCC. Уходит ровно то, что проверили. Стенд — только INT, статус — всегда Draft:
 * «Set as Ready» нажимает человек в UCC. Тот же путь у агента: ucc_options, ucc_create_emails.
 */
(function (root) {
  "use strict";
  const ID = "uccCreateDlg";
  const SAVED = "retkit-ucc-create-v1";
  const INSTALL = "https://raw.githubusercontent.com/Brokenbass90/retkit-moeng/polish/v0.7/dist/retkit-ucc-export.user.js";
  const UCC = "https://ucc.int.iqoption.com/email-templates";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const up = (list) => (list || []).map((c) => String(c).toUpperCase()).join(" ");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Имя письма в UCC: приставка + имя папки с выбранным разделителем + окончание. */
  function nameFor(slug, { prefix = "", suffix = "", sep = "-" } = {}) {
    return `${prefix}${String(slug).replace(/[-_.\s]+/g, sep)}${suffix}`.trim().replace(/\s+/g, "_").slice(0, 120);
  }

  /** Запрос студии; дольше 25 с сервер отвечает job — забираем итог сами. */
  async function call(path, body, alive = () => true) {
    const read = async (res) => { try { return await res.json(); } catch { throw new Error(`студия ответила ${res.status}`); } };
    let data = await read(await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    while (data?.ok && data.result?.pending && data.result.job) {
      const job = data.result.job;
      await wait(2000);
      if (!alive()) throw new Error("окно закрыто");
      data = await read(await fetch(`/api/agent/job?id=${encodeURIComponent(job)}`));
    }
    if (!data?.ok) throw new Error(data?.error || "нет ответа");
    return data.result;
  }

  const CSS = `
#${ID}{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font:13px/1.45 Inter,system-ui,sans-serif;color:#e6edf3}
#${ID} .uc{width:min(1040px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#161b22;border:1px solid rgba(255,255,255,.14);border-radius:12px}
#${ID} header,#${ID} footer{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.1)}
#${ID} footer{border:0;border-top:1px solid rgba(255,255,255,.1);flex-wrap:wrap}
#${ID} header b{font-size:15px}#${ID} .sp{flex:1}
#${ID} .body{overflow:auto;padding:14px 16px}
#${ID} .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px 12px}
#${ID} label{display:block;color:#9aa5b1;font-size:12px}
#${ID} select,#${ID} input[type=text]{width:100%;margin-top:4px;height:34px;padding:0 8px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:#0d1117;color:#e6edf3;font:13px Inter,system-ui,sans-serif}
#${ID} select:focus-visible,#${ID} input:focus-visible,#${ID} button:focus-visible{outline:2px solid #58a6ff;outline-offset:1px}
#${ID} .need{border-color:#d29922!important}
#${ID} .wide{grid-column:1/-1}
#${ID} .names{display:grid;grid-template-columns:1fr 1fr 150px;gap:10px 12px;margin:14px 0 8px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)}
#${ID} table{width:100%;border-collapse:collapse}#${ID} td,#${ID} th{padding:6px 8px;text-align:left;vertical-align:top;border-bottom:1px solid rgba(255,255,255,.08)}
#${ID} th{color:#9aa5b1;font-weight:500;font-size:12px}#${ID} td input[type=text]{margin:0}
#${ID} .muted{color:#9aa5b1}#${ID} .ok{color:#56d364}#${ID} .warn{color:#e3b341}#${ID} .bad{color:#ff7b72}
#${ID} .note{padding:9px 12px;border-radius:8px;background:rgba(255,255,255,.05);margin-bottom:12px}
#${ID} .note.bad{background:rgba(248,81,73,.12)}#${ID} .note.warn{background:rgba(210,153,34,.14)}
#${ID} button{height:34px;padding:0 14px;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:transparent;color:#e6edf3;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}
#${ID} button.main{background:#2563eb;border-color:#2563eb}#${ID} button:disabled{opacity:.45;cursor:default}
#${ID} a{color:#79b8ff}#${ID} .badge{padding:2px 8px;border-radius:6px;background:#1f3a5f;color:#a5d0ff;font-size:12px;font-weight:600}
@media (max-width:760px){#${ID} .grid,#${ID} .names{grid-template-columns:1fr}}`;

  function open({ letters, build, toast = () => {} }) {
    const doc = root.document;
    doc.getElementById(ID)?.remove();
    let saved = {};
    try { saved = JSON.parse(root.localStorage.getItem(SAVED) || "{}") || {}; } catch { /* чистый профиль */ }
    const st = {
      options: null, error: "", busy: "Читаю списки из UCC INT…", like: "", senders: [],
      params: { brand_id: "", company_id: "", microservice_name: "", email_category_id: "", email_sender_id: "", preset_id: "", ...(saved.params || {}) },
      naming: { prefix: "", suffix: "", sep: "-", ...(saved.naming || {}) },
      letters: letters.map((l) => ({ ...l, on: true, name: "", manual: false })),
      plan: null, planKey: "", built: null, results: null, cancelled: false, allowReady: false,
    };
    const rename = () => st.letters.forEach((l) => { if (!l.manual) l.name = nameFor(l.slug, st.naming); });
    rename();
    const box = doc.createElement("div");
    box.id = ID;
    box.innerHTML = `<style>${CSS}</style><div class="uc" role="dialog" aria-modal="true" aria-label="Создать письма в UCC"><header><b>Создать письма в UCC</b><span class="badge">INT</span><span class="sp"></span><button type="button" data-a="close" aria-label="Закрыть">✕</button></header><div class="body"></div><footer></footer></div>`;
    doc.body.appendChild(box);
    const body = box.querySelector(".body");
    const foot = box.querySelector("footer");
    const alive = () => box.isConnected;
    const chosen = () => st.letters.filter((l) => l.on);
    const key = () => JSON.stringify([st.params, st.like, chosen().map((l) => [l.slug, l.name])]);
    const planned = () => Boolean(st.plan) && st.planKey === key();
    const keep = () => { try { root.localStorage.setItem(SAVED, JSON.stringify({ params: st.params, naming: st.naming })); } catch { /* не запомнится */ } };

    /** Чего не хватает для отправки — словами. */
    function missing() {
      const out = [];
      if (!st.params.brand_id) out.push("Brand");
      if (!st.params.microservice_name) out.push("Microservice");
      if (!st.params.email_sender_id) out.push("Отправитель");
      if (!chosen().length) out.push("хотя бы одно письмо");
      if (chosen().some((l) => !l.name.trim())) out.push("имя каждого письма");
      const names = chosen().map((l) => l.name.trim().replace(/\s+/g, "_"));
      if (new Set(names).size !== names.length) out.push("разные имена писем");
      return out;
    }

    const select = (field, label, list, empty, need) => `<label>${label}<select data-p="${field}"${need && !st.params[field] ? ' class="need"' : ""}><option value="">${empty}</option>${list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(st.params[field]) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;

    function render() {
      if (!alive()) return;
      const o = st.options;
      const focus = doc.activeElement?.closest?.(`#${ID}`) ? doc.activeElement.dataset : null;
      const at = doc.activeElement?.selectionStart;
      const top = body.scrollTop;
      if (!o) {
        body.innerHTML = st.error ? `<div class="note bad">${st.error}</div>` : `<div class="note">${esc(st.busy)}</div>`;
        foot.innerHTML = `<span class="sp"></span><button type="button" data-a="reload"${st.error ? "" : " disabled"}>Повторить</button>`;
        return;
      }
      const p = st.params;
      const ofBrand = (list) => list.filter((x) => x.brand_id == null || !p.brand_id || String(x.brand_id) === String(p.brand_id));
      const brandName = (id) => o.brands.find((b) => String(b.id) === String(id))?.name || `#${id}`;
      const service = (n) => o.microserviceTitles?.[n] || n;
      const rows = st.letters.map((l, i) => {
        const plan = planned() && l.on ? st.plan.items.find((x) => x.name === l.name.trim().replace(/\s+/g, "_")) : null;
        const result = l.on && st.results?.find((x) => x.name === l.name.trim().replace(/\s+/g, "_"));
        const blockers = (planned() && st.plan.blockers || []).filter((b) => b.startsWith(`${l.slug}/`) || b.startsWith(`${l.slug}:`));
        const lines = [];
        if (result) {
          if (result.error) lines.push(`<div class="bad">✕ ${esc(result.error)}</div>`);
          else lines.push(`<div class="${result.failed?.length ? "warn" : "ok"}">${result.created ? "✓ Создано" : "✓ Обновлено"} <a href="${esc(result.url)}" target="_blank" rel="noopener">#${esc(result.id)}</a>${result.status ? ` · ${esc(result.status)}` : ""} · ${up(result.ok)}</div>`);
          if (result.failed?.length) lines.push(`<div class="bad">Не залились: ${esc(result.failed.join("; "))}</div>`);
          if (result.skipped?.length) lines.push(`<div class="warn">Нет в UCC: ${up(result.skipped)}</div>`);
          if (result.warn?.length) lines.push(`<div class="warn">Код в UCC отличается: ${esc(result.warn.join(", "))}</div>`);
          if (result.extraLocales?.length) lines.push(`<div class="bad">Лишние локали от образца: ${up(result.extraLocales)} — удалите их в UCC</div>`);
          if (result.paramsDiffer?.length) lines.push(`<div class="bad">${esc(result.paramsDiffer.join("; "))}</div>`);
        } else if (plan) {
          lines.push(plan.id ? `<div class="${plan.status === "Ready" ? "bad" : "warn"}">Уже есть: <a href="${esc(plan.url)}" target="_blank" rel="noopener">#${esc(plan.id)}</a> ${esc(plan.status)} — его код и темы будут перезаписаны</div>` : `<div class="ok">Новое письмо · Draft</div>`);
          if (plan.unknown?.length) lines.push(`<div class="warn">Нет в UCC, пропустим: ${up(plan.unknown)}</div>`);
          blockers.forEach((b) => lines.push(`<div class="bad">${esc(b)}</div>`));
        } else if (l.problems?.length) lines.push(`<div class="warn">${esc(l.problems.join("; "))}</div>`);
        return `<tr><td><input type="checkbox" data-on="${i}" aria-label="Взять ${esc(l.title)}"${l.on ? " checked" : ""}${st.busy ? " disabled" : ""}></td><td>${esc(l.title)}</td><td><input type="text" data-name="${i}" aria-label="Имя в UCC для ${esc(l.title)}" value="${esc(l.name)}"${st.busy || !l.on ? " disabled" : ""} spellcheck="false"></td><td class="muted">${up(l.locales)}</td><td>${lines.join("") || '<span class="muted">—</span>'}</td></tr>`;
      }).join("");
      const ready = planned() ? st.plan.items.filter((x) => x.status === "Ready").length : 0;
      const other = planned() ? (st.plan.blockers || []).filter((b) => !st.letters.some((l) => b.startsWith(`${l.slug}/`) || b.startsWith(`${l.slug}:`))) : [];
      const done = st.results ? st.results.filter((r) => !r.error).length : 0;
      const top0 = st.error ? `<div class="note bad">${st.error}</div>`
        : st.cancelled ? '<div class="note warn">В окне UCC нажали «Отмена» или не ответили за 8 минут. В UCC ничего не изменилось.</div>'
          : st.results ? `<div class="note${done === st.results.length ? "" : " warn"}">Готово: ${done} из ${st.results.length}. Статус Ready ставите вы в UCC.</div>` : "";
      body.innerHTML = `${top0}<div class="grid">
        <label class="wide">Взять настройки как у письма<select data-like><option value="">— выбрать самому —</option>${o.sets.map((s) => `<option value="${esc(s.like)}"${String(s.like) === String(st.like) ? " selected" : ""}>${esc(`${s.example} · ${brandName(s.brand_id)} · ${o.companies.find((c) => String(c.id) === String(s.company_id))?.name || "без компании"} · ${service(s.microservice_name)}`)}</option>`).join("")}</select></label>
        ${select("brand_id", "Brand", o.brands.map((b) => [b.id, b.name || `#${b.id}`]), "— выберите —", true)}
        ${select("company_id", "Company", ofBrand(o.companies).map((c) => [c.id, c.name || `#${c.id}`]), "без компании")}
        ${select("microservice_name", "Microservice", o.microservices.map((n) => [n, service(n)]), "— выберите —", true)}
        ${select("email_category_id", "Category", o.categories.map((c) => [c.id, c.name]), "без категории")}
        ${select("email_sender_id", "Отправитель", st.senders.map((s) => [s.id, s.name || `#${s.id}`]), p.brand_id ? (st.senders.length ? "— выберите —" : "загружаю…") : "сначала Brand", true)}
        ${select("preset_id", "Preset", ofBrand(o.presets).map((x) => [x.id, x.name]), "без пресета")}
        <label>Status<select disabled title="Письма создаются черновиками. Ready — вы сами в UCC."><option>Draft</option></select></label>
      </div>
      <div class="names">
        <label>Начало имени<input type="text" data-n="prefix" value="${esc(st.naming.prefix)}" placeholder="например retention." spellcheck="false"></label>
        <label>Конец имени<input type="text" data-n="suffix" value="${esc(st.naming.suffix)}" placeholder="например .email" spellcheck="false"></label>
        <label>Между словами<select data-n="sep">${[["-", "дефис"], ["_", "подчёркивание"], [".", "точка"]].map(([v, t]) => `<option value="${v}"${v === st.naming.sep ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      </div>
      ${other.length ? `<div class="note bad">${esc(other.join("; "))}</div>` : ""}
      <table><thead><tr><th></th><th>Письмо</th><th style="width:32%">Имя в UCC</th><th>Локали</th><th style="width:34%">Что будет</th></tr></thead><tbody>${rows}</tbody></table>`;
      const lack = missing();
      const blocked = planned() && (st.plan.blockers || []).length;
      const canCreate = !st.busy && planned() && !blocked && !st.results && (!ready || st.allowReady);
      foot.innerHTML = `<span class="${st.busy ? "" : lack.length || blocked ? "warn" : "muted"}" data-status>${esc(st.busy || (lack.length ? `Выберите: ${lack.join(", ")}` : blocked ? "Исправьте красное или снимите галочку с письма" : planned() ? "Проверено, можно создавать" : "Сначала проверка: в UCC ничего не пишется"))}</span>
        ${ready && !st.results ? `<label class="bad"><input type="checkbox" data-ready${st.allowReady ? " checked" : ""}> перезаписать Ready-письма: ${ready}</label>` : ""}<span class="sp"></span>
        <button type="button" data-a="check"${st.busy || lack.length ? " disabled" : ""}>Проверить</button>
        <button type="button" class="main" data-a="create"${canCreate ? "" : " disabled"}>Создать в INT: ${chosen().length}</button>`;
      body.scrollTop = top;
      if (focus) {
        const attr = ["name", "n", "p", "on"].find((k) => focus[k] !== undefined);
        const el = attr && box.querySelector(`[data-${attr}="${focus[attr]}"]`);
        if (el && !el.disabled) { el.focus({ preventScroll: true }); try { if (at != null) el.setSelectionRange(at, at); } catch { /* select */ } }
      }
    }
    const explain = (message) => {
      if (/неизвестная команда|старая версия/.test(message)) return `В этом браузере старый RetKit UCC Export — нужна версия 0.30.0. <a href="${INSTALL}" target="_blank" rel="noopener">Переустановите в Tampermonkey</a>, затем обновите вкладку UCC и нажмите «Повторить».`;
      if (/не на связи/.test(message)) return `UCC не на связи. Откройте <a href="${UCC}" target="_blank" rel="noopener">UCC INT</a> в этом же браузере, подождите 10 секунд и нажмите «Повторить».`;
      return esc(message);
    };

    let sendersFor = "";
    async function loadSenders() {
      const brand = String(st.params.brand_id || "");
      if (sendersFor === brand) return;
      sendersFor = brand; st.senders = [];
      if (!brand) return;
      try {
        const r = await call("/api/agent/ucc-options", { env: "int", brand_id: brand, only: "senders" }, alive);
        if (sendersFor !== brand) return;
        st.senders = r.senders || [];
        if (!st.senders.some((s) => String(s.id) === String(st.params.email_sender_id))) st.params.email_sender_id = st.senders.length === 1 ? st.senders[0].id : "";
        if (!st.senders.length) st.error = "У этого бренда в UCC нет отправителей.";
      } catch (error) { sendersFor = ""; st.error = explain(error.message); }
      render();
    }
    async function load() {
      st.error = ""; st.busy = "Читаю списки из UCC INT…"; render();
      try {
        const o = await call("/api/agent/ucc-options", { env: "int" }, alive);
        if (!o.microserviceTitles) throw new Error("старая версия");
        st.options = o;
        // Запомненного в прошлый раз на стенде уже может не быть.
        const drop = (field, ok) => { if (st.params[field] && !ok) st.params[field] = ""; };
        const has = (list, id) => list.some((x) => String(x.id) === String(id));
        drop("brand_id", has(o.brands, st.params.brand_id)); drop("company_id", has(o.companies, st.params.company_id));
        drop("microservice_name", o.microservices.includes(st.params.microservice_name));
        drop("email_category_id", has(o.categories, st.params.email_category_id)); drop("preset_id", has(o.presets, st.params.preset_id));
      } catch (error) { st.error = explain(error.message); }
      st.busy = ""; render();
      await loadSenders();
    }
    const payload = (extra) => ({
      env: "int", like: st.like || undefined, items: st.built,
      names: Object.fromEntries(chosen().map((l) => [l.slug, l.name.trim()])),
      // Пустое — «без значения» (null), а не «как у образца».
      params: Object.fromEntries(Object.entries(st.params).map(([k, v]) => [k, v === "" ? null : v])), ...extra,
    });
    async function check() {
      const want = key();
      st.error = ""; st.results = null; st.cancelled = false; st.plan = null; st.allowReady = false; st.busy = "Собираю письма…"; render();
      try {
        st.built = await build(chosen().map((l) => l.slug), (done, total) => { st.busy = `Собираю письма… ${done} из ${total}`; const el = foot.querySelector("[data-status]"); if (el) el.textContent = st.busy; });
        st.busy = "Сверяю с UCC…"; render();
        st.plan = await call("/api/agent/ucc-create", payload({ dryRun: true }), alive);
        st.planKey = want; keep();
      } catch (error) { st.error = explain(error.message); }
      st.busy = ""; render();
    }
    async function create() {
      if (!planned()) return;
      st.error = ""; st.busy = "Перейдите во вкладку UCC INT и нажмите там «Создать в INT»"; render();
      try {
        const r = await call("/api/agent/ucc-create", payload({ dryRun: false }), alive);
        if (r.cancelled) st.cancelled = true; else { st.results = r.results || []; toast(`UCC INT: готово писем ${st.results.filter((x) => !x.error).length} из ${st.results.length}`); }
      } catch (error) { st.error = explain(error.message); }
      st.busy = ""; render();
    }

    box.addEventListener("click", (e) => {
      const a = e.target.closest?.("[data-a]")?.dataset.a;
      if (a === "close") close();
      else if (a === "reload") load();
      else if (a === "check") check();
      else if (a === "create") create();
    });
    function close() {
      if (st.busy && st.plan && !root.confirm("Письма ещё создаются. Если закрыть окно, итог будет виден только в UCC. Закрыть?")) return;
      doc.removeEventListener("keydown", onKey); box.remove();
    }
    const onKey = (e) => { if (!alive()) { doc.removeEventListener("keydown", onKey); return; } if (e.key === "Escape") { e.stopPropagation(); close(); } };
    doc.addEventListener("keydown", onKey);
    box.addEventListener("input", (e) => {
      const d = e.target.dataset;
      if (d.name !== undefined) { const l = st.letters[Number(d.name)]; l.name = e.target.value; l.manual = true; st.results = null; render(); }
      else if (d.n && e.target.tagName === "INPUT") { st.naming[d.n] = e.target.value; rename(); st.results = null; render(); }
    });
    box.addEventListener("change", (e) => {
      const d = e.target.dataset;
      if (d.n === "sep") { st.naming.sep = e.target.value; rename(); st.results = null; render(); }
      else if (d.on !== undefined) { st.letters[Number(d.on)].on = e.target.checked; st.results = null; render(); }
      else if (d.ready !== undefined) { st.allowReady = e.target.checked; render(); }
      else if (d.like !== undefined) {
        st.like = e.target.value; st.error = ""; st.results = null;
        const s = st.options.sets.find((x) => String(x.like) === st.like);
        if (s) for (const k of ["brand_id", "company_id", "microservice_name", "email_category_id", "email_sender_id"]) st.params[k] = s[k] ?? "";
        render(); loadSenders();
      } else if (d.p) {
        st.params[d.p] = e.target.value; st.error = ""; st.results = null;
        if (d.p === "brand_id") {
          const fits = (list, id) => list.some((x) => String(x.id) === String(id) && (x.brand_id == null || String(x.brand_id) === String(st.params.brand_id)));
          if (!fits(st.options.companies, st.params.company_id)) st.params.company_id = "";
          if (!fits(st.options.presets, st.params.preset_id)) st.params.preset_id = "";
          st.like = "";
        }
        render(); loadSenders();
      }
    });
    render();
    load();
  }

  root.RetKitUccCreateWindow = { open, nameFor };
})(typeof window !== "undefined" ? window : globalThis);
