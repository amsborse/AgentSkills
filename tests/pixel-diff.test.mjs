import test from 'node:test';
import assert from 'node:assert/strict';
import { diffRawRgbaBuffers } from '../skills/audit-design/scripts/lib/pixel-diff.mjs';

test('diffRawRgbaBuffers detects identical vs shifted motion frames accurately', () => {
  const frameA = {
    width: 2,
    height: 2,
    bpp: 4,
    data: Buffer.from([
      10, 20, 30, 255, 10, 20, 30, 255,
      10, 20, 30, 255, 10, 20, 30, 255,
    ]),
  };
  const same = diffRawRgbaBuffers(frameA, frameA);
  assert.equal(same.changedPixels, 0);
  assert.equal(same.changedPct, 0);

  const frameB = {
    width: 2,
    height: 2,
    bpp: 4,
    data: Buffer.from([
      250, 20, 30, 255, 10, 20, 30, 255,
      10, 20, 30, 255, 10, 20, 30, 255,
    ]),
  };
  const moved = diffRawRgbaBuffers(frameA, frameB);
  assert.equal(moved.changedPixels, 1);
  assert.equal(moved.changedPct, 25);
  assert.equal(moved.maxRgbDelta, 240);
});
