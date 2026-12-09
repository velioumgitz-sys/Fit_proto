// Verification Suite for the 5 New Beginner Exercises + Palette Configuration
// Run: node test/newExercisesSuite.test.js

import { EXERCISES } from '../frontend/src/data/exercises.js';
import { getExerciseValidator } from '../frontend/src/utils/exerciseValidators.js';
import { FormantiExerciseEngine, ExerciseStates } from '../frontend/src/utils/stateMachine.js';
import { classifyExerciseFromLandmarks } from '../frontend/src/utils/exerciseClassifier.js';

let passed = 0;
let failed = 0;

function assert(cond, label, detail = '') {
  if (cond) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

function mkBaseLandmarks() {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.95 }));
}

function mkExerciseFrame(exerciseId, progressNormalized) {
  const depth = (1 - Math.cos(progressNormalized * Math.PI * 2)) / 2;
  const lm = mkBaseLandmarks();

  if (exerciseId === 'sumo-squats') {
    const hipY = 0.50 + depth * 0.22;
    const kneeY = 0.70 + depth * 0.05;
    lm[0] = { x: 0.5, y: 0.22 + depth * 0.18, z: 0, visibility: 0.95 };
    lm[11] = { x: 0.43, y: 0.28 + depth * 0.20, z: 0, visibility: 0.95 };
    lm[12] = { x: 0.57, y: 0.28 + depth * 0.20, z: 0, visibility: 0.95 };
    lm[23] = { x: 0.44, y: hipY, z: 0, visibility: 0.95 };
    lm[24] = { x: 0.56, y: hipY, z: 0, visibility: 0.95 };
    lm[25] = { x: 0.34, y: kneeY, z: 0, visibility: 0.95 };
    lm[26] = { x: 0.66, y: kneeY, z: 0, visibility: 0.95 };
    lm[27] = { x: 0.33, y: 0.90, z: 0, visibility: 0.95 };
    lm[28] = { x: 0.67, y: 0.90, z: 0, visibility: 0.95 };
  } else if (exerciseId === 'lunges') {
    const hipY = 0.52 + depth * 0.16;
    lm[0] = { x: 0.48, y: 0.20 + depth * 0.16, z: 0, visibility: 0.95 };
    lm[11] = { x: 0.42, y: 0.28 + depth * 0.16, z: 0, visibility: 0.95 };
    lm[12] = { x: 0.54, y: 0.28 + depth * 0.16, z: 0, visibility: 0.95 };
    lm[23] = { x: 0.44, y: hipY, z: 0, visibility: 0.95 };
    lm[24] = { x: 0.54, y: hipY, z: 0, visibility: 0.95 };
    // Front leg bends cleanly to ~90° at bottom (hip 0.44,0.68 -> knee 0.36,0.70 -> ankle 0.36,0.88)
    lm[25] = { x: 0.44 - depth * 0.08, y: 0.70, z: 0, visibility: 0.95 };
    lm[26] = { x: 0.58, y: 0.71 + depth * 0.08, z: 0, visibility: 0.95 };
    lm[27] = { x: 0.44 - depth * 0.08, y: 0.88, z: 0, visibility: 0.95 };
    lm[28] = { x: 0.62, y: 0.86, z: 0, visibility: 0.95 };
  } else if (exerciseId === 'calf-raises') {
    const lift = depth * 0.06;
    lm[0] = { x: 0.50, y: 0.20 - lift, z: 0, visibility: 0.95 };
    lm[11] = { x: 0.43, y: 0.29 - lift, z: 0, visibility: 0.95 };
    lm[12] = { x: 0.57, y: 0.29 - lift, z: 0, visibility: 0.95 };
    lm[13] = { x: 0.40, y: 0.43 - lift, z: 0, visibility: 0.95 };
    lm[14] = { x: 0.60, y: 0.43 - lift, z: 0, visibility: 0.95 };
    lm[15] = { x: 0.43, y: 0.54 - lift, z: 0, visibility: 0.95 };
    lm[16] = { x: 0.57, y: 0.54 - lift, z: 0, visibility: 0.95 };
    lm[23] = { x: 0.45, y: 0.52 - lift, z: 0, visibility: 0.95 };
    lm[24] = { x: 0.55, y: 0.52 - lift, z: 0, visibility: 0.95 };
    lm[25] = { x: 0.45, y: 0.70 - lift, z: 0, visibility: 0.95 };
    lm[26] = { x: 0.55, y: 0.70 - lift, z: 0, visibility: 0.95 };
    lm[27] = { x: 0.45, y: 0.88 - lift, z: 0, visibility: 0.95 };
    lm[28] = { x: 0.55, y: 0.88 - lift, z: 0, visibility: 0.95 };
    lm[29] = { x: 0.45, y: 0.89 - lift, z: 0, visibility: 0.95 };
    lm[30] = { x: 0.55, y: 0.89 - lift, z: 0, visibility: 0.95 };
    lm[31] = { x: 0.45, y: 0.90, z: 0, visibility: 0.95 };
    lm[32] = { x: 0.55, y: 0.90, z: 0, visibility: 0.95 };
  } else if (exerciseId === 'knee-raises') {
    lm[0] = { x: 0.50, y: 0.21, z: 0, visibility: 0.95 };
    lm[11] = { x: 0.43, y: 0.30, z: 0, visibility: 0.95 };
    lm[12] = { x: 0.57, y: 0.30, z: 0, visibility: 0.95 };
    lm[15] = { x: 0.45, y: 0.50, z: 0, visibility: 0.95 };
    lm[16] = { x: 0.55, y: 0.50, z: 0, visibility: 0.95 };
    lm[23] = { x: 0.45, y: 0.53, z: 0, visibility: 0.95 };
    lm[24] = { x: 0.55, y: 0.53, z: 0, visibility: 0.95 };
    lm[25] = { x: 0.45, y: 0.71, z: 0, visibility: 0.95 };
    lm[27] = { x: 0.45, y: 0.89, z: 0, visibility: 0.95 };
    lm[26] = { x: 0.56, y: 0.71 - depth * 0.19, z: 0, visibility: 0.95 };
    lm[28] = { x: 0.56, y: 0.89 - depth * 0.16, z: 0, visibility: 0.95 };
  } else if (exerciseId === 'jumping-jacks') {
    const spread = depth * 0.12;
    lm[0] = { x: 0.50, y: 0.22, z: 0, visibility: 0.95 };
    lm[11] = { x: 0.43, y: 0.31, z: 0, visibility: 0.95 };
    lm[12] = { x: 0.57, y: 0.31, z: 0, visibility: 0.95 };
    lm[13] = { x: 0.39 - depth * 0.12, y: 0.44 - depth * 0.22, z: 0, visibility: 0.95 };
    lm[14] = { x: 0.61 + depth * 0.12, y: 0.44 - depth * 0.22, z: 0, visibility: 0.95 };
    lm[15] = { x: 0.38, y: 0.56 - depth * 0.44, z: 0, visibility: 0.95 };
    lm[16] = { x: 0.62, y: 0.56 - depth * 0.44, z: 0, visibility: 0.95 };
    lm[23] = { x: 0.45, y: 0.53, z: 0, visibility: 0.95 };
    lm[24] = { x: 0.55, y: 0.53, z: 0, visibility: 0.95 };
    lm[25] = { x: 0.44 - spread * 0.5, y: 0.71, z: 0, visibility: 0.95 };
    lm[26] = { x: 0.56 + spread * 0.5, y: 0.71, z: 0, visibility: 0.95 };
    lm[27] = { x: 0.44 - spread, y: 0.89, z: 0, visibility: 0.95 };
    lm[28] = { x: 0.56 + spread, y: 0.89, z: 0, visibility: 0.95 };
  }
  return lm;
}

