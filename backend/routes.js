import crypto from 'crypto';
import { serializeExerciseRow } from './db.js';
import { hashPassword, verifyPassword, signToken, extractBearerUser } from './auth.js';
import {
  calculateFitnessMetrics,
  calculateWalkingCalories,
  calculateExerciseCalories,
  generateWorkoutPlan,
  generateMealSuggestions,
  buildDailyReport,
  buildWeeklyMonthlyAnalytics,
  generateDeterministicAssistantReply
} from './fitnessEngine.js';

import {
  INDIAN_STATES_REGIONS,
  computeActivityAwareNutritionTargets,
  generateRegionalDietPlan,
  parseAndAnalyzePgMenu,
  analyzeFoodMedia,
  buildDailyFoodCoaching,
  buildWeeklyNutritionIntelligence,
  buildWeeklyEmailReportHtml,
  attemptRealEmailDelivery
} from './regionalDietEngine.js';

const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB (supports food/PG menu image & PDF uploads)

export function createApiHandler(db) {
  return async function handleApiRequest(req, res) {
    // CORS headers for dev & production flexibility
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return true;
    }

    const urlObj = new URL(req.url, 'http://localhost');
    const pathname = urlObj.pathname;

    if (!pathname.startsWith('/api/')) {
      return false;
    }

    try {
      // === AUTH ROUTES ===
      if (pathname === '/api/auth/register' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const name = String(body.name || '').trim();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return sendJson(res, 400, { error: 'Please provide a valid email address.' });
        }
        if (password.length < 6) {
          return sendJson(res, 400, { error: 'Password must be at least 6 characters long.' });
        }
        if (!name || name.length < 2) {
          return sendJson(res, 400, { error: 'Name must be at least 2 characters long.' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existing) {
          return sendJson(res, 409, { error: 'An account with this email already exists.' });
        }

        const now = new Date().toISOString();
        const userId = crypto.randomUUID();
        const passwordHash = hashPassword(password);

        db.prepare(`
          INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'member', ?, ?)
        `).run(userId, email, passwordHash, name, now, now);

        db.prepare(`
          INSERT INTO user_profiles (user_id, updated_at) VALUES (?, ?)
        `).run(userId, now);

        const token = signToken({ userId, email });
        const user = { id: userId, email, name, role: 'member', createdAt: now };
        const profile = getFormattedProfile(db, userId, name);
        return sendJson(res, 201, { token, user, profile });
      }

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!email || !password) {
          return sendJson(res, 400, { error: 'Email and password are required.' });
        }

        const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!row || !verifyPassword(password, row.password_hash)) {
          return sendJson(res, 401, { error: 'Invalid email or password.' });
        }

        const token = signToken({ userId: row.id, email: row.email });
        const user = { id: row.id, email: row.email, name: row.name, role: row.role, createdAt: row.created_at };
        const profile = getFormattedProfile(db, row.id, row.name);
        return sendJson(res, 200, { token, user, profile });
      }

      if (pathname === '/api/auth/me' && req.method === 'GET') {
        const user = resolveActiveUser(req, db);
        if (!user) return sendJson(res, 401, { error: 'Invalid authentication token.' });
        const profile = getFormattedProfile(db, user.id, user.name);
        return sendJson(res, 200, { user, profile });
      }

      // === PUBLIC EXERCISE & FOOD CATALOG ROUTES ===
      if (pathname === '/api/meta/filters' && req.method === 'GET') {
        const muscleGroups = db.prepare('SELECT id, name, region FROM muscle_groups').all();
        const equipment = db.prepare('SELECT id, name, location_hint FROM equipment_types').all();
        return sendJson(res, 200, { muscleGroups, equipment });
      }

      if (pathname === '/api/exercises' && req.method === 'GET') {
        const rows = db.prepare('SELECT * FROM exercises').all();
        let items = rows.map(serializeExerciseRow);

        const goal = urlObj.searchParams.get('goal') || '';
        const muscle = urlObj.searchParams.get('muscle') || '';
        const experience = urlObj.searchParams.get('experience') || '';
        const equipment = urlObj.searchParams.get('equipment') || '';
        const location = urlObj.searchParams.get('location') || '';
        const maxDuration = Number(urlObj.searchParams.get('maxDuration') || 0);
        const style = urlObj.searchParams.get('style') || '';
        const search = (urlObj.searchParams.get('search') || '').trim().toLowerCase();
        const sort = urlObj.searchParams.get('sort') || 'camera_first';
        const page = Math.max(1, parseInt(urlObj.searchParams.get('page') || '1', 10));
        const limit = Math.min(100, Math.max(1, parseInt(urlObj.searchParams.get('limit') || '12', 10)));

        if (goal && goal !== 'All') {
          items = items.filter(ex => ex.goals.some(g => g.toLowerCase() === goal.toLowerCase()));
        }
        if (muscle && muscle !== 'All') {
          const mLower = muscle.toLowerCase();
          const regionMap = {
            'upper body': ['chest', 'upper chest', 'middle chest', 'lower chest', 'back', 'lats', 'traps', 'shoulders', 'front deltoids', 'side deltoids', 'rear deltoids', 'biceps', 'triceps', 'forearms', 'arms'],
            'lower body': ['legs', 'glutes', 'quadriceps', 'hamstrings', 'calves', 'hip muscles']
          };
          const accepted = regionMap[mLower] || [mLower];
          items = items.filter(ex =>
            accepted.includes(ex.muscleGroup.toLowerCase()) ||
            accepted.includes(ex.primaryMuscle.toLowerCase()) ||
            ex.secondaryMuscles.some(sm => accepted.includes(sm.toLowerCase()))
          );
        }
        if (experience && experience !== 'All') {
          items = items.filter(ex => ex.difficulty.toLowerCase() === experience.toLowerCase());
        }
        if (equipment && equipment !== 'All') {
          items = items.filter(ex => ex.requiredEquipment.some(eq => eq.toLowerCase() === equipment.toLowerCase()));
        }
        if (location && location !== 'All') {
          items = items.filter(ex => ex.locations.some(loc => loc.toLowerCase() === location.toLowerCase()));
        }
        if (maxDuration > 0) {
          items = items.filter(ex => ex.durationMin <= maxDuration);
        }
        if (style && style !== 'All') {
          items = items.filter(ex => ex.trainingStyle.toLowerCase() === style.toLowerCase());
        }
        if (search) {
          items = items.filter(ex =>
            ex.name.toLowerCase().includes(search) ||
            ex.primaryMuscle.toLowerCase().includes(search) ||
            ex.muscleGroup.toLowerCase().includes(search) ||
            ex.secondaryMuscles.some(m => m.toLowerCase().includes(search)) ||
            ex.requiredEquipment.some(eq => eq.toLowerCase().includes(search)) ||
            ex.trainingStyle.toLowerCase().includes(search)
          );
        }

        const diffOrder = { Beginner: 1, Intermediate: 2, Advanced: 3 };
        items.sort((a, b) => {
          if (sort === 'name_asc') return a.name.localeCompare(b.name);
          if (sort === 'name_desc') return b.name.localeCompare(a.name);
          if (sort === 'difficulty') return (diffOrder[a.difficulty] || 9) - (diffOrder[b.difficulty] || 9);
          if (sort === 'duration_asc') return a.durationMin - b.durationMin;
          // camera_first default
          if (a.cameraSupported !== b.cameraSupported) return a.cameraSupported ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

        const total = items.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const safePage = Math.min(page, totalPages);
        const start = (safePage - 1) * limit;
        const paged = items.slice(start, start + limit);

        return sendJson(res, 200, {
          items: paged,
          total,
          page: safePage,
          limit,
          totalPages
        });
      }

      if (pathname.startsWith('/api/exercises/') && req.method === 'GET') {
        const id = decodeURIComponent(pathname.slice('/api/exercises/'.length));
        const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id);
        if (!row) return sendJson(res, 404, { error: 'Exercise not found.' });
        return sendJson(res, 200, { exercise: serializeExerciseRow(row) });
      }

      if (pathname === '/api/nutrition/foods' && req.method === 'GET') {
        const q = (urlObj.searchParams.get('search') || '').trim().toLowerCase();
        const diet = (urlObj.searchParams.get('diet') || '').trim().toLowerCase();
        const category = (urlObj.searchParams.get('category') || '').trim().toLowerCase();

        let rows = db.prepare('SELECT * FROM food_database').all().map(formatFoodRow);
        if (q) {
          rows = rows.filter(f => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q));
        }
        if (diet && diet !== 'all' && diet !== 'balanced') {
          if (diet === 'vegan') rows = rows.filter(f => f.dietType.toLowerCase() === 'vegan');
          else if (diet === 'vegetarian') rows = rows.filter(f => ['vegan', 'vegetarian'].includes(f.dietType.toLowerCase()));
          else if (diet === 'eggetarian') rows = rows.filter(f => ['vegan', 'vegetarian', 'eggetarian'].includes(f.dietType.toLowerCase()));
        }
        if (category && category !== 'all') {
          rows = rows.filter(f => f.category.toLowerCase() === category);
        }
        return sendJson(res, 200, { foods: rows });
      }

      // === USER ROUTES (AUTOMATIC DEFAULT PROFILE WHEN NO BEARER TOKEN) ===
      const authUser = resolveActiveUser(req, db);
      if (!authUser) {
        return sendJson(res, 401, { error: 'Invalid authentication token.' });
      }

      // --- Profile & Calculator ---
      if (pathname === '/api/profile' && req.method === 'GET') {
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        return sendJson(res, 200, { profile });
      }

      if (pathname === '/api/profile' && req.method === 'PUT') {
        const body = await readJsonBody(req);
        const now = new Date().toISOString();

        if (body.name && String(body.name).trim().length >= 2) {
          db.prepare('UPDATE users SET name = ?, updated_at = ? WHERE id = ?')
            .run(String(body.name).trim(), now, authUser.id);
        }

        const age = body.age !== undefined ? clampOrNull(body.age, 13, 95) : null;
        const heightCm = body.heightCm !== undefined ? clampOrNull(body.heightCm, 100, 240) : null;
        const currentWeightKg = body.currentWeightKg !== undefined ? clampOrNull(body.currentWeightKg, 30, 300) : null;
        const targetWeightKg = body.targetWeightKg !== undefined && body.targetWeightKg !== '' && body.targetWeightKg !== null
          ? clampOrNull(body.targetWeightKg, 30, 300)
          : null;

        if (body.age !== undefined && age === null) {
          return sendJson(res, 400, { error: 'Age must be between 13 and 95.' });
        }
        if (body.heightCm !== undefined && heightCm === null) {
          return sendJson(res, 400, { error: 'Height must be between 100 and 240 cm.' });
        }
        if (body.currentWeightKg !== undefined && currentWeightKg === null) {
          return sendJson(res, 400, { error: 'Current weight must be between 30 and 300 kg.' });
        }

        const existing = getFormattedProfile(db, authUser.id, authUser.name);
        const merged = {
          age: age ?? existing.age ?? 28,
          sex: body.sex || existing.sex || 'male',
          heightCm: heightCm ?? existing.heightCm ?? 170,
          currentWeightKg: currentWeightKg ?? existing.currentWeightKg ?? 70,
          targetWeightKg: body.targetWeightKg === '' || body.targetWeightKg === null ? null : (targetWeightKg ?? existing.targetWeightKg),
          experience: body.experience || existing.experience || 'Beginner',
          primaryGoal: body.primaryGoal || existing.primaryGoal || 'General fitness',
          secondaryGoals: Array.isArray(body.secondaryGoals) ? body.secondaryGoals : existing.secondaryGoals,
          availableEquipment: Array.isArray(body.availableEquipment) ? body.availableEquipment : existing.availableEquipment,
          workoutLocation: body.workoutLocation || existing.workoutLocation || 'Home',
          daysPerWeek: Number(body.daysPerWeek ?? existing.daysPerWeek ?? 3),
          preferredDurationMin: Number(body.preferredDurationMin ?? existing.preferredDurationMin ?? 30),
          activityLevel: body.activityLevel || existing.activityLevel || 'light',
          dietaryPreference: body.dietaryPreference || existing.dietaryPreference || 'Balanced',
          allergies: Array.isArray(body.allergies) ? body.allergies : existing.allergies,
          budgetTier: body.budgetTier || existing.budgetTier || 'Moderate',
          sleepHours: Number(body.sleepHours ?? existing.sleepHours ?? 7.5),
          injuriesLimitations: body.injuriesLimitations !== undefined ? String(body.injuriesLimitations) : existing.injuriesLimitations,
          customNutritionTargets: body.customNutritionTargets !== undefined ? body.customNutritionTargets : existing.customNutritionTargets,
          progressPhotoConsent: body.progressPhotoConsent !== undefined ? Boolean(body.progressPhotoConsent) : existing.progressPhotoConsent,
          onboardingCompleted: body.onboardingCompleted !== undefined ? Boolean(body.onboardingCompleted) : true
        };

        db.prepare(`
          INSERT INTO user_profiles (
            user_id, age, sex, height_cm, current_weight_kg, target_weight_kg,
            experience, primary_goal, secondary_goals_json, available_equipment_json,
            workout_location, days_per_week, preferred_duration_min, activity_level,
            dietary_preference, allergies_json, budget_tier, sleep_hours,
            injuries_limitations, custom_nutrition_targets_json, progress_photo_consent,
            onboarding_completed, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET
            age = excluded.age,
            sex = excluded.sex,
            height_cm = excluded.height_cm,
            current_weight_kg = excluded.current_weight_kg,
            target_weight_kg = excluded.target_weight_kg,
            experience = excluded.experience,
            primary_goal = excluded.primary_goal,
            secondary_goals_json = excluded.secondary_goals_json,
            available_equipment_json = excluded.available_equipment_json,
            workout_location = excluded.workout_location,
            days_per_week = excluded.days_per_week,
            preferred_duration_min = excluded.preferred_duration_min,
            activity_level = excluded.activity_level,
            dietary_preference = excluded.dietary_preference,
            allergies_json = excluded.allergies_json,
            budget_tier = excluded.budget_tier,
            sleep_hours = excluded.sleep_hours,
            injuries_limitations = excluded.injuries_limitations,
            custom_nutrition_targets_json = excluded.custom_nutrition_targets_json,
            progress_photo_consent = excluded.progress_photo_consent,
            onboarding_completed = excluded.onboarding_completed,
            updated_at = excluded.updated_at
        `).run(
          authUser.id,
          merged.age,
          merged.sex,
          merged.heightCm,
          merged.currentWeightKg,
          merged.targetWeightKg,
          merged.experience,
          merged.primaryGoal,
          JSON.stringify(merged.secondaryGoals || []),
          JSON.stringify(merged.availableEquipment || ['No equipment']),
          merged.workoutLocation,
          merged.daysPerWeek,
          merged.preferredDurationMin,
          merged.activityLevel,
          merged.dietaryPreference,
          JSON.stringify(merged.allergies || []),
          merged.budgetTier,
          merged.sleepHours,
          merged.injuriesLimitations,
          JSON.stringify(merged.customNutritionTargets || null),
          merged.progressPhotoConsent ? 1 : 0,
          merged.onboardingCompleted ? 1 : 0,
          now
        );

        // Seed initial weight entry if user has no weight history yet
        const weightCount = db.prepare('SELECT COUNT(*) as c FROM weight_history WHERE user_id = ?').get(authUser.id).c;
        if (weightCount === 0 && merged.currentWeightKg) {
          const today = now.split('T')[0];
          db.prepare(`
            INSERT INTO weight_history (id, user_id, recorded_date, weight_kg, notes, created_at)
            VALUES (?, ?, ?, ?, 'Initial profile baseline', ?)
          `).run(crypto.randomUUID(), authUser.id, today, merged.currentWeightKg, now);
        }

        const updatedProfile = getFormattedProfile(db, authUser.id, body.name ? String(body.name).trim() : authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(updatedProfile, weights);
        return sendJson(res, 200, { profile: updatedProfile, metrics });
      }

      if (pathname === '/api/calculator' && req.method === 'GET') {
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(profile, weights);
        return sendJson(res, 200, { metrics });
      }

      if (pathname === '/api/calculator/targets' && req.method === 'PUT') {
        const body = await readJsonBody(req);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const safeMinCalories = (profile.sex || 'male') === 'female' ? 1200 : 1500;

        if (body.resetToRecommended) {
          db.prepare('UPDATE user_profiles SET custom_nutrition_targets_json = ?, updated_at = ? WHERE user_id = ?')
            .run('null', new Date().toISOString(), authUser.id);
        } else {
          const calories = Number(body.calories);
          const proteinG = Number(body.proteinG);
          const carbsG = Number(body.carbsG);
          const fatG = Number(body.fatG);
          if (!Number.isFinite(calories) || calories < safeMinCalories || calories > 6000) {
            return sendJson(res, 400, { error: `Calories must be between ${safeMinCalories} and 6000 kcal for safety.` });
          }
          const custom = {
            calories: Math.round(calories),
            proteinG: Math.max(30, Math.round(proteinG || 100)),
            carbsG: Math.max(30, Math.round(carbsG || 150)),
            fatG: Math.max(20, Math.round(fatG || 50))
          };
          db.prepare('UPDATE user_profiles SET custom_nutrition_targets_json = ?, updated_at = ? WHERE user_id = ?')
            .run(JSON.stringify(custom), new Date().toISOString(), authUser.id);
        }

        const updatedProfile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(updatedProfile, weights);
        return sendJson(res, 200, { profile: updatedProfile, metrics });
      }

      // --- Workout Plans ---
      if (pathname === '/api/plans/active' && req.method === 'GET') {
        const row = db.prepare('SELECT * FROM workout_plans WHERE user_id = ? AND is_active = 1 ORDER BY updated_at DESC LIMIT 1').get(authUser.id);
        return sendJson(res, 200, { plan: row ? formatPlanRow(row) : null });
      }

      if (pathname === '/api/plans/generate' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const overrides = {
          ...profile,
          ...(body.goal ? { primaryGoal: body.goal } : {}),
          ...(body.experience ? { experience: body.experience } : {}),
          ...(body.daysPerWeek ? { daysPerWeek: Number(body.daysPerWeek) } : {}),
          ...(body.durationMin ? { preferredDurationMin: Number(body.durationMin) } : {}),
          ...(body.location ? { workoutLocation: body.location } : {})
        };
        const allExercises = db.prepare('SELECT * FROM exercises').all().map(serializeExerciseRow);
        const recentSessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 5').all(authUser.id);
        const generated = generateWorkoutPlan(overrides, allExercises, recentSessions);

        const now = new Date().toISOString();
        const planId = crypto.randomUUID();
        db.prepare('UPDATE workout_plans SET is_active = 0 WHERE user_id = ?').run(authUser.id);
        db.prepare(`
          INSERT INTO workout_plans (
            id, user_id, title, split_type, goal, experience, days_per_week, duration_min, location, plan_json, is_active, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        `).run(
          planId,
          authUser.id,
          generated.title,
          generated.splitType,
          generated.goal,
          generated.experience,
          generated.daysPerWeek,
          generated.durationMin,
          generated.location,
          JSON.stringify(generated),
          now,
          now
        );

        const row = db.prepare('SELECT * FROM workout_plans WHERE id = ?').get(planId);
        return sendJson(res, 201, { plan: formatPlanRow(row) });
      }

      if (pathname === '/api/plans/replace-exercise' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const { dayNumber, oldExerciseId, newExerciseId } = body;
        const planRow = db.prepare('SELECT * FROM workout_plans WHERE user_id = ? AND is_active = 1 LIMIT 1').get(authUser.id);
        if (!planRow) return sendJson(res, 404, { error: 'No active workout plan found.' });

        const newExRow = db.prepare('SELECT * FROM exercises WHERE id = ?').get(newExerciseId);
        if (!newExRow) return sendJson(res, 404, { error: 'Replacement exercise not found.' });
        const newEx = serializeExerciseRow(newExRow);

        const planObj = JSON.parse(planRow.plan_json);
        let replaced = false;
        planObj.days = planObj.days.map(day => {
          if (day.dayNumber !== Number(dayNumber)) return day;
          day.exercises = day.exercises.map(ex => {
            if (!replaced && ex.exerciseId === oldExerciseId) {
              replaced = true;
              return {
                ...ex,
                exerciseId: newEx.id,
                name: newEx.name,
                targetMuscle: newEx.primaryMuscle,
                muscleGroup: newEx.muscleGroup,
                equipment: newEx.requiredEquipment.join(', '),
                instructions: newEx.instructions.join(' '),
                correctPosture: newEx.correctPosture,
                alternatives: newEx.alternatives,
                cameraSupported: newEx.cameraSupported
              };
            }
            return ex;
          });
          return day;
        });

        if (!replaced) {
          return sendJson(res, 400, { error: 'Could not locate target exercise in the specified day.' });
        }

        const now = new Date().toISOString();
        db.prepare('UPDATE workout_plans SET plan_json = ?, updated_at = ? WHERE id = ?')
          .run(JSON.stringify(planObj), now, planRow.id);

        const updated = db.prepare('SELECT * FROM workout_plans WHERE id = ?').get(planRow.id);
        return sendJson(res, 200, { plan: formatPlanRow(updated) });
      }

      // --- Workout Sessions & Progressive Overload ---
      if (pathname === '/api/workouts/sessions' && req.method === 'GET') {
        const sessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 50').all(authUser.id);
        const enriched = sessions.map(s => {
          const logs = db.prepare('SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY order_index ASC').all(s.id);
          return formatSessionRow(s, logs);
        });
        return sendJson(res, 200, { sessions: enriched });
      }

      if (pathname === '/api/workouts/records' && req.method === 'GET') {
        const rows = db.prepare(`
          SELECT exercise_id, exercise_name, MAX(max_weight_kg) as best_weight_kg, MAX(total_reps) as best_reps, MAX(total_volume_kg) as best_volume_kg, COUNT(*) as times_logged
          FROM exercise_logs
          WHERE user_id = ? AND status = 'completed'
          GROUP BY exercise_id, exercise_name
          ORDER BY best_volume_kg DESC
        `).all(authUser.id);
        return sendJson(res, 200, { records: rows });
      }

      if (pathname === '/api/workouts/sessions' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const now = new Date().toISOString();
        const sessionId = crypto.randomUUID();
        const status = body.status === 'completed' ? 'completed' : 'in_progress';
        const title = String(body.title || 'Workout Session').trim();
        const startedAt = body.startedAt ? String(body.startedAt) : now;

        // Prevent duplicate session records when client specifies explicit startedAt
        if (body.startedAt) {
          const existingDup = db.prepare(`
            SELECT * FROM workout_sessions WHERE user_id = ? AND title = ? AND started_at = ? LIMIT 1
          `).get(authUser.id, title, startedAt);
          if (existingDup) {
            const logs = db.prepare('SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY order_index ASC').all(existingDup.id);
            return sendJson(res, 200, { session: formatSessionRow(existingDup, logs), duplicatePrevented: true });
          }
        }

        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || 70);
        const durationSec = Math.max(0, Math.round(Number(body.durationSec || 0)));
        const activeDurationSec = body.activeDurationSec != null
          ? Math.max(0, Math.round(Number(body.activeDurationSec || 0)))
          : durationSec;
        const firstExId = Array.isArray(body.exercises) && body.exercises[0]?.exerciseId ? body.exercises[0].exerciseId : 'basic-squats';
        const fallbackCal = calculateExerciseCalories({
          exerciseId: firstExId,
          weightKg,
          activeDurationSec,
          intensity: body.intensity || 'moderate',
          avgMet: body.avgMet ?? null
        });
        const estimatedCalories = body.estimatedCalories != null && Number.isFinite(Number(body.estimatedCalories))
          ? Math.max(0, Math.round(Number(body.estimatedCalories) * 10) / 10)
          : fallbackCal.estimatedCalories;
        const avgMet = body.avgMet != null && Number.isFinite(Number(body.avgMet))
          ? Math.round(Number(body.avgMet) * 100) / 100
          : fallbackCal.avgMet;

        db.prepare(`
          INSERT INTO workout_sessions (
            id, user_id, plan_id, day_label, title, status, started_at, completed_at,
            duration_sec, total_volume_kg, total_reps, avg_form_score, pain_reported, difficulty_feedback, notes,
            estimated_calories, avg_met, active_duration_sec
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          sessionId,
          authUser.id,
          body.planId || null,
          body.dayLabel || null,
          title,
          status,
          startedAt,
          status === 'completed' ? now : null,
          durationSec,
          Number(body.totalVolumeKg || 0),
          Number(body.totalReps || 0),
          body.avgFormScore ?? null,
          body.painReported ? 1 : 0,
          body.difficultyFeedback || null,
          body.notes || '',
          estimatedCalories,
          avgMet,
          activeDurationSec
        );

        const exercises = Array.isArray(body.exercises) ? body.exercises : [];
        let sessionTotalReps = 0;
        let sessionTotalVol = 0;

        for (let i = 0; i < exercises.length; i++) {
          const ex = exercises[i];
          const sets = Array.isArray(ex.sets) ? ex.sets : [];
          const exReps = sets.reduce((s, set) => s + Number(set.reps || 0), 0) || Number(ex.totalReps || 0);
          const exMaxWeight = sets.reduce((m, set) => Math.max(m, Number(set.weightKg || 0)), 0);
          const exVol = sets.reduce((s, set) => s + Number(set.reps || 0) * Number(set.weightKg || 0), 0);
          sessionTotalReps += exReps;
          sessionTotalVol += exVol;

          const prevBest = db.prepare(`
            SELECT MAX(max_weight_kg) as bestW, MAX(total_reps) as bestR
            FROM exercise_logs WHERE user_id = ? AND exercise_id = ? AND status = 'completed'
          `).get(authUser.id, ex.exerciseId);

          const isPr = ex.status === 'completed' && (
            (exMaxWeight > 0 && exMaxWeight > Number(prevBest?.bestW || 0)) ||
            (exMaxWeight === 0 && exReps > Number(prevBest?.bestR || 0))
          );

          db.prepare(`
            INSERT INTO exercise_logs (
              id, session_id, user_id, exercise_id, exercise_name, order_index, status,
              sets_json, target_sets, target_reps, rest_sec, total_reps, max_weight_kg,
              total_volume_kg, is_pr, form_score, replaced_from_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            crypto.randomUUID(),
            sessionId,
            authUser.id,
            ex.exerciseId,
            ex.name || ex.exerciseName || ex.exerciseId,
            i,
            ex.status || (status === 'completed' ? 'completed' : 'pending'),
            JSON.stringify(sets),
            Number(ex.targetSets || 3),
            String(ex.targetReps || '10 - 12'),
            Number(ex.restSeconds || 60),
            exReps,
            exMaxWeight,
            Math.round(exVol * 10) / 10,
            isPr ? 1 : 0,
            ex.formScore ?? null,
            ex.replacedFromId || null,
            now
          );
        }

        if (exercises.length > 0 && (sessionTotalReps > 0 || sessionTotalVol > 0)) {
          db.prepare('UPDATE workout_sessions SET total_reps = ?, total_volume_kg = ? WHERE id = ?')
            .run(sessionTotalReps, Math.round(sessionTotalVol * 10) / 10, sessionId);
        }

        const created = db.prepare('SELECT * FROM workout_sessions WHERE id = ?').get(sessionId);
        const logs = db.prepare('SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY order_index ASC').all(sessionId);
        return sendJson(res, 201, { session: formatSessionRow(created, logs) });
      }

      if (pathname.startsWith('/api/workouts/sessions/') && pathname.endsWith('/complete') && req.method === 'POST') {
        const sessionId = pathname.split('/')[4];
        const session = db.prepare('SELECT * FROM workout_sessions WHERE id = ? AND user_id = ?').get(sessionId, authUser.id);
        if (!session) return sendJson(res, 404, { error: 'Workout session not found.' });

        const body = await readJsonBody(req);
        const now = new Date().toISOString();
        const painReported = Boolean(body.painReported);
        const difficultyFeedback = body.difficultyFeedback || 'moderate';
        const durationSec = Number(body.durationSec || session.duration_sec || 0);
        const exercises = Array.isArray(body.exercises) ? body.exercises : [];

        let totalReps = 0;
        let totalVol = 0;
        let formScoreSum = 0;
        let formScoreCount = 0;

        // Replace exercise logs cleanly with final completed state
        db.prepare('DELETE FROM exercise_logs WHERE session_id = ? AND user_id = ?').run(sessionId, authUser.id);

        const overloadGuidance = [];
        for (let i = 0; i < exercises.length; i++) {
          const ex = exercises[i];
          const sets = Array.isArray(ex.sets) ? ex.sets : [];
          const exReps = sets.reduce((s, set) => s + Number(set.reps || 0), 0);
          const exMaxWeight = sets.reduce((m, set) => Math.max(m, Number(set.weightKg || 0)), 0);
          const exVol = sets.reduce((s, set) => s + Number(set.reps || 0) * Number(set.weightKg || 0), 0);

          totalReps += exReps;
          totalVol += exVol;
          if (ex.formScore != null) {
            formScoreSum += Number(ex.formScore);
            formScoreCount++;
          }

          const prevBest = db.prepare(`
            SELECT MAX(max_weight_kg) as bestW, MAX(total_reps) as bestR
            FROM exercise_logs WHERE user_id = ? AND exercise_id = ? AND status = 'completed'
          `).get(authUser.id, ex.exerciseId);

          const isPr = ex.status === 'completed' && (
            (exMaxWeight > 0 && exMaxWeight > Number(prevBest?.bestW || 0)) ||
            (exMaxWeight === 0 && exReps > Number(prevBest?.bestR || 0))
          );

          db.prepare(`
            INSERT INTO exercise_logs (
              id, session_id, user_id, exercise_id, exercise_name, order_index, status,
              sets_json, target_sets, target_reps, rest_sec, total_reps, max_weight_kg,
              total_volume_kg, is_pr, form_score, replaced_from_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            crypto.randomUUID(),
            sessionId,
            authUser.id,
            ex.exerciseId,
            ex.name || ex.exerciseName || ex.exerciseId,
            i,
            ex.status || 'completed',
            JSON.stringify(sets),
            Number(ex.targetSets || 3),
            String(ex.targetReps || '10 - 12'),
            Number(ex.restSeconds || 60),
            exReps,
            exMaxWeight,
            Math.round(exVol * 10) / 10,
            isPr ? 1 : 0,
            ex.formScore ?? null,
            ex.replacedFromId || null,
            now
          );

          // Safe progressive overload check: NEVER suggest increase if pain, too_hard, or poor form!
          if (ex.status === 'completed' && sets.length > 0) {
            if (painReported || difficultyFeedback === 'too_hard' || (ex.formScore != null && ex.formScore < 75)) {
              overloadGuidance.push({
                exerciseName: ex.name || ex.exerciseName,
                recommendation: 'Maintain or reduce load next session—prioritize pain-free form and smooth control.'
              });
            } else if (difficultyFeedback === 'easy') {
              overloadGuidance.push({
                exerciseName: ex.name || ex.exerciseName,
                recommendation: exMaxWeight > 0
                  ? `Clean execution—consider +1–2.5 kg or +1–2 reps next session if form stays crisp.`
                  : `Clean execution—consider +2 reps per set next session.`
              });
            } else {
              overloadGuidance.push({
                exerciseName: ex.name || ex.exerciseName,
                recommendation: 'Solid stimulus—stay at this load until all sets feel comfortable with crisp form.'
              });
            }
          }
        }

        const avgFormScore = formScoreCount > 0 ? Math.round((formScoreSum / formScoreCount) * 10) / 10 : (body.avgFormScore ?? null);
        const profileForCal = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKgCal = Number(profileForCal.currentWeightKg || 70);
        const activeDurComplete = body.activeDurationSec != null
          ? Math.max(0, Math.round(Number(body.activeDurationSec)))
          : durationSec;
        const primaryExComplete = exercises[0]?.exerciseId || 'basic-squats';
        const computedCalComplete = calculateExerciseCalories({
          exerciseId: primaryExComplete,
          weightKg: weightKgCal,
          activeDurationSec: activeDurComplete,
          intensity: body.intensity || 'moderate',
          avgMet: body.avgMet ?? null
        });
        const finalEstCal = body.estimatedCalories != null && Number.isFinite(Number(body.estimatedCalories))
          ? Math.max(0, Math.round(Number(body.estimatedCalories) * 10) / 10)
          : computedCalComplete.estimatedCalories;
        const finalAvgMet = body.avgMet != null && Number.isFinite(Number(body.avgMet))
          ? Math.round(Number(body.avgMet) * 100) / 100
          : computedCalComplete.avgMet;

        db.prepare(`
          UPDATE workout_sessions SET
            status = 'completed',
            completed_at = ?,
            duration_sec = ?,
            total_volume_kg = ?,
            total_reps = ?,
            avg_form_score = ?,
            pain_reported = ?,
            difficulty_feedback = ?,
            notes = ?,
            estimated_calories = ?,
            avg_met = ?,
            active_duration_sec = ?
          WHERE id = ? AND user_id = ?
        `).run(
          now,
          durationSec,
          Math.round(totalVol * 10) / 10,
          totalReps,
          avgFormScore,
          painReported ? 1 : 0,
          difficultyFeedback,
          body.notes || '',
          finalEstCal,
          finalAvgMet,
          activeDurComplete,
          sessionId,
          authUser.id
        );

        // Mark day exercise completion in active plan if dayLabel matches
        if (session.plan_id && session.day_label) {
          const planRow = db.prepare('SELECT * FROM workout_plans WHERE id = ? AND user_id = ?').get(session.plan_id, authUser.id);
          if (planRow) {
            const planObj = JSON.parse(planRow.plan_json);
            const completedIds = new Set(exercises.filter(e => e.status === 'completed').map(e => e.exerciseId));
            planObj.days = planObj.days.map(d => {
              if (d.dayName !== session.day_label) return d;
              d.exercises = d.exercises.map(ex => ({
                ...ex,
                completed: completedIds.has(ex.exerciseId) ? true : ex.completed
              }));
              return d;
            });
            db.prepare('UPDATE workout_plans SET plan_json = ?, updated_at = ? WHERE id = ?')
              .run(JSON.stringify(planObj), now, planRow.id);
          }
        }

        const updated = db.prepare('SELECT * FROM workout_sessions WHERE id = ?').get(sessionId);
        const logs = db.prepare('SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY order_index ASC').all(sessionId);
        return sendJson(res, 200, {
          session: formatSessionRow(updated, logs),
          overloadGuidance
        });
      }

      // --- Weight & Measurements ---
      if (pathname === '/api/weight' && req.method === 'GET') {
        const weights = getWeightHistoryRows(db, authUser.id);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const metrics = calculateFitnessMetrics(profile, weights);
        return sendJson(res, 200, { weights, weeklyTrend: metrics.weeklyTrend });
      }

      if (pathname === '/api/weight' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const weightKg = clampOrNull(body.weightKg, 30, 300);
        if (weightKg === null) return sendJson(res, 400, { error: 'Weight must be between 30 and 300 kg.' });

        const recordedDate = String(body.recordedDate || new Date().toISOString().split('T')[0]);
        const bodyFatPct = body.bodyFatPct !== undefined && body.bodyFatPct !== '' && body.bodyFatPct !== null
          ? clampOrNull(body.bodyFatPct, 3, 65)
          : null;
        const photoConsent = Boolean(body.photoConsent);
        const photoDataUrl = photoConsent && body.photoDataUrl ? String(body.photoDataUrl) : null;
        if (body.photoDataUrl && !photoConsent) {
          return sendJson(res, 400, { error: 'Explicit user consent is required to store progress photos.' });
        }

        const now = new Date().toISOString();
        const id = crypto.randomUUID();
        db.prepare(`
          INSERT INTO weight_history (id, user_id, recorded_date, weight_kg, body_fat_pct, notes, photo_data_url, photo_consent, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, authUser.id, recordedDate, weightKg, bodyFatPct, String(body.notes || ''), photoDataUrl, photoConsent ? 1 : 0, now);

        // Keep profile current_weight_kg synced with latest weigh-in
        db.prepare('UPDATE user_profiles SET current_weight_kg = ?, updated_at = ? WHERE user_id = ?')
          .run(weightKg, now, authUser.id);

        const weights = getWeightHistoryRows(db, authUser.id);
        return sendJson(res, 201, { weights });
      }

      if (pathname.startsWith('/api/weight/') && req.method === 'DELETE') {
        const id = pathname.slice('/api/weight/'.length);
        db.prepare('DELETE FROM weight_history WHERE id = ? AND user_id = ?').run(id, authUser.id);
        const weights = getWeightHistoryRows(db, authUser.id);
        return sendJson(res, 200, { weights });
      }

      if (pathname === '/api/measurements' && req.method === 'GET') {
        const rows = db.prepare('SELECT * FROM body_measurements WHERE user_id = ? ORDER BY recorded_date ASC, created_at ASC').all(authUser.id);
        return sendJson(res, 200, { measurements: rows.map(formatMeasurementRow) });
      }

      if (pathname === '/api/measurements' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const recordedDate = String(body.recordedDate || new Date().toISOString().split('T')[0]);
        const now = new Date().toISOString();

        db.prepare(`
          INSERT INTO body_measurements (id, user_id, recorded_date, waist_cm, chest_cm, arm_cm, thigh_cm, hip_cm, notes, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          crypto.randomUUID(),
          authUser.id,
          recordedDate,
          nullableNumber(body.waistCm),
          nullableNumber(body.chestCm),
          nullableNumber(body.armCm),
          nullableNumber(body.thighCm),
          nullableNumber(body.hipCm),
          String(body.notes || ''),
          now
        );

        const rows = db.prepare('SELECT * FROM body_measurements WHERE user_id = ? ORDER BY recorded_date ASC, created_at ASC').all(authUser.id);
        return sendJson(res, 201, { measurements: rows.map(formatMeasurementRow) });
      }

      // --- Walking & Daily Activity ---
      if (pathname === '/api/activity' && req.method === 'GET') {
        const rows = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? ORDER BY activity_date DESC LIMIT 90').all(authUser.id);
        return sendJson(res, 200, { activities: rows.map(formatActivityRow) });
      }

      if (pathname === '/api/activity' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const activityDate = String(body.activityDate || new Date().toISOString().split('T')[0]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
          return sendJson(res, 400, { error: 'Invalid activityDate format (expected YYYY-MM-DD).' });
        }
        const steps = Math.max(0, Math.min(200000, Math.round(Number(body.steps || 0))));
        const distanceKm = body.distanceKm != null && body.distanceKm !== ''
          ? Math.max(0, Math.round(Number(body.distanceKm) * 100) / 100)
          : Math.round(steps * 0.00075 * 100) / 100;
        const durationMin = body.durationMin != null && body.durationMin !== ''
          ? Math.max(0, Math.round(Number(body.durationMin)))
          : Math.round(steps / 100);

        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || 70);
        const dailyStepGoal = Math.max(1000, Math.min(100000, Math.round(Number(body.dailyStepGoal || 8000))));
        const source = ['health_import', 'gps', 'motion_sensor', 'gps_sensor'].includes(body.source) ? body.source : 'manual';
        const now = new Date().toISOString();

        // Preserve live/completed walking sessions for this date while recording manual entry
        const sessionSum = db.prepare(`
          SELECT COALESCE(SUM(steps), 0) AS s_steps, COALESCE(SUM(distance_km), 0) AS s_dist, COALESCE(SUM(duration_sec), 0) AS s_dur
          FROM walking_sessions WHERE user_id = ? AND activity_date = ?
        `).get(authUser.id, activityDate);

        const manualSteps = Math.max(0, steps - Number(sessionSum?.s_steps || 0));
        const manualDist = Math.max(0, Math.round((distanceKm - Number(sessionSum?.s_dist || 0)) * 100) / 100);
        const manualDurMin = Math.max(0, Math.round(durationMin - Number(sessionSum?.s_dur || 0) / 60));

        db.prepare(`
          INSERT INTO daily_activity (
            id, user_id, activity_date, steps, distance_km, duration_min, pace_min_per_km,
            calories_est, source, daily_step_goal, notes, updated_at,
            avg_speed_kmh, manual_steps, manual_distance_km, manual_duration_min
          ) VALUES (?, ?, ?, 0, 0, 0, NULL, 0, ?, ?, ?, ?, 0, ?, ?, ?)
          ON CONFLICT(user_id, activity_date) DO UPDATE SET
            source = excluded.source,
            daily_step_goal = excluded.daily_step_goal,
            notes = excluded.notes,
            manual_steps = excluded.manual_steps,
            manual_distance_km = excluded.manual_distance_km,
            manual_duration_min = excluded.manual_duration_min,
            updated_at = excluded.updated_at
        `).run(
          crypto.randomUUID(),
          authUser.id,
          activityDate,
          source,
          dailyStepGoal,
          String(body.notes || ''),
          now,
          manualSteps,
          manualDist,
          manualDurMin
        );

        syncDailyActivityFromWalkingSessions(db, authUser.id, activityDate, weightKg, dailyStepGoal, source, String(body.notes || ''));

        const rows = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? ORDER BY activity_date DESC LIMIT 90').all(authUser.id);
        return sendJson(res, 201, { activities: rows.map(formatActivityRow) });
      }

      // --- Walking Session & Calorie Burn Monitoring ---
      if (pathname === '/api/walking/today' && req.method === 'GET') {
        const todayDate = String(urlObj.searchParams.get('date') || new Date().toISOString().split('T')[0]);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || 70);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(profile, weights);

        const activeRow = db.prepare(`
          SELECT * FROM walking_sessions
          WHERE user_id = ? AND status IN ('active', 'paused')
          ORDER BY started_at DESC LIMIT 1
        `).get(authUser.id);

        const todaySessions = db.prepare(`
          SELECT * FROM walking_sessions
          WHERE user_id = ? AND activity_date = ?
          ORDER BY started_at DESC
        `).all(authUser.id, todayDate).map(formatWalkingSessionRow);

        let todayActRow = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?').get(authUser.id, todayDate);
        if (todaySessions.length > 0 || !todayActRow) {
          todayActRow = syncDailyActivityFromWalkingSessions(db, authUser.id, todayDate, weightKg);
        }

        const todayActivity = formatActivityRow(todayActRow);
        const progressPct = Math.min(100, Math.round((Number(todayActivity.steps || 0) / Math.max(1, Number(todayActivity.dailyStepGoal || 8000))) * 100));

        return sendJson(res, 200, {
          activityDate: todayDate,
          todayActivity,
          progressPct,
          activeSession: activeRow ? formatWalkingSessionRow(activeRow) : null,
          todaySessions,
          weightKg,
          estimatedTdee: metrics.tdee,
          calorieNote: 'Active walking calories are estimated with MET × 3.5 × weight(kg) × duration(min) / 200 and tracked separately from your total daily TDEE.'
        });
      }

      if (pathname === '/api/walking/history' && req.method === 'GET') {
        const sessions = db.prepare(`
          SELECT * FROM walking_sessions
          WHERE user_id = ?
          ORDER BY started_at DESC LIMIT 100
        `).all(authUser.id).map(formatWalkingSessionRow);
        const dailyHistory = db.prepare(`
          SELECT * FROM daily_activity
          WHERE user_id = ?
          ORDER BY activity_date DESC LIMIT 90
        `).all(authUser.id).map(formatActivityRow);
        return sendJson(res, 200, { sessions, dailyHistory });
      }

      if (pathname === '/api/walking/goal' && req.method === 'PUT') {
        const body = await readJsonBody(req);
        const dailyStepGoal = Math.round(Number(body.dailyStepGoal));
        if (!Number.isFinite(dailyStepGoal) || dailyStepGoal < 1000 || dailyStepGoal > 50000) {
          return sendJson(res, 400, { error: 'Daily step goal must be between 1,000 and 50,000 steps.' });
        }
        const activityDate = String(body.activityDate || new Date().toISOString().split('T')[0]);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || 70);
        const updatedRow = syncDailyActivityFromWalkingSessions(db, authUser.id, activityDate, weightKg, dailyStepGoal);
        return sendJson(res, 200, {
          dailyStepGoal,
          todayActivity: formatActivityRow(updatedRow)
        });
      }

      if (pathname === '/api/walking/sessions/start' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const existingActive = db.prepare(`
          SELECT * FROM walking_sessions
          WHERE user_id = ? AND status IN ('active', 'paused')
          ORDER BY started_at DESC LIMIT 1
        `).get(authUser.id);

        if (existingActive) {
          return sendJson(res, 409, {
            error: 'A walking session is already active or paused. Resume or stop it before starting a new walk.',
            session: formatWalkingSessionRow(existingActive)
          });
        }

        const now = new Date().toISOString();
        const activityDate = String(body.activityDate || now.split('T')[0]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
          return sendJson(res, 400, { error: 'Invalid activityDate format.' });
        }

        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || 70);
        const source = ['gps', 'motion_sensor', 'gps_sensor', 'manual'].includes(body.source) ? body.source : 'gps_sensor';
        const activityType = String(body.activityType || 'walking').slice(0, 40);
        const id = crypto.randomUUID();

        db.prepare(`
          INSERT INTO walking_sessions (
            id, user_id, activity_date, activity_type, status, source,
            steps, distance_km, duration_sec, current_speed_kmh, avg_speed_kmh,
            calories_burned, met_value, weight_kg_used, started_at, last_updated_at, notes
          ) VALUES (?, ?, ?, ?, 'active', ?, 0, 0, 0, 0, 0, 0, 2.0, ?, ?, ?, ?)
        `).run(id, authUser.id, activityDate, activityType, source, weightKg, now, now, String(body.notes || ''));

        const created = db.prepare('SELECT * FROM walking_sessions WHERE id = ?').get(id);
        return sendJson(res, 201, { session: formatWalkingSessionRow(created) });
      }

      if (pathname.startsWith('/api/walking/sessions/') && req.method === 'PATCH') {
        const sessionId = pathname.slice('/api/walking/sessions/'.length);
        const session = db.prepare('SELECT * FROM walking_sessions WHERE id = ? AND user_id = ?').get(sessionId, authUser.id);
        if (!session) return sendJson(res, 404, { error: 'Walking session not found.' });
        if (session.status === 'completed') {
          return sendJson(res, 400, { error: 'Cannot update an already completed walking session.' });
        }

        const body = await readJsonBody(req);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || session.weight_kg_used || 70);
        const updated = updateWalkingSessionMetrics(db, session, body, weightKg);
        const todayAct = syncDailyActivityFromWalkingSessions(db, authUser.id, updated.activity_date, weightKg);

        return sendJson(res, 200, {
          session: formatWalkingSessionRow(updated),
          todayActivity: formatActivityRow(todayAct)
        });
      }

      if (pathname.startsWith('/api/walking/sessions/') && pathname.endsWith('/pause') && req.method === 'POST') {
        const sessionId = pathname.slice('/api/walking/sessions/'.length, -'/pause'.length);
        const session = db.prepare('SELECT * FROM walking_sessions WHERE id = ? AND user_id = ?').get(sessionId, authUser.id);
        if (!session) return sendJson(res, 404, { error: 'Walking session not found.' });
        if (session.status === 'completed') {
          return sendJson(res, 400, { error: 'Completed walking session cannot be paused.' });
        }

        const body = await readJsonBody(req);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || session.weight_kg_used || 70);
        const now = new Date().toISOString();
        const merged = updateWalkingSessionMetrics(db, session, body, weightKg, { status: 'paused', pausedAt: now });
        const todayAct = syncDailyActivityFromWalkingSessions(db, authUser.id, merged.activity_date, weightKg);

        return sendJson(res, 200, {
          session: formatWalkingSessionRow(merged),
          todayActivity: formatActivityRow(todayAct)
        });
      }

      if (pathname.startsWith('/api/walking/sessions/') && pathname.endsWith('/resume') && req.method === 'POST') {
        const sessionId = pathname.slice('/api/walking/sessions/'.length, -'/resume'.length);
        const session = db.prepare('SELECT * FROM walking_sessions WHERE id = ? AND user_id = ?').get(sessionId, authUser.id);
        if (!session) return sendJson(res, 404, { error: 'Walking session not found.' });
        if (session.status === 'completed') {
          return sendJson(res, 400, { error: 'Completed walking session cannot be resumed.' });
        }

        const now = new Date().toISOString();
        db.prepare(`
          UPDATE walking_sessions SET status = 'active', paused_at = NULL, last_updated_at = ?
          WHERE id = ? AND user_id = ?
        `).run(now, sessionId, authUser.id);

        const updated = db.prepare('SELECT * FROM walking_sessions WHERE id = ?').get(sessionId);
        return sendJson(res, 200, { session: formatWalkingSessionRow(updated) });
      }

      if (pathname.startsWith('/api/walking/sessions/') && pathname.endsWith('/stop') && req.method === 'POST') {
        const sessionId = pathname.slice('/api/walking/sessions/'.length, -'/stop'.length);
        const session = db.prepare('SELECT * FROM walking_sessions WHERE id = ? AND user_id = ?').get(sessionId, authUser.id);
        if (!session) return sendJson(res, 404, { error: 'Walking session not found.' });
        if (session.status === 'completed') {
          return sendJson(res, 200, { session: formatWalkingSessionRow(session) });
        }

        const body = await readJsonBody(req);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weightKg = Number(profile.currentWeightKg || session.weight_kg_used || 70);
        const now = new Date().toISOString();
        const completed = updateWalkingSessionMetrics(db, session, body, weightKg, { status: 'completed', endedAt: now, pausedAt: null });
        const todayAct = syncDailyActivityFromWalkingSessions(db, authUser.id, completed.activity_date, weightKg);

        return sendJson(res, 200, {
          session: formatWalkingSessionRow(completed),
          todayActivity: formatActivityRow(todayAct)
        });
      }

      // --- Nutrition & Hydration ---
      if (pathname === '/api/nutrition/logs' && req.method === 'GET') {
        const date = urlObj.searchParams.get('date') || new Date().toISOString().split('T')[0];
        const logs = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date = ? ORDER BY created_at DESC').all(authUser.id, date).map(formatNutritionRow);
        const history = db.prepare('SELECT log_date, SUM(calories) as calories, SUM(protein_g) as proteinG, SUM(carbs_g) as carbsG, SUM(fat_g) as fatG FROM nutrition_logs WHERE user_id = ? GROUP BY log_date ORDER BY log_date DESC LIMIT 30').all(authUser.id);
        const water = db.prepare('SELECT * FROM water_logs WHERE user_id = ? AND log_date = ?').get(authUser.id, date);
        return sendJson(res, 200, {
          date,
          logs,
          history,
          water: water ? { logDate: water.log_date, mlTotal: water.ml_total, targetMl: water.target_ml } : { logDate: date, mlTotal: 0, targetMl: 2500 }
        });
      }

      if (pathname === '/api/nutrition/logs' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const logDate = String(body.logDate || new Date().toISOString().split('T')[0]);
        const mealType = String(body.mealType || 'Breakfast');
        const servings = Math.max(0.25, Math.min(20, Number(body.servings || 1)));
        const now = new Date().toISOString();

        let foodName = String(body.foodName || '').trim();
        let servingLabel = String(body.servingLabel || '1 serving');
        let calories = Number(body.calories || 0);
        let proteinG = Number(body.proteinG || 0);
        let carbsG = Number(body.carbsG || 0);
        let fatG = Number(body.fatG || 0);
        let fibreG = Number(body.fibreG || 0);
        let isProcessed = body.isProcessed ? 1 : 0;
        const sourceType = String(body.sourceType || (body.foodId ? 'database' : 'manual'));
        const detectedIngredientsJson = JSON.stringify(Array.isArray(body.detectedIngredients) ? body.detectedIngredients : []);
        const confidence = body.confidence != null ? Number(body.confidence) : null;
        const comparisonNote = String(body.comparisonNote || '');

        if (body.foodId) {
          const food = db.prepare('SELECT * FROM food_database WHERE id = ?').get(body.foodId);
          if (!food) return sendJson(res, 404, { error: 'Food item not found.' });
          foodName = food.name;
          servingLabel = `${servings} × ${food.serving_label}`;
          calories = Math.round(food.calories * servings);
          proteinG = Math.round(food.protein_g * servings * 10) / 10;
          carbsG = Math.round(food.carbs_g * servings * 10) / 10;
          fatG = Math.round(food.fat_g * servings * 10) / 10;
          fibreG = Math.round((food.fibre_g || 0) * servings * 10) / 10;
          isProcessed = food.is_processed ? 1 : 0;
        } else if (!foodName || calories < 0) {
          return sendJson(res, 400, { error: 'Please specify a food name and valid calorie estimate.' });
        }

        db.prepare(`
          INSERT INTO nutrition_logs (
            id, user_id, log_date, meal_type, food_id, food_name, servings, serving_label,
            calories, protein_g, carbs_g, fat_g, fibre_g, source_type, detected_ingredients_json,
            is_processed, confidence, comparison_note, is_estimated, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        `).run(
          crypto.randomUUID(),
          authUser.id,
          logDate,
          mealType,
          body.foodId || null,
          foodName,
          servings,
          servingLabel,
          calories,
          proteinG,
          carbsG,
          fatG,
          fibreG,
          sourceType,
          detectedIngredientsJson,
          isProcessed,
          confidence,
          comparisonNote,
          now
        );

        const logs = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date = ? ORDER BY created_at DESC').all(authUser.id, logDate).map(formatNutritionRow);
        return sendJson(res, 201, { logs });
      }

      if (pathname.startsWith('/api/nutrition/logs/') && req.method === 'DELETE') {
        const id = pathname.slice('/api/nutrition/logs/'.length);
        db.prepare('DELETE FROM nutrition_logs WHERE id = ? AND user_id = ?').run(id, authUser.id);
        return sendJson(res, 200, { deleted: true });
      }

      if (pathname === '/api/nutrition/water' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const logDate = String(body.logDate || new Date().toISOString().split('T')[0]);
        const mlTotal = Math.max(0, Math.min(10000, Math.round(Number(body.mlTotal ?? 0))));
        const targetMl = Math.max(1000, Math.min(6000, Math.round(Number(body.targetMl ?? 2500))));
        const now = new Date().toISOString();

        db.prepare(`
          INSERT INTO water_logs (id, user_id, log_date, ml_total, target_ml, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, log_date) DO UPDATE SET
            ml_total = excluded.ml_total,
            target_ml = excluded.target_ml,
            updated_at = excluded.updated_at
        `).run(crypto.randomUUID(), authUser.id, logDate, mlTotal, targetMl, now);

        return sendJson(res, 200, { water: { logDate, mlTotal, targetMl } });
      }

      if (pathname === '/api/nutrition/suggestions' && req.method === 'GET') {
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(profile, weights);
        const foods = db.prepare('SELECT * FROM food_database').all().map(formatFoodRow);
        const suggestions = generateMealSuggestions(profile, metrics.recommended, foods);
        return sendJson(res, 200, suggestions);
      }

      // --- AI Regional Diet, PG Menu Intelligence, Vision Food Analysis & Weekly Email ---
      if (pathname === '/api/diet/profile' && req.method === 'GET') {
        const dietProfile = getFormattedDietProfile(db, authUser.id);
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        return sendJson(res, 200, {
          dietProfile,
          regions: INDIAN_STATES_REGIONS,
          existingFitnessProfile: {
            age: profile.age,
            sex: profile.sex,
            heightCm: profile.heightCm,
            currentWeightKg: profile.currentWeightKg,
            targetWeightKg: profile.targetWeightKg,
            primaryGoal: profile.primaryGoal,
            dietaryPreference: profile.dietaryPreference,
            budgetTier: profile.budgetTier,
            allergies: profile.allergies,
            activityLevel: profile.activityLevel
          }
        });
      }

      if (pathname === '/api/diet/profile' && req.method === 'PUT') {
        const body = await readJsonBody(req);
        const now = new Date().toISOString();
        const existing = getFormattedDietProfile(db, authUser.id);

        const country = String(body.country ?? existing.country ?? 'India').trim() || 'India';
        const state = String(body.state ?? existing.state ?? '').trim();
        const city = String(body.city ?? existing.city ?? '').trim();
        const area = String(body.area ?? existing.area ?? '').trim();
        const livingRaw = String(body.livingSituation ?? existing.livingSituation ?? 'home').toLowerCase();
        const livingSituation = ['pg', 'rented', 'home'].includes(livingRaw) ? livingRaw : 'home';
        const modeRaw = String(body.dietMode ?? existing.dietMode ?? 'regional').toLowerCase();
        const dietMode = ['regional', 'fitness'].includes(modeRaw) ? modeRaw : 'regional';
        const cookingSetup = String(body.cookingSetup ?? existing.cookingSetup ?? (livingSituation === 'rented' ? 'Induction / Kettle' : 'Full kitchen')).trim();
        const cuisinePreferences = Array.isArray(body.cuisinePreferences) ? body.cuisinePreferences : existing.cuisinePreferences;
        const dislikedFoods = Array.isArray(body.dislikedFoods) ? body.dislikedFoods : existing.dislikedFoods;
        const weeklyEmailConsent = body.weeklyEmailConsent !== undefined ? (body.weeklyEmailConsent ? 1 : 0) : (existing.weeklyEmailConsent ? 1 : 0);

        // Optional convenience update of dietaryPreference / budgetTier in existing user_profiles if user edits them here
        if (body.dietaryPreference !== undefined || body.budgetTier !== undefined) {
          db.prepare(`
            UPDATE user_profiles SET
              dietary_preference = COALESCE(?, dietary_preference),
              budget_tier = COALESCE(?, budget_tier),
              updated_at = ?
            WHERE user_id = ?
          `).run(body.dietaryPreference || null, body.budgetTier || null, now, authUser.id);
        }

        db.prepare(`
          INSERT INTO diet_profiles (
            user_id, country, state, city, area, living_situation, diet_mode, cooking_setup,
            cuisine_preferences_json, disliked_foods_json, weekly_email_consent, email_frequency, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'weekly', ?)
          ON CONFLICT(user_id) DO UPDATE SET
            country = excluded.country,
            state = excluded.state,
            city = excluded.city,
            area = excluded.area,
            living_situation = excluded.living_situation,
            diet_mode = excluded.diet_mode,
            cooking_setup = excluded.cooking_setup,
            cuisine_preferences_json = excluded.cuisine_preferences_json,
            disliked_foods_json = excluded.disliked_foods_json,
            weekly_email_consent = excluded.weekly_email_consent,
            updated_at = excluded.updated_at
        `).run(
          authUser.id,
          country,
          state,
          city,
          area,
          livingSituation,
          dietMode,
          cookingSetup,
          JSON.stringify(cuisinePreferences || []),
          JSON.stringify(dislikedFoods || []),
          weeklyEmailConsent,
          now
        );

        return sendJson(res, 200, { dietProfile: getFormattedDietProfile(db, authUser.id) });
      }

      if (pathname === '/api/diet/plan' && req.method === 'GET') {
        const date = urlObj.searchParams.get('date') || new Date().toISOString().split('T')[0];
        const ctx = buildUserDietContext(db, authUser, date);
        const plan = generateRegionalDietPlan(ctx);
        const dailyCoaching = buildDailyFoodCoaching({
          logs: ctx.todayNutrition,
          adjustedTargets: ctx.adjustedTargets,
          recommendedPlan: plan
        });
        return sendJson(res, 200, {
          date,
          dietProfile: ctx.dietProfile,
          plan,
          dailyCoaching,
          fitnessSnapshot: {
            age: ctx.profile.age,
            heightCm: ctx.profile.heightCm,
            currentWeightKg: ctx.profile.currentWeightKg,
            targetWeightKg: ctx.profile.targetWeightKg,
            primaryGoal: ctx.profile.primaryGoal,
            activityLevel: ctx.profile.activityLevel,
            todayWorkoutCalories: ctx.adjustedTargets.todayWorkoutCalories,
            todayWorkoutMinutes: ctx.adjustedTargets.todayWorkoutMinutes,
            todaySteps: ctx.adjustedTargets.todaySteps
          }
        });
      }

      if (pathname === '/api/diet/pg-menus' && req.method === 'GET') {
        const menus = db.prepare('SELECT * FROM pg_menus WHERE user_id = ? ORDER BY updated_at DESC LIMIT 10').all(authUser.id).map(formatPgMenuRow);
        return sendJson(res, 200, { menus });
      }

      if (pathname === '/api/diet/pg-menus' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const today = new Date().toISOString().split('T')[0];
        const ctx = buildUserDietContext(db, authUser, today);

        const parsed = await parseAndAnalyzePgMenu({
          title: body.title || 'My PG Weekly Menu',
          sourceType: body.sourceType || 'manual',
          menuText: body.menuText || '',
          structuredDays: body.structuredDays || null,
          fileDataUrl: body.fileDataUrl || '',
          profile: ctx.profile,
          dietProfile: ctx.dietProfile,
          adjustedTargets: ctx.adjustedTargets
        });

        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        db.prepare(`
          INSERT INTO pg_menus (id, user_id, title, source_type, raw_text, parsed_menu_json, analysis_json, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          id,
          authUser.id,
          parsed.title,
          parsed.sourceType,
          parsed.rawText,
          JSON.stringify(parsed.parsedMenu),
          JSON.stringify(parsed.analysis),
          now,
          now
        );

        const row = db.prepare('SELECT * FROM pg_menus WHERE id = ?').get(id);
        return sendJson(res, 201, {
          pgMenu: formatPgMenuRow(row),
          extractionMethod: parsed.extractionMethod,
          extractionNotice: parsed.extractionNotice
        });
      }

      if (pathname.startsWith('/api/diet/pg-menus/') && req.method === 'DELETE') {
        const id = pathname.slice('/api/diet/pg-menus/'.length);
        db.prepare('DELETE FROM pg_menus WHERE id = ? AND user_id = ?').run(id, authUser.id);
        return sendJson(res, 200, { deleted: true });
      }

      if (pathname === '/api/diet/food-analyze' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const date = String(body.date || new Date().toISOString().split('T')[0]);
        const mealType = String(body.mealType || 'Lunch');
        const ctx = buildUserDietContext(db, authUser, date);
        const plan = generateRegionalDietPlan(ctx);
        const recommendedMeal = plan.activePlan?.meals?.find(m => m.mealType.toLowerCase() === mealType.toLowerCase()) || null;
        const foods = db.prepare('SELECT * FROM food_database').all().map(formatFoodRow);

        const result = await analyzeFoodMedia({
          imageDataUrl: body.imageDataUrl || '',
          keyframeDataUrls: Array.isArray(body.keyframeDataUrls) ? body.keyframeDataUrls : [],
          mediaType: body.mediaType === 'video' ? 'video' : 'photo',
          mealType,
          userNote: body.userNote || '',
          dietProfile: ctx.dietProfile,
          adjustedTargets: ctx.adjustedTargets,
          recommendedMeal,
          seedFoods: foods
        });

        return sendJson(res, 200, result);
      }

      if (pathname === '/api/diet/weekly-report' && req.method === 'GET') {
        const endDate = urlObj.searchParams.get('endDate') || new Date().toISOString().split('T')[0];
        const ctx = buildUserDietContext(db, authUser, endDate);

        const endObj = new Date(`${endDate}T12:00:00Z`);
        const startObj = new Date(endObj);
        startObj.setUTCDate(endObj.getUTCDate() - 6);
        const startDate = startObj.toISOString().split('T')[0];

        const logsLast7Days = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date >= ? AND log_date <= ? ORDER BY log_date ASC')
          .all(authUser.id, startDate, endDate).map(formatNutritionRow);
        const sessionsLast7Days = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? AND started_at >= ? ORDER BY started_at DESC')
          .all(authUser.id, `${startDate}T00:00:00`);
        const activitiesLast7Days = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date >= ? AND activity_date <= ? ORDER BY activity_date ASC')
          .all(authUser.id, startDate, endDate).map(formatActivityRow);

        const weeklyReport = buildWeeklyNutritionIntelligence({
          endDate,
          profile: ctx.profile,
          dietProfile: ctx.dietProfile,
          adjustedTargets: ctx.adjustedTargets,
          logsLast7Days,
          sessionsLast7Days,
          activitiesLast7Days,
          pgMenu: ctx.pgMenu
        });

        const emailHistory = db.prepare('SELECT id, recipient_email, report_week_start, subject, delivery_status, delivery_note, created_at FROM diet_email_reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
          .all(authUser.id);

        return sendJson(res, 200, {
          weeklyReport,
          weeklyEmailConsent: ctx.dietProfile.weeklyEmailConsent,
          registeredEmail: authUser.email,
          emailHistory
        });
      }

      if (pathname === '/api/diet/weekly-report/send-email' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const endDate = String(body.endDate || new Date().toISOString().split('T')[0]);
        const ctx = buildUserDietContext(db, authUser, endDate);

        if (body.confirmConsent) {
          const now = new Date().toISOString();
          db.prepare(`
            INSERT INTO diet_profiles (user_id, weekly_email_consent, updated_at)
            VALUES (?, 1, ?)
            ON CONFLICT(user_id) DO UPDATE SET weekly_email_consent = 1, updated_at = excluded.updated_at
          `).run(authUser.id, now);
          ctx.dietProfile.weeklyEmailConsent = true;
        }

        if (!ctx.dietProfile.weeklyEmailConsent) {
          return sendJson(res, 400, { error: 'Explicit user consent is required before generating or sending weekly email reports.' });
        }

        const endObj = new Date(`${endDate}T12:00:00Z`);
        const startObj = new Date(endObj);
        startObj.setUTCDate(endObj.getUTCDate() - 6);
        const startDate = startObj.toISOString().split('T')[0];

        const logsLast7Days = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date >= ? AND log_date <= ? ORDER BY log_date ASC')
          .all(authUser.id, startDate, endDate).map(formatNutritionRow);
        const sessionsLast7Days = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? AND started_at >= ? ORDER BY started_at DESC')
          .all(authUser.id, `${startDate}T00:00:00`);
        const activitiesLast7Days = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date >= ? AND activity_date <= ? ORDER BY activity_date ASC')
          .all(authUser.id, startDate, endDate).map(formatActivityRow);

        const weeklyReport = buildWeeklyNutritionIntelligence({
          endDate,
          profile: ctx.profile,
          dietProfile: ctx.dietProfile,
          adjustedTargets: ctx.adjustedTargets,
          logsLast7Days,
          sessionsLast7Days,
          activitiesLast7Days,
          pgMenu: ctx.pgMenu
        });

        const recipient = authUser.email;
        const { subject, html } = buildWeeklyEmailReportHtml({ user: authUser, dietProfile: ctx.dietProfile, weeklyReport });
        const delivery = await attemptRealEmailDelivery({ to: recipient, subject, html });

        const reportId = crypto.randomUUID();
        const now = new Date().toISOString();
        db.prepare(`
          INSERT INTO diet_email_reports (
            id, user_id, recipient_email, report_week_start, subject, report_json, html_body, delivery_status, delivery_note, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          reportId,
          authUser.id,
          recipient,
          weeklyReport.periodStart,
          subject,
          JSON.stringify(weeklyReport),
          html,
          delivery.deliveryStatus,
          delivery.deliveryNote,
          now
        );

        return sendJson(res, 201, {
          emailReport: {
            id: reportId,
            recipientEmail: recipient,
            reportWeekStart: weeklyReport.periodStart,
            subject,
            htmlBody: html,
            deliveryStatus: delivery.deliveryStatus,
            deliveryNote: delivery.deliveryNote,
            createdAt: now
          }
        });
      }

      // --- Daily AI Reports & Weekly/Monthly Analytics ---
      if (pathname === '/api/reports/daily' && req.method === 'GET') {
        const date = urlObj.searchParams.get('date') || new Date().toISOString().split('T')[0];
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(profile, weights);
        const planRow = db.prepare('SELECT * FROM workout_plans WHERE user_id = ? AND is_active = 1 LIMIT 1').get(authUser.id);
        const activePlan = planRow ? formatPlanRow(planRow) : null;
        const todaySessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? AND started_at LIKE ?').all(authUser.id, `${date}%`);
        const todayLogs = db.prepare('SELECT * FROM exercise_logs WHERE user_id = ? AND created_at LIKE ?').all(authUser.id, `${date}%`);
        const todayActivity = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?').get(authUser.id, date);
        const todayNutrition = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date = ?').all(authUser.id, date).map(formatNutritionRow);
        const todayWater = db.prepare('SELECT * FROM water_logs WHERE user_id = ? AND log_date = ?').get(authUser.id, date);

        const report = buildDailyReport({
          date,
          profile,
          metrics,
          activePlan,
          todaySessions,
          todayExerciseLogs: todayLogs,
          weightHistory: weights,
          todayActivity: todayActivity ? formatActivityRow(todayActivity) : null,
          todayNutrition,
          todayWater: todayWater ? { mlTotal: todayWater.ml_total, targetMl: todayWater.target_ml } : null
        });

        db.prepare(`
          INSERT INTO daily_reports (id, user_id, report_date, report_json, created_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(user_id, report_date) DO UPDATE SET report_json = excluded.report_json, created_at = excluded.created_at
        `).run(crypto.randomUUID(), authUser.id, date, JSON.stringify(report), new Date().toISOString());

        return sendJson(res, 200, { report });
      }

      if (pathname === '/api/reports/analytics' && req.method === 'GET') {
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(profile, weights);
        const planRow = db.prepare('SELECT * FROM workout_plans WHERE user_id = ? AND is_active = 1 LIMIT 1').get(authUser.id);
        const activePlan = planRow ? formatPlanRow(planRow) : null;
        const sessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 100').all(authUser.id);
        const exerciseLogs = db.prepare('SELECT * FROM exercise_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 200').all(authUser.id);
        const activityLogs = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? ORDER BY activity_date DESC LIMIT 60').all(authUser.id).map(formatActivityRow);
        const nutritionLogs = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT 200').all(authUser.id).map(formatNutritionRow);

        const analytics = buildWeeklyMonthlyAnalytics({
          profile,
          metrics,
          activePlan,
          sessions,
          exerciseLogs,
          weightHistory: weights,
          activityLogs,
          nutritionLogs
        });
        return sendJson(res, 200, { analytics });
      }

      if (pathname === '/api/reports/apply-adjustment' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.confirmed) {
          return sendJson(res, 400, { error: 'User confirmation is required before adjusting the workout plan.' });
        }

        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const nextDays = body.nextDaysPerWeek ? Number(body.nextDaysPerWeek) : profile.daysPerWeek;
        const now = new Date().toISOString();

        if (nextDays !== profile.daysPerWeek) {
          db.prepare('UPDATE user_profiles SET days_per_week = ?, updated_at = ? WHERE user_id = ?')
            .run(nextDays, now, authUser.id);
        }

        const updatedProfile = getFormattedProfile(db, authUser.id, authUser.name);
        const allExercises = db.prepare('SELECT * FROM exercises').all().map(serializeExerciseRow);
        const recentSessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 5').all(authUser.id);
        const generated = generateWorkoutPlan(updatedProfile, allExercises, recentSessions);

        const planId = crypto.randomUUID();
        db.prepare('UPDATE workout_plans SET is_active = 0 WHERE user_id = ?').run(authUser.id);
        db.prepare(`
          INSERT INTO workout_plans (
            id, user_id, title, split_type, goal, experience, days_per_week, duration_min, location, plan_json, is_active, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        `).run(
          planId, authUser.id, generated.title, generated.splitType, generated.goal, generated.experience,
          generated.daysPerWeek, generated.durationMin, generated.location, JSON.stringify(generated), now, now
        );

        const row = db.prepare('SELECT * FROM workout_plans WHERE id = ?').get(planId);
        return sendJson(res, 200, { plan: formatPlanRow(row), profile: updatedProfile });
      }

      // --- Intelligent AI Fitness Assistant ---
      if (pathname === '/api/assistant/chat' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const message = String(body.message || '').trim();
        if (!message) return sendJson(res, 400, { error: 'Message cannot be empty.' });

        const today = new Date().toISOString().split('T')[0];
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const metrics = calculateFitnessMetrics(profile, weights);
        const planRow = db.prepare('SELECT * FROM workout_plans WHERE user_id = ? AND is_active = 1 LIMIT 1').get(authUser.id);
        const activePlan = planRow ? formatPlanRow(planRow) : null;
        const recentSessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 5').all(authUser.id);
        const todayActivityRow = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?').get(authUser.id, today);
        const todayNutrition = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date = ?').all(authUser.id, today).map(formatNutritionRow);

        const context = {
          profile,
          metrics,
          activePlan,
          recentSessions,
          todayActivity: todayActivityRow ? formatActivityRow(todayActivityRow) : null,
          todayNutrition
        };

        const openAiKey = process.env.OPENAI_API_KEY;
        let reply = null;
        let source = 'rule_engine';

        if (openAiKey && !/diagnos|prescrib|medicat|chest pain|sharp pain|torn|fracture/i.test(message)) {
          try {
            const systemPrompt = `You are FormFit's evidence-based AI personal trainer & fitness assistant.
User Profile: ${profile.name}, Age ${profile.age}, ${profile.sex}, ${profile.heightCm}cm, ${profile.currentWeightKg}kg, Experience: ${profile.experience}, Goal: ${profile.primaryGoal}, Location: ${profile.workoutLocation}, Injuries/Limits: ${profile.injuriesLimitations || 'None'}.
Calculated Targets: ${metrics.recommended.calories} kcal, ${metrics.recommended.proteinG}g protein, ${metrics.recommended.hydrationMl} ml water.
Active Split: ${activePlan?.splitType || 'Not generated yet'}.
Safety rules: NEVER diagnose medical conditions, prescribe medication, encourage training through pain, or claim 1-day muscle/fat change.`;
            const resOpenAi = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${openAiKey}`
              },
              body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                  { role: 'system', content: systemPrompt },
                  { role: 'user', content: message }
                ],
                temperature: 0.5,
                max_tokens: 400
              })
            });
            if (resOpenAi.ok) {
              const json = await resOpenAi.json();
              reply = json.choices?.[0]?.message?.content || null;
              if (reply) source = 'openai';
            }
          } catch {
            // Fall through cleanly to deterministic context-aware engine
          }
        }

        if (!reply) {
          reply = generateDeterministicAssistantReply(message, context);
        }

        return sendJson(res, 200, { reply, source });
      }

      // --- Export / Account Data Management ---
      if (pathname === '/api/export' && req.method === 'GET') {
        const profile = getFormattedProfile(db, authUser.id, authUser.name);
        const weights = getWeightHistoryRows(db, authUser.id);
        const measurements = db.prepare('SELECT * FROM body_measurements WHERE user_id = ?').all(authUser.id).map(formatMeasurementRow);
        const activities = db.prepare('SELECT * FROM daily_activity WHERE user_id = ?').all(authUser.id).map(formatActivityRow);
        const nutrition = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ?').all(authUser.id).map(formatNutritionRow);
        const sessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ?').all(authUser.id);
        return sendJson(res, 200, {
          exportedAt: new Date().toISOString(),
          user: authUser,
          profile,
          weights,
          measurements,
          activities,
          nutrition,
          sessions
        });
      }

      return sendJson(res, 404, { error: `API route not found: ${req.method} ${pathname}` });
    } catch (err) {
      console.error('[API Error]', err);
      return sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  };
}

