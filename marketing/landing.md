# STAPEL

> Черновик GTM (до релиза). Сгенерировано gtm-worker только из verified claims
> (docs/claims.json); каждое утверждение несёт evidence. Маркетинг не обгоняет
> инженерию — гейт 11_gtm_honesty.

## Возможности (подтверждено)

- Экспорт графа machine-graph-v1 из холста — evidence: `client/src/canvas/graph-utils.ts` (verified: W02-001)
- Агентный шаг использует нативный llm-блок mlog (failover/circuit_breaker) — evidence: `orchestrator/src/mlog/agent.ts` (verified: W05-002)
- Необратимые carriers без permit отклоняются до действия — evidence: `orchestrator/src/sandbox/mlog-sandbox.test.ts` (verified: W07-001)
- Вердикт Патологоанатома по коду с порогами ТЗ (4.0/2.5) — evidence: `workers/autopsy-worker/src/score.ts` (verified: W08-001)
- Регистрация паттернов только после human approval — evidence: `workers/autopsy-worker/src/patterns.ts` (verified: W08-002)
- Tech Writer не трогает код (права docs-only) — evidence: `workers/docs-worker/src/postprocess.ts` (verified: W09-001)
- Разведка mjolnir: вердикт по коду с раскрытыми ограничениями runner — evidence: `docs/research/mjolnir-autopsy.md` (verified: W12-001)
- 5 clean-room карточек mjolnir approved-by-human (2026-12-07), код не копируется — evidence: `patterns/_index.json` (verified: W13-003)
- Модель монетизации утверждена владельцем; тарифы — черновик NEEDS_INFO — evidence: `docs/MONETIZATION.md` (verified: W12-002)
- Гейт 04 fail-closed: CLEAN только сентинел «No findings.», пустой ответ ревьювера → FAILED — evidence: `.gates/04_ai_review.py` (verified: W13-001)
- Quota-runway роутинг: тиры и runway в ModelRouter; ошибка провайдера не меняет квоту — evidence: `orchestrator/src/router/quota.ts` (verified: W13-002)
- Verified checkpoint: смена провайдера только после SHA-256-верификации нагрузок и frontier журнала — evidence: `orchestrator/src/memory/checkpoint.ts` (verified: W14-001)
- Гигиена памяти: work-log без руководства не принимается и удаляется prune; операционные события защищены — evidence: `orchestrator/src/memory/hygiene.ts` (verified: W14-002)
