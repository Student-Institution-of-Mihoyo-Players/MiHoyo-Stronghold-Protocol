// Keep solo and each long co-op configuration in separate files so CI can run them in parallel.
import { test, after } from 'node:test';
import { SEEDS, runCoopSeeds, reportSimIssues } from './fullmatchRun.js';

after(reportSimIssues);

test(`co-op 1 human(s) + 1 AI (NORMAL): ${SEEDS} seeds to RESULT with zero errors`, () => {
  runCoopSeeds({ humans: 1, bots: 1, difficulty: 'NORMAL' });
});
