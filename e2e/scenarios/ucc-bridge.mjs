// Мост пакета → UCC: настоящая студия, вместо вкладки UCC — заглушка на том же канале связи.
import assert from "node:assert/strict";
import { buildMaster, dropPack, openConstructor, pack, readPack, txt } from "../lib.mjs";

const LETTER = ["Hello there", "Dear Trader,", "Some text here.", "Go now"];
async function open({ page, base }, files) {
  await openConstructor(page, base);
  await buildMaster(page);
  await dropPack(page, files);
  // «UCC на связи»: отвечает на create_templates и запоминает, что получила.
  await page.evaluate(() => {
    window.__ucc = [];
    const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
    (async () => {
      for (;;) {
        const { command } = await post("/api/relay/poll", { channel: "ucc", status: { env: "INT" } });
        if (!command) continue;
        window.__ucc.push(command);
        await post("/api/relay/result", { channel: "ucc", id: command.id, ok: true, result: { items: command.args.items.map((i) => i.name) } });
      }
    })();
  });
  await page.waitForTimeout(2500); // первая связь конструктора — через 1,5 с
}
const create = (page, body) => page.evaluate((b) => fetch("/api/agent/ucc-create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()), body);
const received = (page) => page.evaluate(() => window.__ucc.map((c) => ({ dryRun: c.args.dryRun, env: c.args.env, items: c.args.items.map((i) => ({ name: i.name, codes: i.locales.map((l) => l.code), subjects: i.locales.map((l) => l.subject), html: i.locales[0].html })) })));

export default {
  "мост UCC: план и одно письмо пакета с приставкой, все локали и темы": async (t) => {
    await open(t, readPack("batch-samples/system-5"));
    const plan = await create(t.page, { env: "int", only: ["welcome"], prefix: "retkit-test-", dryRun: true });
    assert.equal(plan.ok, true, plan.error);
    assert.equal(plan.result.blockers, undefined);
    const [got] = await received(t.page);
    assert.equal(got.dryRun, true);
    assert.equal(got.env, "int");
    assert.deepEqual(got.items.map((i) => i.name), ["retkit-test-welcome"]);
    assert.deepEqual(got.items[0].codes, ["en", "es", "pt"]);
    assert.ok(got.items[0].subjects.every(Boolean));
    assert.match(got.items[0].html, /Welcome aboard/i);
    assert.match(got.items[0].html, /afftrack=mail_welcome/);
  },

  "мост UCC: письмо без текста локали и опечатка в only не уходят": async (t) => {
    await open(t, readPack("batch-samples/extended").filter((f) => /account-blocked|kyc-approved/.test(f.path)));
    const typo = await create(t.page, { only: ["kyc-aproved"] });
    assert.equal(typo.ok, false);
    assert.match(typo.error, /в пакете нет писем: kyc-aproved/);
    const bad = await create(t.page, {});
    assert.equal(bad.ok, false);
    assert.match(bad.error, /account-blocked\/pt: нет текста для \$\{\{ batch\.block_03 \}\}\$/);
    assert.equal((await received(t.page)).length, 0, "до UCC ничего не дошло");
    const good = await create(t.page, { only: ["kyc-approved"] });
    assert.equal(good.ok, true, good.error);
  },

  "мост UCC: коды локалей UCC (zh → cn), две локали на одну — стоп": async (t) => {
    await open(t, pack({
      "a/en": txt("A", ...LETTER), "a/zh": txt("你好", "你好", "你好,", "这是一段文字。", "打开"),
      "b/en": txt("B", ...LETTER), "b/pt": txt("P", "Olá", "Olá,", "Um texto aqui.", "Abrir"), "b/pt_BR": txt("PB", "Oi", "Oi,", "Um texto aqui.", "Abrir"),
    }));
    assert.equal((await create(t.page, { only: ["a"] })).ok, true);
    assert.deepEqual((await received(t.page))[0].items[0].codes, ["en", "cn"]);
    const two = await create(t.page, { only: ["b"] });
    assert.match(two.error, /pt и pt_BR — одна локаль UCC «pt»/);
    const same = await create(t.page, { only: ["a", "b"], names: { a: "x", b: "x" }, dryRun: true });
    assert.match(same.result.blockers.join(), /под одним именем «x»/);
  },
};
