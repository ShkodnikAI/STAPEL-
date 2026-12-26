/**
 * Реестр проектов (L2, W22-001): мультипроектность поверх однопользовательской
 * семантики W18-004. Проект = { projectId, имя, граф machine-graph-v1,
 * router-конфиг (W22-002), метки времени }; хранение — JSON-файл на владельца
 * (паттерн фида: jsonFileStore из auth/persist.ts, атомарная запись
 * tmp+fsync+rename, fail-closed загрузка). Проект по умолчанию: при первом
 * обращении владельца без файла состояние засевается проектом `stapel-mvp`
 * с дефолтным графом (обратная совместимость — существующий однопоектный путь
 * не ломается). Изоляция владельцев: чужой projectId не существует (null),
 * факт существования не утекает. Детерминизм: now() инъектируется,
 * projectId — слаг из имени с числовым суффиксом при коллизии (без random).
 */
import { jsonFileStore } from '../auth/persist.ts';
import { assertValid, SchemaValidationError, type Schema } from '../schemas/validator.ts';

export const PROJECTS_PERSIST_VERSION = 1;
export const DEFAULT_PROJECT_ID = 'stapel-mvp';
export const DEFAULT_PROJECT_NAME = 'Стапель MVP';

export interface ProjectRecord {
  projectId: string;
  name: string;
  /** Граф machine-graph-v1 (валидирован схемой при создании/загрузке). */
  graph: unknown;
  /** Конфигурация моделей проекта (W22-002); null — дефолт инстанса. */
  router: unknown | null;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectsState {
  version: typeof PROJECTS_PERSIST_VERSION;
  ownerId: string;
  projects: ProjectRecord[];
}

/** Ошибка входа: код + список причин (семантика FEED_INVALID_INPUT). */
export class ProjectInputError extends Error {
  readonly code = 'PROJECTS_INVALID_INPUT';
  constructor(public reasons: string[]) {
    super('PROJECTS_INVALID_INPUT: ' + reasons.join('; '));
    this.name = 'ProjectInputError';
  }
}

/** Проект не найден ИЛИ принадлежит другому владельцу — неразличимо (404). */
export class ProjectNotFoundError extends Error {
  readonly code = 'PROJECT_NOT_FOUND';
  constructor(public projectId: string) {
    super(`PROJECT_NOT_FOUND: ${projectId}`);
    this.name = 'ProjectNotFoundError';
  }
}

/** Fail-closed загрузка: код + путь (образец FeedPersistLoadError). */
export class ProjectsPersistLoadError extends Error {
  readonly code = 'PROJECTS_PERSIST_LOAD_FAILED';
  constructor(public path: string, reason: string) {
    super(`PROJECTS_PERSIST_LOAD_FAILED: ${path}: ${reason}`);
    this.name = 'ProjectsPersistLoadError';
  }
}

/** Fail-loud запись: код + путь; состояние в памяти не меняется. */
export class ProjectsPersistSaveError extends Error {
  readonly code = 'PROJECTS_PERSIST_SAVE_FAILED';
  constructor(public path: string, reason: string) {
    super(`PROJECTS_PERSIST_SAVE_FAILED: ${path}: ${reason}`);
    this.name = 'ProjectsPersistSaveError';
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Имя файла владельца: [A-Za-z0-9_-], прочее → '_' (детерминированный
 * безопасный путь, семантика feedFileName).
 */
export function projectsFileName(ownerId: string): string {
  if (typeof ownerId !== 'string' || ownerId.trim() === '') {
    throw new ProjectsPersistLoadError('(ownerId)', 'ownerId: непустая строка');
  }
  return `${ownerId.replace(/[^A-Za-z0-9_-]/g, '_')}.json`;
}

/**
 * Транслитерация кириллицы (детерминированная таблица, без внешних зависимостей):
 * русские имена проектов дают читаемые projectId («Вторая машина» →
 * 'vtoraya-mashina'), а не пустой слаг.
 */
const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z',
  и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

export function transliterate(name: string): string {
  return name.replace(/[а-ё]/g, (ch) => TRANSLIT[ch] ?? ch);
}

/**
 * Слаг projectId из имени: транслитерация кириллицы, нижний регистр,
 * не [a-z0-9] → '-', пустой слаг → 'project'. Коллизия разрешается числовым
 * суффиксом (-2, -3, …) — детерминированно, без random.
 */
export function projectSlug(name: string, taken: ReadonlySet<string>): string {
  const base = transliterate(name.toLowerCase())
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
  let candidate = base;
  for (let n = 2; taken.has(candidate); n += 1) candidate = `${base}-${n}`;
  return candidate;
}

function parseProjectRecord(raw: unknown, graphSchema: Schema): ProjectRecord {
  if (!isRecord(raw)) throw new Error('проект: объект');
  const { projectId, name, graph, router, createdAt, updatedAt } = raw;
  if (typeof projectId !== 'string' || projectId.trim() === '') throw new Error('проект.projectId: непустая строка');
  if (typeof name !== 'string' || name.trim() === '') throw new Error('проект.name: непустая строка');
  // Граф перепроверяется схемой при загрузке: повреждение хранения fail-closed.
  assertValid(graph, graphSchema, `проект[${projectId}].graph`);
  if (router !== null && !isRecord(router)) throw new Error('проект.router: объект или null');
  if (typeof createdAt !== 'number' || !Number.isFinite(createdAt) || createdAt < 0) {
    throw new Error('проект.createdAt: конечное число ≥ 0');
  }
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0) {
    throw new Error('проект.updatedAt: конечное число ≥ 0');
  }
  return { projectId, name, graph, router: router ?? null, createdAt, updatedAt };
}

/** Fail-closed разбор состояния; undefined (нет файла) → null (засев дефолтом). */
export function parseProjectsState(raw: unknown, ownerId: string, graphSchema: Schema): ProjectsState | null {
  if (raw === undefined) return null;
  if (!isRecord(raw)) throw new Error('состояние: объект');
  if (raw.version !== PROJECTS_PERSIST_VERSION) {
    throw new Error(`version: ожидался ${PROJECTS_PERSIST_VERSION}, получен «${String(raw.version)}»`);
  }
  if (raw.ownerId !== ownerId) throw new Error(`ownerId: ожидался «${ownerId}», получен «${String(raw.ownerId)}»`);
  if (!Array.isArray(raw.projects)) throw new Error('projects: массив');
  const projects = raw.projects.map((p) => parseProjectRecord(p, graphSchema));
  const ids = new Set(projects.map((p) => p.projectId));
  if (ids.size !== projects.length) throw new Error('projects: дубли projectId');
  return { version: PROJECTS_PERSIST_VERSION, ownerId, projects };
}

export interface ProjectsStore {
  readonly path: string;
  /** Нет файла → null (реестр засеет дефолт); повреждение → ProjectsPersistLoadError. */
  load(): ProjectsState | null;
  save(state: ProjectsState): void;
}

/** Хранилище одного владельца: <dir>/<projectsFileName(ownerId)>. */
export function openProjectsStore(dir: string, ownerId: string, graphSchema: Schema): ProjectsStore {
  const path = `${dir.replace(/\/+$/, '')}/${projectsFileName(ownerId)}`;
  const store = jsonFileStore<ProjectsState | null>(path, (raw) => parseProjectsState(raw, ownerId, graphSchema));
  return {
    path: store.path,
    load() {
      try {
        return store.load();
      } catch (e) {
        if (e instanceof ProjectsPersistLoadError) throw e;
        const reason = e instanceof Error ? e.message.replace(/^PERSIST_LOAD_FAILED: [^:]*: /, '') : String(e);
        throw new ProjectsPersistLoadError(store.path, reason);
      }
    },
    save(state) {
      try {
        store.save(state);
      } catch (e) {
        throw new ProjectsPersistSaveError(store.path, e instanceof Error ? e.message : String(e));
      }
    },
  };
}

export interface ProjectRegistryOpts {
  /** Схема machine-graph-v1 (клиентская — единственный источник, W19-003). */
  graphSchema: Schema;
  /** Дефолтный граф проекта по умолчанию (docs/machine-graph.json). */
  defaultGraph: unknown;
  /** Фабрика хранилищ владельцев (персистентность или in-memory для тестов). */
  storeFor(ownerId: string): ProjectsStore;
  now?: () => number;
}

export interface ProjectMeta {
  projectId: string;
  name: string;
  hasCustomRouter: boolean;
  createdAt: number;
  updatedAt: number;
}

export function projectMeta(p: ProjectRecord): ProjectMeta {
  return {
    projectId: p.projectId, name: p.name, hasCustomRouter: p.router !== null,
    createdAt: p.createdAt, updatedAt: p.updatedAt,
  };
}

export class ProjectRegistry {
  private cache = new Map<string, ProjectsState>();
  private readonly now: () => number;

