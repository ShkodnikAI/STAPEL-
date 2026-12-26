---
{
  "id": "W23-003",
  "wave_id": "W23",
  "priority": "P2",
  "status": "DONE",
  "requires": ["W23-001"],
  "tags": ["git-layer", "companion", "local"],
  "target_files": [
    { "path": "local-companion/src/git-layer.ts", "action": "CREATE" },
    { "path": "local-companion/src/git-layer.test.ts", "action": "CREATE" },
    { "path": "local-companion/package.json", "action": "MODIFY" }
  ],
  "forbidden_files": [
    "local-companion/src/companion.ts",
    "local-companion/src/protocol.ts",
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**"
  ],
  "context_refs": [
    "docs/research/metalogos-sandbox-recon.md",
    "local-companion/README.md",
    ".tickets/w23-002-sandbox-mlog.md"
  ],
  "acceptance_criteria": [
    "Полезный минимум «локального GitHub» (вывод W23-001): bare-репозиторий НА ПРОЕКТ в рабочей папке владельца — initProject (идемпотентно), snapshot (add -A + commit; пустой снимок → честный null без фальшивого коммита), history (новые сверху, machine-readable формат), checkoutSnapshot (изолированный каталог; существующий → отказ без затирания)",
    "НЕ дублирование хостинга: push/remote нет — внешний GitHub остаётся системой записи; история принадлежит пользователю (Устав §3) — слой работает в его рабочей папке",
    "Fail-closed: projectId — только слаг [a-z0-9][a-z0-9-]* (совместим с projectSlug W22-001; '..'/абсолютные/uppercase — отказ ДО конкатенации путей); пустое message/не-hex commit — GitLayerInputError; провал git — GitLayerError c rc и stderr (fail-loud, без имитации)",
    "Exec инъектируется (паттерн companion.ts), дефолт — spawnSync git без shell; companion.ts/protocol.ts не меняются (запрещены нарядом)",
    "Тесты на РЕАЛЬНОМ git: init/идемпотентность, snapshot+history (2 коммита, порядок), пустой снимок null, checkout изолированного снимка + отказ перезаписи, пустая история → [], fail-loud на сломанном exec, матрица validateProjectId; suite компаньона зелёный, tsc чистый"
  ],
  "rollback_strategy": "git revert коммита наряда; git-layer.ts/git-layer.test.ts удаляются, test-скрипт package.json восстанавливается",
  "budget": { "max_tokens": 24000, "max_cost_usd": 0.4, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE 2026-12-26: git-слой компаньона — полезный минимум «локального GitHub» по выводу разведки W23-001. local-companion/src/git-layer.ts (CREATE): ProjectGitLayer {initProject, snapshot, history, checkoutSnapshot} — bare-репозиторий <root>/<projectId>.git + рабочее дерево <root>/<projectId>/; snapshot — git --git-dir/--work-tree add -A + commit (пустой снимок → commit:null честно; diff --cached --quiet как детектор), history — log --format=%H%x1f%cI%x1f%s (пустая история → [], не ошибка), checkoutSnapshot — изолированный каталог <projectId>-checkout-<hash8>, существующий → GitLayerInputError (перезапись запрещена). Fail-closed: validateProjectId — слаг [a-z0-9][a-z0-9-]* (совместим с projectSlug W22-001), '..'/абсолютные/uppercase отклоняются ДО конкатенации; провал git → GitLayerError (rc+stderr, fail-loud). Push/remote НЕТ — внешний GitHub остаётся системой записи (граница V1); .git/** в HARD-deny Metalogos (№475, проба W23-001) — исполняемый код проекта историю не портит, git-операции делает хозяин. companion.ts/protocol.ts не тронуты; exec инъектируется (defaultGitExec — spawnSync без shell). Проверено на реальном git 2.39.5: suite компаньона 15/15 (было 6; +9: validateProjectId матрица, repoPath/workDir fail-closed, init идемпотентность, snapshot+history 2 коммита + пустой null, пустое message, checkout v1 из-под v2 + отказ перезаписи + не-hex, пустая история, fail-loud сломанного exec, defaultGitExec), tsc чистый. Ограничение честности: Windows-инсталлятор компаньона в песочнице не проверяется (limitations #17) — слой тестировался на POSIX-git, на машине владельца прогонит W18-002-контур.",
    "commands_run": [
      "git --version → 2.39.5 (реальный git в песочнице агента)",
      "npm --prefix local-companion test → 15 pass / 0 fail / 0 skipped",
      "node_modules/.bin/tsc --noEmit (local-companion) → чисто"
    ]
  }
}
---

# Наряд W23-003: git-слой компаньона («локальный GitHub» в полезном минимуме)

## Статус
DONE 2026-12-26. Основание: линия ② владельца + вывод разведки W23-001:
дублировать git-хостинг (PR/issues/CI) локально — scope creep за границы V1;
полезный минимум — git-слой в компаньоне: bare-репозиторий на проект в рабочей
папке, история/чекауты офлайн, опора verified-checkpoint (W14-001) и BASELINE
для M11. История принадлежит пользователю (Устав §3).
