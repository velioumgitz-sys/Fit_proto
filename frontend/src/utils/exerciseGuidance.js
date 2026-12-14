import { EXERCISES as LOCAL_CAMERA_EXERCISES } from '../data/exercises.js';

const NATIVE_TRACKING_IDS = new Set([
  'basic-squats',
  'weighted-squats',
  'squats',
  'sumo-squats',
  'pushups',
  'lunges',
  'calf-raises',
  'knee-raises',
  'jumping-jacks',
  'upright-dumbbell-row',
  'forward-dumbbell-row'
]);

/**
 * Resolves any exercise ID or exercise catalog object to the closest matching
 * MediaPipe biomechanical tracking engine profile ID.
 */
export function resolveTrackingProfileId(exerciseOrId) {
  if (!exerciseOrId) return 'basic-squats';
  if (typeof exerciseOrId === 'object' && exerciseOrId.trackingProfileId) {
    return exerciseOrId.trackingProfileId;
  }

  const rawId = typeof exerciseOrId === 'string' ? exerciseOrId : (exerciseOrId.id || exerciseOrId.exerciseId || '');
  const idLower = String(rawId).toLowerCase();
  if (NATIVE_TRACKING_IDS.has(idLower)) {
    return idLower;
  }

  const text = [
    idLower,
    typeof exerciseOrId === 'object' ? exerciseOrId.name : '',
    typeof exerciseOrId === 'object' ? exerciseOrId.primaryMuscle : '',
    typeof exerciseOrId === 'object' ? exerciseOrId.muscleGroup : '',
    typeof exerciseOrId === 'object' ? exerciseOrId.trainingStyle : ''
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (text.includes('sumo') || text.includes('deadlift') || text.includes('rdl') || text.includes('hip thrust') || text.includes('bridge')) {
    return 'sumo-squats';
  }
  if (text.includes('lunge') || text.includes('split squat') || text.includes('step-up') || text.includes('step up')) {
    return 'lunges';
  }
  if (text.includes('calf') || text.includes('calves')) {
    return 'calf-raises';
  }
  if (text.includes('squat') || text.includes('leg press') || text.includes('wall sit') || text.includes('quad')) {
    return 'basic-squats';
  }
  if (text.includes('pushup') || text.includes('push-up') || text.includes('bench press') || text.includes('chest') || text.includes('fly') || text.includes('dip') || text.includes('plank')) {
    return 'pushups';
  }
  if (text.includes('row') || text.includes('pull-up') || text.includes('pullup') || text.includes('pulldown') || text.includes('lat') || text.includes('back')) {
    return 'forward-dumbbell-row';
  }
  if (text.includes('shoulder') || text.includes('deltoid') || text.includes('overhead') || text.includes('lateral raise') || text.includes('curl') || text.includes('bicep') || text.includes('tricep') || text.includes('arm') || text.includes('press')) {
    return 'upright-dumbbell-row';
  }
  if (text.includes('crunch') || text.includes('ab') || text.includes('oblique') || text.includes('knee raise') || text.includes('leg raise') || text.includes('dead bug') || text.includes('hollow') || text.includes('core')) {
    return 'knee-raises';
  }
  if (text.includes('jack') || text.includes('cardio') || text.includes('burpee') || text.includes('climber') || text.includes('mobility') || text.includes('stretch') || text.includes('walk') || text.includes('hiit')) {
    return 'jumping-jacks';
  }

  return 'basic-squats';
}

export function getTrackedJointsForExercise(exercise) {
  if (Array.isArray(exercise?.trackedJoints) && exercise.trackedJoints.length > 0) {
    return exercise.trackedJoints;
  }

  const trackId = resolveTrackingProfileId(exercise);

  if (trackId === 'pushups') {
    return [
      { id: 'elbows', name: 'Elbows', role: 'Tracks elbow bend depth and prevents unsafe 90° shoulder flare', idealAngle: '45° tuck / 90° depth' },
      { id: 'wrists', name: 'Wrists & Hands', role: 'Monitors grip alignment beneath shoulders or chest line', idealAngle: 'Stacked base' },
      { id: 'hips', name: 'Hips & Core', role: 'Detects lower-back sag or hip piking during pressing reps', idealAngle: '180° braced line' },
      { id: 'shoulders', name: 'Shoulders & Scapulae', role: 'Verifies shoulder stability without shrugging toward the ears', idealAngle: 'Packed & level' }
    ];
  }
  if (trackId === 'forward-dumbbell-row') {
    return [
      { id: 'shoulders', name: 'Upper Back & Spine', role: 'Monitors neutral torso hinge and scapular squeeze at peak pull', idealAngle: 'Neutral spine' },
      { id: 'elbows', name: 'Elbows', role: 'Tracks elbow drive backward toward the ribcage or hips', idealAngle: 'Full pull range' },
      { id: 'hips', name: 'Hips & Stance', role: 'Confirms hip hinge stability without jerky lower-back momentum', idealAngle: 'Steady hinge' },
      { id: 'wrists', name: 'Hands & Forearms', role: 'Keeps wrists straight and pulling cleanly in line with elbows', idealAngle: 'Neutral wrist' }
    ];
  }
  if (trackId === 'upright-dumbbell-row') {
    return [
      { id: 'shoulders', name: 'Shoulders & Traps', role: 'Prevents shoulder shrugging and keeps left/right elevation symmetrical', idealAngle: 'Level shoulders' },
      { id: 'elbows', name: 'Elbows', role: 'Tracks elbow path and height symmetry through curling or pressing', idealAngle: 'Controlled arc' },
      { id: 'wrists', name: 'Wrists', role: 'Monitors neutral wrist stacking during lifting and lowering', idealAngle: 'Neutral alignment' },
      { id: 'hips', name: 'Torso & Core', role: 'Detects excessive backward torso sway or cheating momentum', idealAngle: '178° upright torso' }
    ];
  }
  if (trackId === 'jumping-jacks') {
    return [
      { id: 'shoulders', name: 'Shoulders & Wrists', role: 'Tracks full arm arc symmetry and controlled breathing cadence', idealAngle: 'Overhead / Full range' },
      { id: 'hips', name: 'Hips & Core', role: 'Keeps center of mass stable during dynamic full-body transitions', idealAngle: 'Balanced core' },
      { id: 'knees', name: 'Knees', role: 'Monitors soft knee bend to absorb floor impact safely', idealAngle: '165° soft bend' },
      { id: 'ankles', name: 'Ankles & Feet', role: 'Tracks rhythm and symmetrical foot placement', idealAngle: 'Light landing' }
    ];
  }
  if (trackId === 'calf-raises') {
    return [
      { id: 'ankles', name: 'Ankles & Heels', role: 'Lifts heels smoothly onto the balls of the feet without rolling outward', idealAngle: 'Full heel lift' },
      { id: 'knees', name: 'Knees', role: 'Remains tall and softly extended so calves perform the lift', idealAngle: '175° tall' },
      { id: 'hips', name: 'Hips & Balance', role: 'Rises straight vertically without leaning forward or swaying', idealAngle: 'Vertical rise' },
      { id: 'shoulders', name: 'Shoulders & Posture', role: 'Stays relaxed and level for steady standing control', idealAngle: 'Level stance' }
    ];
  }
  if (trackId === 'knee-raises') {
    return [
      { id: 'hips', name: 'Hips & Core', role: 'Engages lower abdominals cleanly without straining the lower back', idealAngle: '90° flexion' },
      { id: 'knees', name: 'Knees / Lower Body', role: 'Tracks controlled core flexion and alternating leg drive', idealAngle: 'Controlled lift' },
      { id: 'ankles', name: 'Base & Stability', role: 'Maintains steady grounded balance or mat contact', idealAngle: 'Stable base' },
      { id: 'shoulders', name: 'Chest & Spine', role: 'Keeps neck relaxed and spine supported without jerking forward', idealAngle: 'Neutral spine' }
    ];
  }
  if (trackId === 'lunges') {
    return [
      { id: 'knees', name: 'Front & Back Knees', role: 'Front knee bends toward 90° over toes without caving inward', idealAngle: '90° front bend' },
      { id: 'hips', name: 'Hips & Pelvis', role: 'Drops smoothly down with hips square forward', idealAngle: 'Level pelvis' },
      { id: 'ankles', name: 'Front Heel & Foot', role: 'Presses through the front heel to drive smoothly back up', idealAngle: 'Flat heel' },
      { id: 'shoulders', name: 'Torso & Spine', role: 'Maintains a tall upright torso stacked over hips', idealAngle: 'Upright spine' }
    ];
  }

  return [
    { id: 'hips', name: 'Hips & Pelvis', role: 'Tracks balanced hip depth and neutral pelvic alignment', idealAngle: '85° - 95°' },
    { id: 'knees', name: 'Knees', role: 'Tracks directly over 2nd & 3rd toes to prevent inward valgus collapse', idealAngle: '88° at depth' },
    { id: 'ankles', name: 'Ankles & Feet', role: 'Confirms stable tripod foot pressure with heels planted', idealAngle: 'Stable base' },
    { id: 'shoulders', name: 'Shoulders & Spine', role: 'Keeps chest proud and spine braced against forward rounding', idealAngle: 'Neutral spine' }
  ];
}

/**
 * Converts ANY catalog / database / workout-plan exercise into the full object
 * expected by ExerciseDemo, LiveCoachSession, VideoUpload, and AnalysisResults.
 */
export function toGuidanceExercise(ex) {
  if (!ex) return LOCAL_CAMERA_EXERCISES[0];

  const exId = ex.id || ex.exerciseId || 'basic-squats';
  const localMatch = LOCAL_CAMERA_EXERCISES.find((c) => c.id === exId);
  const trackingProfileId = resolveTrackingProfileId(ex);

  if (localMatch) {
    return {
      ...localMatch,
      ...ex,
      id: localMatch.id,
      trackingProfileId: localMatch.id,
      instructions: localMatch.instructions,
      keyMovementPoints: localMatch.keyMovementPoints,
      biomechanicalAngles: localMatch.biomechanicalAngles,
      shortDescription: ex.shortDescription || localMatch.shortDescription
    };
  }

  // Build full guidance structure from backend catalog or workout-plan exercise
  const rawSteps = Array.isArray(ex.instructions)
    ? ex.instructions
    : (ex.instructions && Array.isArray(ex.instructions.steps) ? ex.instructions.steps : []);

  const startingPosition = ex.instructions?.startingPosition
    || rawSteps[0]
    || `Set up in a balanced, controlled starting stance for ${ex.name} using ${Array.isArray(ex.requiredEquipment) ? ex.requiredEquipment.join(', ') : (ex.equipment || 'minimal equipment')}.`;

  const bodyPosture = ex.instructions?.bodyPosture
    || ex.correctPosture
    || 'Keep your spine neutral, shoulders packed down away from your ears, and core gently braced throughout every repetition.';

  const handPositioning = ex.instructions?.handPositioning
    || rawSteps[1]
    || 'Grip or place your hands symmetrically to keep wrists neutral and elbows tracking naturally.';

  const movementDirection = ex.instructions?.movementDirection
    || rawSteps.slice(1).join(' ')
    || `Perform each repetition slowly through a pain-free range targeting ${ex.primaryMuscle || ex.targetMuscle || 'primary muscles'}, then return smoothly with control.`;

  const breathing = ex.instructions?.breathing
    || 'Inhale during the controlled lowering or setup phase, and exhale steadily as you drive through the effort phase.';

  const commonMistakes = Array.isArray(ex.instructions?.commonMistakes)
    ? ex.instructions.commonMistakes
    : (Array.isArray(ex.commonMistakes) && ex.commonMistakes.length > 0
      ? ex.commonMistakes
      : [
        'Rushing repetitions with momentum instead of controlled tempo',
        'Losing neutral spine posture or shrugging shoulders upward',
        'Cutting range of motion short or locking joints sharply'
      ]);

  const keyMovementPoints = Array.isArray(ex.keyMovementPoints) && ex.keyMovementPoints.length > 0
    ? ex.keyMovementPoints
    : [
      startingPosition,
      bodyPosture,
      ...rawSteps.slice(1, 3),
      ex.safetyInstructions || 'Stop immediately if you feel sharp joint pain rather than healthy muscular fatigue.'
    ].filter(Boolean);

  return {
    ...ex,
    id: exId,
    name: ex.name || 'Guided Movement',
    trackingProfileId,
    category: ex.category || ex.muscleGroup || ex.primaryMuscle || ex.targetMuscle || 'Guided Training',
    difficulty: ex.difficulty || 'Beginner',
    targetMuscles: ex.targetMuscles || [ex.primaryMuscle || ex.targetMuscle, ...(ex.secondaryMuscles || [])].filter(Boolean),
    repRange: ex.repRange || `${ex.sets || ex.targetSets || 3} sets × ${ex.reps || ex.targetReps || '10 - 12'} reps`,
    tempo: ex.tempo || `Controlled tempo • ${ex.restSeconds || 60}s rest`,
    shortDescription: ex.useSummary
      || ex.shortDescription
      || `Targets ${ex.primaryMuscle || ex.targetMuscle || 'full-body strength'} using ${Array.isArray(ex.requiredEquipment) ? ex.requiredEquipment.join(', ') : (ex.equipment || 'bodyweight')} with live pose tracking and guided form cues.`,
    instructions: {
      startingPosition,
      bodyPosture,
      handPositioning,
      movementDirection,
      breathing,
      commonMistakes
    },
    keyMovementPoints,
    trackedJoints: getTrackedJointsForExercise({ ...ex, trackingProfileId }),
    biomechanicalAngles: ex.biomechanicalAngles || {
      primaryRange: { ideal: 90, min: 75, max: 110, unit: '°' },
      postureAlignment: { ideal: 175, min: 165, max: 180, unit: '°' }
    },
    accentColor: ex.accentColor || '#6D28D9'
  };
}