function getFormattedProfile(db, userId, userName) {
  const row = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId);
  if (!row) {
    return {
      userId,
      name: userName,
      age: 28,
      sex: 'male',
      heightCm: 170,
      currentWeightKg: 70,
      targetWeightKg: null,
      experience: 'Beginner',
      primaryGoal: 'General fitness',
      secondaryGoals: [],
      availableEquipment: ['No equipment'],
      workoutLocation: 'Home',
      daysPerWeek: 3,
      preferredDurationMin: 30,
      activityLevel: 'light',
      dietaryPreference: 'Balanced',
      allergies: [],
      budgetTier: 'Moderate',
      sleepHours: 7.5,
      injuriesLimitations: '',
      customNutritionTargets: null,
      progressPhotoConsent: false,
      onboardingCompleted: false
    };
  }
  return {
    userId,
    name: userName,
    age: row.age,
    sex: row.sex,
    heightCm: row.height_cm,
    currentWeightKg: row.current_weight_kg,
    targetWeightKg: row.target_weight_kg,
    experience: row.experience,
    primaryGoal: row.primary_goal,
    secondaryGoals: JSON.parse(row.secondary_goals_json || '[]'),
    availableEquipment: JSON.parse(row.available_equipment_json || '["No equipment"]'),
    workoutLocation: row.workout_location,
    daysPerWeek: row.days_per_week,
    preferredDurationMin: row.preferred_duration_min,
    activityLevel: row.activity_level,
    dietaryPreference: row.dietary_preference,
    allergies: JSON.parse(row.allergies_json || '[]'),
    budgetTier: row.budget_tier,
    sleepHours: row.sleep_hours,
    injuriesLimitations: row.injuries_limitations || '',
    customNutritionTargets: row.custom_nutrition_targets_json && row.custom_nutrition_targets_json !== 'null'
      ? JSON.parse(row.custom_nutrition_targets_json)
      : null,
    progressPhotoConsent: Boolean(row.progress_photo_consent),
    onboardingCompleted: Boolean(row.onboarding_completed),
    updatedAt: row.updated_at
  };
}

