import { resolveTrackingProfileId } from './exerciseGuidance.js';

/**
 * Compendium-aligned MET bands by exercise movement pattern and dynamic intensity.
 * Formula: Calories = MET × 3.5 × Weight(kg) × Duration(minutes) / 200
 */
const EXERCISE_MET_TABLE = {
  'weighted-squats': { light: 3.0, moderate: 6.0, vigorous: 7.5, label: 'Weighted Squats' },
  'basic-squats': { light: 2.5, moderate: 5.0, vigorous: 6.5, label: 'Squats' },
  squats: { light: 2.5, moderate: 5.0, vigorous: 6.5, label: 'Squats' },
  'sumo-squats': { light: 2.5, moderate: 5.0, vigorous: 6.5, label: 'Sumo Squats / Hinge' },
  lunges: { light: 2.5, moderate: 4.8, vigorous: 6.2, label: 'Lunges' },
  pushups: { light: 2.5, moderate: 4.0, vigorous: 6.0, label: 'Pushups / Chest Press' },
  'jumping-jacks': { light: 3.5, moderate: 6.5, vigorous: 8.0, label: 'Jumping Jacks / Cardio' },
  'knee-raises': { light: 2.2, moderate: 3.8, vigorous: 4.8, label: 'Core / Knee Raises' },
  'calf-raises': { light: 2.0, moderate: 3.2, vigorous: 4.0, label: 'Calf Raises' },
  'upright-dumbbell-row': { light: 2.5, moderate: 4.2, vigorous: 5.5, label: 'Upper Body Press / Curl' },
  'forward-dumbbell-row': { light: 2.5, moderate: 4.2, vigorous: 5.5, label: 'Rows / Pull' }
};

export function getExerciseMetProfile(exerciseOrId, intensity = 'moderate') {
  const trackId = resolveTrackingProfileId(exerciseOrId);
  const entry = EXERCISE_MET_TABLE[trackId] || EXERCISE_MET_TABLE['basic-squats'];
  const tier = ['light', 'moderate', 'vigorous'].includes(intensity) ? intensity : 'moderate';
  return {
    trackId,
    met: entry[tier],
    tiers: entry,
    intensity: tier
  };
}

/**
 * Dynamically estimates live workout intensity from movement telemetry & optional real wearable HR.
 * Never fabricates heart rate; never assigns identical fixed calories per rep.
 */
export function resolveLiveExerciseIntensity({
  recentRepsPerMin = 0,
  depthPercentage = 0,
  isCalibrated = false,
  manualOverride = 'auto',
  heartRateBpm = null
} = {}) {
  if (manualOverride && manualOverride !== 'auto') {
    return manualOverride;
  }

  // Use actual wearable BPM ONLY if an actual connected HR sensor provides it
  if (typeof heartRateBpm === 'number' && heartRateBpm >= 45 && heartRateBpm <= 220) {
    if (heartRateBpm >= 145) return 'vigorous';
    if (heartRateBpm >= 110) return 'moderate';
    return 'light';
  }

  // Otherwise derive intensity dynamically from cadence + active range of motion
  if (recentRepsPerMin >= 16 || (recentRepsPerMin >= 12 && depthPercentage >= 75)) {
    return 'vigorous';
  }
  if (recentRepsPerMin >= 5 || depthPercentage >= 25) {
    return 'moderate';
  }
  if (!isCalibrated) {
    return 'light';
  }
  return 'light';
}

const ACTIVE_MOVEMENT_STATES = new Set([
  'LOWERING',
  'BOTTOM_POSITION',
  'RISING',
  'REPETITION_COMPLETED'
]);

const INACTIVE_TRACKING_STATES = new Set([
  'WAITING_FOR_START',
  'TRACKING_LOST',
  'INVALID_MOVEMENT'
]);

/**
 * Determines whether the user is actively performing exercise (vs idle, uncalibrated, or absent).
 */
export function isLiveWorkoutActivelyExercising({
  isPoseDetected = false,
  isCalibrated = false,
  engineState = 'WAITING_FOR_START',
  depthPercentage = 0,
  lastMovementAtMs = 0,
  nowMs = Date.now(),
  activeGraceMs = 6000
} = {}) {
  if (!isPoseDetected || !isCalibrated) return false;
  if (INACTIVE_TRACKING_STATES.has(engineState)) return false;

  const movingNow = ACTIVE_MOVEMENT_STATES.has(engineState) || Number(depthPercentage || 0) >= 18;
  if (movingNow) return true;

  return lastMovementAtMs > 0 && (nowMs - lastMovementAtMs) <= activeGraceMs;
}

/**
 * Computes calorie burn for a specific duration slice (in seconds):
 *   Calories = MET × 3.5 × Weight(kg) × (durationSec / 60) / 200
 */
export function calculateExerciseCaloriesForDuration({
  exercise,
  weightKg = 70,
  durationSec = 0,
  intensity = 'moderate',
  heartRateBpm = null
} = {}) {
  const safeWeight = Math.min(300, Math.max(30, Number(weightKg) || 70));
  const safeSec = Math.max(0, Number(durationSec) || 0);
  if (safeSec <= 0) {
    const profile = getExerciseMetProfile(exercise, intensity);
    return { calories: 0, metValue: profile.met, intensity, weightKgUsed: safeWeight };
  }

  const profile = getExerciseMetProfile(exercise, intensity);
  let effectiveMet = profile.met;

  // Mild refinement ONLY when real wearable heart rate is connected
  if (typeof heartRateBpm === 'number' && heartRateBpm >= 60 && heartRateBpm <= 220) {
    if (heartRateBpm >= 150) effectiveMet = Math.max(effectiveMet, profile.tiers.vigorous);
    else if (heartRateBpm >= 115) effectiveMet = Math.max(effectiveMet, profile.tiers.moderate);
  }

  const durationMin = safeSec / 60;
  const calories = (effectiveMet * 3.5 * safeWeight * durationMin) / 200;

  return {
    calories,
    metValue: effectiveMet,
    intensity: profile.intensity,
    weightKgUsed: Math.round(safeWeight * 10) / 10
  };
}
