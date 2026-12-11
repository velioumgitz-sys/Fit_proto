import React, { useState, useEffect } from 'react';
import {
  Sparkles, RefreshCw, Play, CheckCircle2, ArrowLeftRight,
  Clock, Dumbbell, ShieldCheck, AlertCircle, X, ChevronDown, ChevronUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function WorkoutPlanner({ onStartPlannedDay, onNavigate }) {
  const { profile } = useAuth();
  const [plan, setPlan] = useState(null);
  const [allExercises, setAllExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [expandedEx, setExpandedEx] = useState({});
  const [replaceModal, setReplaceModal] = useState(null); // { dayNumber, exercise }

  const [overrideOpts, setOverrideOpts] = useState({
    goal: '',
    daysPerWeek: '',
    durationMin: '',
    location: ''
  });

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [planRes, exRes] = await Promise.all([
          api.getActivePlan(),
          api.getExercises({ limit: 100 })
        ]);
        if (!mounted) return;
        setPlan(planRes.plan);
        setAllExercises(exRes.items || []);
      } catch (err) {
        if (mounted) setError(err.message || 'Failed to load workout plan.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const payload = {};
      if (overrideOpts.goal) payload.goal = overrideOpts.goal;
      if (overrideOpts.daysPerWeek) payload.daysPerWeek = Number(overrideOpts.daysPerWeek);
      if (overrideOpts.durationMin) payload.durationMin = Number(overrideOpts.durationMin);
      if (overrideOpts.location) payload.location = overrideOpts.location;
      const res = await api.generatePlan(payload);
      setPlan(res.plan);
    } catch (err) {
      setError(err.message || 'Failed to generate workout plan.');
    } finally {
      setGenerating(false);
    }
  };

  const handleReplaceExercise = async (newExerciseId) => {
    if (!replaceModal) return;
    setError('');
    try {
      const res = await api.replacePlanExercise({
        dayNumber: replaceModal.dayNumber,
        oldExerciseId: replaceModal.exercise.exerciseId,
        newExerciseId
      });
      setPlan(res.plan);
      setReplaceModal(null);
    } catch (err) {
      setError(err.message || 'Could not replace exercise.');
    }
  };

  const toggleInstructions = (key) => {
    setExpandedEx(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Candidate alternatives for replace modal
  const replacementCandidates = replaceModal
    ? (() => {
        const altIds = replaceModal.exercise.alternatives || [];
        const preferred = allExercises.filter(e => altIds.includes(e.id));
        const sameGroup = allExercises.filter(
          e => e.muscleGroup === replaceModal.exercise.muscleGroup &&
            e.id !== replaceModal.exercise.exerciseId &&
            !altIds.includes(e.id)
        );
        return [...preferred, ...sameGroup].slice(0, 8);
      })()
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Personalized Training Architect
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Workout Plan Generator
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              Routines built from your profile ({profile?.experience || 'Beginner'} • {profile?.primaryGoal || 'General fitness'} • {profile?.daysPerWeek || 3} days/wk • {profile?.workoutLocation || 'Home'}) with recovery spacing and injury awareness.
            </p>
          </div>

          <button
            onClick={() => handleGenerate()}
            disabled={generating}
            className="px-6 py-3 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-2 self-start md:self-auto disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Generating...' : plan ? 'Regenerate Plan' : 'Generate My Plan'}</span>
          </button>
        </div>
      </div>

      {/* Quick Customization Strip */}
      <form onSubmit={handleGenerate} className="calm-card p-5 grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">Goal Override</label>
          <select
            value={overrideOpts.goal}
            onChange={(e) => setOverrideOpts({ ...overrideOpts, goal: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
          >
            <option value="">Profile ({profile?.primaryGoal || 'General fitness'})</option>
            <option value="Muscle gain">Muscle gain</option>
            <option value="Fat loss">Fat loss</option>
            <option value="Strength">Strength</option>
            <option value="Endurance">Endurance</option>
            <option value="General fitness">General fitness</option>
            <option value="Weight maintenance">Weight maintenance</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">Days / Week</label>
          <select
            value={overrideOpts.daysPerWeek}
            onChange={(e) => setOverrideOpts({ ...overrideOpts, daysPerWeek: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
          >
            <option value="">Profile ({profile?.daysPerWeek || 3} days)</option>
            {[2, 3, 4, 5, 6].map(d => <option key={d} value={d}>{d} days / week</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">Duration</label>
          <select
            value={overrideOpts.durationMin}
            onChange={(e) => setOverrideOpts({ ...overrideOpts, durationMin: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
          >
            <option value="">Profile ({profile?.preferredDurationMin || 30}m)</option>
            {[15, 30, 45, 60].map(m => <option key={m} value={m}>{m} minutes</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">Location</label>
          <select
            value={overrideOpts.location}
            onChange={(e) => setOverrideOpts({ ...overrideOpts, location: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
          >
            <option value="">Profile ({profile?.workoutLocation || 'Home'})</option>
            <option value="Home">Home</option>
            <option value="Gym">Gym</option>
            <option value="Outdoor">Outdoor</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={generating}
          className="px-4 py-2.5 rounded-xl bg-[#172554] hover:bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FCD34D]" />
          <span>Build Custom Split</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="calm-card p-10 text-center text-xs text-[#64748B]">Loading your workout plan...</div>
      ) : !plan ? (
        <div className="calm-card p-10 text-center space-y-4">
          <Dumbbell className="w-12 h-12 text-[#6D28D9] mx-auto" />
          <h2 className="text-xl font-black text-[#172554]">Ready to build your personalized training split</h2>
          <p className="text-xs text-[#475569] max-w-md mx-auto">
            Click Generate My Plan to create a weekly schedule tailored to your equipment, experience, recovery needs, and goals.
          </p>
          <button
            onClick={() => handleGenerate()}
            className="px-6 py-3 rounded-full btn-shimmer text-white text-xs font-extrabold"
          >
            Generate Personalized Plan
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Plan Summary & Recovery Notes */}
          <div className="calm-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#6D28D9]">{plan.splitType}</span>
              <h2 className="text-xl font-black text-[#172554]">{plan.title}</h2>
              <p className="text-xs text-[#475569] mt-1">{plan.recoveryRule}</p>
            </div>
            <div className="space-y-1 text-xs">
              {(plan.adaptations || []).map((note, idx) => (
                <div key={idx} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-semibold mr-2">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Workout Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(plan.days || []).map((day) => {
              const completedCount = day.exercises.filter(e => e.completed).length;
              return (
                <div key={day.dayNumber} className="calm-card overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="p-5 bg-gradient-to-r from-[#172554] to-[#0F172A] text-white flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#FCD34D]">
                          {day.dayName} • ~{day.estimatedMinutes} min
                        </span>
                        <h3 className="text-lg font-black text-white">{day.focus}</h3>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-bold">
                        {completedCount}/{day.exercises.length} Done
                      </span>
                    </div>

                    <div className="p-5 space-y-3">
                      {day.exercises.map((ex) => {
                        const rowKey = `${day.dayNumber}-${ex.order}`;
                        const isOpen = Boolean(expandedEx[rowKey]);
                        return (
                          <div key={rowKey} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5">
                                <span className="w-6 h-6 rounded-full bg-[#6D28D9] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                                  {ex.order}
                                </span>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="text-sm font-extrabold text-[#172554]">{ex.name}</h4>
                                    {ex.completed && (
                                      <span className="text-[10px] font-bold text-[#16A34A] inline-flex items-center gap-0.5">
                                        <CheckCircle2 className="w-3 h-3" /> Completed
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#64748B] mt-0.5">
                                    Target: <strong className="text-[#172554]">{ex.targetMuscle}</strong> • Equipment: {ex.equipment}
                                  </p>
                                  <div className="flex flex-wrap gap-2 mt-1.5 text-[11px] font-bold text-[#475569]">
                                    <span>{ex.sets} sets × {ex.reps}</span>
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-[#D97706]" /> {ex.restSeconds}s rest
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setReplaceModal({ dayNumber: day.dayNumber, exercise: ex })}
                                  className="px-2.5 py-1 rounded-full bg-white border border-[#DCE3F0] hover:border-[#6D28D9] text-[10px] font-bold text-[#172554] flex items-center gap-1"
                                  title="Replace with alternative"
                                >
                                  <ArrowLeftRight className="w-3 h-3" /> Swap
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleInstructions(rowKey)}
                                  className="p-1.5 rounded-full hover:bg-white text-[#64748B]"
                                  aria-label="Toggle instructions"
                                >
                                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="mt-2.5 pt-2.5 border-t border-[#E2E8F0] text-xs text-[#475569] space-y-1">
                                <p><strong>Instructions:</strong> {ex.instructions}</p>
                                <p><strong>Posture:</strong> {ex.correctPosture}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      onClick={() => onStartPlannedDay(plan, day)}
                      className="w-full py-3 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center justify-center gap-2"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Start {day.dayName} Workout</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Replace Exercise Modal */}
      {replaceModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#DCE3F0] shadow-2xl p-6 relative max-h-[85vh] overflow-y-auto">
            <button
              onClick={() => setReplaceModal(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-[#F4F6FB] text-[#172554]"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-black text-[#172554]">Replace {replaceModal.exercise.name}</h3>
            <p className="text-xs text-[#64748B] mt-1 mb-4">
              Choose a suitable alternative targeting {replaceModal.exercise.muscleGroup}:
            </p>
            <div className="space-y-2.5">
              {replacementCandidates.map(cand => (
                <button
                  key={cand.id}
                  onClick={() => handleReplaceExercise(cand.id)}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#F8FAFC] hover:bg-[#EDE9FE]/50 border border-[#DCE3F0] hover:border-[#6D28D9] transition-all flex items-center justify-between"
                >
                  <div>
                    <span className="text-sm font-extrabold text-[#172554] block">{cand.name}</span>
                    <span className="text-[11px] text-[#64748B]">
                      {cand.primaryMuscle} • {cand.requiredEquipment.join(', ')} • {cand.difficulty}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#6D28D9]">Select →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
