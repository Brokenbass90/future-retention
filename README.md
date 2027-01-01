# Future Retention Studio

Локальная и облачная (Heroku) студия для сборки, локализации и проверки email-кампаний вокруг `email-base`. Часть общей экосистемы **RetKit**: студия ↔ [RetKit for MoEngage](../retkit/retkit-moengage) ↔ **RetKit UCC Export** ↔ свой AI-агент по **MCP**.

## Что умеет сейчас

- **Код / Workbench** (`/workbench.html`): работа с исходниками `email-base` (Pug + Stylus → HTML), вкладки локалей, подсветка плейсхолдеров `${{ ns.block_NN }}$`, клик в превью → исходник (`click-to-source`), поиск/замена по локалям, конвенции локалей (`src/locale-conventions.js`), `locale-lint`, авто-RTL (`ar`/`he`/`fa`/`ur`), вес письма (предупреждение ≥ 90 КБ, красный ≥ 102 КБ для Gmail), preflight перед выгрузкой.
- **Конструктор** (`/constructor.html`): трёхуровневая сборка (`outer` → `section` → `inner`) из каталога блоков (`data/block-library`, `data/block-catalog.json`), переключение брендов и тем (`data/brands.json`: `X_IQ`, `X_IQBroker`, служебные `X_System`, `X_assembled`, `X_preview`), генерация превью блоков, сохранение в `email-base` и переход в «Код».
- **Инбокс-тесты (Mailgun Inspect)**: окно проверки рендера в почтовых клиентах внутри студии (`src/inbox-test.js`, `public/inbox-test.js`, `src/routes/inbox-routes.js`), с поддержкой личного API-ключа или входа через расширение UCC Export.
- **Figma intake**: вставка ссылки / буфера (`POST /api/figma/paste`), локальный плагин `figma-plugin/` (`POST /api/figma/import`, `GET /api/figma/inbox`, `GET /api/figma/plugin`) и REST API (`inspect`, `browse`, `export-images` при наличии `FIGMA_API_TOKEN`).
- **Свой AI-агент по MCP** (`mcp/retkit-mcp-server.mjs`, `src/routes/mcp-http.js`): единое подключение (Claude / Codex) для студии (конструктор + код), **RetKit for MoEngage** и **RetKit UCC Export** через личную подписанную ссылку `/mcp/<ключ>` (Streamable HTTP) или локальный `stdio`.
- **Прямой relay для расширений** (`src/relay.js`, `src/routes/mcp-http.js`): расширения опрашивают `POST /mcp/<ключ>/relay/poll` и отправляют ответы в `/relay/result` по каналам `moengage` и `ucc` без отдельного окна связи (`relay.html` остаётся как legacy-канал).
- **Раздача расширений**: студия отдаёт сборки `retkit-moengage.user.js` и `retkit-ucc-export.user.js` через `/api/inbox/extension/*`.
- **Классический Studio UI** (`/index.html`): более ранний chat-centric интерфейс (сохранён для совместимости и вспомогательных сценариев).

## Быстрый старт

Требуется **Node.js 22.x** и **npm 10.x**.

```bash
cp .env.example .env
# при необходимости заполнить переменные (OPENAI_API_KEY, FIGMA_API_TOKEN, MAILGUN_API_KEY и др.)
npm start
```

Основные адреса:
- Конструктор: `http://localhost:3000/constructor.html`
- Код / Workbench: `http://localhost:3000/workbench.html`
- Классический UI: `http://localhost:3000/`

Про продакшен на Heroku, Basic Auth и ограничения ephemeral filesystem см. [`docs/HEROKU-DEPLOYMENT.md`](docs/HEROKU-DEPLOYMENT.md).

## Подключение AI-агента (MCP)

Подробная инструкция и список инструментов — в [`mcp/README.md`](mcp/README.md).

