import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Footprints, Upload, Clock, Flame, CheckCircle2, AlertCircle, Info, Gauge,
  Play, Pause, Square, MapPin, Activity, ShieldAlert, Smartphone, Target
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SimpleBarChart } from '../components/SimpleCharts';
import {
  calculateWalkingCaloriesClient,
  formatWalkDuration
} from '../utils/walkingEngine';
import {
  AccelerometerStepDetector,
  GpsWalkingTracker,
  getWalkingPlatformCapabilities,
  requestMotionSensorPermission,
  fetchNativeHealthStepsToday,
  saveWalkBackup,
  loadWalkBackup
} from '../utils/walkingSensors';

export default function WalkingTracker() {
  const { user, profile, metrics } = useAuth();
  const userIdKey = user?.id || 'local-athlete';
  const weightKg = Number(profile?.currentWeightKg || 70);
  const todayStr = new Date().toISOString().split('T')[0];

  const [activities, setActivities] = useState([]);
  const [walkSessionsHistory, setWalkSessionsHistory] = useState([]);
  const [todaySummary, setTodaySummary] = useState(null);
  const [reportView, setReportView] = useState('weekly'); // 'daily' | 'weekly' | 'monthly'
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  // Live Walking Session State
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [sessionStatus, setSessionStatus] = useState('idle'); // 'idle' | 'active' | 'paused'
  const [sessionSteps, setSessionSteps] = useState(0);
  const [sessionDistanceKm, setSessionDistanceKm] = useState(0);
  const [sessionDurationSec, setSessionDurationSec] = useState(0);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = useState(null);
  const [gpsNotice, setGpsNotice] = useState('');
  const [motionNotice, setMotionNotice] = useState('');
  const [motionActive, setMotionActive] = useState(false);
  const [vehicleWarnings, setVehicleWarnings] = useState(0);
  const [coordsCount, setCoordsCount] = useState(0);
  const [goalInput, setGoalInput] = useState(8000);
  const [savingGoal, setSavingGoal] = useState(false);

  const [form, setForm] = useState({
    activityDate: todayStr,
    steps: '',
    distanceKm: '',
    durationMin: '',
    dailyStepGoal: 8000,
    notes: ''
  });

  const capabilities = useMemo(() => getWalkingPlatformCapabilities(), []);

  // Refs for clean timers, sensors, and background/foreground transitions
  const gpsRef = useRef(null);
  const stepDetectorRef = useRef(null);
  const timerRef = useRef(null);
  const syncTimerRef = useRef(null);
  const lastTickMsRef = useRef(Date.now());
  const latestSessionRef = useRef({});

  latestSessionRef.current = {
    activeSessionId,
    sessionStatus,
    sessionSteps,
    sessionDistanceKm,
    sessionDurationSec,
    currentSpeedKmh,
    coordsCount,
    vehicleWarnings
  };

  const loadAllWalkingData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [todayRes, historyRes] = await Promise.all([
        api.getWalkingToday(todayStr),
        api.getWalkingHistory()
      ]);

      setTodaySummary(todayRes);
      setActivities(historyRes.dailyHistory || []);
      setWalkSessionsHistory(historyRes.sessions || []);

      const goalVal = Number(todayRes?.todayActivity?.dailyStepGoal || 8000);
      setGoalInput(goalVal);
      setForm(prev => ({ ...prev, dailyStepGoal: goalVal }));

      // Recover active or paused session seamlessly across reloads / app reopens
      const serverActive = todayRes?.activeSession;
      const localBackup = loadWalkBackup(userIdKey);

      if (serverActive) {
        const useBackup = localBackup && localBackup.activeSessionId === serverActive.id;
        setActiveSessionId(serverActive.id);
        setSessionStatus(serverActive.status);
        setSessionSteps(Math.max(serverActive.steps || 0, useBackup ? (localBackup.sessionSteps || 0) : 0));
        setSessionDistanceKm(Math.max(serverActive.distanceKm || 0, useBackup ? (localBackup.sessionDistanceKm || 0) : 0));
        setSessionDurationSec(Math.max(serverActive.durationSec || 0, useBackup ? (localBackup.sessionDurationSec || 0) : 0));
        setCurrentSpeedKmh(serverActive.currentSpeedKmh || 0);
        setCoordsCount(Math.max(serverActive.coordinatesCount || 0, useBackup ? (localBackup.coordsCount || 0) : 0));
        setVehicleWarnings(Math.max(serverActive.vehicleWarnings || 0, useBackup ? (localBackup.vehicleWarnings || 0) : 0));
      } else if (localBackup && localBackup.activeSessionId) {
        saveWalkBackup(userIdKey, null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load walking tracker data.');
    } finally {
      setLoading(false);
    }
  }, [todayStr, userIdKey]);

  useEffect(() => {
    loadAllWalkingData();
  }, [loadAllWalkingData]);

  // Persist throttled snapshot locally + handle pagehide / background transitions
  const pushBackendSync = useCallback(async (force = false) => {
    const snap = latestSessionRef.current;
    if (!snap.activeSessionId || snap.sessionStatus === 'idle') return;
    saveWalkBackup(userIdKey, snap);
    if (!force && snap.sessionStatus !== 'active') return;
    try {
      const res = await api.updateWalkingSession(snap.activeSessionId, {
        steps: snap.sessionSteps,
        distanceKm: Number(snap.sessionDistanceKm.toFixed(3)),
        durationSec: snap.sessionDurationSec,
        currentSpeedKmh: snap.currentSpeedKmh,
        coordinatesCount: snap.coordsCount,
        vehicleWarnings: snap.vehicleWarnings
      });
      if (res?.todayActivity) {
        setTodaySummary(prev => (prev ? { ...prev, todayActivity: res.todayActivity } : prev));
      }
    } catch {}
  }, [userIdKey]);

  // Attach/detach sensors whenever sessionStatus === 'active'
  const startSensors = useCallback(async () => {
    // 1. Start GPS watcher
    if (!gpsRef.current) {
      gpsRef.current = new GpsWalkingTracker({
        onAccuracyUpdate: (acc) => setGpsAccuracyMeters(acc),
        onSegment: ({ deltaKm, speedKmh }) => {
          setSessionDistanceKm(prev => Math.round((prev + deltaKm) * 1000) / 1000);
          setCurrentSpeedKmh(speedKmh);
          setCoordsCount(prev => prev + 1);
          setGpsNotice('');
        },
        onVehicleWarning: (detectedSpeed) => {
          setVehicleWarnings(prev => prev + 1);
          setCurrentSpeedKmh(0);
          setGpsNotice(`High speed (${detectedSpeed} km/h > 12 km/h) filtered out so vehicle travel is not counted as walking.`);
        },
        onError: (msg) => {
          setGpsNotice(msg);
        }
      });
    }
    gpsRef.current.start();

    // 2. Start Accelerometer step detector (without blocking if motion permission isn't granted yet)
    const perm = await requestMotionSensorPermission();
    if (perm.granted) {
      if (!stepDetectorRef.current) {
        stepDetectorRef.current = new AccelerometerStepDetector((stepDelta) => {
          setSessionSteps(prev => prev + stepDelta);
        });
      }
      stepDetectorRef.current.start();
      setMotionActive(true);
      setMotionNotice('');
    } else {
      setMotionActive(false);
      setMotionNotice(perm.reason || 'Motion step sensor inactive — GPS distance & timer continue running.');
    }
  }, []);

  const stopSensors = useCallback(() => {
    gpsRef.current?.stop();
    stepDetectorRef.current?.stop();
    setMotionActive(false);
    setCurrentSpeedKmh(0);
  }, []);

  // Elapsed wall-clock-accurate duration timer + 15s throttled server sync
  useEffect(() => {
    if (sessionStatus !== 'active') {
      clearInterval(timerRef.current);
      clearInterval(syncTimerRef.current);
      if (activeSessionId) {
        saveWalkBackup(userIdKey, latestSessionRef.current);
      }
      return undefined;
    }

    startSensors();
    lastTickMsRef.current = Date.now();

    timerRef.current = setInterval(() => {
      const now = Date.now();
      const elapsedSec = Math.max(1, Math.round((now - lastTickMsRef.current) / 1000));
      lastTickMsRef.current = now;
      setSessionDurationSec(prev => prev + elapsedSec);
      saveWalkBackup(userIdKey, latestSessionRef.current);
    }, 1000);

    syncTimerRef.current = setInterval(() => {
      pushBackendSync(true);
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        pushBackendSync(true);
      } else {
        const now = Date.now();
        const bgSec = Math.max(0, Math.round((now - lastTickMsRef.current) / 1000));
        if (bgSec > 1) {
          setSessionDurationSec(prev => prev + bgSec);
        }
        lastTickMsRef.current = now;
      }
    };

    const handlePageHide = () => {
      saveWalkBackup(userIdKey, latestSessionRef.current);
      pushBackendSync(true);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(timerRef.current);
      clearInterval(syncTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      stopSensors();
    };
  }, [sessionStatus, activeSessionId, userIdKey, startSensors, stopSensors, pushBackendSync]);

  // Live session actions
  const handleStartWalking = async () => {
    setError('');
    setStatusMsg('');
    setGpsNotice('');
    try {
      const res = await api.startWalkingSession({
        activityDate: todayStr,
        source: 'gps_sensor',
        activityType: 'walking'
      });
      const sess = res.session;
      setActiveSessionId(sess.id);
      setSessionSteps(0);
      setSessionDistanceKm(0);
      setSessionDurationSec(0);
      setCurrentSpeedKmh(0);
      setCoordsCount(0);
      setVehicleWarnings(0);
      setSessionStatus('active');
      saveWalkBackup(userIdKey, { activeSessionId: sess.id, sessionStatus: 'active', sessionSteps: 0, sessionDistanceKm: 0, sessionDurationSec: 0 });
      setStatusMsg('Walking session started! Motion sensor & GPS filtering active.');
    } catch (err) {
      if (err.status === 409) {
        await loadAllWalkingData();
        setStatusMsg('Recovered your active walking session.');
      } else {
        setError(err.message || 'Could not start walking session.');
      }
    }
  };

  const handlePauseWalking = async () => {
    if (!activeSessionId) return;
    setError('');
    stopSensors();
    try {
      const snap = latestSessionRef.current;
      const res = await api.pauseWalkingSession(activeSessionId, {
        steps: snap.sessionSteps,
        distanceKm: Number(snap.sessionDistanceKm.toFixed(3)),
        durationSec: snap.sessionDurationSec,
        currentSpeedKmh: 0,
        coordinatesCount: snap.coordsCount,
        vehicleWarnings: snap.vehicleWarnings
      });
      setSessionStatus('paused');
      if (res?.todayActivity) {
        setTodaySummary(prev => (prev ? { ...prev, todayActivity: res.todayActivity } : prev));
      }
      setStatusMsg('Walking session paused. Your steps and GPS distance are saved.');
    } catch (err) {
      setError(err.message || 'Could not pause walking session.');
    }
  };

  const handleResumeWalking = async () => {
    if (!activeSessionId) return;
    setError('');
    try {
      await api.resumeWalkingSession(activeSessionId);
      setSessionStatus('active');
      setStatusMsg('Walking session resumed!');
    } catch (err) {
      setError(err.message || 'Could not resume walking session.');
    }
  };

  const handleStopWalking = async () => {
    if (!activeSessionId) return;
    setError('');
    stopSensors();
    try {
      const snap = latestSessionRef.current;
      await api.stopWalkingSession(activeSessionId, {
        steps: snap.sessionSteps,
        distanceKm: Number(snap.sessionDistanceKm.toFixed(3)),
        durationSec: snap.sessionDurationSec,
        currentSpeedKmh: 0,
        coordinatesCount: snap.coordsCount,
        vehicleWarnings: snap.vehicleWarnings
      });
      saveWalkBackup(userIdKey, null);
      setActiveSessionId(null);
      setSessionStatus('idle');
      setSessionSteps(0);
      setSessionDistanceKm(0);
      setSessionDurationSec(0);
      setCurrentSpeedKmh(0);
      await loadAllWalkingData();
      setStatusMsg('Walking session completed and saved to your daily & historical activity logs!');
    } catch (err) {
      setError(err.message || 'Could not stop walking session.');
    }
  };

  const handleEnableMotionPermission = async () => {
    const res = await requestMotionSensorPermission();
    if (res.granted) {
      if (sessionStatus === 'active' && !stepDetectorRef.current) {
        stepDetectorRef.current = new AccelerometerStepDetector((d) => setSessionSteps(p => p + d));
        stepDetectorRef.current.start();
      }
      setMotionActive(true);
      setMotionNotice('');
      setStatusMsg('Device motion step counter enabled!');
    } else {
      setMotionNotice(res.reason || 'Motion sensor permission denied.');
    }
  };

  const handleNativeHealthSync = async () => {
    const res = await fetchNativeHealthStepsToday();
    if (res.supported && res.steps > 0) {
      await api.saveActivity({
        activityDate: todayStr,
        steps: res.steps,
        dailyStepGoal: goalInput,
        source: 'health_import',
        notes: `Synced from ${res.source}`
      });
      await loadAllWalkingData();
      setStatusMsg(`Synced ${res.steps.toLocaleString()} steps from ${res.source}.`);
    } else {
      setError(res.error || 'Native Health Connect / Apple HealthKit bridge is not available in this browser.');
    }
  };

  const handleGoalSave = async (e) => {
    e.preventDefault();
    setSavingGoal(true);
    setError('');
    try {
      const res = await api.updateWalkingGoal(Number(goalInput || 8000), todayStr);
      setTodaySummary(prev => (prev ? { ...prev, todayActivity: res.todayActivity } : prev));
      setForm(prev => ({ ...prev, dailyStepGoal: res.dailyStepGoal }));
      await loadAllWalkingData();
      setStatusMsg(`Daily step goal updated to ${Number(res.dailyStepGoal).toLocaleString()} steps.`);
    } catch (err) {
      setError(err.message || 'Could not update step goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  // Existing Manual Save + Import handlers preserved cleanly
  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      await api.saveActivity({
        activityDate: form.activityDate,
        steps: Number(form.steps || 0),
        distanceKm: form.distanceKm !== '' ? Number(form.distanceKm) : null,
        durationMin: form.durationMin !== '' ? Number(form.durationMin) : null,
        dailyStepGoal: Number(form.dailyStepGoal || 8000),
        source: 'manual',
        notes: form.notes
      });
      await loadAllWalkingData();
      setStatusMsg('Walking & activity entry saved!');
      setForm(prev => ({ ...prev, steps: '', distanceKm: '', durationMin: '', notes: '' }));
    } catch (err) {
      setError(err.message || 'Could not save activity entry.');
    }
  };

  const handleHealthFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setStatusMsg('');
    try {
      const text = await file.text();
      let importedCount = 0;
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of list.slice(0, 30)) {
          if (item.steps != null) {
            await api.saveActivity({
              activityDate: item.date || item.activityDate || todayStr,
              steps: Number(item.steps),
              distanceKm: item.distanceKm ?? null,
              durationMin: item.durationMin ?? null,
              source: 'health_import'
            });
            importedCount++;
          }
        }
      } else {
        const lines = text.split(/\r?\n/).filter(Boolean);
        for (const line of lines.slice(0, 31)) {
          const [dateCol, stepsCol] = line.split(',').map(s => s.trim());
          if (/^\d{4}-\d{2}-\d{2}$/.test(dateCol) && !Number.isNaN(Number(stepsCol))) {
            await api.saveActivity({
              activityDate: dateCol,
              steps: Number(stepsCol),
              source: 'health_import'
            });
            importedCount++;
          }
        }
      }
      if (importedCount === 0) {
        setError('No valid step records found. Expected JSON ([{date, steps}]) or CSV (YYYY-MM-DD,steps).');
      } else {
        await loadAllWalkingData();
        setStatusMsg(`Imported ${importedCount} day(s) of supported health step data.`);
      }
    } catch {
      setError('Could not parse health export file.');
    }
  };

  // Live computed telemetry
  const sessionAvgSpeedKmh = sessionDurationSec > 0 && sessionDistanceKm > 0
    ? Math.min(12, Math.round((sessionDistanceKm / (sessionDurationSec / 3600)) * 10) / 10)
    : 0;

  const liveCalorieData = useMemo(() => {
    return calculateWalkingCaloriesClient({
      weightKg,
      speedKmh: sessionAvgSpeedKmh || currentSpeedKmh,
      durationSec: sessionDurationSec,
      steps: sessionSteps,
      distanceKm: sessionDistanceKm
    });
  }, [weightKg, sessionAvgSpeedKmh, currentSpeedKmh, sessionDurationSec, sessionSteps, sessionDistanceKm]);

  const chartBars = useMemo(() => {
    const sorted = [...activities].sort((a, b) => a.activityDate.localeCompare(b.activityDate));
    if (reportView === 'daily') {
      return sorted.slice(-10).map(a => ({ label: a.activityDate.slice(5), steps: a.steps }));
    }
    if (reportView === 'weekly') {
      const map = {};
      activities.forEach(a => { map[a.activityDate] = a.steps; });
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = d.toISOString().split('T')[0];
        out.push({ label: d.toLocaleDateString('en-US', { weekday: 'short' }), steps: map[iso] || 0 });
      }
      return out;
    }
    const byMonth = {};
    sorted.forEach(a => {
      const m = a.activityDate.slice(0, 7);
      byMonth[m] = (byMonth[m] || 0) + Number(a.steps || 0);
    });
    return Object.entries(byMonth).map(([m, steps]) => ({ label: m, steps }));
  }, [activities, reportView]);

  const todayEntry = todaySummary?.todayActivity || activities.find(a => a.activityDate === todayStr);
  const displayTodaySteps = Number(todayEntry?.steps || 0) + (sessionStatus !== 'idle' && !activeSessionId ? sessionSteps : 0);
  const displayGoal = Number(todayEntry?.dailyStepGoal || goalInput || 8000);
  const goalPct = Math.min(100, Math.round((displayTodaySteps / Math.max(1, displayGoal)) * 100));

  const weeklySteps = activities
    .filter(a => (Date.now() - new Date(a.activityDate).getTime()) <= 7 * 86400000)
    .reduce((s, a) => s + Number(a.steps || 0), 0);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97706] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Daily Steps, GPS &amp; MET Calorie Burn
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Walking Tracker &amp; Calorie Burn Monitoring
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              Live accelerometer step counting, GPS distance &amp; speed tracking with vehicle filtering, MET-based active calorie calculation, and daily/weekly/monthly reports.
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl glass-dark text-right shrink-0">
            <span className="text-[10px] uppercase font-bold text-[#94A3B8] block">Today’s Total Steps</span>
            <span className="text-2xl font-black text-white">
              {displayTodaySteps.toLocaleString()}
            </span>
            <span className="text-[11px] text-[#FCD34D] block">
              {goalPct}% of {displayGoal.toLocaleString()} goal • 7d: {weeklySteps.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Honest Device Sensor & Platform Disclosure */}
      <div className="p-4 rounded-2xl bg-[#EEF2F9] border border-[#CBD5E1] text-xs text-[#172554] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
          <div>
            <strong>Sensor &amp; Platform Notice:</strong> Live step counting &amp; GPS work while this page is active in the foreground. Standard web browsers cannot read background hardware pedometers when closed;{' '}
            {capabilities.hasNativeHealthBridge
              ? `${capabilities.nativeBridgeName} native bridge is available for step sync.`
              : 'when running on Android Health Connect / Apple HealthKit native wrappers it syncs directly, or you can import exported CSV/JSON step logs below.'}
          </div>
        </div>
        {capabilities.hasNativeHealthBridge && (
          <button
            type="button"
            onClick={handleNativeHealthSync}
            className="px-3.5 py-2 rounded-full bg-[#6D28D9] text-white text-[11px] font-extrabold shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Sync {capabilities.nativeBridgeName}</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* LIVE WALKING SESSION & MET CALORIE MONITOR */}
      <div className="calm-card p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Activity className="w-5 h-5 text-[#38BDF8]" />
              <h2 className="text-lg font-black text-[#172554]">Live Walking Session Tracker</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                sessionStatus === 'active'
                  ? 'bg-[#DCFCE7] text-[#16A34A]'
                  : sessionStatus === 'paused'
                    ? 'bg-[#FEF3C7] text-[#D97706]'
                    : 'bg-[#F1F5F9] text-[#475569]'
              }`}>
                {sessionStatus === 'active' ? 'Tracking Live' : sessionStatus === 'paused' ? 'Paused' : 'Ready to Start'}
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Calories = MET ({liveCalorieData.metValue}) × 3.5 × {weightKg} kg × Duration (min) / 200 •{' '}
              <strong className="text-[#475569]">Active Burn Only</strong> (separate from your ~{metrics?.tdee || 2000} kcal daily TDEE).
            </p>
          </div>

          {/* Start / Pause / Resume / Stop Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {sessionStatus === 'idle' && (
              <button
                type="button"
                onClick={handleStartWalking}
                className="px-6 py-3 rounded-full btn-shimmer text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Walking</span>
              </button>
            )}

            {sessionStatus === 'active' && (
              <button
                type="button"
                onClick={handlePauseWalking}
                className="px-5 py-2.5 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-[#D97706] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
            )}

            {sessionStatus === 'paused' && (
              <button
                type="button"
                onClick={handleResumeWalking}
                className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Resume</span>
              </button>
            )}

            {sessionStatus !== 'idle' && (
              <button
                type="button"
                onClick={handleStopWalking}
                className="px-5 py-2.5 rounded-full bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop &amp; Save</span>
              </button>
            )}

            {capabilities.hasDeviceMotion && !motionActive && (
              <button
                type="button"
                onClick={handleEnableMotionPermission}
                className="px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#172554] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Footprints className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Enable Motion Step Sensor</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
            <span className="text-[10px] font-bold uppercase text-[#64748B] block">Session Steps</span>
            <span className="text-2xl font-black text-[#172554] mt-0.5 block tabular-nums">
              {sessionSteps.toLocaleString()}
            </span>
            <span className="text-[11px] text-[#475569]">
              {motionActive ? 'Accelerometer ON' : 'Tap Enable / GPS'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD]">
            <span className="text-[10px] font-bold uppercase text-[#0284C7] flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Distance
            </span>
            <span className="text-2xl font-black text-[#172554] mt-0.5 block tabular-nums">
              {sessionDistanceKm.toFixed(2)} <span className="text-xs font-semibold">km</span>
            </span>
            <span className="text-[11px] text-[#475569]">
              {gpsAccuracyMeters ? `GPS ±${gpsAccuracyMeters}m` : 'GPS standby'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
            <span className="text-[10px] font-bold uppercase text-[#64748B] flex items-center gap-1">
              <Clock className="w-3 h-3" /> Duration
            </span>
            <span className="text-2xl font-black text-[#172554] mt-0.5 block tabular-nums">
              {formatWalkDuration(sessionDurationSec)}
            </span>
            <span className="text-[11px] text-[#475569]">Active walk timer</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
            <span className="text-[10px] font-bold uppercase text-[#64748B] flex items-center gap-1">
              <Gauge className="w-3 h-3" /> Current Speed
            </span>
            <span className="text-2xl font-black text-[#172554] mt-0.5 block tabular-nums">
              {currentSpeedKmh.toFixed(1)} <span className="text-xs font-semibold">km/h</span>
            </span>
            <span className="text-[11px] text-[#475569]">Max walk cap 12 km/h</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
            <span className="text-[10px] font-bold uppercase text-[#64748B] block">Avg Speed</span>
            <span className="text-2xl font-black text-[#172554] mt-0.5 block tabular-nums">
              {sessionAvgSpeedKmh.toFixed(1)} <span className="text-xs font-semibold">km/h</span>
            </span>
            <span className="text-[11px] text-[#475569]">{liveCalorieData.intensityLabel}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA]">
            <span className="text-[10px] font-bold uppercase text-[#D97706] flex items-center gap-1">
              <Flame className="w-3 h-3" /> Active Calories
            </span>
            <span className="text-2xl font-black text-[#172554] mt-0.5 block tabular-nums">
              {liveCalorieData.caloriesBurned} <span className="text-xs font-semibold">kcal</span>
            </span>
            <span className="text-[11px] text-[#475569]">{liveCalorieData.metValue} MET • {weightKg} kg</span>
          </div>
        </div>

        {/* Sensor / GPS / Vehicle Notices */}
        {(gpsNotice || motionNotice || vehicleWarnings > 0) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {gpsNotice && (
              <div className="px-3.5 py-2 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#D97706] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{gpsNotice}</span>
              </div>
            )}
            {motionNotice && (
              <div className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-[#475569] flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>{motionNotice}</span>
              </div>
            )}
          </div>
        )}

        {/* Daily Step Goal Progress & Quick Goal Editor */}
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#172554] flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#16A34A]" />
                <span>Daily Step Goal Progress</span>
              </span>
              <span className="font-extrabold text-[#16A34A]">
                {displayTodaySteps.toLocaleString()} / {displayGoal.toLocaleString()} steps ({goalPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden border border-[#DCE3F0]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0EA5E9] via-[#14B8A6] to-[#F59E0B] transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-4 text-[11px] text-[#64748B]">
              <span>Today Distance: <strong className="text-[#172554]">{Number(todayEntry?.distanceKm || 0).toFixed(2)} km</strong></span>
              <span>Today Duration: <strong className="text-[#172554]">{Number(todayEntry?.durationMin || 0)} min</strong></span>
              <span>Today Active Calories: <strong className="text-[#D97706]">{Math.round(Number(todayEntry?.caloriesEst || 0))} kcal</strong></span>
              <span>Today Avg Speed: <strong className="text-[#172554]">{Number(todayEntry?.avgSpeedKmh || 0).toFixed(1)} km/h</strong></span>
            </div>
          </div>

          <form onSubmit={handleGoalSave} className="flex items-center gap-2 shrink-0 text-xs">
            <input
              type="number"
              min="1000"
              max="50000"
              step="500"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="w-28 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              aria-label="Daily step goal"
            />
            <button
              type="submit"
              disabled={savingGoal}
              className="px-4 py-2 rounded-full bg-[#172554] text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {savingGoal ? 'Saving...' : 'Update Goal'}
            </button>
          </form>
        </div>
      </div>

      {/* Existing Manual Entry Form + Historical Charts & Activity Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Entry Form + File Import */}
        <form onSubmit={handleSave} className="lg:col-span-5 calm-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#172554] flex items-center gap-2">
              <Footprints className="w-5 h-5 text-[#D97706]" />
              <span>Log Walking Activity</span>
            </h2>
            <label className="px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] hover:border-[#6D28D9] text-[11px] font-bold text-[#172554] cursor-pointer inline-flex items-center gap-1">
              <Upload className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Import CSV/JSON</span>
              <input type="file" accept=".json,.csv,.txt" onChange={handleHealthFileImport} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Date</label>
              <input
                type="date"
                required
                value={form.activityDate}
                onChange={(e) => setForm({ ...form, activityDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Steps</label>
              <input
                type="number"
                min="0"
                max="100000"
                required
                placeholder="8500"
                value={form.steps}
                onChange={(e) => setForm({ ...form, steps: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Distance (km, auto if blank)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Auto from steps"
                value={form.distanceKm}
                onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Duration (min, auto if blank)</label>
              <input
                type="number"
                min="0"
                placeholder="Auto from steps"
                value={form.durationMin}
                onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#475569] mb-1">Daily Step Goal</label>
              <input
                type="number"
                min="1000"
                max="50000"
                step="500"
                value={form.dailyStepGoal}
                onChange={(e) => setForm({ ...form, dailyStepGoal: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#475569] mb-1">Notes (opt)</label>
              <input
                type="text"
                placeholder="Evening walk"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]"
              />
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold">
            Save Activity
          </button>
        </form>

        {/* Chart & Metrics */}
        <div className="lg:col-span-7 space-y-5">
          <div className="calm-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-black text-[#172554]">Activity Reports ({reportView})</h2>
              <div className="flex gap-1 bg-[#F1F5F9] p-1 rounded-full">
                {['daily', 'weekly', 'monthly'].map(mode => (
                  <button
                    key={mode}
                    onClick={() => setReportView(mode)}
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                      reportView === mode ? 'bg-[#D97706] text-white' : 'text-[#475569]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <SimpleBarChart
              bars={chartBars}
              valueKey="steps"
              labelKey="label"
              color="#D97706"
              goalValue={form.dailyStepGoal}
              emptyMessage="Log daily steps to view your daily, weekly, and monthly walking activity."
            />
          </div>

          {/* Walking Sessions History */}
          {walkSessionsHistory.length > 0 && (
            <div className="calm-card p-6">
              <h3 className="text-sm font-black text-[#172554] mb-3">Recorded Walking Sessions</h3>
              <div className="space-y-2">
                {walkSessionsHistory.slice(0, 8).map(s => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#475569] mr-2">{s.activityDate}</span>
                      <strong className="text-[#172554]">{Number(s.steps || 0).toLocaleString()} steps</strong>
                      <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        s.status === 'completed' ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#FEF3C7] text-[#D97706]'
                      }`}>
                        {s.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[#475569]">
                      <span>{Number(s.distanceKm || 0).toFixed(2)} km</span>
                      <span>{formatWalkDuration(s.durationSec || 0)}</span>
                      <span>{Number(s.avgSpeedKmh || 0).toFixed(1)} km/h</span>
                      <span className="inline-flex items-center gap-1 text-[#D97706] font-bold">
                        <Flame className="w-3 h-3" /> {s.caloriesBurned} kcal
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Daily Activity History List */}
          <div className="calm-card p-6">
            <h3 className="text-sm font-black text-[#172554] mb-3">Daily Walking Summaries</h3>
            {loading ? (
              <p className="text-xs text-[#64748B]">Loading activity...</p>
            ) : activities.length === 0 ? (
              <p className="text-xs text-[#64748B]">No walking sessions recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {activities.slice(0, 10).map(a => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#475569] mr-2">{a.activityDate}</span>
                      <strong className="text-[#172554]">{Number(a.steps).toLocaleString()} steps</strong>
                      <span className="text-[#64748B] ml-2">({a.source})</span>
                    </div>
                    <div className="flex items-center gap-3 text-[#475569]">
                      <span>{Number(a.distanceKm || 0).toFixed(2)} km</span>
                      <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {a.durationMin}m</span>
                      {a.avgSpeedKmh > 0 && (
                        <span>{Number(a.avgSpeedKmh).toFixed(1)} km/h</span>
                      )}
                      {a.paceMinPerKm && (
                        <span className="inline-flex items-center gap-1"><Gauge className="w-3 h-3" /> {a.paceMinPerKm} min/km</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[#B91C1C] font-bold">
                        <Flame className="w-3 h-3" /> ~{a.caloriesEst} kcal active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
