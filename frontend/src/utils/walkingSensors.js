// Foreground Accelerometer Step Detector, GPS Watcher, Native Health Bridge & Session Persistence

import { evaluateGpsSegment } from './walkingEngine';

const WALK_BACKUP_PREFIX = 'formfit_active_walk_backup_';

export function saveWalkBackup(userId = 'local-athlete', snapshot) {
  try {
    const key = `${WALK_BACKUP_PREFIX}${userId}`;
    if (!snapshot) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ ...snapshot, savedAt: Date.now() }));
  } catch {}
}

export function loadWalkBackup(userId = 'local-athlete') {
  try {
    const raw = localStorage.getItem(`${WALK_BACKUP_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Inspects current platform capabilities honestly:
 * - Browser Web Geolocation API
 * - Browser DeviceMotion Accelerometer
 * - Native Capacitor / Android Health Connect / Apple HealthKit bridges (when running inside native wrapper)
 */
export function getWalkingPlatformCapabilities() {
  if (typeof window === 'undefined') {
    return {
      hasGeolocation: false,
      hasDeviceMotion: false,
      requiresMotionPermissionPrompt: false,
      hasNativeHealthBridge: false,
      nativeBridgeName: null,
      supportsContinuousBackground: false
    };
  }

  const hasGeolocation = 'geolocation' in navigator;
  const hasDeviceMotion = 'DeviceMotionEvent' in window;
  const requiresMotionPermissionPrompt =
    hasDeviceMotion && typeof window.DeviceMotionEvent?.requestPermission === 'function';

  const androidBridge = Boolean(window.AndroidHealthConnect || window.Capacitor?.Plugins?.HealthConnect);
  const iosBridge = Boolean(window.webkit?.messageHandlers?.healthKit || window.Capacitor?.Plugins?.HealthKit);
  const hasNativeHealthBridge = androidBridge || iosBridge;
  const nativeBridgeName = androidBridge ? 'Android Health Connect' : iosBridge ? 'Apple HealthKit' : null;

  return {
    hasGeolocation,
    hasDeviceMotion,
    requiresMotionPermissionPrompt,
    hasNativeHealthBridge,
    nativeBridgeName,
    supportsContinuousBackground: hasNativeHealthBridge
  };
}

/**
 * Requests step data from injected Android Health Connect or Apple HealthKit native wrapper if present.
 */
export async function fetchNativeHealthStepsToday() {
  const caps = getWalkingPlatformCapabilities();
  if (!caps.hasNativeHealthBridge) {
    return { supported: false, steps: 0, source: 'browser' };
  }
  try {
    if (window.AndroidHealthConnect?.getTodaySteps) {
      const steps = Number(await window.AndroidHealthConnect.getTodaySteps()) || 0;
      return { supported: true, steps, source: 'Android Health Connect' };
    }
    if (window.Capacitor?.Plugins?.HealthConnect?.getTodaySteps) {
      const res = await window.Capacitor.Plugins.HealthConnect.getTodaySteps();
      return { supported: true, steps: Number(res?.steps || 0), source: 'Android Health Connect' };
    }
    if (window.Capacitor?.Plugins?.HealthKit?.queryStepsToday) {
      const res = await window.Capacitor.Plugins.HealthKit.queryStepsToday();
      return { supported: true, steps: Number(res?.steps || 0), source: 'Apple HealthKit' };
    }
  } catch (err) {
    return { supported: true, error: err?.message || 'Native health bridge unavailable', steps: 0 };
  }
  return { supported: false, steps: 0, source: 'browser' };
}

/**
 * Requests browser DeviceMotion permission (explicitly needed on iOS 13+ Safari).
 */
export async function requestMotionSensorPermission() {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
    return { granted: false, reason: 'Motion sensor API is unavailable on this device/browser.' };
  }
  if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
    try {
      const res = await window.DeviceMotionEvent.requestPermission();
      if (res === 'granted') return { granted: true };
      return { granted: false, reason: 'Motion & Fitness permission was denied on iOS.' };
    } catch (err) {
      return { granted: false, reason: err?.message || 'Motion permission request failed.' };
    }
  }
  return { granted: true };
}

/**
 * Peak-detecting Accelerometer Step Counter with refractory period & cadence validation:
 * - Removes baseline gravity via exponential moving average
 * - Rejects rapid duplicates (< 300ms refractory)
 * - Rejects one-off hand shakes (requires 2 consecutive rhythmic stride peaks)
 * - Rejects excessive impact spikes (> 18 m/s² drops/bumps)
 */
export class AccelerometerStepDetector {
  constructor(onStepDetected) {
    this.onStepDetected = onStepDetected;
    this.running = false;
    this.emaGravity = 9.81;
    this.smoothedDynamic = 0;
    this.lastPeakMs = 0;
    this.candidatePeaks = 0;
    this.listener = null;
    this.receivedSensorSample = false;
  }

  start() {
    if (this.running || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
    this.running = true;
    this.lastPeakMs = 0;
    this.candidatePeaks = 0;

    this.listener = (event) => {
      if (!this.running) return;
      const acc = event.acceleration && event.acceleration.x != null
        ? event.acceleration
        : event.accelerationIncludingGravity;
      if (!acc) return;

      const x = Number(acc.x || 0);
      const y = Number(acc.y || 0);
      const z = Number(acc.z || 0);
      if (x === 0 && y === 0 && z === 0) return;

      this.receivedSensorSample = true;
      const mag = Math.sqrt(x * x + y * y + z * z);

      // Gravity adaptive filter when linear acceleration isn't isolated
      const usingLinear = Boolean(event.acceleration && event.acceleration.x != null);
      if (!usingLinear) {
        this.emaGravity = 0.9 * this.emaGravity + 0.1 * mag;
      }
      const dynamic = usingLinear ? mag : Math.abs(mag - this.emaGravity);

      // Smooth signal to suppress tiny jitter
      this.smoothedDynamic = 0.72 * this.smoothedDynamic + 0.28 * dynamic;

      const now = Date.now();
      const dt = now - this.lastPeakMs;

      // Stride band: 1.35 to 18.0 m/s² with >= 300ms refractory window (prevents double-count)
      if (this.smoothedDynamic >= 1.35 && this.smoothedDynamic <= 18.0 && dt >= 300) {
        if (dt <= 1800) {
          this.candidatePeaks += 1;
        } else {
          // Reset cadence streak after long pause
          this.candidatePeaks = 1;
        }
        this.lastPeakMs = now;

        // Require at least 2 consecutive rhythmic peaks to filter accidental shakes
        if (this.candidatePeaks >= 2) {
          this.onStepDetected?.(1);
        }
      }
    };

    window.addEventListener('devicemotion', this.listener, { passive: true });
  }

  stop() {
    this.running = false;
    if (this.listener && typeof window !== 'undefined') {
      window.removeEventListener('devicemotion', this.listener);
    }
    this.listener = null;
  }
}

/**
 * Battery-friendly GPS Walking Watcher with accuracy, drift, and vehicle-speed filtering.
 */
export class GpsWalkingTracker {
  constructor({ onSegment, onAccuracyUpdate, onVehicleWarning, onError }) {
    this.onSegment = onSegment;
    this.onAccuracyUpdate = onAccuracyUpdate;
    this.onVehicleWarning = onVehicleWarning;
    this.onError = onError;
    this.watchId = null;
    this.lastAcceptedFix = null;
  }

  start() {
    if (this.watchId !== null) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      this.onError?.('GPS Geolocation is not supported in this browser.');
      return;
    }

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const fix = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          speed: pos.coords.speed,
          timestamp: pos.timestamp || Date.now()
        };
        this.onAccuracyUpdate?.(Math.round(fix.accuracy || 0));

        const check = evaluateGpsSegment(this.lastAcceptedFix, fix);
        if (check.reason === 'anchor') {
          this.lastAcceptedFix = fix;
          return;
        }
        if (check.vehicleDetected) {
          this.onVehicleWarning?.(check.speedKmh);
          // Do not advance anchor on vehicle spike or teleport jump
          return;
        }
        if (check.accepted) {
          this.lastAcceptedFix = fix;
          this.onSegment?.({
            deltaKm: check.deltaKm,
            speedKmh: check.speedKmh,
            accuracy: fix.accuracy
          });
        }
      },
      (err) => {
        const msg =
          err.code === 1
            ? 'GPS location permission denied. You can continue tracking steps or log manually.'
            : err.code === 2
              ? 'GPS signal temporarily unavailable. Waiting for satellite lock...'
              : 'GPS update timed out; retrying when signal returns.';
        this.onError?.(msg, err.code);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 12000
      }
    );
  }

  pause() {
    if (this.watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.lastAcceptedFix = null;
  }

  stop() {
    this.pause();
  }
}
