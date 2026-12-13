import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Filter, X, ChevronLeft, ChevronRight, Camera,
  Dumbbell, Clock, ShieldAlert, CheckCircle2, RefreshCw, Play, Heart,
  Flame, Zap, Shield, Target, Sparkles, Plus, Check, Trash2, ArrowLeft, ListChecks, Video
} from 'lucide-react';
import { api } from '../utils/api';
import { getFavorites, toggleFavorite } from '../utils/storage';
import { toGuidanceExercise } from '../utils/exerciseGuidance';

const TEMP_DAILY_KEY = 'formfit_temp_daily_exercises';

const TRAINING_MODELS = [
  {
    id: 'weight-gain',
    title: 'Weight Gain & Bulking',
    subtitle: 'Hypertrophy & lean mass growth through controlled progressive overload',
    tag: 'Mass Building',
    accent: '#6D28D9',
    icon: Dumbbell,
    filterPatch: { goal: 'Muscle gain', style: 'All', muscle: 'All' }
  },
  {
    id: 'weight-loss',
    title: 'Weight Loss & Fat Burn',
    subtitle: 'High-calorie output circuits, cardio bursts, and full-body fat loss moves',
    tag: 'Calorie Burn',
    accent: '#EA580C',
    icon: Flame,
    filterPatch: { goal: 'Weight loss', style: 'All', muscle: 'All' }
  },
  {
    id: 'six-pack',
    title: 'Six Pack & Core Sculpt',
    subtitle: 'Defined upper abs, lower abs, obliques, and deep spinal core control',
    tag: 'Abs Focus',
    accent: '#0EA5E9',
    icon: Target,
    filterPatch: { goal: 'All', style: 'All', muscle: 'Abs' }
  },
  {
    id: 'strength',
    title: 'Muscle Building & Strength',
    subtitle: 'Heavy mechanical tension and compound pressing, pulling, and squat lifts',
    tag: 'Max Strength',
    accent: '#172554',
    icon: Zap,
    filterPatch: { goal: 'Strength', style: 'All', muscle: 'All' }
  },
  {
    id: 'endurance',
    title: 'Endurance & Stamina',
    subtitle: 'Sustained muscular stamina and steady cardiovascular conditioning',
    tag: 'Stamina',
    accent: '#16A34A',
    icon: Sparkles,
    filterPatch: { goal: 'Endurance', style: 'All', muscle: 'All' }
  },
  {
    id: 'general-fitness',
    title: 'Body Toning & General Fitness',
    subtitle: 'Balanced daily movement quality, symmetry, and functional everyday tone',
    tag: 'Daily Wellness',
    accent: '#0284C7',
    icon: CheckCircle2,
    filterPatch: { goal: 'General fitness', style: 'All', muscle: 'All' }
  },
  {
    id: 'maintenance',
    title: 'Muscle Maintenance',
    subtitle: 'Consistent moderate volume to hold lean strength and joint health',
    tag: 'Maintain',
    accent: '#7C3AED',
    icon: Shield,
    filterPatch: { goal: 'Muscle maintenance', style: 'All', muscle: 'All' }
  },
  {
    id: 'mobility',
    title: 'Mobility & Recovery',
    subtitle: 'Joint decompression, flexibility stretching, and posture restoration',
    tag: 'Flexibility',
    accent: '#0D9488',
    icon: RefreshCw,
    filterPatch: { goal: 'All', style: 'Mobility', muscle: 'All' }
  }
];

