// Intelligent Fitness Calculation, Planning, Nutrition, Analytics & Coaching Engines
// Grounded in evidence-based formulas with explicit assumptions, safety guardrails, and limitations.

const ACTIVITY_FACTORS = {
  sedentary: { factor: 1.2, label: 'Sedentary (desk job, minimal movement)' },
  light: { factor: 1.375, label: 'Lightly Active (1–3 light sessions or ~5k steps/day)' },
  moderate: { factor: 1.55, label: 'Moderately Active (3–5 workouts/wk or ~8k steps/day)' },
  active: { factor: 1.725, label: 'Very Active (6–7 training days/wk)' },
  very_active: { factor: 1.9, label: 'Athlete / Physical Job + Daily Training' }
};

export function calculateFitnessMetrics(profile = {}, weightHistory = []) {
  const age = clampNumber(Number(profile.age) || 28, 13, 95);
  const sex = (profile.sex || 'male').toLowerCase();
  const heightCm = clampNumber(Number(profile.heightCm ?? profile.height_cm) || 170, 110, 240);
  const weightKg = clampNumber(Number(profile.currentWeightKg ?? profile.current_weight_kg) || 70, 30, 300);
  const targetWeightKg = profile.targetWeightKg ?? profile.target_weight_kg ?? null;
  const activityKey = ACTIVITY_FACTORS[profile.activityLevel || profile.activity_level]
    ? (profile.activityLevel || profile.activity_level)
    : 'light';
  const goal = profile.primaryGoal || profile.primary_goal || 'General fitness';
  const durationMin = clampNumber(Number(profile.preferredDurationMin ?? profile.preferred_duration_min) || 30, 10, 120);

  // 1. BMI (explicitly treated as screening metric, NOT diagnostic)
  const heightM = heightCm / 100;
  const bmi = round1(weightKg / (heightM * heightM));
  let bmiCategory = 'Normal range';
  if (bmi < 18.5) bmiCategory = 'Underweight range';
  else if (bmi < 25) bmiCategory = 'Healthy weight range';
  else if (bmi < 30) bmiCategory = 'Overweight range';
  else bmiCategory = 'Obesity range';

  // 2. BMR via Mifflin-St Jeor equation (validated for general adult populations)
  const sexConstant = sex === 'female' ? -161 : sex === 'male' ? 5 : -78;
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexConstant);

  // 3. TDEE
  const activity = ACTIVITY_FACTORS[activityKey];
  const tdee = Math.round(bmr * activity.factor);

  // 4. Safe Goal-Specific Calorie Target (never extreme deficit or unsafe surplus)
  let calorieDelta = 0;
  let goalStrategy = 'Maintenance energy balance to support recovery and steady performance.';
  let projectedWeeklyChangeKg = 0;

  const lowerGoal = goal.toLowerCase();
  if (lowerGoal.includes('fat') || lowerGoal.includes('loss')) {
    // Safe moderate deficit: ~15-20% below TDEE, max 500 kcal, never below safe floor
    calorieDelta = -Math.min(500, Math.max(300, Math.round(tdee * 0.18)));
    goalStrategy = 'Moderate, sustainable deficit (~300–500 kcal below TDEE) to support fat loss while preserving lean tissue.';
    projectedWeeklyChangeKg = round2((calorieDelta * 7) / 7700);
  } else if (lowerGoal.includes('muscle gain')) {
    calorieDelta = 275;
    goalStrategy = 'Conservative lean surplus (+275 kcal/day) to support hypertrophy while minimizing excess fat gain.';
    projectedWeeklyChangeKg = round2((calorieDelta * 7) / 7700);
  } else if (lowerGoal.includes('strength')) {
    calorieDelta = 150;
    goalStrategy = 'Slight performance surplus (+150 kcal/day) to fuel progressive strength adaptation.';
    projectedWeeklyChangeKg = 0.1;
  } else if (lowerGoal.includes('endurance')) {
    calorieDelta = 200;
    goalStrategy = 'Modest carbohydrate-focused support (+200 kcal/day) for aerobic & stamina sessions.';
    projectedWeeklyChangeKg = 0;
  }

  const safeMinCalories = sex === 'female' ? 1200 : 1500;
  const computedCalories = Math.max(safeMinCalories, tdee + calorieDelta);

  // 5. Macronutrient Targets
  let proteinPerKg = 1.4;
  if (lowerGoal.includes('muscle gain') || lowerGoal.includes('strength')) proteinPerKg = 1.8;
  else if (lowerGoal.includes('fat') || lowerGoal.includes('loss') || lowerGoal.includes('maintenance')) proteinPerKg = 1.6;

  // Reference body weight cap for very high BMI so protein estimates stay realistic
  const refWeightForProtein = bmi > 30 ? Math.min(weightKg, round1(25 * heightM * heightM * 1.15)) : weightKg;
  const computedProteinG = Math.round(refWeightForProtein * proteinPerKg);
  const computedFatG = Math.max(Math.round(weightKg * 0.6), Math.round((computedCalories * 0.27) / 9));
  const remainingForCarbs = Math.max(computedCalories - computedProteinG * 4 - computedFatG * 9, 100 * 4);
  const computedCarbsG = Math.round(remainingForCarbs / 4);

  // 6. Hydration estimate (~33 ml/kg baseline + workout sweat buffer)
  const baseWaterMl = Math.round(weightKg * 33);
  const workoutBufferMl = Math.round(durationMin * 10);
  const hydrationMl = clampNumber(baseWaterMl + workoutBufferMl, 1800, 4500);

  // 7. Apply user custom nutrition overrides if provided
  let customTargets = profile.customNutritionTargets || profile.custom_nutrition_targets || null;
  if (typeof customTargets === 'string') {
    try { customTargets = JSON.parse(customTargets); } catch { customTargets = null; }
  }

  const isCustomized = Boolean(customTargets && customTargets.calories);
  const activeCalories = isCustomized ? Math.max(safeMinCalories, Number(customTargets.calories)) : computedCalories;
  const activeProteinG = isCustomized && customTargets.proteinG ? Number(customTargets.proteinG) : computedProteinG;
  const activeCarbsG = isCustomized && customTargets.carbsG ? Number(customTargets.carbsG) : computedCarbsG;
  const activeFatG = isCustomized && customTargets.fatG ? Number(customTargets.fatG) : computedFatG;

  // 8. Observed Weekly Weight Trend from actual weight history
  const sortedWeights = [...(weightHistory || [])]
    .filter(w => w && w.weightKg != null)
    .sort((a, b) => String(a.recordedDate).localeCompare(String(b.recordedDate)));

  let observedWeeklyTrendKg = null;
  let observedTrendNote = 'Log weight on at least 2 separate days to compute an observed trend.';
  if (sortedWeights.length >= 2) {
    const first = sortedWeights[0];
    const last = sortedWeights[sortedWeights.length - 1];
    const diffDays = Math.max(1, (new Date(last.recordedDate) - new Date(first.recordedDate)) / 86400000);
    if (diffDays >= 3) {
      const change = Number(last.weightKg) - Number(first.weightKg);
      observedWeeklyTrendKg = round2((change / diffDays) * 7);
      observedTrendNote = `Observed rate across ${Math.round(diffDays)} days: ${observedWeeklyTrendKg > 0 ? '+' : ''}${observedWeeklyTrendKg} kg/week.`;
    } else {
      observedTrendNote = 'Span at least 3+ days of weigh-ins for a reliable weekly trend (single-day shifts reflect water/glycogen).';
    }
  }

  return {
    inputsUsed: { age, sex, heightCm, weightKg, targetWeightKg, activityLevel: activityKey, activityLabel: activity.label, goal, durationMin },
    bmi,
    bmiCategory,
    bmr,
    tdee,
    recommended: {
      calories: activeCalories,
      proteinG: activeProteinG,
      carbsG: activeCarbsG,
      fatG: activeFatG,
      hydrationMl,
      computedCalories,
      computedProteinG,
      computedCarbsG,
      computedFatG,
      isCustomized
    },
    weeklyTrend: {
      projectedKgPerWeek: projectedWeeklyChangeKg,
      observedKgPerWeek: observedWeeklyTrendKg,
      note: observedTrendNote
    },
    methodology: {
      bmrFormula: 'Mifflin-St Jeor (1990) using age, sex, height, and body weight',
      tdeeMethod: `BMR × ${activity.factor} (${activity.label})`,
      goalStrategy,
      assumptions: [
        'Mifflin-St Jeor assumes average lean body mass for age and sex; athletes or higher-body-fat individuals can vary by ±10–15%.',
        'Hydration estimate (~33 ml/kg + session buffer) excludes hot climate or heavy sweating variability.',
        'Calories and macros are starting targets—adjust gradually based on 2–3 week average weight trends.'
      ],
      limitations: [
        'BMI does not distinguish between muscle mass, bone density, and fat mass and is NOT a medical diagnosis.',
        'Never apply extreme deficits; minimum safety calorie floors are enforced automatically.',
        'Consult a physician or registered dietitian if you have metabolic, endocrine, eating-disorder, or medical conditions.'
      ]
    }
  };
}

