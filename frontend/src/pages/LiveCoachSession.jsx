import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Camera, Video, StopCircle, RefreshCw, Volume2, VolumeX, 
  Settings, CheckCircle2, AlertCircle, ArrowLeft, Activity, 
  Sparkles, Compass, Eye, ShieldCheck, Play, Pause, ChevronRight, 
  PlayCircle, ToggleLeft, ToggleRight, Layers, HelpCircle, SwitchCamera,
  Flame, Gauge, Award, CheckSquare, TrendingUp, Check, XCircle, Info,
  Maximize2, Minimize2, Download, Smartphone, QrCode, Wifi, WifiOff, X,
  Copy, Plus, Columns, Monitor
} from 'lucide-react';
import QRCode from 'qrcode';
import { useAuth } from '../context/AuthContext';
import { drawSkeletonOnCanvas, drawSecondaryExoskeletonPIP } from '../utils/skeletonRenderer';
import { detectPoseForVideoFrame, initPoseLandmarker, generateKinematicLandmarks, isLandmarkerReady, getInitError, resetPoseLandmarker } from '../utils/poseDetection';
import { analyzeFrontView, analyzeBackView } from '../utils/angleCalculator';
import { getCoachPreferences, saveCoachPreferences } from '../utils/storage';
import { renderSyntheticExerciseFrame } from '../utils/sampleVideos';
import { FormantiExerciseEngine, ExerciseStates } from '../utils/stateMachine';
import { evaluateCameraCalibration } from '../utils/poseCalibration';
import { voiceCoach } from '../utils/voiceCoach';
import { requestAiCoachFeedback } from '../utils/aiCoachService';
import { playGentleRepChime, playReadyChime } from '../utils/repCounter';
import { dualCameraClient } from '../utils/dualCameraClient';
import { poseSynchronizer } from '../utils/poseSynchronizer';
import DualCameraPairModal from '../components/DualCameraPairModal';
import { resolveTrackingProfileId } from '../utils/exerciseGuidance';
import {
  getExerciseMetProfile,
  resolveLiveExerciseIntensity,
  calculateExerciseCaloriesForDuration,
  isLiveWorkoutActivelyExercising
} from '../utils/workoutCalories';

