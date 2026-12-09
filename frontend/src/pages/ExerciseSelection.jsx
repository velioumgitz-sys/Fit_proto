import React, { useState, useMemo } from 'react';
import { EXERCISES } from '../data/exercises';
import ExerciseCard from '../components/ExerciseCard';
import { ArrowLeft, Search, Heart, History, Sparkles } from 'lucide-react';
import { getFavorites, toggleFavorite, getWorkoutHistory } from '../utils/storage';

export default function ExerciseSelection({ onSelectExercise, selectedExercise, onBack }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [viewFilter, setViewFilter] = useState('all'); // 'all' | 'favorites' | 'recent'
  const [favorites, setFavorites] = useState(getFavorites());

  const workoutHistory = useMemo(() => getWorkoutHistory(), []);
  const recentExerciseIds = useMemo(() => {
    return Array.from(new Set(workoutHistory.map(s => s.exerciseId)));
  }, [workoutHistory]);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(EXERCISES.map(ex => ex.category)))];
  }, []);

  const handleToggleFav = (exerciseId) => {
    const updated = toggleFavorite(exerciseId);
    setFavorites(updated);
  };

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter((ex) => {
      const matchesSearch =
        ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.targetMuscles.some(m => m.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesDiff = difficultyFilter === 'All' || ex.difficulty === difficultyFilter;
      const matchesCat = categoryFilter === 'All' || ex.category === categoryFilter;

      let matchesView = true;
      if (viewFilter === 'favorites') {
        matchesView = favorites.includes(ex.id);
      } else if (viewFilter === 'recent') {
        matchesView = recentExerciseIds.includes(ex.id);
      }

      return matchesSearch && matchesDiff && matchesCat && matchesView;
    });
  }, [searchQuery, difficultyFilter, categoryFilter, viewFilter, favorites, recentExerciseIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">

      {/* Sleek Dark Studio Header Banner */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-8 mb-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <button
              onClick={onBack}
              className="p-2.5 rounded-full glass-dark hover:bg-white/20 text-white transition-all hover:scale-105 shrink-0"
              title="Back to Home"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-black uppercase tracking-wider mb-2">
                Movement Library • {EXERCISES.length} Exercises
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Choose Your Movement
              </h1>
              <p className="text-xs sm:text-sm text-[#CBD5E1] max-w-xl mt-1.5 leading-relaxed">
                Pick any beginner-friendly bodyweight exercise below. Live camera tracking and video analysis guide your form on every rep.
              </p>
            </div>
          </div>

          {selectedExercise && (
            <button
              onClick={() => onSelectExercise(selectedExercise)}
              className="px-6 py-3 rounded-full btn-shimmer text-white font-extrabold text-xs shadow-lg shrink-0 self-start md:self-auto"
            >
              Continue: {selectedExercise.name} →
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="calm-card p-5 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">

        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search squats, lunges, jumping jacks, muscles..."
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-full bg-[#F8FAFC] border border-[#DCE3F0] focus:border-[#6D28D9] text-[#172554] placeholder-[#64748B] focus:outline-none transition-colors"
          />
        </div>

        {/* View Tabs: All / Favorites / Recent */}
        <div className="flex items-center gap-1 bg-[#F4F6FB] p-1 rounded-full border border-[#DCE3F0] self-start md:self-auto">
          <button
            onClick={() => setViewFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              viewFilter === 'all'
                ? 'bg-[#172554] text-white shadow-sm'
                : 'text-[#475569] hover:text-[#172554]'
            }`}
          >
            All ({EXERCISES.length})
          </button>

          <button
            onClick={() => setViewFilter('favorites')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
              viewFilter === 'favorites'
                ? 'bg-[#B91C1C] text-white shadow-sm'
                : 'text-[#475569] hover:text-[#172554]'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Favorites</span>
          </button>

          <button
            onClick={() => setViewFilter('recent')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
              viewFilter === 'recent'
                ? 'bg-[#6D28D9] text-white shadow-sm'
                : 'text-[#475569] hover:text-[#172554]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Recent</span>
          </button>
        </div>

      </div>

      {/* Filter Category Chips */}
      <div className="flex flex-wrap items-center gap-2.5 mb-8">
        <span className="text-xs font-bold text-[#475569] mr-1">Category:</span>

        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              categoryFilter === cat
                ? 'bg-[#6D28D9] text-white shadow-sm'
                : 'bg-[#FFFFFF] text-[#475569] border border-[#DCE3F0] hover:border-[#6D28D9] hover:text-[#172554]'
            }`}
          >
            {cat === 'All' ? 'All Categories' : cat}
          </button>
        ))}

        <span className="text-[#CBD5E1] mx-1">|</span>

        {['All', 'Beginner'].map((diff) => (
          <button
            key={diff}
            onClick={() => setDifficultyFilter(diff)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              difficultyFilter === diff
                ? 'bg-[#D97706] text-white shadow-sm'
                : 'bg-[#FFFFFF] text-[#475569] border border-[#DCE3F0] hover:border-[#D97706]'
            }`}
          >
            {diff === 'All' ? 'All Levels' : diff}
          </button>
        ))}
      </div>

      {/* Grid of Exercises */}
      {filteredExercises.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExercises.map((exercise, idx) => (
            <div key={exercise.id} className={`animate-stagger stagger-${Math.min(7, idx + 1)}`}>
              <ExerciseCard
                exercise={exercise}
                isSelected={selectedExercise?.id === exercise.id}
                isFavorite={favorites.includes(exercise.id)}
                onToggleFavorite={handleToggleFav}
                onSelect={onSelectExercise}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="calm-card p-12 text-center text-[#475569]">
          <p className="text-sm font-bold text-[#172554]">No exercises match your filter.</p>
          <p className="text-xs mt-1">Try resetting your search query or selecting "All".</p>
          <button
            onClick={() => { setSearchQuery(''); setDifficultyFilter('All'); setCategoryFilter('All'); setViewFilter('all'); }}
            className="mt-4 px-5 py-2 rounded-full text-xs font-bold bg-[#6D28D9] text-white hover:bg-[#5B21B6] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Helper Banner */}
      <div className="mt-12 p-6 rounded-3xl bg-[#172554] text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#FCD34D]" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">New to these movements?</h4>
            <p className="text-xs text-[#CBD5E1] mt-0.5">
              Every exercise includes a live animated demo, tracked joint tips, and simple breathing cues.
            </p>
          </div>
        </div>

        {selectedExercise && (
          <button
            onClick={() => onSelectExercise(selectedExercise)}
            className="px-6 py-2.5 rounded-full bg-[#D97706] text-white font-bold text-xs hover:bg-[#B45309] shadow-sm transition-all shrink-0"
          >
            Learn {selectedExercise.name} →
          </button>
        )}
      </div>

    </div>
  );
}