// Parse injury keywords to contraindication tags
export function extractContraindications(injuriesText = '') {
  const lower = String(injuriesText || '').toLowerCase();
  const flags = new Set();
  if (/knee|acl|meniscus|patella/.test(lower)) flags.add('knee');
  if (/back|spine|lumbar|disc|sciatica/.test(lower)) flags.add('lower_back');
  if (/shoulder|rotator|impingement/.test(lower)) flags.add('shoulder');
  if (/wrist|carpal/.test(lower)) flags.add('wrist');
  if (/hip|groin/.test(lower)) flags.add('hip');
  if (/ankle|achilles|foot/.test(lower)) flags.add('ankle');
  if (/neck|cervical/.test(lower)) flags.add('neck');
  if (/elbow|tendon/.test(lower)) flags.add('elbow');
  return Array.from(flags);
}

export function generateWorkoutPlan(profile = {}, allExercises = [], recentSessions = []) {
  const experience = profile.experience || 'Beginner';
  const daysPerWeek = clampNumber(Number(profile.daysPerWeek ?? profile.days_per_week) || 3, 2, 6);
  const durationMin = clampNumber(Number(profile.preferredDurationMin ?? profile.preferred_duration_min) || 30, 10, 90);
  const goal = profile.primaryGoal || profile.primary_goal || 'General fitness';
  const location = profile.workoutLocation || profile.workout_location || 'Home';

  let equipment = profile.availableEquipment ?? profile.available_equipment ?? ['No equipment'];
  if (typeof equipment === 'string') {
    try { equipment = JSON.parse(equipment); } catch { equipment = ['No equipment']; }
  }
  if (!Array.isArray(equipment) || equipment.length === 0) equipment = ['No equipment'];
  if (!equipment.includes('No equipment')) equipment = ['No equipment', ...equipment];

  const injuryFlags = extractContraindications(profile.injuriesLimitations ?? profile.injuries_limitations ?? '');

  // Check recent performance / pain feedback for intelligent volume calibration
  const recentPain = recentSessions.some(s => Boolean(s.painReported ?? s.pain_reported));
  const recentLowScore = recentSessions.length > 0 &&
    recentSessions.slice(0, 3).some(s => (s.avgFormScore ?? s.avg_form_score ?? 100) < 70);

  // Filter eligible exercises respecting equipment, location, and injuries
  const eligible = allExercises.filter(ex => {
    const reqEq = ex.requiredEquipment || ['No equipment'];
    const hasEquipment = reqEq.some(eq => equipment.includes(eq)) || reqEq.every(eq => equipment.includes(eq));
    const locationMatch = (ex.locations || []).includes(location) || location === 'Both';
    const exContra = ex.contraindications || [];
    const conflictsInjury = injuryFlags.some(flag => exContra.includes(flag));

    // Also gate Advanced-only movements for Beginners
    const diffOk = experience === 'Beginner' ? ex.difficulty !== 'Advanced' : true;

    return hasEquipment && locationMatch && !conflictsInjury && diffOk;
  });

  // Fallback pool if user filters are super narrow
  const pool = eligible.length >= 6 ? eligible : allExercises.filter(ex => {
    const exContra = ex.contraindications || [];
    return !injuryFlags.some(flag => exContra.includes(flag)) && (ex.requiredEquipment || []).includes('No equipment');
  });

  // Choose Split Strategy
  let splitType = 'Full-Body Foundation';
  let dayTemplates = [];

  if (daysPerWeek <= 3 || (experience === 'Beginner' && daysPerWeek <= 3)) {
    splitType = `${daysPerWeek}-Day Full-Body Training`;
    const labels = ['Full Body A (Push & Squat Focus)', 'Full Body B (Hinge, Pull & Core)', 'Full Body C (Balanced & Conditioning)'];
    for (let i = 0; i < daysPerWeek; i++) {
      dayTemplates.push({
        dayNumber: i + 1,
        dayName: `Day ${i + 1}`,
        focus: labels[i % labels.length],
        muscleTargets: i % 2 === 0
          ? ['Legs', 'Chest', 'Back', 'Abs']
          : ['Glutes', 'Shoulders', 'Arms', 'Full body']
      });
    }
  } else if (daysPerWeek === 4) {
    splitType = '4-Day Upper / Lower Split';
    dayTemplates = [
      { dayNumber: 1, dayName: 'Day 1', focus: 'Upper Body A (Chest & Back Strength)', muscleTargets: ['Chest', 'Back', 'Shoulders', 'Arms'] },
      { dayNumber: 2, dayName: 'Day 2', focus: 'Lower Body A (Quads, Glutes & Core)', muscleTargets: ['Legs', 'Glutes', 'Abs'] },
      { dayNumber: 3, dayName: 'Day 3', focus: 'Upper Body B (Shoulders, Pull & Arms)', muscleTargets: ['Shoulders', 'Back', 'Chest', 'Arms'] },
      { dayNumber: 4, dayName: 'Day 4', focus: 'Lower Body B (Posterior Chain & Conditioning)', muscleTargets: ['Legs', 'Glutes', 'Abs', 'Full body'] }
    ];
  } else {
    splitType = `${daysPerWeek}-Day Push / Pull / Legs`;
    const ppl = [
      { focus: 'Push (Chest, Shoulders & Triceps)', muscleTargets: ['Chest', 'Shoulders', 'Arms'] },
      { focus: 'Pull (Back, Lats, Rear Delts & Biceps)', muscleTargets: ['Back', 'Shoulders', 'Arms'] },
      { focus: 'Legs & Core (Quads, Hamstrings, Glutes & Abs)', muscleTargets: ['Legs', 'Glutes', 'Abs'] },
      { focus: 'Upper Body Balanced Volume', muscleTargets: ['Chest', 'Back', 'Shoulders'] },
      { focus: 'Lower Body & Functional Conditioning', muscleTargets: ['Legs', 'Glutes', 'Full body', 'Abs'] },
      { focus: 'Active Recovery, Mobility & Core Stability', muscleTargets: ['Full body', 'Abs'] }
    ];
    for (let i = 0; i < daysPerWeek; i++) {
      dayTemplates.push({
        dayNumber: i + 1,
        dayName: `Day ${i + 1}`,
        ...ppl[i % ppl.length]
      });
    }
  }

  // Determine exercises per day based on preferred duration
  let targetExCount = 4;
  if (durationMin <= 15) targetExCount = 3;
  else if (durationMin <= 30) targetExCount = 4;
  else if (durationMin <= 45) targetExCount = 5;
  else targetExCount = 6;

  // Goal-specific prescription parameters
  const lowerGoal = goal.toLowerCase();
  let defaultSets = experience === 'Beginner' ? 3 : experience === 'Intermediate' ? 3 : 4;
  if (recentPain || recentLowScore) defaultSets = Math.max(2, defaultSets - 1);

  let repPrescription = '10 - 12';
  let restPrescription = 60;
  if (lowerGoal.includes('strength')) {
    repPrescription = '6 - 8';
    restPrescription = 90;
  } else if (lowerGoal.includes('muscle gain')) {
    repPrescription = '8 - 12';
    restPrescription = 75;
  } else if (lowerGoal.includes('loss') || lowerGoal.includes('endurance')) {
    repPrescription = '12 - 16';
    restPrescription = 45;
  }

  // Track previous day's primary exercises to ensure variety & recovery spacing
  let prevDayExerciseIds = new Set();

  const days = dayTemplates.map((tmpl, dayIdx) => {
    const selected = [];
    const usedIds = new Set();

    // Pick 1 best exercise per target muscle group, then fill remaining slots
    for (const targetGroup of tmpl.muscleTargets) {
      if (selected.length >= targetExCount) break;
      const candidates = pool
        .filter(ex => ex.muscleGroup === targetGroup && !usedIds.has(ex.id))
        .sort((a, b) => {
          // Prefer exercises not used yesterday + matching goal + camera-supported for beginners
          const aYesterday = prevDayExerciseIds.has(a.id) ? 1 : 0;
          const bYesterday = prevDayExerciseIds.has(b.id) ? 1 : 0;
          if (aYesterday !== bYesterday) return aYesterday - bYesterday;
          const aGoal = (a.goals || []).includes(goal) ? 0 : 1;
          const bGoal = (b.goals || []).includes(goal) ? 0 : 1;
          return aGoal - bGoal;
        });

      if (candidates.length > 0) {
        selected.push(candidates[0]);
        usedIds.add(candidates[0].id);
      }
    }

    // Fill any remaining slots up to targetExCount
    if (selected.length < targetExCount) {
      const extras = pool.filter(ex => !usedIds.has(ex.id));
      for (const ex of extras) {
        if (selected.length >= targetExCount) break;
        selected.push(ex);
        usedIds.add(ex.id);
      }
    }

    prevDayExerciseIds = new Set(selected.map(e => e.id));

    const exercises = selected.map((ex, idx) => ({
      order: idx + 1,
      exerciseId: ex.id,
      name: ex.name,
      targetMuscle: ex.primaryMuscle,
      muscleGroup: ex.muscleGroup,
      equipment: (ex.requiredEquipment || ['No equipment']).join(', '),
      sets: ex.trainingStyle === 'Mobility' ? 2 : defaultSets,
      reps: ex.trainingStyle === 'Mobility' || ex.trainingStyle === 'Cardio' ? ex.reps : repPrescription,
      restSeconds: ex.trainingStyle === 'Mobility' ? 30 : restPrescription,
      instructions: Array.isArray(ex.instructions) ? ex.instructions.join(' ') : String(ex.instructions || ''),
      correctPosture: ex.correctPosture,
      alternatives: ex.alternatives || [],
      cameraSupported: Boolean(ex.cameraSupported),
      completed: false
    }));

    return {
      dayNumber: tmpl.dayNumber,
      dayName: tmpl.dayName,
      focus: tmpl.focus,
      estimatedMinutes: durationMin,
      exercises
    };
  });

  const adaptations = [];
  if (injuryFlags.length > 0) {
    adaptations.push(`Excluded movements stressing reported limitations (${injuryFlags.join(', ').replace(/_/g, ' ')}).`);
  }
  if (recentPain) {
    adaptations.push('Reduced starting set volume by 1 set due to recent pain feedback—prioritize pain-free form.');
  } else if (recentLowScore) {
    adaptations.push('Volume moderated slightly to reinforce movement quality before adding load.');
  }
  if (adaptations.length === 0) {
    adaptations.push(`Tailored for ${experience} ${goal.toLowerCase()} at ${location} (${durationMin} min/session, ${daysPerWeek} days/week).`);
  }

  return {
    title: `${goal} — ${splitType}`,
    splitType,
    goal,
    experience,
    daysPerWeek,
    durationMin,
    location,
    recoveryRule: 'Adjacent days alternate movement patterns and primary muscle groups to support 48h muscle recovery.',
    adaptations,
    days
  };
}