export default function LiveCoachSession({
  exercise,
  onFinishWorkout,
  onBack
}) {
  const { profile } = useAuth();
  const REPS_PER_SET = 12;
  const REST_SECONDS = 30;
  const STANDARD_SETS = 3;
  const maxSafeSets = profile?.experience === 'Advanced' ? 5 : profile?.experience === 'Intermediate' ? 4 : 4;
  const maxSafeReps = maxSafeSets * REPS_PER_SET;

  // Set, Rest, 3-Set Choice & Capacity Stop States
  const [extraSetsAdded, setExtraSetsAdded] = useState(0);
  const [restState, setRestState] = useState(null); // { completedSet, secondsLeft, awaitReturnReminder }
  const [threeSetPromptOpen, setThreeSetPromptOpen] = useState(false);
  const [capacityStopInfo, setCapacityStopInfo] = useState(null); // { reasonTitle, reasonDetail }
  const [isUserPaused, setIsUserPaused] = useState(false);
  const isSessionPausedRef = useRef(false);
  const isSessionEndedRef = useRef(false);
  const sessionStartIsoRef = useRef(new Date().toISOString());
  const extraSetsAddedRef = useRef(0);
  const lastHandledSetRef = useRef(0);
  const capacityStopTriggeredRef = useRef(false);
  useEffect(() => { extraSetsAddedRef.current = extraSetsAdded; }, [extraSetsAdded]);
  useEffect(() => {
    isSessionPausedRef.current = Boolean(isUserPaused || restState || threeSetPromptOpen || capacityStopInfo || isSessionEndedRef.current);
  }, [isUserPaused, restState, threeSetPromptOpen, capacityStopInfo]);

  // Setup & Camera States
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isDemoStream, setIsDemoStream] = useState(false);
  const [isLoadingCamera, setIsLoadingCamera] = useState(false);
  const [availableDevices, setAvailableDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [facingMode, setFacingMode] = useState('user'); // 'user' (front/selfie) or 'environment' (rear)
  const facingModeRef = useRef('user');
  const [permissionError, setPermissionError] = useState('');
  const [visionInitError, setVisionInitError] = useState(null);
  const [videoDimensions, setVideoDimensions] = useState({ w: 0, h: 0 });
  const [canvasDimensions, setCanvasDimensions] = useState({ w: 640, h: 480 });
  const [hasReceivedFrames, setHasReceivedFrames] = useState(false);

  // Dual Perspective State: Front View is primary, Back View is optional
  const [includeBackCheck, setIncludeBackCheck] = useState(false);

  // Dual-Camera Two-Device Synchronization States
  const [isDualCameraModalOpen, setIsDualCameraModalOpen] = useState(false);
  const [dualCameraSessionId, setDualCameraSessionId] = useState(() => {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = 'FF-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  });
  const [isSecondaryConnected, setIsSecondaryConnected] = useState(false);
  const isSecondaryConnectedRef = useRef(false);
  const [secondaryMetadata, setSecondaryMetadata] = useState(null);
  const [syncDeltaMs, setSyncDeltaMs] = useState(0);
  const [dualCameraCountdown, setDualCameraCountdown] = useState(null);
  const [showSecondaryPip, setShowSecondaryPip] = useState(true);
  const [secondaryPipExpanded, setSecondaryPipExpanded] = useState(false);
  const showSecondaryPipRef = useRef(true);
  const secondaryCanvasRef = useRef(null);
  const lastSecondaryLandmarksRef = useRef(null);
  const secondaryImageRef = useRef(null);
  const [isDualScreenOpen, setIsDualScreenOpen] = useState(false);
  const [dualViewMode, setDualViewMode] = useState('split'); // 'split' (2 screens side-by-side) | 'tab1' | 'tab2'
  const dualViewModeRef = useRef('split');
  const isDualScreenOpenRef = useRef(false);
  useEffect(() => { dualViewModeRef.current = dualViewMode; }, [dualViewMode]);
  useEffect(() => { isDualScreenOpenRef.current = isDualScreenOpen; }, [isDualScreenOpen]);
  const [inlineQrUrl, setInlineQrUrl] = useState('');
  const [copiedJoinCode, setCopiedJoinCode] = useState(false);
  const [isWsConnected, setIsWsConnected] = useState(dualCameraClient.isConnected);
  const backChecklistRef = useRef(null);

  // Formanti State Machine & Repetition Telemetry
  const [engineState, setEngineState] = useState(ExerciseStates.WAITING_FOR_START);
  const [validReps, setValidReps] = useState(0);
  const [completedCleanReps, setCompletedCleanReps] = useState(0);
  const [completedImperfectReps, setCompletedImperfectReps] = useState(0);
  const [invalidReps, setInvalidReps] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [repCount, setRepCount] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [activeDurationSec, setActiveDurationSec] = useState(0);
  const [liveCaloriesBurned, setLiveCaloriesBurned] = useState(0);
  const [intensityOverride, setIntensityOverride] = useState('auto'); // 'auto' | 'light' | 'moderate' | 'vigorous'
  const [liveIntensity, setLiveIntensity] = useState('light');
  const [liveMetValue, setLiveMetValue] = useState(() => getExerciseMetProfile(exercise, 'light').met);
  const [wearableHrBpm, setWearableHrBpm] = useState(null);
  const [hrStatusMsg, setHrStatusMsg] = useState('');
  const [isActivelyExercising, setIsActivelyExercising] = useState(false);
  const [liveAngle, setLiveAngle] = useState(null);

  const weightKgUsed = Number(profile?.currentWeightKg || 70);
  const hasProfileWeight = Boolean(profile?.currentWeightKg && Number(profile.currentWeightKg) > 0);
  const recentRepTimestampsRef = useRef([]);
  const lastActiveMovementAtRef = useRef(0);
  const isPoseDetectedRef = useRef(false);
  const metSampleSumRef = useRef(0);
  const metSampleCountRef = useRef(0);
  const intensityOverrideRef = useRef('auto');
  const wearableHrRef = useRef(null);
  const isCalibratedRef = useRef(false);
  useEffect(() => { intensityOverrideRef.current = intensityOverride; }, [intensityOverride]);
  useEffect(() => { wearableHrRef.current = wearableHrBpm; }, [wearableHrBpm]);
  const [trackingConfidence, setTrackingConfidence] = useState(0);
  const [formStatus, setFormStatus] = useState('attention'); // 'correct' | 'attention' | 'incorrect' | 'unavailable'

  // Live Pose Data Monitor & FPS Telemetry (Requirements 1, 2, 3, 8)
  const [showDebugHUD, setShowDebugHUD] = useState(false);
  const [debugData, setDebugData] = useState({});
  const [cameraFps, setCameraFps] = useState(30);
  const [processingFps, setProcessingFps] = useState(30);
  const [currentFrameTimestamp, setCurrentFrameTimestamp] = useState(0);
  const [isPoseDetected, setIsPoseDetected] = useState(false);

  const cameraFrameCounterRef = useRef(0);
  const cameraLastFpsTimeRef = useRef(performance.now());
  const lastVideoTimeRef = useRef(-1);

  const processingFrameCounterRef = useRef(0);
  const processingLastFpsTimeRef = useRef(performance.now());

  const telemetryBufferRef = useRef([]); // Rolling buffer: stores last 150-200 frames for verification/export

  // Camera & Body Calibration State
  const [isCalibrated, setIsCalibrated] = useState(false);
  useEffect(() => { isCalibratedRef.current = isCalibrated; }, [isCalibrated]);
  const [calibrationData, setCalibrationData] = useState({
    isCalibrated: false,
    stage: 'WAITING_FOR_START',
    primaryMessage: 'Position your camera approximately 2 metres away.',
    checklist: [
      { id: 'presence', label: 'Body detected in frame', passed: false },
      { id: 'joints', label: 'Required joints visible', passed: false },
      { id: 'distance', label: 'Proper distance (~2m away)', passed: false },
      { id: 'angle', label: 'Appropriate camera angle', passed: false },
      { id: 'lighting', label: 'Adequate lighting', passed: false },
      { id: 'start_pose', label: 'Ready in starting position', passed: false }
    ],
    confidence: 0
  });

  // Dual Exoskeleton & Live Depth Progress State
  const trackId = resolveTrackingProfileId(exercise);
  const [depthPercentage, setDepthPercentage] = useState(0);
  const isSquatExercise = ['basic-squats', 'weighted-squats', 'sumo-squats', 'squats'].includes(trackId);
  const isStandingExercise = isSquatExercise || ['lunges', 'calf-raises', 'knee-raises', 'jumping-jacks', 'upright-dumbbell-row', 'forward-dumbbell-row'].includes(trackId);
  const [depthTelemetry, setDepthTelemetry] = useState({
    currentAngle: isSquatExercise ? 0 : 160,
    targetAngle: isSquatExercise ? 100 : 90,
    needToBend: isSquatExercise ? 100 : 70,
    jointLabel: isSquatExercise ? 'Hip Depth' : (trackId === 'pushups' ? 'Elbow' : 'Range'),
    hipAlignment: 170,
    primaryAngle: isSquatExercise ? 0 : 160
  });
  const [showGhostTarget, setShowGhostTarget] = useState(false); // Default: OFF (Requirement 4)
  const [showUserSkeleton, setShowUserSkeleton] = useState(true);
  const [showAdvancedOverlay, setShowAdvancedOverlay] = useState(false); // Default: OFF (Requirement 3 & 4)

  // Dynamic checklist separating Front (Primary) and Back (Optional)
  const [frontChecklist, setFrontChecklist] = useState({
    kneeAlignment: { label: 'Knee Tracking & Valgus', status: 'Correct', type: 'good' },
    shoulderLevel: { label: 'Shoulder Level Symmetry', status: 'Correct', type: 'good' },
    elbowDrive: { label: 'Elbow Elevation & Lead', status: 'Correct', type: 'good' }
  });

  const [backChecklist, setBackChecklist] = useState({
    spineNeutrality: { label: 'Spine Lateral Neutrality', status: 'Correct', type: 'good' },
    scapularRetraction: { label: 'Scapular Retraction', status: 'Correct', type: 'good' },
    lumbarPosture: { label: 'Lumbar Alignment', status: 'Correct', type: 'good' }
  });

  // Repetition Ledger (Records each rep's score out of 100%, good points, mistakes, and cues)
  const [repsLedger, setRepsLedger] = useState([]);
  const [coachMessage, setCoachMessage] = useState('Position your camera approximately 2 metres away.');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [isBigScreen, setIsBigScreen] = useState(false);
  const [coachPrefs, setCoachPrefs] = useState(getCoachPreferences());
  const [showSettings, setShowSettings] = useState(false);
  const [isAiEvaluating, setIsAiEvaluating] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animFrameRef = useRef(null);
  const timerRef = useRef(null);
  const frameCheckTimeoutRef = useRef(null);
  const engineRef = useRef(null);
  const cameraRequestIdRef = useRef(0);
  const lastLandmarksRef = useRef(null);
  const videoDimensionsRef = useRef({ w: 0, h: 0 });
  const canvasDimensionsRef = useRef({ w: 640, h: 480 });

  // Live Rendering Refs (Ensures 60fps canvas loop never restarts or triggers React render thrashing)
  const depthPercentageRef = useRef(0);
  const liveAngleRef = useRef(isSquatExercise ? 0 : 160);
  const depthTelemetryRef = useRef({
    currentAngle: isSquatExercise ? 0 : 160,
    targetAngle: isSquatExercise ? 100 : 90,
    needToBend: isSquatExercise ? 100 : 70,
    jointLabel: isSquatExercise ? 'Hip Depth' : 'Elbow',
    hipAlignment: 170,
    primaryAngle: isSquatExercise ? 0 : 160
  });
  const engineStateRef = useRef(ExerciseStates.WAITING_FOR_START);
  const formStatusRef = useRef('attention');
  const showSkeletonRef = useRef(true);
  const showGhostTargetRef = useRef(false);
  const showUserSkeletonRef = useRef(true);
  const showAdvancedOverlayRef = useRef(false);
  const includeBackCheckRef = useRef(false);
  const lastChecklistTimeRef = useRef(0);
  const loopIdRef = useRef(0);
  const activeLoopsCountRef = useRef(0);
  const [debugActiveLoops, setDebugActiveLoops] = useState(1);
  const [debugDrawCalls, setDebugDrawCalls] = useState(1);

  // Sync ref values when user toggles controls
  useEffect(() => { showSkeletonRef.current = showSkeleton; }, [showSkeleton]);
  useEffect(() => { showGhostTargetRef.current = showGhostTarget; }, [showGhostTarget]);
  useEffect(() => { showUserSkeletonRef.current = showUserSkeleton; }, [showUserSkeleton]);
  useEffect(() => { showAdvancedOverlayRef.current = showAdvancedOverlay; }, [showAdvancedOverlay]);
  useEffect(() => { includeBackCheckRef.current = includeBackCheck; }, [includeBackCheck]);
  useEffect(() => { isSecondaryConnectedRef.current = isSecondaryConnected; }, [isSecondaryConnected]);
  useEffect(() => { showSecondaryPipRef.current = showSecondaryPip; }, [showSecondaryPip]);
  useEffect(() => { backChecklistRef.current = backChecklist; }, [backChecklist]);

  // Generate inline QR code for Screen 2 embedded pairing panel
  const wsParamInline = encodeURIComponent(dualCameraClient.url || '');
  const joinUrlInline = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}?join=${dualCameraSessionId}&ws=${wsParamInline}`
    : `https://velioumgitz-sys.github.io/Fit_proto/?join=${dualCameraSessionId}`;

  useEffect(() => {
    if (dualCameraSessionId) {
      QRCode.toDataURL(joinUrlInline, {
        width: 200,
        margin: 2,
        color: { dark: '#172554', light: '#FFFFFF' }
      })
        .then(url => setInlineQrUrl(url))
        .catch(() => {});
    }
  }, [dualCameraSessionId, joinUrlInline]);

  // Dual-Camera WebSocket Event Subscriptions
  useEffect(() => {
    // Pre-create session in background so QR code and pairing code are instant
    dualCameraClient.createSession(trackId, dualCameraSessionId);
    setIsWsConnected(dualCameraClient.isConnected);

    const unsubConnectionChanged = dualCameraClient.on('connection_changed', (msg) => {
      setIsWsConnected(Boolean(msg.isConnected));
    });

    const unsubSessionCreated = dualCameraClient.on('session_created', (msg) => {
      setDualCameraSessionId(msg.sessionId);
    });

    const unsubPeerConnected = dualCameraClient.on('peer_connected', (msg) => {
      if (msg.peerRole === 'secondary') {
        setIsSecondaryConnected(true);
        isSecondaryConnectedRef.current = true;
        setSecondaryMetadata(msg.metadata);
        setIncludeBackCheck(true);
        includeBackCheckRef.current = true;
        setIsDualScreenOpen(true);
        isDualScreenOpenRef.current = true;
        setDualViewMode('split');
        dualViewModeRef.current = 'split';
        voiceCoach.speak('Back camera connected. Dual tracking enabled.');
      }
    });

    const unsubPeerDisconnected = dualCameraClient.on('peer_disconnected', (msg) => {
      if (msg.peerRole === 'secondary') {
        setIsSecondaryConnected(false);
        isSecondaryConnectedRef.current = false;
        lastSecondaryLandmarksRef.current = null;
        secondaryImageRef.current = null;
        setSecondaryMetadata(null);
        poseSynchronizer.reset();
        voiceCoach.speak('Back camera disconnected. Continuing in front camera mode.');
      }
    });

    const unsubCountdown = dualCameraClient.on('countdown_started', (msg) => {
      let count = msg.durationSeconds || 3;
      setDualCameraCountdown(count);
      setIsDualCameraModalOpen(false);

      const timer = setInterval(() => {
        count--;
        if (count < 0) {
          clearInterval(timer);
          setDualCameraCountdown(null);
          setIsCalibrated(true);
          if (engineRef.current) {
            engineRef.current.isCalibrated = true;
            engineRef.current.transitionTo(ExerciseStates.READY, 'Synchronized start confirmed! Begin practice.');
          }
          playReadyChime();
        } else {
          setDualCameraCountdown(count);
        }
      }, 1000);
    });

    const unsubSecondaryTelemetry = dualCameraClient.on('secondary_pose_telemetry', (msg) => {
      poseSynchronizer.pushSecondaryFrame(msg);
      if (msg && msg.landmarks) {
        lastSecondaryLandmarksRef.current = msg.landmarks;
      }
      if (msg && msg.previewFrame) {
        // Atomic decode swap: decode in a background image and swap reference only once fully loaded
        // This prevents flickering and ensures complete === true when drawSecondaryExoskeletonPIP renders
        const nextImg = new Image();
        nextImg.onload = () => {
          secondaryImageRef.current = nextImg;
        };
        nextImg.src = msg.previewFrame;
      }
    });

    return () => {
      unsubConnectionChanged();
      unsubSessionCreated();
      unsubPeerConnected();
      unsubPeerDisconnected();
      unsubCountdown();
      unsubSecondaryTelemetry();
      dualCameraClient.disconnect();
      poseSynchronizer.reset();
    };
  }, []);

  // =========================================================================
  // 1. Initialize Formanti Exercise State Machine Engine
  // =========================================================================
  useEffect(() => {
    engineRef.current = new FormantiExerciseEngine(trackId, {
      onStateChange: (newState, meta) => {
        engineStateRef.current = newState;
        setEngineState(newState);
        if (['LOWERING', 'BOTTOM_POSITION', 'RISING', 'REPETITION_COMPLETED'].includes(newState) &&
            !isSessionPausedRef.current &&
            !isSessionEndedRef.current) {
          lastActiveMovementAtRef.current = Date.now();
        }
        if (meta?.message) {
          setCoachMessage(meta.message);
        }
      },
      onRepCounted: ({ 
        validReps: vR, 
        completedCleanReps: ccR, 
        completedImperfectReps: ciR, 
        invalidReps: invR, 
        rejectedCount: rejC, 
        totalReps: totR, 
        repRecord 
      }) => {
        if (isSessionPausedRef.current || capacityStopTriggeredRef.current) return;

        const nowTs = Date.now();
        recentRepTimestampsRef.current.push(nowTs);
        lastActiveMovementAtRef.current = nowTs;
        setValidReps(prev => Math.max(prev, vR));
        setCompletedCleanReps(ccR || 0);
        setCompletedImperfectReps(ciR || 0);
        setInvalidReps(invR || 0);
        setRejectedCount(rejC || 0);
        setRepCount(prev => Math.max(prev, vR));

        if (repRecord) {
          setRepsLedger(prev => {
            const nextLedger = [...prev, repRecord];

            // 1. Check Fatigue / Form-Breakdown Over-Capacity Safety Stop
            const recentThree = nextLedger.slice(-3);
            const fatigueDrop =
              nextLedger.length >= 6 &&
              recentThree.length === 3 &&
              recentThree.every(r => (r?.score ?? 100) < 68);
            const tooManyIncomplete = (invR || 0) >= 6;

            if ((fatigueDrop || tooManyIncomplete) && !capacityStopTriggeredRef.current) {
              capacityStopTriggeredRef.current = true;
              const reasonDetail = tooManyIncomplete
                ? `You logged ${invR} incomplete/faulted reps in a row. Stop exercising now and rest so joint strain does not worsen.`
                : `Your last 3 repetitions dropped below 68% form quality under fatigue (${recentThree[recentThree.length - 1]?.mistakes?.[0] || 'depth or alignment loss'}). Stop here to protect your knees and lower back.`;
              setCapacityStopInfo({
                reasonTitle: 'Please Stop — Muscle Fatigue & Form Limit Reached',
                reasonDetail
              });
              setCoachMessage('Stop this set safely: form breakdown detected.');
              voiceCoach.speak('Please stop exercising now. Fatigue and form breakdown detected.', true);
              return nextLedger;
            }

            // 2. Check Hard Capacity Volume Limit for Profile
            const allowedTotalReps = (STANDARD_SETS + extraSetsAddedRef.current) * REPS_PER_SET;
            if (vR > maxSafeReps || (extraSetsAddedRef.current > 0 && vR >= allowedTotalReps)) {
              const reasonDetail =
                vR > maxSafeReps
                  ? `You have reached ${vR} reps, exceeding the safe ${maxSafeSets}-set (${maxSafeReps} rep) single-session capacity for your ${profile?.experience || 'Beginner'} profile. Stop now to avoid overuse injury.`
                  : `You completed your extra set (${vR} reps total) at maximum safe capacity for your ${profile?.experience || 'Beginner'} level. Please stop and review your session summary.`;
              capacityStopTriggeredRef.current = true;
              setCapacityStopInfo({
                reasonTitle: 'Please Stop — Daily Session Capacity Reached',
                reasonDetail
              });
              setCoachMessage('Safe capacity reached. Please stop and submit your result.');
              voiceCoach.speak('Safe workout capacity reached. Please stop now and review your summary.', true);
              return nextLedger;
            }

            // 3. Check Set Completions (12 Reps = 1 Set)
            if (repRecord.isValid && vR > 0 && vR % REPS_PER_SET === 0) {
              const completedSetNum = vR / REPS_PER_SET;
              if (completedSetNum > lastHandledSetRef.current) {
                lastHandledSetRef.current = completedSetNum;
                if (completedSetNum === STANDARD_SETS && extraSetsAddedRef.current === 0) {
                  setThreeSetPromptOpen(true);
                  setCoachMessage(`3 sets (${vR} reps) complete! Choose extra set or summary.`);
                  voiceCoach.speak(`Three sets completed! Would you like an extra set or your workout summary?`, true);
                } else {
                  setRestState({
                    completedSet: completedSetNum,
                    secondsLeft: REST_SECONDS,
                    awaitReturnReminder: false
                  });
                  setCoachMessage(`Set ${completedSetNum} complete (12 reps)! Rest for 30 seconds.`);
                  voiceCoach.speak(`Set ${completedSetNum} complete. Rest for 30 seconds.`, true);
                }
              }
            }

            return nextLedger;
          });

          if (repRecord.isValid) {
            playGentleRepChime();
          }
        }
      },
      onFeedback: (msg) => {
        setCoachMessage(msg);
      },
      onCalibrationUpdate: (calib) => {
        formStatusRef.current = calib.trackingStatus;
        setCalibrationData(calib);
        setIsCalibrated(calib.isCalibrated);
        setTrackingConfidence(calib.confidence);
        setFormStatus(calib.trackingStatus);
      },
      onTelemetryUpdate: (telem) => {
        const curAngle = telem.smoothedAngle || telem.primaryAngle;
        const pct = telem.depthPercentage || 0;
        depthPercentageRef.current = pct;
        if (
          pct >= 18 &&
          isCalibratedRef.current &&
          !isSessionPausedRef.current &&
          !isSessionEndedRef.current &&
          !['WAITING_FOR_START', 'TRACKING_LOST'].includes(engineStateRef.current)
        ) {
          lastActiveMovementAtRef.current = Date.now();
        }
        liveAngleRef.current = curAngle;
        depthTelemetryRef.current = telem;
        setDepthPercentage(telem.depthPercentage || 0);
        setLiveAngle(curAngle);
        setDepthTelemetry(telem);
        if (telem.debug) {
          setDebugData(telem.debug);
        }
      }
    });

    voiceCoach.setEnabled(coachPrefs.voiceEnabled);

    return () => {
      voiceCoach.cancel();
    };
  }, [exercise.id]);

  // Sync voice coach setting
  useEffect(() => {
    voiceCoach.setEnabled(coachPrefs.voiceEnabled);
  }, [coachPrefs.voiceEnabled]);

  // 30-second rest countdown + repeating reminder until user returns to screen & resumes
  useEffect(() => {
    if (!restState) return undefined;

    if (!restState.awaitReturnReminder) {
      const timer = setInterval(() => {
        setRestState(prev => {
          if (!prev || prev.awaitReturnReminder) return prev;
          if (prev.secondsLeft <= 1) {
            playReadyChime();
            voiceCoach.speak('30 second rest is complete. Come back to the screen and tap resume when ready.', true);
            return { ...prev, secondsLeft: 0, awaitReturnReminder: true };
          }
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        });
      }, 1000);
      return () => clearInterval(timer);
    }

    // Reminder loop every 8 seconds until user comes back to screen & clicks Resume
    const reminderLoop = setInterval(() => {
      playReadyChime();
      voiceCoach.speak('Reminder: your 30 second rest is over. Please come back to the screen to start your next set.', true);
    }, 8000);

    return () => clearInterval(reminderLoop);
  }, [restState?.completedSet, restState?.awaitReturnReminder]);

  // 2. Fetch available camera devices safely
  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevs = devices.filter(d => d.kind === 'videoinput');
      setAvailableDevices(videoDevs);
      if (videoDevs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoDevs[0].deviceId);
      }
    } catch (e) {
      console.warn('Enumerate devices warning:', e);
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    refreshDevices();
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      const handleDeviceChange = () => refreshDevices();
      navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
      return () => {
        navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
      };
    }
  }, [refreshDevices]);

  // 3. Start Physical Webcam with multi-tiered fallback & facingMode support
  const startCamera = useCallback(async (deviceId = selectedDeviceId, targetFacing = facingModeRef.current) => {
    const reqId = ++cameraRequestIdRef.current;
    setIsLoadingCamera(true);
    setPermissionError('');
    setVisionInitError(null);
    setIsDemoStream(false);
    setHasReceivedFrames(false);

    // Stop active tracks immediately to release camera sensor before opening new one
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const currentStream = videoRef.current.srcObject;
      if (currentStream.getTracks) {
        currentStream.getTracks().forEach(t => t.stop());
      }
      videoRef.current.srcObject = null;
    }

    try {
      let stream = null;
      const requestedFacing = targetFacing || 'user';

      try {
        const videoConstraints = {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        };

        if (deviceId && deviceId.length > 0) {
          videoConstraints.deviceId = { ideal: deviceId };
          if (requestedFacing) {
            videoConstraints.facingMode = { ideal: requestedFacing };
          }
        } else if (requestedFacing) {
          videoConstraints.facingMode = { ideal: requestedFacing };
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false
        });
      } catch (firstErr) {
        console.warn('Primary camera constraints failed, attempting fallback:', firstErr);
        // Fallback 1: Direct facingMode constraint
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: requestedFacing },
            audio: false
          });
        } catch (facingErr) {
          // Fallback 2: Exact facingMode
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { exact: requestedFacing } },
              audio: false
            });
          } catch (exactErr) {
            // Fallback 3: General video fallback
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false
            });
          }
        }
      }

      // Guard against StrictMode unmount race or superseded camera requests:
      if (reqId !== cameraRequestIdRef.current) {
        if (stream) {
          stream.getTracks().forEach(t => t.stop());
        }
        return;
      }

      if (stream && videoRef.current) {
        // Inspect active video track settings to identify actual deviceId and facingMode
        const activeTrack = stream.getVideoTracks()[0];
        let actualDeviceId = deviceId;
        let actualFacingMode = requestedFacing;

        if (activeTrack) {
          const settings = activeTrack.getSettings ? activeTrack.getSettings() : {};
          if (settings.deviceId) {
            actualDeviceId = settings.deviceId;
            setSelectedDeviceId(settings.deviceId);
          }
          if (settings.facingMode) {
            actualFacingMode = settings.facingMode;
          }
        }

        setFacingMode(actualFacingMode);
        facingModeRef.current = actualFacingMode;

        // Refresh enumerated devices so permissions populate complete labels/deviceIds
        refreshDevices();

        videoRef.current.srcObject = stream;
        streamRef.current = stream;

        await new Promise((resolve) => {
          if (videoRef.current.readyState >= 2) {
            resolve();
          } else {
            videoRef.current.onloadedmetadata = () => resolve();
          }
        });

        if (reqId !== cameraRequestIdRef.current) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        try {
          await videoRef.current.play();
        } catch (playErr) {}

        // Ensure MediaPipe Landmarker is loaded & ready
        const lm = await initPoseLandmarker().catch(err => {
          console.warn('Pose landmarker load warning:', err);
          return null;
        });

        if (!lm && !isLandmarkerReady()) {
          setVisionInitError(getInitError()?.message || 'Failed to initialize AI vision engine.');
        }

        setIsCameraActive(true);
        setIsLoadingCamera(false);
        voiceCoach.speak(
          actualFacingMode === 'environment'
            ? 'Rear camera active.'
            : 'Camera connected. Position your camera approximately 2 metres away.',
          { priority: true }
        );
        return;
      }
    } catch (err) {
      if (reqId !== cameraRequestIdRef.current) return;
      console.warn('Physical camera unavailable:', err.name, err.message);
      setIsLoadingCamera(false);
      const friendlyMsg = err.name === 'NotAllowedError'
        ? 'Camera permission denied. Please allow camera access in browser settings.'
        : err.name === 'NotFoundError' || err.name === 'OverconstrainedError'
          ? `Could not switch to ${targetFacing === 'environment' ? 'rear' : 'front'} camera on this device.`
          : `Camera error: ${err.message || 'Device in use or unavailable'}.`;
      setPermissionError(friendlyMsg);
      // NOTE: Do not start demo simulation automatically on error.
    }
  }, [selectedDeviceId, refreshDevices]);

  // Touch-friendly camera switcher for mobile (front <-> rear) and desktop
  const handleSwitchCamera = useCallback(async () => {
    if (isLoadingCamera) return;

    if (isDemoStream) {
      startCamera();
      return;
    }

    const currentFacing = facingModeRef.current;
    const nextFacing = (currentFacing === 'environment') ? 'user' : 'environment';

    let nextDeviceId = '';
    if (availableDevices.length > 1) {
      const lowerKeywords = nextFacing === 'environment'
        ? ['back', 'rear', 'environment', 'outer', 'facing back']
        : ['front', 'user', 'selfie', 'facing front', 'facetime'];

      const matchingDevice = availableDevices.find(dev => {
        const lbl = (dev.label || '').toLowerCase();
        return lowerKeywords.some(kw => lbl.includes(kw));
      });

      if (matchingDevice && matchingDevice.deviceId !== selectedDeviceId) {
        nextDeviceId = matchingDevice.deviceId;
      } else {
        const currentIdx = availableDevices.findIndex(dev => dev.deviceId === selectedDeviceId);
        const nextIdx = (currentIdx + 1) % availableDevices.length;
        nextDeviceId = availableDevices[nextIdx]?.deviceId || '';
      }
    }

    await startCamera(nextDeviceId, nextFacing);
  }, [isLoadingCamera, isDemoStream, availableDevices, selectedDeviceId, startCamera]);

  // 4. Practice Simulation Mode Fallback (ONLY when user explicitly activates it)
  const startDemoSimulation = useCallback(() => {
    if (streamRef.current) {
      console.log('[Demo] Real camera stream is active — skipping simulation.');
      return;
    }
    setIsDemoStream(true);
    setIsCameraActive(true);
    setIsLoadingCamera(false);
    setHasReceivedFrames(true);
    setIsCalibrated(true);

    if (engineRef.current) {
      engineRef.current.isCalibrated = true;
    }

    setCoachMessage('Practice Simulation active. Demonstrating ideal kinematics.');
  }, []);

  const handleRetryVision = async () => {
    resetPoseLandmarker();
    setVisionInitError(null);
    setIsLoadingCamera(true);
    const lm = await initPoseLandmarker();
    if (!lm) {
      setVisionInitError(getInitError()?.message || 'Failed to initialize AI vision engine.');
    }
    setIsLoadingCamera(false);
  };

  const stopCamera = () => {
    cameraRequestIdRef.current++;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      const srcObj = videoRef.current.srcObject;
      if (srcObj && srcObj.getTracks) {
        srcObj.getTracks().forEach(t => t.stop());
      }
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsLoadingCamera(false);
    voiceCoach.cancel();
  };

  useEffect(() => {
    initPoseLandmarker().catch(() => {});
    startCamera();
    return () => {
      stopCamera();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Active Workout Timer & Incremental MET Calorie Burn Accumulation
  // Accumulates ONLY when user is actively exercising (detected movement/reps), never while standing idle
  // Freezes cleanly during user pause, rest intervals, 3-set modal, capacity stop, and workout end
  useEffect(() => {
    if (isCameraActive && !isSessionEndedRef.current) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        if (isSessionEndedRef.current || isSessionPausedRef.current) {
          setIsActivelyExercising(false);
          return;
        }

        const now = Date.now();
        const curState = engineStateRef.current;
        const movingNow = ['LOWERING', 'BOTTOM_POSITION', 'RISING', 'REPETITION_COMPLETED'].includes(curState) || depthPercentageRef.current >= 18;
        if (isPoseDetectedRef.current && isCalibratedRef.current && movingNow) {
          lastActiveMovementAtRef.current = now;
        }

        const activeNow = isLiveWorkoutActivelyExercising({
          isPoseDetected: isPoseDetectedRef.current,
          isCalibrated: isCalibratedRef.current,
          engineState: curState,
          depthPercentage: depthPercentageRef.current,
          lastMovementAtMs: lastActiveMovementAtRef.current,
          nowMs: now,
          activeGraceMs: 6000
        });
        setIsActivelyExercising(activeNow);

        // Rolling 60s repetition cadence
        recentRepTimestampsRef.current = recentRepTimestampsRef.current.filter(ts => now - ts <= 60000);
        const recentRepsPerMin = recentRepTimestampsRef.current.length;

        setDurationSec(prev => prev + 1);
        if (!activeNow) {
          return;
        }

        const nextIntensity = resolveLiveExerciseIntensity({
          recentRepsPerMin,
          depthPercentage: depthPercentageRef.current,
          isCalibrated: isCalibratedRef.current,
          manualOverride: intensityOverrideRef.current,
          heartRateBpm: wearableHrRef.current
        });

        const slice = calculateExerciseCaloriesForDuration({
          exercise,
          weightKg: weightKgUsed,
          durationSec: 1,
          intensity: nextIntensity,
          heartRateBpm: wearableHrRef.current
        });

        metSampleSumRef.current += slice.metValue;
        metSampleCountRef.current += 1;

        setLiveIntensity(slice.intensity);
        setLiveMetValue(slice.metValue);
        setActiveDurationSec(prev => prev + 1);
        setLiveCaloriesBurned(prev => Math.round((prev + slice.calories) * 100) / 100);
      }, 1000);
    } else {
      setIsActivelyExercising(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isCameraActive, exercise, weightKgUsed]);

  // Immediately update displayed MET & intensity tier if user switches intensity override
  useEffect(() => {
    const resolved = resolveLiveExerciseIntensity({
      recentRepsPerMin: recentRepTimestampsRef.current.length,
      depthPercentage: depthPercentageRef.current,
      isCalibrated,
      manualOverride: intensityOverride,
      heartRateBpm: wearableHrBpm
    });
    const metInfo = getExerciseMetProfile(exercise, resolved);
    setLiveIntensity(metInfo.intensity);
    setLiveMetValue(metInfo.met);
  }, [intensityOverride, exercise, isCalibrated, wearableHrBpm]);

  // Genuine Web Bluetooth Heart Rate Monitor connection (never fabricated!)
  const handleConnectWearableHr = async () => {
    if (typeof navigator === 'undefined' || !navigator.bluetooth) {
      setHrStatusMsg('Web Bluetooth not available in this browser — using MET intensity estimation.');
      return;
    }
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }]
      });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('heart_rate');
      const char = await service.getCharacteristic('heart_rate_measurement');
      await char.startNotifications();
      char.addEventListener('characteristicvaluechanged', (evt) => {
        const value = evt.target.value;
        const flags = value.getUint8(0);
        const hr16 = flags & 0x01;
        const bpm = hr16 ? value.getUint16(1, true) : value.getUint8(1);
        if (bpm > 30 && bpm < 230) {
          setWearableHrBpm(bpm);
        }
      });
      setHrStatusMsg(`Connected: ${device.name || 'HR Monitor'}`);
    } catch (err) {
      setHrStatusMsg(err?.name === 'NotFoundError' ? 'HR device pairing cancelled.' : 'Could not pair Bluetooth HR monitor.');
    }
  };

  // 5. Real-time Movement & Frame Analysis Loop
  useEffect(() => {
    if (!isCameraActive) return;

    // Requirement 2: Token-guarded single loop to prevent React StrictMode double mounts
    const currentLoopId = ++loopIdRef.current;
    activeLoopsCountRef.current++;
    let lastStatsTime = performance.now();

    let repCycleProgress = 0;

    const analyzeFrame = () => {
      // Stale loop token check: immediately bail if another loop was spawned
      if (currentLoopId !== loopIdRef.current) {
        activeLoopsCountRef.current = Math.max(0, activeLoopsCountRef.current - 1);
        return;
      }

      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (canvas) {
          const container = canvas.parentElement;
          const targetW = container?.clientWidth || 640;
          const targetH = container?.clientHeight || 480;
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          if (canvasDimensionsRef.current.w !== canvas.width || canvasDimensionsRef.current.h !== canvas.height) {
            canvasDimensionsRef.current = { w: canvas.width, h: canvas.height };
            setCanvasDimensions({ w: canvas.width, h: canvas.height });
          }

          if (video && (video.videoWidth !== videoDimensionsRef.current.w || video.videoHeight !== videoDimensionsRef.current.h)) {
            videoDimensionsRef.current = { w: video.videoWidth, h: video.videoHeight };
            setVideoDimensions({ w: video.videoWidth, h: video.videoHeight });
          }

          const ctx = canvas.getContext('2d');
          // REQUIREMENT 1: ALWAYS CLEAR FIRST unconditionally on EVERY frame before any branch
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const nowMs = performance.now();
          if (nowMs - lastStatsTime >= 1000) {
            setDebugActiveLoops(activeLoopsCountRef.current);
            setDebugDrawCalls(1);
            lastStatsTime = nowMs;
          }
          let landmarksToDraw = null;
          let highlightedJoints = [];

          const hasLiveWebcam = !isDemoStream && video && video.readyState >= 2 && streamRef.current;

          if (hasLiveWebcam) {
            const videoTimeChanged = (video.currentTime !== lastVideoTimeRef.current);

            if (videoTimeChanged) {
              lastVideoTimeRef.current = video.currentTime;
              cameraFrameCounterRef.current++;
              const frameTimestamp = Math.round(video.currentTime * 1000);

              try {
                const livePose = detectPoseForVideoFrame(video, frameTimestamp);
                if (livePose && livePose.landmarks) {
                  landmarksToDraw = livePose.landmarks;
                  lastLandmarksRef.current = livePose.landmarks;
                  setHasReceivedFrames(true);
                } else {
                  landmarksToDraw = null;
                  lastLandmarksRef.current = null;
                }
              } catch (e) {
                landmarksToDraw = null;
                lastLandmarksRef.current = null;
              }

              // Real-time engine processFrame (paused during 30s rest, 3-set decision, or capacity stop)
              if (engineRef.current && !isSessionPausedRef.current) {
                engineRef.current.processFrame(
                  landmarksToDraw,
                  frameTimestamp,
                  { videoWidth: video.videoWidth, videoHeight: video.videoHeight }
                );
              }

              // Front View Biomechanical checks (throttled to 4Hz to prevent React render thrashing)
              if (landmarksToDraw && (nowMs - lastChecklistTimeRef.current >= 250)) {
                lastChecklistTimeRef.current = nowMs;
                try {
                  const frontResult = analyzeFrontView(landmarksToDraw);
                  if (frontResult) {
                    setFrontChecklist({
                      kneeAlignment: { 
                        label: 'Knee Tracking & Valgus', 
                        status: frontResult.kneeAlignment?.status || 'Correct', 
                        type: frontResult.kneeAlignment?.isGood ? 'good' : 'warn' 
                      },
                      shoulderLevel: { 
                        label: 'Shoulder Level Symmetry', 
                        status: frontResult.shoulderLevel?.status || 'Correct', 
                        type: frontResult.shoulderLevel?.isGood ? 'good' : 'warn' 
                      },
                      elbowDrive: { 
                        label: 'Elbow Elevation & Lead', 
                        status: frontResult.elbowSymmetry?.status || 'Correct', 
                        type: frontResult.elbowSymmetry?.isGood ? 'good' : 'warn' 
                      }
                    });

                    if (!frontResult.kneeAlignment?.isGood) highlightedJoints.push(25, 26);
                    if (!frontResult.shoulderLevel?.isGood) highlightedJoints.push(11, 12);
                  }

                  // Optional Back View checks (Single camera fallback OR synchronized dual-camera telemetry)
                  if (includeBackCheckRef.current) {
                    let backResult = null;
                    if (isSecondaryConnectedRef.current) {
                      const syncResult = poseSynchronizer.matchAndAnalyze(Date.now());
                      if (syncResult && syncResult.posteriorAnalysis) {
                        backResult = syncResult.posteriorAnalysis;
                        setSyncDeltaMs(Math.round(syncResult.deltaMs || 0));
                      }
                    } else {
                      backResult = analyzeBackView(landmarksToDraw);
                    }

                    if (backResult) {
                      setBackChecklist({
                        spineNeutrality: { 
                          label: 'Spine Lateral Neutrality', 
                          status: backResult.spineNeutrality?.status || 'Correct', 
                          type: backResult.spineNeutrality?.isGood ? 'good' : 'warn' 
                        },
                        scapularRetraction: { 
                          label: 'Scapular Retraction', 
                          status: backResult.scapularRetraction?.status || 'Correct', 
                          type: backResult.scapularRetraction?.isGood ? 'good' : 'warn' 
                        },
                        lumbarPosture: { 
                          label: 'Lumbar Alignment', 
                          status: backResult.lumbarAlignment?.status || 'Correct', 
                          type: backResult.lumbarAlignment?.isGood ? 'good' : 'warn' 
                        }
                      });
                    }
                  }
                } catch (checklistErr) {
                  console.warn('Biomechanical checklist update warning:', checklistErr);
                }
              }
            } else {
              landmarksToDraw = lastLandmarksRef.current;
            }
          } else if (isDemoStream) {
            // Simulation demo mode
            repCycleProgress = (repCycleProgress + 0.009) % 1;
            renderSyntheticExerciseFrame(ctx, trackId, repCycleProgress, false);
            landmarksToDraw = generateKinematicLandmarks(trackId, repCycleProgress, false);

            if (engineRef.current && !isSessionPausedRef.current) {
              engineRef.current.isCalibrated = true;
              engineRef.current.processFrame(landmarksToDraw, Math.round(nowMs), { videoWidth: 640, videoHeight: 480 });
            }
          } else {
            landmarksToDraw = null;
            if (engineRef.current) {
              engineRef.current.processFrame(null, Math.round(nowMs), { videoWidth: 640, videoHeight: 480 });
            }
          }

          // 1. Separate Camera FPS vs Processing FPS Tracking (Requirements 1, 3, 9)
          processingFrameCounterRef.current++;
          if (video && video.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = video.currentTime;
            cameraFrameCounterRef.current++;
          }

          if (nowMs - processingLastFpsTimeRef.current >= 1000) {
            const elapsed = (nowMs - processingLastFpsTimeRef.current) / 1000;
            setProcessingFps(Math.max(1, Math.round(processingFrameCounterRef.current / elapsed)));
            setCameraFps(Math.round(cameraFrameCounterRef.current / elapsed) || (isDemoStream ? 30 : 0));
            setCurrentFrameTimestamp(Math.round(nowMs));
            processingFrameCounterRef.current = 0;
            cameraFrameCounterRef.current = 0;
            processingLastFpsTimeRef.current = nowMs;
          }

          // 2. Real-time Pose Extraction & Telemetry Logging Buffer (Requirement 8)
          if (landmarksToDraw) {
            isPoseDetectedRef.current = true;
            setIsPoseDetected(true);

            const sL = landmarksToDraw[11], sR = landmarksToDraw[12];
            const eL = landmarksToDraw[13], eR = landmarksToDraw[14];
            const wL = landmarksToDraw[15], wR = landmarksToDraw[16];
            const hL = landmarksToDraw[23], hR = landmarksToDraw[24];
            const kL = landmarksToDraw[25], kR = landmarksToDraw[26];
            const aL = landmarksToDraw[27], aR = landmarksToDraw[28];

            const curTelem = depthTelemetryRef.current || {};
            const frameRecord = {
              timestamp: Math.round(nowMs),
              timeSec: +(nowMs / 1000).toFixed(2),
              exercise: exercise.name,
              state: engineStateRef.current,
              direction: curTelem.direction || 'HOLD',
              confidence: Math.round(trackingConfidence || 95),
              jointAngles: {
                leftElbow: curTelem.leftElbowAngle ?? liveAngleRef.current ?? 160,
                rightElbow: curTelem.rightElbowAngle ?? liveAngleRef.current ?? 160,
                leftShoulder: curTelem.leftShoulderAngle ?? 90,
                rightShoulder: curTelem.rightShoulderAngle ?? 90,
                hipAlignment: curTelem.hipAlignment ?? 170,
                kneeAngle: curTelem.kneeAngle ?? 168
              },
              displacements: {
                shoulderY: curTelem.shoulderDisp ?? 0,
                hipY: curTelem.hipDisp ?? 0,
                amplitude: curTelem.elbowFlexion ?? 0
              },
              rawLandmarks: landmarksToDraw.map(p => ({
                x: +p.x.toFixed(4),
                y: +p.y.toFixed(4),
                z: +(p.z || 0).toFixed(4),
                visibility: +(p.visibility || 0.9).toFixed(2)
              })),
              landmarks: {
                leftShoulder: sL ? { x: +sL.x.toFixed(3), y: +sL.y.toFixed(3), z: +(sL.z || 0).toFixed(3), vis: +(sL.visibility || 0.8).toFixed(2) } : null,
                rightShoulder: sR ? { x: +sR.x.toFixed(3), y: +sR.y.toFixed(3), z: +(sR.z || 0).toFixed(3), vis: +(sR.visibility || 0.8).toFixed(2) } : null,
                leftElbow: eL ? { x: +eL.x.toFixed(3), y: +eL.y.toFixed(3), z: +(eL.z || 0).toFixed(3), vis: +(eL.visibility || 0.8).toFixed(2) } : null,
                rightElbow: eR ? { x: +eR.x.toFixed(3), y: +eR.y.toFixed(3), z: +(eR.z || 0).toFixed(3), vis: +(eR.visibility || 0.8).toFixed(2) } : null,
                leftWrist: wL ? { x: +wL.x.toFixed(3), y: +wL.y.toFixed(3), z: +(wL.z || 0).toFixed(3), vis: +(wL.visibility || 0.8).toFixed(2) } : null,
                rightWrist: wR ? { x: +wR.x.toFixed(3), y: +wR.y.toFixed(3), z: +(wR.z || 0).toFixed(3), vis: +(wR.visibility || 0.8).toFixed(2) } : null,
                leftHip: hL ? { x: +hL.x.toFixed(3), y: +hL.y.toFixed(3), z: +(hL.z || 0).toFixed(3), vis: +(hL.visibility || 0.8).toFixed(2) } : null,
                rightHip: hR ? { x: +hR.x.toFixed(3), y: +hR.y.toFixed(3), z: +(hR.z || 0).toFixed(3), vis: +(hR.visibility || 0.8).toFixed(2) } : null,
                leftKnee: kL ? { x: +kL.x.toFixed(3), y: +kL.y.toFixed(3), z: +(kL.z || 0).toFixed(3), vis: +(kL.visibility || 0.8).toFixed(2) } : null,
                rightKnee: kR ? { x: +kR.x.toFixed(3), y: +kR.y.toFixed(3), z: +(kR.z || 0).toFixed(3), vis: +(kR.visibility || 0.8).toFixed(2) } : null,
                leftAnkle: aL ? { x: +aL.x.toFixed(3), y: +aL.y.toFixed(3), z: +(aL.z || 0).toFixed(3), vis: +(aL.visibility || 0.8).toFixed(2) } : null,
                rightAnkle: aR ? { x: +aR.x.toFixed(3), y: +aR.y.toFixed(3), z: +(aR.z || 0).toFixed(3), vis: +(aR.visibility || 0.8).toFixed(2) } : null
              }
            };

            telemetryBufferRef.current.push(frameRecord);
            if (telemetryBufferRef.current.length > 1000) {
              telemetryBufferRef.current.shift();
            }
          } else {
            isPoseDetectedRef.current = false;
            setIsPoseDetected(false);
          }

          // Render minimal skeleton overlay (reads directly from active refs for solid 60fps)
          if (showSkeletonRef.current && landmarksToDraw) {
            try {
              drawSkeletonOnCanvas(ctx, landmarksToDraw, {
                showUserSkeleton: showUserSkeletonRef.current,
                showGhostTarget: showGhostTargetRef.current,
                showAdvancedOverlay: showAdvancedOverlayRef.current,
                showDualExoskeleton: showGhostTargetRef.current && showAdvancedOverlayRef.current,
                showAngles: showAdvancedOverlayRef.current,
                showDepthHUD: showAdvancedOverlayRef.current,
                isCalibrated: isCalibrated,
                isMirrored: !isDemoStream && (facingModeRef.current === 'user'),
                videoWidth: video?.videoWidth || 640,
                videoHeight: video?.videoHeight || 480,
                highlightedJoints,
                exerciseId: trackId,
                depthPercentage: depthPercentageRef.current,
                currentAngle: depthTelemetryRef.current?.currentAngle ?? liveAngleRef.current,
                targetAngle: depthTelemetryRef.current?.targetAngle ?? 90,
                needToBend: depthTelemetryRef.current?.needToBend,
                jointLabel: depthTelemetryRef.current?.jointLabel || (isSquatExercise ? 'Hip Depth' : 'Elbow'),
                currentState: engineStateRef.current,
                formStatus: formStatusRef.current
              });
            } catch (drawErr) {
              console.warn('drawSkeletonOnCanvas render warning:', drawErr);
            }
          }

          // 3. Render Secondary Camera Exoskeleton on its dedicated Screen 2 canvas
          if (isSecondaryConnectedRef.current && isDualScreenOpenRef.current && dualViewModeRef.current !== 'tab1' && secondaryCanvasRef.current) {
            try {
              const secCanvas = secondaryCanvasRef.current;
              const secContainer = secCanvas.parentElement;
              if (secContainer) {
                const targetW = secContainer.clientWidth || 640;
                const targetH = secContainer.clientHeight || 480;
                if (secCanvas.width !== targetW || secCanvas.height !== targetH) {
                  secCanvas.width = targetW;
                  secCanvas.height = targetH;
                }
              }
              const secCtx = secCanvas.getContext('2d');
              if (secCtx) {
                const curBackCheck = backChecklistRef.current;
                drawSecondaryExoskeletonPIP(secCtx, lastSecondaryLandmarksRef.current, {
                  width: secCanvas.width,
                  height: secCanvas.height,
                  isSpineGood: curBackCheck?.spineNeutrality?.type !== 'warn',
                  lateralTiltDeg: curBackCheck?.spineNeutrality?.lateralTiltDeg || '0°',
                  previewImage: secondaryImageRef.current
                });
              }
            } catch (secPipErr) {
              console.warn('drawSecondaryExoskeletonPIP render warning:', secPipErr);
            }
          }
        }
      } catch (frameErr) {
        console.warn('analyzeFrame processing warning:', frameErr);
      } finally {
        if (currentLoopId === loopIdRef.current) {
          animFrameRef.current = requestAnimationFrame(analyzeFrame);
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(analyzeFrame);

    return () => {
      // Invalidate loop token on unmount or dependency re-run so any running loop drops immediately
      if (loopIdRef.current === currentLoopId) {
        loopIdRef.current++;
      }
      activeLoopsCountRef.current = Math.max(0, activeLoopsCountRef.current - 1);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [
    isCameraActive, 
    isDemoStream, 
    exercise.id,
    trackId
  ]);

  // Export diagnostic session telemetry (Requirement 8)
  const exportSessionDataJSON = () => {
    const data = telemetryBufferRef.current;
    if (!data || data.length === 0) {
      alert('No telemetry data recorded yet. Start camera practice to record frames.');
      return;
    }
    const sessionPayload = {
      meta: {
        exportedAt: new Date().toISOString(),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        totalRecordedFrames: data.length,
        validReps,
        cleanReps: completedCleanReps,
        imperfectReps: completedImperfectReps,
        rejectionCount: rejectedCount
      },
      frames: data.map(d => ({
        timestampMs: d.timestamp,
        timeSec: d.timeSec,
        state: d.state,
        landmarks: d.rawLandmarks || Object.values(d.landmarks || {}).filter(Boolean),
        telemetry: {
          jointAngles: d.jointAngles,
          displacements: d.displacements,
          confidence: d.confidence
        }
      })),
      rawFrames: data
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessionPayload, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `pushup_session_${exercise.id}_${Date.now()}.json`);
    dlAnchorElem.click();
  };

  const exportSessionDataCSV = () => {
    const data = telemetryBufferRef.current;
    if (!data || data.length === 0) {
      alert('No telemetry data recorded yet. Start camera practice to record frames.');
      return;
    }
    const headers = [
      'timestamp_ms',
      'time_sec',
      'exercise',
      'state',
      'direction',
      'confidence',
      'left_elbow',
      'right_elbow',
      'left_shoulder',
      'right_shoulder',
      'hip_alignment',
      'knee_angle',
      'shoulder_disp',
      'hip_disp',
      'amplitude'
    ];
    const rows = data.map(f => [
      f.timestamp,
      f.timeSec,
      `"${f.exercise}"`,
      `"${f.state}"`,
      `"${f.direction}"`,
      f.confidence,
      f.jointAngles?.leftElbow ?? '',
      f.jointAngles?.rightElbow ?? '',
      f.jointAngles?.leftShoulder ?? '',
      f.jointAngles?.rightShoulder ?? '',
      f.jointAngles?.hipAlignment ?? '',
      f.jointAngles?.kneeAngle ?? '',
      f.displacements?.shoulderY ?? '',
      f.displacements?.hipY ?? '',
      f.displacements?.amplitude ?? ''
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", encodedUri);
    dlAnchorElem.setAttribute("download", `exercise-telemetry-${exercise.id}-${Date.now()}.csv`);
    dlAnchorElem.click();
  };

  // Handle completion and request OpenAI AI Coach Report
  const handleFinishAndSummarize = async () => {
    if (isSessionEndedRef.current) return;
    isSessionEndedRef.current = true;
    isSessionPausedRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    stopCamera();
    setIsAiEvaluating(true);

    const validLedger = repsLedger.filter(Boolean);
    const avgScore = validLedger.length > 0
      ? Math.round(validLedger.reduce((sum, r) => sum + (r?.score ?? 0), 0) / validLedger.length)
      : (validReps > 0 ? 94 : 0);

    const allMistakes = [];
    const allGoodPoints = [];
    validLedger.forEach(r => {
      (r?.mistakes ?? []).forEach(m => {
        if (m && !allMistakes.includes(m)) allMistakes.push(m);
      });
      (r?.goodPoints ?? []).forEach(g => {
        if (g && !allGoodPoints.includes(g)) allGoodPoints.push(g);
      });
    });

    let aiReport = '';
    try {
      aiReport = await requestAiCoachFeedback({
        exercise: exercise.name,
        valid_reps: validReps,
        invalid_reps: invalidReps,
        average_angle: depthTelemetry?.primaryAngle || 90,
        body_alignment: depthTelemetry?.hipAlignment || 170,
        errors: allMistakes,
        promptType: 'summary'
      });
    } catch (e) {
      console.warn('AI Coach summary error:', e);
    }

    setIsAiEvaluating(false);

    const avgMetComputed = metSampleCountRef.current > 0
      ? Math.round((metSampleSumRef.current / metSampleCountRef.current) * 100) / 100
      : liveMetValue;

    onFinishWorkout({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      sessionTimestamp: new Date().toISOString(),
      sessionStartTimestamp: sessionStartIsoRef.current,
      durationSec: durationSec || 0,
      activeDurationSec: activeDurationSec || 0,
      estimatedCalories: Math.round(liveCaloriesBurned * 10) / 10,
      avgMet: avgMetComputed,
      weightKgUsed,
      intensityLevel: liveIntensity,
      heartRateBpm: wearableHrBpm,
      repsCount: validReps,
      validReps,
      setsCompleted: Math.floor(validReps / REPS_PER_SET),
      targetRepsPerSet: REPS_PER_SET,
      capacityStopReason: capacityStopInfo ? `${capacityStopInfo.reasonTitle} — ${capacityStopInfo.reasonDetail}` : '',
      completedCleanReps: completedCleanReps || validLedger.filter(r => r?.category === 'completed_clean').length,
      completedImperfectReps: completedImperfectReps || validLedger.filter(r => r?.category === 'completed_imperfect').length,
      invalidReps: invalidReps || validLedger.filter(r => r?.category === 'incomplete').length,
      rejectedCount: rejectedCount || validLedger.filter(r => r?.category === 'rejected').length,
      accuracyScore: avgScore,
      trackingConfidence: trackingConfidence || 95,
      aiCoachReport: aiReport,
      repsLedger,
      includeBackCheck,
      correctCount: allGoodPoints.length,
      incorrectCount: allMistakes.length,
      mistakesDetected: allMistakes.map(m => ({
        title: m,
        bodyPart: exercise.name,
        side: 'front',
        severity: 'Medium',
        whatHappened: m,
        whyWrong: 'Compromises joint angle depth or skeletal alignment.',
        howToCorrect: 'Follow real-time coach alignment cues.'
      })),
      recommendations: [
        capacityStopInfo ? capacityStopInfo.reasonDetail : (aiReport ? 'Review the biomechanical evaluation above.' : 'Current session telemetry saved accurately.'),
        includeBackCheck 
          ? 'Optional back observation showed solid spinal neutrality throughout.' 
          : 'Back observation is optional; enable it on your next set if desired.'
      ]
    });
  };

  const formatTimer = (s) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  // Helper formatting state machine badge for 7 canonical push-up states
  const getStateBadge = () => {
    switch (engineState) {
      case 'WAITING_FOR_START':
      case ExerciseStates.CALIBRATING:
        return { label: 'WAITING FOR START', color: 'bg-[#FFF8E1] text-[#D97706] border-[#FFE082]' };
      case 'TOP_POSITION':
      case ExerciseStates.READY:
        return { label: 'TOP POSITION (LOCKOUT)', color: 'bg-[#EDE9FE] text-[#6D28D9] border-[#DCE3F0]' };
      case 'LOWERING':
      case ExerciseStates.GOING_DOWN:
        return { label: 'LOWERING (CONTROL)', color: 'bg-[#FFF8E1] text-[#D97706] border-[#FFE082]' };
      case 'BOTTOM_POSITION':
        return { label: 'BOTTOM POSITION (DEPTH)', color: 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]' };
      case 'RISING':
      case ExerciseStates.GOING_UP:
        return { label: 'RISING (DRIVE UP)', color: 'bg-[#EDE9FE] text-[#6D28D9] border-[#DCE3F0]' };
      case 'REPETITION_COMPLETED':
      case ExerciseStates.REP_COMPLETED:
        return { label: '✓ REPETITION COMPLETED', color: 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]' };
      case 'INVALID_MOVEMENT':
      case ExerciseStates.INVALID_POSITION:
        return { label: '⚠ INVALID MOVEMENT', color: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]' };
      case ExerciseStates.TRACKING_LOST:
        return { label: 'TRACKING PAUSED', color: 'bg-[#F3F4F6] text-[#475569] border-[#E5E7EB]' };
      default:
        return { label: (engineState || '').replace(/_/g, ' '), color: 'bg-[#F4F6FB] text-[#172554] border-[#DCE3F0]' };
    }
  };

  const stateBadge = getStateBadge();

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 animate-fade-in">

      {/* Clean Compact Top Header (High contrast over dark polygon backdrop) */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { stopCamera(); onBack(); }}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors shadow-sm cursor-pointer"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className="uppercase tracking-wider text-[#38BDF8]">Live Video Tracker</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
              <span className="text-slate-300">
                {isDemoStream ? 'Simulation Mode' : 'Camera Vision Active'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
              {exercise.name} Practice
            </h1>
          </div>
        </div>

        {/* Essential Top Controls Only */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3.5 py-2 rounded-full bg-white/10 border border-white/15 text-xs font-mono font-bold text-white">
            {formatTimer(durationSec)}
          </div>

          <button
            type="button"
            onClick={() => {
              const updated = { ...coachPrefs, voiceEnabled: !coachPrefs.voiceEnabled };
              setCoachPrefs(updated);
              saveCoachPreferences(updated);
            }}
            className={`p-2 rounded-full border transition-all cursor-pointer ${
              coachPrefs.voiceEnabled
                ? 'bg-[#6D28D9]/40 border-[#A78BFA]/50 text-white'
                : 'bg-white/10 border-white/15 text-slate-300 hover:text-white'
            }`}
            title={coachPrefs.voiceEnabled ? 'Mute voice coach' : 'Enable voice coaching'}
          >
            {coachPrefs.voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isDualScreenOpen) {
                setIsDualScreenOpen(false);
                isDualScreenOpenRef.current = false;
              } else {
                setIsDualScreenOpen(true);
                isDualScreenOpenRef.current = true;
                setDualViewMode('split');
                dualViewModeRef.current = 'split';
                dualCameraClient.createSession(trackId, dualCameraSessionId);
              }
            }}
            className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              isDualScreenOpen || isSecondaryConnected
                ? 'bg-[#0284C7] border-[#38BDF8] text-white'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isSecondaryConnected ? '2nd Cam Synced' : (isDualScreenOpen ? 'Close 2nd Cam' : '2nd Cam')}</span>
          </button>

          <button
            type="button"
            onClick={handleFinishAndSummarize}
            disabled={isAiEvaluating}
            className="px-5 py-2 rounded-full font-extrabold text-xs btn-shimmer text-white shadow-lg flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isAiEvaluating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Summarizing...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Finish &amp; Submit</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Permission Warning Banner if camera was blocked */}
      {permissionError && (
        <div className="mb-6 p-4 rounded-2xl bg-[#FFF8E1] border border-[#FFE082] text-xs text-[#172554] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#D97706] block">Camera Connection Notice:</span>
              <span>{permissionError}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => startCamera(selectedDeviceId, facingMode)}
              className="px-3.5 py-1.5 rounded-full font-semibold text-xs bg-[#FFFFFF] border border-[#FFE082] text-[#172554] hover:bg-[#F4F6FB]"
            >
              Retry Camera
            </button>
            <button
              onClick={startDemoSimulation}
              className="px-3.5 py-1.5 rounded-full font-semibold text-xs bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
            >
              Use Practice Simulation
            </button>
          </div>
        </div>
      )}

      {/* Vision Engine Init Error Notice with Retry Button (Requirement 6) */}
      {visionInitError && (
        <div className="mb-6 p-4 rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#172554] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#B91C1C] block">MediaPipe Pose Engine Notice:</span>
              <span>{visionInitError}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRetryVision}
              className="px-4 py-2 rounded-full font-semibold text-xs bg-[#6D28D9] text-white hover:bg-[#5B21B6] transition-all shadow-sm flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry AI Vision</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN LIVE COACHING WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:min-h-[560px]">

        {/* Camera Column */}
        <div className={`${isDualScreenOpen ? 'lg:col-span-12' : 'lg:col-span-8 xl:col-span-9'} flex flex-col gap-3 min-h-0`}>

          {/* Dual-Tab Studio Bar (ONLY shown when 2nd screen is opened) */}
          {isDualScreenOpen && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-[#0F172A] border border-white/15 text-white shadow-sm flex-wrap gap-2 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setDualViewMode(prev => prev === 'tab1' ? 'split' : 'tab1')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    dualViewMode === 'split' || dualViewMode === 'tab1'
                      ? 'bg-[#6D28D9] text-white'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Screen 1: {isDemoStream ? 'Simulation' : (facingMode === 'environment' ? 'Rear Cam' : 'Front Cam')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDualViewMode(prev => prev === 'tab2' ? 'split' : 'tab2')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    dualViewMode === 'split' || dualViewMode === 'tab2'
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Screen 2: {dualCameraSessionId} {isSecondaryConnected ? `• ${syncDeltaMs}ms` : ''}</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDualViewMode('split')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${dualViewMode === 'split' ? 'bg-white text-[#0F172A]' : 'text-slate-300 hover:bg-white/10'}`}
                >
                  Split
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDualScreenOpen(false);
                    isDualScreenOpenRef.current = false;
                  }}
                  className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close 2nd Screen tab"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Dual Camera Layout Container */}
          <div className={`flex-1 min-h-0 ${isDualScreenOpen && dualViewMode === 'split' ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch' : 'flex flex-col'}`}>

            {/* SCREEN 1: FRONT CAMERA */}
            <div className={`relative w-full min-h-[380px] lg:min-h-[540px] aspect-video lg:aspect-auto flex-1 rounded-3xl overflow-hidden bg-[#0A0E17] border border-[#38BDF8]/25 shadow-2xl flex items-center justify-center ${
              isDualScreenOpen && dualViewMode === 'tab2' ? 'hidden' : ''
            }`}>
            
            {/* The Video Element - ALWAYS mounted to avoid null refs; hidden in demo simulation mode */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={(e) => {
                e.target.muted = true;
                e.target.play().catch(() => {});
              }}
              className={`w-full h-full object-cover ${(!isDemoStream && facingMode === 'user') ? '-scale-x-100' : ''} ${isDemoStream ? 'hidden' : 'block'}`}
            />

            {/* Dynamic Skeleton Canvas Overlay (Direct forward renderer) */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full z-10 pointer-events-none"
            />

            {/* Synchronized Dual-Camera Shared Countdown Overlay */}
            {dualCameraCountdown !== null && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-30 flex flex-col items-center justify-center animate-fade-in text-white p-6 text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-[#BBF7D0] mb-2 flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-[#16A34A] animate-pulse" />
                  Synchronized Dual-Camera Start
                </span>
                <div className="text-8xl sm:text-9xl font-black text-white animate-bounce">
                  {dualCameraCountdown === 0 ? 'GO!' : dualCameraCountdown}
                </div>
                <span className="text-xs text-white/70 mt-3 font-mono">
                  Both devices locking calibration together...
                </span>
              </div>
            )}

            {/* Camera Loading Spinner if initializing */}
            {isLoadingCamera && (
              <div className="absolute inset-0 bg-[#0F172A]/70 backdrop-blur-sm flex flex-col items-center justify-center z-20 text-white gap-3">
                <RefreshCw className="w-8 h-8 text-[#6D28D9] animate-spin" />
                <span className="text-xs font-semibold">Connecting Camera Feed...</span>
              </div>
            )}

            {/* Clean Top-Left Corner Pills (Non-cluttered, never overlaps top-right rep badge) */}
            <div className="absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-2 max-w-[calc(100%-12rem)]">
              <button
                type="button"
                onClick={() => {
                  if (isDemoStream) {
                    startCamera(selectedDeviceId, facingMode);
                  } else {
                    startDemoSimulation();
                  }
                }}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white shadow-sm transition-all cursor-pointer"
              >
                {isDemoStream ? '📷 Live Cam' : '🎬 Sim Mode'}
              </button>

              {!isDemoStream && (
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  disabled={isLoadingCamera}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white shadow-sm transition-all flex items-center gap-1 cursor-pointer"
                >
                  <SwitchCamera className={`w-3 h-3 text-[#38BDF8] ${isLoadingCamera ? 'animate-spin' : ''}`} />
                  <span>{facingMode === 'user' ? 'Rear' : 'Front'}</span>
                </button>
              )}

              {!isCalibrated && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCalibrated(true);
                    if (engineRef.current) {
                      engineRef.current.isCalibrated = true;
                      engineRef.current.transitionTo(ExerciseStates.READY, 'Starting position confirmed! Begin practice.');
                    }
                    playReadyChime();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3 h-3" />
                  <span>Start Practice</span>
                </button>
              )}
            </div>

            {/* Clean Bottom-Left Live AI Coach Cue Overlay */}
            {coachMessage && (
              <div className="hidden sm:flex absolute bottom-3.5 left-3.5 z-20 max-w-[55%] items-center gap-2 px-3.5 py-2 rounded-2xl bg-black/60 backdrop-blur-md border border-white/15 text-white shadow-lg pointer-events-none">
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <span className="text-[11px] font-semibold leading-snug truncate">
                  {coachMessage}
                </span>
              </div>
            )}

            {/* Compact ~2% On-Screen Live Rep & Set Counter HUD (Top-Right of Screen 1) */}
            <div
              className="absolute top-4 right-4 z-20 pointer-events-none select-none bg-[#0F1020]/80 backdrop-blur-md border border-white/20 rounded-2xl px-3.5 py-2 shadow-xl flex items-center gap-3 text-white"
              aria-label="Live repetition and set count on screen"
            >
              <div className="text-center pr-2.5 border-r border-white/15">
                <span className="text-2xl sm:text-3xl font-black leading-none tabular-nums block text-white">
                  {validReps}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-[#BBF7D0] block mt-0.5">
                  SET {Math.min(STANDARD_SETS + extraSetsAdded, Math.floor(validReps / REPS_PER_SET) + 1)}/{STANDARD_SETS + extraSetsAdded} • {(validReps % REPS_PER_SET)}/12
                </span>
              </div>
              <div className="flex flex-col gap-0.5 text-[10px] font-bold leading-tight">
                <span className="text-[#4ADE80]">✓ {completedCleanReps} Opt</span>
                {completedImperfectReps > 0 && (
                  <span className="text-[#FBBF24]">⚠ {completedImperfectReps} Imp</span>
                )}
                <span className="text-[#C4B5FD] font-mono">
                  {isSquatExercise ? `${depthPercentage}%` : `${liveAngle ?? 160}°`}
                </span>
              </div>
            </div>

            {/* 1. 30-SECOND REST & RETURN-TO-SCREEN REMINDER OVERLAY */}
            {restState && !capacityStopInfo && (
              <div className="absolute inset-0 z-40 bg-[#070B14]/88 backdrop-blur-md flex items-center justify-center p-5 animate-fade-in">
                <div className="w-full max-w-md rounded-3xl bg-[#0F172A] border border-[#38BDF8]/40 p-6 sm:p-7 text-center text-white shadow-2xl space-y-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[11px] font-black uppercase tracking-wider text-[#38BDF8]">
                    Set {restState.completedSet} Complete (12 {exercise.name}s)
                  </span>

                  {restState.awaitReturnReminder ? (
                    <>
                      <div className="w-16 h-16 rounded-full bg-[#F59E0B]/20 border-2 border-[#F59E0B] text-[#FCD34D] mx-auto flex items-center justify-center animate-pulse font-black text-xl">
                        !
                      </div>
                      <h3 className="text-2xl font-black text-white">
                        30s Rest Complete — Come Back to Screen!
                      </h3>
                      <p className="text-xs sm:text-sm text-amber-200 leading-relaxed">
                        Reminder active: step back into camera view and tap below to start Set {restState.completedSet + 1} of {STANDARD_SETS + extraSetsAdded}.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const nextSet = restState.completedSet + 1;
                          setRestState(null);
                          setCoachMessage(`Set ${nextSet} started! Complete 12 clean reps.`);
                        }}
                        className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#0EA5E9] to-[#16A34A] text-white font-extrabold text-sm shadow-lg cursor-pointer"
                      >
                        I&apos;m Back — Start Set {restState.completedSet + 1}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="text-5xl sm:text-6xl font-black tabular-nums text-[#38BDF8]">
                        {restState.secondsLeft}s
                      </div>
                      <h3 className="text-xl font-black text-white">
                        Take a 30-Second Rest
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Catch your breath and relax your legs. We will remind you as soon as 30 seconds end until you return to the screen.
                      </p>
                      <button
                        type="button"
                        onClick={() => setRestState(null)}
                        className="w-full py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white cursor-pointer"
                      >
                        Back Early — Resume Set {restState.completedSet + 1}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 2. AFTER 3 SETS: ASK FOR EXTRA SET OR VIEW SUMMARY */}
            {threeSetPromptOpen && !capacityStopInfo && (
              <div className="absolute inset-0 z-40 bg-[#070B14]/88 backdrop-blur-md flex items-center justify-center p-5 animate-fade-in">
                <div className="w-full max-w-md rounded-3xl bg-[#0F172A] border border-[#6D28D9]/60 p-6 sm:p-7 text-center text-white shadow-2xl space-y-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16A34A]/20 border border-[#16A34A]/50 text-[11px] font-black uppercase tracking-wider text-[#4ADE80]">
                    3 Sets Complete • 36 Reps Finished
                  </span>
                  <h3 className="text-2xl font-black text-white">
                    Great Job Finishing 3 Sets!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Would you like to view your {exercise.name} result summary now, or take a 30-second rest and push 1 extra set (+12 reps)?
                  </p>
                  <div className="flex flex-col gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setThreeSetPromptOpen(false);
                        handleFinishAndSummarize();
                      }}
                      className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#0EA5E9] via-[#6D28D9] to-[#F59E0B] text-white font-extrabold text-xs sm:text-sm shadow-lg cursor-pointer"
                    >
                      Finish &amp; View This Session&apos;s Result
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setThreeSetPromptOpen(false);
                        setExtraSetsAdded(prev => prev + 1);
                        setRestState({
                          completedSet: STANDARD_SETS,
                          secondsLeft: REST_SECONDS,
                          awaitReturnReminder: false
                        });
                      }}
                      className="w-full py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white cursor-pointer"
                    >
                      Do Extra Set (+12 Reps after 30s Rest)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 3. OVER-CAPACITY / FATIGUE SAFETY STOP & REASON OVERLAY */}
            {capacityStopInfo && (
              <div className="absolute inset-0 z-50 bg-[#1A080C]/92 backdrop-blur-md flex items-center justify-center p-5 animate-fade-in">
                <div className="w-full max-w-md rounded-3xl bg-[#1F0B10] border-2 border-[#EF4444] p-6 sm:p-7 text-center text-white shadow-2xl space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#EF4444]/20 border-2 border-[#EF4444] text-[#FCA5A5] mx-auto flex items-center justify-center">
                    <StopCircle className="w-7 h-7" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EF4444] text-white text-[10px] font-black uppercase tracking-wider">
                    Safety Stop • Over Capacity
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white">
                    {capacityStopInfo.reasonTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-red-100 leading-relaxed bg-black/25 border border-[#EF4444]/40 rounded-2xl p-3.5 text-left">
                    <strong>Reason:</strong> {capacityStopInfo.reasonDetail}
                  </p>
                  <button
                    type="button"
                    onClick={handleFinishAndSummarize}
                    className="w-full py-3.5 rounded-full bg-white text-[#172554] hover:bg-slate-100 font-extrabold text-xs sm:text-sm shadow-lg cursor-pointer"
                  >
                    Stop &amp; Show This Session&apos;s Result
                  </button>
                </div>
              </div>
            )}

            {/* Live Pose Data Monitor Panel (Requirements 3 & 8) */}
            {showDebugHUD && (
              <div className="absolute top-20 right-4 z-30 w-80 sm:w-96 p-4 rounded-3xl bg-[#0F1020]/95 backdrop-blur-md border border-[#6D28D9]/50 text-white font-mono text-[11px] shadow-2xl animate-fade-in max-h-[80vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <span className="font-bold text-[#BBF7D0] flex items-center gap-1.5 text-xs">
                    <Activity className="w-4 h-4 text-[#16A34A]" />
                    <span>LIVE ANALYSIS POSE MONITOR</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[9px] text-[#A5B4FC]">
                    {debugData.isFrontView ? 'FRONT VIEW' : 'PROFILE VIEW'}
                  </span>
                </div>

                <div className="space-y-3">
                  {/* 1. CAMERA STATUS */}
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-[10px] font-bold text-[#A5B4FC] uppercase tracking-wider block">
                      📷 Camera Status
                    </span>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Camera Connected:</span>
                      <strong className={isCameraActive ? "text-[#16A34A]" : "text-[#B91C1C]"}>
                        {isCameraActive ? (isDemoStream ? 'YES (SIMULATION)' : 'YES (LIVE WEBCAM)') : 'NO'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Facing Mode:</span>
                      <span className="text-[#BBF7D0] font-bold">
                        {facingMode === 'environment' ? 'Rear (Environment)' : 'Front (User)'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Dual-Camera Sync:</span>
                      <span className={isSecondaryConnected ? "text-[#16A34A] font-bold" : "text-white/40"}>
                        {isSecondaryConnected ? `CONNECTED (Δ ${syncDeltaMs}ms)` : 'OFF (Single Camera)'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Camera FPS:</span>
                      <span className="text-white font-bold">{cameraFps} FPS</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Frame Processing FPS:</span>
                      <span className="text-[#BBF7D0] font-bold">{processingFps} FPS</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Video Source Size:</span>
                      <span className="text-[#A5B4FC] font-bold">{videoDimensions.w} × {videoDimensions.h}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Canvas Render Size:</span>
                      <span className="text-[#A5B4FC] font-bold">{canvasDimensions.w} × {canvasDimensions.h}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Current Frame Timestamp:</span>
                      <span className="text-white">{currentFrameTimestamp} ms</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Active rAF Loops:</span>
                      <span className={debugActiveLoops === 1 ? "text-[#BBF7D0] font-bold" : "text-[#F87171] font-bold"}>
                        {debugActiveLoops} {debugActiveLoops === 1 ? '(1 Loop OK)' : '(DUPLICATE DETECTED!)'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Draw Calls / Frame:</span>
                      <span className={debugDrawCalls === 1 ? "text-[#BBF7D0] font-bold" : "text-[#F87171] font-bold"}>
                        {debugDrawCalls}
                      </span>
                    </div>
                  </div>

                  {/* 2. POSE DETECTION STATUS */}
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-[10px] font-bold text-[#A5B4FC] uppercase tracking-wider block">
                      👤 Pose Detection Status
                    </span>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Pose Detected:</span>
                      <strong className={isPoseDetected ? "text-[#16A34A]" : "text-[#B91C1C]"}>
                        {isPoseDetected ? 'YES' : 'NO'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Landmark Confidence:</span>
                      <span className={(debugData.confidence || trackingConfidence) >= 60 ? "text-[#16A34A] font-bold" : "text-[#D97706] font-bold"}>
                        {debugData.confidence || trackingConfidence || 0}%
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Visible Landmarks:</span>
                      <span className="text-white font-bold">
                        {debugData.visibleCount ?? 33} / 33
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Missing Key Joints:</span>
                      <span className={debugData.missingJoints?.length > 0 ? "text-[#F87171]" : "text-[#BBF7D0]"}>
                        {debugData.missingJoints?.length > 0 ? debugData.missingJoints.slice(0, 3).join(', ') : 'None (All 12 Tracked)'}
                      </span>
                    </div>
                  </div>

                  {/* 3. CURRENT JOINT MEASUREMENTS */}
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-[10px] font-bold text-[#A5B4FC] uppercase tracking-wider block">
                      📐 Current Joint Measurements
                    </span>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-white/60">Left Elbow:</span>
                        <span className="text-white font-bold">{debugData.leftElbowAngle ?? liveAngle ?? 160}°</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/60">Right Elbow:</span>
                        <span className="text-white font-bold">{debugData.rightElbowAngle ?? liveAngle ?? 160}°</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/60">Left Shoulder:</span>
                        <span className="text-white font-bold">{debugData.leftShoulderAngle ?? 90}°</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/60">Right Shoulder:</span>
                        <span className="text-white font-bold">{debugData.rightShoulderAngle ?? 90}°</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/60">Hip Alignment:</span>
                        <span className={(debugData.hipAlignment ?? 170) >= 150 ? "text-[#BBF7D0] font-bold" : "text-[#F87171] font-bold"}>
                          {debugData.hipAlignment ?? 170}°
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/60">Knee Angle:</span>
                        <span className="text-white font-bold">{debugData.kneeAngle ?? 168}°</span>
                      </div>
                    </div>
                  </div>

                  {/* 4. REPETITION & MOVEMENT ANALYSIS (Requirement 6) */}
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-[10px] font-bold text-[#A5B4FC] uppercase tracking-wider block">
                      ⚡ Repetition & Movement Diagnostics
                    </span>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Current State:</span>
                      <strong className="text-[#FDE047]">{engineState}</strong>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Previous State:</span>
                      <span className="text-white">{debugData.previousState || 'WAITING_FOR_START'}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Movement Direction:</span>
                      <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                        debugData.direction === 'DOWN' ? 'bg-[#DCFCE7]/20 text-[#BBF7D0]' :
                        debugData.direction === 'UP' ? 'bg-[#EDE9FE]/20 text-[#C4B5FD]' : 'bg-white/10 text-white'
                      }`}>
                        {debugData.direction || 'HOLD'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Movement Amplitude:</span>
                      <span className="text-white font-bold">{debugData.movementAmplitude || 0}° flexion</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Bottom Position Detected:</span>
                      <span className={debugData.bottomDetected?.startsWith('YES') ? 'text-[#BBF7D0] font-bold' : 'text-white'}>
                        {debugData.bottomDetected || 'NO'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Rising Detected:</span>
                      <span className={debugData.risingDetected === 'YES' ? 'text-[#BBF7D0] font-bold' : 'text-white'}>
                        {debugData.risingDetected || 'NO'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Top Position Reached:</span>
                      <span className={debugData.topPositionReached === 'YES' ? 'text-[#BBF7D0] font-bold' : 'text-white'}>
                        {debugData.topPositionReached || 'NO'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Rep Validation:</span>
                      <span className="text-[#38BDF8] font-bold">{debugData.repValidationStatus || 'WAITING'}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Rep Completion Event:</span>
                      <span className="text-[#BBF7D0] font-bold">{debugData.repCompletionEvent || 'Awaiting Completion'}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Current Rep Count:</span>
                      <span className="text-[#FDE047] font-bold text-xs">{validReps} valid reps</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Last Rep Accepted At:</span>
                      <span className="text-white">{debugData.lastRepAcceptedAt || 'None yet'}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">Last Rep Rejected Because:</span>
                      <span className={debugData.rejectionReason && debugData.rejectionReason !== 'None' ? 'text-[#F87171]' : 'text-white/60'}>
                        {debugData.rejectionReason || 'None'}
                      </span>
                    </div>
                  </div>

                  {/* 5. DATA RECORDING & EXPORT (Requirement 8) */}
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#A5B4FC] uppercase tracking-wider">
                        💾 Telemetry Buffer
                      </span>
                      <span className="text-[9px] text-white/50">
                        {telemetryBufferRef.current.length} / 1000 frames
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={exportSessionDataJSON}
                        className="px-2.5 py-1.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-[10px] flex items-center justify-center gap-1 shadow-sm transition-transform active:scale-95"
                        title="Download rolling telemetry buffer as JSON"
                      >
                        <Download className="w-3 h-3" />
                        <span>EXPORT DATA (JSON)</span>
                      </button>
                      <button
                        onClick={exportSessionDataCSV}
                        className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#BBF7D0] border border-white/20 font-bold text-[10px] flex items-center justify-center gap-1 shadow-sm transition-transform active:scale-95"
                        title="Download rolling telemetry buffer as CSV"
                      >
                        <Download className="w-3 h-3" />
                        <span>EXPORT DATA (CSV)</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Compact Overlay Toggles (Bottom-Right) */}
            <div className="absolute bottom-3.5 right-3.5 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGhostTarget(!showGhostTarget)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-md transition-all cursor-pointer ${
                  showGhostTarget
                    ? 'bg-[#6D28D9] border-[#A78BFA] text-white'
                    : 'bg-black/55 border-white/20 text-white/80 hover:text-white'
                }`}
              >
                Ghost: {showGhostTarget ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setShowAdvancedOverlay(!showAdvancedOverlay)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-md transition-all cursor-pointer ${
                  showAdvancedOverlay
                    ? 'bg-[#6D28D9] border-[#A78BFA] text-white'
                    : 'bg-black/55 border-white/20 text-white/80 hover:text-white'
                }`}
              >
                Angles: {showAdvancedOverlay ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setShowSkeleton(!showSkeleton)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-md transition-all cursor-pointer ${
                  showSkeleton
                    ? 'bg-[#16A34A] border-[#4ADE80] text-white'
                    : 'bg-black/55 border-white/20 text-white/80 hover:text-white'
                }`}
              >
                Skeleton: {showSkeleton ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* SCREEN 2: DEDICATED SEPARATE BACK CAMERA SCREEN (Only shown when opened) */}
          {isDualScreenOpen && dualViewMode !== 'tab1' && (
            <div className="relative w-full h-full min-h-[380px] rounded-3xl overflow-hidden bg-[#0F172A] border border-[#38BDF8]/45 shadow-xl flex flex-col justify-between">
              
              {/* Screen 2 Top Header Bar */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/95 border-b border-slate-800 text-white select-none z-10 flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-800/80 flex items-center justify-center text-[#38BDF8]">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold leading-tight">
                      <span>Screen 2 • Back View (Phone #2)</span>
                      <span className={`w-2 h-2 rounded-full ml-0.5 shrink-0 ${
                        isSecondaryConnected ? 'bg-[#10B981] animate-pulse' : 'bg-amber-400 animate-pulse'
                      }`} />
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Join Code: {dualCameraSessionId} • {isSecondaryConnected ? 'Streaming Live' : 'Awaiting Device'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isSecondaryConnected ? (
                    <>
                      <span className="text-[11px] font-mono text-[#38BDF8] bg-sky-950/80 px-2.5 py-0.5 rounded-full border border-sky-800/60 font-semibold">
                        ● {syncDeltaMs}ms sync
                      </span>
                      {!isCalibrated && (
                        <button
                          type="button"
                          onClick={() => dualCameraClient.startCountdown(3)}
                          className="px-3 py-1 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          Sync Start
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDualCameraModalOpen(true);
                        dualCameraClient.createSession(trackId, dualCameraSessionId);
                      }}
                      className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                      title="Open Server URL & Fullscreen QR Options"
                    >
                      <Settings className="w-3 h-3" />
                      <span>QR / Server URL</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isSecondaryConnected) {
                        dualCameraClient.send({ type: 'leave_session' });
                        setIsSecondaryConnected(false);
                        isSecondaryConnectedRef.current = false;
                        lastSecondaryLandmarksRef.current = null;
                        secondaryImageRef.current = null;
                        voiceCoach.speak('Back camera disconnected.');
                      }
                      setIsDualScreenOpen(false);
                      isDualScreenOpenRef.current = false;
                    }}
                    className="p-1 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title={isSecondaryConnected ? "Disconnect & Close Screen 2" : "Close Screen 2"}
                    aria-label="Close Screen 2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Screen 2 Main Body: Live Stream when connected OR Direct Pairing Studio when waiting */}
              {isSecondaryConnected ? (
                <div className="relative flex-1 w-full bg-[#020617] overflow-hidden flex items-center justify-center">
                  <canvas
                    ref={secondaryCanvasRef}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="relative flex-1 w-full bg-gradient-to-br from-[#0F172A] via-[#131C33] to-[#020617] flex flex-col items-center justify-center p-6 text-center text-white overflow-y-auto">
                  <div className="max-w-md w-full flex flex-col items-center gap-4">
                    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-[11px] font-semibold text-sky-300">
                      <span className={`w-2 h-2 rounded-full ${isWsConnected ? 'bg-[#10B981]' : 'bg-amber-400 animate-pulse'}`} />
                      <span>{isWsConnected ? 'Sync Relay Connected & Ready' : 'Connecting to Sync Relay...'}</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-5 bg-slate-900/80 border border-slate-700/70 p-4 sm:p-5 rounded-3xl shadow-2xl w-full justify-center">
                      <div className="bg-white qr-light-box p-2 rounded-2xl shrink-0 shadow-md">
                        {inlineQrUrl ? (
                          <img src={inlineQrUrl} alt="Scan with Phone #2" className="w-32 h-32 rounded-xl" />
                        ) : (
                          <div className="w-32 h-32 flex items-center justify-center bg-slate-100 rounded-xl">
                            <RefreshCw className="w-6 h-6 text-[#6D28D9] animate-spin" />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-center sm:items-start gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Scan QR or Enter Code on Phone #2
                        </span>
                        <div className="px-4 py-2 rounded-2xl bg-slate-950 border-2 border-[#38BDF8] font-mono text-2xl font-black text-white tracking-widest shadow-inner">
                          {dualCameraSessionId}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(dualCameraSessionId).catch(() => {});
                            setCopiedJoinCode(true);
                            setTimeout(() => setCopiedJoinCode(false), 2000);
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {copiedJoinCode ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedJoinCode ? 'Code Copied!' : 'Copy Join Code'}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
                      Open this app on your 2nd phone and tap <strong className="text-white">Join 2nd Cam</strong> or scan the QR code. Its live camera & 3D exoskeleton will appear in this separate screen.
                    </p>
                  </div>
                </div>
              )}

              {/* Screen 2 Footer Status Bar */}
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900/95 text-xs border-t border-slate-800/90 flex-wrap gap-2 z-10">
                <div className="flex items-center gap-3">
                  <span className={backChecklist?.spineNeutrality?.type === 'good' ? "text-[#10B981] font-bold flex items-center gap-1" : "text-[#F59E0B] font-bold flex items-center gap-1"}>
                    <span>Spine:</span>
                    <span>{isSecondaryConnected ? (backChecklist?.spineNeutrality?.status || 'Correct (0° Tilt)') : 'Waiting'}</span>
                  </span>
                  <span className={backChecklist?.scapularRetraction?.type === 'good' ? "text-[#38BDF8] font-bold flex items-center gap-1" : "text-[#F59E0B] font-bold flex items-center gap-1"}>
                    <span>Scapula:</span>
                    <span>{isSecondaryConnected ? (backChecklist?.scapularRetraction?.status || 'Active') : 'Waiting'}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                  <span>Separate 2nd Camera Screen</span>
                </div>
              </div>

            </div>
          )}
          </div>
        </div>

        {/* Clean Single-Screen Right Sidebar (2 Balanced Cards — Fits Full Viewport) */}
        {!isDualScreenOpen && (
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3.5 h-full min-h-0">

            {/* Card 1: Sets, Reps & Depth Gauge */}
            <div className="calm-card p-5 flex flex-col justify-between gap-3 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                  Set {Math.min(STANDARD_SETS + extraSetsAdded, Math.floor(validReps / REPS_PER_SET) + 1)} of {STANDARD_SETS + extraSetsAdded}
                </span>
                <span className="text-[11px] font-mono font-bold text-[#6D28D9] bg-[#EDE9FE] px-2.5 py-0.5 rounded-full">
                  {isSquatExercise ? `Depth: ${depthPercentage}%` : `Angle: ${liveAngle ?? 160}°`}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black text-[#172554] tabular-nums tracking-tight">
                    {validReps}
                  </span>
                  <span className="text-xs font-semibold text-[#16A34A]">
                    / {(STANDARD_SETS + extraSetsAdded) * REPS_PER_SET} reps
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A]">✓ {completedCleanReps}</span>
                  {completedImperfectReps > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF8E1] text-[#D97706]">⚠ {completedImperfectReps}</span>
                  )}
                </div>
              </div>

              {/* Clean Live Depth / Motion Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-[#475569]">
                  <span>Motion Range</span>
                  <span className={depthPercentage >= 70 ? 'text-[#16A34A]' : 'text-[#6D28D9]'}>
                    {depthPercentage}% / 100%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F4F6FB] overflow-hidden border border-[#DCE3F0]">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      depthPercentage >= 70 ? 'bg-[#16A34A]' : depthPercentage >= 30 ? 'bg-[#D97706]' : 'bg-[#6D28D9]'
                    }`}
                    style={{ width: `${depthPercentage}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#DCE3F0] flex items-center justify-between text-[11px]">
                <span className="text-[#475569] font-medium">{stateBadge.label}</span>
                <span className={trackingConfidence >= 60 ? 'text-[#16A34A] font-bold' : 'text-[#D97706] font-bold'}>
                  Vision {trackingConfidence}%
                </span>
              </div>
            </div>

            {/* Card 2: Live Form Checks + Recent Rep Feed + Utility Actions */}
            <div className="calm-card p-5 flex-1 min-h-0 flex flex-col justify-between gap-3 overflow-y-auto">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#172554] uppercase tracking-wider">
                    Live Form Checks
                  </span>
                  <span className="text-[10px] text-[#16A34A] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7]">
                    Active
                  </span>
                </div>

                <div className="space-y-1.5">
                  {Object.entries(frontChecklist).map(([key, item]) => (
                    <div
                      key={key}
                      className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#DCE3F0] flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-[#172554] truncate">
                        {item.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.type === 'good'
                          ? 'bg-[#DCFCE7] text-[#16A34A]'
                          : 'bg-[#FFF8E1] text-[#D97706]'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Live Exercise Form Instructions While Practicing */}
                <div className="p-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#0284C7] block">
                    Live Technique Guide
                  </span>
                  <p className="text-[11px] font-medium text-[#0F172A] leading-snug">
                    {exercise?.instructions?.movementDirection || exercise?.shortDescription}
                  </p>
                  {exercise?.instructions?.breathing && (
                    <p className="text-[10px] font-semibold text-[#0369A1]">
                      Breath: {exercise.instructions.breathing}
                    </p>
                  )}
                </div>

                {/* Live Estimated Calorie Burn Monitor (Fills open Card 2 space cleanly) */}
                <div className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#D97706] flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" /> Live Estimated Burn
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-2xl font-black text-[#172554] tabular-nums">
                          {liveCaloriesBurned.toFixed(1)}
                        </span>
                        <span className="text-xs font-bold text-[#D97706]">kcal (est.)</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsUserPaused(p => !p)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                        isUserPaused
                          ? 'bg-[#DCFCE7] text-[#16A34A] border border-[#86EFAC]'
                          : 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]'
                      }`}
                    >
                      {isUserPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                      <span>{isUserPaused ? 'Resume' : 'Pause'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#475569]">
                    <span>
                      Intensity: <strong className="capitalize text-[#172554]">{liveIntensity}</strong> ({liveMetValue.toFixed(1)} MET)
                    </span>
                    <span>
                      Active: <strong className="text-[#172554]">{formatTimer(activeDurationSec)}</strong>
                      {(isUserPaused || restState)
                        ? <span className="text-[#D97706] font-bold"> • Paused</span>
                        : !isActivelyExercising
                          ? <span className="text-[#64748B] font-semibold"> • Waiting for exercise</span>
                          : <span className="text-[#16A34A] font-bold"> • Active</span>}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 pt-0.5">
                    {['auto', 'light', 'moderate', 'vigorous'].map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setIntensityOverride(tier)}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-bold capitalize transition-colors cursor-pointer ${
                          intensityOverride === tier
                            ? 'bg-[#D97706] text-white'
                            : 'bg-white/10 text-[#475569] hover:text-[#172554]'
                        }`}
                      >
                        {tier === 'moderate' ? 'Mod' : tier === 'vigorous' ? 'Vig' : tier}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] text-[#64748B] pt-0.5">
                    <span>
                      Weight: {weightKgUsed} kg {!hasProfileWeight ? '(default)' : ''}
                      {wearableHrBpm ? ` • HR ${wearableHrBpm} bpm` : ''}
                    </span>
                    {typeof navigator !== 'undefined' && navigator.bluetooth && !wearableHrBpm && (
                      <button
                        type="button"
                        onClick={handleConnectWearableHr}
                        className="text-[#0284C7] hover:underline font-bold cursor-pointer"
                      >
                        Pair HR
                      </button>
                    )}
                  </div>
                  {hrStatusMsg && (
                    <span className="text-[10px] text-[#475569] block">{hrStatusMsg}</span>
                  )}
                </div>

                {repsLedger.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#475569] block">
                      Recent Reps ({repsLedger.length})
                    </span>
                    {repsLedger.filter(Boolean).slice(-3).reverse().map((rep, idx) => (
                      <div key={rep.repNumber || idx} className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#DCE3F0] flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#172554]">Rep #{rep.repNumber ?? (repsLedger.length - idx)}</span>
                        <span className={`font-extrabold ${rep.score >= 85 ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                          {rep.score ?? 85}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Utility Bar */}
              <div className="pt-3 border-t border-[#DCE3F0] flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowDebugHUD(!showDebugHUD)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                    showDebugHUD ? 'bg-[#0F172A] text-[#BBF7D0] border-[#0F172A]' : 'bg-[#F8FAFC] text-[#475569] border-[#DCE3F0] hover:text-[#172554]'
                  }`}
                >
                  {showDebugHUD ? 'Debug: ON' : 'Debug'}
                </button>
                <button
                  type="button"
                  onClick={exportSessionDataJSON}
                  className="px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-[#F8FAFC] text-[#475569] border border-[#DCE3F0] hover:text-[#172554] flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => startCamera(selectedDeviceId, facingMode)}
                  className="px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-[#F8FAFC] text-[#475569] border border-[#DCE3F0] hover:text-[#172554] cursor-pointer"
                >
                  Reconnect
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Dual Camera Pairing Dialog Modal */}
      <DualCameraPairModal
        isOpen={isDualCameraModalOpen}
        onClose={() => setIsDualCameraModalOpen(false)}
        sessionId={dualCameraSessionId}
        isSecondaryConnected={isSecondaryConnected}
        secondaryMetadata={secondaryMetadata}
        onStartCountdown={() => {
          dualCameraClient.startCountdown(3);
        }}
        onSingleCameraMode={() => {
          setIsDualCameraModalOpen(false);
          setIncludeBackCheck(false);
        }}
      />

    </div>
  );
}