function getWeightHistoryRows(db, userId) {
  return db.prepare('SELECT * FROM weight_history WHERE user_id = ? ORDER BY recorded_date ASC, created_at ASC')
    .all(userId)
    .map(r => ({
      id: r.id,
      recordedDate: r.recorded_date,
      weightKg: r.weight_kg,
      bodyFatPct: r.body_fat_pct,
      notes: r.notes,
      photoDataUrl: r.photo_consent ? r.photo_data_url : null,
      photoConsent: Boolean(r.photo_consent),
      createdAt: r.created_at
    }));
}

function formatMeasurementRow(r) {
  return {
    id: r.id,
    recordedDate: r.recorded_date,
    waistCm: r.waist_cm,
    chestCm: r.chest_cm,
    armCm: r.arm_cm,
    thighCm: r.thigh_cm,
    hipCm: r.hip_cm,
    notes: r.notes,
    createdAt: r.created_at
  };
}

function formatActivityRow(r) {
  if (!r) return null;
  const dist = Number(r.distance_km || 0);
  const durMin = Number(r.duration_min || 0);
  const computedSpeed = dist > 0 && durMin > 0 ? Math.round((dist / (durMin / 60)) * 100) / 100 : 0;
  return {
    id: r.id,
    activityDate: r.activity_date,
    steps: r.steps,
    distanceKm: dist,
    durationMin: durMin,
    paceMinPerKm: r.pace_min_per_km,
    avgSpeedKmh: Number(r.avg_speed_kmh || computedSpeed || 0),
    caloriesEst: r.calories_est,
    source: r.source,
    dailyStepGoal: r.daily_step_goal,
    notes: r.notes,
    updatedAt: r.updated_at
  };
}

function formatWalkingSessionRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    activityDate: r.activity_date,
    activityType: r.activity_type,
    status: r.status,
    source: r.source,
    steps: r.steps,
    distanceKm: r.distance_km,
    durationSec: r.duration_sec,
    currentSpeedKmh: r.current_speed_kmh,
    avgSpeedKmh: r.avg_speed_kmh,
    caloriesBurned: r.calories_burned,
    metValue: r.met_value,
    weightKgUsed: r.weight_kg_used,
    startedAt: r.started_at,
    pausedAt: r.paused_at,
    endedAt: r.ended_at,
    lastUpdatedAt: r.last_updated_at,
    coordinatesCount: r.coordinates_count,
    vehicleWarnings: r.vehicle_warnings,
    notes: r.notes
  };
}

function updateWalkingSessionMetrics(db, session, body = {}, weightKg = 70, overrides = {}) {
  const steps = body.steps != null
    ? Math.max(Number(session.steps || 0), Math.min(200000, Math.round(Number(body.steps || 0))))
    : Number(session.steps || 0);
  const distanceKm = body.distanceKm != null
    ? Math.max(Number(session.distance_km || 0), Math.round(Number(body.distanceKm || 0) * 1000) / 1000)
    : Number(session.distance_km || 0);
  const durationSec = body.durationSec != null
    ? Math.max(Number(session.duration_sec || 0), Math.round(Number(body.durationSec || 0)))
    : Number(session.duration_sec || 0);
  const currentSpeedKmh = body.currentSpeedKmh != null
    ? Math.max(0, Math.min(15, Math.round(Number(body.currentSpeedKmh || 0) * 100) / 100))
    : Number(session.current_speed_kmh || 0);
  const avgSpeedKmh = durationSec > 0 && distanceKm > 0
    ? Math.min(12, Math.round((distanceKm / (durationSec / 3600)) * 100) / 100)
    : Number(session.avg_speed_kmh || 0);

  const calResult = calculateWalkingCalories({
    weightKg,
    speedKmh: avgSpeedKmh || currentSpeedKmh,
    durationMinutes: durationSec / 60,
    steps,
    distanceKm
  });

  const nextStatus = overrides.status || session.status;
  const pausedAt = overrides.pausedAt !== undefined ? overrides.pausedAt : session.paused_at;
  const endedAt = overrides.endedAt !== undefined ? overrides.endedAt : session.ended_at;
  const source = body.source && ['gps', 'motion_sensor', 'gps_sensor', 'manual'].includes(body.source) ? body.source : session.source;
  const coordsCount = body.coordinatesCount != null ? Math.max(Number(session.coordinates_count || 0), Math.round(Number(body.coordinatesCount))) : Number(session.coordinates_count || 0);
  const vehicleWarnings = body.vehicleWarnings != null ? Math.max(Number(session.vehicle_warnings || 0), Math.round(Number(body.vehicleWarnings))) : Number(session.vehicle_warnings || 0);
  const notes = body.notes !== undefined ? String(body.notes || '') : (session.notes || '');
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE walking_sessions SET
      status = ?,
      source = ?,
      steps = ?,
      distance_km = ?,
      duration_sec = ?,
      current_speed_kmh = ?,
      avg_speed_kmh = ?,
      calories_burned = ?,
      met_value = ?,
      weight_kg_used = ?,
      paused_at = ?,
      ended_at = ?,
      last_updated_at = ?,
      coordinates_count = ?,
      vehicle_warnings = ?,
      notes = ?
    WHERE id = ? AND user_id = ?
  `).run(
    nextStatus,
    source,
    steps,
    distanceKm,
    durationSec,
    nextStatus === 'completed' ? 0 : currentSpeedKmh,
    avgSpeedKmh,
    calResult.caloriesBurned,
    calResult.metValue,
    calResult.weightKgUsed,
    pausedAt,
    endedAt,
    now,
    coordsCount,
    vehicleWarnings,
    notes,
    session.id,
    session.user_id
  );

  return db.prepare('SELECT * FROM walking_sessions WHERE id = ?').get(session.id);
}

function syncDailyActivityFromWalkingSessions(db, userId, activityDate, weightKg = 70, stepGoalOverride = null, sourceHint = null, notesHint = null) {
  const existing = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?').get(userId, activityDate);
  const latestGoalRow = db.prepare('SELECT daily_step_goal FROM daily_activity WHERE user_id = ? ORDER BY activity_date DESC LIMIT 1').get(userId);
  const dailyStepGoal = stepGoalOverride ?? existing?.daily_step_goal ?? latestGoalRow?.daily_step_goal ?? 8000;

  const sessionAgg = db.prepare(`
    SELECT
      COALESCE(SUM(steps), 0) AS s_steps,
      COALESCE(SUM(distance_km), 0) AS s_dist,
      COALESCE(SUM(duration_sec), 0) AS s_dur_sec,
      COALESCE(SUM(calories_burned), 0) AS s_cals
    FROM walking_sessions
    WHERE user_id = ? AND activity_date = ?
  `).get(userId, activityDate);

  const manualSteps = Number(existing?.manual_steps || 0);
  const manualDist = Number(existing?.manual_distance_km || 0);
  const manualDurMin = Number(existing?.manual_duration_min || 0);

  const manualCal = manualSteps > 0 || manualDist > 0 || manualDurMin > 0
    ? calculateWalkingCalories({ weightKg, steps: manualSteps, distanceKm: manualDist, durationMinutes: manualDurMin }).caloriesBurned
    : 0;

  const totalSteps = manualSteps + Number(sessionAgg?.s_steps || 0);
  const totalDistanceKm = Math.round((manualDist + Number(sessionAgg?.s_dist || 0)) * 100) / 100;
  const totalDurationMin = Math.round(manualDurMin + Number(sessionAgg?.s_dur_sec || 0) / 60);
  const avgSpeedKmh = totalDistanceKm > 0 && totalDurationMin > 0
    ? Math.round((totalDistanceKm / (totalDurationMin / 60)) * 100) / 100
    : 0;
  const paceMinPerKm = totalDistanceKm > 0 && totalDurationMin > 0
    ? Math.round((totalDurationMin / totalDistanceKm) * 10) / 10
    : null;
  const totalCalories = Math.round((manualCal + Number(sessionAgg?.s_cals || 0)) * 10) / 10;

  const hasSessions = Number(sessionAgg?.s_steps || 0) > 0 || Number(sessionAgg?.s_dist || 0) > 0 || Number(sessionAgg?.s_dur_sec || 0) > 0;
  const source = sourceHint || (hasSessions ? 'gps_sensor' : (existing?.source || 'manual'));
  const notes = notesHint !== null ? notesHint : (existing?.notes || '');
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO daily_activity (
      id, user_id, activity_date, steps, distance_km, duration_min, pace_min_per_km,
      calories_est, source, daily_step_goal, notes, updated_at,
      avg_speed_kmh, manual_steps, manual_distance_km, manual_duration_min
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, activity_date) DO UPDATE SET
      steps = excluded.steps,
      distance_km = excluded.distance_km,
      duration_min = excluded.duration_min,
      pace_min_per_km = excluded.pace_min_per_km,
      calories_est = excluded.calories_est,
      source = excluded.source,
      daily_step_goal = excluded.daily_step_goal,
      notes = excluded.notes,
      avg_speed_kmh = excluded.avg_speed_kmh,
      updated_at = excluded.updated_at
  `).run(
    existing?.id || crypto.randomUUID(),
    userId,
    activityDate,
    totalSteps,
    totalDistanceKm,
    totalDurationMin,
    paceMinPerKm,
    totalCalories,
    source,
    dailyStepGoal,
    notes,
    now,
    avgSpeedKmh,
    manualSteps,
    manualDist,
    manualDurMin
  );

  return db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?').get(userId, activityDate);
}

