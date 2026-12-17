---
{
  "id": "W18-001",
  "wave_id": "W18",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "gates",
    "tech-debt",
    "honesty"
  ],
  "target_files": [
    {
      "path": ".gates/02_lint.sh",
      "action": "MODIFY"
    },
    {
      "path": ".gates/03_unit_tests.sh",
      "action": "MODIFY"
    },
    {
      "path": ".gates/07_formatting.sh",
      "action": "MODIFY"
    },
    {
      "path": ".gates/manifest.yaml",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/gates-real.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/gate-runner/runner.test.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/auth/**",
    "orchestrator/src/sessions/**",
    "orchestrator/src/router/**",
    "client/src/**",
    "workers/**",
    "docs/**",
    "marketing/**",
    ".gates/04_ai_review.py"
  ],
  "context_refs": [
    ".gates/manifest.yaml",
    ".gates/01_syntax_check.sh",
    "orchestrator/src/gate-runner/runner.ts",
    "orchestrator/src/gate-runner/review-verdict.test.ts",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "02_lint: реальная проверка типов — tsc --noEmit (client + orchestrator + воркеры с tsconfig); ошибка типов → FAILED (exit ≠ 0); typescript — существующий devDep, новых runtime-зависимостей нет",
    "03_unit_tests: прогоны тестовых suite проекта (orchestrator/client/workers); любой упавший тест → FAILED; suite, требующие MLOG_BIN, без бинаря — явный SKIP с причиной (конвенция W16), не молчаливый exit 0",
    "07_formatting: детерминированная проверка стиля (severity WARNING из манифеста сохраняется); без зависимостей либо devDep-форматтер с обоснованием (amendment, ТЗ §17.4)",
    "SKIP допустим только явный, с причиной в выводе; manifest.yaml: описания трёх гейтов приведены к факту, пометки «ЗАГЛУШКА» сняты",
    "Тесты gate-runner через subprocess: зелёное дерево → PASS, сломанный файл (тип/тест/стиль) → FAILED; полный suite оркестратора зелёный, tsc чистый",
    "docs/limitations.md #2 НЕ трогаем — обновление в docs-наряде W18-007"
  ],
  "rollback_strategy": "git restore .gates/ orchestrator/src/gate-runner/",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE: гейты 02/03/07 — реальные проверки вместо SKIP-заглушек. 02_lint (BLOCKING): tsc --noEmit ЛОКАЛЬНЫМ компилятором каждого проекта с tsconfig.json (7 проектов: orchestrator, client, local-companion, 4 воркера; пин версии уважается — TS 7.0.2 у orchestrator/client, TS 5.9.3 у остальных); ошибка типов → FAILED (exit 1), вывод tsc — в stderr как evidence; typescript не установлен в проекте → явный SKIP с причиной (конвенция W16), новых runtime-зависимостей нет. 03_unit_tests (BLOCKING): npm test во всех пакетах с scripts.test (7 suite: orchestrator 257, client 39, local-companion 6, autopsy 13, design 18, docs 8, gtm 19); упавший тест → FAILED, хвост TAP-вывода (40 строк) — в stderr; зависимости объявлены, но node_modules нет → явный SKIP с причиной; MLOG_BIN-suite пропускаются внутри тестов оркестратора (конвенция W16), гейт их не подменяет. Найдена и закрыта fail-closed-ловушка: при вызове гейта из-под node --test наследуемый NODE_TEST_CONTEXT=child-v8 заставлял вложенный node --test МОЛЧА выходить 0 без прогона тестов — гейт снимает переменную через env -u (иначе будущий CI под test-runner получал бы молчаливый pass сломанных suite). 07_formatting (WARNING сохранена): детерминированный скан .ts/.tsx/.sh/.py БЕЗ зависимостей — хвостовые пробелы, табы, CRLF, отсутствие финального перевода строки; находки → exit 1 со списком (WARNING вердикт волны не блокирует, проверено тестом); автоформаттер не подключался — amendment не требуется; .md не сканируется (двойной пробел — легальный перевод строки Markdown). manifest.yaml: описания 02/03/07 приведены к факту, пометки «ЗАГЛУШКА» сняты (заодно снята устаревшая пометка «ЗАГЛУШКА SKIP до M8» у гейта 06 — скрипт 06 реальный с M8; правка в том же target-файле, зафиксирована здесь); таймауты по замерам: 02 — 60→120 с (факт ~10 с на 7 проектов), 03 — 120→300 с (факт ~40 с, на холодном CI больше). Все гейты принимают первый аргумент — целевой корень (фикстуры тестов); без аргументов — корень репозитория. Тесты: gates-real.test.ts (10 тестов через subprocess gate-runner: зелёная фикстура → PASS; сломанный тип/тест/стиль → FAILED c evidence; отсутствие зависимостей/компилятора → явный SKIP с причиной; WARNING-семантика 07 сохранена; фикстура tsc — symlink на tsc репозитория, при его отсутствии — явный SKIP теста); runner.test.ts — тест-заглушка «runGates only: заглушки SKIP» заменён реальной проверкой 02/07 на дереве репо (PASS/явный SKIP, пометок ЗАГЛУШКА в выводе нет). Проверено: orchestrator 257/257 (239 pass / 18 skip без MLOG_BIN / 0 fail), client 39/39, tsc orchestrator чистый, runner 11 гейтов PASS (49,6 c), негативные пути — фикстурами (тип → exit 1 + error TS2322; тест → exit 1 + not ok; стиль → exit 1 + 3 находки). docs/limitations.md #2 не тронут (обновление — в W18-007); строка CONTEXT «02/03/04/06/07 — заглушки SKIP» устарела намеренно — docs вне границ наряда, приведение в W18-007.",
    "commands_run": [
      "npm ci в orchestrator/client/local-companion/workers{autopsy,design,docs,gtm} — зависимости установлены по lock-файлам (новых пакетов не добавлялось)",
      "Базлайн ДО: tsc --noEmit по 7 tsconfig — 0 ошибок; npm test: orchestrator 247 (229 pass / 18 skip), client 39/39, companion 6/6, autopsy 13/13, design 18/18, docs 8/8, gtm 19/19; python-скан стиля 129 файлов .ts/.tsx/.sh/.py — 0 нарушений",
      "bash .gates/02_lint.sh → 02_lint: projects_checked=7 failed=0 skipped=0, ~10 c; на фикстуре с ошибкой типов → FAILED exit=1, stderr: bad.ts(1,14): error TS2322; на фикстуре без tsc → SKIP «typescript не установлен (npm ci в проекте)»",
      "bash .gates/03_unit_tests.sh → suites_passed=7 failed=0 skipped=0, ~40 c; на фикстуре с падающим тестом → FAILED exit=1, stderr: not ok 1 — fixture broken; на фикстуре с devDependencies без node_modules → SKIP «зависимости объявлены, но node_modules нет»",
      "Регресс в процессе разработки: промежуточная версия 03 на фикстуре под node --test давала молчаливый OK — диагностика (dbg-тест: NODE_TEST_CONTEXT=child-v8, npm test → exit 0, вывод пустой) → фикс env -u NODE_TEST_CONTEXT в гейте; после фикса фикстура FAILED корректно",
      "bash .gates/07_formatting.sh → files_checked=129 findings=0, exit 0, 0.03 c; на грязной фикстуре → exit 1, 3 находки (табуляция, нет финального перевода строки, хвостовой пробел)",
      "orchestrator: tsx --test src/gate-runner/gates-real.test.ts src/gate-runner/runner.test.ts → 17/17 pass; npm test (полный suite) → 257 тестов: 239 pass / 18 skip (MLOG_BIN не задан) / 0 fail, ~30 c; tsc --noEmit -p orchestrator → 0 ошибок",
      "tsx orchestrator/src/gate-runner/runner.ts → 11 гейтов: exit=0 у всех (04 — явный SKIP без ревьювера), verdict: PASS, 49.6 c",
      "git status — изменены только target-файлы наряда + новый gates-real.test.ts + этот тикет; forbidden_files не тронуты"
    ]
  }
}
---

# Наряд W18-001: гейты 02/03/07 — реальные проверки вместо SKIP-заглушек

## Контекст
Гейты 02_lint, 03_unit_tests и 07_formatting были заглушками SKIP (exit 0 с
пометкой) и НЕ являлись проверками (limitations #2). Приёмочный критерий MVP
«мерж возможен только после зелёных гейтов» (ТЗ §16) с ними ослаблен. Наряд
делает три гейта реальными проверками ДО приёмочного прогона W18-002.
Философия проекта — fail-closed: SKIP только явный, с причиной.

## Что сделано
- **02_lint (BLOCKING)** — `tsc --noEmit` локальным компилятором каждого
  проекта с `tsconfig.json` (7 проектов; пин версии уважается). Ошибка типов →
  FAILED, вывод tsc в stderr. Нет установленных зависимостей → явный SKIP с
  причиной. Новых runtime-зависимостей нет (typescript — существующий devDep).
- **03_unit_tests (BLOCKING)** — `npm test` во всех пакетах с `scripts.test`
  (7 suite). Упавший тест → FAILED, хвост TAP-вывода в stderr. Зависимости
  объявлены, но `node_modules` нет → явный SKIP с причиной. MLOG_BIN-suite
  пропускаются внутри тестов оркестратора (конвенция W16). Гейт снимает
  `NODE_TEST_CONTEXT` (`env -u`) — иначе при вызове из-под `node --test`
  вложенный раннер молча выходил 0 без прогона тестов (ловушка молчаливого
  pass закрыта, проверено тестом).
- **07_formatting (WARNING сохранена)** — детерминированный скан
  `.ts/.tsx/.sh/.py` без зависимостей: хвостовые пробелы, табы, CRLF, финальный
  перевод строки. Находки → exit 1 со списком; вердикт волны не блокирует.
  Автоформаттер не подключался (amendment не требуется). `.md` не сканируется:
  двойной пробел — легальный перевод строки Markdown.
- **manifest.yaml** — описания 02/03/07 приведены к факту, пометки «ЗАГЛУШКА»
  сняты (заодно снята устаревшая пометка у гейта 06 — скрипт реальный с M8);
  таймауты по замерам: 02 → 120 с, 03 → 300 с.
- **Тесты** — `gates-real.test.ts` (10 тестов через subprocess gate-runner на
  фикстурах: зелёное дерево → PASS; сломанные тип/тест/стиль → FAILED c
  evidence; отсутствие зависимостей → явный SKIP; WARNING-семантика 07);
  `runner.test.ts` — тест-заглушка заменён реальной проверкой 02/07 на дереве
  репозитория.

## Чем проверено
orchestrator 257/257 (239 pass / 18 skip без MLOG_BIN / 0 fail), client 39/39,
tsc чистый, runner 11 гейтов PASS (49,6 c); негативные пути — фикстурами
(TS2322 → exit 1; not ok → exit 1; 3 находки стиля → exit 1).

## Границы
Гейт 04 — W19-002; CI GitHub Actions — W19-001; docs/limitations.md #2 и
строка CONTEXT про заглушки — W18-007 (docs-наряд волны).
