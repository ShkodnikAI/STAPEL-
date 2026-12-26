# API — публичный интерфейс Стапеля

Инвентарь сгенерирован по коду (W09-003). Гейт `10_docs_freshness` требует упоминания
каждого export здесь; новый export без записи в API.md = BLOCKING в профиле «Продакшн».

## orchestrator

- `ArtifactFile` — orchestrator/src/artifacts/store.ts
- `ArtifactPathEscapeError` — orchestrator/src/artifacts/store.ts
- `ArtifactStore` — orchestrator/src/artifacts/store.ts
- `SESSION_COOKIE` — orchestrator/src/auth/session.ts
- `Session` — orchestrator/src/auth/session.ts
- `SessionStore` — orchestrator/src/auth/session.ts
- `serializeSessionCookie` — orchestrator/src/auth/session.ts
- `clearSessionCookie` — orchestrator/src/auth/session.ts
- `parseSessionCookie` — orchestrator/src/auth/session.ts
- `DuplicateRegistrationError` — orchestrator/src/auth/users.ts
- `UserRecord` — orchestrator/src/auth/users.ts
- `hashPassword` — orchestrator/src/auth/users.ts
- `verifyPassword` — orchestrator/src/auth/users.ts
- `UserStore` — orchestrator/src/auth/users.ts
- `PriceEntry` — orchestrator/src/budget/ledger.ts
- `PriceTable` — orchestrator/src/budget/ledger.ts
- `UsageRecord` — orchestrator/src/budget/ledger.ts
- `costFor` — orchestrator/src/budget/ledger.ts
- `Totals` — orchestrator/src/budget/ledger.ts
- `BudgetLedger` — orchestrator/src/budget/ledger.ts
- `Budget` — orchestrator/src/budget/ledger.ts
- `BudgetGuard` — orchestrator/src/budget/ledger.ts
- `GateSpec` — orchestrator/src/gate-runner/runner.ts
- `GateResult` — orchestrator/src/gate-runner/runner.ts
- `loadManifest` — orchestrator/src/gate-runner/runner.ts
- `runGate` — orchestrator/src/gate-runner/runner.ts
- `runGates` — orchestrator/src/gate-runner/runner.ts
- `verdict` — orchestrator/src/gate-runner/runner.ts
- `attemptsExhausted` — orchestrator/src/gate-runner/runner.ts
- `GateOutcome` — orchestrator/src/gate-runner/codes.ts
- `GATE_OUTCOMES` — orchestrator/src/gate-runner/codes.ts
- `GateVerdict` — orchestrator/src/gate-runner/codes.ts
- `VERDICT_CODES` — orchestrator/src/gate-runner/codes.ts
- `verdictCode` — orchestrator/src/gate-runner/codes.ts
- `deriveGateOutcome` — orchestrator/src/gate-runner/codes.ts
- `gateCode` — orchestrator/src/gate-runner/codes.ts
- `estimateTokens` — orchestrator/src/memory/compaction.ts
- `CompactOpts` — orchestrator/src/memory/compaction.ts
- `CompactResult` — orchestrator/src/memory/compaction.ts
- `compactContext` — orchestrator/src/memory/compaction.ts
- `SessionCursor` — orchestrator/src/memory/hot-swap.ts
- `FactorySession` — orchestrator/src/memory/hot-swap.ts
- `MarkdownMemory` — orchestrator/src/memory/markdown.ts
- `ProviderSpec` — orchestrator/src/mlog/agent.ts
- `AgentSpec` — orchestrator/src/mlog/agent.ts
- `buildAgentSource` — orchestrator/src/mlog/agent.ts
- `buildPrepareSource` — orchestrator/src/mlog/agent.ts
- `AgentRunner` — orchestrator/src/mlog/agent.ts
- `MlogResult` — orchestrator/src/mlog/client.ts
- `MlogClientOpts` — orchestrator/src/mlog/client.ts
- `MlogClient` — orchestrator/src/mlog/client.ts
- `BreakerOpts` — orchestrator/src/router/circuit.ts
- `CircuitBreaker` — orchestrator/src/router/circuit.ts
- `CircuitRegistry` — orchestrator/src/router/circuit.ts
- `HttpProviderOpts` — orchestrator/src/router/http-provider.ts
- `HttpProvider` — orchestrator/src/router/http-provider.ts
- `echoResponse` — orchestrator/src/router/providers.ts
- `EchoProvider` — orchestrator/src/router/providers.ts
- `ScriptedProvider` — orchestrator/src/router/providers.ts
- `RouterConfig` — orchestrator/src/router/router.ts
- `RouterResult` — orchestrator/src/router/router.ts
- `ModelRouter` — orchestrator/src/router/router.ts
- `ModelRole` — orchestrator/src/router/types.ts
- `ModelRef` — orchestrator/src/router/types.ts
- `ChatRequest` — orchestrator/src/router/types.ts
- `ChatResponse` — orchestrator/src/router/types.ts
- `ProviderError` — orchestrator/src/router/types.ts
- `Provider` — orchestrator/src/router/types.ts
- `RouterEvent` — orchestrator/src/router/types.ts
- `Attempt` — orchestrator/src/router/types.ts
- `RouterExhaustedError` — orchestrator/src/router/types.ts
- `ManualMappingMissingError` — orchestrator/src/router/types.ts
- `SandboxSpec` — orchestrator/src/sandbox/mlog-sandbox.ts
- `withCapabilityProfile` — orchestrator/src/sandbox/mlog-sandbox.ts
- `MlogSandbox` — orchestrator/src/sandbox/mlog-sandbox.ts
- `PreviewHandle` — orchestrator/src/sandbox/preview.ts
- `startPreview` — orchestrator/src/sandbox/preview.ts
- `ValidationIssue` — orchestrator/src/schemas/validator.ts
- `SchemaValidationError` — orchestrator/src/schemas/validator.ts
- `Schema` — orchestrator/src/schemas/validator.ts
- `validate` — orchestrator/src/schemas/validator.ts
- `assertValid` — orchestrator/src/schemas/validator.ts
- `WaveTicket` — orchestrator/src/waves/planner.ts
- `WAVE_TICKET_SCHEMA` — orchestrator/src/waves/planner.ts
- `parseTicketFile` — orchestrator/src/waves/planner.ts
- `PlanResult` — orchestrator/src/waves/planner.ts
- `planWave` — orchestrator/src/waves/planner.ts
- `budgetPrecheck` — orchestrator/src/waves/planner.ts
- `renderWaveReport` — orchestrator/src/waves/report.ts
- `StepOutcome` — orchestrator/src/waves/runner.ts
- `StepSpec` — orchestrator/src/waves/runner.ts
- `RunnerEvent` — orchestrator/src/waves/runner.ts
- `WaveEntry` — orchestrator/src/waves/runner.ts
- `WaveReport` — orchestrator/src/waves/runner.ts
- `WaveRunner` — orchestrator/src/waves/runner.ts

## client

