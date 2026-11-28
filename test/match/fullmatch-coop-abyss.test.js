import { test, after } from 'node:test';
import { SEEDS, runCoopSeeds, reportSimIssues } from './fullmatchRun.js';

after(reportSimIssues);

test(`co-op 1 human(s) + 3 AI (ABYSS): ${SEEDS} seeds to RESULT with zero errors`, () => {
  runCoopSeeds({ humans: 1, bots: 3, difficulty: 'ABYSS' });
});
