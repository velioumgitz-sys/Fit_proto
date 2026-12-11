import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Filter, X, ChevronLeft, ChevronRight, Camera,
  Dumbbell, Clock, ShieldAlert, CheckCircle2, RefreshCw, Play, Heart
} from 'lucide-react';
import { api } from '../utils/api';
import { getFavorites, toggleFavorite } from '../utils/storage';
import { EXERCISES as LOCAL_CAMERA_EXERCISES } from '../data/exercises';

const GOALS = ['All', 'Muscle gain', 'Weight loss', 'Strength', 'Endurance', 'General fitness', 'Muscle maintenance'];
const MUSCLE_GROUPS = [
  'All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Abs', 'Legs', 'Glutes', 'Full body',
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

export default function ExerciseLibrary({ onLaunchCameraExercise, onStartQuickWorkout }) {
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [favorites, setFavorites] = useState(getFavorites());
  const [showFilters, setShowFilters] = useState(true);

  const loadExercises = useCallback(async () => {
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
  }, [filters]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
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
    const existingObj = LOCAL_CAMERA_EXERCISES.find(e => e.id === ex.id);
    if (existingObj && onLaunchCameraExercise) {
      setSelectedDetail(null);
      onLaunchCameraExercise(existingObj);
    }
  };

  const handleToggleFav = (e, id) => {
    e.stopPropagation();
    setFavorites(toggleFavorite(id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-6">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
              Complete Exercise Database • {total} Movements Matched
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Intelligent Exercise Library
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1 max-w-2xl">
              Filter simultaneously by fitness goal, muscle group, experience, equipment, location, and training style. Movements marked with Live AI Pose support real-time webcam tracking.
            </p>
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2.5 rounded-full glass-dark hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 self-start md:self-auto"
          >
            <Filter className="w-4 h-4 text-[#FCD34D]" />
            <span>{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
          </button>
        </div>
      </div>

      {/* Multi-Condition Filter Panel */}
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
              className="px-4 py-2.5 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-xs font-bold flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {showFilters && (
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
        )}
      </div>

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
          <h3 className="text-lg font-black text-[#172554]">No exercises match this filter combination</h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Try clearing one or more filters (for example switching Equipment or increasing Duration).
          </p>
          <button
            onClick={clearFilters}
            className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((ex) => {
              const isFav = favorites.includes(ex.id);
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
                          {ex.cameraSupported && (
                            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-black inline-flex items-center gap-1">
                              <Camera className="w-2.5 h-2.5" /> AI Pose
                            </span>
                          )}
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
                      <p className="text-xs text-[#475569] mt-1 line-clamp-2">
                        {ex.correctPosture}
                      </p>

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

                  <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs font-bold text-[#172554]">
                    <span className="text-[#475569]">{ex.sets} sets × {ex.reps} • {ex.restSeconds}s rest</span>
                    <span className="text-[#6D28D9]">Details →</span>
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
              <span className="text-xs font-bold text-[#475569]">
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

      {/* Exercise Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-[#DCE3F0] shadow-2xl max-h-[90vh] overflow-y-auto relative">
            <div className="h-1.5 w-full" style={{ backgroundColor: selectedDetail.accentColor || '#6D28D9' }} />
            <button
              onClick={() => setSelectedDetail(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-[#F4F6FB] hover:bg-[#EDE9FE] text-[#172554]"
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
                        className="px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#EDE9FE] border border-[#DCE3F0] text-xs font-bold text-[#172554]"
                      >
                        {altId.replace(/-/g, ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                {selectedDetail.cameraSupported && (
                  <button
                    onClick={() => handleLaunchCamera(selectedDetail)}
                    className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Launch Live AI Pose Demo & Coach</span>
                  </button>
                )}
                {onStartQuickWorkout && (
                  <button
                    onClick={() => {
                      const ex = selectedDetail;
                      setSelectedDetail(null);
                      onStartQuickWorkout(ex);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#172554] hover:bg-[#0F172A] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Log / Practice in Active Workout</span>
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
