/**
 * public/ucc-create.js — окно «＋ Создать письма в UCC» конструктора.
 * Пакет (или открытое письмо) → новые шаблоны UCC INT: бренд, компания, категория и
 * отправитель — одни на пачку; имя и микросервис — у каждого письма свои.
 *
 * Порядок: настройки → «Проверить» (план без записи) → «Создать» → окно подтверждения во
 * вкладке UCC. Уходит ровно то, что проверили. Стенд — только INT, письма — всегда Draft
 * («Set as Ready» нажимает человек в UCC) и без пресета. Тот же путь у агента: ucc_options, ucc_create_emails.
 */
(function (root) {
  "use strict";
  const ID = "uccCreateDlg";
  const DEFAULT_BRAND = "IQ Option";
  const DEFAULT_SENDER = "noreply@iqoption.com";
  const INSTALL = "https://raw.githubusercontent.com/Brokenbass90/retkit-moeng/polish/v0.7/dist/retkit-ucc-export.user.js";
  const UCC = "https://ucc.int.iqoption.com/email-templates";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const up = (list) => (list || []).map((c) => String(c).toUpperCase()).join(" ");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const nameOf = (l) => l.name.trim().replace(/\s+/g, "_");
  /** Поиск по списку: все слова запроса, в любом порядке. */
  function filterOptions(list, query) {
    const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((o) => words.every((w) => String(o.label).toLowerCase().includes(w)));
  }
  /** Отправитель бренда по умолчанию: основной адрес IQ Option, иначе — каким бренд уже шлёт, иначе единственный noreply. */
  function defaultSender(senders, sets, brandId) {
    const main = senders.find((x) => String(x.name).toLowerCase().startsWith(DEFAULT_SENDER));
    const used = sets.filter((x) => String(x.brand_id) === String(brandId)).map((x) => senders.find((y) => String(y.id) === String(x.email_sender_id))).find(Boolean);
    const noreply = senders.filter((x) => /^no-?reply@/i.test(x.name));
    return (main || used || (noreply.length === 1 ? noreply[0] : senders.length === 1 ? senders[0] : null))?.id ?? "";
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
#${ID} .combo,#${ID} input[type=text]{width:100%;margin-top:4px;height:34px;padding:0 8px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:#0d1117;color:#e6edf3;font:13px Inter,system-ui,sans-serif}
#${ID} input:focus-visible,#${ID} button:focus-visible{outline:2px solid #58a6ff;outline-offset:1px}
#${ID} .need{border-color:#d29922!important}
#${ID} .wide{grid-column:1/-1}
#${ID} button.combo{display:flex;align-items:center;gap:6px;text-align:left;font-weight:400;cursor:pointer}
#${ID} button.combo span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#${ID} button.combo::after{content:"▾";color:#9aa5b1}
#${ID} button.combo.empty span{color:#9aa5b1}
#${ID} .pop{position:fixed;z-index:2;display:flex;flex-direction:column;max-height:320px;background:#1c2330;border:1px solid rgba(255,255,255,.22);border-radius:9px;box-shadow:0 16px 40px rgba(0,0,0,.5);padding:6px}
#${ID} .pop input{margin:0 0 6px}#${ID} .pop [role=listbox]{overflow:auto}
#${ID} .pop [role=option]{padding:7px 9px;border-radius:6px;cursor:pointer}#${ID} .pop [role=option].at{background:#2563eb}#${ID} .pop [aria-selected=true]{font-weight:600}
#${ID} .bulk{display:flex;align-items:center;gap:10px;min-height:38px;margin:14px 0 4px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)}#${ID} .bulk .combo{width:240px;margin:0}
#${ID} tr.off td{opacity:.45}#${ID} tr.picked td{background:rgba(37,99,235,.12)}#${ID} td .combo{margin:0}#${ID} td button.x{height:28px;padding:0 8px;font-weight:400;opacity:1}
#${ID} td small{display:block;color:#9aa5b1;margin-top:3px}
#${ID} table{width:100%;border-collapse:collapse}#${ID} td,#${ID} th{padding:6px 8px;text-align:left;vertical-align:top;border-bottom:1px solid rgba(255,255,255,.08)}
#${ID} th{color:#9aa5b1;font-weight:500;font-size:12px}#${ID} td input[type=text]{margin:0}
#${ID} .muted{color:#9aa5b1}#${ID} .ok{color:#56d364}#${ID} .warn{color:#e3b341}#${ID} .bad{color:#ff7b72}
#${ID} .note{padding:9px 12px;border-radius:8px;background:rgba(255,255,255,.05);margin-bottom:12px}
#${ID} .note.bad{background:rgba(248,81,73,.12)}#${ID} .note.warn{background:rgba(210,153,34,.14)}
#${ID} button{height:34px;padding:0 14px;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:transparent;color:#e6edf3;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}
#${ID} button.main{background:#2563eb;border-color:#2563eb}#${ID} button:disabled{opacity:.45;cursor:default}
#${ID} a{color:#79b8ff}#${ID} .badge{padding:2px 8px;border-radius:6px;background:#1f3a5f;color:#a5d0ff;font-size:12px;font-weight:600}
@media (max-width:760px){#${ID} .grid{grid-template-columns:1fr}}`;

  function open({ letters, build, toast = () => {} }) {
    const doc = root.document;
    doc.getElementById(ID)?.remove();
    const st = {
      options: null, error: "", busy: "Читаю списки из UCC INT…", like: "", senders: [],
      params: { brand_id: "", company_id: "", microservice_name: "", email_category_id: "", email_sender_id: "" },
      // service: "" — общий микросервис пачки; pick — выделено галочкой; on — создаём.
      letters: letters.map((l) => ({ ...l, on: true, pick: false, name: l.slug, service: "" })),
      plan: null, planKey: "", built: null, results: null, cancelled: false, allowReady: false,
    };
    const box = doc.createElement("div");
    box.id = ID;
    box.innerHTML = `<style>${CSS}</style><div class="uc" role="dialog" aria-modal="true" aria-label="Создать письма в UCC"><header><b>Создать письма в UCC</b><span class="badge">INT</span><span class="sp"></span><button type="button" data-a="close" aria-label="Закрыть">✕</button></header><div class="body"></div><footer></footer></div>`;
    doc.body.appendChild(box);
    const body = box.querySelector(".body");
    const foot = box.querySelector("footer");
    const alive = () => box.isConnected;
    const chosen = () => st.letters.filter((l) => l.on);
    const picked = () => st.letters.filter((l) => l.pick);
    const serviceOf = (l) => l.service || st.params.microservice_name;
    const key = () => JSON.stringify([st.params, st.like, chosen().map((l) => [l.slug, l.name, serviceOf(l)])]);
    const planned = () => Boolean(st.plan) && st.planKey === key();

    /** Чего не хватает для отправки — словами. */
    function missing() {
      const out = [];
      if (!st.params.brand_id) out.push("Brand");
      if (chosen().some((l) => !serviceOf(l))) out.push(st.letters.some((l) => l.service) ? "Microservice остальным письмам" : "Microservice");
      if (!st.params.email_category_id) out.push("Category");
      if (!st.params.email_sender_id) out.push("Отправитель");
      if (!chosen().length) out.push("хотя бы одно письмо");
      if (chosen().some((l) => !l.name.trim())) out.push("имя каждого письма");
      const names = chosen().map(nameOf);
      if (new Set(names).size !== names.length) out.push("разные имена писем");
      return out;
    }

    /** Списки окна: ключ → варианты. Ищутся все одинаково (openCombo). */
    function optionsOf(id) {
      const o = st.options, p = st.params;
      const twice = (list) => { const n = {}; list.forEach((x) => { n[x.label] = (n[x.label] || 0) + 1; }); return list.map((x) => (n[x.label] > 1 ? { ...x, label: `${x.label} · #${x.value}` } : x)); };
      const items = (list) => twice(list.map((x) => ({ value: x.id, label: x.name || `#${x.id}` })));
      if (id === "like") return [{ value: "", label: "— не брать —" }, ...o.sets.map((x) => ({ value: x.like, label: [x.example, brandName(x.brand_id), o.companies.find((c) => String(c.id) === String(x.company_id))?.name || "без компании", title(x.microservice_name)].join(" · ") }))];
      if (id === "brand_id") return items([...o.brands].sort((a, b) => (b.name === DEFAULT_BRAND) - (a.name === DEFAULT_BRAND)));
      if (id === "company_id") return [{ value: "", label: "без компании" }, ...items(o.companies.filter((c) => c.brand_id == null || String(c.brand_id) === String(p.brand_id)))];
      if (id === "email_category_id") return items(o.categories);
      if (id === "email_sender_id") return items([...st.senders].sort((a, b) => rank(a) - rank(b)));
      const services = o.microservices.map((n) => ({ value: n, label: title(n) })).sort((a, b) => a.label.localeCompare(b.label));
      return id.startsWith("service:") && p.microservice_name ? [{ value: "", label: `как у всех — ${title(p.microservice_name)}` }, ...services] : services;
    }
    const rank = (x) => (String(x.name).toLowerCase().startsWith(DEFAULT_SENDER) ? 0 : /^no-?reply@/i.test(x.name) ? 1 : 2);
    const brandName = (id) => st.options.brands.find((b) => String(b.id) === String(id))?.name || `#${id}`;
    const title = (n) => st.options.microserviceTitles?.[n] || n;
    function combo(id, value, empty, { need = false, label = "", disabled = false } = {}) {
      const shown = value === "" || value == null ? null : optionsOf(id).find((x) => String(x.value) === String(value));
      return `<button type="button" class="combo${shown ? "" : " empty"}${need && !shown ? " need" : ""}" data-combo="${esc(id)}" aria-haspopup="listbox"${label ? ` aria-label="${esc(label)}"` : ""}${disabled || st.busy ? " disabled" : ""}><span>${esc(shown?.label || empty)}</span></button>`;
    }
    const field = (id, label, empty, need) => `<label>${label}${combo(id, st.params[id], empty, { need, label })}</label>`;

    let pop = null;
    function closePop(back) { if (!pop) return; const id = pop.dataset.for; pop.remove(); pop = null; if (back) box.querySelector(`[data-combo="${id}"]`)?.focus(); }
    /** Список с поиском: печатаешь — фильтрует, стрелки и Enter — выбрать, Esc — закрыть. */
    function openCombo(button) {
      const id = button.dataset.combo;
      const same = pop?.dataset.for === id;
      closePop();
      if (same) return;
      const all = optionsOf(id);
      const value = id === "like" ? st.like : id === "service:bulk" ? null : id.startsWith("service:") ? st.letters[Number(id.slice(8))].service : st.params[id];
      let shown = all;
      let at = Math.max(0, all.findIndex((x) => String(x.value) === String(value)));
      pop = doc.createElement("div");
      pop.className = "pop"; pop.dataset.for = id;
      pop.innerHTML = '<input type="text" placeholder="Поиск" aria-label="Поиск по списку" autocomplete="off" data-bwignore data-1p-ignore data-lpignore="true" spellcheck="false"><div role="listbox"></div>';
      const r = button.getBoundingClientRect();
      const width = Math.min(Math.max(r.width, 280), root.innerWidth - 16);
      const below = root.innerHeight - r.bottom - 12;
      const upward = below < 220 && r.top > below;
      Object.assign(pop.style, { width: `${width}px`, left: `${Math.max(8, Math.min(r.left, root.innerWidth - width - 8))}px`, maxHeight: `${Math.min(320, upward ? r.top - 12 : below)}px`, ...(upward ? { bottom: `${root.innerHeight - r.top + 4}px` } : { top: `${r.bottom + 4}px` }) });
      box.appendChild(pop);
      const input = pop.querySelector("input");
      const listbox = pop.querySelector("[role=listbox]");
      const draw = () => {
        listbox.innerHTML = shown.map((x, i) => `<div role="option" data-i="${i}" class="${i === at ? "at" : ""}" aria-selected="${String(x.value) === String(value)}">${esc(x.label)}</div>`).join("") || '<div class="muted" style="padding:7px 9px">Ничего не нашлось</div>';
        listbox.querySelector(".at")?.scrollIntoView({ block: "nearest" });
      };
      const take = (i) => { const x = shown[i]; if (!x) return; closePop(true); choose(id, x.value); };
      input.addEventListener("input", (e) => { e.stopPropagation(); shown = filterOptions(all, input.value); at = 0; draw(); });
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = Math.max(0, Math.min(shown.length - 1, at + (e.key === "ArrowDown" ? 1 : -1))); draw(); }
        else if (e.key === "Enter") { e.preventDefault(); take(at); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(true); }
        else if (e.key === "Tab") closePop();
      });
      listbox.addEventListener("click", (e) => { const el = e.target.closest("[data-i]"); if (el) { e.stopPropagation(); take(Number(el.dataset.i)); } });
      draw(); input.focus();
    }
    /** Выбор в любом списке окна. */
    function choose(id, value) {
      st.error = ""; st.results = null;
      if (id === "service:bulk") { picked().forEach((l) => { l.service = String(value) === String(st.params.microservice_name) ? "" : value; l.pick = false; }); }
      else if (id.startsWith("service:")) st.letters[Number(id.slice(8))].service = value;
      else if (id === "like") {
        st.like = String(value);
        const x = st.options.sets.find((y) => String(y.like) === st.like);
        if (x) for (const k of Object.keys(st.params)) st.params[k] = x[k] ?? "";
      } else {
        const changed = String(st.params[id]) !== String(value);
        st.params[id] = value;
        if (id === "brand_id" && changed) { st.like = ""; st.params.email_sender_id = ""; if (!optionsOf("company_id").some((c) => String(c.value) === String(st.params.company_id))) st.params.company_id = ""; }
      }
      render(); loadSenders();
    }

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
      const rows = st.letters.map((l, i) => {
        const plan = planned() && l.on ? st.plan.items.find((x) => x.name === nameOf(l)) : null;
        const result = l.on && st.results?.find((x) => x.name === nameOf(l));
        const blockers = planned() ? blockersOf(l) : [];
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
          if (!plan.id && plan.namesakes) lines.push(`<div class="muted">С таким именем в UCC ещё ${esc(plan.namesakes)} — у других брендов, компаний или микросервисов. Их не трогаем.</div>`);
          if (plan.unknown?.length) lines.push(`<div class="warn">Нет в UCC, пропустим: ${up(plan.unknown)}</div>`);
          blockers.forEach((b) => lines.push(`<div class="bad">${esc(b)}</div>`));
        } else if (l.problems?.length) lines.push(`<div class="warn">${esc(l.problems.join("; "))}</div>`);
        return `<tr class="${l.on ? "" : "off"}${l.pick ? " picked" : ""}"><td><input type="checkbox" data-pick="${i}" aria-label="Выделить ${esc(l.title)}"${l.pick ? " checked" : ""}${st.busy || !l.on ? " disabled" : ""}></td><td><input type="text" data-name="${i}" aria-label="Имя в UCC для ${esc(l.title)}" value="${esc(l.name)}"${st.busy || !l.on ? " disabled" : ""} autocomplete="off" data-bwignore data-1p-ignore data-lpignore="true" spellcheck="false">${l.name !== l.title ? `<small>письмо ${esc(l.title)}</small>` : ""}</td><td>${combo(`service:${i}`, serviceOf(l), "— выберите —", { need: l.on, label: `Микросервис для ${l.title}`, disabled: !l.on })}</td><td class="muted">${up(l.locales)}</td><td>${l.on ? lines.join("") || '<span class="muted">—</span>' : '<span class="muted">Не создаём</span>'}</td><td><button type="button" class="x" data-toggle="${i}"${st.busy ? " disabled" : ""} title="${l.on ? "Не создавать это письмо" : "Вернуть письмо"}" aria-label="${l.on ? "Не создавать" : "Вернуть"} ${esc(l.title)}">${l.on ? "✕" : "вернуть"}</button></td></tr>`;
      }).join("");
      const ready = planned() ? st.plan.items.filter((x) => x.status === "Ready").length : 0;
      const other = planned() ? (st.plan.blockers || []).filter((b) => !st.letters.some((l) => b.startsWith(`${l.slug}/`) || b.startsWith(`${l.slug}:`))) : [];
      const done = st.results ? st.results.filter((r) => !r.error).length : 0;
      const top0 = st.error ? `<div class="note bad">${st.error}</div>`
        : st.cancelled ? '<div class="note warn">В окне UCC нажали «Отмена» или не ответили за 8 минут. В UCC ничего не изменилось.</div>'
          : st.results ? `<div class="note${done === st.results.length ? "" : " warn"}">Готово: ${done} из ${st.results.length}. Статус Ready ставите вы в UCC.</div>` : "";
      const many = picked().length;
      const usable = st.letters.filter((l) => l.on).length;
      body.innerHTML = `${top0}<div class="grid">
        <label class="wide">Взять настройки как у письма (необязательно)${combo("like", st.like, "— не брать —", { label: "Взять настройки как у письма" })}</label>
        ${field("brand_id", "Brand", "— выберите —", true)}
        ${field("company_id", "Company", "без компании")}
        ${field("microservice_name", "Microservice для всех", "— выберите —", chosen().some((l) => !l.service))}
        ${field("email_category_id", "Category", "— выберите —", true)}
        ${field("email_sender_id", "Отправитель", st.senders.length || !st.params.brand_id ? "— выберите —" : "загружаю…", true)}
      </div>
      ${st.letters.length > 1 ? `<div class="bulk">${many ? `<b>Выделено: ${many}</b><span>Microservice:</span>${combo("service:bulk", "", "— выберите —", { label: "Микросервис выделенным" })}<button type="button" data-a="unpick">Снять выделение</button>` : '<span class="muted">Части писем нужен другой микросервис? Отметьте их галочками и выберите его здесь.</span>'}</div>` : ""}
      ${other.length ? `<div class="note bad">${esc(other.join("; "))}</div>` : ""}
      <table><thead><tr><th style="width:28px">${st.letters.length > 1 ? `<input type="checkbox" data-all aria-label="Выделить все"${many && many === usable ? " checked" : ""}${st.busy ? " disabled" : ""}>` : ""}</th><th style="width:28%">Имя в UCC</th><th style="width:20%">Microservice</th><th>Локали</th><th style="width:28%">Что будет</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
      const lack = missing();
      const blocked = planned() && (st.plan.blockers || []).length;
      // Одна кнопка — всегда следующий шаг: проверить → (убрать сломанные) → создать → готово.
      const broken = planned() ? brokenLetters() : [];
      const step = st.results ? (done === st.results.length ? "close" : "check") : !planned() ? "check" : blocked && broken.length && broken.length < chosen().length ? "drop" : blocked ? "check" : "create";
      const canCreate = !st.busy && planned() && !blocked && !st.results && (!ready || st.allowReady);
      foot.innerHTML = `<span class="${st.busy ? "" : lack.length || blocked ? "warn" : "muted"}" data-status>${esc(st.busy || (lack.length ? `Выберите: ${lack.join(", ")}` : blocked ? "Письма с красным не уйдут: уберите их или исправьте тексты" : planned() ? "Шаг 2 из 2: проверено, можно создавать" : "Шаг 1 из 2: проверка, в UCC ничего не пишется"))}</span>
        ${ready && !st.results ? `<label class="bad"><input type="checkbox" data-ready${st.allowReady ? " checked" : ""}> перезаписать Ready-письма: ${ready}</label>` : ""}<span class="sp"></span>
        <button type="button" class="main" data-a="${step}"${st.busy || (step === "check" && lack.length) || (step === "create" && !canCreate) ? " disabled" : ""}>${{
          check: `${st.results ? "Проверить ещё раз" : "Проверить"}: ${chosen().length}`,
          drop: `Убрать письма с ошибками: ${broken.length}`,
          create: `Создать в INT: ${chosen().length}`,
          close: "Готово",
        }[step]}</button>`;
      body.scrollTop = top;
      if (focus) {
        const attr = ["name", "pick", "combo"].find((k) => focus[k] !== undefined);
        const el = attr && box.querySelector(`[data-${attr}="${focus[attr]}"]`);
        if (el && !el.disabled) { el.focus({ preventScroll: true }); try { if (at != null) el.setSelectionRange(at, at); } catch { /* select */ } }
      }
    }
    const explain = (message) => {
      if (/неизвестная команда|старая версия/.test(message)) return `В этом браузере старый RetKit UCC Export — нужна версия 0.32.0. <a href="${INSTALL}" target="_blank" rel="noopener">Переустановите в Tampermonkey</a>, затем обновите вкладку UCC и нажмите «Повторить».`;
      if (/не на связи/.test(message)) return `UCC не на связи. Откройте <a href="${UCC}" target="_blank" rel="noopener">UCC INT</a> в этом же браузере, подождите 10 секунд и нажмите «Повторить».`;
      if (/не ответила вовремя/.test(message)) return "UCC не ответил. Обновите вкладку UCC INT (Cmd+Shift+R), подождите 10 секунд и нажмите «Повторить».";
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
        if (!st.senders.some((s) => String(s.id) === String(st.params.email_sender_id))) st.params.email_sender_id = defaultSender(st.senders, st.options.sets, brand);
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
        st.params.brand_id = o.brands.find((b) => b.name === DEFAULT_BRAND)?.id ?? "";
        st.params.email_category_id = o.categories.find((c) => c.name === "System")?.id ?? "";
      } catch (error) { st.error = explain(error.message); }
      st.busy = ""; render();
      await loadSenders();
    }
    const payload = (extra) => ({
      env: "int", like: st.like || undefined, items: st.built,
      names: Object.fromEntries(chosen().map((l) => [l.slug, l.name.trim()])),
      // Пустое — «без значения» (null), а не «как у образца».
      params: { ...Object.fromEntries(Object.entries(st.params).map(([k, v]) => [k, v === "" ? null : v])), microservice_name: st.params.microservice_name || serviceOf(chosen()[0]), preset_id: null },
      services: Object.fromEntries(chosen().map((l) => [l.slug, serviceOf(l)])), ...extra,
    });
    async function check() {
      const want = key();
      st.error = ""; st.results = null; st.cancelled = false; st.plan = null; st.allowReady = false; st.busy = "Собираю письма…"; render();
      try {
        st.built = await build(chosen().map((l) => l.slug), (done, total) => { st.busy = `Собираю письма… ${done} из ${total}`; const el = foot.querySelector("[data-status]"); if (el) el.textContent = st.busy; });
        st.busy = "Сверяю с UCC…"; render();
        const plan = await call("/api/agent/ucc-create", payload({ dryRun: true }), alive);
        // UCC Export до 0.31 не знает про микросервис отдельного письма и отправил бы все в общий.
        if (plan.items.some((x) => x.microservice === undefined)) throw new Error("старая версия");
        st.plan = plan;
        st.planKey = want;
      } catch (error) { st.error = explain(error.message); }
      st.busy = ""; render();
    }
    const blockersOf = (l) => (st.plan?.blockers || []).filter((b) => b.startsWith(`${l.slug}/`) || b.startsWith(`${l.slug}:`));
    const brokenLetters = () => chosen().filter((l) => blockersOf(l).length);
    /** Убрать письма, которые мост не примет; остальные уже проверены — второй раз не собираем. */
    function dropBroken() {
      const bad = brokenLetters();
      const names = new Set(bad.map(nameOf));
      const gone = new Set(bad.flatMap(blockersOf));
      const slugs = new Set(bad.map((l) => l.slug));
      bad.forEach((l) => { l.on = false; l.pick = false; });
      st.built = st.built.filter((x) => !slugs.has(x.slug));
      st.plan = { ...st.plan, items: st.plan.items.filter((x) => !names.has(x.name)), blockers: st.plan.blockers.filter((b) => !gone.has(b)) };
      st.planKey = key();
      render();
    }
    async function create() {
      if (!planned()) return;
      st.error = ""; st.busy = "Отправляю в UCC…"; render();
      // Дошла ли команда до UCC — видно здесь, а не гадать у пустой вкладки.
      const started = Date.now();
      const watch = setInterval(async () => {
        try {
          const s = await fetch("/api/relay/status?channel=ucc").then((r) => r.json());
          if (!st.busy || !alive()) return;
          if (s.writing?.taken) st.busy = "UCC получил письма. В любой вкладке UCC INT появится окно — нажмите там «Создать в INT»";
          else if (Date.now() - started > 15000) st.busy = "UCC пока не забрал письма: откройте вкладку UCC INT и подождите несколько секунд";
          const el = foot.querySelector("[data-status]"); if (el) el.textContent = st.busy;
        } catch { /* связь моргнула — спросим ещё раз */ }
      }, 2000);
      try {
        const r = await call("/api/agent/ucc-create", payload({ dryRun: false }), alive);
        if (r.cancelled) st.cancelled = true; else { st.results = r.results || []; toast(`UCC INT: готово писем ${st.results.filter((x) => !x.error).length} из ${st.results.length}`); }
      } catch (error) { st.error = explain(error.message); }
      clearInterval(watch);
      st.busy = ""; render();
    }

    let lastPick = -1;
    box.addEventListener("click", (e) => {
      const opener = e.target.closest?.("[data-combo]");
      if (opener) { e.preventDefault(); openCombo(opener); return; }
      if (pop && !e.target.closest?.(".pop")) closePop();
      const pick = e.target.dataset?.pick;
      if (pick !== undefined) {
        // Shift — выделить подряд, как в почте.
        const i = Number(pick);
        const from = e.shiftKey && lastPick >= 0 ? Math.min(lastPick, i) : i;
        for (let n = from; n <= (e.shiftKey && lastPick >= 0 ? Math.max(lastPick, i) : i); n += 1) if (st.letters[n].on) st.letters[n].pick = e.target.checked;
        lastPick = i; render(); return;
      }
      const toggle = e.target.closest?.("[data-toggle]")?.dataset.toggle;
      if (toggle !== undefined) { const l = st.letters[Number(toggle)]; l.on = !l.on; l.pick = false; st.results = null; render(); return; }
      const a = e.target.closest?.("[data-a]")?.dataset.a;
      if (a === "close") close();
      else if (a === "reload") load();
      else if (a === "unpick") { st.letters.forEach((l) => { l.pick = false; }); render(); }
      else if (a === "check") check();
      else if (a === "drop") dropBroken();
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
      if (d.name !== undefined) { st.letters[Number(d.name)].name = e.target.value; st.results = null; render(); }
    });
    box.addEventListener("change", (e) => {
      const d = e.target.dataset;
      if (d.all !== undefined) { st.letters.forEach((l) => { l.pick = l.on && e.target.checked; }); render(); }
      else if (d.ready !== undefined) { st.allowReady = e.target.checked; render(); }
    });
    body.addEventListener("scroll", () => closePop());
    render();
    load();
  }

  root.RetKitUccCreateWindow = { open, filterOptions, defaultSender };
})(typeof window !== "undefined" ? window : globalThis);
