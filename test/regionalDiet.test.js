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
  console.log('   REGIONAL DIET, PG MENU, VISION FOOD & WEEKLY EMAIL TESTS');
  console.log('============================================================\n');

  const db = createDatabase(':memory:');
  const handler = createApiHandler(db);

  // Register 2 isolated users
  const regA = await invokeHandler(handler, 'POST', '/api/auth/register', {
    name: 'Karthik',
    email: 'karthik.tn@example.com',
    password: 'password123'
  });
  const regB = await invokeHandler(handler, 'POST', '/api/auth/register', {
    name: 'Sneha',
    email: 'sneha.mh@example.com',
    password: 'password123'
  });
  const tokenA = regA.json.token;
  const tokenB = regB.json.token;

  // Set User A fitness profile (reuse check: height, weight, goal)
  await invokeHandler(handler, 'PUT', '/api/profile', {
    age: 25,
    sex: 'male',
    heightCm: 175,
    currentWeightKg: 74,
    primaryGoal: 'Muscle gain',
    dietaryPreference: 'Eggetarian',
    budgetTier: 'Budget'
  }, tokenA);

  // 1. Phase 1: Location & Living Situation (Rented Room in Tamil Nadu)
  const setupRes = await invokeHandler(handler, 'PUT', '/api/diet/profile', {
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Chennai',
    area: 'Velachery',
    livingSituation: 'rented',
    dietMode: 'regional',
    cookingSetup: 'Electric Kettle / Induction',
    weeklyEmailConsent: false
  }, tokenA);
  assert.strictEqual(setupRes.status, 200);
  assert.strictEqual(setupRes.json.dietProfile.state, 'Tamil Nadu');
  assert.strictEqual(setupRes.json.dietProfile.livingSituation, 'rented');

  // Verify workout-activity linkage (intense workout increases recovery calories & protein without naive subtraction)
  const today = new Date().toISOString().split('T')[0];
  await invokeHandler(handler, 'POST', '/api/workouts/sessions', {
    title: 'Squats & Pushups',
    status: 'completed',
    startedAt: `${today}T08:00:00.000Z`,
    durationSec: 2700,
    activeDurationSec: 2400,
    estimatedCalories: 320,
    totalReps: 100
  }, tokenA);

  const planRes = await invokeHandler(handler, 'GET', `/api/diet/plan?date=${today}`, null, tokenA);
  assert.strictEqual(planRes.status, 200);
  assert.strictEqual(planRes.json.plan.regionMatched, 'Tamil Nadu');
  assert.ok(planRes.json.plan.activePlan.meals.length === 4);
  assert.ok(planRes.json.plan.alternatePlan.meals.length === 4, 'Rented/Home users get BOTH Regional Cultural and Fitness-Oriented options');
  assert.ok(planRes.json.plan.activePlan.meals[0].steps.length >= 2, 'Step-by-step cooking instructions included');
  assert.ok(planRes.json.plan.adjustedTargets.energyAdjustment > 0, 'Intense workout triggers positive recovery nutrition buffer');
  assert.strictEqual(planRes.json.fitnessSnapshot.currentWeightKg, 74);
  console.log('✓ 1. Regional location, living mode, recipes & workout-linked targets verified');

  // 2. Phase 2: PG Weekly Menu Upload, Parsing & Analysis + Strict User Isolation
  await invokeHandler(handler, 'PUT', '/api/diet/profile', {
    state: 'Telangana',
    city: 'Hyderabad',
    livingSituation: 'pg'
  }, tokenB);

  const pgRes = await invokeHandler(handler, 'POST', '/api/diet/pg-menus', {
    title: 'Madhapur Mens/Womens PG Menu',
    sourceType: 'manual',
    menuText: `Monday
Breakfast: Idli & Vada
Lunch: White Rice, Dal Fry, Curd
Evening Snacks: Tea & Samosa
Dinner: 3 Chapatis, Egg Curry`
  }, tokenB);
  assert.strictEqual(pgRes.status, 201);
  assert.ok(pgRes.json.pgMenu.analysis.eatMore.length > 0);
  assert.ok(pgRes.json.pgMenu.analysis.limitFoods.some(x => x.toLowerCase().includes('vada') || x.toLowerCase().includes('samosa')));
  assert.ok(pgRes.json.pgMenu.analysis.extraToPurchase.length >= 2);

  // User A must NOT see User B's PG menus or delete them
  const menusForA = await invokeHandler(handler, 'GET', '/api/diet/pg-menus', null, tokenA);
  assert.strictEqual(menusForA.json.menus.length, 0);
  await invokeHandler(handler, 'DELETE', `/api/diet/pg-menus/${pgRes.json.pgMenu.id}`, null, tokenA);
  const menusForBStill = await invokeHandler(handler, 'GET', '/api/diet/pg-menus', null, tokenB);
  assert.strictEqual(menusForBStill.json.menus.length, 1);
  console.log('✓ 2. PG weekly menu analysis & cross-user isolation verified');

  // 3. Phase 3: Food Media Analysis & 5-Slot Logging
  const analyzeRes = await invokeHandler(handler, 'POST', '/api/diet/food-analyze', {
    date: today,
    mealType: 'Breakfast',
    mediaType: 'photo',
    userNote: 'Idli Sambar'
  }, tokenA);
  assert.strictEqual(analyzeRes.status, 200);
  assert.strictEqual(analyzeRes.json.requiresConfirmation, true);
  assert.ok(analyzeRes.json.detectedDishes.length >= 1);

  const logRes = await invokeHandler(handler, 'POST', '/api/nutrition/logs', {
    logDate: today,
    mealType: 'Evening Snacks',
    foodName: analyzeRes.json.detectedDishes[0].name,
    calories: analyzeRes.json.detectedDishes[0].calories,
    proteinG: analyzeRes.json.detectedDishes[0].proteinG,
    carbsG: analyzeRes.json.detectedDishes[0].carbsG,
    fatG: analyzeRes.json.detectedDishes[0].fatG,
    fibreG: 7,
    sourceType: 'vision_photo'
  }, tokenA);
  assert.strictEqual(logRes.status, 201);
  assert.strictEqual(logRes.json.logs[0].fibreG, 7);
  assert.strictEqual(logRes.json.logs[0].sourceType, 'vision_photo');
  console.log('✓ 3. Food media detection confirmation & 5-slot diary logging verified');

  // 4. Phase 4 & 5: 7-Day Weekly AI Report & Consented Email Delivery
  const weekRes = await invokeHandler(handler, 'GET', `/api/diet/weekly-report?endDate=${today}`, null, tokenA);
  assert.strictEqual(weekRes.status, 200);
  assert.strictEqual(weekRes.json.weeklyReport.loggedDayCount, 1);
  assert.strictEqual(weekRes.json.weeklyReport.unloggedDayCount, 6);
  assert.ok(
    weekRes.json.weeklyReport.nutritionalGaps.some(g => g.toLowerCase().includes('never assuming unlogged')),
    'Must explicitly not treat unlogged days as skipped meals'
  );

  // Sending email WITHOUT consent must fail with 400
  const noConsentRes = await invokeHandler(handler, 'POST', '/api/diet/weekly-report/send-email', {
    endDate: today,
    confirmConsent: false
  }, tokenA);
  assert.strictEqual(noConsentRes.status, 400);

  // Sending email WITH explicit consent succeeds and stores HTML report
  const emailRes = await invokeHandler(handler, 'POST', '/api/diet/weekly-report/send-email', {
    endDate: today,
    confirmConsent: true
  }, tokenA);
  assert.strictEqual(emailRes.status, 201);
  assert.strictEqual(emailRes.json.emailReport.recipientEmail, 'karthik.tn@example.com');
  assert.ok(emailRes.json.emailReport.htmlBody.includes('FORMFIT Weekly Nutrition Intelligence'));
  console.log('✓ 4. 7-day weekly intelligence & consented email report verified\n');

  db.close();
}

runTests().catch(err => {
  console.error('❌ Regional diet test failed:', err);
  process.exit(1);
});
