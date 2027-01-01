// Прямая связь расширения с агентом: опрос и ответ по личному ключу, без окна связи и без пароля студии.
import assert from "node:assert/strict";
import http from "node:http";
import { handleMcpHttp } from "../src/routes/mcp-http.js";
import { makeMcpKey } from "../src/mcp-link.js";
import { callRelay, relayStatus } from "../src/relay.js";

const token = "0123456789abcdef0123456789abcdef";
const key = makeMcpKey(token);
const server = http.createServer((req, res) => handleMcpHttp(req, res, { port: 0 }));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const post = (path, body) => fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json() }));

// чужой/битый ключ — отказ
assert.equal((await post(`/mcp/${"f".repeat(48)}/relay/poll`, { channel: "ucc" })).status, 404);

// расширение опрашивает → агент зовёт → расширение получает команду и отвечает
const polling = post(`/mcp/${key}/relay/poll`, { channel: "ucc", status: { page: "ucc", templateId: 1 } });
await new Promise((r) => setTimeout(r, 100));
assert.equal(relayStatus(token, "ucc").online, true, "после опроса UCC на связи");
const calling = callRelay(token, "status", { a: 1 }, { channel: "ucc", timeoutMs: 5000 });
const polled = await polling;
assert.equal(polled.json.command.tool, "status");
assert.deepEqual(polled.json.command.args, { a: 1 });
const res = await post(`/mcp/${key}/relay/result`, { channel: "ucc", id: polled.json.command.id, ok: true, result: { hi: 1 } });
assert.equal(res.json.ok, true);
assert.deepEqual(await calling, { ok: true, result: { hi: 1 }, error: undefined });
// канал MoEngage отдельно от UCC
assert.equal(relayStatus(token, "moengage").online, false);
server.close();
console.log("✓ relay-direct: расширение на связи по личному ключу, без окна связи");
process.exit(0);
