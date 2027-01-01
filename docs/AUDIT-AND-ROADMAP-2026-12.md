# Полный аудит, QA-план и решения — декабрь 2026

> **Ветки:** работа ведётся локально в `work/stabilize` (без пуша в `origin/main` и `heroku/main`).  
> `retantion-future`: база `8a04102` (`codex/email-studio-release-gates`).  
> `retkit/retkit-moengage`: база `66cf770` (`polish/v0.7`, `0.13.11` / UCC Export `0.28.2`).

---

## 1. Принятые решения

1. **`<input type="color">` в конструкторе (`public/constructor.js:2396`):** оставляем (опциональный пикер внутри HEX-палитры). Тест `scripts/test-constructor-tree-policy.mjs:370` обновлён.
2. **`test-figma-plugin-intake.mjs` (`iqbr-section-header`):** пока не меняем — зафиксирован diff (см. раздел 4) для ручного решения.
3. **Незакоммиченные локали и `mail-rfm-311` в `retantion-future`:** рабочие файлы пользователя, **не трогаем** и не включаем в коммиты.
4. **UCC:** остаётся **read-only**. Новые письма идут `Studio → MoEngage`; запись в UCC не планируем (риск для продакшна).
5. **Классический UI (`public/index.html` / `app.js`):** уточнить у команды. Если не используют — убрать из меню, файлы удалить позже.

---

## 2. Единое подключение MCP и замкнутый цикл

Одна подписанная ссылка `https://<домен>/mcp/<ключ>` (Streamable HTTP в `src/routes/mcp-http.js`) или локальный `stdio` (`mcp/retkit-mcp-server.mjs`) объединяет **все 3 продукта**:
- **Future Retention Studio:** 46 встроенных `registerTool(...)` + динамические инструменты из `/api/agent/tools`.
- **RetKit for MoEngage:** канал `moengage`.
- **RetKit UCC Export:** канал `ucc` (read-only).

### Тонкие места
- У `native-bridge.user.js` стоит `@grant none`, поэтому прямой long-poll (`/mcp/<ключ>/relay/poll|result`) для **обоих** каналов (`ucc` и `moengage`) живёт внутри `retkit-ucc-export.user.js`.
- Origin'ы студии частично захардкожены (`retention-tool-kit*.herokuapp.com` и `localhost|127.0.0.1:3000`).
- `ucc_status` и `ucc_import` уже есть в `agent-relay.js`, но **не проброшены** в `RELAY_TOOLS` (`src/routes/relay-routes.js`) и `retkit-mcp-server.mjs`.
- В MCP отсутствуют: `figma_*` (например `figma_inbox`), `Subject`/`Preheader`/`Sender`/`Doctor` в MoEngage, Mailgun Inspect (`inbox_*`).
- `retkit_placeholderize_html` — алиас к `retkit_place_placeholders`.

---

## 3. QA-система (главный приоритет)

1. **Реальные слепки DOM MoEngage (`retkit-moengage/tests/fixtures/moengage/`):**
   - кампания с локалями;
   - Flow без локалей;
   - окно «+ Locale»;
   - RetKit открыт и закрыт.
   > Важно: кнопка `Diagnostics → Snapshot screen` сохраняет обезличенную карту элементов и запросов (`function-map.js`), но без сырого HTML-дерева. Для DOM-тестов переключения локалей и переноса нужны ещё и обезличенные HTML-фрагменты контейнеров (вкладки локалей, модалка `+ Locale`, обёртка RetKit).
2. **Живой smoke-тест `moengage_selftest` (read-only):** одна тестовая кампания (sandbox) в MoEngage. Проходит по всем локалям, меряет время, ничего не пишет.
3. **Ворота релиза:** пуш в `main` — только если прошли автотесты, слепки и smoke на sandbox.
4. **Локальная проверка:** `make-dev-loader.mjs` для загрузки сырой сборки RetKit из папки без пуша.
5. **Скиллы (в плане):**
   - `retkit-release` (сборка → тесты → версия → коммит → команды пуша → ссылки переустановки);
   - `retkit-live-check` (проверка UCC/MoEngage через MCP и запреты: UCC read-only, не нажимать `Set as Ready`, не сохранять кампанию).

---

## 4. Выполненный P0-шаг и diff `test-figma-plugin-intake.mjs`

### Что уже починено и проверено (локально, ветки `work/stabilize`)
- **Ускорен `tests/test-ucc-bridge.mjs` в `retkit-moengage`** (был не «hang», а ~2.5–3 мин из-за реальных `wait(...)` и неотменённого `180s` таймера `addLocales` в `Promise.race`):
  - добавлен `fastTimeout` в тестовом sandbox (короткие задержки → `0ms`, защитные таймеры ≥ 10 с остаются реальными и получают `.unref()`, чтобы не держать процесс открытым).
  - Прод-код **не тронут**, ни один ассерт не ослаблен.
  - Время `test-ucc-bridge.mjs`: **2.49 с**.
  - Полный `npm run check` в `retkit-moengage`: **`81/81` + `30/30` bridge tests за 19.5 с**.
- **Синхронизирован `public/click-to-source.js`** (`v0.7.3` → `v0.13.11`).
- **Обновлён `scripts/test-constructor-tree-policy.mjs:370`** под `<input type="color" data-email-color-wheel=...>`.
  - Полный `npm run test:constructor-tree` (все 7 скриптов): **100% зелёный**.

### Справка по `test-figma-plugin-intake.mjs` (3 FAIL, 5 pass)

| Проверка | Ожидал тест | Выдаёт сейчас |
|---|---|---|
| `plan` (массив `id` блоков) | `["iq-combo-hero-bgr", "iq-combo-steps-promocode"]` | `["iqbr-section-header", "iq-combo-hero-scene", "iq-combo-steps-promocode"]` |
| `header` section status | `"no-canonical-block"` (legacy header запрещён) | смаппился в `"iqbr-section-header"` |
| `hero heading` | на `iq-combo-hero-bgr` (`slots.title_text`) | вместо него выбран `iq-combo-hero-scene` |

Запрос-фикстура использует тёмный фон `bgColor: "#0D1117"`, что совпадает с темой `IQ Broker` — отсюда `iqbr-section-header`. Нужно решить: должен ли планировщик игнорировать brand-specific `iqbr-*` для brand-neutral входа или тест устарел после обновления каталога.

---

## 5. Следующие шаги (по порядку)

1. Снять 4 реальных слепка MoEngage по чеклисту `retkit-moengage/tests/fixtures/moengage/README.md`.
2. Написать тесты переключения локалей и переноса поверх этих слепков.
3. Реализовать read-only `moengage_selftest` (остаётся на стороне переключения локалей/связи).
4. Оформить скиллы `retkit-release` и `retkit-live-check`.
5. Пробросить `ucc_status` / `ucc_import` (с `apply: false` по умолчанию), `Subject/Preheader/Sender/Doctor` и `figma_inbox` в MCP.
6. Решить судьбу `test-figma-plugin-intake.mjs`, осиротевших `src/batch.js` / `src/figma-contract.js` и классического UI.

---

## 6. Распределение зон работы

- **Antigravity:** тексты и надписи, документация, скорость тестов, сбор/оформление фикстур и тестов по слепкам DOM, проверка паритета модулей.
- **Второй агент / владелец:** переключение локалей, перенос UCC → MoEngage, связь (relay/MCP), `moengage_selftest`, релизы в `main` / `heroku/main`.
