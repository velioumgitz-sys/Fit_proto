import React from 'react';
import { ChevronRight, Heart, Clock, Target, CheckCircle2, Video } from 'lucide-react';
import { resolveTrackingProfileId } from '../utils/exerciseGuidance';

export default function ExerciseCard({
  exercise,
  onSelect,
  isSelected,
  isFavorite = false,
  onToggleFavorite
}) {
  const accent = exercise.accentColor || '#6D28D9';
  const trackProfile = resolveTrackingProfileId(exercise);

  const difficultyStyles = {
    Beginner: 'text-[#172554] bg-[#FEF3C7] border-[#FDE68A]',
    Intermediate: 'text-[#B45309] bg-[#FEF3C7] border-[#FCD34D]',
    Advanced: 'text-[#B91C1C] bg-[#FEE2E2] border-[#FECACA]'
  };

  const renderCardIllustration = () => {
    switch (trackProfile) {
      case 'basic-squats':
      case 'weighted-squats':
      case 'squats':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#0F172A]/90 via-[#0C1829]/85 to-[#102638]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#38BDF8]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="50" cy="22" r="7" strokeWidth="2.5" />
              <path d="M50 30 v25 M32 36 h36 M50 55 l-18 20 l-2 15 M50 55 l18 20 l2 15" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="32" cy="75" r="3" fill={accent} stroke="none" />
              <circle cx="68" cy="75" r="3" fill={accent} stroke="none" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3" style={{ color: accent }} />
              <span>{exercise.targetMuscles?.[0] || 'Lower Body & Squats'}</span>
            </div>
          </div>
        );

      case 'sumo-squats':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#141622]/90 via-[#161925]/85 to-[#251816]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#FB923C]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="50" cy="22" r="7" strokeWidth="2.5" />
              <path d="M50 30 v25 M40 42 h20 M50 55 l-24 18 l-6 17 M50 55 l24 18 l6 17" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="26" cy="73" r="3" fill="#B91C1C" stroke="none" />
              <circle cx="74" cy="73" r="3" fill="#B91C1C" stroke="none" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#B91C1C]" />
              <span>{exercise.targetMuscles?.[0] || 'Glutes & Hips'}</span>
            </div>
          </div>
        );

      case 'lunges':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#131B29]/90 via-[#101824]/85 to-[#231A14]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#F59E0B]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="48" cy="20" r="6.5" strokeWidth="2.5" />
              <path d="M48 28 v24 M36 38 h24" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M48 52 L28 66 L26 88" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M48 52 L66 72 L78 86" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="28" cy="66" r="3" fill="#D97706" stroke="none" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#D97706]" />
              <span>{exercise.targetMuscles?.[0] || 'Quads & Balance'}</span>
            </div>
          </div>
        );

      case 'calf-raises':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#0E1929]/90 via-[#0E1624]/85 to-[#1B1D2C]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#38BDF8]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="50" cy="18" r="6.5" strokeWidth="2.5" />
              <path d="M50 25 v28 M36 35 l14 8 l14-8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M44 53 v28 l-4 7 M56 53 v28 l4 7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M35 88 h10 M55 88 h10" stroke="#6D28D9" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M22 65 L22 50 M18 54 L22 50 L26 54" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#6D28D9]" />
              <span>{exercise.targetMuscles?.[0] || 'Calves & Ankles'}</span>
            </div>
          </div>
        );

      case 'knee-raises':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#141724]/90 via-[#0F172A]/85 to-[#0D232A]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#2DD4BF]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="50" cy="18" r="6.5" strokeWidth="2.5" />
              <path d="M50 25 v28 M36 36 l14 10 l14-10" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M46 53 v35" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M54 53 l16 -2 l0 18" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="70" cy="51" r="3.2" fill="#B91C1C" stroke="none" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#B91C1C]" />
              <span>{exercise.targetMuscles?.[0] || 'Core & Abs'}</span>
            </div>
          </div>
        );

      case 'jumping-jacks':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#161923]/90 via-[#0F1826]/85 to-[#102432]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#F59E0B]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="50" cy="24" r="6.5" strokeWidth="2.5" />
              <path d="M50 31 v26" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M50 36 L26 16 M50 36 L74 16" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M50 57 L30 86 M50 57 L70 86" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="26" cy="16" r="3" fill="#D97706" stroke="none" />
              <circle cx="74" cy="16" r="3" fill="#D97706" stroke="none" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#D97706]" />
              <span>{exercise.targetMuscles?.[0] || 'Full Body & Cardio'}</span>
            </div>
          </div>
        );

      case 'upright-dumbbell-row':
      case 'forward-dumbbell-row':
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#0D1A28]/90 via-[#0E1824]/85 to-[#0E292A]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#2DD4BF]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <circle cx="50" cy="20" r="6.5" strokeWidth="2.5" />
              <path d="M50 28 v28 M36 38 h28 M36 38 l-10 -14 M64 38 l10 -14 M45 56 l-6 30 M55 56 l6 30" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="26" cy="24" r="3.5" fill={accent} stroke="none" />
              <circle cx="74" cy="24" r="3.5" fill={accent} stroke="none" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#0D9488]" />
              <span>{exercise.targetMuscles?.[0] || 'Upper Body Strength'}</span>
            </div>
          </div>
        );

      case 'pushups':
      default:
        return (
          <div className="w-full h-44 bg-gradient-to-br from-[#0E1729]/90 via-[#111A2E]/85 to-[#0F2433]/90 relative flex items-center justify-center overflow-hidden">
            <div className="w-28 h-28 rounded-full bg-[#38BDF8]/15 blur-xl absolute" />
            <svg className="w-24 h-24 text-[#172554] transform transition-transform group-hover:scale-105 duration-500" viewBox="0 0 100 100" fill="none" stroke="currentColor">
              <line x1="12" y1="72" x2="88" y2="72" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="3 3" />
              <circle cx="28" cy="46" r="6" strokeWidth="2.5" />
              <path d="M34 50 L58 54 L82 70" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M36 51 L30 60 L35 72" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="31" y="70" width="8" height="4" rx="1.5" fill="#172554" />
              <rect x="79" y="69" width="6" height="5" rx="1.5" fill="#172554" />
            </svg>
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-sm text-[11px] font-semibold text-[#172554] border border-[#DCE3F0] shadow-sm">
              <Target className="w-3 h-3 text-[#172554]" />
              <span>{exercise.targetMuscles?.[0] || 'Chest, Triceps & Core'}</span>
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className={`calm-card group flex flex-col justify-between overflow-hidden relative ${
        isSelected ? 'ring-2 ring-[#6D28D9] border-[#6D28D9]' : ''
      }`}
    >
      {/* Top Pillar Color Accent Bar */}
      <div className="h-1.5 w-full transition-all duration-300 group-hover:h-2" style={{ backgroundColor: accent }} />

      {/* Pillar Badge */}
      {exercise.pillarLabel && (
        <span
          className="absolute top-5 left-4 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider text-white shadow-sm"
          style={{ backgroundColor: accent }}
        >
          {exercise.pillarLabel}
        </span>
      )}

      {/* Favorite Heart Toggle */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite && onToggleFavorite(exercise.id);
        }}
        className="absolute top-5 right-4 z-10 p-2 rounded-full bg-[#FFFFFF]/95 hover:bg-[#FFFFFF] text-[#475569] hover:text-[#B91C1C] shadow-sm transition-colors border border-[#DCE3F0]"
        aria-label={isFavorite ? 'Remove from favorites' : 'Save as favorite'}
      >
        <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
      </button>

      {/* Visual Header */}
      {renderCardIllustration()}

      {/* Card Content */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
              {exercise.category}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${difficultyStyles[exercise.difficulty]}`}>
              {exercise.difficulty}
            </span>
          </div>

          <h3 className="text-xl font-extrabold text-[#172554] tracking-tight group-hover:text-[#6D28D9] transition-colors">
            {exercise.name}
          </h3>

          <p className="text-xs text-[#475569] mt-2 line-clamp-2 leading-relaxed">
            {exercise.shortDescription}
          </p>

          {/* Muscle Tags & Rep Range */}
          <div className="flex flex-wrap items-center gap-1.5 mt-4">
            <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-[#F4F6FB] text-[#172554] font-semibold border border-[#DCE3F0]">
              <Clock className="w-3 h-3 text-[#D97706]" />
              <span>{exercise.repRange}</span>
            </span>

            {exercise.targetMuscles.slice(0, 2).map((muscle, idx) => (
              <span
                key={idx}
                className="text-[11px] px-2.5 py-1 rounded-full bg-[#EDE9FE]/60 text-[#172554] border border-[#DDD6FE]"
              >
                {muscle}
              </span>
            ))}
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
          <button
            onClick={() => onSelect(exercise)}
            className={`w-full py-3 px-4 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-all duration-300 ${
              isSelected
                ? 'bg-[#6D28D9] text-white shadow-sm'
                : 'bg-[#172554] hover:bg-[#6D28D9] text-white shadow-sm'
            }`}
          >
            {isSelected ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Selected • Continue</span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Video Guide &amp; Track</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
