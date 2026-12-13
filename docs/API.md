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

Методы `MlogClient` поверх CLI 0.42.0 (экспорт класса уже перечислен выше):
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
