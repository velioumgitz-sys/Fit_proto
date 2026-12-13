// FormFit Exercise Knowledge Base and Curated Demonstration Data
// Beginner-friendly bodyweight movements tracked privately on-device

export const EXERCISES = [
  {
    id: 'basic-squats',
    name: 'Basic Squats',
    category: 'Legs & Lower Body',
    difficulty: 'Beginner',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Hamstrings', 'Core & Hip Flexors'],
    repRange: '10 - 15 Reps',
    tempo: '2-1-2 (Controlled descent, smooth drive)',
    shortDescription: 'The foundational bodyweight lower-body movement. Builds natural hip mobility, leg endurance, and balanced squat mechanics without external weights.',
    instructions: {
      startingPosition: 'Stand tall with feet shoulder-width apart, toes pointing forward or angled slightly outward 10-20 degrees. Extend arms forward for balance or clasp hands in front of your chest.',
      bodyPosture: 'Keep your chest proud, shoulders relaxed down, and core engaged. Maintain natural neutral lumbar curve with gaze straight ahead.',
      handPositioning: 'Hold hands loosely in front of your chest (prayer position) or straight ahead at shoulder height to assist in keeping an upright torso.',
      movementDirection: 'Hinge hips backward and bend knees simultaneously as if sitting down into a chair. Descend until thighs are parallel to the floor (approx. 90° knee angle), keeping knees tracked over toes. Drive through heels and midfoot back to standing.',
      breathing: 'Inhale smoothly as you lower into the squat; exhale steadily as you drive through the floor to return to full standing lockout.',
      commonMistakes: [
        'Knees caving inward (valgus collapse) during descent or ascent',
        'Lifting heels off the ground or shifting weight forward onto toes',
        'Rounding the lower back or collapsing the chest forward',
        'Cutting depth short before reaching parallel'
      ]
    },
    keyMovementPoints: [
      'Maintain tripod foot balance: equal weight on your heels, big toe, and outer foot.',
      'Actively track knees outward in line with your second and third toes throughout.',
      'Descend until thighs are parallel to the floor (approx. 90° knee flexion).',
      'Keep your chest open and upright with natural neutral spine.',
      'Squeeze glutes at the top to complete full hip extension.'
    ],
    biomechanicalAngles: {
      kneeFlexionAtDepth: { ideal: 90, min: 75, max: 100, unit: '°' },
      hipFlexionAngle: { ideal: 85, min: 75, max: 95, unit: '°' },
      torsoInclinationAngle: { ideal: 70, min: 60, max: 80, unit: '°' }
    },
    accentColor: '#6D28D9',
    pillarLabel: 'AMBITION'
  },
  {
    id: 'pushups',
    name: 'Standard Pushups',
    category: 'Chest & Core',
    difficulty: 'Beginner',
    targetMuscles: ['Pectoralis Major', 'Triceps Brachii', 'Anterior Deltoids', 'Core & Abdominals'],
    repRange: '10 - 15 Reps',
    tempo: '2-1-1 (Controlled lowering, explosive push)',
    shortDescription: 'The gold-standard upper-body pushing movement developing chest power, triceps endurance, and total-body plank stability.',
    instructions: {
      startingPosition: 'Begin in a high plank position with hands positioned slightly wider than shoulder-width, fingers spread, feet together or hip-width apart.',
      bodyPosture: 'Maintain a straight, unbroken line from your head through your spine, hips, and down to your heels. Squeeze your glutes and brace your abdominals.',
      handPositioning: 'Place palms flat beneath your shoulders with fingers pointing forward or angled slightly outward. Screw your hands into the floor to engage lats.',
      movementDirection: 'Lower your entire body as one unit by bending your elbows backwards at a 45-degree angle (arrow shape, not a T-shape). Descend until your chest is roughly 2 to 3 inches off the floor, then press through palms to return to full lockout.',
      breathing: 'Inhale steadily as you lower your chest toward the floor; exhale forcefully as you drive through your palms back up to high plank.',
      commonMistakes: [
        'Flaring elbows out at 90 degrees, stressing the anterior shoulder capsule',
        'Sagging hips or lower back hyperextension due to disengaged core',
        'Piking hips upward into a pike or downward dog position',
        'Craning the neck toward the floor (leading with chin instead of chest)',
        'Incomplete range of motion, stopping before reaching 90-degree elbow depth'
      ]
    },
    keyMovementPoints: [
      'Maintain an unbroken rigid plank line from head to heels throughout the repetition.',
      'Tuck elbows at a 45° angle to your ribs rather than flaring out wide.',
      'Achieve chest-to-floor depth (elbows flexed to 90° or deeper).',
      'Keep neck neutral with gaze directed 6 inches ahead of your hands.',
      'Press through full palm surface to achieve full scapular protraction at the top.'
    ],
    biomechanicalAngles: {
      elbowFlexionAtDepth: { ideal: 90, min: 80, max: 100, unit: '°' },
      elbowFlareAngle: { ideal: 45, min: 35, max: 55, unit: '°' },
      torsoPlankAlignment: { ideal: 180, min: 172, max: 180, unit: '°' }
    },
    accentColor: '#172554',
    pillarLabel: 'DISCIPLINE'
  },
  {
    id: 'sumo-squats',
    name: 'Wide Sumo Squats',
    category: 'Legs & Lower Body',
    difficulty: 'Beginner',
    targetMuscles: ['Inner Thighs (Adductors)', 'Glutes', 'Quadriceps', 'Core'],
    repRange: '10 - 15 Reps',
    tempo: '2-1-2 (Wide stance, upright chest)',
    shortDescription: 'An easy, hip-friendly squat variation with a wider stance and angled toes that builds glute and inner-thigh strength with less ankle stress.',
    instructions: {
      startingPosition: 'Stand with feet wider than shoulder-width apart and turn your toes outward at roughly a 45-degree angle.',
      bodyPosture: 'Keep your torso upright, chest lifted, and core gently braced with shoulders relaxed away from your ears.',
      handPositioning: 'Clasp hands lightly in front of your chest or rest hands on your hips for steady balance.',
      movementDirection: 'Bend your knees outward over your toes and lower your hips straight down until thighs approach parallel, then press evenly through your heels back up.',
      breathing: 'Inhale slowly on the way down; exhale smoothly as you press back to standing.',
      commonMistakes: [
        'Allowing knees to collapse inward toward the center',
        'Leaning the torso too far forward instead of dropping straight down',
        'Shifting weight onto the inner edges of your feet'
      ]
    },
    keyMovementPoints: [
      'Take a comfortable wide stance with toes pointed out at 35°–45°.',
      'Track your knees directly in line with your angled toes.',
      'Keep your torso tall and drop hips straight down.',
      'Press firmly through your heels and squeeze glutes at the top.'
    ],
    biomechanicalAngles: {
      kneeFlexionAtDepth: { ideal: 95, min: 80, max: 110, unit: '°' },
      stanceWidthRatio: { ideal: 1.5, min: 1.3, max: 1.8, unit: 'x' }
    },
    accentColor: '#B91C1C',
    pillarLabel: 'SELF-BELIEF'
  },
  {
    id: 'lunges',
    name: 'Forward Lunges',
    category: 'Legs & Lower Body',
    difficulty: 'Beginner',
    targetMuscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Core & Balance'],
    repRange: '10 - 12 Reps',
    tempo: '2-1-2 (Controlled step, upright drive)',
    shortDescription: 'A straightforward single-leg movement that improves lower-body strength, hip stability, and everyday walking or running balance.',
    instructions: {
      startingPosition: 'Stand upright with feet hip-width apart, eyes looking forward, and hands on your hips or clasped at chest level.',
      bodyPosture: 'Maintain a tall spine without leaning excessively forward or arching your lower back.',
      handPositioning: 'Rest hands lightly on your hips or hold them together in front of your sternum for balance.',
      movementDirection: 'Take a natural step forward and bend both knees until your front thigh is near parallel to the floor (~90°). Push firmly through your front heel to return to standing.',
      breathing: 'Inhale as you step and lower into the lunge; exhale as you drive back to the start position.',
      commonMistakes: [
        'Letting the front knee drift inward across the midline',
        'Stepping too narrow (tightrope stance) which hurts balance',
        'Dropping the chest forward over the front thigh'
      ]
    },
    keyMovementPoints: [
      'Keep feet hip-width apart (like train tracks, not a tightrope).',
      'Lower straight down until both knees bend close to 90°.',
      'Keep your front heel planted flat on the floor.',
      'Push back smoothly to tall standing posture between steps.'
    ],
    biomechanicalAngles: {
      frontKneeAngle: { ideal: 90, min: 80, max: 105, unit: '°' },
      torsoAlignment: { ideal: 175, min: 165, max: 180, unit: '°' }
    },
    accentColor: '#D97706',
    pillarLabel: 'HARD WORK'
  },
  {
    id: 'calf-raises',
    name: 'Standing Calf Raises',
    category: 'Legs & Lower Body',
    difficulty: 'Beginner',
    targetMuscles: ['Gastrocnemius (Calves)', 'Soleus', 'Ankle Stabilizers'],
    repRange: '15 - 20 Reps',
    tempo: '1-1-2 (Crisp rise, slow lower)',
    shortDescription: 'One of the easiest standing exercises to warm up your lower legs, strengthen your ankles, and improve everyday balance.',
    instructions: {
      startingPosition: 'Stand tall with feet hip-width apart, knees straight (not locked stiff), and weight balanced evenly across the balls of your feet.',
      bodyPosture: 'Keep your torso upright, hips level, and gaze forward without swaying backward.',
      handPositioning: 'Place hands on your hips, at your sides, or lightly touch a chair/wall nearby if you want extra balance.',
      movementDirection: 'Press smoothly through the balls of your feet to lift both heels as high as possible, pause briefly at the top, and lower heels with control.',
      breathing: 'Exhale as you rise onto your toes; inhale slowly as you lower your heels back down.',
      commonMistakes: [
        'Bouncing quickly at the bottom instead of controlling the descent',
        'Rolling ankles outward onto the pinky toes',
        'Bending knees to cheat the upward lift'
      ]
    },
    keyMovementPoints: [
      'Keep knees straight and torso tall throughout every repetition.',
      'Press evenly through your big toe and second toe as heels rise.',
      'Pause for a brief beat at the highest point of the raise.',
      'Lower your heels smoothly all the way to the floor.'
    ],
    biomechanicalAngles: {
      anklePlantarflexion: { ideal: 135, min: 120, max: 150, unit: '°' },
      kneeAlignment: { ideal: 175, min: 165, max: 180, unit: '°' }
    },
    accentColor: '#6D28D9',
    pillarLabel: 'AMBITION'
  },
  {
    id: 'knee-raises',
    name: 'Standing Knee Raises',
    category: 'Core & Balance',
    difficulty: 'Beginner',
    targetMuscles: ['Lower Abdominals', 'Hip Flexors', 'Core Stabilizers', 'Glutes'],
    repRange: '12 - 16 Reps',
    tempo: '1-1-1 (Steady march, tall core)',
    shortDescription: 'A gentle, low-impact standing march that engages your lower core and hip flexors while keeping your back completely supported.',
    instructions: {
      startingPosition: 'Stand upright with feet hip-width apart, shoulders relaxed, and core lightly braced.',
      bodyPosture: 'Stay tall like a string is pulling the crown of your head upward—avoid rounding your back to meet your knee.',
      handPositioning: 'Place hands at waist height in front of you as a gentle target, or keep them on your hips.',
      movementDirection: 'Lift one knee upward toward hip height while keeping your standing leg steady and torso upright, then lower smoothly and alternate sides.',
      breathing: 'Exhale gently as you drive each knee up; inhale as your foot returns to the floor.',
      commonMistakes: [
        'Curling the chest or shoulders forward as the knee lifts',
        'Leaning backward to lift the leg higher',
        'Dropping the lifted foot quickly without control'
      ]
    },
    keyMovementPoints: [
      'Bring your knee up toward hip level without rounding your spine.',
      'Keep your standing leg strong and grounded.',
      'Engage your lower abs as you initiate each lift.',
      'Move smoothly in an alternating rhythm.'
    ],
    biomechanicalAngles: {
      kneeLiftHeight: { ideal: 90, min: 75, max: 105, unit: '°' },
      torsoPosture: { ideal: 178, min: 168, max: 180, unit: '°' }
    },
    accentColor: '#B91C1C',
    pillarLabel: 'SELF-BELIEF'
  },
  {
    id: 'jumping-jacks',
    name: 'Jumping Jacks',
    category: 'Full Body & Cardio',
    difficulty: 'Beginner',
    targetMuscles: ['Shoulders & Deltoids', 'Calves & Quads', 'Core', 'Cardiovascular System'],
    repRange: '15 - 25 Reps',
    tempo: '1-0-1 (Light, rhythmic pace)',
    shortDescription: 'A classic, energizing full-body warm-up and cardio movement that coordinates your arms and legs in one smooth rhythm.',
    instructions: {
      startingPosition: 'Stand upright with feet together and arms resting comfortably down at your sides.',
      bodyPosture: 'Keep your chest open, core lightly braced, and knees soft to absorb each landing gently.',
      handPositioning: 'Sweep arms outward and overhead in a wide arc until hands nearly meet above your head, then return smoothly to your sides.',
      movementDirection: 'Simultaneously hop feet out slightly wider than shoulder-width while raising arms overhead, then hop feet back together as arms lower.',
      breathing: 'Keep a steady, natural rhythmic breath—inhale as arms open upward, exhale as you return to start.',
      commonMistakes: [
        'Landing heavily with locked knees instead of soft, springy ankles',
        'Cutting arm range short before hands reach above shoulder level',
        'Shrugging shoulders up into the ears at the top'
      ]
    },
    keyMovementPoints: [
      'Move arms and legs together in one synchronized rhythm.',
      'Sweep arms cleanly overhead with elbows soft.',
      'Land lightly on the balls of your feet with slightly bent knees.',
      'Return fully to standing with arms at your sides between reps.'
    ],
    biomechanicalAngles: {
      shoulderElevation: { ideal: 165, min: 145, max: 180, unit: '°' },
      landingKneeSoftness: { ideal: 165, min: 155, max: 175, unit: '°' }
    },
    accentColor: '#D97706',
    pillarLabel: 'HARD WORK'
  }
];

export const DEMO_VIDEO_FILES = {
  'basic-squats': 'videos/basic-squats.mp4'
};

export const GET_DEMO_VIDEO_URL = (exerciseId) => {
  const file = DEMO_VIDEO_FILES[exerciseId];
  if (!file) return null;
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${file}`;
};

export const GET_EXERCISE_BY_ID = (id) => {
  return EXERCISES.find(ex => ex.id === id) || EXERCISES[0];
};