  constructor(private opts: ProjectRegistryOpts) {
    this.now = opts.now ?? Date.now;
    // Дефолтный граф обязан быть валиден — иначе fail-closed на старте, не в запросе.
    assertValid(opts.defaultGraph, opts.graphSchema, 'defaultGraph');
  }

  /** Состояние владельца: ленивая загрузка; нет файла → засев проектом по умолчанию. */
  private stateFor(ownerId: string): ProjectsState {
    let state = this.cache.get(ownerId);
    if (state) return state;
    const store = this.opts.storeFor(ownerId);
    const loaded = store.load();
    if (loaded) {
      state = loaded;
    } else {
      const at = this.now();
      state = {
        version: PROJECTS_PERSIST_VERSION,
        ownerId,
        projects: [{
          projectId: DEFAULT_PROJECT_ID,
          name: DEFAULT_PROJECT_NAME,
          graph: this.opts.defaultGraph,
          router: null,
          createdAt: at,
          updatedAt: at,
        }],
      };
      store.save(state); // засев фиксируется сразу: файл владельца существует
    }
    this.cache.set(ownerId, state);
    return state;
  }

  /** Список проектов владельца (мета без графов — лёгкий ответ фида). */
  list(ownerId: string): ProjectMeta[] {
    return this.stateFor(ownerId).projects.map(projectMeta);
  }

