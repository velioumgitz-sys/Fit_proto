import React, { useState, useEffect, useRef } from 'react';
import {
  Play, Pause, CheckCircle2, SkipForward, ArrowLeftRight, Plus,
  Timer, Trophy, Camera, AlertTriangle, X, Flag, Trash2, Video
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { toGuidanceExercise } from '../utils/exerciseGuidance';

export default function ActiveWorkout({ initialPlanDay, initialSingleExercise, onLaunchCameraExercise, onNavigate }) {
  useAuth();
  const [sessionId, setSessionId] = useState(null);
  const [workoutTitle, setWorkoutTitle] = useState('Active Workout Session');
  const [exercises, setExercises] = useState([]);
  const [allExercises, setAllExercises] = useState([]);
  const [recordsMap, setRecordsMap] = useState({});
  const [prevPerfMap, setPrevPerfMap] = useState({});

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemainingSec, setRestRemainingSec] = useState(0);

  const [replaceIdx, setReplaceIdx] = useState(null);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [difficultyFeedback, setDifficultyFeedback] = useState('moderate');
  const [painReported, setPainReported] = useState(false);
  const [notes, setNotes] = useState('');
  const [completionSummary, setCompletionSummary] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const timerRef = useRef(null);
  const restRef = useRef(null);

  // Load initial workout items + previous performance / PR records
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const [exRes, recRes, sessRes, planRes] = await Promise.all([
          api.getExercises({ limit: 100 }),
          api.getRecords(),
          api.getSessions(),
          initialPlanDay ? Promise.resolve({ plan: initialPlanDay.plan }) : api.getActivePlan()
        ]);
        if (!mounted) return;

        const catalog = exRes.items || [];
        setAllExercises(catalog);

        const recMap = {};
        (recRes.records || []).forEach(r => { recMap[r.exercise_id] = r; });
        setRecordsMap(recMap);

        const prevMap = {};
        (sessRes.sessions || []).forEach(s => {
          (s.exercises || []).forEach(el => {
            if (el.status === 'completed' && !prevMap[el.exerciseId]) {
              prevMap[el.exerciseId] = el;
            }
          });
        });
        setPrevPerfMap(prevMap);

        if (initialSingleExercise) {
          setWorkoutTitle(`Quick Session: ${initialSingleExercise.name}`);
          setExercises([buildWorkoutItem(initialSingleExercise)]);
        } else if (initialPlanDay?.day) {
          setWorkoutTitle(`${initialPlanDay.day.dayName}: ${initialPlanDay.day.focus}`);
          setExercises(initialPlanDay.day.exercises.map(ex => buildWorkoutItem(ex, catalog)));
        } else if (planRes.plan?.days?.[0]) {
          const day = planRes.plan.days.find(d => d.exercises.some(e => !e.completed)) || planRes.plan.days[0];
          setWorkoutTitle(`${day.dayName}: ${day.focus}`);
          setExercises(day.exercises.map(ex => buildWorkoutItem(ex, catalog)));
        } else if (catalog.length > 0) {
          setWorkoutTitle('Starter Bodyweight Circuit');
          setExercises(catalog.slice(0, 4).map(ex => buildWorkoutItem(ex, catalog)));
        }
      } catch (err) {
        if (mounted) setError(err.message || 'Failed to load workout session.');
      }
    }
    init();
    return () => { mounted = false; };
  }, [initialPlanDay, initialSingleExercise]);

  // Workout elapsed timer
  useEffect(() => {
    if (isRunning && !isPaused) {
      timerRef.current = setInterval(() => setElapsedSec(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, isPaused]);

  // Rest countdown timer
  useEffect(() => {
    if (restRemainingSec > 0 && !isPaused) {
      restRef.current = setInterval(() => {
        setRestRemainingSec(s => (s <= 1 ? 0 : s - 1));
      }, 1000);
    } else {
      clearInterval(restRef.current);
    }
    return () => clearInterval(restRef.current);
  }, [restRemainingSec, isPaused]);

  function buildWorkoutItem(ex, catalog = []) {
    const id = ex.exerciseId || ex.id;
    const found = catalog.find(c => c.id === id);
    const setsCount = Number(ex.sets || found?.sets || 3);
    const defaultReps = parseInt(String(ex.reps || found?.reps || '10'), 10) || 10;
    const sets = Array.from({ length: setsCount }, () => ({
      reps: defaultReps,
      weightKg: 0,
      restSec: Number(ex.restSeconds || found?.restSeconds || 60),
      completed: false
    }));
    return {
      exerciseId: id,
      name: ex.name,
      targetMuscle: ex.targetMuscle || ex.primaryMuscle || found?.primaryMuscle || 'Full Body',
      muscleGroup: ex.muscleGroup || found?.muscleGroup || 'Full body',
      equipment: ex.equipment || (found?.requiredEquipment || ['No equipment']).join(', '),
      targetSets: setsCount,
      targetReps: String(ex.reps || found?.reps || '10 - 12'),
      restSeconds: Number(ex.restSeconds || found?.restSeconds || 60),
      alternatives: ex.alternatives || found?.alternatives || [],
      cameraSupported: Boolean(ex.cameraSupported ?? found?.cameraSupported),
      status: 'pending', // 'pending' | 'completed' | 'skipped'
      replacedFromId: null,
      sets
    };
  }

  const handleStartWorkout = async () => {
    setError('');
    try {
      const res = await api.createSession({
        planId: initialPlanDay?.plan?.id || null,
        dayLabel: initialPlanDay?.day?.dayName || null,
        title: workoutTitle,
        status: 'in_progress',
        exercises
      });
      setSessionId(res.session.id);
      setIsRunning(true);
      setIsPaused(false);
    } catch (err) {
      setError(err.message || 'Could not start workout session.');
    }
  };

  const updateSetField = (exIdx, setIdx, field, value) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      const nextSets = ex.sets.map((st, si) => si === setIdx ? { ...st, [field]: value } : st);
      const anyDone = nextSets.some(s => s.completed);
      const allDone = nextSets.every(s => s.completed);
      return {
        ...ex,
        sets: nextSets,
        status: allDone ? 'completed' : anyDone ? 'in_progress' : ex.status === 'skipped' ? 'skipped' : 'pending'
      };
    }));
  };

  const toggleSetCompleted = (exIdx, setIdx) => {
    const target = exercises[exIdx];
    const currentCompleted = target.sets[setIdx].completed;
    updateSetField(exIdx, setIdx, 'completed', !currentCompleted);
    if (!currentCompleted) {
      setRestRemainingSec(target.sets[setIdx].restSec || target.restSeconds || 60);
    }
  };

  const addSet = (exIdx) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      const last = ex.sets[ex.sets.length - 1] || { reps: 10, weightKg: 0, restSec: ex.restSeconds };
      return { ...ex, sets: [...ex.sets, { ...last, completed: false }] };
    }));
  };

  const removeSet = (exIdx, setIdx) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx || ex.sets.length <= 1) return ex;
      return { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) };
    }));
  };

  const markExerciseStatus = (exIdx, status) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex;
      const nextSets = status === 'completed'
        ? ex.sets.map(s => ({ ...s, completed: true }))
        : ex.sets;
      return { ...ex, status, sets: nextSets };
    }));
  };

  const handleReplaceExercise = (newEx) => {
    if (replaceIdx === null) return;
    setExercises(prev => prev.map((ex, i) => {
      if (i !== replaceIdx) return ex;
      const fresh = buildWorkoutItem(newEx, allExercises);
      return { ...fresh, replacedFromId: ex.exerciseId };
    }));
    setReplaceIdx(null);
  };

  const handleFinishWorkout = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      let activeSid = sessionId;
      if (!activeSid) {
        const created = await api.createSession({
          planId: initialPlanDay?.plan?.id || null,
          dayLabel: initialPlanDay?.day?.dayName || null,
          title: workoutTitle,
          status: 'in_progress',
          exercises
        });
        activeSid = created.session.id;
        setSessionId(activeSid);
      }

      const normalizedExercises = exercises.map(ex => {
        const completedSets = ex.sets.filter(s => s.completed);
        return {
          ...ex,
          status: ex.status === 'skipped' ? 'skipped' : completedSets.length > 0 ? 'completed' : 'skipped',
          sets: completedSets
        };
      });

      const res = await api.completeSession(activeSid, {
        durationSec: elapsedSec,
        difficultyFeedback,
        painReported,
        notes,
        exercises: normalizedExercises
      });

      setIsRunning(false);
      setFinishModalOpen(false);
      setCompletionSummary(res);
    } catch (err) {
      setError(err.message || 'Could not complete workout session.');
    } finally {
      setSaving(false);
    }
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const replacementList = replaceIdx !== null
    ? (() => {
        const target = exercises[replaceIdx];
        const altIds = target?.alternatives || [];
        const alts = allExercises.filter(e => altIds.includes(e.id));
        const sameGroup = allExercises.filter(e => e.muscleGroup === target?.muscleGroup && e.id !== target?.exerciseId && !altIds.includes(e.id));
        return [...alts, ...sameGroup].slice(0, 8);
      })()
    : [];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in space-y-6">

      {/* Top Workout Control Bar */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FCD34D]">
              Interactive Daily Workout Tracker
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white mt-0.5">{workoutTitle}</h1>
            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-white">
                <Timer className="w-4 h-4 text-[#FCD34D]" /> Elapsed: {formatTimer(elapsedSec)}
              </span>
              {restRemainingSec > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#D97706] text-white font-black animate-pulse inline-flex items-center gap-1.5">
                  Rest Timer: {formatTimer(restRemainingSec)}
                  <button onClick={() => setRestRemainingSec(0)} className="underline ml-1 text-[10px]">Skip</button>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isRunning ? (
              <button
                onClick={handleStartWorkout}
                className="px-6 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Workout</span>
              </button>
            ) : (
              <button
                onClick={() => setIsPaused(!isPaused)}
                className="px-5 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}

            <button
              onClick={() => setFinishModalOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Finish Workout</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Completion & Safe Progressive Overload Summary */}
      {completionSummary && (
        <div className="calm-card p-6 border-2 border-[#16A34A] space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-[10px] font-black uppercase text-[#16A34A]">Workout Saved to Database</span>
              <h2 className="text-xl font-black text-[#172554]">Session Complete!</h2>
              <p className="text-xs text-[#475569]">
                {completionSummary.session.totalReps} total reps • {completionSummary.session.totalVolumeKg} kg volume • {formatTimer(completionSummary.session.durationSec)}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => onNavigate('reports')} className="px-4 py-2 rounded-full bg-[#6D28D9] text-white text-xs font-bold">
                View Daily Report
              </button>
              <button onClick={() => onNavigate('dashboard')} className="px-4 py-2 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#172554]">
                Back to Dashboard
              </button>
            </div>
          </div>

          {completionSummary.overloadGuidance?.length > 0 && (
            <div className="pt-3 border-t border-[#E2E8F0]">
              <h3 className="text-xs font-extrabold uppercase text-[#64748B] mb-2">
                Progressive Overload & Safety Feedback
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {completionSummary.overloadGuidance.map((g, i) => (
                  <div key={i} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0]">
                    <strong className="text-[#172554] block">{g.exerciseName}</strong>
                    <span className="text-[#475569]">{g.recommendation}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Exercise Cards */}
      <div className="space-y-5">
        {exercises.map((ex, exIdx) => {
          const pr = recordsMap[ex.exerciseId];
          const prev = prevPerfMap[ex.exerciseId];
          const guidanceEx = toGuidanceExercise(ex);

          return (
            <div
              key={`${ex.exerciseId}-${exIdx}`}
              className={`calm-card p-5 transition-opacity ${ex.status === 'skipped' ? 'opacity-55' : ''}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-6 h-6 rounded-full bg-[#172554] text-white text-xs font-black flex items-center justify-center">
                      {exIdx + 1}
                    </span>
                    <h3 className="text-lg font-black text-[#172554]">{ex.name}</h3>
                    {ex.status === 'completed' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-black">COMPLETED</span>
                    )}
                    {ex.status === 'skipped' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-black">SKIPPED</span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    {ex.targetMuscle} • Target {ex.targetSets} × {ex.targetReps} • Rest {ex.restSeconds}s
                  </p>
                  <div className="flex flex-wrap gap-3 mt-1 text-[11px] font-semibold">
                    {pr && (
                      <span className="text-[#D97706] inline-flex items-center gap-1">
                        <Trophy className="w-3 h-3" /> PR: {pr.best_weight_kg > 0 ? `${pr.best_weight_kg} kg` : `${pr.best_reps} reps`}
                      </span>
                    )}
                    {prev && (
                      <span className="text-[#475569]">
                        Last session: {prev.totalReps} reps {prev.maxWeightKg > 0 ? `• max ${prev.maxWeightKg} kg` : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onLaunchCameraExercise && (
                    <button
                      type="button"
                      onClick={() => onLaunchCameraExercise(guidanceEx)}
                      className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#6D28D9] hover:brightness-110 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" /> Video Guide &amp; AI Coach
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReplaceIdx(exIdx)}
                    className="px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#172554] flex items-center gap-1"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" /> Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => markExerciseStatus(exIdx, ex.status === 'skipped' ? 'pending' : 'skipped')}
                    className="px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#64748B] flex items-center gap-1"
                  >
                    <SkipForward className="w-3.5 h-3.5" /> {ex.status === 'skipped' ? 'Unskip' : 'Skip'}
                  </button>
                  <button
                    type="button"
                    onClick={() => markExerciseStatus(exIdx, 'completed')}
                    className="px-3 py-1.5 rounded-full bg-[#16A34A] text-white text-xs font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                  </button>
                </div>
              </div>

              {/* Sets Table */}
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-12 gap-2 text-[10px] font-extrabold uppercase text-[#64748B] px-2">
                  <div className="col-span-2">Set</div>
                  <div className="col-span-3">Reps</div>
                  <div className="col-span-3">Weight (kg)</div>
                  <div className="col-span-2">Rest (s)</div>
                  <div className="col-span-2 text-right">Done</div>
                </div>

                {ex.sets.map((st, setIdx) => (
                  <div key={setIdx} className={`grid grid-cols-12 gap-2 items-center p-2 rounded-xl border ${st.completed ? 'bg-[#DCFCE7]/40 border-[#BBF7D0]' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}>
                    <div className="col-span-2 flex items-center gap-1.5 text-xs font-black text-[#172554]">
                      <span>#{setIdx + 1}</span>
                      {ex.sets.length > 1 && (
                        <button onClick={() => removeSet(exIdx, setIdx)} className="text-[#94A3B8] hover:text-[#B91C1C]" title="Remove set">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        min="0"
                        max="200"
                        value={st.reps}
                        onChange={(e) => updateSetField(exIdx, setIdx, 'reps', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE3F0] text-xs font-bold text-[#172554]"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        min="0"
                        max="500"
                        step="0.5"
                        value={st.weightKg}
                        onChange={(e) => updateSetField(exIdx, setIdx, 'weightKg', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE3F0] text-xs font-bold text-[#172554]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        max="600"
                        value={st.restSec}
                        onChange={(e) => updateSetField(exIdx, setIdx, 'restSec', Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#DCE3F0] text-xs font-bold text-[#172554]"
                      />
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleSetCompleted(exIdx, setIdx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          st.completed ? 'bg-[#16A34A] text-white' : 'bg-white border border-[#DCE3F0] text-[#172554] hover:border-[#6D28D9]'
                        }`}
                      >
                        {st.completed ? '✓' : 'Log'}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addSet(exIdx)}
                  className="text-xs font-bold text-[#6D28D9] hover:text-[#172554] inline-flex items-center gap-1 pt-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Set
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Replace Exercise Modal */}
      {replaceIdx !== null && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#DCE3F0] shadow-2xl p-6 relative max-h-[80vh] overflow-y-auto">
            <button onClick={() => setReplaceIdx(null)} className="absolute top-4 right-4 p-2 rounded-full bg-[#F4F6FB]">
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-black text-[#172554] mb-3">Choose Alternative Exercise</h3>
            <div className="space-y-2">
              {replacementList.map(cand => (
                <button
                  key={cand.id}
                  onClick={() => handleReplaceExercise(cand)}
                  className="w-full text-left p-3 rounded-xl bg-[#F8FAFC] hover:bg-[#EDE9FE]/50 border border-[#DCE3F0] flex items-center justify-between text-xs"
                >
                  <div>
                    <strong className="text-[#172554] block">{cand.name}</strong>
                    <span className="text-[#64748B]">{cand.primaryMuscle} • {cand.requiredEquipment.join(', ')}</span>
                  </div>
                  <span className="font-bold text-[#6D28D9]">Swap →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Finish Workout & Safety Feedback Modal */}
      {finishModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleFinishWorkout} className="w-full max-w-md bg-white rounded-3xl border border-[#DCE3F0] shadow-2xl p-6 relative space-y-4">
            <button type="button" onClick={() => setFinishModalOpen(false)} className="absolute top-4 right-4 p-2 rounded-full bg-[#F4F6FB]">
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-black text-[#172554]">Finish & Check Recovery</h3>
            <p className="text-xs text-[#475569]">
              We check effort, form, and pain feedback before recommending any weight or volume progression.
            </p>

            <div>
              <label className="block text-xs font-bold text-[#172554] mb-1">Overall Session Difficulty</label>
              <select
                value={difficultyFeedback}
                onChange={(e) => setDifficultyFeedback(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-sm text-[#172554]"
              >
                <option value="easy">Felt Light / Easy (clean form throughout)</option>
                <option value="moderate">Challenging & Controlled (ideal stimulus)</option>
                <option value="too_hard">Too Hard / Form Broke Down</option>
              </select>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEE2E2]/40 border border-[#FECACA] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={painReported}
                onChange={(e) => setPainReported(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-[#172554]">
                <strong>Did you feel any sharp joint or back pain?</strong> (Checking this pauses load increases and adapts recovery guidance.)
              </span>
            </label>

            <div>
              <label className="block text-xs font-bold text-[#172554] mb-1">Session Notes (optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy level, cues that helped, equipment notes..."
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full btn-shimmer text-white text-xs font-extrabold disabled:opacity-60"
            >
              {saving ? 'Saving Workout...' : 'Complete & Save Workout'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
