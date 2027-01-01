// Канал "ucc" связи агента с RetKit UCC Export: своя очередь, команды не уезжают в MoEngage.
import assert from "node:assert/strict";
import fs from "node:fs";
import { pollRelay, resolveRelay, callRelay, relayOnline } from "../src/relay.js";

const token = "t-ucc-test";
// Окна связи нет — понятная подсказка, а не зависание.
const off = await callRelay(token, "status", {}, { channel: "ucc", timeoutMs: 500 });
assert.equal(off.ok, false);
assert.match(off.error, /Подключить AI/);

// Окно связи из UCC опрашивает свой канал; окно MoEngage — свой.
const uccPoll = pollRelay(token, { page: "ucc", env: "PROD" }, { channel: "ucc", waitMs: 2000 });
const moPoll = pollRelay(token, null, { channel: "moengage", waitMs: 300 });
assert.ok(relayOnline(token, Date.now(), "ucc"));
const call = callRelay(token, "check_placeholders", { id: 60324 }, { channel: "ucc", timeoutMs: 2000 });
const cmd = await uccPoll;
assert.equal(cmd.tool, "check_placeholders");
assert.deepEqual(cmd.args, { id: 60324 });
assert.equal(await moPoll, null, "команда UCC не попала в MoEngage");
assert.equal(resolveRelay(token, cmd.id, { ok: true, result: { summary: { syntaxErrors: 0 } } }, "moengage"), false, "ответ из чужого канала не принимается");
assert.equal(resolveRelay(token, cmd.id, { ok: true, result: { summary: { syntaxErrors: 0 } } }, "ucc"), true);
assert.deepEqual((await call).result, { summary: { syntaxErrors: 0 } });

// Ручки: UCC — только набор чтения; окно связи шлёт channel в poll и result.
const routes = fs.readFileSync(new URL("../src/routes/relay-routes.js", import.meta.url), "utf8");
assert.match(routes, /UCC_TOOLS = new Set\(\["status", "read_email", "check_placeholders", "preview_text", "open_check", "list_templates"\]\)/);
assert.doesNotMatch(routes.match(/UCC_TOOLS = [^\n]+/)[0], /write|replace|save|push/);
const relayJs = fs.readFileSync(new URL("../public/relay.js", import.meta.url), "utf8");
assert.match(relayJs, /UCC_ORIGIN = \/\^https:\\\/\\\/ucc\(\\\.int\)\?\\\.iqoption\\\.com\$\//);
assert.equal((relayJs.match(/channel: CHANNEL/g) || []).length, 4, "poll и все result — со своим каналом");
console.log("✓ ucc relay: свой канал, чужие ответы не принимаются, UCC — только чтение");
