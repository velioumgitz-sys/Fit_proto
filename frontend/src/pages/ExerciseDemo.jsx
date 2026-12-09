import React, { useState, useEffect } from 'react';
import VideoPlayer from '../components/VideoPlayer';
import { 
  ArrowLeft, ArrowRight, CheckCircle2, AlertCircle, 
  Wind, ShieldCheck, Sparkles, Compass, Eye, Activity, 
  CheckSquare, Square, Video, UploadCloud, Info 
} from 'lucide-react';
import { generateProceduralExerciseVideo } from '../utils/sampleVideos';

export default function ExerciseDemo({
  exercise,
  onStartLiveSession,
  onProceedToUpload,
  onBack
}) {
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [checkedPoints, setCheckedPoints] = useState({});
  const [activeTab, setActiveTab] = useState('instructions');
  const [activeJointHighlight, setActiveJointHighlight] = useState('all');

  useEffect(() => {
    let isMounted = true;
    generateProceduralExerciseVideo(exercise.id, false, 5).then((url) => {
      if (isMounted) setDemoVideoUrl(url);
    });
    return () => { isMounted = false; };
  }, [exercise.id]);

  const togglePointCheck = (idx) => {
    setCheckedPoints(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Tracked joints for this exercise
  const trackedJoints = exercise.id === 'pushups' ? [
    { id: 'elbows', name: 'Elbows', role: 'Maintains 45° arrow angle relative to ribs; flexes to 90° chest-to-floor depth', idealAngle: '90° at bottom' },
    { id: 'wrists', name: 'Wrists & Hands', role: 'Placed directly beneath shoulders with even palm pressure to distribute pushing force', idealAngle: 'Stacked base' },
    { id: 'hips', name: 'Hips & Core', role: 'Maintains rigid unbroken plank line; eliminates hip sag or piking', idealAngle: '180° plank' },
    { id: 'shoulders', name: 'Shoulders & Scapulae', role: 'Retracts at chest depth; protracts smoothly at high plank lockout', idealAngle: 'Smooth glide' }
  ] : exercise.id === 'jumping-jacks' ? [
    { id: 'shoulders', name: 'Shoulders & Wrists', role: 'Sweeps arms smoothly overhead above shoulder level in full arc', idealAngle: 'Overhead reach' },
    { id: 'hips', name: 'Hips & Core', role: 'Keeps torso centered and upright during rhythmic hops', idealAngle: 'Balanced core' },
    { id: 'knees', name: 'Knees', role: 'Stays soft on landing to absorb impact smoothly', idealAngle: '165° soft bend' },
    { id: 'ankles', name: 'Ankles & Feet', role: 'Steps or hops cleanly wide and back together in sync with arms', idealAngle: 'Light landing' }
  ] : exercise.id === 'calf-raises' ? [
    { id: 'ankles', name: 'Ankles & Heels', role: 'Lifts heels smoothly onto the balls of the feet without rolling outward', idealAngle: 'Full heel lift' },
    { id: 'knees', name: 'Knees', role: 'Remains tall and softly extended so calves do the lifting work', idealAngle: '175° tall' },
    { id: 'hips', name: 'Hips & Balance', role: 'Rises straight upward vertically without leaning forward', idealAngle: 'Vertical rise' },
    { id: 'shoulders', name: 'Shoulders & Posture', role: 'Stays relaxed and level for steady standing balance', idealAngle: 'Level stance' }
  ] : exercise.id === 'knee-raises' ? [
    { id: 'hips', name: 'Hips & Core', role: 'Engages lower abdominals to drive the knee up without leaning back', idealAngle: '90° hip flexion' },
    { id: 'knees', name: 'Raised Knee', role: 'Lifts smoothly up toward hip height on alternating sides', idealAngle: 'Hip level' },
    { id: 'ankles', name: 'Standing Foot', role: 'Grounds firmly into the floor for single-leg stability', idealAngle: 'Grounded base' },
    { id: 'shoulders', name: 'Chest & Spine', role: 'Stays upright and proud rather than curling down toward the knee', idealAngle: '178° upright' }
  ] : exercise.id === 'lunges' ? [
    { id: 'knees', name: 'Front & Back Knees', role: 'Front knee bends toward 90° in line with toes without caving inward', idealAngle: '90° front bend' },
    { id: 'hips', name: 'Hips & Pelvis', role: 'Drops straight down between both legs with hips square forward', idealAngle: 'Level pelvis' },
    { id: 'ankles', name: 'Front Heel & Foot', role: 'Presses through the front heel to drive smoothly back to standing', idealAngle: 'Flat heel' },
    { id: 'shoulders', name: 'Torso & Spine', role: 'Maintains a proud upright torso over your hips', idealAngle: 'Upright spine' }
  ] : [
    { id: 'hips', name: 'Hips & Pelvis', role: 'Maintains neutral hinge and prevents posterior pelvic tuck ("butt wink")', idealAngle: '85° - 90°' },
    { id: 'knees', name: 'Knees', role: 'Tracks directly over 2nd & 3rd toes; prevents inward valgus collapse', idealAngle: '88° at depth' },
    { id: 'ankles', name: 'Ankles & Feet', role: 'Grounds tripod foot pressure; ensures heels remain firmly planted', idealAngle: 'Stable base' },
    { id: 'shoulders', name: 'Shoulders & Spine', role: 'Retracts scapulae and braces cervical spine against excessive flexion', idealAngle: '0° spinal torque' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">

      {/* Studio Banner Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 sm:p-7 mb-8 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              onClick={onBack}
              className="p-2.5 rounded-full glass-dark hover:bg-white/20 text-white transition-all hover:scale-105"
              title="Back to Exercise Selection"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#FCD34D]">
                Step-by-Step Preparation • {exercise.category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                {exercise.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-4 py-2 rounded-full glass-dark self-start sm:self-auto">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: exercise.accentColor || '#6D28D9' }}
            />
            <span className="text-xs text-[#CBD5E1]">Target:</span>
            <span className="text-xs font-extrabold text-white">{exercise.repRange}</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Video Player (Left) & Instructions / Joint Guide (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column (7 cols): Reference Exercise Video Player */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="calm-card p-2 bg-[#FFFFFF] overflow-hidden">
            {demoVideoUrl ? (
              <VideoPlayer
                src={demoVideoUrl}
                title={`Movement Demonstration – ${exercise.name}`}
                exerciseId={exercise.id}
                isUserWithError={false}
                showSkeletonDefault={true}
                watermarkBadge="REFERENCE STANDARD"
                accentColor="#16A34A"
                autoPlay={true}
              />
            ) : (
              <div className="aspect-video w-full rounded-2xl bg-[#F4F6FB] flex items-center justify-center text-xs text-[#475569]">
                Preparing studio demonstration...
              </div>
            )}
          </div>

          {/* Interactive Joint Guide Box */}
          <div className="calm-card p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#6D28D9]" />
                <h3 className="text-sm font-bold text-[#172554]">Key Tracked Anatomical Joints</h3>
              </div>
              <span className="text-[11px] text-[#475569]">MediaPipe 3D Landmarks</span>
            </div>

            <p className="text-xs text-[#475569] mb-4">
              During {exercise.name}, FormFit actively observes four major joint systems to safeguard your body and verify optimal mechanics:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trackedJoints.map((joint) => (
                <div 
                  key={joint.id}
                  onClick={() => setActiveJointHighlight(joint.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    activeJointHighlight === joint.id
                      ? 'bg-[#EDE9FE]/50 border-[#6D28D9] shadow-sm'
                      : 'bg-[#FFFFFF] border-[#DCE3F0] hover:border-[#6D28D9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-bold text-[#172554]">{joint.name}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#16A34A] border border-[#DCE3F0]">
                      {joint.idealAngle}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    {joint.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Instructions & Practice Start */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#F4F6FB] border border-[#DCE3F0]">
            <button
              onClick={() => setActiveTab('instructions')}
              className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
                activeTab === 'instructions'
                  ? 'bg-[#FFFFFF] text-[#172554] shadow-sm'
                  : 'text-[#475569] hover:text-[#172554]'
              }`}
            >
              1. Form Guidelines
            </button>
            <button
              onClick={() => setActiveTab('checkpoints')}
              className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
                activeTab === 'checkpoints'
                  ? 'bg-[#FFFFFF] text-[#172554] shadow-sm'
                  : 'text-[#475569] hover:text-[#172554]'
              }`}
            >
              2. Checklist ({Object.values(checkedPoints).filter(Boolean).length}/{exercise.keyMovementPoints.length})
            </button>
          </div>

          {/* TAB 1: Detailed Instructions */}
          {activeTab === 'instructions' && (
            <div className="flex flex-col gap-3.5 text-sm">
              
              {/* Starting Position */}
              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] shadow-sm">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9] block mb-1">
                  1. Starting Position
                </span>
                <p className="text-[#172554] text-xs sm:text-sm leading-relaxed">
                  {exercise.instructions.startingPosition}
                </p>
              </div>

              {/* Body Posture */}
              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] shadow-sm">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9] block mb-1">
                  2. Balanced Posture
                </span>
                <p className="text-[#172554] text-xs sm:text-sm leading-relaxed">
                  {exercise.instructions.bodyPosture}
                </p>
              </div>

              {/* Hand Positioning & Movement Direction */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] shadow-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] block mb-1">
                    3. Hand Placement
                  </span>
                  <p className="text-[#172554] text-xs leading-relaxed">
                    {exercise.instructions.handPositioning}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] shadow-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] block mb-1">
                    4. Movement Flow
                  </span>
                  <p className="text-[#172554] text-xs leading-relaxed">
                    {exercise.instructions.movementDirection}
                  </p>
                </div>
              </div>

              {/* Breathing Technique */}
              <div className="p-4 rounded-2xl bg-[#E5F0F5]/50 border border-[#C5DCE6] flex items-start gap-3">
                <Wind className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#172554] block mb-0.5">
                    5. Breathwork Cadence
                  </span>
                  <p className="text-[#172554] text-xs leading-relaxed">
                    {exercise.instructions.breathing}
                  </p>
                </div>
              </div>

              {/* Common Mistakes & Safety Tips */}
              <div className="p-4 rounded-2xl bg-[#FFF8E1] border border-[#FFE082]">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-4 h-4 text-[#D97706]" />
                  <span className="text-xs font-bold text-[#D97706] uppercase tracking-wide">
                    6. Safety Guidance
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#172554]">
                  {exercise.instructions.commonMistakes.map((mistake, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#D97706] font-bold">•</span>
                      <span>{mistake}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          )}

          {/* TAB 2: Checkpoint Checklist */}
          {activeTab === 'checkpoints' && (
            <div className="calm-card p-6 flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold text-[#172554]">Movement Awareness Checklist</h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Check each item as you embody the posture before starting your camera session.
                </p>
              </div>

              <div className="space-y-2.5">
                {exercise.keyMovementPoints.map((point, idx) => {
                  const isChecked = !!checkedPoints[idx];
                  return (
                    <div
                      key={idx}
                      onClick={() => togglePointCheck(idx)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                        isChecked
                          ? 'bg-[#EDE9FE]/50 border-[#6D28D9] text-[#172554]'
                          : 'bg-[#FFFFFF] border-[#DCE3F0] hover:border-[#6D28D9] text-[#172554]'
                      }`}
                    >
                      <button className="mt-0.5 shrink-0 text-[#6D28D9]">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 fill-[#EDE9FE]" />
                        ) : (
                          <Square className="w-4 h-4 text-[#475569]" />
                        )}
                      </button>
                      <span className={`text-xs leading-relaxed ${isChecked ? 'line-through text-[#475569]' : ''}`}>
                        {point}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* "Ready to Begin?" Actions */}
          <div className="calm-card p-6 bg-[#FFFFFF] flex flex-col gap-3">
            <h4 className="text-sm font-bold text-[#172554]">Ready to Begin?</h4>
            <p className="text-xs text-[#475569] -mt-1">
              Choose how you would like to analyze your movement today:
            </p>

            <button
              onClick={onStartLiveSession}
              className="w-full py-3.5 px-6 rounded-full font-extrabold text-xs btn-shimmer text-white shadow-md flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <Video className="w-4 h-4 text-[#FCD34D]" />
              <span>Start Live Camera Coach</span>
            </button>

            <button
              onClick={onProceedToUpload}
              className="w-full py-3 px-6 rounded-full font-bold text-xs bg-[#172554] hover:bg-[#1E3A8A] text-white shadow-sm flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
            >
              <UploadCloud className="w-4 h-4 text-[#FCD34D]" />
              <span>Or Upload Video for Analysis</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
