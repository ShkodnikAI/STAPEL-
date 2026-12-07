---
{
  "id": "W12-001",
  "wave_id": "W12_RECON",
  "priority": "P1",
  "status": "DONE",
  "tags": ["recon", "competitive", "clean-room"],
  "target_files": [
    { "path": "docs/COMPETITIVE_ANALYSIS.md", "action": "CREATE" },
    { "path": "docs/research/mjolnir-autopsy.md", "action": "CREATE" },
    { "path": "patterns/fail-closed-review-verdict.yaml", "action": "CREATE" },
    { "path": "patterns/quota-runway-routing.yaml", "action": "CREATE" },
    { "path": "patterns/verified-checkpoint-move.yaml", "action": "CREATE" },
    { "path": "patterns/needs-attention-queue.yaml", "action": "CREATE" },
    { "path": "patterns/agent-memory-hygiene.yaml", "action": "CREATE" },
    { "path": "patterns/_index.json", "action": "MODIFY" },
    { "path": "docs/claims.json", "action": "MODIFY" },
    { "path": "docs/ROADMAP.md", "action": "MODIFY" },
    { "path": "docs/CONTEXT.md", "action": "MODIFY" },
    { "path": "docs/limitations.md", "action": "MODIFY" },
    { "path": "CHANGELOG.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["orchestrator/src/**", "client/**", "workers/billing-worker/**", "src/billing/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/PROJECT_CHARTER.md", "workers/autopsy-worker/src/autopsy.ts", "workers/autopsy-worker/src/patterns.ts"],
  "acceptance_criteria": [
    "Карантинный clone BrokkAi/mjolnir@41e4a970; инвентаризация + вердикт Патологоанатома по КОДУ (B5); ограничения npm-only as-is runner раскрыты (Rust не собирался, cargo нет)",
    "docs/COMPETITIVE_ANALYSIS.md (S2): каждое сравнение/отличие со ссылкой-доказательством repo@commit:file (§14)",
    "5 clean-room карточек pending-human-approval с provenance и license GPL-3.0-only; cleanRoomCheck против исходников пройден; чужой код в репо не копируется (B6)",
    "Реализации паттернов НЕТ — только карточки-кандидаты; регистрация после аппрува владельца",
    "Гейты 01/05/06/08/09/10 PASS; полный orchestrator suite зелёный"
  ],
  "rollback_strategy": "git restore docs/COMPETITIVE_ANALYSIS.md docs/research patterns/ docs/claims.json docs/ROADMAP.md docs/CONTEXT.md docs/limitations.md CHANGELOG.md",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "researcher",
  "agent_report": {
    "summary": "Разведка mjolnir по распоряжению владельца. Карантинный clone @41e4a970 (2026-12-07): 4760 файлов, ~2.12M loc, 739 тестовых файлов, 34 крейта, GPL-3.0-only. Вердикт Патологоанатома ЧАСТИЧНО 2.80/5 [ЭВРИСТИКА] — раскрыто: as-is runner npm-only, Rust-workspace не собирался (npm exit 254 на корне, 127 в web/ без зависимостей; cargo в песочнице нет), risky-эвристика нашла eval/shell:true в служебных eval-скриптах и тестовых фикстурах. 5 механизмов inspected по коду/docs и оформлены Техничкой как clean-room карточки pending-human-approval: fail-closed-review-verdict (mj-review/verdict.rs → гейт 04), quota-runway-routing (profile_scheduler.rs → Router/Budget), verified-checkpoint-move (archive.rs → hot-swap), needs-attention-queue (sessions.md → L1 UI), agent-memory-hygiene (AGENTS.md → MEMORY.md). cleanRoomCheck против исходников пройден для всех 5. Код не копировался (GPL-3.0-only vs Apache-2.0). COMPETITIVE_ANALYSIS.md создан с evidence-ссылками; отличия для УТП: артефакты в репо пользователя + гейты честности против hosted-классификатора Jev по умолчанию; заводская дисциплина против их явного non-goal «планировщик». NEEDS_INFO владельцу: какие карточки аппрувить.",
    "commands_run": [
      "git clone --depth 1 https://github.com/BrokkAi/mjolnir.git quarantine/mjolnir — OK, HEAD 41e4a970",
      "npx tsx run-research.mts (autopsy + proposePattern ×5) — вердикт ЧАСТИЧНО 2.80/5, 5 карточек pending-human-approval, cleanRoomCheck OK",
      "npm run build --if-present на корне mjolnir — exit 254 (нет package.json, Rust workspace); в web/ — exit 127 (нет node_modules): ограничение runner раскрыто",
      "npx tsx src/gate-runner/runner.ts — 10 гейтов PASS",
      "MLOG_BIN=... npx tsx --test src/**/*.test.ts — 125/125 pass"
    ],
    "needs_info_questions": [
      "Какие из 5 карточек pending-human-approval аппрувить и какие реализовывать первыми? Рекомендация [ГИПОТЕЗА]: fail-closed-review-verdict и quota-runway-routing."
    ]
  }
}
---

# Наряд W12-001: конкурентная разведка mjolnir (S2, вне очереди по запросу владельца)

## Цель
Изучить https://github.com/BrokkAi/mjolnir по процессу B5/B6: вердикт по коду,
заимствование — только clean-room карточки с provenance, регистрация после
аппрува человека. Основание: распоряжение владельца в чате 2026-12-07.

## Объём
Карантинный clone → inventory → Патологоанатом → inspected-механизмы →
5 карточек-кандидатов → COMPETITIVE_ANALYSIS.md + evidence-отчёт.
Реализации паттернов в этом наряде НЕТ (отдельные наряды после аппрува).

## Отчёт
agent_report заполнен выше; ограничения прогона раскрыты в
docs/research/mjolnir-autopsy.md и docs/limitations.md #18.