function formatFoodRow(r) {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    dietType: r.diet_type,
    servingLabel: r.serving_label,
    servingGrams: r.serving_grams,
    calories: r.calories,
    proteinG: r.protein_g,
    carbsG: r.carbs_g,
    fatG: r.fat_g,
    fibreG: r.fibre_g ?? 0,
    budgetTier: r.budget_tier,
    allergens: JSON.parse(r.allergens_json || '[]'),
    regionTags: JSON.parse(r.region_tags_json || '[]'),
    isProcessed: Boolean(r.is_processed),
    isEstimated: Boolean(r.is_estimated)
  };
}

function formatNutritionRow(r) {
  return {
    id: r.id,
    logDate: r.log_date,
    mealType: r.meal_type,
    foodId: r.food_id,
    foodName: r.food_name,
    servings: r.servings,
    servingLabel: r.serving_label,
    calories: r.calories,
    proteinG: r.protein_g,
    carbsG: r.carbs_g,
    fatG: r.fat_g,
    fibreG: r.fibre_g ?? 0,
    sourceType: r.source_type || 'manual',
    detectedIngredients: JSON.parse(r.detected_ingredients_json || '[]'),
    isProcessed: Boolean(r.is_processed),
    confidence: r.confidence ?? null,
    comparisonNote: r.comparison_note || '',
    isEstimated: Boolean(r.is_estimated),
    createdAt: r.created_at
  };
}

