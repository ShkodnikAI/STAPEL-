/**
 * Валидатор JSON-схем (L1, клиентская UX-валидация контрактов) — тонкая обёртка
 * над общим пакетом packages/validator (W19-003): реализация одна, дубля нет.
 * Сервер (orchestrator/src/schemas/validator.ts) перепроверяет независимо:
 * клиент — не граница безопасности. Уровни L1/L2 не смешиваются: общий пакет —
 * исходник без runtime-зависимостей и без сборки (ТЗ Раздел 5, §17.4).
 */
export { validate, assertValid, SchemaValidationError } from '../../../packages/validator/src/validator.ts';
export type { ValidationIssue, Schema } from '../../../packages/validator/src/validator.ts';
