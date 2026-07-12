import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTotalDeduction, resolveMaterialRate } from '../deductionUtils.js';

test('rate=100 qty=3 => total=300', () => {
  assert.equal(calculateTotalDeduction(100, 3), 300);
});

test('rate=75.5 qty=2 => total=151.0', () => {
  assert.equal(calculateTotalDeduction(75.5, 2), 151);
});

test('changing rate updates total immediately', () => {
  const qty = 4;
  assert.equal(calculateTotalDeduction(10, qty), 40);
  assert.equal(calculateTotalDeduction(12.5, qty), 50);
});

test('changing qty updates total immediately', () => {
  const rate = 9.5;
  assert.equal(calculateTotalDeduction(rate, 2), 19);
  assert.equal(calculateTotalDeduction(rate, 3), 28.5);
});

test('empty/null/non-numeric values do not crash and fallback to 0', () => {
  assert.equal(calculateTotalDeduction(null, 3), 0);
  assert.equal(calculateTotalDeduction(100, ''), 0);
  assert.equal(calculateTotalDeduction('abc', 2), 0);
});

test('resolveMaterialRate prefers numeric category and falls back to steel/cement prices', () => {
  assert.equal(resolveMaterialRate({ categoryValue: '75.5', materialType: 'حديد', steelPrice: 10, cementPrice: 20 }), 75.5);
  assert.equal(resolveMaterialRate({ categoryValue: '', materialType: 'حديد', steelPrice: 10, cementPrice: 20 }), 10);
  assert.equal(resolveMaterialRate({ categoryValue: '', materialType: 'اسمنت', steelPrice: 10, cementPrice: 20 }), 20);
});
