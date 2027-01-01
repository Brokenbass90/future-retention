/**
 * src/routes/inbox-routes.js — инбокс-тесты (Mailgun Inspect) для студии и расширений.
 *
 *   GET  /api/inbox/status              → подключено ли, провайдер, лимит превью на сегодня
 *   GET  /api/inbox/clients             → почтовые клиенты (кеш 1 ч)
 *   POST /api/inbox/tests               → { subject, html, clients[], label } — создать тест одной локали
 *   GET  /api/inbox/tests               → история тестов аккаунта
 *   GET  /api/inbox/tests/<id>          → статус и скриншоты по клиентам
 *   POST /api/inbox/analyze             → { html } — проверка кода по клиентам (Mailgun Code Analysis), ждёт итог до ~40 с
 *   GET  /api/inbox/analyze/<id>        → итог проверки кода (если не дождались)
 *   POST /api/inbox/client-support      → { html } — офлайн-проверка по базе caniemail.com (бесплатно, мгновенно)
 *   GET  /api/inbox/shot?u=<url>        → скриншот через студию, если прямую ссылку браузер не открывает
 *   GET  /api/inbox/extension           → последняя версия расширения RetKit UCC Export: сборка на диске, иначе GitHub (main)
 *   GET  /api/inbox/extension/retkit-ucc-export.user.js → её установка в Tampermonkey одним кликом (до пуша)
 *
 * Чей Mailgun: у каждого свой аккаунт и лимит превью. Ключ человек подключает в окне —
 * он хранится только в его браузере и приходит заголовками X-Mailgun-Key / X-Mailgun-Region
 * с каждым запросом; сервер его не сохраняет и не пишет в логи. Ключ в настройках студии
 * (MAILGUN_API_KEY) — запасной, общий, если свой не подключён.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inboxConfig, createMailgunInspect, createMockInspect, createSpendGuard, InboxTestError } from '../inbox-test.js';
import { clientSupport, clientCatalog } from '../client-support.js';

// Какие почтовые клиенты человек выключил в проверке кода (последний выбор; агент берёт его же).
export const clientPrefs = { exclude: [] };

const SHOT_HOSTS = /(^|\.)(mailgun\.net|mailgun\.com|emailonacid\.com|amazonaws\.com|cloudfront\.net)$/i;

const DEFAULT_EXT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../retkit/retkit-moengage/dist/retkit-ucc-export.user.js');

/** Для агента (MCP): тот же Mailgun и тот же дневной лимит, что у общего ключа студии. Заполняется при регистрации маршрутов. */
export const agentInbox = { ready: false };

