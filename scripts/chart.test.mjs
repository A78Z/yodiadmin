import test from 'node:test';
import assert from 'node:assert/strict';
import { niceTicks } from '../lib/chart.ts';

test("l'échelle part de 0, dépasse le maximum et reste courte", () => {
  for (const max of [1, 7, 40, 64.49, 999, 1000, 36265, 455175, 12_000_000]) {
    const ticks = niceTicks(max);
    assert.equal(ticks[0], 0);
    assert.ok(ticks.at(-1) >= max, `${max} sort du graphique : ${ticks}`);
    assert.ok(ticks.length >= 3 && ticks.length <= 6, `${max} : ${ticks}`);
  }
});

test('sans vente, une seule graduation', () => assert.deepEqual(niceTicks(0), [0]));
