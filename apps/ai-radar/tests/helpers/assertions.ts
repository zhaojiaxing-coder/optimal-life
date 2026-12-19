import assert from 'node:assert/strict';

export type TestCase = {
  name: string;
  fn: () => Promise<void> | void;
};

export async function runSuite(suiteName: string, cases: TestCase[]): Promise<void> {
  let passed = 0;
  for (const tc of cases) {
    try {
      await tc.fn();
      passed += 1;
      console.log(`  ✓ ${tc.name}`);
    } catch (error) {
      console.error(`  ✗ ${tc.name}`);
      throw error;
    }
  }
  assert.equal(passed, cases.length, `${suiteName} expected ${cases.length} passing cases`);
  console.log(`PASS ${suiteName} (${passed}/${cases.length})`);
}
