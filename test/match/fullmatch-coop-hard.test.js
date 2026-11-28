import { test, after } from 'node:test';
import { SEEDS, runCoopSeeds, reportSimIssues } from './fullmatchRun.js';

after(reportSimIssues);

test(`co-op 2 human(s) + 1 AI (HARD): ${SEEDS} seeds to RESULT with zero errors`, () => {
  runCoopSeeds({ humans: 2, bots: 1, difficulty: 'HARD' });
});