console.log('\n=== NEW BEGINNER EXERCISES & PALETTE TEST SUITE ===\n');

// 1. Catalog validation
const expectedIds = ['basic-squats', 'pushups', 'sumo-squats', 'lunges', 'calf-raises', 'knee-raises', 'jumping-jacks'];
assert(EXERCISES.length === 7, `EXERCISES contains 7 exercises (got ${EXERCISES.length})`);
for (const id of expectedIds) {
  const ex = EXERCISES.find(e => e.id === id);
  assert(Boolean(ex), `Exercise '${id}' exists in EXERCISES`);
  assert(ex?.difficulty === 'Beginner', `Exercise '${id}' is Beginner friendly`);
  assert(Array.isArray(ex?.keyMovementPoints) && ex.keyMovementPoints.length >= 4, `Exercise '${id}' has movement checklist`);
}

// 2. Validator, StateMachine & Classifier tests for all 5 new exercises
const newIds = ['sumo-squats', 'lunges', 'calf-raises', 'knee-raises', 'jumping-jacks'];

for (const id of newIds) {
  console.log(`\nTesting '${id}':`);
  const validator = getExerciseValidator(id);
  assert(validator && validator.id === id, `Validator resolved for '${id}'`);

  const engine = new FormantiExerciseEngine(id);
  let t = 0;

  // Calibration frames (30 upright standing frames)
  for (let i = 0; i < 30; i++) {
    engine.processFrame(mkExerciseFrame(id, 0), t);
    t += 33;
  }
  assert(engine.isCalibrated, `'${id}' calibrated after standing frames`);

  // Run 3 full repetitions
  const framesForClassifier = [];
  for (let rep = 0; rep < 3; rep++) {
    for (let f = 0; f <= 30; f++) {
      const lm = mkExerciseFrame(id, f / 30);
      engine.processFrame(lm, t);
      framesForClassifier.push({ timestamp: t / 1000, landmarks: lm });
      t += 40;
    }
    // Brief rest between reps
    for (let f = 0; f < 10; f++) {
      engine.processFrame(mkExerciseFrame(id, 0), t);
      t += 40;
    }
  }

  assert(engine.validReps === 3, `'${id}' counted 3/3 valid reps (got ${engine.validReps})`, `validReps=${engine.validReps}`);

  const classification = classifyExerciseFromLandmarks(framesForClassifier, id);
  assert(!classification.isMismatch, `'${id}' classifier accepts its own movement without mismatch`,
    `detected=${classification.detectedExercise}, reason=${classification.mismatchReason}`);
}

console.log('\n' + '='.repeat(60));
console.log(`   SUITE RESULT: ${passed}/${passed + failed} TESTS PASSED`);
console.log('='.repeat(60) + '\n');
process.exit(failed > 0 ? 1 : 0);
