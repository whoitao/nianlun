import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { dataset } from '../data/index.ts';
import { loadAssertions, runAssertions } from '../../scripts/assertions.mts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('fixtures/assertions.json 全表回归', () => {
  it('全部断言通过（≥50 条）', () => {
    const assertions = loadAssertions(ROOT);
    expect(assertions.length).toBeGreaterThanOrEqual(50);
    const result = runAssertions(dataset, assertions);
    expect(result.failures).toEqual([]);
    expect(result.passed).toBe(result.total);
  });
});
