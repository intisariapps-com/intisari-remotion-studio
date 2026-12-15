import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  easeInOut,
  easeOut,
  parseFirstNumber,
  replaceFirstNumber,
} from '../src/utils/wave3PresetMath.ts';

describe('Wave 3 Presets Math & Utility Suite (TDD Isolation)', () => {
  it('parseFirstNumber dan replaceFirstNumber mengekstrak serta mengganti angka pertama secara deterministik', () => {
    assert.equal(parseFirstNumber('Rp 10 jt'), 10);
    assert.equal(parseFirstNumber('Rp 5,5 jt'), 5.5);
    assert.equal(parseFirstNumber('tanpa angka'), 0);

    assert.equal(replaceFirstNumber('Rp 5 jt', 8.6), 'Rp 9 jt');
    assert.equal(replaceFirstNumber('Rp 0 jt', 10), 'Rp 10 jt');
  });

  it('clamp, easeOut, dan easeInOut selalu terikat di rentang [0..1]', () => {
    assert.equal(clamp(-0.5), 0);
    assert.equal(clamp(1.8), 1);
    assert.equal(easeOut(0), 0);
    assert.equal(easeOut(1), 1);
    assert.ok(easeOut(0.5) > 0.5);
    assert.equal(easeInOut(0), 0);
    assert.equal(easeInOut(0.5), 0.5);
    assert.equal(easeInOut(1), 1);
  });
});
