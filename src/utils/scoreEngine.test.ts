import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialScoreState,
  awardTaskPoints,
  evaluateChoiceAndScore,
  discoverSecret,
  HIDDEN_SECRETS,
} from "./scoreEngine";

test("initial score state starts at zero", () => {
  const state = createInitialScoreState();
  assert.equal(state.total, 0);
  assert.equal(state.tasksCompleted, 0);
  assert.equal(state.correctChoices, 0);
  assert.equal(state.secretsFound.length, 0);
});

test("awardTaskPoints increments score and supports unique milestones", () => {
  let state = createInitialScoreState();
  const r1 = awardTaskPoints(state, "task-1", "Approve Agent Plan", 50, true);
  assert.equal(r1.awarded, 50);
  assert.equal(r1.nextState.total, 50);
  assert.equal(r1.nextState.tasksCompleted, 1);

  const r2 = awardTaskPoints(
    r1.nextState,
    "task-1",
    "Approve Agent Plan",
    50,
    true,
  );
  assert.equal(r2.awarded, 0);
  assert.equal(r2.nextState.total, 50);

  const r3 = awardTaskPoints(
    r2.nextState,
    "task-repeat",
    "Run Sandbox",
    25,
    false,
  );
  assert.equal(r3.awarded, 25);
  assert.equal(r3.nextState.total, 75);
});

test("evaluateChoiceAndScore awards only once for correct answer", () => {
  const state = createInitialScoreState();
  const wrong = evaluateChoiceAndScore(
    state,
    "q1",
    "wrong_option",
    "correct_option",
    "Architecture quiz",
    40,
  );
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.awarded, 0);
  assert.equal(wrong.nextState.total, 0);

  const right = evaluateChoiceAndScore(
    wrong.nextState,
    "q1",
    "correct_option",
    "correct_option",
    "Architecture quiz",
    40,
  );
  assert.equal(right.isCorrect, true);
  assert.equal(right.awarded, 40);
  assert.equal(right.nextState.total, 40);
  assert.equal(right.nextState.correctChoices, 1);

  const repeat = evaluateChoiceAndScore(
    right.nextState,
    "q1",
    "correct_option",
    "correct_option",
    "Architecture quiz",
    40,
  );
  assert.equal(repeat.awarded, 0);
  assert.equal(repeat.nextState.total, 40);
});

test("discoverSecret awards unique hidden secrets without duplicates", () => {
  const state = createInitialScoreState();
  const targetId = HIDDEN_SECRETS[0].id;
  const first = discoverSecret(state, targetId);
  assert.equal(first.discovered, true);
  assert.equal(first.awarded, HIDDEN_SECRETS[0].points);
  assert.equal(first.nextState.total, HIDDEN_SECRETS[0].points);

  const dup = discoverSecret(first.nextState, targetId);
  assert.equal(dup.discovered, false);
  assert.equal(dup.awarded, 0);
  assert.equal(dup.nextState.total, HIDDEN_SECRETS[0].points);
});
