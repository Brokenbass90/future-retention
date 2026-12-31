/**
 * src/routes/relay-routes.js — ручки связи агента с расширением RetKit.
 * Устройство описано в src/relay.js.
 *
 * Окно связи приходит как человек (cookie браузера), агент — со своей меткой
 * в заголовке; метка у них одна и та же, поэтому они находят друг друга.
 */
import { pollRelay, resolveRelay, callRelay, relayStatus } from "../relay.js";
import { BUILD_ID } from "../build-id.js";

const RELAY_TOOLS = new Set([
  "status", "read_email", "write_email", "switch_locale", "find_across_locales", "validator", "lint_locales",
]);
// UCC — только чтение и проверки (RetKit UCC Export: окно связи «🤖 Подключить AI»).
const UCC_TOOLS = new Set(["status", "read_email", "check_placeholders", "preview_text", "open_check", "list_templates"]);

export function registerRelayRoutes(router, { sendJson, readRequestBody }) {
  const tokenOf = (request) => request.retkitActor?.token || "";

  router.post("/api/relay/poll", async (request, response) => {
    const token = tokenOf(request);
    if (!token) { sendJson(response, 503, { ok: false, error: "Студия не узнала браузер" }); return; }
    const body = await readRequestBody(request).catch(() => ({}));
    const command = await pollRelay(token, body?.status || null, { channel: body?.channel, onClose: (drop) => response.on("close", drop) });
    sendJson(response, 200, { ok: true, command, build: BUILD_ID });
  });

  router.post("/api/relay/result", async (request, response) => {
    const body = await readRequestBody(request).catch(() => ({}));
    const done = resolveRelay(tokenOf(request), body?.id, {
      ok: body?.ok === true,
      result: body?.result ?? null,
      error: body?.ok === true ? undefined : String(body?.error || "Ошибка в RetKit"),
    }, body?.channel);
    sendJson(response, 200, { ok: done });
  });

  router.get("/api/relay/status", (request, response) => {
    const channel = String(request.query?.channel || new URL(request.url || "/", "http://x").searchParams.get("channel") || "moengage");
    sendJson(response, 200, { ok: true, ...relayStatus(tokenOf(request), channel === "ucc" ? "ucc" : "moengage") });
  });

  router.post("/api/relay/call", async (request, response) => {
    const body = await readRequestBody(request).catch(() => ({}));
    const tool = String(body?.tool || "");
    const ucc = body?.channel === "ucc";
    if (!(ucc ? UCC_TOOLS : RELAY_TOOLS).has(tool)) { sendJson(response, 400, { ok: false, error: `Неизвестная команда RetKit${ucc ? " (UCC)" : ""}: ${tool}` }); return; }
    // Heroku обрывает запрос через 30 с (503 Service Unavailable) — отвечаем раньше понятной ошибкой.
    // Долгие действия MoEngage идут через /api/agent/moengage-op (job).
    const reply = await callRelay(tokenOf(request), tool, body?.args || {}, ucc ? { channel: "ucc", timeoutMs: 25_000 } : { timeoutMs: 25_000 });
    sendJson(response, 200, reply);
  });

  return router;
}
