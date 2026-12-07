import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGtm, checkHonesty, hypeWithoutMetric, isMarketingPath, type GtmClaim } from './gtm.ts';

const claims: GtmClaim[] = [
  { claim: 'Экспорт графа machine-graph-v1 из холста', evidence: 'client/src/canvas/graph-utils.ts', verified_by: 'W02-001' },
  { claim: 'Необратимые carriers без permit отклоняются до действия', evidence: 'orchestrator/src/sandbox/mlog-sandbox.test.ts', verified_by: 'W07-001' },
];
const exists = (p: string) => claims.some((c) => c.evidence === p);

test('генерация: OK, пути только marketing/**, каждое утверждение с evidence', () => {
  const res = buildGtm({ product: 'STAPEL', claims }, { exists });
  assert.equal(res.status, 'OK');
  if (res.status !== 'OK') return;
  assert.deepEqual(res.files.map((f) => f.path), ['marketing/landing.md', 'marketing/seo.json']);
  for (const f of res.files) assert.ok(isMarketingPath(f.path));
  const landing = res.files[0].content;
  for (const c of claims) {
    assert.ok(landing.includes(`- ${c.claim} — evidence: \`${c.evidence}\` (verified: ${c.verified_by})`));
  }
  assert.ok(landing.includes('Черновик GTM'));
  const seo = JSON.parse(res.files[1].content);
  assert.deepEqual(seo.evidence, claims.map((c) => c.evidence));
});

test('пустые claims → NEEDS_INFO (маркетинг не обгоняет инженерию)', () => {
  const res = buildGtm({ product: 'STAPEL', claims: [] }, { exists });
  assert.equal(res.status, 'NEEDS_INFO');
  const noProduct = buildGtm({ product: '', claims }, { exists });
  assert.equal(noProduct.status, 'NEEDS_INFO');
});

test('несуществующий evidence → REJECTED', () => {
  const res = buildGtm(
    { product: 'STAPEL', claims: [{ claim: 'X', evidence: 'no/such/file.ts', verified_by: 'W00-001' }] },
    { exists },
  );
  assert.equal(res.status, 'REJECTED');
  if (res.status !== 'REJECTED') return;
  assert.ok(res.errors.some((e) => e.includes('не существует')));
});

test('hype без метрики в claim → REJECTED; с метрикой — проходит', () => {
  const bad = buildGtm(
    { product: 'S', claims: [{ claim: 'Работает просто и легко', evidence: claims[0].evidence, verified_by: 'W02-001' }] },
    { exists },
  );
  assert.equal(bad.status, 'REJECTED');
  const ok = buildGtm(
    { product: 'S', claims: [{ claim: 'Отклик 120 мс на запрос', evidence: claims[0].evidence, verified_by: 'W02-001' }] },
    { exists },
  );
  assert.equal(ok.status, 'OK');
  assert.equal(hypeWithoutMetric('просто отлично'), 'hype «просто» без метрики');
  assert.equal(hypeWithoutMetric('за 120 мс просто отлично'), null);
  assert.equal(hypeWithoutMetric('обычная строка'), null);
});

test('checkHonesty: сгенерированный лендинг проходит, нарушения ловятся', () => {
  const res = buildGtm({ product: 'STAPEL', claims }, { exists });
  assert.equal(res.status, 'OK');
  if (res.status !== 'OK') return;
  const landing = res.files[0].content;
  assert.deepEqual(checkHonesty(landing, claims, { exists }), []);

  const noEvidence = landing.replace(/ — evidence: `[^`]+` \(verified: [^)]+\)/, '');
  assert.ok(checkHonesty(noEvidence, claims, { exists }).some((v) => v.includes('без evidence-цитаты')));

  const foreign = landing.replace(claims[0].evidence, 'docs/claims.json');
  assert.ok(checkHonesty(foreign, claims, { exists }).some((v) => v.includes('отсутствует в claims.json')));

  const missing = landing.replace(claims[0].evidence, 'ghost.ts');
  // ghost.ts есть в claims? нет — сначала попадёт в «отсутствует в claims.json»
  assert.ok(checkHonesty(missing, claims, { exists }).length > 0);

  const hype = landing + '\nЭто просто революция.\n';
  assert.ok(checkHonesty(hype, claims, { exists }).some((v) => v.includes('hype')));
});

test('checkHonesty: evidence в claims, но файла нет на диске → нарушение', () => {
  const md = '- X — evidence: `a.ts` (verified: W00-001)';
  const v = checkHonesty(md, [{ claim: 'X', evidence: 'a.ts', verified_by: 'W00-001' }], { exists: () => false });
  assert.ok(v.some((x) => x.includes('не существует на диске')));
});

test('isMarketingPath: только marketing/**, без обхода ..', () => {
  assert.equal(isMarketingPath('marketing/landing.md'), true);
  assert.equal(isMarketingPath('marketing/brand/logo.svg'), true);
  assert.equal(isMarketingPath('docs/claims.json'), false);
  assert.equal(isMarketingPath('marketing/../orchestrator/src/router/router.ts'), false);
  assert.equal(isMarketingPath('src/billing/paywall.ts'), false);
});

test('детерминизм: одинаковый вход → одинаковый выход', () => {
  const a = buildGtm({ product: 'STAPEL', claims }, { exists });
  const b = buildGtm({ product: 'STAPEL', claims }, { exists });
  assert.deepEqual(a, b);
});
