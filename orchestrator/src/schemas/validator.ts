/**
 * Валидатор JSON-схем контрактов Stapel (L2, серверная перепроверка; клиентская
 * UX-валидация — не граница безопасности) — тонкая обёртка над общим пакетом
 * packages/validator (W19-003): реализация одна, дубля нет (limitations #14 закрыт).
 * Подмножество draft-07, достаточное для machine-graph-v1 и ticket-v1.
 * Ошибка валидации наряда/графа = SCHEMA_VALIDATION_FAILED (ТЗ Раздел 1.2).
 */
export { validate, assertValid, SchemaValidationError } from '../../../packages/validator/src/validator.ts';
export type { ValidationIssue, Schema } from '../../../packages/validator/src/validator.ts';
