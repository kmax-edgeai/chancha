import { test } from 'node:test';
import assert from 'node:assert/strict';

// Pure re-implementation mirror is avoided; we import the compiled JS if present,
// otherwise this test documents expected behavior. Run after `npm run build`.
import { computeBalance } from '../../dist/lib/balance.js';

const A = (amount, status = 'confirmed') => ({ amount, status });
const G = (amount) => ({ amount });

test('sums only confirmed aportes', () => {
  const b = computeBalance([A(10), A(5, 'pending'), A(15)], []);
  assert.equal(b.total_collected, 25);
});

test('available = collected - spent', () => {
  const b = computeBalance([A(50)], [G(20), G(5)]);
  assert.equal(b.total_spent, 25);
  assert.equal(b.available, 25);
  assert.equal(b.surplus, 25);
  assert.equal(b.deficit, 0);
});

test('deficit when overspent', () => {
  const b = computeBalance([A(10)], [G(30)]);
  assert.equal(b.available, -20);
  assert.equal(b.deficit, 20);
  assert.equal(b.surplus, 0);
});

test('progress_pct capped at 100, null without goal', () => {
  assert.equal(computeBalance([A(200)], [], 100).progress_pct, 100);
  assert.equal(computeBalance([A(25)], [], 100).progress_pct, 25);
  assert.equal(computeBalance([A(25)], []).progress_pct, null);
});
