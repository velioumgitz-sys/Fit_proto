import React, { useState, useEffect, useRef } from 'react';
import VideoPlayer from '../components/VideoPlayer';
import { 
  ArrowLeft, ArrowRight, ChevronRight, CheckCircle2, AlertCircle, 
  Wind, ShieldCheck, Sparkles, Compass, Eye, Activity, 
  CheckSquare, Square, Video, UploadCloud, Info, Film 
} from 'lucide-react';
import { generateProceduralExerciseVideo } from '../utils/sampleVideos';
import { GET_DEMO_VIDEO_URL } from '../data/exercises';
import { resolveTrackingProfileId, getTrackedJointsForExercise } from '../utils/exerciseGuidance';

export default function ExerciseDemo({
  exercise,
  onStartLiveSession,
  onProceedToUpload,
  onBack
}) {
  const trackId = resolveTrackingProfileId(exercise);
  const staticMappedUrl = GET_DEMO_VIDEO_URL(exercise.id) || GET_DEMO_VIDEO_URL(trackId);
  const [demoPage, setDemoPage] = useState(1); // 1 = Video + Uses + What Not To Do | 2 = Tracked Angles + Mode Selection
  const [demoVideoUrl, setDemoVideoUrl] = useState(staticMappedUrl || '');
  const [videoSourceType, setVideoSourceType] = useState(staticMappedUrl ? 'real' : 'loading'); // 'real' | 'custom' | 'synthetic' | 'loading' | 'error'
  const [demoError, setDemoError] = useState('');
  const [checkedPoints, setCheckedPoints] = useState({});
  const [activeTab, setActiveTab] = useState('instructions');
  const [activeJointHighlight, setActiveJointHighlight] = useState('all');
  const customDemoInputRef = useRef(null);

  useEffect(() => {
    setDemoPage(1);
  }, [exercise.id]);

  useEffect(() => {
    let isMounted = true;
    setDemoError('');

    const mapped = GET_DEMO_VIDEO_URL(exercise.id) || GET_DEMO_VIDEO_URL(trackId);
    if (mapped) {
      setDemoVideoUrl(mapped);
      setVideoSourceType('real');
      return () => { isMounted = false; };
    }

    setDemoVideoUrl('');
    setVideoSourceType('loading');

    const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    const candidateUrl = `${cleanBase}videos/${exercise.id}.mp4`;

    const resolveDemoVideo = async () => {
      try {
        const res = await fetch(candidateUrl, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.startsWith('video/')) {
          if (isMounted) {
            setDemoVideoUrl(candidateUrl);
            setVideoSourceType('real');
          }
          return;
        }
      } catch {
        // Ignore network/HEAD check issues and fall back to procedural preview
      }

      try {
        const url = await generateProceduralExerciseVideo(trackId, false, 4);
        if (isMounted) {
          setDemoVideoUrl(url);
          setVideoSourceType('synthetic');
        }
      } catch (err) {
        if (isMounted) {
          setVideoSourceType('error');
          setDemoError(err?.message || 'Unable to generate demonstration video in this browser.');
        }
      }
    };

    resolveDemoVideo();
    return () => { isMounted = false; };
  }, [exercise.id, trackId]);

  const handleCustomDemoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setDemoError('');
    setDemoVideoUrl(objectUrl);
    setVideoSourceType('custom');
  };

  const togglePointCheck = (idx) => {
    setCheckedPoints(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Tracked joints for this exercise
  const trackedJoints = getTrackedJointsForExercise({ ...exercise, trackingProfileId: trackId });

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 animate-fade-in">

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

      {/* 3-Step Flow Stepper */}
      <div className="mb-6 flex flex-wrap items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setDemoPage(1)}
          className={`px-4 py-2 rounded-full text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-2 ${
            demoPage === 1
              ? 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#14B8A6] border-transparent text-white shadow-md'
              : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">1</span>
          <span>Video, Uses &amp; What Not To Do</span>
        </button>

        <ChevronRight className="w-4 h-4 text-white/40 hidden sm:block" />

        <button
          type="button"
          onClick={() => setDemoPage(2)}
          className={`px-4 py-2 rounded-full text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-2 ${
            demoPage === 2
              ? 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#14B8A6] border-transparent text-white shadow-md'
              : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">2</span>
          <span>Tracked Angles &amp; Mode</span>
        </button>

        <ChevronRight className="w-4 h-4 text-white/40 hidden sm:block" />

        <div className="px-4 py-2 rounded-full text-xs font-bold border border-white/15 bg-white/[0.06] text-white/75 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[11px]">3</span>
          <span>Video Tracker &amp; Result</span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PAGE 1: VIDEO + USES + WHAT NOT TO DO                                 */}
      {/* ===================================================================== */}
      {demoPage === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Left Column (7 cols): Reference Exercise Video Player + Uses */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="calm-card p-2 bg-[#FFFFFF] overflow-hidden">
              {demoVideoUrl ? (
                <VideoPlayer
                  src={demoVideoUrl}
                  title={`Movement Demonstration – ${exercise.name}`}
                  exerciseId={trackId}
                  isUserWithError={false}
                  showSkeletonDefault={videoSourceType === 'synthetic'}
                  watermarkBadge={
                    videoSourceType === 'real'
                      ? 'STUDIO VIDEO DEMO'
                      : videoSourceType === 'custom'
                        ? 'CUSTOM DEMO VIDEO'
                        : 'SYNTHETIC PREVIEW'
                  }
                  accentColor="#16A34A"
                  autoPlay={true}
                />
              ) : (
                <div className="aspect-video w-full rounded-2xl bg-[#F4F6FB] flex flex-col items-center justify-center gap-3 p-6 text-center">
                  {videoSourceType === 'error' ? (
                    <>
                      <AlertCircle className="w-7 h-7 text-[#D97706]" />
                      <p className="text-xs font-semibold text-[#172554] max-w-sm">
                        {demoError || 'No uploaded studio video for this exercise yet.'}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[#475569]">Preparing studio demonstration...</p>
                  )}
                </div>
              )}

              <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#6D28D9]" />
                  {videoSourceType === 'real'
                    ? 'Playing uploaded studio demonstration video.'
                    : videoSourceType === 'custom'
                      ? 'Playing your locally selected demo video.'
                      : 'No studio MP4 uploaded for this movement yet (showing AI guide preview).'}
                </span>
                <input
                  ref={customDemoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleCustomDemoFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => customDemoInputRef.current?.click()}
                  className="px-3 py-1 rounded-full bg-[#F4F6FB] hover:bg-[#EDE9FE] border border-[#DCE3F0] text-[#172554] font-bold transition-colors cursor-pointer"
                >
                  Load Local Demo Video
                </button>
              </div>
            </div>

            {/* Exercise Uses & Benefits Card */}
            <div className="calm-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#16A34A]">
                  Uses &amp; Benefits
                </span>
                <span className="text-[11px] font-bold text-[#475569]">
                  {exercise.difficulty} • {exercise.repRange}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#172554] leading-relaxed">
                {exercise.shortDescription}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {(exercise.targetMuscles || []).map((muscle) => (
                  <span
                    key={muscle}
                    className="px-3 py-1 rounded-full bg-[#EDE9FE] text-[#172554] text-[11px] font-bold"
                  >
                    {muscle}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Form Guidelines, What Not To Do & Next Step CTA */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#F4F6FB] border border-[#DCE3F0]">
              <button
                onClick={() => setActiveTab('instructions')}
                className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                  activeTab === 'instructions'
                    ? 'bg-[#FFFFFF] text-[#172554] shadow-sm'
                    : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                1. Form &amp; What Not To Do
              </button>
              <button
                onClick={() => setActiveTab('checkpoints')}
                className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                  activeTab === 'checkpoints'
                    ? 'bg-[#FFFFFF] text-[#172554] shadow-sm'
                    : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                2. Checklist ({Object.values(checkedPoints).filter(Boolean).length}/{(exercise.keyMovementPoints || []).length})
              </button>
            </div>

            {activeTab === 'instructions' && (
              <div className="flex flex-col gap-3 text-sm">
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] shadow-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] block mb-1">
                    Starting Position &amp; Posture
                  </span>
                  <p className="text-[#172554] text-xs leading-relaxed">
                    {exercise.instructions?.startingPosition || 'Set up in a balanced starting stance.'} {exercise.instructions?.bodyPosture || ''}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#DCE3F0] shadow-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488] block mb-1">
                    Movement Flow
                  </span>
                  <p className="text-[#172554] text-xs leading-relaxed">
                    {exercise.instructions?.movementDirection || exercise.shortDescription}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] flex items-start gap-3">
                  <Wind className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#172554] block mb-0.5">
                      Breathwork Cadence
                    </span>
                    <p className="text-[#172554] text-xs leading-relaxed">
                      {exercise.instructions?.breathing || 'Inhale during controlled lowering; exhale steadily through effort.'}
                    </p>
                  </div>
                </div>

                {/* What Not To Do */}
                <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA]">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-[#B91C1C]" />
                    <span className="text-xs font-extrabold text-[#B91C1C] uppercase tracking-wide">
                      What Not To Do (Avoid These Mistakes)
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#172554]">
                    {(exercise.instructions?.commonMistakes || []).map((mistake, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#B91C1C] font-bold">✕</span>
                        <span>{mistake}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'checkpoints' && (
              <div className="calm-card p-6 flex flex-col gap-4">
                <div>
                  <h3 className="text-sm font-bold text-[#172554]">Movement Awareness Checklist</h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Review each key point before advancing to joint angle setup.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {(exercise.keyMovementPoints || []).map((point, idx) => {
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
                        <button type="button" className="mt-0.5 shrink-0 text-[#6D28D9]">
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

            <button
              type="button"
              onClick={() => setDemoPage(2)}
              className="w-full py-4 px-6 rounded-full font-extrabold text-sm btn-shimmer text-white shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span>Next: Tracked Angles &amp; Start Option</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PAGE 2: TRACKED ANATOMICAL ANGLES + VIDEO TRACKER OR UPLOAD CHOICE    */}
      {/* ===================================================================== */}
      {demoPage === 2 && (
        <div className="space-y-6">
          {/* Interactive Joint Guide Box (Second Pic) */}
          <div className="calm-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#6D28D9]" />
                <h2 className="text-lg sm:text-xl font-black text-[#172554]">
                  Key Tracked Anatomical Joints &amp; Angles
                </h2>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9]">
                MediaPipe 33-Joint 3D Tracking
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#475569] mb-5">
              During {exercise.name}, FormFit actively monitors these four joint angles in real time to verify depth, protect your joints, and detect fatigue:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {trackedJoints.map((joint) => (
                <div
                  key={joint.id}
                  onClick={() => setActiveJointHighlight(joint.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    activeJointHighlight === joint.id
                      ? 'bg-[#EDE9FE]/55 border-[#6D28D9] shadow-sm'
                      : 'bg-[#FFFFFF] border-[#DCE3F0] hover:border-[#6D28D9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-sm font-extrabold text-[#172554]">{joint.name}</span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0]">
                      {joint.idealAngle}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {joint.role}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2 Tracking Mode Choice: Live Video Tracker OR Upload Video */}
          <div className="calm-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-[#172554]">
                  Choose How You Want to Track {exercise.name}
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Select real-time camera tracking (12 reps/set × 3 sets with 30s guided rest) or upload a recorded video for analysis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoPage(1)}
                className="px-4 py-2 rounded-full bg-[#F4F6FB] hover:bg-[#EDE9FE] border border-[#DCE3F0] text-xs font-bold text-[#172554] self-start sm:self-auto flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Demo Video</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={onStartLiveSession}
                className="p-6 rounded-3xl bg-gradient-to-br from-[#0F172A] to-[#1E1B4B] text-white text-left border border-white/15 hover:border-[#38BDF8] shadow-xl transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-2xl bg-[#6D28D9] flex items-center justify-center">
                    <Video className="w-5 h-5 text-[#FCD34D]" />
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
                    Step 3 • Live Video Tracker
                  </span>
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">Start Live Camera Video Tracker</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Counts 12 reps per set, enforces a 30-second rest + screen reminder after each set, prompts after 3 sets, and guards against over-capacity fatigue.
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#38BDF8]">
                  <span>Open Live Video Tracker</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={onProceedToUpload}
                className="p-6 rounded-3xl bg-[#F8FAFC] hover:bg-[#EDE9FE]/40 text-left border-2 border-[#DCE3F0] hover:border-[#6D28D9] transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-2xl bg-[#172554] flex items-center justify-center">
                    <UploadCloud className="w-5 h-5 text-[#FCD34D]" />
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#EDE9FE] text-[10px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                    Upload Option
                  </span>
                </div>
                <div>
                  <h4 className="text-lg font-black text-[#172554]">Upload Video for Analysis</h4>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                    Upload an MP4, WebM, or MOV recording of your workout to review joint angles and receive your session-only form score.
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#6D28D9]">
                  <span>Go to Video Upload</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