const BODY_REGION_MODELS = [
  {
    id: 'upper-body',
    title: 'Upper Body (All)',
    description: 'Chest, Back, Shoulders & Arms combined training',
    muscleValue: 'Upper Body',
    groupTag: 'Upper Body',
    accent: '#6D28D9'
  },
  {
    id: 'chest',
    title: 'Chest',
    description: 'Upper, middle & lower pectorals pressing & fly work',
    muscleValue: 'Chest',
    groupTag: 'Upper Body',
    accent: '#172554'
  },
  {
    id: 'back',
    title: 'Back (Lats & Traps)',
    description: 'Pulling posture, lats width, and upper-back thickness',
    muscleValue: 'Back',
    groupTag: 'Upper Body',
    accent: '#0284C7'
  },
  {
    id: 'shoulders',
    title: 'Shoulders (Deltoids)',
    description: 'Front, side & rear deltoid stability and overhead strength',
    muscleValue: 'Shoulders',
    groupTag: 'Upper Body',
    accent: '#7C3AED'
  },
  {
    id: 'arms',
    title: 'Arms (Biceps & Triceps)',
    description: 'Bicep curls, tricep lockouts & forearm grip strength',
    muscleValue: 'Arms',
    groupTag: 'Upper Body',
    accent: '#D97706'
  },
  {
    id: 'abs',
    title: 'Abs & Six Pack Core',
    description: 'Upper abs, lower abs, obliques & anti-rotation stability',
    muscleValue: 'Abs',
    groupTag: 'Core',
    accent: '#0EA5E9'
  },
  {
    id: 'lower-body',
    title: 'Lower Body (All)',
    description: 'Quadriceps, Hamstrings, Glutes, Calves & Hip drive',
    muscleValue: 'Lower Body',
    groupTag: 'Lower Body',
    accent: '#B91C1C'
  },
  {
    id: 'legs',
    title: 'Legs (Quads & Hamstrings)',
    description: 'Squats, lunges, hinges & calf strength',
    muscleValue: 'Legs',
    groupTag: 'Lower Body',
    accent: '#16A34A'
  },
  {
    id: 'glutes',
    title: 'Glutes & Hips',
    description: 'Hip thrusts, glute bridges & pelvic stabilization',
    muscleValue: 'Glutes',
    groupTag: 'Lower Body',
    accent: '#EA580C'
  },
  {
    id: 'full-body',
    title: 'Full Body & Cardio',
    description: 'Total-body compound flows, functional & conditioning moves',
    muscleValue: 'Full body',
    groupTag: 'Full Body',
    accent: '#0D9488'
  }
];

const GOALS = ['All', 'Muscle gain', 'Weight loss', 'Strength', 'Endurance', 'General fitness', 'Muscle maintenance'];
const MUSCLE_GROUPS = [
  'All', 'Upper Body', 'Lower Body', 'Chest', 'Back', 'Shoulders', 'Arms', 'Abs', 'Legs', 'Glutes', 'Full body',
  'Upper chest', 'Middle chest', 'Lower chest', 'Lats', 'Traps',
  'Front deltoids', 'Side deltoids', 'Rear deltoids', 'Biceps', 'Triceps', 'Forearms',
  'Upper abs', 'Lower abs', 'Obliques', 'Core stability',
  'Quadriceps', 'Hamstrings', 'Calves', 'Hip muscles',
  'Compound exercises', 'Functional training', 'Mobility', 'Flexibility', 'Cardio'
];
const EXPERIENCES = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const EQUIPMENT_LIST = [
  'All', 'No equipment', 'Dumbbells', 'Barbell', 'Resistance bands', 'Cable machine',
  'Bench', 'Smith machine', 'Kettlebell', 'Pull-up bar', 'Gym machines'
];
const LOCATIONS = ['All', 'Home', 'Gym', 'Outdoor'];
const STYLES = ['All', 'Bodyweight', 'Strength', 'Hypertrophy', 'Cardio', 'Functional', 'Mobility'];

function buildExerciseUseSummary(ex) {
  if (!ex) return '';
  const secondary = Array.isArray(ex.secondaryMuscles) && ex.secondaryMuscles.length > 0
    ? ex.secondaryMuscles.slice(0, 2).join(' & ')
    : 'core stabilizers';
  const goalsText = Array.isArray(ex.goals) && ex.goals.length > 0
    ? ex.goals.slice(0, 2).join(' & ').toLowerCase()
    : 'overall fitness';
  const styleText = (ex.trainingStyle || 'strength').toLowerCase();
  return `Targets ${ex.primaryMuscle} along with ${secondary} using ${styleText} mechanics — useful for ${goalsText}.`;
}