  /** Проект владельца; чужой/несуществующий → null (без утечки существования). */
  get(ownerId: string, projectId: string): ProjectRecord | null {
    return this.stateFor(ownerId).projects.find((p) => p.projectId === projectId) ?? null;
  }

  /** Граф проекта; чужой/несуществующий → ProjectNotFoundError. */
  graphOf(ownerId: string, projectId: string): unknown {
    const project = this.get(ownerId, projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    return project.graph;
  }

  /**
   * Создание проекта: name — непустая строка; graph — опционально (иначе
   * дефолтный граф); graph валидируется схемой machine-graph-v1
   * (SCHEMA_VALIDATION_FAILED → ProjectInputError с причинами). Фиксация —
   * атомарная запись; сбой → ProjectsPersistSaveError (проект не создан).
   */
  create(ownerId: string, input: { name?: unknown; graph?: unknown }): ProjectRecord {
    if (!isRecord(input)) throw new ProjectInputError(['вход: объект { name, graph? }']);
    const reasons: string[] = [];
    if (typeof input.name !== 'string' || input.name.trim() === '') reasons.push('name: непустая строка');
    if (input.graph !== undefined) {
      try {
        assertValid(input.graph, this.opts.graphSchema, 'graph');
      } catch (e) {
        if (e instanceof SchemaValidationError) {
          for (const i of e.issues) reasons.push(`graph: ${i.path}: ${i.message}`);
        } else throw e;
      }
    }
    if (reasons.length > 0) throw new ProjectInputError(reasons);
    const state = this.stateFor(ownerId);
    const at = this.now();
    const record: ProjectRecord = {
      projectId: projectSlug(input.name as string, new Set(state.projects.map((p) => p.projectId))),
      name: (input.name as string).trim(),
      graph: input.graph ?? this.opts.defaultGraph,
      router: null,
      createdAt: at,
      updatedAt: at,
    };
    state.projects.push(record);
    this.opts.storeFor(ownerId).save(state);
    return record;
  }

  /**
   * Установка router-конфига проекта (W22-002): конфиг валидирует вызывающий
   * (router-scope), реестр хранит непрозрачный объект и обновляет updatedAt.
   */
  setRouter(ownerId: string, projectId: string, router: unknown): ProjectRecord {
    const state = this.stateFor(ownerId);
    const project = state.projects.find((p) => p.projectId === projectId);
    if (!project) throw new ProjectNotFoundError(projectId);
    project.router = router;
    project.updatedAt = this.now();
    this.opts.storeFor(ownerId).save(state);
    return project;
  }
}

/** Персистентный реестр: JSON-файл на владельца в dir (STAPEL_PROJECTS_DIR). */
export function persistentProjectRegistry(
  dir: string,
  opts: { graphSchema: Schema; defaultGraph: unknown; now?: () => number },
): ProjectRegistry {
  return new ProjectRegistry({
    graphSchema: opts.graphSchema,
    defaultGraph: opts.defaultGraph,
    now: opts.now,
    storeFor: (ownerId) => openProjectsStore(dir, ownerId, opts.graphSchema),
  });
}
