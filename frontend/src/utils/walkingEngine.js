// Walking MET Calorie Engine, Haversine GPS Distance, Speed & Vehicle Filter

export const MAX_REALISTIC_WALK_SPEED_KMH = 12.0; // Above 12 km/h is running/vehicle travel, not walking
export const MAX_GPS_ACCURACY_METERS = 35; // Ignore noisy >35m GPS fixes
export const MIN_GPS_SEGMENT_KM = 0.003; // Ignore <3m stationary GPS drift
export const MAX_GPS_JUMP_KM = 0.25; // Reject single teleport jumps >250m

/**
 * Returns Compendium MET value and intensity label for a given walking speed (km/h).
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

/**
 * Computes active walking calories using:
 *   Calories = MET × 3.5 × Weight (kg) × Duration (minutes) / 200
 */
export function calculateWalkingCaloriesClient({
  weightKg = 70,
  speedKmh = 0,
  durationSec = 0,
  steps = 0,
  distanceKm = 0
} = {}) {
  const safeWeight = Math.min(300, Math.max(30, Number(weightKg) || 70));
  const safeDurationMin = Math.max(0, Number(durationSec) || 0) / 60;
  let effectiveSpeed = Math.max(0, Number(speedKmh) || 0);

  if (effectiveSpeed <= 0 && distanceKm > 0 && safeDurationMin > 0) {
    effectiveSpeed = distanceKm / (safeDurationMin / 60);
  }
  const durationForCalc = safeDurationMin > 0 ? safeDurationMin : (steps > 0 ? steps / 100 : 0);
  if (durationForCalc <= 0) {
    return {
      caloriesBurned: 0,
      metValue: 2.0,
      intensityLabel: 'Idle',
      weightKgUsed: Math.round(safeWeight * 10) / 10
    };
  }
  if (effectiveSpeed <= 0) effectiveSpeed = 3.5;
  effectiveSpeed = Math.min(MAX_REALISTIC_WALK_SPEED_KMH, effectiveSpeed);

  const { met, intensity } = getWalkingMetForSpeed(effectiveSpeed);
  const calories = (met * 3.5 * safeWeight * durationForCalc) / 200;

  return {
    caloriesBurned: Math.round(calories * 10) / 10,
    metValue: met,
    intensityLabel: intensity,
    weightKgUsed: Math.round(safeWeight * 10) / 10
  };
}

/**
 * Great-circle Haversine distance in kilometers between two GPS points.
 */
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Validates and filters a new GPS fix against the previous accepted fix.
 * Rejects poor accuracy (>35m), stationary jitter (<3m), impossible jumps, and vehicle speeds (>12 km/h).
 */
export function evaluateGpsSegment(prevFix, nextFix) {
  if (!nextFix || typeof nextFix.latitude !== 'number' || typeof nextFix.longitude !== 'number') {
    return { accepted: false, reason: 'invalid_coords', deltaKm: 0, speedKmh: 0, vehicleDetected: false };
  }
  const accuracy = Number(nextFix.accuracy ?? 999);
  if (accuracy > MAX_GPS_ACCURACY_METERS) {
    return { accepted: false, reason: 'low_accuracy', deltaKm: 0, speedKmh: 0, vehicleDetected: false };
  }

  // First clean fix sets anchor
  if (!prevFix) {
    return { accepted: true, reason: 'anchor', deltaKm: 0, speedKmh: 0, vehicleDetected: false };
  }

  const dtHours = Math.max(0.00028, ((nextFix.timestamp || Date.now()) - (prevFix.timestamp || Date.now())) / 3600000); // >= ~1s
  const deltaKm = haversineDistanceKm(prevFix.latitude, prevFix.longitude, nextFix.latitude, nextFix.longitude);

  // Use native Doppler speed when valid alongside coordinate speed
  const coordSpeedKmh = deltaKm / dtHours;
  const nativeSpeedKmh = typeof nextFix.speed === 'number' && nextFix.speed >= 0 ? nextFix.speed * 3.6 : null;
  const instantSpeedKmh = nativeSpeedKmh !== null && nativeSpeedKmh > 0
    ? Math.max(coordSpeedKmh, nativeSpeedKmh)
    : coordSpeedKmh;

  // Reject vehicle travel (> 12 km/h) or sudden coordinate jump
  if (instantSpeedKmh > MAX_REALISTIC_WALK_SPEED_KMH || deltaKm > MAX_GPS_JUMP_KM) {
    return {
      accepted: false,
      reason: 'vehicle_or_jump',
      deltaKm: 0,
      speedKmh: Math.round(instantSpeedKmh * 10) / 10,
      vehicleDetected: true
    };
  }

  // Filter stationary GPS jitter (< 3 meters)
  if (deltaKm < MIN_GPS_SEGMENT_KM) {
    return {
      accepted: false,
      reason: 'stationary_jitter',
      deltaKm: 0,
      speedKmh: 0,
      vehicleDetected: false
    };
  }

  return {
    accepted: true,
    reason: 'valid_walk',
    deltaKm,
    speedKmh: Math.round(coordSpeedKmh * 10) / 10,
    vehicleDetected: false
  };
}

/**
 * Formats seconds as HH:MM:SS or MM:SS cleanly.
 */
export function formatWalkDuration(totalSec = 0) {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
