// Вкладку UCC обновили (F5): прежний опрос ещё висит, но команда должна дойти до новой вкладки.
import assert from "node:assert/strict";
import { callRelay, claimRelay, pollRelay, resolveRelay } from "../src/relay.js";

const opts = { channel: "ucc", waitMs: 15000 };
const call = (token, tool, args = {}) => callRelay(token, tool, args, { channel: "ucc", timeoutMs: 12000 });

// Два опроса: старый (мёртвый) и новый. Команду получает новый.
{
  const dead = pollRelay("r1", {}, opts);
  const alive = pollRelay("r1", {}, opts);
  const reply = call("r1", "create_templates", { items: [] });
  const command = await Promise.race([alive, dead.then(() => null)]);
  assert.equal(command?.tool, "create_templates");
  resolveRelay("r1", command.id, { ok: true }, "ucc");
  assert.equal((await reply).ok, true);
}
// Соединение закрылось — его опрос снят сразу.
{
  let drop;
  const gone = pollRelay("r2", {}, { ...opts, onClose: (fn) => { drop = fn; } });
  drop();
  assert.equal(await gone, null);
  const reply = call("r2", "options");
  const command = await pollRelay("r2", {}, opts);
  assert.equal(command.tool, "options", "команда дождалась живой вкладки");
  resolveRelay("r2", command.id, { ok: true }, "ucc");
  await reply;
}
// Команду забрал мёртвый опрос: чтение выдаётся новой вкладке ещё раз, запись — никогда.
{
  const dead = [pollRelay("r3", {}, opts), pollRelay("r4", {}, opts)];
  const read = call("r3", "options");
  const write = call("r4", "create_templates", { items: [{}] });
  await Promise.all(dead);
  const again = pollRelay("r3", {}, opts);
  const never = pollRelay("r4", {}, { ...opts, waitMs: 7000 });
  const command = await again;
  assert.equal(command?.tool, "options");
  resolveRelay("r3", command.id, { ok: true, result: 1 }, "ucc");
  assert.equal((await read).result, 1);
  assert.equal(await never, null, "создание писем второй раз не выдаётся");
  assert.equal((await write).ok, false);
}
// Вкладка умеет «беру» (UCC Export 0.32): потерянная до «беру» запись доходит до новой вкладки, взятая — одна.
{
  const claims = { ...opts, claims: true };
  const dead = pollRelay("r5", {}, claims);
  const write = call("r5", "create_templates", { items: [{}] });
  const lost = await dead;
  assert.equal(lost.claim, true);
  const again = await pollRelay("r5", {}, claims);
  assert.equal(again?.id, lost.id, "запись, которую никто не взял, выдана ещё раз");
  assert.equal(claimRelay("r5", again.id, "ucc"), true);
  assert.equal(claimRelay("r5", lost.id, "ucc"), false, "второй раз ту же запись взять нельзя");
  assert.equal(await pollRelay("r5", {}, { ...claims, waitMs: 6500 }), null, "взятая запись не выдаётся");
  resolveRelay("r5", again.id, { ok: true }, "ucc");
  assert.equal((await write).ok, true);
}
console.log("✓ связь: обновление вкладки не теряет команду, запись не повторяется");
