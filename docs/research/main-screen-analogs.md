# Разведка аналогов основного экрана (GitHub, 2026-12-26)

Основание: команда владельца 2026-12-26 («изучить аналоги на гитхаб и
предложить вариант со всеми меню и полями для полноценной работы»). Метод:
GitHub API (contents) — фактическая структура фронтенда аналогов на дату
разведки, не маркетинг. Все списки ниже — имена каталогов/файлов из репозиториев.

## Факты по аналогам

### Flowise (FlowiseAI/Flowise, `packages/ui/src/views`)
31 раздел: `account, agentexecutions, agentflows, agentflowsv2, apikey,
assistants, auth, canvas, chatbot, chatflows, chatmessage, credentials,
datasets, docstore, evaluations, evaluators, files, marketplaces,
organization, roles, schedule, serverlogs, settings, tools, users, variables,
vectorstore, webhooklistener, workspace`.
Ключевое: редактор (`canvas`) отделён от ИСТОРИИ ИСПОЛНЕНИЙ
(`agentexecutions`, `serverlogs`), РЕСУРСОВ (`tools`, `credentials`,
`datasets`, `variables`, `apikey`, `vectorstore`) и АДМИНИСТРИРОВАНИЯ
(`users`, `roles`, `organization`, `workspace`).

### Langflow (langflow-ai/langflow, `src/frontend/src/pages`)
`AdminPage, AppAuthenticatedPage, AppInitPage, AppWrapperPage,
DashboardWrapperPage, FlowPage, LoadingPage, LoginPage, MainPage, Playground,
SettingsPage, SignUpPage`.
Ключевое: поток (`FlowPage`) и его ПЕСОЧНИЦА-ПРОГОН (`Playground`) — разные
страницы; `DashboardWrapperPage` — оболочка списка проектов; вход/регистрация
отдельными страницами.

### Dify (langgenius/dify, `web/app/components`)
`app-sidebar, apps, main-nav, header, workspace, workflow, workflow-app,
datasets, tools, plugins, api-key, billing, evaluation, explore, account,
auth-shell, signin, goto-anything, detail-sidebar, rag-pipeline, snippets,
step-by-step-tour, devtools, integrations, share, provider, end-user,
access-rules-editor, …`.
Ключевое: сайдбар приложения + ГЛОБАЛЬНЫЙ ПОИСК/палитра команд
(`goto-anything`), биллинг и API-ключи как разделы, `evaluation` — раздел
оценки, `step-by-step-tour` — встроенный онбординг.

### n8n (n8n-io/n8n)
Фронтенд перестроен в feature-структуру: `packages/frontend/editor-ui/src` →
`app, features, experiments` (views больше нет — всё по фичам). Из README:
«visual canvas + custom code», смена провайдеров моделей без смены
архитектуры. Ключевое: холст — ядро, остальное — фичи вокруг.

### OpenHands (All-Hands-AI/OpenHands)
Ребрендинг в «Agent Canvas — self-hosted developer control center for coding
agents»: запуск нескольких агентов (OpenHands, Claude Code, Codex, Gemini,
OpenCode, ACP-совместимые) поверх local/remote/cloud-бэкендов. Ключевое:
продукт-аналог движется к МУЛЬТИПРОЕКТНОМУ «центру управления агентами» —
та же линия, что наша W22.

## Общие паттерны (сходятся у всех)

1. **Левый сайдбар — постоянная навигация** с разделами: редактор/проекты,
   исполнения, ресурсы, настройки. Редактор никогда не единственный экран.
2. **Три плоскости отдельно**: (а) дизайн машины (холст), (б) история
   исполнений/логи, (в) ресурсы и конфигурация (модели, ключи, лимиты).
3. **Playground/превью** прогона — рядом с редактором, но отдельный режим.
4. **Глобальный поиск/палитра команд** (Dify `goto-anything`).
5. **Исполнения — first-class раздел** со своим списком и детализацией.
6. **Админ-контур** (пользователи/роли/воркспейсы) отделён от рабочего.

## Предложение: вариант D — «Полноценный рабочий экран Стапеля»

Композиция (макет: `D-polnocennyj.svg`, только токены палитры DESIGN_SPECS §1):

- **Шапка**: BrandMark + Wordmark «Стапель»; ПЕРЕКЛЮЧАТЕЛЬ ПРОЕКТОВ (W22-003);
  индикатор вердикта гейтов (gates_verdict_*); поиск/палитра команд; меню
  пользователя (сессия AuthGate, выход).
- **Левый сайдбар** (разделы → что за ними стоит УЖАС сегодня):
  1. **Машина** — холст MachineCanvas + BlockInspector (есть: W02/W07);
  2. **Волны** — очередь нарядов DISPATCH/тикиеты `.tickets` (данные есть,
     экрана нет — новый);
  3. **Фид** — живой фид сессий (есть: W17/W19-008);
  4. **Внимание** — очередь внимания AttentionQueue (есть: W15);
  5. **Модели** — скоуп моделей проекта: режим manual/priority/quota-runway,
     маппинг роль→модель, цепочка fallback (W22-002);
  6. **Бюджет** — журнал бюджета + отчёт по prices.json (данные есть:
     budget/journal, отчёта на экране нет — новый);
  7. **Песочница** — прогоны .mlog-программ L3 (W23-002);
  8. **Дизайн** — варианты компонентных карт mlog-internal (W21-001, данные
     есть, экрана нет — новый);
  9. **Настройки** — профиль, безопасность (PAT/сессии), ограничения системы
     (limitations — честно, по Уставу).
- **Центр**: холст графа машины с тулбаром (компиляция `mlog graph compile`,
  check, экспорт) — ядро по паттерну n8n/Flowise.
- **Правая панель**: BlockInspector — поля выбранного узла (id, роль, модель,
  статус, тикет) — аналог Flowise canvas-side panel.
- **Низ**: строка фида + счётчик внимания (есть).

Отличия от аналогов (осознанные, по Уставу): нет маркетплейса/плагинов
(не наша ценность V1), нет биллинг-раздела (отсрочка владельца до W18-002,
issue #1), админ-контур минимален (один владелец + команда позже).

Границы честности: варианты A/B/C (26.12) генерировались движком mlog-internal
и варьируют только число секций; вариант D — ИНЖЕНЕРНАЯ КОМПОЗИЦИЯ по итогам
разведки аналогов, движком не генерировался (раскладка/иерархия — следующий
шаг дизайн-движка, limitations #25). SVG — схема, не финальный арт.
