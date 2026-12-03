// Plain Node assertions against the pure EPDS scoring functions — no test
// framework, just a script that exits non-zero on failure so it can gate
// npm run check / CI. Keep this in sync with any change to
// src/data/questions.js's scoring or Q10 logic.
import {
  EPDS_QUESTIONS,
  calculateScore,
  getScoreCategory,
  isQ10Crisis,
} from '../src/data/questions.js';

let failures = 0;

function check(label, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${pass ? 'PASS' : 'FAIL'} — ${label}`);
  if (!pass) {
    console.log(`       expected: ${JSON.stringify(expected)}`);
    console.log(`       actual:   ${JSON.stringify(actual)}`);
    failures++;
  }
}

// EPDS_QUESTIONS shape sanity — the rest of this script assumes 10
// questions each scored 0-3, so confirm that before relying on it.
check('EPDS_QUESTIONS has 10 questions', EPDS_QUESTIONS.length, 10);
check(
  'every question scores 0-3 across its 4 options',
  EPDS_QUESTIONS.every(q => q.scores.length === 4 && q.scores.every((s, i) => s === i)),
  true
);

// calculateScore()
check('all answers 0 -> total score 0', calculateScore(new Array(10).fill(0)), 0);
check('all answers at max (3) -> total score 30', calculateScore(new Array(10).fill(3)), 30);
check('unanswered (null) questions are skipped, not treated as 0 contributing extra', calculateScore([null, null, null, null, null, null, null, null, null, null]), 0);
check('a single answered question contributes just its own score', calculateScore([2, null, null, null, null, null, null, null, null, null]), 2);

// getScoreCategory() — thresholds are low:0-8, mid:9-12, high:13-30
check('score 8 -> low (top of low band)', getScoreCategory(8), 'low');
check('score 9 -> mid (bottom of mid band)', getScoreCategory(9), 'mid');
check('score 12 -> mid (top of mid band)', getScoreCategory(12), 'mid');
check('score 13 -> high (bottom of high band)', getScoreCategory(13), 'high');
check('score 0 -> low', getScoreCategory(0), 'low');
check('score 30 -> high', getScoreCategory(30), 'high');

// isQ10Crisis() — answers[9] is Q10 (0-indexed); any non-"Never" (index > 0) answer must trigger it
check('Q10 = 0 ("Never"), rest 0 -> not a crisis', isQ10Crisis([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), false);
check('Q10 = 1 ("Hardly ever"), rest 0 -> crisis', isQ10Crisis([0, 0, 0, 0, 0, 0, 0, 0, 0, 1]), true);
check('Q10 = 2 ("Sometimes"), rest 0 -> crisis', isQ10Crisis([0, 0, 0, 0, 0, 0, 0, 0, 0, 2]), true);
check('Q10 = 3 ("Yes, quite often"), rest 0 -> crisis (the exact reported failing case)', isQ10Crisis([0, 0, 0, 0, 0, 0, 0, 0, 0, 3]), true);
check('Q10 unanswered (null) -> not a crisis (can\'t flag an unanswered question)', isQ10Crisis([0, 0, 0, 0, 0, 0, 0, 0, 0, null]), false);
check('Q10 = 3 with every other answer also at max -> still crisis (high total AND high Q10)', isQ10Crisis(new Array(10).fill(3)), true);

console.log('');
if (failures > 0) {
  console.log(`${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log('All checks passed.');
}
