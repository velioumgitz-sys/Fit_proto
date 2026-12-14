import assert from 'assert';
import { Readable } from 'stream';
import { createDatabase } from '../backend/db.js';
import { createApiHandler } from '../backend/routes.js';
import { calculateExerciseCalories } from '../backend/fitnessEngine.js';
import {
  getExerciseMetProfile,
  resolveLiveExerciseIntensity,
  calculateExerciseCaloriesForDuration,
  isLiveWorkoutActivelyExercising
} from '../frontend/src/utils/workoutCalories.js';

function invokeHandler(handler, method, url, body = null, token = '') {
  return new Promise((resolve, reject) => {
    const rawBody = body ? JSON.stringify(body) : '';
    const req = Readable.from(rawBody ? [rawBody] : []);
    req.method = method;
    req.url = url;
    req.headers = { 'content-type': 'application/json' };
    if (token) req.headers.authorization = `Bearer ${token}`;

    const chunks = [];
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      writeHead(code, hdrs = {}) {
        this.statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) {
          this.headers[k.toLowerCase()] = v;
        }
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = text ? JSON.parse(text) : null; } catch {}
        resolve({ status: this.statusCode, json, text });
      }
    };

    Promise.resolve(handler(req, res)).catch(reject);
  });
}

async function runTests() {
  console.log('\n============================================================');
  console.log('   LIVE WORKOUT CALORIE BURN — UNIT + PERSISTENCE TESTS');
  console.log('============================================================\n');

  // 1. Multiple exercises use distinct MET values (not one fixed MET)
  const squatMet = getExerciseMetProfile('basic-squats', 'moderate').met;
  const pushupMet = getExerciseMetProfile('pushups', 'moderate').met;
  const jacksMet = getExerciseMetProfile('jumping-jacks', 'moderate').met;
  const calfMet = getExerciseMetProfile('calf-raises', 'moderate').met;

  assert.strictEqual(squatMet, 5.0);
  assert.strictEqual(pushupMet, 4.0);
  assert.strictEqual(jacksMet, 6.5);
  assert.strictEqual(calfMet, 3.2);
  assert.ok(jacksMet > squatMet && squatMet > pushupMet && pushupMet > calfMet);
  console.log('✓ 1. Exercise-specific MET profiles verified (distinct METs per exercise)');

  // 2. Body weight & intensity scaling using exact MET formula
  const squatsLight55 = calculateExerciseCaloriesForDuration({
    exercise: 'basic-squats',
    weightKg: 55,
    durationSec: 600,
    intensity: 'light'
  });
  const squatsVig95 = calculateExerciseCaloriesForDuration({
    exercise: 'basic-squats',
    weightKg: 95,
    durationSec: 600,
    intensity: 'vigorous'
  });
  // light 55kg 10m: 2.5 * 3.5 * 55 * 10 / 200 = 24.0625
  assert.ok(Math.abs(squatsLight55.calories - 24.0625) < 0.01);
  // vigorous 95kg 10m: 6.5 * 3.5 * 95 * 10 / 200 = 108.0625
  assert.ok(Math.abs(squatsVig95.calories - 108.0625) < 0.01);
  assert.ok(squatsVig95.calories > squatsLight55.calories);

  const serverCheck = calculateExerciseCalories({
    exerciseId: 'pushups',
    weightKg: 80,
    activeDurationSec: 300,
    intensity: 'moderate'
  });
  // 4.0 * 3.5 * 80 * 5 / 200 = 28.0
  assert.strictEqual(serverCheck.estimatedCalories, 28);
  console.log('✓ 2. Weight and intensity MET scaling verified (frontend + backend parity)');

  // 3. Dynamic intensity resolution & Pause/Resume accumulation simulation
  assert.strictEqual(resolveLiveExerciseIntensity({ recentRepsPerMin: 2, depthPercentage: 5, isCalibrated: true }), 'light');
  assert.strictEqual(resolveLiveExerciseIntensity({ recentRepsPerMin: 10, depthPercentage: 60, isCalibrated: true }), 'moderate');
  assert.strictEqual(resolveLiveExerciseIntensity({ recentRepsPerMin: 18, depthPercentage: 90, isCalibrated: true }), 'vigorous');
  assert.strictEqual(resolveLiveExerciseIntensity({ recentRepsPerMin: 0, manualOverride: 'vigorous' }), 'vigorous');

  // Simulate 10s active moderate squats -> 20s PAUSED/REST -> 10s vigorous squats -> 10s STOPPED
  let accumulated = 0;
  let activeSec = 0;
  const weightKg = 70;
  const timeline = [
    ...Array(10).fill({ paused: false, stopped: false, intensity: 'moderate' }),
    ...Array(20).fill({ paused: true, stopped: false, intensity: 'vigorous' }),
    ...Array(10).fill({ paused: false, stopped: false, intensity: 'vigorous' }),
    ...Array(10).fill({ paused: false, stopped: true, intensity: 'vigorous' })
  ];
  for (const tick of timeline) {
    if (tick.paused || tick.stopped) continue;
    activeSec += 1;
    accumulated += calculateExerciseCaloriesForDuration({
      exercise: 'basic-squats',
      weightKg,
      durationSec: 1,
      intensity: tick.intensity
    }).calories;
  }
  assert.strictEqual(activeSec, 20); // Only 20 active seconds counted (20s pause + 10s stop excluded)
  const expectedMod10 = (5.0 * 3.5 * 70 * (10 / 60)) / 200;
  const expectedVig10 = (6.5 * 3.5 * 70 * (10 / 60)) / 200;
  assert.ok(Math.abs(accumulated - (expectedMod10 + expectedVig10)) < 0.001);
  console.log('✓ 3. Live accumulation, intensity switching, & pause/rest/stop freeze verified');

  // 4. SQLite persistence & duplicate prevention
  const db = createDatabase(':memory:');
  const handler = createApiHandler(db);

  const reg = await invokeHandler(handler, 'POST', '/api/auth/register', {
    name: 'Live Coach User',
    email: 'livecal@example.com',
    password: 'password123'
  });
  const token = reg.json.token;

  await invokeHandler(handler, 'PUT', '/api/profile', { currentWeightKg: 82 }, token);

  const startedAt = '2026-12-14T10:00:00.000Z';
  const payload = {
    title: 'Live AI Coach: Basic Squats',
    status: 'completed',
    startedAt,
    durationSec: 120,
    activeDurationSec: 90,
    estimatedCalories: 12.4,
    avgMet: 5.5,
    totalReps: 24,
    exercises: [
      { exerciseId: 'basic-squats', name: 'Basic Squats', status: 'completed', targetSets: 2, totalReps: 24, sets: [{ reps: 24, weightKg: 0, restSec: 30, completed: true }] }
    ]
  };

  const firstSave = await invokeHandler(handler, 'POST', '/api/workouts/sessions', payload, token);
  assert.strictEqual(firstSave.status, 201);
  assert.strictEqual(firstSave.json.session.estimatedCalories, 12.4);
  assert.strictEqual(firstSave.json.session.activeDurationSec, 90);
  assert.strictEqual(firstSave.json.session.avgMet, 5.5);

  // Repeat identical request must NOT duplicate session
  const dupSave = await invokeHandler(handler, 'POST', '/api/workouts/sessions', payload, token);
  assert.strictEqual(dupSave.status, 200);
  assert.strictEqual(dupSave.json.duplicatePrevented, true);

  const list = await invokeHandler(handler, 'GET', '/api/workouts/sessions', null, token);
  assert.strictEqual(list.json.sessions.length, 1);
  assert.strictEqual(list.json.sessions[0].estimatedCalories, 12.4);
  console.log('✓ 4. Workout calorie SQLite persistence & duplicate prevention verified');

  // 5. Idle / uncalibrated / standing-still gating (must NOT burn calories when not exercising)
  const t0 = 1_000_000;
  assert.strictEqual(
    isLiveWorkoutActivelyExercising({ isPoseDetected: false, isCalibrated: false, engineState: 'WAITING_FOR_START', depthPercentage: 0, lastMovementAtMs: 0, nowMs: t0 }),
    false
  );
  assert.strictEqual(
    isLiveWorkoutActivelyExercising({ isPoseDetected: true, isCalibrated: true, engineState: 'TOP_POSITION', depthPercentage: 4, lastMovementAtMs: 0, nowMs: t0 }),
    false
  );
  assert.strictEqual(
    isLiveWorkoutActivelyExercising({ isPoseDetected: true, isCalibrated: true, engineState: 'LOWERING', depthPercentage: 45, lastMovementAtMs: 0, nowMs: t0 }),
    true
  );
  assert.strictEqual(
    isLiveWorkoutActivelyExercising({ isPoseDetected: true, isCalibrated: true, engineState: 'TOP_POSITION', depthPercentage: 0, lastMovementAtMs: t0 - 3000, nowMs: t0 }),
    true
  );
  assert.strictEqual(
    isLiveWorkoutActivelyExercising({ isPoseDetected: true, isCalibrated: true, engineState: 'TOP_POSITION', depthPercentage: 0, lastMovementAtMs: t0 - 8000, nowMs: t0 }),
    false
  );
  console.log('✓ 5. Idle / pre-exercise gating verified (no burn before movement begins)\n');

  db.close();
}

runTests().catch((err) => {
  console.error('❌ Live workout calorie test failed:', err);
  process.exit(1);
});
