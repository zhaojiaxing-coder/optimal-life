import { runSelectionTests } from './selection.test.js';
import { runAcceptanceStateConcurrencyTests } from './acceptance-state-concurrency.test.js';
import { runDedupeProvenanceTests } from './dedupe-provenance.test.js';
import { runPipelineE2eTests } from './pipeline-e2e.test.js';
import { runSecurityEvalTests } from './security-eval.test.js';

const suites = {
  selection: runSelectionTests,
  editions: runAcceptanceStateConcurrencyTests,
  sources: runDedupeProvenanceTests,
  evaluation: runSecurityEvalTests,
  pipeline: runPipelineE2eTests,
};

async function main() {
  const requested = process.argv.slice(2).filter(arg => arg !== '--');
  const names = requested.length ? requested : Object.keys(suites);
  await Promise.all(
    names.map((name) => {
      if (!Object.hasOwn(suites, name)) throw new Error('未知测试模块 ' + name);
      return suites[name as keyof typeof suites]();
    }),
  );
  console.log('AI Radar 测试通过');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