function getFormattedDietProfile(db, userId) {
  const row = db.prepare('SELECT * FROM diet_profiles WHERE user_id = ?').get(userId);
  if (!row) {
    return {
      userId,
      country: 'India',
      state: '',
      city: '',
      area: '',
      livingSituation: 'home',
      dietMode: 'regional',
      cookingSetup: 'Full kitchen',
      cuisinePreferences: [],
      dislikedFoods: [],
      weeklyEmailConsent: false,
      emailFrequency: 'weekly',
      onboardingCompleted: false
    };
  }
  return {
    userId: row.user_id,
    country: row.country || 'India',
    state: row.state || '',
    city: row.city || '',
    area: row.area || '',
    livingSituation: row.living_situation || 'home',
    dietMode: row.diet_mode || 'regional',
    cookingSetup: row.cooking_setup || 'Full kitchen',
    cuisinePreferences: JSON.parse(row.cuisine_preferences_json || '[]'),
    dislikedFoods: JSON.parse(row.disliked_foods_json || '[]'),
    weeklyEmailConsent: Boolean(row.weekly_email_consent),
    emailFrequency: row.email_frequency || 'weekly',
    onboardingCompleted: Boolean(row.state || row.city),
    updatedAt: row.updated_at
  };
}

function formatPgMenuRow(r) {
  return {
    id: r.id,
    title: r.title,
    sourceType: r.source_type,
    rawText: r.raw_text || '',
    parsedMenu: JSON.parse(r.parsed_menu_json || '[]'),
    analysis: JSON.parse(r.analysis_json || '{}'),
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

function buildUserDietContext(db, authUser, date) {
  const profile = getFormattedProfile(db, authUser.id, authUser.name);
  const dietProfile = getFormattedDietProfile(db, authUser.id);
  const weights = getWeightHistoryRows(db, authUser.id);
  const metrics = calculateFitnessMetrics(profile, weights);

  const todaySessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? AND started_at LIKE ?')
    .all(authUser.id, `${date}%`);
  const dEnd = new Date(`${date}T12:00:00Z`);
  dEnd.setUTCDate(dEnd.getUTCDate() - 6);
  const start7 = dEnd.toISOString().split('T')[0];
  const recent7Sessions = db.prepare('SELECT * FROM workout_sessions WHERE user_id = ? AND started_at >= ?')
    .all(authUser.id, `${start7}T00:00:00`);
  const actRow = db.prepare('SELECT * FROM daily_activity WHERE user_id = ? AND activity_date = ?')
    .get(authUser.id, date);
  const todayActivity = actRow ? formatActivityRow(actRow) : null;
  const pgRow = db.prepare('SELECT * FROM pg_menus WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1').get(authUser.id);
  const pgMenu = pgRow ? formatPgMenuRow(pgRow) : null;
  const todayNutrition = db.prepare('SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date = ? ORDER BY created_at DESC')
    .all(authUser.id, date).map(formatNutritionRow);

  const adjustedTargets = computeActivityAwareNutritionTargets({
    profile,
    metrics,
    todaySessions,
    todayActivity,
    recent7Sessions
  });

  return { profile, dietProfile, metrics, adjustedTargets, pgMenu, todayNutrition };
}

function formatPlanRow(r) {
  const plan = JSON.parse(r.plan_json || '{}');
  return {
    id: r.id,
    title: r.title,
    splitType: r.split_type,
    goal: r.goal,
    experience: r.experience,
    daysPerWeek: r.days_per_week,
    durationMin: r.duration_min,
    location: r.location,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    ...plan
  };
}

function formatSessionRow(s, logs = []) {
  return {
    id: s.id,
    planId: s.plan_id,
    dayLabel: s.day_label,
    title: s.title,
    status: s.status,
    startedAt: s.started_at,
    completedAt: s.completed_at,
    durationSec: s.duration_sec,
    activeDurationSec: Number(s.active_duration_sec || s.duration_sec || 0),
    estimatedCalories: Number(s.estimated_calories || 0),
    avgMet: s.avg_met ?? null,
    totalVolumeKg: s.total_volume_kg,
    totalReps: s.total_reps,
    avgFormScore: s.avg_form_score,
    painReported: Boolean(s.pain_reported),
    difficultyFeedback: s.difficulty_feedback,
    notes: s.notes,
    exercises: logs.map(l => ({
      id: l.id,
      exerciseId: l.exercise_id,
      exerciseName: l.exercise_name,
      orderIndex: l.order_index,
      status: l.status,
      sets: JSON.parse(l.sets_json || '[]'),
      targetSets: l.target_sets,
      targetReps: l.target_reps,
      restSec: l.rest_sec,
      totalReps: l.total_reps,
      maxWeightKg: l.max_weight_kg,
      totalVolumeKg: l.total_volume_kg,
      isPr: Boolean(l.is_pr),
      formScore: l.form_score,
      replacedFromId: l.replaced_from_id
    }))
  };
}

function getOrCreateDefaultUser(db) {
  const defaultId = 'local-athlete';
  let user = db.prepare('SELECT id, email, name, role, created_at FROM users WHERE id = ?').get(defaultId);
  if (!user) {
    const now = new Date().toISOString();
    const randomPassHash = hashPassword(crypto.randomUUID());
    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at)
      VALUES (?, 'athlete@formfit.local', ?, 'FormFit Athlete', 'member', ?, ?)
    `).run(defaultId, randomPassHash, now, now);
    db.prepare(`
      INSERT OR IGNORE INTO user_profiles (user_id, updated_at) VALUES (?, ?)
    `).run(defaultId, now);
    user = db.prepare('SELECT id, email, name, role, created_at FROM users WHERE id = ?').get(defaultId);
  }
  return user;
}

function resolveActiveUser(req, db) {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  if (authHeader) {
    return extractBearerUser(req, db);
  }
  return getOrCreateDefaultUser(db);
}

function clampOrNull(val, min, max) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 10) / 10;
}

function nullableNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
  return true;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}
