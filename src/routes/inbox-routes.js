/**
 * src/routes/inbox-routes.js — инбокс-тесты (Mailgun Inspect) для студии и расширений.
 *
 *   GET  /api/inbox/status              → подключено ли, провайдер, лимит превью на сегодня
 *   GET  /api/inbox/clients             → почтовые клиенты (кеш 1 ч)
 *   POST /api/inbox/tests               → { subject, html, clients[], label } — создать тест одной локали
 *   GET  /api/inbox/tests               → история тестов аккаунта
 *   GET  /api/inbox/tests/<id>          → статус и скриншоты по клиентам
 *   GET  /api/inbox/shot?u=<url>        → скриншот через студию, если прямую ссылку браузер не открывает
 *
 * Ключ Mailgun — только здесь, на сервере (см. src/inbox-test.js).
 */
import { inboxConfig, createMailgunInspect, createMockInspect, createSpendGuard, InboxTestError } from '../inbox-test.js';

const SHOT_HOSTS = /(^|\.)(mailgun\.net|mailgun\.com|emailonacid\.com|amazonaws\.com|cloudfront\.net)$/i;

export function registerInboxRoutes(router, { sendJson, readRequestBody, env = process.env, fetchImpl = globalThis.fetch, isReadOnly = () => false } = {}) {
  const cfg = () => inboxConfig(env);
  let provider = null;
  let providerKey = '';
  const getProvider = () => {
    const c = cfg();
    const key = `${c.mock}:${c.region}:${c.apiKey.slice(-6)}`;
    if (!provider || key !== providerKey) {
      provider = c.mock ? createMockInspect() : createMailgunInspect({ apiKey: c.apiKey, region: c.region, fetchImpl });
      providerKey = key;
    }
    return provider;
  };
  const guard = createSpendGuard(cfg().dailyLimit);
  let clientsCache = { at: 0, list: null };
  const fail = (response, error) => {
    const status = error instanceof InboxTestError ? error.status : 500;
    sendJson(response, status, { ok: false, error: error.message, code: error.code || 'error' });
  };

  router.get('/api/inbox/status', (request, response) => {
    const c = cfg();
    sendJson(response, 200, {
      ok: true, configured: c.configured, provider: c.provider, region: c.region,
      spend: guard.status(),
      hint: c.configured ? '' : 'Нужен приватный ключ Mailgun с доступом к Inspect: Heroku → Settings → Config Vars → MAILGUN_API_KEY (и MAILGUN_REGION=eu, если аккаунт в EU).',
    });
  });

  router.get('/api/inbox/clients', async (request, response) => {
    try {
      if (!clientsCache.list || Date.now() - clientsCache.at > 3600_000) clientsCache = { at: Date.now(), list: await getProvider().clients() };
      sendJson(response, 200, { ok: true, clients: clientsCache.list });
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
      guard.take(clients.length); // каждый клиент — одно превью из тарифа
      const label = String(body?.label || '').slice(0, 120);
      const created = await getProvider().createTest({ subject: label ? `${subject} · ${label}` : subject, html, clients });
      sendJson(response, 200, { ok: true, ...created, spend: guard.status() });
    } catch (error) { fail(response, error); }
  });

  router.get('/api/inbox/tests', async (request, response) => {
    try { sendJson(response, 200, { ok: true, tests: (await getProvider().list()).slice(0, 100) }); } catch (error) { fail(response, error); }
  });

  router.prefix('GET', '/api/inbox/tests/', async (request, response, { tail }) => {
    try {
      const id = decodeURIComponent(String(tail || '').split('/')[0]);
      if (!/^\w[\w.:-]{0,119}$/.test(id) || id.includes('..')) throw new InboxTestError('Неверный id теста');
      sendJson(response, 200, { ok: true, test: await getProvider().test(id) });
    } catch (error) { fail(response, error); }
  });

  // Скриншот через студию: только https и только хосты Mailgun/хранилищ скриншотов.
  router.get('/api/inbox/shot', async (request, response, { query }) => {
    try {
      const u = new URL(String(query.get('u') || ''));
      if (u.protocol !== 'https:' || !SHOT_HOSTS.test(u.hostname)) throw new InboxTestError('Недопустимый адрес скриншота');
      const c = cfg();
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
