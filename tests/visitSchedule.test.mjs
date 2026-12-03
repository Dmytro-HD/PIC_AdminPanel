import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertVisitScheduleSaved } from '../src/utils/visitSchedule.js';

test('saving visits rejects an old server that silently drops weekdays and detects missing persistence', () => {
  const visits = [{ networkId: 'store', weekdays: [1, 3] }];
  assert.throws(() => assertVisitScheduleSaved(visits, { _id: 'user' }));
  assert.throws(() => assertVisitScheduleSaved(visits, { visitSchedule: [] }));
  assert.throws(() => assertVisitScheduleSaved(visits, undefined));
  assert.doesNotThrow(() => assertVisitScheduleSaved(visits, { visitSchedule: [{ networkId: 'store', weekdays: [3, 1] }] }));
  assert.doesNotThrow(() => assertVisitScheduleSaved([], { visitSchedule: [] }));
});
