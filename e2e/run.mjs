// npm run e2e            — все сценарии
// npm run e2e -- пакет   — только сценарии, в имени которых есть «пакет»
// E2E_VERBOSE=1          — лог сервера студии
// Поднимает КОПИЮ студии во временной папке на свободном порту и гоняет её в
// настоящем браузере. Рабочая база писем не меняется, порт 3001 не трогаем.
import { readdirSync } from "node:fs";
import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launchBrowser, newPage, startStudio } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const filter = (process.argv[2] || "").toLowerCase();
const scenarios = [];
for (const file of readdirSync(path.join(here, "scenarios")).filter((f) => f.endsWith(".mjs")).sort()) {
  const { default: list } = await import(pathToFileURL(path.join(here, "scenarios", file)).href);
  for (const [name, run] of Object.entries(list)) if (!filter || `${file} ${name}`.toLowerCase().includes(filter)) scenarios.push({ file, name, run });
}
if (!scenarios.length) { console.error(`Нет сценариев по «${filter}»`); process.exit(1); }

const shots = path.join(os.tmpdir(), "retkit-e2e-failures");
const studio = await startStudio({ verbose: Boolean(process.env.E2E_VERBOSE) });
const browser = await launchBrowser();
const failed = [];
try {
  for (const { file, name, run } of scenarios) {
    const page = await newPage(browser);
    const started = Date.now();
    try {
      let timer;
      await Promise.race([
        run({ page, base: studio.base, dir: studio.dir }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("дольше 150 с")), 150_000); }),
      ]).finally(() => clearTimeout(timer));
      if (page.errors.length) throw new Error(`ошибки JS на странице: ${page.errors.join(" | ")}`);
      console.log(`PASS  ${name} (${((Date.now() - started) / 1000).toFixed(1)} с)`);
    } catch (error) {
      failed.push(name);
      mkdirSync(shots, { recursive: true });
      const shot = path.join(shots, `${file.replace(".mjs", "")}-${failed.length}.png`);
      await page.screenshot({ path: shot }).catch(() => {});
      console.log(`FAIL  ${name}\n      ${String(error.message).split("\n").slice(0, 14).join("\n      ")}\n      снимок: ${shot}`);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
  await studio.stop();
}
console.log(`\n${scenarios.length - failed.length}/${scenarios.length} PASS`);
process.exit(failed.length ? 1 : 0);