- `MachineNode` — client/src/canvas/graph-utils.ts
- `MachineEdge` — client/src/canvas/graph-utils.ts
- `MachineGraph` — client/src/canvas/graph-utils.ts
- `loadGraph` — client/src/canvas/graph-utils.ts
- `exportGraph` — client/src/canvas/graph-utils.ts
- `updateNodeConfig` — client/src/canvas/graph-utils.ts
- `nodeById` — client/src/canvas/graph-utils.ts
- `toFlowNodes` — client/src/canvas/graph-utils.ts
- `toFlowEdges` — client/src/canvas/graph-utils.ts
- `toMlog` — client/src/canvas/mlog-export.ts
- `configDraftText` — client/src/components/inspector.ts
- `applyConfigDraft` — client/src/components/inspector.ts
- `ValidationIssue` — client/src/schemas/validator.ts
- `SchemaValidationError` — client/src/schemas/validator.ts
- `Schema` — client/src/schemas/validator.ts
- `validate` — client/src/schemas/validator.ts
- `assertValid` — client/src/schemas/validator.ts

## local-companion

- `CompanionOpts` — local-companion/src/companion.ts
- `Companion` — local-companion/src/companion.ts
- `CommandRequest` — local-companion/src/protocol.ts
- `JournalEntry` — local-companion/src/protocol.ts
- `CommandResult` — local-companion/src/protocol.ts

## workers/autopsy-worker

- `AutopsyInput` — workers/autopsy-worker/src/autopsy.ts
- `AutopsyReport` — workers/autopsy-worker/src/autopsy.ts
- `runAsIs` — workers/autopsy-worker/src/autopsy.ts
- `autopsy` — workers/autopsy-worker/src/autopsy.ts
- `renderAutopsyReport` — workers/autopsy-worker/src/autopsy.ts
- `Inventory` — workers/autopsy-worker/src/inventory.ts
- `inventory` — workers/autopsy-worker/src/inventory.ts
- `PatternOrigin` — workers/autopsy-worker/src/patterns.ts
- `PatternProposal` — workers/autopsy-worker/src/patterns.ts
- `IndexEntry` — workers/autopsy-worker/src/patterns.ts
- `PatternsIndex` — workers/autopsy-worker/src/patterns.ts
- `CLEAN_ROOM_LEGAL` — workers/autopsy-worker/src/patterns.ts
- `cleanRoomCheck` — workers/autopsy-worker/src/patterns.ts
- `proposePattern` — workers/autopsy-worker/src/patterns.ts
- `approvePattern` — workers/autopsy-worker/src/patterns.ts
- `AsIsRun` — workers/autopsy-worker/src/score.ts
- `AsIs` — workers/autopsy-worker/src/score.ts
- `Scores` — workers/autopsy-worker/src/score.ts
- `score` — workers/autopsy-worker/src/score.ts
- `Verdict` — workers/autopsy-worker/src/score.ts
- `verdict` — workers/autopsy-worker/src/score.ts
- `average` — workers/autopsy-worker/src/score.ts

## workers/docs-worker

- `TwTicket` — workers/docs-worker/src/postprocess.ts
- `TwInput` — workers/docs-worker/src/postprocess.ts
- `TwFile` — workers/docs-worker/src/postprocess.ts
- `TwOutput` — workers/docs-worker/src/postprocess.ts
- `hypeScan` — workers/docs-worker/src/postprocess.ts
- `buildTechWriterOutput` — workers/docs-worker/src/postprocess.ts
- `applyFiles` — workers/docs-worker/src/postprocess.ts
- `FileSpec` — workers/docs-worker/src/scaffold.ts
- `scaffoldDocs` — workers/docs-worker/src/scaffold.ts

## orchestrator/src/skills (W10-001)

- `FindHit` — orchestrator/src/skills/find.ts
- `findSkills` — orchestrator/src/skills/find.ts
- `SkillSource` — orchestrator/src/skills/install.ts
- `InstallOpts` — orchestrator/src/skills/install.ts
- `sha256` — orchestrator/src/skills/install.ts
- `installSkill` — orchestrator/src/skills/install.ts
- `updateSkill` — orchestrator/src/skills/install.ts
- `skillFileSha` — orchestrator/src/skills/install.ts
- `SkillOrigin` — orchestrator/src/skills/registry.ts
- `SkillMeta` — orchestrator/src/skills/registry.ts
- `SkillsIndex` — orchestrator/src/skills/registry.ts
- `parseSkillMd` — orchestrator/src/skills/registry.ts
- `renderSkillMd` — orchestrator/src/skills/registry.ts
- `loadIndex` — orchestrator/src/skills/registry.ts
- `saveIndex` — orchestrator/src/skills/registry.ts
- `listSkills` — orchestrator/src/skills/registry.ts
- `readSkillBody` — orchestrator/src/skills/registry.ts
- `approveSkill` — orchestrator/src/skills/registry.ts

## orchestrator/src/skills/use (W10-002)

- `useSkills` — orchestrator/src/skills/use.ts
- `skillContextForAgent` — orchestrator/src/skills/use.ts

## orchestrator/src/waves/locks (W11-001)

- `LockConflict` — orchestrator/src/waves/locks.ts
- `pathsIntersect` — orchestrator/src/waves/locks.ts
- `targetsIntersect` — orchestrator/src/waves/locks.ts
- `validateTargets` — orchestrator/src/waves/locks.ts
- `LockMatrix` — orchestrator/src/waves/locks.ts

## orchestrator/src/waves/worktree (W11-002)

- `Worktree` — orchestrator/src/waves/worktree.ts
- `createWorktree` — orchestrator/src/waves/worktree.ts
- `commitWorktree` — orchestrator/src/waves/worktree.ts
- `worktreeDiff` — orchestrator/src/waves/worktree.ts
- `IntegrateResult` — orchestrator/src/waves/worktree.ts
- `integrateWave` — orchestrator/src/waves/worktree.ts
- `worktreeExists` — orchestrator/src/waves/worktree.ts

## orchestrator/src/waves/parallel (W11-003)

- `ParallelTicket` — orchestrator/src/waves/parallel.ts
- `ExecResult` — orchestrator/src/waves/parallel.ts
- `ParallelDeps` — orchestrator/src/waves/parallel.ts
- `ParallelOpts` — orchestrator/src/waves/parallel.ts
- `ParallelResult` — orchestrator/src/waves/parallel.ts
- `runWaveParallel` — orchestrator/src/waves/parallel.ts

## orchestrator/src/gate-runner/review-verdict (W13-001)

- `CLEAN_SENTINEL` — orchestrator/src/gate-runner/review-verdict.ts
- `SYNTHESIS_LIMIT_BYTES` — orchestrator/src/gate-runner/review-verdict.ts
- `VerdictKind` — orchestrator/src/gate-runner/review-verdict.ts
- `ReviewVerdict` — orchestrator/src/gate-runner/review-verdict.ts
- `classifyReviewOutput` — orchestrator/src/gate-runner/review-verdict.ts
- `Finding` — orchestrator/src/gate-runner/review-verdict.ts
- `OverrideEntry` — orchestrator/src/gate-runner/review-verdict.ts
- `ReviewBase` — orchestrator/src/gate-runner/review-verdict.ts