- **Основной способ (рекомендуется):** открыть студию → «Свой агент» → скопировать личную ссылку `https://<домен>/mcp/<ключ>` и добавить в Claude / Codex как Streamable HTTP MCP-сервер. Та же ссылка автоматически подхватывается расширением `RetKit UCC Export` для прямой связи с UCC и MoEngage.
- **Локальный способ (`stdio`):** запустить `mcp/retkit-mcp-server.mjs` с `STUDIO_URL=http://127.0.0.1:3000`.

## Основные переменные окружения

Полный перечень — в [`.env.example`](.env.example). Ключевые:
- `OPENAI_API_KEY` — live AI внутри студии (без него студия работает, а свой агент по MCP использует вашу собственную подписку).
- `FIGMA_API_TOKEN` — server-side чтение Figma API и экспорт картинок (для корпоративных файлов надёжнее локальный плагин `figma-plugin/`).
- `FIGMA_IMPORT_SECRET` — защита `POST /api/figma/import`.
- `MAILGUN_API_KEY`, `MAILGUN_REGION`, `INBOX_TEST_DAILY_LIMIT`, `INBOX_TEST_MOCK` — инбокс-тесты через Mailgun Inspect.
- `APP_AUTH_USER`, `APP_AUTH_PASSWORD` — Basic Auth на Heroku (ручка `/mcp/<ключ>` проходит по подписи ключа).

## Проверки и команды

```bash
npm test                  # основной набор тестов (автозапуск scripts/test-*.mjs + audit:ui)
npm run test:mcp          # сквозная проверка MCP-сервера
npm run test:blocks       # проверка каталога и библиотеки блоков
npm run test:constructor-tree
npm run test:request-limits
npm run audit:ui          # проверка мёртвых/дублирующихся контролов в UI
npm run visual            # визуальный gate превью
npm run build:mail        # сборка письма из email-base
npm run watch:mail        # watch-сборка писем
npm run mcp               # запуск stdio MCP-сервера напрямую
```

## Структура проекта

- [`server.js`](server.js) — HTTP-сервер, bootstrap, AI orchestration и bridge к `email-base` (часть роутов уже вынесена в `src/routes/`).
- [`src/`](src) — доменные модули (блоки, сборка, транзакции, локали, RTL, Figma intake, inbox tests, relay, бренды).
- [`src/routes/`](src/routes) — выделенные HTTP-роуты (`agent`, `mcp-http`, `mcp-routes`, `relay`, `inbox`, `figma`, `source`, `asset`, `brand`, `workspace`, `locale-tools`, `shot`, `history`).
- [`public/`](public) — фронтенд (`constructor.*`, `workbench.*`, `index.html`/`app.js`, `inbox-test.js`, `locale-lint.js`, `replace-across.js`, `click-to-source.js`).
- [`mcp/`](mcp) — MCP-сервер (`retkit-mcp-server.mjs`), гайд (`studio-guide.md`) и документация.
- [`email-base/`](email-base) — база писем по брендам и общие словари локалей (`vendor/data/<locale>/*.json`).
- [`data/`](data) — каталог блоков, библиотека, бренды, превью, реестр стилей и SQLite БД студии.
- [`figma-plugin/`](figma-plugin) — плагин Figma для отправки фреймов напрямую в студию.
- [`scripts/`](scripts) — тесты, аудиты, рендер превью, утилиты сборки и миграции.
- [`docs/`](docs) — архитектурные планы, конвенции ([`PROJECT-RULES.md`](docs/PROJECT-RULES.md)), деплой и handoff-заметки.

## Связанные компоненты и доки

- [`docs/PROJECT-RULES.md`](docs/PROJECT-RULES.md) — правила токенов и плейсхолдеров (единый источник правды).
- [`docs/HEROKU-DEPLOYMENT.md`](docs/HEROKU-DEPLOYMENT.md) — деплой и переменные окружения Heroku.
- [`mcp/README.md`](mcp/README.md) — подключение MCP и список инструментов для студии, MoEngage и UCC.
- Соседний репозиторий `retkit/retkit-moengage` — userscript-расширения **RetKit for MoEngage** и **RetKit UCC Export**, плюс опциональный локальный AI bridge.