export function generateMealSuggestions(profile = {}, targets = {}, foods = []) {
  const diet = (profile.dietaryPreference || profile.dietary_preference || 'Balanced').toLowerCase();
  let allergies = profile.allergies || [];
  if (typeof allergies === 'string') {
    try { allergies = JSON.parse(allergies); } catch { allergies = []; }
  }
  const lowerAllergies = allergies.map(a => String(a).toLowerCase());
  const budget = (profile.budgetTier || profile.budget_tier || 'Moderate').toLowerCase();
  const calTarget = targets.calories || 2000;

  const eligible = foods.filter(f => {
    const fDiet = (f.dietType || f.diet_type || '').toLowerCase();
    const fAllergens = (Array.isArray(f.allergens) ? f.allergens : JSON.parse(f.allergens_json || '[]'))
      .map(a => String(a).toLowerCase());

    const hasAllergen = lowerAllergies.some(a => fAllergens.includes(a));
    if (hasAllergen) return false;

    if (diet === 'vegan') return fDiet === 'vegan';
    if (diet === 'vegetarian') return fDiet === 'vegan' || fDiet === 'vegetarian';
    if (diet === 'eggetarian') return fDiet === 'vegan' || fDiet === 'vegetarian' || fDiet === 'eggetarian';
    if (budget === 'budget' && (f.budgetTier || f.budget_tier || '').toLowerCase() === 'premium') return false;
    return true;
  });

  const pool = eligible.length >= 4 ? eligible : foods;
  const pickByCategory = (cat) => {
    const list = pool.filter(f => (f.category || '').toLowerCase() === cat.toLowerCase());
    return list.length > 0 ? list : pool;
  };

  const breakfasts = pickByCategory('Breakfast');
  const lunches = pickByCategory('Lunch');
  const dinners = pickByCategory('Dinner');
  const snacks = pickByCategory('Snacks');

  // Sort high protein first if goal is muscle gain / fat loss / high-protein
  const goal = (profile.primaryGoal || profile.primary_goal || '').toLowerCase();
  const preferProtein = goal.includes('muscle') || goal.includes('fat') || diet.includes('protein');
  const sortFn = (a, b) => preferProtein ? (b.proteinG ?? b.protein_g) - (a.proteinG ?? a.protein_g) : 0;

  const b1 = [...breakfasts].sort(sortFn)[0];
  const l1 = [...lunches].sort(sortFn)[0];
  const d1 = [...dinners].sort(sortFn)[0];
  const s1 = [...snacks].sort(sortFn)[0];

  const meals = [
    { mealType: 'Breakfast', item: b1 },
    { mealType: 'Lunch', item: l1 },
    { mealType: 'Dinner', item: d1 },
    { mealType: 'Snacks', item: s1 }
  ].filter(m => m.item);

  const rawTotal = meals.reduce((sum, m) => sum + Number(m.item.calories || 0), 0) || 1;
  const scaleFactor = clampNumber(calTarget / rawTotal, 0.75, 1.5);

  const formatted = meals.map(m => {
    const servings = Math.round(scaleFactor * 2) / 2; // nearest 0.5 serving
    return {
      mealType: m.mealType,
      foodId: m.item.id,
      name: m.item.name,
      servingLabel: m.item.servingLabel || m.item.serving_label,
      suggestedServings: servings,
      estimatedCalories: Math.round(Number(m.item.calories) * servings),
      estimatedProteinG: round1(Number(m.item.proteinG ?? m.item.protein_g) * servings),
      estimatedCarbsG: round1(Number(m.item.carbsG ?? m.item.carbs_g) * servings),
      estimatedFatG: round1(Number(m.item.fatG ?? m.item.fat_g) * servings),
      dietType: m.item.dietType || m.item.diet_type
    };
  });

  const totals = formatted.reduce(
    (acc, m) => ({
      calories: acc.calories + m.estimatedCalories,
      proteinG: round1(acc.proteinG + m.estimatedProteinG),
      carbsG: round1(acc.carbsG + m.estimatedCarbsG),
      fatG: round1(acc.fatG + m.estimatedFatG)
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  return {
    disclaimer: 'All meal nutrition values are approximate USDA-style estimates. Adjust portion sizes to match packaged labels and consult a registered dietitian for medical nutrition therapy.',
    dietaryFilterApplied: profile.dietaryPreference || profile.dietary_preference || 'Balanced',
    meals: formatted,
    estimatedTotals: totals
  };
}

export function buildDailyReport({
  date,
  profile,
  metrics,
  activePlan,
  todaySessions = [],
  todayExerciseLogs = [],
  weightHistory = [],
  todayActivity = null,
  todayNutrition = [],
  todayWater = null
}) {
  const completedSessions = todaySessions.filter(s => s.status === 'completed');
  const plannedCount = activePlan?.days?.[0]?.exercises?.length || 0;
  const completedExNames = todayExerciseLogs
    .filter(l => l.status === 'completed')
    .map(l => l.exerciseName || l.exercise_name);

  const totalVolumeKg = round1(
    completedSessions.reduce((sum, s) => sum + Number(s.totalVolumeKg ?? s.total_volume_kg ?? 0), 0)
  );
  const totalReps = completedSessions.reduce((sum, s) => sum + Number(s.totalReps ?? s.total_reps ?? 0), 0);

  const painReported = todaySessions.some(s => Boolean(s.painReported ?? s.pain_reported));
  const sleepHours = Number(profile?.sleepHours ?? profile?.sleep_hours ?? 7.5);

  const nutritionTotals = todayNutrition.reduce(
    (acc, n) => ({
      calories: acc.calories + Number(n.calories || 0),
      proteinG: acc.proteinG + Number(n.proteinG ?? n.protein_g ?? 0),
      carbsG: acc.carbsG + Number(n.carbsG ?? n.carbs_g ?? 0),
      fatG: acc.fatG + Number(n.fatG ?? n.fat_g ?? 0)
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  const steps = todayActivity?.steps || 0;
  const stepGoal = todayActivity?.dailyStepGoal || todayActivity?.daily_step_goal || 8000;
  const calTarget = metrics?.recommended?.calories || 2000;
  const proteinTarget = metrics?.recommended?.proteinG || 110;
  const waterMl = todayWater?.mlTotal ?? todayWater?.ml_total ?? 0;
  const waterTarget = metrics?.recommended?.hydrationMl || 2500;

  // Honest progress observations (NEVER claim 1-day muscle gain or fat loss)
  const observations = [];
  if (completedSessions.length > 0) {
    observations.push(`You completed ${completedSessions.length} workout session(s) totaling ${totalReps} reps${totalVolumeKg > 0 ? ` and ${totalVolumeKg} kg volume` : ''}.`);
  } else {
    observations.push('No workout session logged today yet. Even a 10–15 minute mobility or walking block builds momentum.');
  }

  if (weightHistory.length >= 2) {
    observations.push(metrics?.weeklyTrend?.note || 'Continue logging morning weigh-ins to evaluate multi-day trends rather than single-day fluctuations.');
  } else {
    observations.push('Single-day weight checks reflect hydration and meal timing, not true fat or muscle changes.');
  }

  if (nutritionTotals.calories > 0) {
    const pct = Math.round((nutritionTotals.calories / calTarget) * 100);
    observations.push(`Logged ~${Math.round(nutritionTotals.calories)} kcal (${pct}% of ${calTarget} kcal target) and ${round1(nutritionTotals.proteinG)}g protein (target ${proteinTarget}g).`);
  } else {
    observations.push('No meals logged today yet—log meals in Nutrition to unlock daily adherence insights.');
  }

  // Recovery recommendations
  const recovery = [];
  if (painReported) {
    recovery.push('Pain was flagged during training today—rest the affected joint, avoid training through sharp pain, and consult a qualified clinician if pain persists.');
  }
  if (sleepHours < 7) {
    recovery.push(`Reported sleep (${sleepHours}h) is below 7 hours; prioritize 7–9 hours tonight to support neuromuscular recovery.`);
  } else {
    recovery.push(`Sleep duration (${sleepHours}h) supports steady recovery. Keep hydration near ${waterTarget} ml (logged ${waterMl} ml so far).`);
  }

  // Tomorrow's suggestion
  const tomorrowSuggestions = [];
  if (completedSessions.length > 0) {
    tomorrowSuggestions.push('Rotate to an alternate muscle group or light walking + mobility flow for balanced recovery.');
  } else {
    tomorrowSuggestions.push('Start your next planned session at a comfortable tempo and aim for your step target.');
  }
  if (steps < stepGoal) {
    tomorrowSuggestions.push(`Target a 15–20 minute brisk walk tomorrow to move closer to your ${stepGoal.toLocaleString()} step goal.`);
  }

  return {
    date,
    workoutSummary: {
      sessionsCompleted: completedSessions.length,
      plannedExercisesCount: plannedCount,
      totalReps,
      totalVolumeKg,
      painReported,
      statusText: completedSessions.length > 0
        ? `Completed ${completedSessions.length} workout session(s) with ${completedExNames.length} exercise(s).`
        : 'Rest / unlogged workout day.'
    },
    exercisesCompleted: completedExNames,
    totalTrainingVolumeKg: totalVolumeKg,
    activitySummary: {
      steps,
      stepGoal,
      distanceKm: todayActivity?.distanceKm ?? todayActivity?.distance_km ?? 0,
      durationMin: todayActivity?.durationMin ?? todayActivity?.duration_min ?? 0,
      caloriesEst: todayActivity?.caloriesEst ?? todayActivity?.calories_est ?? 0,
      source: todayActivity?.source || 'manual'
    },
    nutritionSummary: {
      calories: Math.round(nutritionTotals.calories),
      calorieTarget: calTarget,
      proteinG: round1(nutritionTotals.proteinG),
      proteinTargetG: proteinTarget,
      carbsG: round1(nutritionTotals.carbsG),
      fatG: round1(nutritionTotals.fatG),
      waterMl,
      waterTargetMl: waterTarget,
      isEstimated: true
    },
    progressObservations: observations,
    recoveryRecommendations: recovery,
    tomorrowSuggestedActivities: tomorrowSuggestions
  };
}

export function buildWeeklyMonthlyAnalytics({
  profile,
  metrics,
  activePlan,
  sessions = [],
  exerciseLogs = [],
  weightHistory = [],
  activityLogs = [],
  nutritionLogs = []
}) {
  const now = Date.now();
  const dayMs = 86400000;
  const last7Sessions = sessions.filter(s => (now - new Date(s.startedAt || s.started_at).getTime()) <= 7 * dayMs);
  const last30Sessions = sessions.filter(s => (now - new Date(s.startedAt || s.started_at).getTime()) <= 30 * dayMs);

  const completed7 = last7Sessions.filter(s => s.status === 'completed');
  const plannedWeeklyDays = Number(profile?.daysPerWeek ?? profile?.days_per_week ?? activePlan?.daysPerWeek ?? 3);
  const consistencyPct = Math.min(100, Math.round((completed7.length / Math.max(1, plannedWeeklyDays)) * 100));
  const missedWorkouts = Math.max(0, plannedWeeklyDays - completed7.length);

  // Exercise completion rate
  const completedLogs = exerciseLogs.filter(l => l.status === 'completed').length;
  const totalLogs = exerciseLogs.length;
  const completionRatePct = totalLogs > 0 ? Math.round((completedLogs / totalLogs) * 100) : 0;

  // PRs
  const personalRecords = exerciseLogs
    .filter(l => Boolean(l.isPr ?? l.is_pr))
    .slice(0, 8)
    .map(l => ({
      exerciseName: l.exerciseName || l.exercise_name,
      maxWeightKg: Number(l.maxWeightKg ?? l.max_weight_kg ?? 0),
      totalReps: Number(l.totalReps ?? l.total_reps ?? 0),
      date: l.createdAt || l.created_at
    }));

  // Activity weekly average
  const last7Activity = activityLogs.slice(0, 7);
  const avgDailySteps = last7Activity.length > 0
    ? Math.round(last7Activity.reduce((s, a) => s + Number(a.steps || 0), 0) / last7Activity.length)
    : 0;

  // Nutrition adherence over logged days (last 7 days)
  const calTarget = metrics?.recommended?.calories || 2000;
  const byDate = {};
  for (const log of nutritionLogs) {
    const d = log.logDate || log.log_date;
    byDate[d] = (byDate[d] || 0) + Number(log.calories || 0);
  }
  const loggedDays = Object.values(byDate);
  const adherenceDays = loggedDays.filter(c => c >= calTarget * 0.8 && c <= calTarget * 1.2).length;
  const nutritionAdherencePct = loggedDays.length > 0 ? Math.round((adherenceDays / loggedDays.length) * 100) : null;

  // Recovery & pain patterns
  const painCount30 = last30Sessions.filter(s => Boolean(s.painReported ?? s.pain_reported)).length;
  const avgFormScore7 = completed7.length > 0
    ? round1(completed7.reduce((s, x) => s + Number(x.avgFormScore ?? x.avg_form_score ?? 85), 0) / completed7.length)
    : null;

  // Reasonable plan adjustment suggestion (requires user confirmation)
  let proposedAdjustment = null;
  if (painCount30 > 0) {
    proposedAdjustment = {
      type: 'deload_recovery',
      title: 'Reduce Volume & Emphasize Mobility Next Week',
      reason: `${painCount30} session(s) in the last 30 days flagged discomfort/pain. Lowering weekly working sets helps joint recovery.`,
      requiresConfirmation: true
    };
  } else if (completed7.length >= plannedWeeklyDays && (avgFormScore7 === null || avgFormScore7 >= 85) && plannedWeeklyDays < 5) {
    proposedAdjustment = {
      type: 'progressive_frequency',
      title: `Ready to Progress: Add +1 Training Day (${plannedWeeklyDays} → ${plannedWeeklyDays + 1} days/wk)`,
      reason: `You hit ${consistencyPct}% consistency this week with strong form quality.`,
      requiresConfirmation: true,
      nextDaysPerWeek: plannedWeeklyDays + 1
    };
  } else if (missedWorkouts >= 2 && plannedWeeklyDays > 2) {
    proposedAdjustment = {
      type: 'realistic_schedule',
      title: `Adjust Schedule to ${Math.max(2, plannedWeeklyDays - 1)} Days/Week for Higher Consistency`,
      reason: `${missedWorkouts} planned workout(s) were missed this week. A tighter schedule improves long-term adherence.`,
      requiresConfirmation: true,
      nextDaysPerWeek: Math.max(2, plannedWeeklyDays - 1)
    };
  }

  return {
    weekly: {
      sessionsCompleted: completed7.length,
      plannedSessions: plannedWeeklyDays,
      consistencyPct,
      missedWorkouts,
      avgDailySteps,
      avgFormScore: avgFormScore7
    },
    monthly: {
      sessionsCompleted: last30Sessions.filter(s => s.status === 'completed').length,
      totalVolumeKg: round1(last30Sessions.reduce((s, x) => s + Number(x.totalVolumeKg ?? x.total_volume_kg ?? 0), 0)),
      painReports: painCount30
    },
    exerciseCompletionRatePct: completionRatePct,
    weightTrend: metrics?.weeklyTrend || null,
    weightPoints: weightHistory.slice(-30),
    nutritionAdherencePct,
    personalRecords,
    recoveryPattern: painCount30 > 0
      ? `${painCount30} session(s) reported discomfort—avoid loading painful ranges and consider recovery swaps.`
      : 'No pain flags in recent sessions. Recovery cadence looks steady.',
    proposedAdjustment
  };
}

export function generateDeterministicAssistantReply(question, context) {
  const q = String(question || '').toLowerCase();
  const { profile, metrics, activePlan, recentSessions, todayActivity, todayNutrition } = context;

  // Strict safety guardrails first
  if (/diagnos|prescrib|medicat|pill|drug|steroid|doctor|chest pain|dizz|faint|sharp pain|torn|fracture/.test(q)) {
    return (
      "I cannot diagnose medical conditions, prescribe medication, or clear you to train through sharp pain. " +
      "If you're experiencing sharp pain, dizziness, chest pain, or a suspected injury, please stop training immediately and consult a licensed physician or physical therapist. " +
      "Once cleared by a clinician, I can help adapt your FormFit routine around safe, pain-free movements."
    );
  }

  const name = profile?.name || 'there';
  const goal = profile?.primaryGoal || profile?.primary_goal || 'General fitness';
  const exp = profile?.experience || 'Beginner';
  const loc = profile?.workoutLocation || profile?.workout_location || 'Home';
  const injuries = profile?.injuriesLimitations || profile?.injuries_limitations || '';

  if (/calor|macro|protein|carb|fat|diet|eat|meal|nutrition|water|hydrat/.test(q)) {
    const rec = metrics?.recommended || {};
    const loggedCals = (todayNutrition || []).reduce((s, x) => s + Number(x.calories || 0), 0);
    return (
      `Hi ${name}! Based on your ${goal} profile (${metrics?.inputsUsed?.weightKg || '--'} kg, ${metrics?.inputsUsed?.activityLevel || 'light'} activity), ` +
      `your estimated daily targets are **${rec.calories || '--'} kcal**, **${rec.proteinG || '--'}g protein**, **${rec.carbsG || '--'}g carbs**, **${rec.fatG || '--'}g fat**, and **${rec.hydrationMl || '--'} ml water**.\n\n` +
      `So far today you've logged ~${Math.round(loggedCals)} kcal. Remember these are Mifflin-St Jeor / USDA-style estimates—adjust gradually based on multi-week trends, and consult a registered dietitian for medical nutrition needs.`
    );
  }

  if (/plan|schedule|split|today|workout|routine|replace|alternat/.test(q)) {
    const split = activePlan?.splitType || 'Full-Body Foundation';
    const day1 = activePlan?.days?.[0];
    const exList = day1 ? day1.exercises.map(e => e.name).join(', ') : 'your personalized exercises';
    return (
      `For your **${exp}** level and **${goal}** goal at **${loc}** (${profile?.daysPerWeek || 3} days/week), ` +
      `your active plan uses a **${split}** split.\n\n` +
      `Day 1 focuses on **${day1?.focus || 'balanced movement'}**: ${exList}. ` +
      (injuries ? `We've also respected your noted limitations ("${injuries}"). ` : '') +
      `You can swap any movement using the "Replace" option inside the Workout Planner or Active Workout.`
    );
  }

  if (/weight|progress|trend|bmi|plateu|gain|lose|sleep|recover|sore/.test(q)) {
    const trend = metrics?.weeklyTrend?.note || 'Log multiple weigh-ins over 1–2 weeks to evaluate your trend.';
    const steps = todayActivity?.steps || 0;
    const sleep = profile?.sleepHours || 7.5;
    return (
      `Looking at your logged data (${recentSessions?.length || 0} recent sessions, ${steps.toLocaleString()} steps today, ${sleep}h typical sleep):\n\n` +
      `• **Weight trend**: ${trend}\n` +
      `• **Recovery**: Focus on 7–9 hours of sleep, adequate protein (${metrics?.recommended?.proteinG || '--'}g/day), and never judge progress from a single day's scale reading (hydration and glycogen shift daily).`
    );
  }

  return (
    `Hi ${name}! I'm your FormFit Assistant, synced with your **${exp}** profile (**${goal}**, **${loc}**).\n\n` +
    `• **Current Targets**: ${metrics?.recommended?.calories || '--'} kcal/day • ${metrics?.recommended?.proteinG || '--'}g protein • ${activePlan?.daysPerWeek || profile?.daysPerWeek || 3} workouts/week\n` +
    `• **Ask me about**: exercise technique, equipment swaps, your weekly split, nutrition estimates, hydration, or recovery habits.\n\n` +
    `_Note: Guidance is educational fitness support and never replaces medical or clinical advice._`
  );
}

/**
 * Scientific MET-based Walking Active Calorie Engine
 * Formula: Calories = MET × 3.5 × Weight (kg) × Duration (minutes) / 200
 * Distinguishes estimated active walking calories from total daily expenditure (TDEE).
 */
export function getWalkingMetForSpeed(speedKmh = 0) {
  const s = Math.max(0, Number(speedKmh) || 0);
  if (s < 2.0) return { met: 2.0, intensity: 'Slow stroll' };
  if (s < 3.2) return { met: 2.5, intensity: 'Light casual walk' };
  if (s < 4.5) return { met: 3.0, intensity: 'Moderate walk' };
  if (s < 5.6) return { met: 3.5, intensity: 'Brisk steady walk' };
  if (s < 6.4) return { met: 4.3, intensity: 'Fast brisk walk' };
  if (s < 7.5) return { met: 5.0, intensity: 'Power walking' };
  return { met: 6.5, intensity: 'Very brisk walk' };
}

export function calculateWalkingCalories({
  weightKg = 70,
  speedKmh = 0,
  durationMinutes = 0,
  steps = 0,
  distanceKm = 0
} = {}) {
  const safeWeight = clampNumber(Number(weightKg) || 70, 30, 300);
  const safeSteps = Math.max(0, Number(steps) || 0);
  const safeDistance = Math.max(0, Number(distanceKm) || 0);
  let safeDuration = Math.max(0, Number(durationMinutes) || 0);
  let effectiveSpeed = Math.max(0, Number(speedKmh) || 0);

  if (effectiveSpeed <= 0 && safeDistance > 0 && safeDuration > 0) {
    effectiveSpeed = safeDistance / (safeDuration / 60);
  }
  if (safeDuration <= 0 && safeSteps > 0) {
    safeDuration = safeSteps / 100;
    if (effectiveSpeed <= 0) effectiveSpeed = 4.5;
  }
  if (safeDuration <= 0) {
    return {
      caloriesBurned: 0,
      metValue: 2.0,
      intensityLabel: 'Idle',
      speedKmhUsed: 0,
      durationMinUsed: 0,
      weightKgUsed: round1(safeWeight),
      calorieType: 'active_walking_estimated',
      formula: 'MET × 3.5 × weight(kg) × duration(min) / 200',
      note: 'Estimated active walking calories burned (separate from total daily TDEE).'
    };
  }

  if (effectiveSpeed <= 0) {
    effectiveSpeed = 3.5; // Light-to-moderate standing/stepping fallback
  }
  // Clamp unrealistically high speed (anti-vehicle ceiling)
  effectiveSpeed = Math.min(12, effectiveSpeed);

  const { met, intensity } = getWalkingMetForSpeed(effectiveSpeed);
  const calories = (met * 3.5 * safeWeight * safeDuration) / 200;

  return {
    caloriesBurned: Math.round(calories * 10) / 10,
    metValue: met,
    intensityLabel: intensity,
    speedKmhUsed: round2(effectiveSpeed),
    durationMinUsed: round2(safeDuration),
    weightKgUsed: round1(safeWeight),
    calorieType: 'active_walking_estimated',
    formula: 'MET × 3.5 × weight(kg) × duration(min) / 200',
    note: 'Estimated active walking calories burned (separate from total daily TDEE).'
  };
}

/**
 * Exercise & Intensity-specific MET Calorie Calculator for Live / Active Workouts
 * Formula: Calories = MET × 3.5 × Weight(kg) × Duration(minutes) / 200
 */
const WORKOUT_EXERCISE_METS = {
  'weighted-squats': { light: 3.0, moderate: 6.0, vigorous: 7.5 },
  'basic-squats': { light: 2.5, moderate: 5.0, vigorous: 6.5 },
  squats: { light: 2.5, moderate: 5.0, vigorous: 6.5 },
  'sumo-squats': { light: 2.5, moderate: 5.0, vigorous: 6.5 },
  lunges: { light: 2.5, moderate: 4.8, vigorous: 6.2 },
  pushups: { light: 2.5, moderate: 4.0, vigorous: 6.0 },
  'jumping-jacks': { light: 3.5, moderate: 6.5, vigorous: 8.0 },
  'knee-raises': { light: 2.2, moderate: 3.8, vigorous: 4.8 },
  'calf-raises': { light: 2.0, moderate: 3.2, vigorous: 4.0 },
  'upright-dumbbell-row': { light: 2.5, moderate: 4.2, vigorous: 5.5 },
  'forward-dumbbell-row': { light: 2.5, moderate: 4.2, vigorous: 5.5 }
};

export function calculateExerciseCalories({
  exerciseId = 'basic-squats',
  weightKg = 70,
  activeDurationSec = 0,
  intensity = 'moderate',
  avgMet = null
} = {}) {
  const safeWeight = clampNumber(Number(weightKg) || 70, 30, 300);
  const safeSec = Math.max(0, Number(activeDurationSec) || 0);
  const key = String(exerciseId || 'basic-squats').toLowerCase();
  const table = WORKOUT_EXERCISE_METS[key] || WORKOUT_EXERCISE_METS['basic-squats'];
  const tier = ['light', 'moderate', 'vigorous'].includes(intensity) ? intensity : 'moderate';
  const metValue = avgMet !== null && Number(avgMet) > 1.0 && Number(avgMet) <= 12.0
    ? round2(Number(avgMet))
    : table[tier];

  if (safeSec <= 0) {
    return { estimatedCalories: 0, avgMet: metValue, activeDurationSec: 0, weightKgUsed: round1(safeWeight) };
  }

  const calories = (metValue * 3.5 * safeWeight * (safeSec / 60)) / 200;
  return {
    estimatedCalories: round1(calories),
    avgMet: metValue,
    activeDurationSec: Math.round(safeSec),
    weightKgUsed: round1(safeWeight)
  };
}

function clampNumber(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