## orchestrator/src/gate-runner/codes (W20-003)

- `GateOutcome` — orchestrator/src/gate-runner/codes.ts
- `GATE_OUTCOMES` — orchestrator/src/gate-runner/codes.ts
- `GateVerdict` — orchestrator/src/gate-runner/codes.ts
- `VERDICT_CODES` — orchestrator/src/gate-runner/codes.ts
- `verdictCode` — orchestrator/src/gate-runner/codes.ts
- `deriveGateOutcome` — orchestrator/src/gate-runner/codes.ts
- `gateCode` — orchestrator/src/gate-runner/codes.ts

Каталог исходов и null-гарантии: [docs/GATE_CODES.md](GATE_CODES.md); спек —
[docs/specs/gates/spec.md](specs/gates/spec.md) (gates.7).

## orchestrator/src/router/quota (W13-002)

- `RESERVE_FLOOR_PERCENT` — orchestrator/src/router/quota.ts
- `SCORE_CAP` — orchestrator/src/router/quota.ts
- `MAX_AUTO_RESUME_MS` — orchestrator/src/router/quota.ts
- `RESUME_GRACE_MS` — orchestrator/src/router/quota.ts
- `QuotaWindow` — orchestrator/src/router/quota.ts
- `QuotaReport` — orchestrator/src/router/quota.ts
- `windowRemainingPercent` — orchestrator/src/router/quota.ts
- `windowScore` — orchestrator/src/router/quota.ts
- `quotaScore` — orchestrator/src/router/quota.ts
- `isExhausted` — orchestrator/src/router/quota.ts
- `hasRunway` — orchestrator/src/router/quota.ts
- `scheduleQuotaResume` — orchestrator/src/router/quota.ts
- `RankResult` — orchestrator/src/router/quota.ts
- `rankCandidates` — orchestrator/src/router/quota.ts
- `QuotaTracker` — orchestrator/src/router/quota.ts

## orchestrator/src/memory/checkpoint (W14-001)

- `CHECKPOINT_PAYLOADS` — orchestrator/src/memory/checkpoint.ts
- `CHUNK_BYTES` — orchestrator/src/memory/checkpoint.ts
- `CheckpointEntry` — orchestrator/src/memory/checkpoint.ts
- `JournalFrontier` — orchestrator/src/memory/checkpoint.ts
- `CheckpointManifest` — orchestrator/src/memory/checkpoint.ts
- `VerifyResult` — orchestrator/src/memory/checkpoint.ts
- `sha256Stream` — orchestrator/src/memory/checkpoint.ts
- `journalPrefixSha256` — orchestrator/src/memory/checkpoint.ts
- `journalFrontier` — orchestrator/src/memory/checkpoint.ts
- `createCheckpoint` — orchestrator/src/memory/checkpoint.ts
- `verifyCheckpoint` — orchestrator/src/memory/checkpoint.ts
- `copyCheckpoint` — orchestrator/src/memory/checkpoint.ts

## orchestrator/src/memory/hygiene (W14-002)

- `EntryKind` — orchestrator/src/memory/hygiene.ts
- `AdmissionResult` — orchestrator/src/memory/hygiene.ts
- `PruneResult` — orchestrator/src/memory/hygiene.ts
- `classifyMemoryEntry` — orchestrator/src/memory/hygiene.ts
- `admitEntry` — orchestrator/src/memory/hygiene.ts
- `pruneCompleted` — orchestrator/src/memory/hygiene.ts
- `MemoryHygiene` — orchestrator/src/memory/hygiene.ts

## workers/design-worker/src/design (M10-001)

- `PALETTE` — workers/design-worker/src/design.ts
- `TokenName` — workers/design-worker/src/design.ts
- `canonicalHex` — workers/design-worker/src/design.ts
- `EngineComponent` — workers/design-worker/src/design.ts
- `EngineDesignOutput` — workers/design-worker/src/design.ts
- `NormalizedComponent` — workers/design-worker/src/design.ts
- `NormalizeResult` — workers/design-worker/src/design.ts
- `normalizeDesign` — workers/design-worker/src/design.ts

## workers/gtm-worker/src/gtm (M10-002)

- `GtmClaim` — workers/gtm-worker/src/gtm.ts
- `GtmInput` — workers/gtm-worker/src/gtm.ts
- `GtmFile` — workers/gtm-worker/src/gtm.ts
- `GtmResult` — workers/gtm-worker/src/gtm.ts
- `HYPE_WORDS` — workers/gtm-worker/src/gtm.ts
- `hypeWithoutMetric` — workers/gtm-worker/src/gtm.ts
- `isMarketingPath` — workers/gtm-worker/src/gtm.ts
- `buildGtm` — workers/gtm-worker/src/gtm.ts
- `checkHonesty` — workers/gtm-worker/src/gtm.ts

## orchestrator/src/budget/report (M10-003)

- `GroupTotals` — orchestrator/src/budget/report.ts
- `BudgetFlag` — orchestrator/src/budget/report.ts
- `BudgetReport` — orchestrator/src/budget/report.ts
- `buildBudgetReport` — orchestrator/src/budget/report.ts
- `renderBudgetMarkdown` — orchestrator/src/budget/report.ts

## client/src/components/attention (M10-004)

- `SessionState` — client/src/components/attention.ts
- `SessionInfo` — client/src/components/attention.ts
- `ATTENTION_PRIORITY` — client/src/components/attention.ts
- `needsAttention` — client/src/components/attention.ts
- `attentionQueue` — client/src/components/attention.ts
- `nextAttention` — client/src/components/attention.ts
- `markRead` — client/src/components/attention.ts
- `AttentionQueueProps` — client/src/components/AttentionQueue.tsx
- `AttentionQueue` — client/src/components/AttentionQueue.tsx

## client/src/components/session-store (W15-001)

- `SESSIONS_STORAGE_KEY` — client/src/components/session-store.ts
- `parseSessions` — client/src/components/session-store.ts
- `serializeSessions` — client/src/components/session-store.ts
- `openSession` — client/src/components/session-store.ts
- `SessionStorage` — client/src/components/session-store.ts
- `loadSessions` — client/src/components/session-store.ts
- `saveSessions` — client/src/components/session-store.ts

## workers/design-worker/src/server (W15-002)

- `DesignServerOpts` — workers/design-worker/src/server.ts
- `DesignServerHandle` — workers/design-worker/src/server.ts
- `startDesignServer` — workers/design-worker/src/server.ts

## workers/gtm-worker/src/server (W15-003)

- `GtmServerOpts` — workers/gtm-worker/src/server.ts
- `GtmServerHandle` — workers/gtm-worker/src/server.ts
- `startGtmServer` — workers/gtm-worker/src/server.ts

## orchestrator/src/budget/journal (W15-004)

- `UsageJournalError` — orchestrator/src/budget/journal.ts
- `validateUsageRecord` — orchestrator/src/budget/journal.ts
- `UsageJournal` — orchestrator/src/budget/journal.ts
- `replayLedger` — orchestrator/src/budget/journal.ts

## orchestrator/src/mlog/client (W16-001, W16-002)

