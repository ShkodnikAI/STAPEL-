/**
 * Docs-worker (L3): генерация скелета docs/ нового проекта с перекрёстными ссылками.
 * CLI: npx tsx workers/docs-worker/src/scaffold.ts <dir> — пишет скелет в <dir>/docs.
 * Контракт с оркестратором — FileSpec[] по HTTP/JSON (store.ts принимает готовые файлы).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export interface FileSpec {
  path: string;
  content: string;
}

const NAV = `
---
Навигация: [Устав](PROJECT_CHARTER.md) · [План](ROADMAP.md) · [Состояние](CONTEXT.md) · [Ограничения](limitations.md)
`;

export function scaffoldDocs(projectName: string): FileSpec[] {
  return [
    {
      path: 'docs/PROJECT_CHARTER.md',
      content: `# PROJECT_CHARTER — ${projectName}

> Маркировка: [ЧЕЛОВЕК] — подтверждено владельцем; [ГИПОТЕЗА] — требует подтверждения.

## Название
${projectName}. [ГИПОТЕЗА] — заполняется Архитектором Идей (S1).

## Миссия
[ГИПОТЕЗА] — заполняется на S1 после адаптивного опроса.

## Аудитория, УТП, монетизация, границы V1
[ГИПОТЕЗА] — заполняются на S1–S5; до заполнения разрушающие изменения запрещены.
${NAV}`,
    },
    {
      path: 'docs/ROADMAP.md',
      content: `# ROADMAP — ${projectName}

| Волна | Цель | Статус |
|---|---|---|
| W01 | Скелет docs и репозитория артефактов | DONE |
| W02+ | [ГИПОТЕЗА] — заполняется после Устава | PENDING |
${NAV}`,
    },
    {
      path: 'docs/CONTEXT.md',
      content: `# CONTEXT — ${projectName}

Сжатое состояние для модели: этот файл + нужный срез docs + тело наряда.

## Что есть
Скелет docs/ с перекрёстными ссылками (волна W01).

## Чего нет
Реализации кода; Устав не заполнен (гипотезы). См. [limitations.md](limitations.md).
${NAV}`,
    },
    {
      path: 'docs/limitations.md',
      content: `# limitations — ${projectName}

> Формулировка: «Реализовано X. НЕ реализовано Y. Проверено Z».

1. Реализован скелет docs/. НЕ реализованы код и Устав. Проверено: гейт 05_docs_links.
${NAV}`,
    },
  ];
}

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: scaffold.ts <dir>');
    process.exit(2);
  }
  const files = scaffoldDocs(dir.split(/[\\/]/).pop() || 'project');
  for (const f of files) {
    const p = join(dir, f.path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, f.content, 'utf8');
  }
  console.log(`scaffold: ${files.length} files -> ${dir}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
