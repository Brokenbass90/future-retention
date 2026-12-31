// Окно «＋ Создать письма в UCC»: настройки на пачку, имена, план, запись, отказ и ошибки.
import assert from "node:assert/strict";
import { buildMaster, dropPack, openConstructor, readPack } from "../lib.mjs";

const OPTIONS = {
  env: "INT", brands: [{ id: 12, name: "1win" }, { id: 1, name: "IQ Option" }, { id: 2, name: "IQBroker" }],
  companies: [{ id: 5, name: "Goshawk", brand_id: 1 }, { id: 6, name: "IQBroker Europe", brand_id: 2 }],
  microservices: ["retention", "antifraud", "billing"], microserviceTitles: { retention: "Retention", antifraud: "Antifraud", billing: "Billing" },
  categories: [{ id: 3, name: "Product updates" }, { id: 1, name: "System" }], presets: [{ id: 42, name: "IQ preset", brand_id: 1 }], locales: ["en", "es", "pt"],
  sets: [{ like: 10, example: "loyalty.welcome", brand_id: 1, company_id: 5, microservice_name: "retention", email_category_id: 3, email_sender_id: 1, count: 4 },
    { like: 20, example: "fraud", brand_id: 2, company_id: 6, microservice_name: "antifraud", email_category_id: 1, email_sender_id: 8, count: 2 }],
};
/** Вкладка UCC понарошку: exists — письма, которые на стенде уже есть; old — расширение 0.28. */
async function open({ page, base }, { exists = {}, old = false, cancel = false, noService = false, files = readPack("batch-samples/system-5") } = {}) {
  await openConstructor(page, base);
  await buildMaster(page);
  await dropPack(page, files);
  await page.evaluate(({ OPTIONS, exists, old, cancel, noService }) => {
    window.__ucc = [];
    const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
    const answer = ({ tool, args }) => {
      if (old) throw new Error(`неизвестная команда ${tool}`);
      if (tool === "status") return { version: "0.31.0" };
      if (tool === "options") return args.only === "senders" ? { senders: String(args.brand_id) === "1" ? [{ id: 51, name: "adriana@iqoption.com" }, { id: 7, name: "adriana@iqoption.com" }, { id: 1, name: "noreply@iqoption.com · IQ Option" }] : [{ id: 8, name: "a@iqbroker.com" }, { id: 9, name: "b@iqbroker.com" }] } : OPTIONS;
      if (args.dryRun) return { dryRun: true, items: args.items.map((i) => ({ name: i.name, action: "", ...(noService ? {} : { microservice: i.params?.microservice_name }), ...(exists[i.name] || {}), locales: i.locales.map((l) => l.code), unknown: [] })) };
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
  }, { OPTIONS, exists, old, cancel, noService });
  await page.waitForTimeout(500);
  await page.click("#exportMenuBtn");
  await page.click("#uccCreateBtn");
}
const DLG = "#uccCreateDlg";
const sent = (page, dryRun) => page.evaluate((d) => window.__ucc.filter((c) => c.tool === "create_templates" && Boolean(c.args.dryRun) === d).map((c) => c.args), dryRun);
const check = async (page) => { await page.click(`${DLG} [data-a=check]`); await page.waitForFunction(() => !/Собираю|Сверяю/.test(document.querySelector("#uccCreateDlg [data-status]")?.textContent || "Собираю"), null, { timeout: 60_000 }); };

/** Открыть список, найти поиском и выбрать Enter-ом. */
async function pick(page, combo, query) {
  await page.click(`${DLG} [data-combo="${combo}"]`);
  await page.fill(`${DLG} .pop input`, query);
  await page.press(`${DLG} .pop input`, "Enter");
}
const shown = (page, combo) => page.textContent(`${DLG} [data-combo="${combo}"]`);
const list = async (page, combo) => { await page.click(`${DLG} [data-combo="${combo}"]`); const out = await page.$$eval(`${DLG} .pop [role=option]`, (o) => o.map((x) => x.textContent)); await page.press(`${DLG} .pop input`, "Escape"); return out; };
const ready = (page) => page.waitForFunction(() => /noreply@iqoption/.test(document.querySelector('#uccCreateDlg [data-combo="email_sender_id"]')?.textContent || ""));

export default {
  "окно UCC: по умолчанию IQ Option и noreply@iqoption.com, осталось выбрать микросервис": async (t) => {
    const { page } = t;
    await open(t);
    await ready(page);
    assert.equal(await shown(page, "brand_id"), "IQ Option");
    assert.equal((await list(page, "brand_id"))[0], "IQ Option");
    assert.deepEqual(await list(page, "email_sender_id"), ["noreply@iqoption.com · IQ Option", "adriana@iqoption.com · #51", "adriana@iqoption.com · #7"]);
    assert.equal(await page.textContent(`${DLG} [data-status]`), "Выберите: Microservice");
    assert.doesNotMatch(await page.textContent(DLG), /Preset|Status|Начало имени/);
    assert.equal(await page.isVisible(DLG), true, "Esc закрывает список, а не окно");
  },

  "окно UCC: 2 письма в один микросервис, остальные в другой; имя вручную → план → создано": async (t) => {
    const { page } = t;
    await open(t);
    await ready(page);
    await pick(page, "microservice_name", "reten");
    await page.click(`${DLG} [data-pick="1"]`);
    await page.click(`${DLG} [data-pick="2"]`);
    if (process.env.E2E_SHOT) await page.screenshot({ path: process.env.E2E_SHOT });
    await pick(page, "service:bulk", "fraud anti");
    assert.equal(await shown(page, "service:1"), "Antifraud");
    assert.equal(await shown(page, "service:3"), "Retention");
    await pick(page, "service:3", "billing");
    await page.fill(`${DLG} [data-name="4"]`, "my-own-name");
    await page.click(`${DLG} [data-toggle="0"]`);
    assert.equal(await page.$(`${DLG} [data-a=create]`), null, "без проверки не создаём");
    await check(page);
    assert.equal((await sent(page, false)).length, 0, "проверка ничего не пишет");
    if (process.env.E2E_SHOT) await page.screenshot({ path: process.env.E2E_SHOT.replace(".png", "-plan.png") });
    await page.click(`${DLG} [data-a=create]`);
    await page.waitForSelector(`${DLG} >> text=Готово: 4 из 4`, { timeout: 30_000 });
    const [real] = await sent(page, false);
    assert.equal(real.env, "int");
    assert.deepEqual(real.items.map((i) => [i.name, i.params.microservice_name]), [["email-confirmed", "antifraud"], ["password-changed", "antifraud"], ["welcome", "billing"], ["my-own-name", "retention"]]);
    assert.ok(real.items.every((i) => i.locales.length === 3 && i.locales.every((l) => l.subject && l.html)));
    assert.deepEqual(real.params, { brand_id: 1, company_id: null, microservice_name: "retention", email_category_id: 1, email_sender_id: 1, preset_id: null });
  },

  "окно UCC: бренд меняет компании и отправителя; правка после проверки требует новой": async (t) => {
    const { page } = t;
    await open(t);
    await ready(page);
    await pick(page, "company_id", "gosh");
    await pick(page, "brand_id", "iqbroker");
    assert.deepEqual(await list(page, "company_id"), ["без компании", "IQBroker Europe"]);
    assert.equal(await shown(page, "company_id"), "без компании");
    await page.waitForFunction(() => /a@iqbroker/.test(document.querySelector('#uccCreateDlg [data-combo="email_sender_id"]').textContent), null, { timeout: 5000 });
    await pick(page, "microservice_name", "antifraud");
    await check(page);
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), false);
    await page.fill(`${DLG} [data-name="0"]`, "other");
    assert.equal(await page.$(`${DLG} [data-a=create]`), null, "после правки — снова проверка");
    await page.fill(`${DLG} [data-name="1"]`, "other");
    assert.match(await page.textContent(`${DLG} [data-status]`), /разные имена/);
  },

  "окно UCC: письмо Ready с тем же именем — только с отдельной галочкой; отказ в UCC": async (t) => {
    const { page } = t;
    await open(t, { exists: { welcome: { id: 15831, status: "Ready", url: "https://ucc.int.iqoption.com/email-templates/15831/edit" } }, cancel: true });
    await ready(page);
    await pick(page, "microservice_name", "retention");
    await check(page);
    assert.match(await page.textContent(DLG), /Уже есть: #15831 Ready/);
    assert.equal(await page.isDisabled(`${DLG} [data-a=create]`), true);
    await page.check(`${DLG} [data-ready]`);
    await page.click(`${DLG} [data-a=create]`);
    await page.waitForSelector(`${DLG} >> text=В UCC ничего не изменилось`);
  },

  "окно UCC: письмо с ошибкой не держит остальные — «Убрать письма с ошибками»": async (t) => {
    const { page } = t;
    await open(t, { files: readPack("batch-samples/extended").filter((f) => /account-blocked|bonus-gift|kyc-approved/.test(f.path)) });
    await ready(page);
    await pick(page, "microservice_name", "retention");
    await check(page);
    assert.match(await page.textContent(DLG), /account-blocked\/pt: нет текста/);
    await page.click(`${DLG} [data-a=drop]`);
    await page.click(`${DLG} [data-a=create]`);
    await page.waitForSelector(`${DLG} >> text=Готово: 2 из 2`, { timeout: 30_000 });
    assert.deepEqual((await sent(page, false))[0].items.map((i) => i.name), ["bonus-gift", "kyc-approved"]);
    await page.click(`${DLG} footer [data-a=close]`);
    assert.equal(await page.$(DLG), null);
  },

  "окно UCC: 0.30 не умеет микросервис письма — не создаём": async (t) => {
    const { page } = t;
    await open(t, { noService: true });
    await ready(page);
    await pick(page, "microservice_name", "retention");
    await page.click(`${DLG} [data-a=check]`);
    await page.waitForSelector(`${DLG} >> text=нужна версия 0.32.0`, { timeout: 60_000 });
    assert.equal(await page.$(`${DLG} [data-a=create]`), null);
  },

  "окно UCC: старое расширение — ссылка на обновление": async (t) => {
    await open(t, { old: true });
    await t.page.waitForSelector(`${DLG} a[href$="retkit-ucc-export.user.js"]`);
    assert.match(await t.page.textContent(DLG), /нужна версия 0\.32\.0/);
  },
};