Методы `MlogClient` поверх релизного CLI (пин intake **0.43.0** с 2026-12-23, `scripts/fetch-mlog.sh`; surface 0.42.0 совместим — переход проверен живым прогоном; экспорт класса уже перечислен выше):
`wavePlan`, `waveReport` (MX-003), `skillAdd`, `skillFind`, `skillApprove`, `skillList`
(MX-006), `graphCompile`, `graphParse` (MX-005).

## orchestrator/src/waves/mlog-wave (W16-002)

- `MLOG_WAVE_FIELDS` — orchestrator/src/waves/mlog-wave.ts
- `MlogWaveStatus` — orchestrator/src/waves/mlog-wave.ts
- `MlogPauseReason` — orchestrator/src/waves/mlog-wave.ts
- `MlogWaveTicket` — orchestrator/src/waves/mlog-wave.ts
- `TicketSource` — orchestrator/src/waves/mlog-wave.ts
- `UsageSource` — orchestrator/src/waves/mlog-wave.ts
- `ProjectOpts` — orchestrator/src/waves/mlog-wave.ts
- `projectWaveTickets` — orchestrator/src/waves/mlog-wave.ts
- `unprojectStatus` — orchestrator/src/waves/mlog-wave.ts
- `MlogWavePlan` — orchestrator/src/waves/mlog-wave.ts
- `WaveCall` — orchestrator/src/waves/mlog-wave.ts
- `parseWaveError` — orchestrator/src/waves/mlog-wave.ts
- `AttemptEvent` — orchestrator/src/waves/mlog-wave.ts
- `MlogWaveRuntime` — orchestrator/src/waves/mlog-wave.ts

## orchestrator/src/skills/registry (W16-003)

Фронтматтер SKILL.md: запись YAML (`name:`/`description:` читаются реестром Metalogos),
чтение обеих форм — YAML и исторической JSON. Экспорты `parseSkillMd`, `renderSkillMd`
перечислены в секции W10-001 выше; поведение изменено нарядом W16-003.

## orchestrator/src/auth/persist (W17-001)

Персистентность auth: JSON-файлы, атомарная запись (tmp+fsync+rename), fail-closed
загрузка (повреждённый файл → `PERSIST_LOAD_FAILED` с путём; отсутствующий →
пустое хранилище). Пароли на диск не попадают (только scrypt-хеш).

- `PersistLoadError` — orchestrator/src/auth/persist.ts
- `JsonFileStore` — orchestrator/src/auth/persist.ts
- `jsonFileStore` — orchestrator/src/auth/persist.ts
- `parseUserRecords` — orchestrator/src/auth/persist.ts
- `parseSessionRecords` — orchestrator/src/auth/persist.ts
- `openPersistentUserStore` — orchestrator/src/auth/persist.ts
- `openPersistentSessionStore` — orchestrator/src/auth/persist.ts

W19-008: openPersistentSessionStore держит cross-process свежесть — get()
перечитывает файл сессий (источник истины между auth- и feed-процессами);
opt-out crossProcess:false возвращает локальную карту (семантика W17-001).
mtime не используется: на квантованных ФС он маскирует изменения (проверено).
Ошибка чтения пробрасывается fail-closed.

## orchestrator/src/auth/server (W17-001)

HTTP-сервис auth (node:http, без runtime-зависимостей): GET /health;
POST /auth/register → 201 + cookie (409 дубликат, 400 слабый ввод);
POST /auth/login → 200 + cookie / 401; POST /auth/logout — идемпотентный,
серверная инвалидация; GET /auth/me → 200 / 401. Cookie: HttpOnly + SameSite=Lax
+ Path=/ + Max-Age (+Secure). Тело > 1 MiB → 413, невалидный JSON → 400,
404/405. Entry: `main.ts` (PORT 8783, STAPEL_AUTH_DIR → .data/auth).

- `AuthServerOpts` — orchestrator/src/auth/server.ts
- `AuthServerHandle` — orchestrator/src/auth/server.ts
- `validateCredentialsInput` — orchestrator/src/auth/server.ts
- `startAuthServer` — orchestrator/src/auth/server.ts

## orchestrator/src/auth/users, session (W17-001, аддитивно)

Хранилища расширяются опциями seed/onChange (+ `records()`); in-memory
поведение по умолчанию сохранено (auth.test 8/8 без изменений).

- `UserStoreOpts` — orchestrator/src/auth/users.ts
- `SessionStoreOpts` — orchestrator/src/auth/session.ts

## orchestrator/src/sessions/feed (W17-002)

Реестр состояний сессий (контракт L1 attention.ts) + append-only журнал
событий с монотонным seq (cap 1000). События failover ModelRouter (MX-002)
записываются без изменения состояния; transition в 'read' только из 'unread';
мост `routerFeedBridge` проглатывает FEED_SESSION_NOT_FOUND (фид не роняет
роутер), onExhausted → failed.

- `SessionState` — orchestrator/src/sessions/feed.ts
- `SESSION_STATES` — orchestrator/src/sessions/feed.ts
- `FeedSession` — orchestrator/src/sessions/feed.ts
- `FeedEventKind` — orchestrator/src/sessions/feed.ts
- `FeedEvent` — orchestrator/src/sessions/feed.ts
- `FeedInputError` — orchestrator/src/sessions/feed.ts
- `SessionNotFoundError` — orchestrator/src/sessions/feed.ts
- `ReadNotUnreadError` — orchestrator/src/sessions/feed.ts
- `ROUTER_EVENT_TYPES` — orchestrator/src/sessions/feed.ts
- `SessionFeedOpts` — orchestrator/src/sessions/feed.ts
- `SessionFeed` — orchestrator/src/sessions/feed.ts
- `routerFeedBridge` — orchestrator/src/sessions/feed.ts

## orchestrator/src/sessions/server (W17-002)

HTTP-сервис фида (node:http): GET /health; GET /sessions → {sessions, seq};
GET /events?since=N → {events, seq} (невалидный since → 400);
POST /sessions (upsert); POST /sessions/transition (404/409);
POST /sessions/router-event (400/404). 413/400/404/405 — семантика
design/gtm-сервисов. Entry: `main.ts` (PORT 8784, фид in-memory).

- `SessionServerOpts` — orchestrator/src/sessions/server.ts
- `SessionServerHandle` — orchestrator/src/sessions/server.ts
- `parseSince` — orchestrator/src/sessions/server.ts
- `startSessionServer` — orchestrator/src/sessions/server.ts

## client/src/components/feed (W17-003)

Живой фид в App: опрос GET /sessions (транспорт инъектируется), fail-closed
разбор снимка (валидация сессий переиспользует parseSessions), слияние с
локальным состоянием: фид авторитетен, локальный 'read' не перезаписывается
фидовым 'unread' (overlay прочтения), локальные-only сессии сохраняются.

- `FeedSnapshot` — client/src/components/feed.ts
- `FeedPoll` — client/src/components/feed.ts
- `FeedResponse` — client/src/components/feed.ts
- `FeedFetcher` — client/src/components/feed.ts
- `parseFeedSnapshot` — client/src/components/feed.ts
- `pollFeed` — client/src/components/feed.ts
- `mergeFeedSessions` — client/src/components/feed.ts

