// Fan-vote name checking. Run with: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// Astro bundles JSON imports. Plain Node needs this small hook.
registerHooks({
  load: (url, ctx, next) => url.endsWith('.json')
    ? { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}` }
    : next(url, ctx),
});
const { matchName, norm, polls, validNames } = await import('../src/lib/vote-core.ts');
const names = ['Lionel Messi', 'Thomas Müller', 'Emiliano Martínez', 'Lautaro Martínez'];

test('accents and capitals do not matter', () => {
  assert.equal(norm('Müller'), 'muller');
  assert.deepEqual(matchName('thomas muller', names), { kind: 'match', name: 'Thomas Müller' });
});
test('a surname or a typo gets a suggestion, never a silent vote', () => {
  assert.deepEqual(matchName('messi', names), { kind: 'suggest', names: ['Lionel Messi'] });
  assert.equal(matchName('martinez', names).names.length, 2);
  assert.equal(matchName('Lionel Mesi', names).kind, 'suggest');
});
test('links, tags, handles and numbers are refused', () => {
  for (const bad of ['http://spam.example', '<b>x</b>', '@someone', 'call 5551234', 'x']) {
    assert.equal(matchName(bad, names).kind, 'invalid', bad);
  }
});
test('an unknown name goes to review', () => {
  assert.equal(matchName('Zzyzx Qwertov', names).kind, 'unknown');
});
test('every open vote has names to choose from', () => {
  for (const p of polls) if (p.pool.length || p.names.length) assert.ok(validNames(p).length > 0, p.id);
});