export function registerInboxRoutes(router, { sendJson, readRequestBody, env = process.env, fetchImpl = globalThis.fetch, isReadOnly = () => false, extensionFile = env.RETKIT_UCC_EXTENSION || DEFAULT_EXT } = {}) {
  // Свежая сборка расширения с диска (соседний репозиторий retkit-moengage): ставится до пуша.
  const extInfo = () => {
    try {
      const head = fs.readFileSync(extensionFile, 'utf8').slice(0, 2000);
      return { available: true, version: (head.match(/@version\s+([\d.]+)/) || [])[1] || '' };
    } catch { return { available: false, version: '' }; }
  };
  // Сборки на диске нет (студия на Heroku) — сравниваем с последней версией на GitHub: её ставят коллеги.
  const RAW = 'https://raw.githubusercontent.com/Brokenbass90/retkit-moeng/main/dist/retkit-ucc-export.user.js';
  let remote = { at: 0, version: '' };
  const remoteVersion = async () => {
    if (Date.now() - remote.at < 10 * 60 * 1000) return remote.version;
    try {
      const res = await fetchImpl(RAW, { headers: { Range: 'bytes=0-2000' } });
      const head = (await res.text()).slice(0, 2000);
      remote = { at: Date.now(), version: (head.match(/@version\s+([\d.]+)/) || [])[1] || '' };
    } catch { remote = { at: Date.now(), version: '' }; }
    return remote.version;
  };
  router.get('/api/inbox/extension', async (request, response) => {
    const local = extInfo();
    if (local.available) return sendJson(response, 200, { ok: true, ...local, source: 'disk', url: '/api/inbox/extension/retkit-ucc-export.user.js' });
    const version = await remoteVersion();
    sendJson(response, 200, { ok: true, available: Boolean(version), version, source: 'github', url: RAW });
  });
  // RetKit for MoEngage с того же диска (соседний файл сборки) — тоже ставится до пуша.
  router.get('/api/inbox/extension/retkit-moengage.user.js', (request, response) => {
    const file = path.join(path.dirname(extensionFile), 'retkit-moengage.user.js');
    if (!fs.existsSync(file)) return sendJson(response, 404, { ok: false, error: 'сборки RetKit for MoEngage на этом компьютере нет' });
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(fs.readFileSync(file));
  });
  router.get('/api/inbox/extension/retkit-ucc-export.user.js', (request, response) => {
    if (!extInfo().available) return sendJson(response, 404, { ok: false, error: 'сборки расширения на этом компьютере нет' });
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(fs.readFileSync(extensionFile));
  });
  // Ключ человека (из его браузера) важнее общего из настроек студии.
  const cfg = (request) => {
    const base = inboxConfig(env);
    const own = String(request?.headers?.['x-mailgun-key'] || '').trim();
    if (!own) return { ...base, own: false };
    const region = String(request.headers['x-mailgun-region'] || '').toLowerCase() === 'eu' ? 'eu' : 'us';
    return { ...base, apiKey: own, region, mock: false, configured: true, provider: 'mailgun-inspect', own: true };
  };
  const idOf = (c) => (c.mock ? 'mock' : createHash('sha256').update(`${c.region}:${c.apiKey}`).digest('hex').slice(0, 16));
  const providers = new Map(); // аккаунт → клиент Mailgun (у каждого свой)
  const guards = new Map();    // аккаунт → лимит превью за сутки
  const clientsCache = new Map();
  const getProvider = (request) => {
    const c = cfg(request);
    const id = idOf(c);
    if (!providers.has(id)) providers.set(id, c.mock ? createMockInspect() : createMailgunInspect({ apiKey: c.apiKey, region: c.region, fetchImpl }));
    return providers.get(id);
  };
  const guardOf = (request) => {
    const c = cfg(request);
    const id = idOf(c);
    if (!guards.has(id)) guards.set(id, createSpendGuard(c.dailyLimit));
    return guards.get(id);
  };
  // Агент ходит общим ключом студии (MAILGUN_API_KEY): своего браузера с ключом у него нет.
  Object.assign(agentInbox, {
    ready: true,
    status: () => { const c = cfg(null); return { configured: c.configured, provider: c.provider, region: c.region, spend: c.configured ? guardOf(null).status() : null }; },
    clients: async () => {
      const c = cfg(null); const id = idOf(c);
      const cached = clientsCache.get(id);
      const list = cached && Date.now() - cached.at < 3600_000 ? cached.list : await getProvider(null).clients();
      clientsCache.set(id, { at: Date.now(), list });
      return list;
    },
    create: async ({ subject, html, clients, label }) => {
      if (!cfg(null).configured) throw new InboxTestError('MAILGUN_API_KEY не задан в настройках студии', 503, 'not_configured');
      const guard = guardOf(null);
      guard.take(clients.length);
      const created = await getProvider(null).createTest({ subject: label ? `${subject} · ${label}` : subject, html, clients });
      return { ...created, spend: guard.status() };
    },
    test: (id) => getProvider(null).test(id),
    analyze: async (html) => {
      const p = getProvider(null);
      const id = await p.analyzeCreate(html);
      let r = null;
      for (let i = 0; i < 15; i += 1) { r = await p.analyzeResult(id).catch(() => r); if (r?.finished || r?.failed) break; await new Promise((res) => setTimeout(res, 2000)); }
      return r || { id, finished: false, features: [] };
    },
  });

  const fail = (response, error) => {
    const status = error instanceof InboxTestError ? error.status : 500;
    sendJson(response, status, { ok: false, error: error.message, code: error.code || 'error' });
  };

  router.get('/api/inbox/status', (request, response) => {
    const c = cfg(request);
    sendJson(response, 200, {
      ok: true, configured: c.configured, provider: c.provider, region: c.region,
      account: c.mock ? 'mock' : c.own ? 'own' : c.configured ? 'shared' : 'none',
      spend: c.configured ? guardOf(request).status() : null,
      hint: c.configured ? '' : 'Подключите свой Mailgun: приватный API-ключ с доступом к Inspect и регион аккаунта. Ключ хранится только в этом браузере.',
    });
  });

  router.get('/api/inbox/clients', async (request, response) => {
    try {
      const id = idOf(cfg(request));
      const cached = clientsCache.get(id);
      const list = cached && Date.now() - cached.at < 3600_000 ? cached.list : await getProvider(request).clients();
      clientsCache.set(id, { at: Date.now(), list });
      sendJson(response, 200, { ok: true, clients: list });
    } catch (error) { fail(response, error); }
  });

  router.post('/api/inbox/tests', async (request, response) => {
    try {
      const body = await readRequestBody(request);
      if (isReadOnly()) throw new InboxTestError('Студия в режиме только чтения — инбокс-тесты выключены', 403, 'read_only');
      const html = String(body?.html || '');
      const subject = String(body?.subject || '').trim() || '(без темы)';
      const clients = Array.isArray(body?.clients) ? body.clients.map(String).filter(Boolean).slice(0, 120) : [];
      if (!html.trim()) throw new InboxTestError('Нечего тестировать: пустой HTML');
      if (!clients.length) throw new InboxTestError('Выберите хотя бы один почтовый клиент');
      const guard = guardOf(request);
      guard.take(clients.length); // каждый клиент — одно превью из тарифа этого аккаунта
      const label = String(body?.label || '').slice(0, 120);
      const created = await getProvider(request).createTest({ subject: label ? `${subject} · ${label}` : subject, html, clients });
      sendJson(response, 200, { ok: true, ...created, spend: guard.status() });
    } catch (error) { fail(response, error); }
  });

  router.get('/api/inbox/tests', async (request, response) => {
    try { sendJson(response, 200, { ok: true, tests: (await getProvider(request).list()).slice(0, 100) }); } catch (error) { fail(response, error); }
  });

  router.prefix('GET', '/api/inbox/tests/', async (request, response, { tail }) => {
    try {
      const id = decodeURIComponent(String(tail || '').split('/')[0]);
      if (!/^\w[\w.:-]{0,119}$/.test(id) || id.includes('..')) throw new InboxTestError('Неверный id теста');
      sendJson(response, 200, { ok: true, test: await getProvider(request).test(id) });
    } catch (error) { fail(response, error); }
  });

  // Совместимость кода с почтовыми клиентами — офлайн (caniemail) и глубокая (Mailgun Code Analysis).
  router.get('/api/inbox/client-catalog', (request, response) => {
    sendJson(response, 200, { ok: true, clients: clientCatalog(), exclude: clientPrefs.exclude });
  });
  router.post('/api/inbox/client-support', async (request, response) => {
    try {
      const body = await readRequestBody(request);
      const html = String(body?.html || '');
      if (!html.trim()) throw new InboxTestError('Пустой HTML');
      const known = new Set(clientCatalog().map((c) => c.id));
      if (Array.isArray(body?.exclude)) clientPrefs.exclude = body.exclude.map(String).filter((id) => known.has(id));
      sendJson(response, 200, { ok: true, report: clientSupport(html, { exclude: clientPrefs.exclude }) });
    } catch (error) { fail(response, error); }
  });
  router.post('/api/inbox/analyze', async (request, response) => {
    try {
      const body = await readRequestBody(request);
      const html = String(body?.html || '');
      if (!html.trim()) throw new InboxTestError('Пустой HTML');
      if (!cfg(request).configured) throw new InboxTestError('Mailgun не подключён: ключ — в окне «📨 Инбокс-тест» (или MAILGUN_API_KEY в настройках студии)', 503, 'not_configured');
      const provider = getProvider(request);
      const id = await provider.analyzeCreate(html);
      const until = Date.now() + (Number(body?.waitMs) >= 0 ? Math.min(Number(body.waitMs), 40_000) : 40_000);
      let result = await provider.analyzeResult(id).catch(() => null);
      while ((!result || !result.finished) && !result?.failed && Date.now() < until) {
        await new Promise((r) => setTimeout(r, 2000));
        result = await provider.analyzeResult(id).catch(() => result);
      }
      sendJson(response, 200, { ok: true, analysis: result || { id, status: 'processing', finished: false, features: [] } });
    } catch (error) { fail(response, error); }
  });
  router.prefix('GET', '/api/inbox/analyze/', async (request, response, { tail }) => {
    try {
      const id = decodeURIComponent(String(tail || '').split('/')[0]);
      if (!/^\w[\w.:-]{0,119}$/.test(id)) throw new InboxTestError('Неверный id проверки');
      sendJson(response, 200, { ok: true, analysis: await getProvider(request).analyzeResult(id) });
    } catch (error) { fail(response, error); }
  });

  // Скриншот через студию: только https и только хосты Mailgun/хранилищ скриншотов.
  router.get('/api/inbox/shot', async (request, response, { query }) => {
    try {
      const u = new URL(String(query.get('u') || ''));
      if (u.protocol !== 'https:' || !SHOT_HOSTS.test(u.hostname)) throw new InboxTestError('Недопустимый адрес скриншота');
      const c = cfg(request);
      const headers = /mailgun\.net$/i.test(u.hostname) && c.apiKey ? { Authorization: `Basic ${Buffer.from(`api:${c.apiKey}`).toString('base64')}` } : {};
      const res = await fetchImpl(u.href, { headers });
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !/^image\//i.test(type)) throw new InboxTestError(`Скриншот не получен (HTTP ${res.status})`, 502);
      const buf = Buffer.from(await res.arrayBuffer());
      response.writeHead(200, { 'Content-Type': type, 'Content-Length': buf.length, 'Cache-Control': 'private, max-age=86400' });
      response.end(buf);
    } catch (error) { fail(response, error instanceof TypeError ? new InboxTestError('Неверный адрес скриншота') : error); }
  });

  return router;
}