function loadTempDailyExercises() {
  try {
    const raw = localStorage.getItem(TEMP_DAILY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ExerciseLibrary({ onLaunchCameraExercise, onStartQuickWorkout, onStartTempDailyWorkout }) {
  // 3-Stage Hierarchy: 'goals' (Training Models) -> 'regions' (Upper Body / Chest / Lower Body / Core) -> 'exercises'
  const [browseStep, setBrowseStep] = useState('goals');
  const [selectedModel, setSelectedModel] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    goal: 'All',
    muscle: 'All',
    experience: 'All',
    equipment: 'All',
    location: 'All',
    style: 'All',
    sort: 'camera_first',
    page: 1,
    limit: 12
  });
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [favorites, setFavorites] = useState(getFavorites());
  const [showFilters, setShowFilters] = useState(false);

  // Temp Daily Exercises Queue (user can add/remove across any muscle/goal before starting)
  const [tempDailyList, setTempDailyList] = useState(loadTempDailyExercises);
  const [showTempDrawer, setShowTempDrawer] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(TEMP_DAILY_KEY, JSON.stringify(tempDailyList));
    } catch {}
  }, [tempDailyList]);

  const loadExercises = useCallback(async () => {
    if (browseStep !== 'exercises') return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getExercises(filters);
      setItems(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load exercise library.');
    } finally {
      setLoading(false);
    }
  }, [browseStep, filters]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const handleSelectModel = (model) => {
    setSelectedModel(model);
    setSelectedRegion(null);
    setFilters(prev => ({
      ...prev,
      ...model.filterPatch,
      search: '',
      page: 1
    }));
    // If model specifically targets Six Pack/Abs, user can still choose Abs or drill straight in; keep Region selection clean
    setBrowseStep('regions');
  };

  const handleSelectRegion = (region) => {
    setSelectedRegion(region);
    setFilters(prev => ({
      ...prev,
      muscle: region.muscleValue,
      page: 1
    }));
    setBrowseStep('exercises');
  };

  const handleOpenSearchAll = () => {
    setSelectedModel({ title: 'All Training Programs', id: 'all' });
    setSelectedRegion({ title: 'All Muscle Groups', muscleValue: 'All' });
    setFilters({
      search: '',
      goal: 'All',
      muscle: 'All',
      experience: 'All',
      equipment: 'All',
      location: 'All',
      style: 'All',
      sort: 'camera_first',
      page: 1,
      limit: 12
    });
    setShowFilters(true);
    setBrowseStep('exercises');
  };

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      goal: selectedModel?.filterPatch?.goal || 'All',
      muscle: selectedRegion?.muscleValue || 'All',
      experience: 'All',
      equipment: 'All',
      location: 'All',
      style: selectedModel?.filterPatch?.style || 'All',
      sort: 'camera_first',
      page: 1,
      limit: 12
    });
  };

  const isInTempDaily = (exerciseId) => tempDailyList.some(item => item.id === exerciseId);

  const toggleTempDaily = (e, ex) => {
    if (e) e.stopPropagation();
    setTempDailyList(prev => {
      const exists = prev.some(item => item.id === ex.id);
      if (exists) {
        return prev.filter(item => item.id !== ex.id);
      }
      return [
        ...prev,
        {
          id: ex.id,
          exerciseId: ex.id,
          name: ex.name,
          targetMuscle: ex.primaryMuscle,
          equipment: Array.isArray(ex.requiredEquipment) ? ex.requiredEquipment.join(', ') : (ex.requiredEquipment || 'No equipment'),
          sets: ex.sets || 3,
          reps: ex.reps || '10 - 15',
          restSeconds: ex.restSeconds || 60,
          useSummary: buildExerciseUseSummary(ex)
        }
      ];
    });
  };

  const handleStartTempDaily = () => {
    if (tempDailyList.length === 0) return;
    if (onStartTempDailyWorkout) {
      onStartTempDailyWorkout(tempDailyList, `${selectedModel?.title || 'Daily'} • Temp Workout`);
    } else if (onStartQuickWorkout) {
      onStartQuickWorkout(tempDailyList[0]);
    }
  };

  const openExerciseById = async (id) => {
    const localMatch = items.find(i => i.id === id);
    if (localMatch) {
      setSelectedDetail(localMatch);
      return;
    }
    try {
      const res = await api.getExerciseById(id);
      if (res.exercise) setSelectedDetail(res.exercise);
    } catch {}
  };

  const handleLaunchCamera = (ex) => {
    if (onLaunchCameraExercise) {
      setSelectedDetail(null);
      onLaunchCameraExercise(toGuidanceExercise(ex));
    }
  };

  const handleToggleFav = (e, id) => {
    e.stopPropagation();
    setFavorites(toggleFavorite(id));
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#0284C7] to-[#14B8A6] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              {browseStep === 'goals'
                ? 'Step 1 of 3 • Choose Training Goal'
                : browseStep === 'regions'
                  ? `Step 2 of 3 • ${selectedModel?.title}`
                  : `Step 3 of 3 • ${selectedRegion?.title || 'Filtered Exercises'} (${total})`}
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              {browseStep === 'goals'
                ? 'Choose Your Exercise Program'
                : browseStep === 'regions'
                  ? 'Select Body Region to Train'
                  : `${selectedRegion?.title || 'Exercises'} Library`}
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              {browseStep === 'goals'
                ? 'Pick your training goal first (Weight Gain, Weight Loss, Six Pack, Muscle Building, or Mobility) to filter movements by body area.'
                : browseStep === 'regions'
                  ? 'Choose Chest, Upper Body, Lower Body, Abs, Arms, or Full Body to view matching exercises and add them to your daily routine.'
                  : 'Inspect the use and benefit of each exercise, view technique instructions, or add movements to Today’s Temp Daily Exercises.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setShowTempDrawer(prev => !prev)}
              className={`px-4 py-2.5 rounded-full text-xs font-extrabold flex items-center gap-2 border transition-all cursor-pointer ${
                tempDailyList.length > 0
                  ? 'bg-[#16A34A] hover:bg-[#15803D] border-[#4ADE80] text-white shadow-lg'
                  : 'glass-dark hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              <span>Today&apos;s Daily Queue ({tempDailyList.length})</span>
            </button>

            {browseStep !== 'exercises' ? (
              <button
                type="button"
                onClick={handleOpenSearchAll}
                className="px-4 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4 text-[#38BDF8]" />
                <span>Direct Search</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Filter className="w-4 h-4 text-[#FCD34D]" />
                <span>{showFilters ? 'Hide Filters' : 'Refine Filters'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Temporary Daily Exercises Drawer / Tray */}
      {showTempDrawer && (
        <div className="calm-card p-5 sm:p-6 space-y-4 border-2 border-[#16A34A]/40">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
            <div>
              <h3 className="text-base font-black text-[#172554] flex items-center gap-2">
                <ListChecks className="w-5 h-5 text-[#16A34A]" />
                <span>Today&apos;s Temporary Daily Exercises ({tempDailyList.length})</span>
              </h3>
              <p className="text-xs text-[#64748B]">
                Add exercises from any category (Upper Body, Chest, Abs, Lower Body) for today&apos;s custom session.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {tempDailyList.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setTempDailyList([])}
                    className="px-3.5 py-2 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-xs font-bold cursor-pointer"
                  >
                    Clear Queue
                  </button>
                  <button
                    type="button"
                    onClick={handleStartTempDaily}
                    className="px-5 py-2 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Start Today&apos;s Daily Workout</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowTempDrawer(false)}
                className="p-2 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {tempDailyList.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center">
              No temporary daily exercises added yet. Browse any Goal &amp; Body Region and click <strong>+ Add to Daily</strong> on exercises you want to do today.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {tempDailyList.map((item, idx) => (
                <div key={item.id} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#16A34A] text-white text-[10px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-extrabold text-[#172554] truncate">{item.name}</span>
                    </div>
                    <span className="text-[11px] text-[#475569] block mt-1">
                      {item.targetMuscle} • {item.sets} sets × {item.reps} • {item.restSeconds}s rest
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLaunchCamera(item)}
                      className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#EA580C] to-[#6D28D9] text-white text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      title="Open Video Guidance & Live AI Tracker"
                    >
                      <Video className="w-3 h-3" />
                      <span>Track</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTempDaily(null, item)}
                      className="p-1.5 rounded-full hover:bg-[#FEE2E2] text-[#B91C1C] shrink-0 cursor-pointer"
                      title="Remove from temporary daily queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Breadcrumb Navigation */}
      {browseStep !== 'goals' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setBrowseStep('goals')}
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Goal Models</span>
            </button>
            {selectedModel && (
              <>
                <ChevronRight className="w-4 h-4 text-white/40" />
                <button
                  type="button"
                  onClick={() => setBrowseStep('regions')}
                  className={`px-3.5 py-1.5 rounded-full font-bold border cursor-pointer ${
                    browseStep === 'regions'
                      ? 'bg-[#6D28D9] border-[#A78BFA] text-white'
                      : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                  }`}
                >
                  {selectedModel.title}
                </button>
              </>
            )}
            {browseStep === 'exercises' && selectedRegion && (
              <>
                <ChevronRight className="w-4 h-4 text-white/40" />
                <span className="px-3.5 py-1.5 rounded-full bg-[#38BDF8] text-[#0F172A] font-extrabold">
                  {selectedRegion.title}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 1: TRAINING GOALS / MODELS SELECTION (NEVER DUMP EXERCISES FIRST) */}
      {/* ===================================================================== */}
      {browseStep === 'goals' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {TRAINING_MODELS.map((model) => {
            const Icon = model.icon;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleSelectModel(model)}
                className="calm-card text-left overflow-hidden flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="h-1.5 w-full" style={{ backgroundColor: model.accent }} />
                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform"
                        style={{ backgroundColor: model.accent }}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#172554] text-[10px] font-black uppercase">
                        {model.tag}
                      </span>
                    </div>
                    <h2 className="text-lg font-black text-[#172554] group-hover:text-[#6D28D9] transition-colors">
                      {model.title}
                    </h2>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {model.subtitle}
                    </p>
                  </div>
                </div>
                <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs font-extrabold text-[#6D28D9]">
                  <span>Select Body Regions</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 2: BODY REGIONS (CHEST, UPPER BODY, LOWER BODY, ABS, ARMS...)    */}
      {/* ===================================================================== */}
      {browseStep === 'regions' && (
        <div className="space-y-6">
          {['Upper Body', 'Core', 'Lower Body', 'Full Body'].map((groupName) => {
            const groupRegions = BODY_REGION_MODELS.filter(r => r.groupTag === groupName);
            return (
              <div key={groupName} className="space-y-3">
                <h2 className="text-sm font-black uppercase tracking-[0.16em] text-[#38BDF8] pl-1">
                  {groupName}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  {groupRegions.map((region) => (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => handleSelectRegion(region)}
                      className="calm-card text-left overflow-hidden flex flex-col justify-between group cursor-pointer"
                    >
                      <div>
                        <div className="h-1.5 w-full" style={{ backgroundColor: region.accent }} />
                        <div className="p-5 space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#64748B]">
                            {region.groupTag}
                          </span>
                          <h3 className="text-base font-extrabold text-[#172554] group-hover:text-[#6D28D9] transition-colors">
                            {region.title}
                          </h3>
                          <p className="text-xs text-[#475569] leading-relaxed">
                            {region.description}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs font-bold text-[#6D28D9]">
                        <span>View Exercises</span>
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 3: MATCHED EXERCISES + USE OF EXERCISE + ADD TO TEMP DAILY       */}
      {/* ===================================================================== */}
      {browseStep === 'exercises' && (
        <>
          {/* Multi-Condition Filter Panel (expandable or via Direct Search) */}
          {showFilters && (
            <div className="calm-card p-5 space-y-4">
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) => updateFilter('search', e.target.value)}
                    placeholder="Search exercise name, muscle (lats, rear deltoids, hamstrings), equipment..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs text-[#172554] focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={filters.sort}
                    onChange={(e) => updateFilter('sort', e.target.value)}
                    className="px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-bold text-[#172554]"
                  >
                    <option value="camera_first">Sort: Live AI Pose First</option>
                    <option value="name_asc">Sort: Name (A–Z)</option>
                    <option value="name_desc">Sort: Name (Z–A)</option>
                    <option value="difficulty">Sort: Difficulty</option>
                  </select>

                  <button
                    onClick={clearFilters}
                    className="px-4 py-2.5 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-[#E2E8F0]">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">A. Goal</label>
                  <select
                    value={filters.goal}
                    onChange={(e) => updateFilter('goal', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
                  >
                    {GOALS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">B. Muscle Group</label>
                  <select
                    value={filters.muscle}
                    onChange={(e) => updateFilter('muscle', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
                  >
                    {MUSCLE_GROUPS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">C. Experience</label>
                  <select
                    value={filters.experience}
                    onChange={(e) => updateFilter('experience', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
                  >
                    {EXPERIENCES.map(x => <option key={x} value={x}>{x}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">D. Equipment</label>
                  <select
                    value={filters.equipment}
                    onChange={(e) => updateFilter('equipment', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
                  >
                    {EQUIPMENT_LIST.map(eq => <option key={eq} value={eq}>{eq}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">E. Location</label>
                  <select
                    value={filters.location}
                    onChange={(e) => updateFilter('location', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
                  >
                    {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-[#64748B] mb-1">F. Style</label>
                  <select
                    value={filters.style}
                    onChange={(e) => updateFilter('style', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] text-xs font-semibold text-[#172554]"
                  >
                    {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Results Grid */}
          {error ? (
            <div className="calm-card p-8 text-center space-y-3">
              <p className="text-sm font-bold text-[#B91C1C]">{error}</p>
              <button onClick={loadExercises} className="px-4 py-2 rounded-full bg-[#172554] text-white text-xs font-bold inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map(n => <div key={n} className="calm-card h-56 animate-pulse bg-white/60" />)}
            </div>
          ) : items.length === 0 ? (
            <div className="calm-card p-10 text-center space-y-3">
              <Dumbbell className="w-10 h-10 text-[#94A3B8] mx-auto" />
              <h3 className="text-lg font-black text-[#172554]">No exercises match this goal &amp; region</h3>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">
                Try choosing another body region or resetting extra filters.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => setBrowseStep('regions')}
                  className="px-5 py-2.5 rounded-full bg-[#F1F5F9] text-[#172554] text-xs font-bold cursor-pointer"
                >
                  Choose Another Body Region
                </button>
                <button
                  onClick={clearFilters}
                  className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((ex) => {
                  const isFav = favorites.includes(ex.id);
                  const queued = isInTempDaily(ex.id);
                  const useSummary = buildExerciseUseSummary(ex);

                  return (
                    <div
                      key={ex.id}
                      onClick={() => setSelectedDetail(ex)}
                      className="calm-card cursor-pointer overflow-hidden flex flex-col justify-between group"
                    >
                      <div>
                        <div className="h-1.5 w-full" style={{ backgroundColor: ex.accentColor || '#6D28D9' }} />
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-[10px] font-black uppercase">
                                {ex.primaryMuscle}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10px] font-bold">
                                {ex.difficulty}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-black inline-flex items-center gap-1">
                                <Camera className="w-2.5 h-2.5" /> Video + AI Track
                              </span>
                            </div>
                            <button
                              onClick={(e) => handleToggleFav(e, ex.id)}
                              className="p-1.5 rounded-full hover:bg-[#FEE2E2] transition-colors"
                              aria-label="Toggle favorite"
                            >
                              <Heart className={`w-4 h-4 ${isFav ? 'fill-[#B91C1C] text-[#B91C1C]' : 'text-[#94A3B8]'}`} />
                            </button>
                          </div>

                          <h3 className="text-base font-extrabold text-[#172554] group-hover:text-[#6D28D9] transition-colors">
                            {ex.name}
                          </h3>

                          {/* Use of Exercise Highlight */}
                          <div className="mt-2 p-2.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[11px] text-[#0F172A] leading-relaxed">
                            <strong className="text-[#0284C7] uppercase text-[9px] tracking-wider block mb-0.5">
                              Use of this Exercise
                            </strong>
                            {useSummary}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold text-[#64748B]">
                            <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
                              {ex.requiredEquipment.join(', ')}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0]">
                              {ex.trainingStyle}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] inline-flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" /> ~{ex.durationMin}m
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={(e) => toggleTempDaily(e, ex)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                            queued
                              ? 'bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]'
                              : 'bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#6D28D9]'
                          }`}
                        >
                          {queued ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                          <span>{queued ? 'In Daily Queue' : 'Add to Daily'}</span>
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLaunchCamera(ex);
                            }}
                            className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#6D28D9] hover:brightness-110 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Video className="w-3 h-3" />
                            <span>Video Guide &amp; Track</span>
                          </button>
                          <span className="text-[#6D28D9] text-[11px]">Details →</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    disabled={filters.page <= 1}
                    onClick={() => setFilters(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                    className="px-4 py-2 rounded-full bg-white border border-[#DCE3F0] text-xs font-bold text-[#172554] disabled:opacity-40 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>
                  <span className="text-xs font-bold text-white/80">
                    Page {filters.page} of {totalPages} ({total} exercises)
                  </span>
                  <button
                    disabled={filters.page >= totalPages}
                    onClick={() => setFilters(p => ({ ...p, page: Math.min(totalPages, p.page + 1) }))}
                    className="px-4 py-2 rounded-full bg-white border border-[#DCE3F0] text-xs font-bold text-[#172554] disabled:opacity-40 flex items-center gap-1"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Exercise Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-[#DCE3F0] shadow-2xl max-h-[90vh] overflow-y-auto relative">
            <div className="h-1.5 w-full" style={{ backgroundColor: selectedDetail.accentColor || '#6D28D9' }} />
            <button
              onClick={() => setSelectedDetail(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-[#F4F6FB] hover:bg-[#EDE9FE] text-[#172554] cursor-pointer"
              aria-label="Close detail"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <div className="flex flex-wrap gap-2 mb-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-[10px] font-black uppercase">
                    Primary: {selectedDetail.primaryMuscle}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#172554] text-[10px] font-bold">
                    {selectedDetail.difficulty} • {selectedDetail.trainingStyle}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                    {selectedDetail.locations.join(' / ')}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-[#172554]">{selectedDetail.name}</h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Secondary: {selectedDetail.secondaryMuscles.join(', ') || 'Stabilizers'} • Equipment: {selectedDetail.requiredEquipment.join(', ')}
                </p>
              </div>

              {/* Purpose / Use of Exercise Box */}
              <div className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] text-xs space-y-1">
                <strong className="text-[#0284C7] uppercase tracking-wider text-[10px] block">
                  What This Exercise Is Used For
                </strong>
                <p className="text-[#0F172A] font-medium leading-relaxed">
                  {buildExerciseUseSummary(selectedDetail)}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">Sets</span>
                  <span className="text-lg font-black text-[#172554]">{selectedDetail.sets}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">Repetitions</span>
                  <span className="text-lg font-black text-[#172554]">{selectedDetail.reps}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#DCE3F0]">
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">Rest Interval</span>
                  <span className="text-lg font-black text-[#172554]">{selectedDetail.restSeconds}s</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#172554] mb-2">Step-by-Step Instructions</h4>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#475569]">
                  {selectedDetail.instructions.map((step, i) => <li key={i}>{step}</li>)}
                </ol>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#DCFCE7]/50 border border-[#BBF7D0] text-xs">
                <strong className="text-[#15803D] flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="w-4 h-4" /> Correct Posture
                </strong>
                <p className="text-[#172554]">{selectedDetail.correctPosture}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7]/40 border border-[#FDE68A]">
                  <strong className="text-[#B45309] block mb-1">Common Mistakes</strong>
                  <ul className="list-disc pl-4 space-y-1 text-[#475569]">
                    {selectedDetail.commonMistakes.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FEE2E2]/50 border border-[#FECACA]">
                  <strong className="text-[#B91C1C] flex items-center gap-1 mb-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Safety Instructions
                  </strong>
                  <p className="text-[#475569]">{selectedDetail.safetyInstructions}</p>
                </div>
              </div>

              {selectedDetail.alternatives?.length > 0 && (
                <div>
                  <span className="text-xs font-extrabold uppercase text-[#64748B] block mb-2">Suitable Alternatives</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedDetail.alternatives.map(altId => (
                      <button
                        key={altId}
                        onClick={() => openExerciseById(altId)}
                        className="px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#EDE9FE] border border-[#DCE3F0] text-xs font-bold text-[#172554] cursor-pointer"
                      >
                        {altId.replace(/-/g, ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleTempDaily(null, selectedDetail)}
                  className={`px-4 py-2.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                    isInTempDaily(selectedDetail.id)
                      ? 'bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]'
                      : 'bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#6D28D9]'
                  }`}
                >
                  {isInTempDaily(selectedDetail.id) ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{isInTempDaily(selectedDetail.id) ? 'Added to Daily Queue' : 'Add to Temp Daily Exercise'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLaunchCamera(selectedDetail)}
                  className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Video className="w-4 h-4" />
                  <span>Video Guide &amp; Live AI Track</span>
                </button>
                {onStartQuickWorkout && (
                  <button
                    onClick={() => {
                      const ex = selectedDetail;
                      setSelectedDetail(null);
                      onStartQuickWorkout(ex);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#172554] hover:bg-[#0F172A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Practice Now</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
