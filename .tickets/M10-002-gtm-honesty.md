---
{
  "id": "M10-002",
  "wave_id": "M10",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "gtm",
    "worker",
    "honesty"
  ],
  "target_files": [
    {
      "path": "workers/gtm-worker/src/gtm.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/gtm-worker/src/gtm.test.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/gtm-worker/package.json",
      "action": "MODIFY"
    },
    {
      "path": "workers/gtm-worker/tsconfig.json",
      "action": "CREATE"
    },
    {
      "path": "workers/gtm-worker/README.md",
      "action": "MODIFY"
    },
    {
      "path": "marketing/landing.md",
      "action": "CREATE"
    },
    {
      "path": "marketing/seo.json",
      "action": "CREATE"
    },
    {
      "path": ".gates/11_gtm_honesty.py",
      "action": "CREATE"
    },
    {
      "path": ".gates/manifest.yaml",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/runner.test.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/budget/**",
    "orchestrator/src/router/**",
    "workers/design-worker/**",
    "workers/billing-worker/**",
    "client/**",
    "docs/**",
    "src/billing/**"
  ],
  "context_refs": [
    "marketing/README.md",
    "docs/claims.json",
    "workers/docs-worker/src/postprocess.ts",
    ".gates/08_docs_no_hype.sh"
  ],
  "acceptance_criteria": [
    "GTM-копирайтинг только из verified claims (claims.json): каждое утверждение лендинга несёт evidence-ссылку; неподтверждённые утверждения отклоняются (NEEDS_INFO)",
    "gtm_honesty гейт (11): marketing/*.md — каждое feature-утверждение цитирует evidence из claims.json (файл существует); hype без метрики → fail; маркетинг не обгоняет инженерию",
    "landing.md + seo.json сгенерированы из текущих verified claims, помечены как черновик до релиза",
    "Тесты генератора и honesty-проверки; tsc воркера чистый; гейт 11 зелёный",
    "Изоляция воркера: права только marketing/**, код и docs read-only"
  ],
  "rollback_strategy": "git restore workers/gtm-worker/ marketing/landing.md marketing/seo.json .gates/11_gtm_honesty.py .gates/manifest.yaml",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "GTM-воркер buildGtm/checkHonesty + гейт 11_gtm_honesty (BLOCKING) в манифесте; landing.md + seo.json из claims.json; runner.test счётчик гейтов 10→11.",
    "commands_run": [
      "npm test (gtm.test 8/8)",
      "npx tsc --noEmit (чистый)",
      "python3 .gates/11_gtm_honesty.py (checked=22 violations=0)",
      "orchestrator suite 172/172"
    ]
  }
}
---

# Наряд M10-002: GTM-воркер + гейт gtm_honesty

## Цель
GTM-копирайтинг с evidence: лендинг/SEO только из подтверждённых claims.
Гейт gtm_honesty не даёт маркетингу обогнать инженерию.

## Объём
workers/gtm-worker/ + marketing/landing.md + seo.json + гейт 11 + манифест.
Параллельно с M10-001/003/004. Docs — M10-006.

## Отчёт
См. agent_report во frontmatter.