## client/src/components/auth-api (W18-003)

Клиентские обёртки auth-роутов W17-001: POST /auth/register|login|logout и
GET /auth/me c credentials:'include' (HttpOnly-cookie stapel_sid); инъектируемый
транспорт AuthFetcher (тесты без сети); база — VITE_AUTH_URL ?? '/auth'
(DEFAULT_AUTH_BASE); типизированные коды AuthErrorCode по ответам сервера
(INVALID_INPUT 400 / DUPLICATE_REGISTRATION 409 / INVALID_CREDENTIALS 401 /
UNAUTHENTICATED 401) плюс UNREACHABLE (сеть) и INVALID_RESPONSE (форма ответа) —
fail-closed, без догадок; пароль не сохраняется в localStorage.

- `AuthUser` — client/src/components/auth-api.ts
- `AuthErrorCode` — client/src/components/auth-api.ts
- `AuthResult` — client/src/components/auth-api.ts
- `LogoutResult` — client/src/components/auth-api.ts
- `AuthResponse` — client/src/components/auth-api.ts
- `AuthRequestInit` — client/src/components/auth-api.ts
- `AuthFetcher` — client/src/components/auth-api.ts
- `authFetch` — client/src/components/auth-api.ts
- `DEFAULT_AUTH_BASE` — client/src/components/auth-api.ts
- `authBase` — client/src/components/auth-api.ts
- `register`, `login`, `fetchMe`, `logout` — client/src/components/auth-api.ts

## client/src/components/AuthGate (W18-003, аддитивно)

