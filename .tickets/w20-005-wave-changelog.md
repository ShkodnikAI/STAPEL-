---
{
  "id": "W20-005",
  "wave_id": "W20",
  "priority": "P2",
  "status": "DONE",
  "requires": [
    "W20-004"
  ],
  "tags": [
    "docs",
    "wave-docs",
    "spec-driven"
  ],
  "target_files": [
    {
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/API.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/DISPATCH.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/CONTEXT.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/ROADMAP.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/w20-004-wave-docs.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/w20-005-wave-changelog.md",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "patterns/**",
    "skills/**",
    "connectors/**"
  ],
  "context_refs": [
    "docs/DISPATCH.md",
    "docs/CONTEXT.md",
    "docs/ROADMAP.md",
    "docs/SPEC_DELTA.md",
    "CHANGELOG.md"
  ],
  "acceptance_criteria": [
    "CHANGELOG.md: запись волны W20 внесена git-ом (байтово безопасно) в начало файла; исторические записи ниже не искажены",
    "docs/API.md: абзац quota-scheduler (W19-004) сведён к оригиналу — перенос «Без start()/» в конце строки / «schedule()» в начале следующей (позиция слэша по отклонению W20-004)",
    "docs/DISPATCH.md: пункт 1 диспатча следующего шага исполнен (W20-005 DONE), волна W20 закрыта полностью",
    "docs/CONTEXT.md и docs/ROADMAP.md: факт W20-005 к фату без изменения исторических строк",
    "Гейты 01–11 зелёные; внутренние ссылки резолвятся (гейт 05); тикеты 87/87 VALID"
  ],
  "rollback_strategy": "git restore CHANGELOG.md docs/API.md docs/DISPATCH.md docs/CONTEXT.md docs/ROADMAP.md && git rm -f .tickets/w20-005-wave-changelog.md",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Хвост волны W20 (DISPATCH, следующий шаг, п. 1): запись волны W20 внесена в CHANGELOG.md git-ом — буллеты W20-001…W20-005 + сводка проверки волны; исторические записи ниже не искажены (blob менялся только добавлением в начало). Абзац quota-scheduler docs/API.md сведён к оригиналу W19-007: перенос строки «Без start()/» / «schedule()» — позиция слэша по отклонению 2 наряда W20-004. DISPATCH: W20-005 DONE в таблице волны, пункт 1 диспатча помечен исполненным. CONTEXT: буллет W20-005 в секции волны + «Следующий шаг»; ROADMAP: строка W20 дополнена хвостом, тикеты 87/87. Поправка (ТЗ §17.4): в тикете W20-004 блок «deviations» перенесён из корня frontmatter внутрь agent_report — корень ticket-v1 строг, поле «deviations» в схеме отсутствует и тикет после коммита d80f52d не проходил строгий валидатор; содержимое сохранено дословно.",
    "changed_files": [
      "CHANGELOG.md",
      "docs/API.md",
      "docs/DISPATCH.md",
      "docs/CONTEXT.md",
      "docs/ROADMAP.md",
      ".tickets/w20-004-wave-docs.md",
      ".tickets/w20-005-wave-changelog.md"
    ],
    "verification": "Валидатор ticket-v1: 87/87 VALID (вкл. новый W20-005 и поправку W20-004). Гейты runner'а локально (Node 24): 01_syntax ok, 05_docs_links ok, 06_docs_claims ok, 07_formatting ok (WARNING-severity), 08_docs_no_hype ok, 10_docs_freshness ok, 11_gtm_honesty ok; 02_lint SKIP, 04_ai_review SKIP (без настроенного ревьювера), 09_docs_examples SKIP (без MLOG_BIN) — явные SKIP по конвенции W16. Гейт 03 в этой песочнице — FAILED не из-за наряда: 328 тестов orchestrator → 308 pass / 0 cancelled / 19 skip / 1 fail, единственный отказ gates-real.test.ts:140 (assert про поток TAP-evidence); отказ воспроизведён git stash'ем на чистом HEAD без правок наряда и на Node 20.20.2, и на Node 24 — предсуществующий флейк среды (patch-релизы Node меняют поток TAP), код/доки наряда его не касаются; CI main на HEAD d80f52d — success (проверено API 2026-12-24). diff CHANGELOG.md — только добавление секции волны в начало (исторические записи байт-в-байт); diff docs/API.md — ровно 1 строка (позиция слэша), остальной файл байт-в-байт."
  }
}
---

Spec Delta: NONE (docs-наряд; отклонений нет — оба отклонения W20-004 этим нарядом сняты)

## Контекст и DoD

Хвостовой наряд волны W20 (docs/DISPATCH.md, «Диспатч следующего шага», п. 1):
CHANGELOG-запись волны (отложенная в W20-004 — перенос 76 KB исторического файла
через Contents API был недостоверен) и сведение косметического переноса строки
в абзаце quota-scheduler docs/API.md (позиция слэша по отклонению 2 W20-004).
Объём молча не расширяется (ТЗ §17.2); исторические записи CHANGELOG не трогаются.
Машиночитаемый отчёт — в frontmatter (`agent_report`).

## Исполнение

Правки внесены git-ом на машине с доступом на push (как требовал DISPATCH);
проверка: runner гейтов 01–11, diff-сверка против HEAD.
