# Варианты компонентной карты основного экрана (2026-12-26)

Первый прогон боевого дизайн-движка `mlog-internal` (W21-001) для основного
экрана. Все три варианта получены живым исполнением релизного бинаря Metalogos
v0.43.0 через HTTP design-worker (`POST /adapt`, `engine: mlog-internal`) —
не имитация; вывод TOKEN/COMPONENT нормализован brand guard (off-palette →
REJECTED). Палитра — DESIGN_SPECS §1 (graphite/paper/brass/brass-ink/steel).

| Вариант | payload | Компоненты | Идея |
| --- | --- | --- | --- |
| A-standart | `{sections:3}` | 6 (AppShell, BrandMark, Wordmark, SectionPanel-1..3) | штатный холст: три рабочие панели |
| B-razvyornutyj | `{sections:6}` | 9 (+SectionPanel-4..6) | развёрнутая компоновка, сетка 3×2 |
| C-minimal | `{sections:1, colors:{accent:#F7F5F0}}` | 4 | фокус-режим: одна панель, акцент paper |

Файлы: `*.json` — ответ нормализатора (status/tokens/components), `*.svg` —
детерминированный макет, отрисованный строго из JSON варианта (без вольных
цветов: только токены палитры). SVG — схема компоновки, а не финальный арт:
реальный холст — в живом превью клиента (vite, MachineCanvas + BlockInspector +
AttentionQueue + фид).

Ограничение честности: движок v0.43.0 варьирует число секций и токены;
вариативность композиции (раскладка, иерархия) — следующий шаг дизайн-движка
(см. ограничения limitations #25).
