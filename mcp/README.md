# RetKit MCP — студия, MoEngage и UCC под одним подключением

Пользователь приносит свою модель (Claude / Codex со своей подпиской), а студия отдаёт ей инструменты. **Владелец студии не платит за генерацию ничего** — ключей моделей внутри MCP-сервера нет.

Одна ссылка `/mcp/<ключ>` объединяет **три продукта**:
1. **Future Retention Studio** — конструктор писем, вкладка «Код» (исходники, локали, плейсхолдеры, сборка, `locale-lint`).
2. **RetKit for MoEngage** — чтение/запись HTML, переключение локалей, поиск/подготовка замен, валидатор и `locale-lint` прямо во вкладке MoEngage.
3. **RetKit UCC Export** — чтение шаблонов/пресетов UCC, проверка плейсхолдеров и симуляция текста (только чтение).

> Важно: прямая связь расширений со студией (`POST /mcp/<ключ>/relay/poll|result`) работает через userscript **RetKit UCC Export** (у него есть нужные права Tampermonkey `GM_xmlhttpRequest` / `@connect` для **обоих** каналов: `ucc` и `moengage`).

## Подключение

### 1. По личной ссылке (основной способ — Streamable HTTP)

1. Откройте студию в браузере → кнопка «Свой агент».
2. Скопируйте личную ссылку вида `https://<домен>/mcp/<ключ>` (подпись привязана к вашему браузеру).
3. Добавьте её в Claude («Добавить свой коннектор») или Codex («Add server» → Streamable HTTP).
4. Ссылка проходит до Basic Auth студии — пароль вводить не нужно. Расширение `RetKit UCC Export` автоматически запоминает эту ссылку при открытии студии.

Сервер в HTTP-режиме stateless (`src/routes/mcp-http.js`): на каждый запрос собирается заново, поэтому переживает рестарты Heroku.

### 2. Локально через `stdio` (Claude Desktop / Claude Code)

Студия должна быть запущена (`npm start`).

```json
{
  "mcpServers": {
    "retkit": {
      "command": "node",
      "args": ["/полный/путь/к/retantion-future/mcp/retkit-mcp-server.mjs"],
      "env": {
        "STUDIO_URL": "http://127.0.0.1:3000"
      }
    }
  }
}
```

Если студия закрыта Basic Auth (например, на Heroku), добавьте `STUDIO_USER` и `STUDIO_PASSWORD` в `env`. Пароль хранится только в локальном конфиге MCP-клиента.

## Основные группы инструментов

Список формируется из встроенных обёрток в `retkit-mcp-server.mjs` плюс динамических инструментов студии (`/api/agent/tools`):

| Группа | Инструменты | Назначение |
|---|---|---|
| **Студия: состояние и навигация** | `retkit_studio_status`, `retkit_studio_guide`, `retkit_open_studio`, `retkit_open_mail`, `retkit_studio_control`, `retkit_job` | статус вкладок, инструкции, открытие писем, reload/reset, ожидание долгих задач (>25 с) |
| **Конструктор и блоки** | `retkit_list_blocks`, `retkit_get_block`, `retkit_block_preview`, `retkit_block_source`, `retkit_create_block`, `retkit_update_block`, `retkit_compose_preview`, `retkit_render_mail`, `retkit_read_canvas`, `retkit_canvas_batch`, `retkit_canvas_images` | работа с каталогом блоков, сборка дерева, пакетные правки холста и аудит недостающих картинок |
| **База писем, код и локали** | `retkit_list_mails`, `retkit_save_mail`, `retkit_list_code`, `retkit_read_code`, `retkit_find_in_code`, `retkit_email_texts`, `retkit_place_placeholders`, `retkit_build_mail`, `retkit_call` (+ динамические `retkit_*`) | чтение/поиск исходников, расстановка `${{ NS.block_NN }}$`, сборка и `localeLint` |
| **Черновики и история** | `retkit_open_draft`, `retkit_list_drafts`, `retkit_publish_draft`, `retkit_discard_draft`, `retkit_mail_history` | безопасная работа через черновики с публикацией после подтверждения |
| **MoEngage** (канал `moengage`) | `moengage_status`, `moengage_read_email`, `moengage_write_email`, `moengage_switch_locale`, `moengage_find_across_locales`, `moengage_lint_locales`, `moengage_validator` | чтение/запись (с проверкой `based_on_hash`), локали, проверки вёрстки и переводов; сохранение кампании делает человек |
| **UCC** (канал `ucc`, read-only) | `ucc_status`, `ucc_list_templates`, `ucc_read_email`, `ucc_check_placeholders`, `ucc_preview_text`, `ucc_open_check` | поиск и чтение писем/пресетов UCC, проверка плейсхолдеров и симуляция подстановки |

> Примечание: инструменты **Figma**, **инбокс-тестов (Mailgun Inspect)** и **запуска переноса UCC → MoEngage** (`ucc_import`) пока **не выведены** в MCP-сервер (см. состояние в `src/routes/relay-routes.js` и `mcp/retkit-mcp-server.mjs`). `retkit_placeholderize_html` является алиасом к `retkit_place_placeholders`.

## Проверка

```bash
npm run test:mcp
```

Поднимает студию в демо-режиме, подключается настоящим MCP-клиентом и проверяет каталог, слоты, сборку, инструкции, черновики, инструменты `ucc_*` и понятную ошибку в оффлайне.
