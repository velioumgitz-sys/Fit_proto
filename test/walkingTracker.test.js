import assert from 'assert';
import { Readable } from 'stream';
import { createDatabase } from '../backend/db.js';
import { createApiHandler } from '../backend/routes.js';
import { calculateWalkingCalories } from '../backend/fitnessEngine.js';
import {
  calculateWalkingCaloriesClient,
  haversineDistanceKm,
  evaluateGpsSegment
} from '../frontend/src/utils/walkingEngine.js';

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
        Object.entries(hdrs).forEach(([k, v]) => { this.headers[k.toLowerCase()] = v; });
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
  console.log('   WALKING TRACKER & CALORIE BURN — UNIT + API TEST SUITE');
  console.log('============================================================\n');

  // 1. MET Calorie Engine Tests
  const brisk70 = calculateWalkingCalories({ weightKg: 70, speedKmh: 5.0, durationMinutes: 30 });
  // MET = 3.5 -> 3.5 * 3.5 * 70 * 30 / 200 = 128.625 -> 128.6
  assert.strictEqual(brisk70.metValue, 3.5);
  assert.strictEqual(brisk70.caloriesBurned, 128.6);
  assert.strictEqual(brisk70.calorieType, 'active_walking_estimated');

  const slow90 = calculateWalkingCalories({ weightKg: 90, speedKmh: 2.5, durationMinutes: 30 });
  // MET = 2.5 -> 2.5 * 3.5 * 90 * 30 / 200 = 118.125 -> 118.1
  assert.strictEqual(slow90.metValue, 2.5);
  assert.strictEqual(slow90.caloriesBurned, 118.1);

  const brisk55 = calculateWalkingCalories({ weightKg: 55, speedKmh: 5.0, durationMinutes: 30 });
  assert.ok(brisk55.caloriesBurned < brisk70.caloriesBurned, 'Calorie burn scales dynamically with body weight');

  const clientMatch = calculateWalkingCaloriesClient({ weightKg: 70, speedKmh: 5.0, durationSec: 1800 });
  assert.strictEqual(clientMatch.caloriesBurned, 128.6);
  console.log('✓ 1. MET-based active walking calorie formula scales with speed, weight, & duration');

  // 2. GPS Haversine Distance & Filtering Tests
  const anchor = { latitude: 12.9716, longitude: 77.5946, accuracy: 8, speed: 1.3, timestamp: 1000000 };
  const anchorCheck = evaluateGpsSegment(null, anchor);
  assert.strictEqual(anchorCheck.accepted, true);
  assert.strictEqual(anchorCheck.reason, 'anchor');

  // Poor accuracy (> 35m) rejected
  const noisy = evaluateGpsSegment(anchor, { latitude: 12.9720, longitude: 77.5946, accuracy: 65, timestamp: 1020000 });
  assert.strictEqual(noisy.accepted, false);
  assert.strictEqual(noisy.reason, 'low_accuracy');

  // Stationary drift (< 3m) ignored
  const drift = evaluateGpsSegment(anchor, { latitude: 12.971605, longitude: 77.594605, accuracy: 5, timestamp: 1005000 });
  assert.strictEqual(drift.accepted, false);
  assert.strictEqual(drift.reason, 'stationary_jitter');

  // Realistic ~4.8 km/h walk over 30 seconds (~40 meters north: +0.00036 deg lat)
  const walkFix = { latitude: 12.97196, longitude: 77.5946, accuracy: 6, speed: 1.33, timestamp: 1030000 };
  const walkSeg = evaluateGpsSegment(anchor, walkFix);
  assert.strictEqual(walkSeg.accepted, true);
  assert.strictEqual(walkSeg.vehicleDetected, false);
  assert.ok(walkSeg.deltaKm > 0.035 && walkSeg.deltaKm < 0.045, `Expected ~0.04km, got ${walkSeg.deltaKm}`);
  assert.ok(walkSeg.speedKmh >= 4.0 && walkSeg.speedKmh <= 6.0, `Expected ~4.8 km/h, got ${walkSeg.speedKmh}`);

  // Vehicle travel (~45 km/h: 250m in 20s) rejected
  const carFix = { latitude: 12.97385, longitude: 77.5946, accuracy: 5, speed: 12.5, timestamp: 1050000 };
  const carSeg = evaluateGpsSegment(walkFix, carFix);
  assert.strictEqual(carSeg.accepted, false);
  assert.strictEqual(carSeg.vehicleDetected, true);
  assert.ok(haversineDistanceKm(12.9716, 77.5946, 12.97196, 77.5946) > 0.035);
  console.log('✓ 2. GPS Haversine distance, drift filtering, accuracy guard, & vehicle rejection verified');

  // 3. Backend Walking Session Lifecycle & Persistence Tests
  const db = createDatabase(':memory:');
  const handler = createApiHandler(db);

  const regA = await invokeHandler(handler, 'POST', '/api/auth/register', {
    name: 'Walker A',
    email: 'walkera@example.com',
    password: 'password123'
  });
  assert.strictEqual(regA.status, 201);
  const tokenA = regA.json.token;

  await invokeHandler(handler, 'PUT', '/api/profile', {
    currentWeightKg: 80,
    heightCm: 178,
    age: 30,
    sex: 'male'
  }, tokenA);

  const regB = await invokeHandler(handler, 'POST', '/api/auth/register', {
    name: 'Walker B',
    email: 'walkerb@example.com',
    password: 'password123'
  });
  const tokenB = regB.json.token;

  const todayDate = new Date().toISOString().split('T')[0];

  // Log existing manual activity first to verify zero overwriting
  const manualRes = await invokeHandler(handler, 'POST', '/api/activity', {
    activityDate: todayDate,
    steps: 2000,
    distanceKm: 1.5,
    durationMin: 20,
    dailyStepGoal: 9000,
    notes: 'Morning errand'
  }, tokenA);
  assert.strictEqual(manualRes.status, 201);

  // Start walking session
  const startRes = await invokeHandler(handler, 'POST', '/api/walking/sessions/start', {
    activityDate: todayDate,
    source: 'gps_sensor'
  }, tokenA);
  assert.strictEqual(startRes.status, 201);
  const sessionId = startRes.json.session.id;
  assert.strictEqual(startRes.json.session.status, 'active');

  // Duplicate active session blocked with 409
  const dupStart = await invokeHandler(handler, 'POST', '/api/walking/sessions/start', {
    activityDate: todayDate
  }, tokenA);
  assert.strictEqual(dupStart.status, 409);

  // Update live metrics (2400 steps, 1.8 km, 20 min = 5.4 km/h)
  const patchRes = await invokeHandler(handler, 'PATCH', `/api/walking/sessions/${sessionId}`, {
    steps: 2400,
    distanceKm: 1.8,
    durationSec: 1200,
    currentSpeedKmh: 5.4,
    coordinatesCount: 42
  }, tokenA);
  assert.strictEqual(patchRes.status, 200);
  assert.strictEqual(patchRes.json.session.steps, 2400);
  assert.strictEqual(patchRes.json.session.avgSpeedKmh, 5.4);
  assert.ok(patchRes.json.session.caloriesBurned > 90, '80kg brisk walk burns ~98 kcal');
  // Daily total preserves manual 2000 + session 2400 = 4400
  assert.strictEqual(patchRes.json.todayActivity.steps, 4400);

  // Pause -> Resume -> Stop
  const pauseRes = await invokeHandler(handler, 'POST', `/api/walking/sessions/${sessionId}/pause`, {
    steps: 2500,
    distanceKm: 1.9,
    durationSec: 1260
  }, tokenA);
  assert.strictEqual(pauseRes.status, 200);
  assert.strictEqual(pauseRes.json.session.status, 'paused');

  const resumeRes = await invokeHandler(handler, 'POST', `/api/walking/sessions/${sessionId}/resume`, {}, tokenA);
  assert.strictEqual(resumeRes.status, 200);
  assert.strictEqual(resumeRes.json.session.status, 'active');

  // Cross-user isolation check before stop
  const forbiddenStop = await invokeHandler(handler, 'POST', `/api/walking/sessions/${sessionId}/stop`, {}, tokenB);
  assert.strictEqual(forbiddenStop.status, 404);

  const stopRes = await invokeHandler(handler, 'POST', `/api/walking/sessions/${sessionId}/stop`, {
    steps: 3000,
    distanceKm: 2.3,
    durationSec: 1500
  }, tokenA);
  assert.strictEqual(stopRes.status, 200);
  assert.strictEqual(stopRes.json.session.status, 'completed');
  assert.ok(stopRes.json.session.endedAt);
  assert.strictEqual(stopRes.json.todayActivity.steps, 5000); // 2000 manual + 3000 walk session

  // Update daily step goal without wiping today's 5000 steps
  const goalRes = await invokeHandler(handler, 'PUT', '/api/walking/goal', {
    dailyStepGoal: 12000,
    activityDate: todayDate
  }, tokenA);
  assert.strictEqual(goalRes.status, 200);
  assert.strictEqual(goalRes.json.todayActivity.steps, 5000);
  assert.strictEqual(goalRes.json.todayActivity.dailyStepGoal, 12000);

  // Fetch today & history endpoints
  const todayGet = await invokeHandler(handler, 'GET', `/api/walking/today?date=${todayDate}`, null, tokenA);
  assert.strictEqual(todayGet.status, 200);
  assert.strictEqual(todayGet.json.activeSession, null);
  assert.strictEqual(todayGet.json.todayActivity.steps, 5000);

  const histGet = await invokeHandler(handler, 'GET', '/api/walking/history', null, tokenA);
  assert.strictEqual(histGet.status, 200);
  assert.strictEqual(histGet.json.sessions.length, 1);
  assert.strictEqual(histGet.json.dailyHistory.length, 1);

  const histB = await invokeHandler(handler, 'GET', '/api/walking/history', null, tokenB);
  assert.strictEqual(histB.json.sessions.length, 0);
  console.log('✓ 3. Walking session APIs (start/dup-block/update/pause/resume/stop/goal/isolation) verified\n');

  db.close();
}

runTests().catch((err) => {
  console.error('❌ Walking tracker test failed:', err);
  process.exit(1);
});
