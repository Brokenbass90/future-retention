/**
 * src/inbox-test.js — инбокс-тесты писем: как письмо выглядит в Gmail, Outlook,
 * Apple Mail и других почтовых клиентах (как в Litmus).
 *
 * Провайдер — Mailgun Inspect (Email Preview API). Ключ живёт только на сервере
 * студии (переменные окружения), в браузер и расширения не попадает: студия
 * ходит в Mailgun от имени аккаунта, люди в Mailgun не логинятся.
 *
 *   MAILGUN_API_KEY     — приватный ключ Mailgun (basicAuth: api:<ключ>)
 *   MAILGUN_REGION      — us | eu (по умолчанию us)
 *   INBOX_TEST_DAILY_LIMIT — сколько превью можно потратить за сутки (по умолчанию 300)
 *   INBOX_TEST_MOCK=1   — без Mailgun: подставные картинки (для локальной проверки окна)
 *
 * API (documentation.mailgun.com/docs/inspect):
 *   GET  /v1/preview/tests/clients            → { clients: { <id>: { id, client, os, category, browser, default, … } } }
 *   POST /v2/preview/tests  { subject, html, clients[] } → { id, warnings, content_checking }
 *   GET  /v2/preview/tests/<id>               → { subject, date, completed[], processing[], bounced[] }
 *   GET  /v1/preview/tests/<id>/results       → { <client id>: { displayname, os, category, screenshots.default, thumbnail, fullthumbnail, status, statusdetails } }
 *   GET  /v2/preview/tests                    → список тестов аккаунта (история)
 *
 * Code Analysis (совместимость кода с почтовыми клиентами, без скриншотов):
 *   POST /v1/inspect/analyze  { html }        → { items: { id } }
 *   GET  /v1/inspect/analyze/<id>             → { meta: { status }, items: { features: [{ slug, name, category, instances[{line,column}], support: { y|a|n|u: [{ id, notes }] } }] } }
 *   GET  /v1/inspect/analyze/dictionary       → { lookups: { variants: { <id>: { client, platform, version } }, clients, platforms } }
 */

const BASES = { us: 'https://api.mailgun.net', eu: 'https://api.eu.mailgun.net' };

