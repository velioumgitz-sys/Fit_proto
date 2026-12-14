import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';
import { MUSCLE_GROUPS_SEED, EQUIPMENT_SEED, EXERCISES_SEED, FOODS_SEED } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createDatabase(dbPathOverride) {
  const dbPath = dbPathOverride || process.env.FORMFIT_DB_PATH || path.join(__dirname, 'data', 'formfit.db');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  initSchema(db);
  seedReferenceTables(db);
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      age INTEGER,
      sex TEXT DEFAULT 'male',
      height_cm REAL,
      current_weight_kg REAL,
      target_weight_kg REAL,
      experience TEXT DEFAULT 'Beginner',
      primary_goal TEXT DEFAULT 'General fitness',
      secondary_goals_json TEXT DEFAULT '[]',
      available_equipment_json TEXT DEFAULT '["No equipment"]',
      workout_location TEXT DEFAULT 'Home',
      days_per_week INTEGER DEFAULT 3,
      preferred_duration_min INTEGER DEFAULT 30,
      activity_level TEXT DEFAULT 'light',
      dietary_preference TEXT DEFAULT 'Balanced',
      allergies_json TEXT DEFAULT '[]',
      budget_tier TEXT DEFAULT 'Moderate',
      sleep_hours REAL DEFAULT 7.5,
      injuries_limitations TEXT DEFAULT '',
      custom_nutrition_targets_json TEXT DEFAULT 'null',
      progress_photo_consent INTEGER DEFAULT 0,
      onboarding_completed INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS muscle_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      region TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS equipment_types (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location_hint TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      primary_muscle TEXT NOT NULL,
      secondary_muscles_json TEXT NOT NULL,
      muscle_group TEXT NOT NULL,
      required_equipment_json TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      goals_json TEXT NOT NULL,
      locations_json TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 10,
      training_style TEXT NOT NULL,
      sets_default INTEGER NOT NULL DEFAULT 3,
      reps_default TEXT NOT NULL,
      rest_seconds INTEGER NOT NULL DEFAULT 60,
      instructions_json TEXT NOT NULL,
      correct_posture TEXT NOT NULL,
      common_mistakes_json TEXT NOT NULL,
      safety_instructions TEXT NOT NULL,
      alternatives_json TEXT NOT NULL,
      camera_supported INTEGER NOT NULL DEFAULT 0,
      accent_color TEXT NOT NULL DEFAULT '#6D28D9',
      pillar_label TEXT NOT NULL DEFAULT 'AMBITION',
      contraindications_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS workout_plans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      split_type TEXT NOT NULL,
      goal TEXT NOT NULL,
      experience TEXT NOT NULL,
      days_per_week INTEGER NOT NULL,
      duration_min INTEGER NOT NULL,
      location TEXT NOT NULL,
      plan_json TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id TEXT,
      day_label TEXT,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_progress',
      started_at TEXT NOT NULL,
      completed_at TEXT,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      total_volume_kg REAL NOT NULL DEFAULT 0,
      total_reps INTEGER NOT NULL DEFAULT 0,
      avg_form_score REAL,
      pain_reported INTEGER NOT NULL DEFAULT 0,
      difficulty_feedback TEXT,
      notes TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS exercise_logs (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL,
      exercise_name TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      sets_json TEXT NOT NULL DEFAULT '[]',
      target_sets INTEGER NOT NULL DEFAULT 3,
      target_reps TEXT NOT NULL DEFAULT '10 - 12',
      rest_sec INTEGER NOT NULL DEFAULT 60,
      total_reps INTEGER NOT NULL DEFAULT 0,
      max_weight_kg REAL NOT NULL DEFAULT 0,
      total_volume_kg REAL NOT NULL DEFAULT 0,
      is_pr INTEGER NOT NULL DEFAULT 0,
      form_score REAL,
      replaced_from_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS weight_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recorded_date TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      body_fat_pct REAL,
      notes TEXT DEFAULT '',
      photo_data_url TEXT,
      photo_consent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS body_measurements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recorded_date TEXT NOT NULL,
      waist_cm REAL,
      chest_cm REAL,
      arm_cm REAL,
      thigh_cm REAL,
      hip_cm REAL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_activity (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      steps INTEGER NOT NULL DEFAULT 0,
      distance_km REAL NOT NULL DEFAULT 0,
      duration_min INTEGER NOT NULL DEFAULT 0,
      pace_min_per_km REAL,
      calories_est REAL NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'manual',
      daily_step_goal INTEGER NOT NULL DEFAULT 8000,
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, activity_date)
    );

    CREATE TABLE IF NOT EXISTS walking_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      activity_type TEXT NOT NULL DEFAULT 'walking',
      status TEXT NOT NULL DEFAULT 'active',
      source TEXT NOT NULL DEFAULT 'gps_sensor',
      steps INTEGER NOT NULL DEFAULT 0,
      distance_km REAL NOT NULL DEFAULT 0,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      current_speed_kmh REAL NOT NULL DEFAULT 0,
      avg_speed_kmh REAL NOT NULL DEFAULT 0,
      calories_burned REAL NOT NULL DEFAULT 0,
      met_value REAL NOT NULL DEFAULT 3.5,
      weight_kg_used REAL NOT NULL DEFAULT 70,
      started_at TEXT NOT NULL,
      paused_at TEXT,
      ended_at TEXT,
      last_updated_at TEXT NOT NULL,
      coordinates_count INTEGER NOT NULL DEFAULT 0,
      vehicle_warnings INTEGER NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      UNIQUE(user_id, started_at)
    );

    CREATE TABLE IF NOT EXISTS food_database (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      diet_type TEXT NOT NULL,
      serving_label TEXT NOT NULL,
      serving_grams REAL NOT NULL,
      calories REAL NOT NULL,
      protein_g REAL NOT NULL,
      carbs_g REAL NOT NULL,
      fat_g REAL NOT NULL,
      budget_tier TEXT NOT NULL DEFAULT 'Moderate',
      allergens_json TEXT NOT NULL DEFAULT '[]',
      is_estimated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS nutrition_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      log_date TEXT NOT NULL,
      meal_type TEXT NOT NULL,
      food_id TEXT,
      food_name TEXT NOT NULL,
      servings REAL NOT NULL DEFAULT 1,
      serving_label TEXT NOT NULL,
      calories REAL NOT NULL,
      protein_g REAL NOT NULL,
      carbs_g REAL NOT NULL,
      fat_g REAL NOT NULL,
      is_estimated INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS water_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      log_date TEXT NOT NULL,
      ml_total INTEGER NOT NULL DEFAULT 0,
      target_ml INTEGER NOT NULL DEFAULT 2500,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, log_date)
    );

    CREATE TABLE IF NOT EXISTS user_goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      goal_type TEXT NOT NULL,
      target_value TEXT NOT NULL,
      unit TEXT NOT NULL,
      target_date TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      report_date TEXT NOT NULL,
      report_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, report_date)
    );

    CREATE TABLE IF NOT EXISTS diet_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      country TEXT NOT NULL DEFAULT 'India',
      state TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      area TEXT NOT NULL DEFAULT '',
      living_situation TEXT NOT NULL DEFAULT 'home',
      diet_mode TEXT NOT NULL DEFAULT 'regional',
      cooking_setup TEXT NOT NULL DEFAULT 'Full kitchen',
      cuisine_preferences_json TEXT NOT NULL DEFAULT '[]',
      disliked_foods_json TEXT NOT NULL DEFAULT '[]',
      weekly_email_consent INTEGER NOT NULL DEFAULT 0,
      email_frequency TEXT NOT NULL DEFAULT 'weekly',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pg_menus (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'manual',
      raw_text TEXT DEFAULT '',
      parsed_menu_json TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS diet_email_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_email TEXT NOT NULL,
      report_week_start TEXT NOT NULL,
      subject TEXT NOT NULL,
      report_json TEXT NOT NULL,
      html_body TEXT NOT NULL,
      delivery_status TEXT NOT NULL,
      delivery_note TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_exercises_group_diff ON exercises(muscle_group, difficulty, training_style);
    CREATE INDEX IF NOT EXISTS idx_plans_user_active ON workout_plans(user_id, is_active);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON workout_sessions(user_id, started_at);
    CREATE INDEX IF NOT EXISTS idx_exlogs_user_ex ON exercise_logs(user_id, exercise_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_weight_user_date ON weight_history(user_id, recorded_date);
    CREATE INDEX IF NOT EXISTS idx_meas_user_date ON body_measurements(user_id, recorded_date);
    CREATE INDEX IF NOT EXISTS idx_activity_user_date ON daily_activity(user_id, activity_date);
    CREATE INDEX IF NOT EXISTS idx_walking_sessions_user_date ON walking_sessions(user_id, activity_date DESC);
    CREATE INDEX IF NOT EXISTS idx_nutrition_user_date ON nutrition_logs(user_id, log_date);
    CREATE INDEX IF NOT EXISTS idx_reports_user_date ON daily_reports(user_id, report_date);
    CREATE INDEX IF NOT EXISTS idx_pg_menus_user ON pg_menus(user_id, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_diet_email_reports_user ON diet_email_reports(user_id, created_at DESC);
  `);

  // Safe non-destructive migrations for existing daily_activity tables
  const actCols = new Set(db.prepare('PRAGMA table_info(daily_activity)').all().map(c => c.name));
  if (!actCols.has('avg_speed_kmh')) {
    db.exec('ALTER TABLE daily_activity ADD COLUMN avg_speed_kmh REAL NOT NULL DEFAULT 0;');
  }
  if (!actCols.has('manual_steps')) {
    db.exec('ALTER TABLE daily_activity ADD COLUMN manual_steps INTEGER NOT NULL DEFAULT 0;');
  }
  if (!actCols.has('manual_distance_km')) {
    db.exec('ALTER TABLE daily_activity ADD COLUMN manual_distance_km REAL NOT NULL DEFAULT 0;');
  }
  if (!actCols.has('manual_duration_min')) {
    db.exec('ALTER TABLE daily_activity ADD COLUMN manual_duration_min INTEGER NOT NULL DEFAULT 0;');
  }

  // Safe non-destructive migrations for workout_sessions calorie tracking
  const wsCols = new Set(db.prepare('PRAGMA table_info(workout_sessions)').all().map(c => c.name));
  if (!wsCols.has('estimated_calories')) {
    db.exec('ALTER TABLE workout_sessions ADD COLUMN estimated_calories REAL NOT NULL DEFAULT 0;');
  }
  if (!wsCols.has('avg_met')) {
    db.exec('ALTER TABLE workout_sessions ADD COLUMN avg_met REAL;');
  }
  if (!wsCols.has('active_duration_sec')) {
    db.exec('ALTER TABLE workout_sessions ADD COLUMN active_duration_sec INTEGER NOT NULL DEFAULT 0;');
  }

  // Safe non-destructive migrations for food_database regional tags, fibre & processed flag
  const foodCols = new Set(db.prepare('PRAGMA table_info(food_database)').all().map(c => c.name));
  if (!foodCols.has('region_tags_json')) {
    db.exec('ALTER TABLE food_database ADD COLUMN region_tags_json TEXT NOT NULL DEFAULT "[]";');
  }
  if (!foodCols.has('fibre_g')) {
    db.exec('ALTER TABLE food_database ADD COLUMN fibre_g REAL NOT NULL DEFAULT 0;');
  }
  if (!foodCols.has('is_processed')) {
    db.exec('ALTER TABLE food_database ADD COLUMN is_processed INTEGER NOT NULL DEFAULT 0;');
  }

  // Safe non-destructive migrations for nutrition_logs fibre, AI vision metadata & comparison
  const nutCols = new Set(db.prepare('PRAGMA table_info(nutrition_logs)').all().map(c => c.name));
  if (!nutCols.has('fibre_g')) {
    db.exec('ALTER TABLE nutrition_logs ADD COLUMN fibre_g REAL NOT NULL DEFAULT 0;');
  }
  if (!nutCols.has('source_type')) {
    db.exec('ALTER TABLE nutrition_logs ADD COLUMN source_type TEXT NOT NULL DEFAULT "manual";');
  }
  if (!nutCols.has('detected_ingredients_json')) {
    db.exec('ALTER TABLE nutrition_logs ADD COLUMN detected_ingredients_json TEXT NOT NULL DEFAULT "[]";');
  }
  if (!nutCols.has('is_processed')) {
    db.exec('ALTER TABLE nutrition_logs ADD COLUMN is_processed INTEGER NOT NULL DEFAULT 0;');
  }
  if (!nutCols.has('confidence')) {
    db.exec('ALTER TABLE nutrition_logs ADD COLUMN confidence REAL;');
  }
  if (!nutCols.has('comparison_note')) {
    db.exec('ALTER TABLE nutrition_logs ADD COLUMN comparison_note TEXT DEFAULT "";');
  }
}

function seedReferenceTables(db) {
  const upsertMuscle = db.prepare(`
    INSERT INTO muscle_groups (id, name, region) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, region = excluded.region
  `);
  for (const m of MUSCLE_GROUPS_SEED) {
    upsertMuscle.run(m.id, m.name, m.region);
  }

  const upsertEquipment = db.prepare(`
    INSERT INTO equipment_types (id, name, location_hint) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, location_hint = excluded.location_hint
  `);
  for (const eq of EQUIPMENT_SEED) {
    upsertEquipment.run(eq.id, eq.name, eq.locationHint);
  }

  const upsertExercise = db.prepare(`
    INSERT INTO exercises (
      id, name, primary_muscle, secondary_muscles_json, muscle_group,
      required_equipment_json, difficulty, goals_json, locations_json,
      duration_min, training_style, sets_default, reps_default, rest_seconds,
      instructions_json, correct_posture, common_mistakes_json, safety_instructions,
      alternatives_json, camera_supported, accent_color, pillar_label, contraindications_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      primary_muscle = excluded.primary_muscle,
      secondary_muscles_json = excluded.secondary_muscles_json,
      muscle_group = excluded.muscle_group,
      required_equipment_json = excluded.required_equipment_json,
      difficulty = excluded.difficulty,
      goals_json = excluded.goals_json,
      locations_json = excluded.locations_json,
      duration_min = excluded.duration_min,
      training_style = excluded.training_style,
      sets_default = excluded.sets_default,
      reps_default = excluded.reps_default,
      rest_seconds = excluded.rest_seconds,
      instructions_json = excluded.instructions_json,
      correct_posture = excluded.correct_posture,
      common_mistakes_json = excluded.common_mistakes_json,
      safety_instructions = excluded.safety_instructions,
      alternatives_json = excluded.alternatives_json,
      camera_supported = excluded.camera_supported,
      accent_color = excluded.accent_color,
      pillar_label = excluded.pillar_label,
      contraindications_json = excluded.contraindications_json
  `);

  for (const ex of EXERCISES_SEED) {
    upsertExercise.run(
      ex.id,
      ex.name,
      ex.primaryMuscle,
      JSON.stringify(ex.secondaryMuscles),
      ex.muscleGroup,
      JSON.stringify(ex.requiredEquipment),
      ex.difficulty,
      JSON.stringify(ex.goals),
      JSON.stringify(ex.locations),
      ex.durationMin,
      ex.trainingStyle,
      ex.setsDefault,
      ex.repsDefault,
      ex.restSeconds,
      JSON.stringify(ex.instructions),
      ex.correctPosture,
      JSON.stringify(ex.commonMistakes),
      ex.safetyInstructions,
      JSON.stringify(ex.alternatives),
      ex.cameraSupported ? 1 : 0,
      ex.accentColor || '#6D28D9',
      ex.pillarLabel || 'AMBITION',
      JSON.stringify(ex.contraindications || [])
    );
  }

  const upsertFood = db.prepare(`
    INSERT INTO food_database (
      id, name, category, diet_type, serving_label, serving_grams,
      calories, protein_g, carbs_g, fat_g, fibre_g, budget_tier, allergens_json, region_tags_json, is_processed, is_estimated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      diet_type = excluded.diet_type,
      serving_label = excluded.serving_label,
      serving_grams = excluded.serving_grams,
      calories = excluded.calories,
      protein_g = excluded.protein_g,
      carbs_g = excluded.carbs_g,
      fat_g = excluded.fat_g,
      fibre_g = excluded.fibre_g,
      budget_tier = excluded.budget_tier,
      allergens_json = excluded.allergens_json,
      region_tags_json = excluded.region_tags_json,
      is_processed = excluded.is_processed,
      is_estimated = excluded.is_estimated
  `);

  for (const f of FOODS_SEED) {
    upsertFood.run(
      f.id,
      f.name,
      f.category,
      f.dietType,
      f.servingLabel,
      f.servingGrams,
      f.calories,
      f.proteinG,
      f.carbsG,
      f.fatG,
      f.fibreG ?? 3.5,
      f.budgetTier || 'Moderate',
      JSON.stringify(f.allergens || []),
      JSON.stringify(f.regionTags || ['Global']),
      f.isProcessed ? 1 : 0,
      f.isEstimated ? 1 : 0
    );
  }
}

export function serializeExerciseRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    primaryMuscle: row.primary_muscle,
    secondaryMuscles: JSON.parse(row.secondary_muscles_json || '[]'),
    muscleGroup: row.muscle_group,
    requiredEquipment: JSON.parse(row.required_equipment_json || '[]'),
    difficulty: row.difficulty,
    goals: JSON.parse(row.goals_json || '[]'),
    locations: JSON.parse(row.locations_json || '[]'),
    durationMin: row.duration_min,
    trainingStyle: row.training_style,
    sets: row.sets_default,
    reps: row.reps_default,
    restSeconds: row.rest_seconds,
    instructions: JSON.parse(row.instructions_json || '[]'),
    correctPosture: row.correct_posture,
    commonMistakes: JSON.parse(row.common_mistakes_json || '[]'),
    safetyInstructions: row.safety_instructions,
    alternatives: JSON.parse(row.alternatives_json || '[]'),
    cameraSupported: Boolean(row.camera_supported),
    accentColor: row.accent_color,
    pillarLabel: row.pillar_label,
    contraindications: JSON.parse(row.contraindications_json || '[]')
  };
}
