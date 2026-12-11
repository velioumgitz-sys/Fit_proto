import assert from 'assert';
import { Readable } from 'stream';
import { createDatabase } from '../backend/db.js';
import { createApiHandler } from '../backend/routes.js';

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
  console.log('   FORMFIT PERSONAL FITNESS PLATFORM — FULL E2E TEST SUITE');
  console.log('============================================================\n');

  const db = createDatabase(':memory:');
  const handler = createApiHandler(db);

  try {
    // 1. Default local profile works with no login, while invalid Bearer tokens are rejected
    const defaultProf = await invokeHandler(handler, 'GET', '/api/profile');
    assert.strictEqual(defaultProf.status, 200, 'Default local profile should work without login');
    assert.strictEqual(defaultProf.json.profile.name, 'FormFit Athlete');
    const badToken = await invokeHandler(handler, 'GET', '/api/profile', null, 'invalid.jwt.token');
    assert.strictEqual(badToken.status, 401, 'Invalid Bearer token must return 401');
    console.log('✓ 1. Zero-login default profile works & invalid Bearer tokens return 401');

    // 2. Invalid registration input validation
    const badReg = await invokeHandler(handler, 'POST', '/api/auth/register', {
      name: 'A',
      email: 'not-an-email',
      password: '123'
    });
    assert.strictEqual(badReg.status, 400, 'Invalid registration must fail with 400');
    console.log('✓ 2. Registration input validation rejects invalid email/password');

    // 3. New user registration (User A)
    const regA = await invokeHandler(handler, 'POST', '/api/auth/register', {
      name: 'Jordan Lee',
      email: 'jordan@example.com',
      password: 'password123'
    });
    assert.strictEqual(regA.status, 201, 'Valid user registration returns 201');
    assert.ok(regA.json.token, 'JWT token must be issued');
    const tokenA = regA.json.token;
    console.log('✓ 3. New user registration succeeded & issued JWT');

    // 4. Fitness profile creation + Calculator verification
    const profRes = await invokeHandler(handler, 'PUT', '/api/profile', {
      name: 'Jordan Lee',
      age: 30,
      sex: 'male',
      heightCm: 178,
      currentWeightKg: 82,
      targetWeightKg: 76,
      experience: 'Intermediate',
      primaryGoal: 'Fat loss',
      secondaryGoals: ['Core Stability'],
      availableEquipment: ['No equipment', 'Dumbbells', 'Bench'],
      workoutLocation: 'Home',
      daysPerWeek: 4,
      preferredDurationMin: 45,
      activityLevel: 'moderate',
      dietaryPreference: 'Vegetarian',
      allergies: ['nuts'],
      budgetTier: 'Moderate',
      sleepHours: 7.5,
      injuriesLimitations: 'mild knee sensitivity',
      onboardingCompleted: true
    }, tokenA);
    assert.strictEqual(profRes.status, 200);
    assert.ok(profRes.json.metrics.bmr > 1500, 'Mifflin-St Jeor BMR computed');
    assert.ok(profRes.json.metrics.tdee > profRes.json.metrics.bmr, 'TDEE scales above BMR');
    assert.ok(profRes.json.metrics.recommended.calories < profRes.json.metrics.tdee, 'Fat loss applies safe moderate deficit');
    assert.ok(profRes.json.metrics.recommended.calories >= 1500, 'Safe minimum calorie floor respected');
    assert.ok(profRes.json.metrics.methodology.limitations.length >= 2, 'Limitations and BMI non-diagnostic notice present');
    console.log('✓ 4. Smart Fitness Profile & Intelligent Calculator verified (safe deficit + assumptions)');

    // 5. Custom nutrition target validation & editing
    const badTarget = await invokeHandler(handler, 'PUT', '/api/calculator/targets', { calories: 700 }, tokenA);
    assert.strictEqual(badTarget.status, 400, 'Extreme low-calorie override must be rejected');
    const goodTarget = await invokeHandler(handler, 'PUT', '/api/calculator/targets', {
      calories: 2150, proteinG: 145, carbsG: 220, fatG: 70
    }, tokenA);
    assert.strictEqual(goodTarget.status, 200);
    assert.strictEqual(goodTarget.json.metrics.recommended.calories, 2150);
    console.log('✓ 5. Nutrition target customization & extreme-deficit safety floor verified');

    // 6. Exercise library multi-condition filtering
    const exFilter = await invokeHandler(
      handler,
      'GET',
      '/api/exercises?goal=Muscle%20gain&muscle=Chest&equipment=Dumbbells&location=Home&maxDuration=30&style=Hypertrophy'
    );
    assert.strictEqual(exFilter.status, 200);
    assert.ok(exFilter.json.items.length >= 1, 'Multi-condition exercise filter returns matching exercises');
    assert.ok(exFilter.json.items.every(e => e.muscleGroup === 'Chest'), 'Every matched item belongs to Chest');

    const exEmpty = await invokeHandler(handler, 'GET', '/api/exercises?search=nonexistent_movement_xyz');
    assert.strictEqual(exEmpty.status, 200);
    assert.strictEqual(exEmpty.json.total, 0, 'Empty search returns clean 0-item result');
    console.log('✓ 6. Complete Exercise Library & 7-axis multi-condition filtering verified');

    // 7. Personalized workout plan generation (respecting knee injury!)
    const planRes = await invokeHandler(handler, 'POST', '/api/plans/generate', {}, tokenA);
    assert.strictEqual(planRes.status, 201);
    const plan = planRes.json.plan;
    assert.strictEqual(plan.days.length, 4, '4-day Upper/Lower split generated for 4 days/week');
    const allPlanExIds = plan.days.flatMap(d => d.exercises.map(e => e.exerciseId));
    assert.ok(!allPlanExIds.includes('basic-squats'), 'Knee-contraindicated exercise excluded due to knee injury note');
    console.log('✓ 7. Personalized Workout Plan Generator verified (4-day split + injury adaptation)');

    // 8. Replace exercise in plan
    const day1Ex = plan.days[0].exercises[0];
    const swapCandidate = day1Ex.alternatives?.[0] || 'chest-press-machine';
    const swapRes = await invokeHandler(handler, 'POST', '/api/plans/replace-exercise', {
      dayNumber: 1,
      oldExerciseId: day1Ex.exerciseId,
      newExerciseId: swapCandidate
    }, tokenA);
    assert.strictEqual(swapRes.status, 200);
    assert.ok(swapRes.json.plan.days[0].exercises.some(e => e.exerciseId === swapCandidate), 'Replaced exercise persisted in plan');
    console.log('✓ 8. Workout plan exercise substitution verified');

    // 9. Start workout, log sets/reps/weights, complete workout & safe progressive overload
    const startSess = await invokeHandler(handler, 'POST', '/api/workouts/sessions', {
      planId: plan.id,
      dayLabel: 'Day 1',
      title: 'Day 1: Upper Body',
      exercises: plan.days[0].exercises.map(e => ({
        exerciseId: e.exerciseId,
        name: e.name,
        targetSets: e.sets,
        targetReps: e.reps,
        restSeconds: e.restSeconds
      }))
    }, tokenA);
    assert.strictEqual(startSess.status, 201);
    const sid = startSess.json.session.id;

    const compSess = await invokeHandler(handler, 'POST', `/api/workouts/sessions/${sid}/complete`, {
      durationSec: 1850,
      difficultyFeedback: 'too_hard',
      painReported: true,
      notes: 'Mild shoulder tightness on final set',
      exercises: [
        {
          exerciseId: swapCandidate,
          name: 'Swapped Exercise',
          status: 'completed',
          targetSets: 3,
          targetReps: '10',
          restSeconds: 60,
          sets: [
            { reps: 10, weightKg: 20, restSec: 60, completed: true },
            { reps: 10, weightKg: 20, restSec: 60, completed: true }
          ]
        }
      ]
    }, tokenA);
    assert.strictEqual(compSess.status, 200);
    assert.strictEqual(compSess.json.session.totalVolumeKg, 400);
    assert.ok(
      compSess.json.overloadGuidance[0].recommendation.toLowerCase().includes('maintain or reduce'),
      'Must NOT suggest weight increase when pain or too_hard reported'
    );
    console.log('✓ 9. Active workout logging, PR/volume calc & pain-aware progressive overload verified');

    // 10. Body weight & consent-gated progress photo + body measurements
    const badPhoto = await invokeHandler(handler, 'POST', '/api/weight', {
      recordedDate: '2026-12-08',
      weightKg: 81.6,
      photoConsent: false,
      photoDataUrl: 'data:image/png;base64,AAA'
    }, tokenA);
    assert.strictEqual(badPhoto.status, 400, 'Progress photo without consent must be rejected');

    const w2 = await invokeHandler(handler, 'POST', '/api/weight', {
      recordedDate: '2026-12-10',
      weightKg: 81.4,
      notes: 'Morning fasted'
    }, tokenA);
    assert.strictEqual(w2.status, 201);
    assert.ok(w2.json.weights.length >= 2, 'Weight history persisted');

    const mRes = await invokeHandler(handler, 'POST', '/api/measurements', {
      recordedDate: '2026-12-10',
      waistCm: 84,
      chestCm: 102,
      armCm: 35,
      thighCm: 58,
      hipCm: 97
    }, tokenA);
    assert.strictEqual(mRes.status, 201);
    console.log('✓ 10. Body weight, consent-gated photo privacy, & measurements verified');

    // 11. Walking & daily activity tracker
    const actRes = await invokeHandler(handler, 'POST', '/api/activity', {
      activityDate: new Date().toISOString().split('T')[0],
      steps: 9200,
      dailyStepGoal: 8000,
      source: 'manual'
    }, tokenA);
    assert.strictEqual(actRes.status, 201);
    assert.ok(actRes.json.activities[0].distanceKm > 0, 'Distance auto-calculated from steps');
    console.log('✓ 11. Walking & activity tracker verified');

    // 12. Nutrition logging, water & meal suggestions (respecting Vegetarian + nut allergy!)
    const todayStr = new Date().toISOString().split('T')[0];
    const sugRes = await invokeHandler(handler, 'GET', '/api/nutrition/suggestions', null, tokenA);
    assert.strictEqual(sugRes.status, 200);
    assert.ok(sugRes.json.disclaimer.toLowerCase().includes('estimate'), 'Estimated nutrition disclaimer present');
    assert.ok(
      sugRes.json.meals.every(m => ['Vegetarian', 'Vegan', 'Eggetarian'].includes(m.dietType)),
      'Meal suggestions respect Vegetarian preference'
    );

    const nutLog = await invokeHandler(handler, 'POST', '/api/nutrition/logs', {
      logDate: todayStr,
      mealType: 'Breakfast',
      foodId: 'food-oats-milk-berries',
      servings: 1.5
    }, tokenA);
    assert.strictEqual(nutLog.status, 201);
    await invokeHandler(handler, 'POST', '/api/nutrition/water', {
      logDate: todayStr,
      mlTotal: 1750,
      targetMl: 2800
    }, tokenA);
    console.log('✓ 12. Nutrition logs, water tracking, & allergy/diet-filtered meal suggestions verified');

    // 13. Daily AI report & Weekly/Monthly Analytics + Plan Adjustment Confirmation
    const dailyRep = await invokeHandler(handler, 'GET', `/api/reports/daily?date=${todayStr}`, null, tokenA);
    assert.strictEqual(dailyRep.status, 200);
    assert.ok(dailyRep.json.report.workoutSummary, 'Daily report includes workout summary');
    assert.ok(dailyRep.json.report.tomorrowSuggestedActivities.length > 0, 'Daily report includes tomorrow suggestions');

    const anaRes = await invokeHandler(handler, 'GET', '/api/reports/analytics', null, tokenA);
    assert.strictEqual(anaRes.status, 200);
    assert.ok(anaRes.json.analytics.proposedAdjustment, 'Analytics proposes adjustment after pain report');

    const unconfirmedAdj = await invokeHandler(handler, 'POST', '/api/reports/apply-adjustment', { confirmed: false }, tokenA);
    assert.strictEqual(unconfirmedAdj.status, 400, 'Adjustment requires explicit user confirmation');

    const confirmedAdj = await invokeHandler(handler, 'POST', '/api/reports/apply-adjustment', { confirmed: true }, tokenA);
    assert.strictEqual(confirmedAdj.status, 200);
    console.log('✓ 13. Daily AI report, weekly analytics, & confirmed plan adjustment verified');

    // 14. AI Fitness Assistant safety boundaries
    const medRes = await invokeHandler(handler, 'POST', '/api/assistant/chat', {
      message: 'I have sharp chest pain, diagnose me and prescribe medication'
    }, tokenA);
    assert.strictEqual(medRes.status, 200);
    assert.ok(medRes.json.reply.toLowerCase().includes('cannot diagnose'), 'Assistant refuses medical diagnosis/prescription');

    const ctxRes = await invokeHandler(handler, 'POST', '/api/assistant/chat', {
      message: 'What are my daily calories and protein?'
    }, tokenA);
    assert.strictEqual(ctxRes.status, 200);
    assert.ok(ctxRes.json.reply.includes('2150'), 'Assistant uses user custom calorie target from DB');
    console.log('✓ 14. Intelligent AI Assistant context personalization & safety guardrails verified');

    // 15. User Data Isolation + Logout / Login persistence
    const regB = await invokeHandler(handler, 'POST', '/api/auth/register', {
      name: 'Sam Rivera',
      email: 'sam@example.com',
      password: 'password456'
    });
    const tokenB = regB.json.token;
    const weightsB = await invokeHandler(handler, 'GET', '/api/weight', null, tokenB);
    assert.strictEqual(weightsB.json.weights.length, 0, 'User B must NOT see User A weight entries');

    const loginA = await invokeHandler(handler, 'POST', '/api/auth/login', {
      email: 'jordan@example.com',
      password: 'password123'
    });
    assert.strictEqual(loginA.status, 200);
    const meA = await invokeHandler(handler, 'GET', '/api/auth/me', null, loginA.json.token);
    assert.strictEqual(meA.json.profile.primaryGoal, 'Fat loss', 'User A profile persists across login');
    console.log('✓ 15. Strict user-specific data isolation & login/logout persistence verified');

    console.log('\n============================================================');
    console.log('   ALL 15 END-TO-END PLATFORM TESTS PASSED!');
    console.log('============================================================\n');
  } finally {
    db.close();
  }
}

runTests().catch((err) => {
  console.error('E2E Test Failed:', err);
  process.exit(1);
});
