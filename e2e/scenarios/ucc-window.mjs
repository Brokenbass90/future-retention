// Окно «＋ Создать письма в UCC»: настройки на пачку, имена, план, запись, отказ и ошибки.
import assert from "node:assert/strict";
import { buildMaster, dropPack, openConstructor, readPack } from "../lib.mjs";

const OPTIONS = {
  env: "INT", brands: [{ id: 1, name: "IQ Option" }, { id: 2, name: "IQBroker" }],
  companies: [{ id: 5, name: "Goshawk", brand_id: 1 }, { id: 6, name: "IQBroker Europe", brand_id: 2 }],
  microservices: ["retention", "antifraud"], microserviceTitles: { retention: "Retention", antifraud: "Antifraud" },
  categories: [{ id: 3, name: "System" }], presets: [{ id: 42, name: "IQ preset", brand_id: 1 }], locales: ["en", "es", "pt"],
  sets: [{ like: 10, example: "loyalty.welcome", brand_id: 1, company_id: 5, microservice_name: "retention", email_category_id: 3, email_sender_id: 7, count: 4 }],
};
/** Вкладка UCC понарошку: exists — письма, которые на стенде уже есть; old — расширение 0.28. */
async function open({ page, base }, { exists = {}, old = false, cancel = false } = {}) {
  await openConstructor(page, base);
  await buildMaster(page);
  await dropPack(page, readPack("batch-samples/system-5"));
  await page.evaluate(({ OPTIONS, exists, old, cancel }) => {
    window.__ucc = [];
    const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
    const answer = ({ tool, args }) => {
      if (old) throw new Error(`неизвестная команда ${tool}`);
      if (tool === "options") return args.only === "senders" ? { senders: String(args.brand_id) === "1" ? [{ id: 7, name: "noreply@iqoption.com" }] : [{ id: 8, name: "a@iqbroker.com" }, { id: 9, name: "b@iqbroker.com" }] } : OPTIONS;
      if (args.dryRun) return { dryRun: true, items: args.items.map((i) => ({ name: i.name, action: "", ...(exists[i.name] || {}), locales: i.locales.map((l) => l.code), unknown: [] })) };
      if (cancel) return { cancelled: true };
      return { results: args.items.map((i, n) => ({ name: i.name, id: 900 + n, url: "https://ucc.int.iqoption.com/email-templates/900/edit", created: true, status: "Draft", ok: i.locales.map((l) => l.code), failed: [], skipped: [], warn: [] })) };
    };
    (async () => {
      for (;;) {
        const { command } = await post("/api/relay/poll", { channel: "ucc", status: { env: "INT" } });
        if (!command) continue;
        window.__ucc.push(command);
        try { await post("/api/relay/result", { channel: "ucc", id: command.id, ok: true, result: answer(command) }); }
        catch (error) { await post("/api/relay/result", { channel: "ucc", id: command.id, ok: false, error: error.message }); }
      }
    })();
  }, { OPTIONS, exists, old, cancel });
  await page.waitForTimeout(500);
  await page.click("#exportMenuBtn");
  await page.click("#uccCreateBtn");
}
const DLG = "#uccCreateDlg";
const sent = (page, dryRun) => page.evaluate((d) => window.__ucc.filter((c) => c.tool === "create_templates" && Boolean(c.args.dryRun) === d).map((c) => c.args), dryRun);
const check = async (page) => { await page.click(`${DLG} [data-a=check]`); await page.waitForFunction(() => !/Собираю|Сверяю/.test(document.querySelector("#uccCreateDlg [data-status]")?.textContent || "Собираю"), null, { timeout: 60_000 }); };

export default {
  "окно UCC: пачка с именами и настройками → план → создано": async (t) => {
    const { page } = t;
    await open(t);
    await page.selectOption(`${DLG} [data-like]`, "10");
    await page.waitForFunction(() => document.querySelector("#uccCreateDlg [data-p=email_sender_id]")?.value === "7");
    await page.fill(`${DLG} [data-n=prefix]`, "retkit-test.");
    await page.selectOption(`${DLG} [data-n=sep]`, "_");
    assert.equal(await page.inputValue(`${DLG} [data-name="0"]`), "retkit-test.deposit_received");
    await page.fill(`${DLG} [data-name="4"]`, "my-own-name");
    await page.uncheck(`${DLG} [data-on="1"]`);
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), true, "без проверки не создаём");
    await check(page);
    assert.equal((await sent(page, false)).length, 0, "проверка ничего не пишет");
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), false);
    if (process.env.E2E_SHOT) await page.screenshot({ path: process.env.E2E_SHOT });
    await page.click(`${DLG} [data-a=create]`);
    await page.waitForSelector(`${DLG} >> text=Готово: 4 из 4`, { timeout: 30_000 });
    const [real] = await sent(page, false);
    assert.equal(real.env, "int");
    assert.deepEqual(real.items.map((i) => i.name), ["retkit-test.deposit_received", "retkit-test.password_changed", "retkit-test.welcome", "my-own-name"]);
    assert.ok(real.items.every((i) => i.locales.length === 3 && i.locales.every((l) => l.subject && l.html)));
    assert.deepEqual({ ...real.params, email_sender_id: Number(real.params.email_sender_id) }, { brand_id: 1, company_id: 5, microservice_name: "retention", email_category_id: 3, email_sender_id: 7, preset_id: null });
  },

  "окно UCC: бренд меняет компании и отправителей; правка после проверки требует новой": async (t) => {
    const { page } = t;
    await open(t);
    await page.selectOption(`${DLG} [data-p=brand_id]`, "2");
    const companies = await page.$$eval(`${DLG} [data-p=company_id] option`, (o) => o.map((x) => x.textContent));
    assert.deepEqual(companies, ["без компании", "IQBroker Europe"]);
    await page.waitForFunction(() => document.querySelectorAll("#uccCreateDlg [data-p=email_sender_id] option").length === 3);
    assert.match(await page.textContent(`${DLG} [data-status]`), /Microservice, Отправитель/);
    await page.selectOption(`${DLG} [data-p=email_sender_id]`, "9");
    await page.selectOption(`${DLG} [data-p=microservice_name]`, "antifraud");
    await check(page);
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), false);
    await page.fill(`${DLG} [data-name="0"]`, "other");
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), true);
    await page.fill(`${DLG} [data-name="1"]`, "other");
    assert.match(await page.textContent(`${DLG} [data-status]`), /разные имена/);
  },

  "окно UCC: письмо Ready с тем же именем — только с отдельной галочкой; отказ в UCC": async (t) => {
    const { page } = t;
    await open(t, { exists: { welcome: { id: 15831, status: "Ready", url: "https://ucc.int.iqoption.com/email-templates/15831/edit" } }, cancel: true });
    await page.selectOption(`${DLG} [data-like]`, "10");
    await page.waitForFunction(() => document.querySelector("#uccCreateDlg [data-p=email_sender_id]")?.value === "7");
    await check(page);
    assert.match(await page.textContent(DLG), /Уже есть: #15831 Ready/);
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), true);
    await page.check(`${DLG} [data-ready]`);
    await page.click(`${DLG} [data-a=create]`);
    await page.waitForSelector(`${DLG} >> text=В UCC ничего не изменилось`);
  },

  "окно UCC: старое расширение — ссылка на обновление": async (t) => {
    await open(t, { old: true });
    await t.page.waitForSelector(`${DLG} a[href$="retkit-ucc-export.user.js"]`);
    assert.match(await t.page.textContent(DLG), /нужна версия 0\.30\.0/);
  },
};