JSX-рендер по gateDecision: show-app → children, show-locked → экран блокировки,
show-login → форма вход/регистрация (переключение режима, валидация полей
validateCredentials, disabled при занятости). Чистая логика M1 (gateDecision,
validateCredentials, AUTH_COOKIE) не менялась; добавлена authErrorText(code,
fields?) — детерминированные русские сообщения на все 6 кодов AuthErrorCode
(исчерпывающий switch, default-never под strict). app.tsx: гейт оборачивает App,
fetchMe при монтировании (fail-closed), перепроверка /auth/me после логина,
«Выйти» в сайдбаре. DOM-тест-раннера в клиенте нет — рендер проверен tsc +
vite build, тесты — чистая логика (раскрыто в limitations #15).

- `AuthGateFormProps` — client/src/components/AuthGate.tsx
- `AuthGate` — client/src/components/AuthGate.tsx
- `authErrorText` — client/src/components/AuthGate.tsx

## orchestrator/src/sessions/persist (W18-004)

Персистентность фида по пользователям: JSON-файл <dir>/<санитизированный
userId>.json (feedFileName: [A-Za-z0-9_-], прочее → '_'), атомарная запись
tmp+fsync+rename через jsonFileStore из auth/persist.ts (семантика W17-001 —
импорт, auth-код не менялся); fail-closed загрузка: повреждённый файл или
запись неверной формы → FEED_PERSIST_LOAD_FAILED с путём; отсутствующий файл →
пустое состояние пользователя; seq хранится в файле — монотонность переживает
перезапуск; parseFeedState валидирует version/userId/сессии/события/seq ≥ max
seq событий.

- `FEED_PERSIST_VERSION` — orchestrator/src/sessions/persist.ts
- `FeedPersistState` — orchestrator/src/sessions/persist.ts
- `FeedPersistLoadError` — orchestrator/src/sessions/persist.ts
- `FeedPersistSaveError` — orchestrator/src/sessions/persist.ts
- `feedFileName` — orchestrator/src/sessions/persist.ts
- `parseFeedState` — orchestrator/src/sessions/persist.ts
- `FeedStore` — orchestrator/src/sessions/persist.ts
- `openFeedStore` — orchestrator/src/sessions/persist.ts

## orchestrator/src/sessions/feed (W18-004, аддитивно)

Аддитивно к W17-002: opts.restore (засев sessions/events/seq из хранилища,
защита — хвост журнала не длиннее cap, seq не меньше максимального seq событий)
+ SessionFeed.exportState() (глубокие копии для сериализации) +
FEED_EVENT_KINDS (закрытый набор FeedEventKind для fail-closed валидации
персистентности). In-memory дефолт сохранён: без opts.restore поведение
W17-002 не меняется.

- `FEED_EVENT_KINDS` — orchestrator/src/sessions/feed.ts
- `FeedRestoreState` — orchestrator/src/sessions/feed.ts

## orchestrator/src/sessions/server (W18-004)

Сервис стал персональным: все роуты кроме GET /health требуют валидную
cookie-сессию stapel_sid (sessionStoreAuth поверх SessionStore W17-001 —
импорт, auth-код не менялся); без/мусорная/просроченная сессия →
401 UNAUTHENTICATED. Фиды по пользователям (FeedUserStore): inMemoryUserFeeds —
семантика W17-002 (перезапуск процесса очищает реестр), persistentUserFeeds(dir) —
STAPEL_FEED_DIR (.data/sessions): ленивая fail-closed загрузка (повреждённый
файл → 500 FEED_PERSIST_LOAD_FAILED с путём, отказ локален), атомарная фиксация
после каждой мутации (сбой записи → 500 FEED_PERSIST_SAVE_FAILED). Чужой
sessionId → 404 FEED_SESSION_NOT_FOUND — тот же код, что для несуществующего
(без утечки факта существования). SessionServerOpts: {auth, users, port?, host?}
вместо {feed} — API-изменение в рамках наряда (внешних импортёров нет);
400/404/405/409/413-семантика W17-002 сохранена.

- `FeedAuth` — orchestrator/src/sessions/server.ts
- `sessionStoreAuth` — orchestrator/src/sessions/server.ts
- `FeedUserStoreOpts` — orchestrator/src/sessions/server.ts
- `FeedUserStore` — orchestrator/src/sessions/server.ts
- `inMemoryUserFeeds` — orchestrator/src/sessions/server.ts
- `persistentUserFeeds` — orchestrator/src/sessions/server.ts

## workers/design-worker/src/adapters (W18-005)

Контракт адаптеров дизайн-движков: сырой вывод движка → EngineDesignOutput
(M10-001) → normalizeDesign (design.ts НЕ менялся — нормализатор и brand guard
работают как раньше). AdapterInputError (код ADAPTER_NEEDS_INFO, вопросы);
createAdapterRegistry — реестр с fail-fast на дубликат id (ADAPTER_DUPLICATE_ID);
adaptDesign(registry, engineId, raw): пустой/не-строковый engine и неизвестный
движок → NEEDS_INFO, ошибки адаптера → NEEDS_INFO, далее нормализатор
(OK/REJECTED/NEEDS_INFO). REFERENCE_ADAPTER 'reference-local' — детерминированный
локальный генератор на токенах DESIGN_SPECS §1 БЕЗ внешних зависимостей (ни Date,
ни random): палитра полностью, каркас AppShell/BrandMark/Wordmark +
SectionPanel-1..N (sections 1..8, дефолт 3); raw.colors проходит сквозь —
off-palette HEX отклоняет brand guard нормализатора. Внешние движки — только
после выбора владельца (ТЗ S5, NEEDS_INFO в W18-005). Сервер: POST /adapt
{engine, payload} → OK 200 / REJECTED 422 / NEEDS_INFO 400 (семантика /normalize),
лимит 1 MiB и коды INVALID_JSON/405/404 сохранены; DesignServerOpts.adapters
инъектируется (дефолт — реестр с референсным).

- `DesignEngineAdapter` — workers/design-worker/src/adapters.ts
- `AdapterInputError` — workers/design-worker/src/adapters.ts
- `AdapterRegistry` — workers/design-worker/src/adapters.ts
- `createAdapterRegistry` — workers/design-worker/src/adapters.ts
- `REFERENCE_ADAPTER` — workers/design-worker/src/adapters.ts
- `adaptDesign` — workers/design-worker/src/adapters.ts

## workers/design-worker/src/mlog-engine (W21-001, боевой движок mlog-internal)

Первый боевой дизайн-движок по решению владельца 2026-12-26 (issue #9, ТЗ S5):
внутренний генератор на компонентах Metalogos. `.mlog`-программа из токенов
DESIGN_SPECS §1 (TOKEN/COMPONENT-строки) исполняется реальным релизным бинарём
(MLOG_BIN, пин intake v0.43.0): `mlog check` → `mlog run` (spawnSync, timeout 30s),
вывод разбирается в канонический EngineDesignOutput → штатный normalizeDesign
(design.ts/adapters.ts не меняются). Fail-closed: без MLOG_BIN — AdapterInputError
→ NEEDS_INFO (без имитации); провал check/run/мусор вывода — MlogEngineError
(MLOG_ENGINE_FAILED, fail-loud). Детерминизм: без Date/random; raw.colors —
сквозная передача, off-palette отклоняет brand guard. Изоляция L3: MlogClient (L2)
не импортируется. Спек: docs/specs/design-contract/spec.md (design.5/.6).

- `MLOG_ENGINE_ID` — workers/design-worker/src/mlog-engine.ts
- `MLOG_MAX_SECTIONS` — workers/design-worker/src/mlog-engine.ts
- `MlogEngineError` — workers/design-worker/src/mlog-engine.ts
- `buildDesignProgram` — workers/design-worker/src/mlog-engine.ts
- `parseEngineStdout` — workers/design-worker/src/mlog-engine.ts
- `MlogAdapterOpts` — workers/design-worker/src/mlog-engine.ts
- `createMlogInternalAdapter` — workers/design-worker/src/mlog-engine.ts
- `MLOG_INTERNAL_ADAPTER` — workers/design-worker/src/mlog-engine.ts
- `MLOG_TOKEN_NAMES` — workers/design-worker/src/mlog-engine.ts

## packages/validator (W19-003, общий пакет; обёртки client/orchestrator)

Единая реализация валидатора JSON-схем контрактов (подмножество draft-07 для
machine-graph-v1 и ticket-v1): без runtime-зависимостей и без сборки, подключается
как исходник тонкими обёртками уровней L1/L2 (ТЗ Раздел 5): `client/src/schemas/
validator.ts` и `orchestrator/src/schemas/validator.ts` — только реэкспорт
прежнего публичного API (`validate`, `assertValid`, `SchemaValidationError`,
типы `ValidationIssue`, `Schema`); поведение валидации не менялось, дубль
устранён (limitations #14). Инварианты и регрессия — `packages/validator/README.md`.

## orchestrator/src/gate-runner/review-base (W19-002)

Персистентность ReviewBase между прогонами (limitations #21): JSON-состояние
`ReviewBaseState` {base, declined, updated_at, last_commit, last_verdict};
атомарная запись tmp+fsync+rename; fail-closed загрузка — битый файл/поля →
`ReviewBaseLoadError` (код REVIEW_BASE_LOAD_FAILED), отсутствие файла → дефолт
(base null); in-memory ReviewBase (W13-001) сохранена аддитивно. База двигается
только на CLEAN (`advanceReviewBaseFile`), override только с непустой причиной.
CLI для гейта 04 (python): `show` / `advance --commit --verdict`.

- `ReviewBaseState` — orchestrator/src/gate-runner/review-base.ts
- `ReviewBaseLoadError` — orchestrator/src/gate-runner/review-base.ts
- `defaultReviewBaseState` — orchestrator/src/gate-runner/review-base.ts
- `loadReviewBaseState` — orchestrator/src/gate-runner/review-base.ts
- `saveReviewBaseState` — orchestrator/src/gate-runner/review-base.ts
- `reviewBaseFromState` — orchestrator/src/gate-runner/review-base.ts
- `stateFromReviewBase` — orchestrator/src/gate-runner/review-base.ts
- `advanceReviewBaseFile` — orchestrator/src/gate-runner/review-base.ts

## orchestrator/src/gate-runner/llm-reviewer (W19-002)

Живой LLM-ревьювер гейта 04 через ModelRouter (роль reviewer): конфигурация
только из окружения (STAPEL_REVIEW_PROVIDER_BASE_URL, STAPEL_REVIEW_PROVIDER_KEY_ENV
— имя переменной с ключом, STAPEL_REVIEW_MODEL, STAPEL_REVIEW_TIMEOUT_MS,
STAPEL_REVIEW_MAX_TOKENS); manual-роутер поверх OpenAI-совместимого HttpProvider
(роутер используется как есть); диф от персистентной review-базы до HEAD
(base=null → патч HEAD-коммита); сырой ответ пишется в --output=PATH, а
классифицируется прежним fail-closed гейта 04 (W13-001): сентинел «No findings.»,
пустой ответ → FAILED, авария транспорта/роутера → FAILED (молчание ≠ CLEAN).

- `REVIEWER_ROLE` — orchestrator/src/gate-runner/llm-reviewer.ts
- `ReviewerEnv` — orchestrator/src/gate-runner/llm-reviewer.ts
- `readReviewerEnv` — orchestrator/src/gate-runner/llm-reviewer.ts
- `buildReviewerRouter` — orchestrator/src/gate-runner/llm-reviewer.ts
- `REVIEWER_SYSTEM_PROMPT` — orchestrator/src/gate-runner/llm-reviewer.ts
- `runLlmReview` — orchestrator/src/gate-runner/llm-reviewer.ts
- `collectDiff` — orchestrator/src/gate-runner/llm-reviewer.ts
- `DIFF_CAP_BYTES` — orchestrator/src/gate-runner/llm-reviewer.ts (потолок текста
  дифа 512 KiB: в shallow-клонах CI патч HEAD = всё дерево, превышение усекается
  с явной нотой ревьюверу)

## orchestrator/src/router/quota-scheduler (W19-004)

Opt-in авто-поллинг лимитов провайдеров и планировщик отложенного resume
(limitations #22). `QuotaPoller`: периодический HTTP-опрос целей, parse ответа в
QuotaReport и `QuotaTracker.set` из реальных ответов; ошибка провайдера или
неparsable payload квоту НЕ меняют (события quota_poll_error/rejected); секрет —
из env по имени переменной, без ключа запрос не отправляется (SECRET_MISSING).
`QuotaResumeScheduler`: scheduleQuotaResume (окно ≤16 ч, W13-002) → РЕАЛЬНЫЙ
отложенный таймер на resumeAt с колбэком onResume и отменой cancel/cancelAll;
окно дальше 16 ч или ненадёжный сброс → отказ без таймера
(quota_resume_rejected). Часы, таймеры и fetch инъектируются. Без start()/
schedule() поведение прежнее: recordProviderError — no-op, тиры и sustainable
pace не менялись (W13-002).

- `QuotaPollTarget` — orchestrator/src/router/quota-scheduler.ts
- `QuotaPollEvent` — orchestrator/src/router/quota-scheduler.ts
- `parseQuotaReportJson` — orchestrator/src/router/quota-scheduler.ts
- `QuotaPollerOpts` — orchestrator/src/router/quota-scheduler.ts
- `PollSummary` — orchestrator/src/router/quota-scheduler.ts
- `QuotaPoller` — orchestrator/src/router/quota-scheduler.ts
- `ResumeSchedulerEvent` — orchestrator/src/router/quota-scheduler.ts
- `ResumeSchedulerOpts` — orchestrator/src/router/quota-scheduler.ts
- `QuotaResumeScheduler` — orchestrator/src/router/quota-scheduler.ts

## orchestrator/src/memory/hot-swap (W19-005, аддитивно)

Типизированный провал verify чекпоинта: `CheckpointVerifyFailedError` (код
CHECKPOINT_VERIFY_FAILED, failures внутри; сообщение совместимо с проверками
W14-001, семантика не менялась: teardown только после verify, старый роутер
нетронут). `currentRouter()` — текущий роутер сессии для сравнения провайдеров.
`pruneAndRecheckpoint(hygiene)` — prune work-log гигиены (W14-002) и НОВЫЙ
чекпоинт сразу после перезаписи журнала (frontier пересчитывается); нечего
удалять → журнал не переписывается, чекпоинт не пересоздаётся. checkpoint.ts и
hygiene.ts используются как есть.

- `CheckpointVerifyFailedError` — orchestrator/src/memory/hot-swap.ts

## orchestrator/src/waves/runner (W19-005, opt-in)

`RunnerSwapConfig` — авто-интеграция verifiedSwap в WaveRunner (limitations #23):
сессия + nextRouter(наряд) + инъекция verify; если роутер наряда отличается от
текущего роутера сессии — verifiedSwap до шага (verify перед сменой, W14-001);
провал verify → волна останавливается честно: наряд и остаток —
PAUSED_ESCALATION (WAVE_STOPPED), события swap_done / swap_verify_failed, старый
роутер цел, шаг не исполняется. Без конфига поведение WaveRunner прежнее.

- `RunnerSwapConfig` — orchestrator/src/waves/runner.ts

## client/src/components/feed (W19-008, аддитивно)

`defaultFeedFetcher` — транспорт pollFeed по умолчанию: fetch c
credentials:'include', cookie-сессия stapel_sid доходит до фида (e2e «логин →
свой фид», limitations #28). vite dev-proxy ведёт теперь и /auth на auth-сервис
(ORCH_AUTH_URL, дефолт 127.0.0.1:8783): логин same-origin, cookie ставится на
origin приложения; /api по-прежнему ведёт на сервис фида (ORCH_SESSIONS_URL).

- `defaultFeedFetcher` — client/src/components/feed.ts

## orchestrator/src/projects/registry (W22-001, реестр проектов)

Мультипроектность L2 (линия ① владельца 2026-12-26): проект = { projectId, имя,
граф machine-graph-v1, router-конфиг (W22-002), метки времени }; хранение — JSON
на владельца (jsonFileStore из auth/persist.ts, атомарная запись, fail-closed
PROJECTS_PERSIST_LOAD_FAILED/SAVE). Засев проектом по умолчанию `stapel-mvp`
(обратная совместимость); изоляция владельцев — чужой projectId неразличим с
несуществующим (null/404, без утечки). projectId — детерминированный слаг с
транслитерацией кириллицы («Вторая машина» → `vtoraya-mashina`), коллизия —
числовой суффикс. Граф валидируется схемой machine-graph-v1 (общий пакет
W19-003) при создании и загрузке.

- `PROJECTS_PERSIST_VERSION` — orchestrator/src/projects/registry.ts
- `DEFAULT_PROJECT_ID` — orchestrator/src/projects/registry.ts
- `DEFAULT_PROJECT_NAME` — orchestrator/src/projects/registry.ts
- `ProjectRecord` — orchestrator/src/projects/registry.ts
- `ProjectsState` — orchestrator/src/projects/registry.ts
- `ProjectInputError` — orchestrator/src/projects/registry.ts (PROJECTS_INVALID_INPUT)
- `ProjectNotFoundError` — orchestrator/src/projects/registry.ts (PROJECT_NOT_FOUND)
- `ProjectsPersistLoadError` — orchestrator/src/projects/registry.ts (PROJECTS_PERSIST_LOAD_FAILED)
- `ProjectsPersistSaveError` — orchestrator/src/projects/registry.ts (PROJECTS_PERSIST_SAVE_FAILED)
- `projectsFileName` — orchestrator/src/projects/registry.ts
- `transliterate` — orchestrator/src/projects/registry.ts
- `projectSlug` — orchestrator/src/projects/registry.ts
- `parseProjectsState` — orchestrator/src/projects/registry.ts
- `ProjectsStore` — orchestrator/src/projects/registry.ts
- `openProjectsStore` — orchestrator/src/projects/registry.ts
- `ProjectRegistryOpts` — orchestrator/src/projects/registry.ts
- `ProjectMeta` — orchestrator/src/projects/registry.ts
- `projectMeta` — orchestrator/src/projects/registry.ts
- `ProjectRegistry` — orchestrator/src/projects/registry.ts
- `persistentProjectRegistry` — orchestrator/src/projects/registry.ts

## orchestrator/src/projects/server (W22-001, HTTP-сервис реестра)

HTTP-сервис реестра (порт 8785): GET /health открыт; GET /projects (мета без
графов), POST /projects {name, graph?} → 201, GET /projects/:id,
GET /projects/:id/graph — по cookie-сессии stapel_sid (sessionStoreAuth фида,
auth-код не меняется); чужой/несуществующий → 404 PROJECT_NOT_FOUND; коды
400/413/405/404/500 по конвенции фида (W18-004).

- `ProjectsServerOpts` — orchestrator/src/projects/server.ts
- `ProjectsServerHandle` — orchestrator/src/projects/server.ts
- `parseProjectPath` — orchestrator/src/projects/server.ts
- `startProjectsServer` — orchestrator/src/projects/server.ts

## orchestrator/src/projects/router-scope (W22-002, скоуп моделей на проект)

«Проект → RouterConfig»: несколько проектов одновременно на разных моделях.
Контракт ModelRouter не меняется (скоуп — фабрика поверх класса); конфиг —
сериализуемое подмножество (manual/priority + manual-маппинг + chain),
валидация fail-closed (ROUTER_SCOPE_INVALID); hot-swap без перезапуска L2
(кэш сбрасывается на setConfig/clearConfig, паттерн verifiedSwap W14/W19-005);
execute(projectId, req, attribution?) учитывает расход в разрезе projectId
(BudgetLedger.record({project}) + UsageJournal, поле project контракта W15-004;
costUsd — costFor по prices.json, цены DEC-002). Quota-трекер — состояние
инстанса, в проектную конфигурацию не входит.

- `ProjectRouterConfig` — orchestrator/src/projects/router-scope.ts
- `RouterScopeError` — orchestrator/src/projects/router-scope.ts (ROUTER_SCOPE_INVALID)
- `validateProjectRouterConfig` — orchestrator/src/projects/router-scope.ts
- `UsageAttribution` — orchestrator/src/projects/router-scope.ts
- `ProjectRouterScopeOpts` — orchestrator/src/projects/router-scope.ts
- `ProjectRouterScope` — orchestrator/src/projects/router-scope.ts

## orchestrator/src/sessions (W22-003, аддитивно: projectId в фиде)

Фид сессий несёт опциональный projectId (аддитивно, без него поведение
W17/W18 прежнее): FeedSession.projectId, upsert валидирует fail-closed
(FEED_INVALID_INPUT), персистентность разбирает поле; GET /sessions?projectId=X
фильтрует снимок (пустой параметр → 400; без параметра — все сессии владельца).
Новых экспортов нет — расширение существующих контрактов.

## client/src/components/projects-api (W22-003, API проектов клиента)

Тонкий клиент реестра (L1): fail-closed — сеть → unreachable, 401 →
unauthenticated, не-200/мусор → invalid (частичного импорта нет);
credentials:'include' (паттерн W19-008, dev-proxy /projects → 8785); клиент
не граница безопасности — граф перепроверяет loadGraph в App.

- `ProjectMeta` — client/src/components/projects-api.ts
- `ProjectsFetch` — client/src/components/projects-api.ts
- `ProjectsFetcher` — client/src/components/projects-api.ts
- `defaultProjectsFetcher` — client/src/components/projects-api.ts
- `parseProjectMeta` — client/src/components/projects-api.ts
- `listProjects` — client/src/components/projects-api.ts
- `createProject` — client/src/components/projects-api.ts
- `fetchProjectGraph` — client/src/components/projects-api.ts
- `validateProjectName` — client/src/components/projects-api.ts

## client/src/components/ProjectSwitcher (W22-003, переключатель проектов)

Переключатель в панели App: select проектов (подпись «свои модели» при
hasCustomRouter) + создание; чистая проекция switcherView тестируется без DOM
(контракт M1); отказ API не роняет экран — честная ошибка, холст на defaultGraph.

- `ProjectSwitcherProps` — client/src/components/ProjectSwitcher.tsx
- `SwitcherView` — client/src/components/ProjectSwitcher.tsx
- `switcherView` — client/src/components/ProjectSwitcher.tsx
- `ProjectSwitcher` — client/src/components/ProjectSwitcher.tsx

## workers/sandbox-worker/src/runner (W23-002, L3-песочница на Metalogos)

Изолированное исполнение .mlog НА КОМПОНЕНТАХ METALOGOS (вывод разведки
W23-001): файловый контур держит релизный бинарь (fs_gate №475, sandbox
№131/№252, deny №455, HARD-deny образа); воркер изолирует каталог прогона
(mkdtemp = CWD бинаря, METALOGOS_DATA_DIR внутрь) и классифицирует вердикт по
громким кодам. Fail-closed: без MLOG_BIN — SandboxInputError (без имитации);
провал spawn/timeout — SandboxRunError (fail-loud). Блокировка песочницы —
результат (verdict), не ошибка сервиса. Изоляция L3: MlogClient (L2) не
импортируется (паттерн W21-001).

- `SANDBOX_ENGINE_ID` — workers/sandbox-worker/src/runner.ts
- `SPAWN_TIMEOUT_MS` — workers/sandbox-worker/src/runner.ts
- `MAX_STDOUT_BYTES` — workers/sandbox-worker/src/runner.ts
- `SandboxVerdict` — workers/sandbox-worker/src/runner.ts
- `SandboxInputError` — workers/sandbox-worker/src/runner.ts (SANDBOX_INPUT_INVALID)
- `SandboxRunError` — workers/sandbox-worker/src/runner.ts (SANDBOX_RUN_FAILED)
- `classifyRun` — workers/sandbox-worker/src/runner.ts
- `SandboxRunOpts` — workers/sandbox-worker/src/runner.ts
- `SandboxRunResult` — workers/sandbox-worker/src/runner.ts
- `runMlogSandbox` — workers/sandbox-worker/src/runner.ts
- `readArtifact` — workers/sandbox-worker/src/runner.ts

## workers/sandbox-worker/src/server (W23-002, HTTP-сервис песочницы)

HTTP-сервис L3-песочницы (порт 8786): GET /health; POST /run {source,
command?: run|check} → 200 c verdict для ЛЮБОГО исхода песочницы (ok /
sandbox_violation / sensitive_path / security_invariant / program_error /
check_failed), 400 SANDBOX_INPUT_INVALID|INVALID_JSON, 413 (>1 MiB), 405/404,
500 SANDBOX_RUN_FAILED.

- `SandboxServerOpts` — workers/sandbox-worker/src/server.ts
- `SandboxServerHandle` — workers/sandbox-worker/src/server.ts
- `startSandboxServer` — workers/sandbox-worker/src/server.ts

## local-companion/src/git-layer (W23-003, git-слой «локального GitHub»)

Bare-репозиторий на проект в рабочей папке владельца: initProject (идемпотентно),
snapshot (add -A + commit; пустой снимок — честный null), history (новые сверху),
checkoutSnapshot (изолированный каталог, существующий — отказ без затирания;
опора verified-checkpoint W14-001 и BASELINE M11). Fail-closed: projectId —
только слаг [a-z0-9-] (без '..'/абсолютных), все пути внутри rootDir; провал
git — GitLayerError (fail-loud). НЕ дублирование хостинга: внешний GitHub —
система записи; .git/** в HARD-deny Metalogos (№475) — исполняемый код проекта
историю не портит. Exec инъектируется (паттерн companion.ts), дефолт —
spawnSync без shell; слой локальный, push/remote нет.

- `GitExecResult` — local-companion/src/git-layer.ts
- `GitExec` — local-companion/src/git-layer.ts
- `defaultGitExec` — local-companion/src/git-layer.ts
- `GitLayerInputError` — local-companion/src/git-layer.ts (GIT_LAYER_INPUT_INVALID)
- `GitLayerError` — local-companion/src/git-layer.ts (GIT_LAYER_FAILED)
- `validateProjectId` — local-companion/src/git-layer.ts
- `GitLayerOpts` — local-companion/src/git-layer.ts
- `SnapshotResult` — local-companion/src/git-layer.ts
- `HistoryEntry` — local-companion/src/git-layer.ts
- `ProjectGitLayer` — local-companion/src/git-layer.ts
