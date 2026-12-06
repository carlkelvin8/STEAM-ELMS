import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MOLECULES, PLANETS, SHAPES } from '../features/ar/ar-data.ts';

describe('ar-data', () => {
  it('defines planets, molecules, and 3D polyhedra for AR labs', () => {
    assert.ok(PLANETS.length >= 8);
    assert.ok(PLANETS.some((p) => p.name === 'Saturn' && p.hasRings));
    assert.ok(Object.keys(MOLECULES).length >= 3);
    assert.ok(Object.keys(SHAPES).length >= 3);
  });
});