export class InboxTestError extends Error {
  constructor(message, status = 400, code = 'inbox_error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function inboxConfig(env = process.env) {
  const apiKey = String(env.MAILGUN_API_KEY || '').trim();
  const region = String(env.MAILGUN_REGION || 'us').trim().toLowerCase() === 'eu' ? 'eu' : 'us';
  const mock = String(env.INBOX_TEST_MOCK || '') === '1';
  const dailyLimit = Math.max(0, Number(env.INBOX_TEST_DAILY_LIMIT) || 300);
  return { apiKey, region, mock, dailyLimit, configured: mock || Boolean(apiKey), provider: mock ? 'mock' : 'mailgun-inspect' };
}

/** Клиент Mailgun Inspect. fetchImpl — для тестов. */
export function createMailgunInspect({ apiKey, region = 'us', fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey) throw new InboxTestError('Инбокс-тесты не подключены: нет MAILGUN_API_KEY в настройках студии', 503, 'not_configured');
  const base = BASES[region] || BASES.us;
  const auth = `Basic ${Buffer.from(`api:${apiKey}`).toString('base64')}`;
  async function call(method, path, body) {
    let res;
    try {
      res = await fetchImpl(`${base}${path}`, {
        method,
        headers: { Authorization: auth, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      throw new InboxTestError(`Mailgun недоступен: ${error.message}`, 502, 'network');
    }
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text.slice(0, 300) }; }
    if (res.status === 401) throw new InboxTestError('Mailgun не принял ключ (401): проверьте MAILGUN_API_KEY и регион (MAILGUN_REGION)', 401, 'auth');
    if (res.status === 403) throw new InboxTestError('Mailgun: у ключа нет доступа к Inspect (403) — нужен доступ к email previews в тарифе', 403, 'forbidden');
    if (res.status < 200 || res.status >= 300) {
      const reason = data.Reason || data.message || data.error?.message || `HTTP ${res.status}`;
      throw new InboxTestError(`Mailgun: ${reason}`, res.status >= 500 ? 502 : 400, 'mailgun');
    }
    return data;
  }
  let dict = null; // словарь вариантов клиентов (id → клиент, платформа, версия) — один раз
  return {
    name: 'mailgun-inspect',
    async clients() {
      const data = await call('GET', '/v1/preview/tests/clients');
      return normalizeClients(data.clients || data);
    },
    async createTest({ subject, html, clients }) {
      const data = await call('POST', '/v2/preview/tests', { subject, html, charset: 'utf-8', ...(clients?.length ? { clients } : {}) });
      if (!data.id) throw new InboxTestError('Mailgun не вернул id теста', 502, 'mailgun');
      return { id: String(data.id), warnings: data.warnings || [] };
    },
    async test(id) {
      const safe = encodeURIComponent(id);
      const [info, results] = await Promise.all([
        call('GET', `/v2/preview/tests/${safe}`),
        call('GET', `/v1/preview/tests/${safe}/results`).catch((error) => (error.status === 400 ? {} : Promise.reject(error))),
      ]);
      return normalizeTest(id, info, results);
    },
    async analyzeCreate(html) {
      const data = await call('POST', '/v1/inspect/analyze', { html, charset: 'utf-8' });
      const id = data?.items?.id || data?.id || data?.items?.[0]?.id;
      if (!id) throw new InboxTestError('Mailgun не вернул id проверки кода', 502, 'mailgun');
      return String(id);
    },
    async analyzeResult(id) {
      const safe = encodeURIComponent(id);
      if (!dict) dict = call('GET', '/v1/inspect/analyze/dictionary').catch((error) => { dict = null; throw error; });
      const [data, lookups] = await Promise.all([call('GET', `/v1/inspect/analyze/${safe}`), dict]);
      return normalizeAnalysis(id, data, lookups?.lookups || lookups);
    },
    async list() {
      const data = await call('GET', '/v2/preview/tests');
      const items = Array.isArray(data) ? data : (data.items || data.tests || []);
      return items.map((t) => ({ id: String(t.id || t.test_id || ''), subject: t.subject || '', date: unixMs(t.date) })).filter((t) => t.id);
    },
  };
}

/**
 * Ответ Code Analysis → { id, status, finished, features: [{ slug, name, category, lines, none[], partial[], unknown[], notes[] }], clients: { <клиент>: { none, partial } } }.
 * Клиент = «Gmail · Android» (версии сводятся: не работает хотя бы в одной актуальной — показываем).
 */
export function normalizeAnalysis(id, data = {}, lookups = {}) {
  const variants = lookups?.variants || {};
  const nameOf = (v) => {
    const x = variants[v?.id ?? v] || {};
    const client = lookups?.clients?.[x.client]?.name || lookups?.clients?.[x.client] || x.client || String(v?.id ?? v);
    const platform = lookups?.platforms?.[x.platform]?.name || lookups?.platforms?.[x.platform] || x.platform || '';
    return [client, platform].filter((p) => typeof p === 'string' && p).join(' · ');
  };
  const status = String(data?.meta?.status || '').toLowerCase();
  const items = Array.isArray(data?.items) ? data.items[0] || {} : data?.items || {};
  const perClient = {};
  const features = (items.features || []).map((f) => {
    const pick = (k) => [...new Set((f.support?.[k] || []).map(nameOf))];
    const none = pick('n'); const partial = pick('a').filter((c) => !none.includes(c)); const unknown = pick('u');
    for (const c of none) (perClient[c] ||= { none: [], partial: [] }).none.push(f.name || f.slug);
    for (const c of partial) (perClient[c] ||= { none: [], partial: [] }).partial.push(f.name || f.slug);
    const notes = [];
    for (const k of ['n', 'a']) for (const v of f.support?.[k] || []) for (const n of v.notes || []) { const t = f.notes_lookup?.[n] || n; if (t && !notes.includes(t)) notes.push(String(t)); }
    return {
      slug: f.slug, name: f.name || f.slug, category: f.category || '',
      lines: (f.instances || []).filter((i) => !i.resolved).map((i) => i.line).filter((x) => x != null).slice(0, 10),
      none, partial, unknown, notes: notes.slice(0, 3),
    };
  }).sort((a, b) => b.none.length - a.none.length || b.partial.length - a.partial.length);
  return {
    id: String(id), status: status || 'processing', finished: /complet/.test(status), failed: /fail/.test(status),
    features, clients: perClient,
    support: { application: data?.meta?.application_support || null, market: data?.meta?.market_support || null, inbox: data?.meta?.inbox_provider_support || null },
  };
}

const unixMs = (v) => { const n = Number(v); return n ? (n < 1e12 ? n * 1000 : n) : null; };

export function normalizeClients(map) {
  const list = Object.values(map || {}).map((c) => ({
    id: String(c.id || ''),
    name: String(c.client || c.displayname || c.id || ''),
    os: String(c.os || ''),
    category: String(c.category || ''),
    browser: String(c.browser || ''),
    isDefault: Boolean(c.default),
    free: Boolean(c.free),
  })).filter((c) => c.id);
  return list.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

export function normalizeTest(id, info = {}, results = {}) {
  const status = {};
  for (const c of info.completed || []) status[c] = 'complete';
  for (const c of info.processing || []) status[c] = 'processing';
  for (const c of info.bounced || []) status[c] = 'bounced';
  const shots = Object.values(results || {}).filter((r) => r && typeof r === 'object' && (r.id || r.displayname)).map((r) => {
    const cid = String(r.id || '');
    const st = String(r.status || status[cid] || '').toLowerCase();
    return {
      client: cid,
      name: String(r.displayname || r.client || cid),
      os: String(r.os || ''),
      category: String(r.category || ''),
      status: /complete/.test(st) ? 'complete' : /bounce/.test(st) ? 'bounced' : 'processing',
      thumb: r.thumbnail || '',
      full: r.screenshots?.default || r.fullthumbnail || '',
      bounce: r.statusdetails?.bouncemessage || '',
    };
  });
  for (const [cid, st] of Object.entries(status)) if (!shots.some((s) => s.client === cid)) shots.push({ client: cid, name: cid, os: '', category: '', status: st, thumb: '', full: '', bounce: '' });
  shots.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  const done = shots.filter((s) => s.status !== 'processing').length;
  return { id: String(id), subject: info.subject || '', date: unixMs(info.date), total: shots.length, done, finished: shots.length > 0 && done === shots.length, shots };
}

/** Подставной провайдер: проверить окно без Mailgun (INBOX_TEST_MOCK=1). Картинки — SVG с названием клиента. */
export function createMockInspect() {
  const CLIENTS = [
    ['gmail_chr', 'Gmail', 'Windows', 'Webmail', true], ['outlook16', 'Outlook 2016', 'Windows', 'Application', true],
    ['outlook_com', 'Outlook.com', 'Windows', 'Webmail', true], ['iphone15', 'iPhone 15 Mail', 'iOS', 'Mobile', true],
    ['iphone15_dark', 'iPhone 15 Mail (Dark)', 'iOS', 'Mobile', false], ['gmail_pixel', 'Gmail App Pixel', 'Android', 'Mobile', true],
    ['applemail', 'Apple Mail', 'macOS', 'Application', true], ['yahoo', 'Yahoo Mail', 'Windows', 'Webmail', false],
  ];
  const tests = new Map();
  const svg = (label, dark) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="560"><rect width="100%" height="100%" fill="${dark ? '#111' : '#f4f5f7'}"/><rect x="20" y="20" width="280" height="60" rx="8" fill="#ff7700"/><text x="160" y="300" font-family="sans-serif" font-size="18" text-anchor="middle" fill="${dark ? '#eee' : '#333'}">${label}</text><text x="160" y="330" font-family="sans-serif" font-size="12" text-anchor="middle" fill="#888">MOCK — без Mailgun</text></svg>`)}`;
  return {
    name: 'mock',
    async clients() { return normalizeClients(Object.fromEntries(CLIENTS.map(([id, client, os, category, def]) => [id, { id, client, os, category, default: def }]))); },
    async createTest({ subject, clients }) {
      const id = `mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      tests.set(id, { subject, clients: clients?.length ? clients : CLIENTS.filter((c) => c[4]).map((c) => c[0]), at: Date.now() });
      return { id, warnings: [] };
    },
    async test(id) {
      const t = tests.get(id);
      if (!t) throw new InboxTestError('Тест не найден', 404, 'not_found');
      const ready = Date.now() - t.at > 3000;
      const info = { subject: t.subject, date: Math.floor(t.at / 1000), completed: ready ? t.clients : [], processing: ready ? [] : t.clients };
      const results = {};
      for (const cid of t.clients) {
        const c = CLIENTS.find((x) => x[0] === cid) || [cid, cid, '', '', false];
        results[cid] = ready ? { id: cid, displayname: c[1], os: c[2], category: c[3], status: 'Complete', thumbnail: svg(c[1], /dark/i.test(c[1])), screenshots: { default: svg(c[1], /dark/i.test(c[1])) } } : { id: cid, displayname: c[1], os: c[2], category: c[3], status: 'Processing' };
      }
      return normalizeTest(id, info, results);
    },
    async list() { return [...tests.entries()].map(([id, t]) => ({ id, subject: t.subject, date: t.at })).reverse(); },
    async analyzeCreate(html) { const id = `mock-ca-${Date.now().toString(36)}`; tests.set(id, { html, at: Date.now() }); return id; },
    async analyzeResult(id) {
      const t = tests.get(id);
      if (!t) throw new InboxTestError('Проверка не найдена', 404, 'not_found');
      const flex = /display\s*:\s*flex/i.test(t.html || '');
      return normalizeAnalysis(id, { meta: { status: Date.now() - t.at > 1500 ? 'Completed' : 'Processing' }, items: { features: flex ? [{ slug: 'css-display-flex', name: 'display:flex', category: 'css', instances: [{ line: 1, column: 1 }], support: { n: [{ id: 'ow' }], y: [{ id: 'gm' }] } }] : [] } },
        { variants: { ow: { client: 'Outlook', platform: 'Windows', version: '2019' }, gm: { client: 'Gmail', platform: 'Webmail', version: '2026' } } });
    },
  };
}

/** Учёт потраченных превью за сутки (UTC) — защита лимита тарифа от случайного «все локали × все клиенты». */
export function createSpendGuard(limit) {
  let day = '';
  let used = 0;
  const today = () => new Date().toISOString().slice(0, 10);
  return {
    status() { if (day !== today()) { day = today(); used = 0; } return { limit, used, left: Math.max(0, limit - used) }; },
    take(n) {
      const s = this.status();
      if (limit && n > s.left) throw new InboxTestError(`Лимит превью на сегодня: осталось ${s.left} из ${limit}, нужно ${n}. Уменьшите число клиентов или локалей (лимит — INBOX_TEST_DAILY_LIMIT).`, 429, 'limit');
      used += n;
      return this.status();
    },
  };
}
