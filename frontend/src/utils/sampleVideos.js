// Sample Video Providers and Procedural Exercise Video Synthesizer
// Calm, peaceful studio visualizer for offline-guaranteed playback

const generatedVideoCache = {};

/**
 * Creates a real, playable WebM video Blob via Canvas captureStream.
 * Guarantees 100% offline, zero-lag, zero-CORS playback on any browser.
 */
export function generateProceduralExerciseVideo(exerciseId, isUserWithError = false, durationSec = 4) {
  const cacheKey = `${exerciseId}-${isUserWithError ? 'user' : 'pro'}`;
  if (generatedVideoCache[cacheKey]) {
    return Promise.resolve(generatedVideoCache[cacheKey]);
  }

  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
        reject(new Error('Browser video recording is not supported for synthetic preview.'));
        return;
      }

      const stream = canvas.captureStream(30);
      let mediaRecorder;

      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
      } catch (e) {
        mediaRecorder = new MediaRecorder(stream);
      }

      const chunks = [];
      let settled = false;
      const finishReject = (err) => {
        if (!settled) {
          settled = true;
          clearInterval(interval);
          clearTimeout(safetyTimer);
          reject(err);
        }
      };

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onerror = (e) => {
        finishReject(e?.error || new Error('MediaRecorder failed while rendering preview.'));
      };

      mediaRecorder.onstop = () => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        if (chunks.length === 0) {
          reject(new Error('Generated preview produced an empty video stream.'));
          return;
        }
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        generatedVideoCache[cacheKey] = url;
        resolve(url);
      };

      mediaRecorder.start();

      const fps = 30;
      const totalFrames = fps * durationSec;
      let currentFrame = 0;

      const interval = setInterval(() => {
        const progress = (currentFrame % fps) / fps;
        renderSyntheticExerciseFrame(ctx, exerciseId, progress, isUserWithError);
        currentFrame++;

        if (currentFrame >= totalFrames) {
          clearInterval(interval);
          try {
            if (mediaRecorder.state !== 'inactive') mediaRecorder.stop();
          } catch (stopErr) {
            finishReject(stopErr);
          }
        }
      }, 1000 / fps);

      // Prevent infinite hang if background tab throttles MediaRecorder
      const safetyTimer = setTimeout(() => {
        finishReject(new Error('Studio demonstration generation timed out.'));
      }, (durationSec + 6) * 1000);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Renders a peaceful, calm studio exercise visualization frame
 */
export function renderSyntheticExerciseFrame(ctx, exerciseId, progress, isUserWithError) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // Background - Cool athletic studio canvas
  ctx.fillStyle = '#F4F6FB';
  ctx.fillRect(0, 0, w, h);

  // Studio floor
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, h * 0.76, w, h * 0.24);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  ctx.lineTo(w, h * 0.76);
  ctx.stroke();

  // Ambient light
  const ambient = ctx.createRadialGradient(w / 2, h * 0.4, 20, w / 2, h * 0.4, 280);
  ambient.addColorStop(0, isUserWithError ? 'rgba(217, 119, 6, 0.10)' : 'rgba(109, 40, 217, 0.12)');
  ambient.addColorStop(1, 'transparent');
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, w, h);

  // Phase calculation (sinusoidal rep movement: 0 to 1)
  const repCycle = Math.sin(progress * Math.PI * 2);
  const depth = (repCycle + 1) / 2; // 0 to 1

  // Athlete Figure
  ctx.save();
  ctx.translate(w / 2, h / 2);

  const athleteColor = isUserWithError ? '#D97706' : '#172554';
  const jointColor = '#6D28D9';

  const isSquat = exerciseId === 'weighted-squats' || exerciseId === 'basic-squats' || exerciseId === 'sumo-squats' || exerciseId?.includes('squat');

  if (exerciseId === 'sumo-squats') {
    renderSumoSquatFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (isSquat) {
    renderSquatFigure(ctx, depth, isUserWithError, athleteColor, jointColor, exerciseId === 'weighted-squats');
  } else if (exerciseId === 'lunges') {
    renderLungeFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (exerciseId === 'calf-raises') {
    renderCalfRaiseFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (exerciseId === 'knee-raises') {
    renderKneeRaiseFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (exerciseId === 'jumping-jacks') {
    renderJumpingJackFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (exerciseId === 'upright-dumbbell-row') {
    renderUprightRowFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (exerciseId === 'forward-dumbbell-row') {
    renderBentRowFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else if (exerciseId === 'pushups') {
    renderPushupFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  } else {
    renderSingleRowFigure(ctx, depth, isUserWithError, athleteColor, jointColor);
  }

  ctx.restore();

  // Top Watermark Pill Badge
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DCE3F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(16, 16, isUserWithError ? 175 : 185, 26, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isUserWithError ? '#D97706' : '#6D28D9';
  ctx.beginPath();
  ctx.arc(28, 29, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#172554';
  ctx.fillText(isUserWithError ? 'Athlete Session Clip' : 'Gold Standard Movement', 38, 33);
  ctx.restore();
}

function renderSquatFigure(ctx, depth, isError, color, jointColor, hasWeights = true) {
  const hipY = -20 + depth * 55;
  const kneeY = 40 + depth * 15;
  const footY = 110;
  const kneeSpread = isError ? 40 - depth * 22 : 46 + depth * 5; // Knee cave error!

  // Head & Torso
  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(0, hipY - 75, 14, 0, Math.PI * 2);
  ctx.fill();

  // Torso
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY - 60);
  ctx.lineTo(0, hipY);
  ctx.stroke();

  if (hasWeights) {
    // Dumbbells at shoulders
    ctx.fillStyle = '#475569';
    ctx.fillRect(-35, hipY - 65, 12, 22);
    ctx.fillRect(23, hipY - 65, 12, 22);
  } else {
    // Basic bodyweight squat: hands joined in front for natural balance
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-16, hipY - 48);
    ctx.lineTo(0, hipY - 32);
    ctx.lineTo(16, hipY - 48);
    ctx.stroke();
    ctx.fillStyle = jointColor;
    ctx.beginPath();
    ctx.arc(0, hipY - 32, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs (Left & Right)
  ctx.lineWidth = 9;
  ctx.beginPath();
  // Left leg
  ctx.moveTo(-15, hipY);
  ctx.lineTo(-kneeSpread, kneeY);
  ctx.lineTo(-35, footY);
  // Right leg
  ctx.moveTo(15, hipY);
  ctx.lineTo(kneeSpread, kneeY);
  ctx.lineTo(35, footY);
  ctx.stroke();

  // Feet
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-45, footY);
  ctx.lineTo(-25, footY);
  ctx.moveTo(25, footY);
  ctx.lineTo(45, footY);
  ctx.stroke();
}

function renderUprightRowFigure(ctx, depth, isError, color, jointColor) {
  const pullHeight = depth;
  const elbowExcess = isError ? pullHeight * 25 : 0;

  // Head
  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(0, -90, 14, 0, Math.PI * 2);
  ctx.fill();

  // Torso
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -75);
  ctx.lineTo(0, 0);
  ctx.stroke();

  // Arms & Dumbbells
  const shoulderY = -65;
  const elbowY = -15 - pullHeight * 50 - elbowExcess;
  const handY = 5 - pullHeight * 60;

  ctx.lineWidth = 7.5;
  ctx.beginPath();
  // Left arm
  ctx.moveTo(-16, shoulderY);
  ctx.lineTo(-45 - pullHeight * 15, elbowY);
  ctx.lineTo(-15, handY);
  // Right arm
  ctx.moveTo(16, shoulderY);
  ctx.lineTo(45 + pullHeight * 15, elbowY);
  ctx.lineTo(15, handY);
  ctx.stroke();

  // Dumbbells
  ctx.fillStyle = '#475569';
  ctx.fillRect(-22, handY - 6, 14, 12);
  ctx.fillRect(8, handY - 6, 14, 12);

  // Legs
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-15, 60);
  ctx.lineTo(-15, 110);
  ctx.moveTo(10, 0);
  ctx.lineTo(15, 60);
  ctx.lineTo(15, 110);
  ctx.stroke();
}

function renderBentRowFigure(ctx, depth, isError, color, jointColor) {
  const pull = depth;
  const backBend = isError ? 12 : 0;

  // Torso (Bent 45 deg)
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-35, -20 + backBend);
  ctx.lineTo(25, 0);
  ctx.stroke();

  // Head
  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(-55, -35 + backBend, 14, 0, Math.PI * 2);
  ctx.fill();

  // Row Arm
  const elbowY = 30 - pull * 45;
  const elbowX = -5 + pull * 15;
  const handY = 55 - pull * 50;

  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-30, -15);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(-15, handY);
  ctx.stroke();

  // Dumbbell
  ctx.fillStyle = '#475569';
  ctx.fillRect(-22, handY - 8, 16, 16);

  // Legs
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(25, 0);
  ctx.lineTo(15, 55);
  ctx.lineTo(15, 110);
  ctx.stroke();
}

function renderSingleRowFigure(ctx, depth, isError, color, jointColor) {
  const pull = depth;
  const twist = isError ? pull * 15 : 0;

  // Bench
  ctx.fillStyle = '#C8D6CE';
  ctx.fillRect(-80, 20, 160, 12);
  ctx.fillRect(-60, 32, 10, 75);
  ctx.fillRect(50, 32, 10, 75);

  // Torso (horizontal on bench)
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -10 - twist);
  ctx.lineTo(35, -5);
  ctx.stroke();

  // Head
  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(-60, -15, 14, 0, Math.PI * 2);
  ctx.fill();

  // Supporting Hand
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-35, -5);
  ctx.lineTo(-40, 20);
  ctx.stroke();

  // Working Row Arm
  const elbowY = 15 - pull * 40;
  const handY = 35 - pull * 42;
  ctx.beginPath();
  ctx.moveTo(-25, -10 - twist);
  ctx.lineTo(5 + pull * 10, elbowY);
  ctx.lineTo(-5, handY);
  ctx.stroke();

  // Dumbbell
  ctx.fillStyle = '#475569';
  ctx.fillRect(-12, handY - 6, 16, 14);

  // Kneeling leg
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(30, -5);
  ctx.lineTo(25, 20);
  ctx.lineTo(55, 20);
  // Standing foot
  ctx.moveTo(35, -5);
  ctx.lineTo(60, 55);
  ctx.lineTo(60, 105);
  ctx.stroke();
}

function renderPushupFigure(ctx, depth, isError, color, jointColor) {
  const press = depth; // 0 = at top plank, 1 = chest near floor
  const hipSag = isError ? 16 * (1 - press * 0.4) : 0;
  const flare = isError ? 12 : 0;

  const floorY = 95;
  const handX = -45;
  const feetX = 75;

  const shoulderY = floorY - 60 + press * 36;
  const shoulderX = handX + 10;
  const hipY = floorY - 62 + press * 36 + hipSag;
  const hipX = 15;

  // Head
  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(shoulderX - 25, shoulderY - 8, 13, 0, Math.PI * 2);
  ctx.fill();

  // Torso / Plank Line (Shoulder -> Hip)
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(hipX, hipY);
  ctx.stroke();

  // Legs (Hip -> Feet)
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(feetX, floorY);
  ctx.stroke();

  // Arms: Shoulder -> Elbow -> Hand
  const elbowY = shoulderY + (isError ? 10 : 18) - press * 10;
  const elbowX = shoulderX - 18 - flare;

  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(handX, floorY);
  ctx.stroke();

  // Hands on floor
  ctx.fillStyle = '#475569';
  ctx.fillRect(handX - 6, floorY - 3, 14, 6);

  // Toes on floor
  ctx.fillRect(feetX - 4, floorY - 3, 10, 6);
}

function renderSumoSquatFigure(ctx, depth, isError, color, jointColor) {
  const hipY = -20 + depth * 52;
  const kneeY = 40 + depth * 12;
  const footY = 110;
  const kneeSpread = isError ? 52 - depth * 22 : 66 + depth * 8;

  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(0, hipY - 75, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY - 60);
  ctx.lineTo(0, hipY);
  ctx.stroke();

  // Hands clasped at chest
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-16, hipY - 48);
  ctx.lineTo(0, hipY - 32);
  ctx.lineTo(16, hipY - 48);
  ctx.stroke();

  // Wide Sumo Legs
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-15, hipY);
  ctx.lineTo(-kneeSpread, kneeY);
  ctx.lineTo(-68, footY);
  ctx.moveTo(15, hipY);
  ctx.lineTo(kneeSpread, kneeY);
  ctx.lineTo(68, footY);
  ctx.stroke();

  // Out-turned feet
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-82, footY);
  ctx.lineTo(-58, footY);
  ctx.moveTo(58, footY);
  ctx.lineTo(82, footY);
  ctx.stroke();
}

function renderLungeFigure(ctx, depth, isError, color, jointColor) {
  const hipY = -12 + depth * 36;
  const footY = 110;
  const torsoTilt = isError ? depth * 12 : 0;

  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(torsoTilt, hipY - 75, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(torsoTilt, hipY - 60);
  ctx.lineTo(0, hipY);
  ctx.stroke();

  // Arms on hips
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(torsoTilt - 10, hipY - 45);
  ctx.lineTo(-22, hipY - 22);
  ctx.lineTo(-10, hipY - 5);
  ctx.moveTo(torsoTilt + 10, hipY - 45);
  ctx.lineTo(22, hipY - 22);
  ctx.lineTo(10, hipY - 5);
  ctx.stroke();

  // Front & back legs
  ctx.lineWidth = 9;
  ctx.beginPath();
  // Front leg
  ctx.moveTo(-10, hipY);
  ctx.lineTo(-35 - depth * 12, 42 + depth * 10);
  ctx.lineTo(-40 - depth * 10, footY);
  // Back leg
  ctx.moveTo(10, hipY);
  ctx.lineTo(28 + depth * 12, 46 + depth * 32);
  ctx.lineTo(52 + depth * 12, footY - depth * 8);
  ctx.stroke();
}

function renderCalfRaiseFigure(ctx, depth, isError, color, jointColor) {
  const lift = depth * 22;
  const footY = 110;

  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(0, -96 - lift, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -80 - lift);
  ctx.lineTo(0, -10 - lift);
  ctx.stroke();

  // Arms at sides
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-16, -68 - lift);
  ctx.lineTo(-26, -20 - lift);
  ctx.moveTo(16, -68 - lift);
  ctx.lineTo(26, -20 - lift);
  ctx.stroke();

  // Straight legs rising on toes
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-12, -10 - lift);
  ctx.lineTo(-14, 52 - lift);
  ctx.lineTo(-14, footY - lift);
  ctx.lineTo(-24, footY);
  ctx.moveTo(12, -10 - lift);
  ctx.lineTo(14, 52 - lift);
  ctx.lineTo(14, footY - lift);
  ctx.lineTo(24, footY);
  ctx.stroke();
}

function renderKneeRaiseFigure(ctx, depth, isError, color, jointColor) {
  const footY = 110;
  const kneeLiftY = 48 - depth * 52;

  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(0, -94, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(0, -8);
  ctx.stroke();

  // Hands at waist target
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-16, -66);
  ctx.lineTo(-24, -36);
  ctx.lineTo(-12, -24);
  ctx.moveTo(16, -66);
  ctx.lineTo(24, -36);
  ctx.lineTo(12, -24);
  ctx.stroke();

  // Standing left leg + raised right knee
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(-14, 52);
  ctx.lineTo(-14, footY);
  ctx.moveTo(12, -8);
  ctx.lineTo(30, kneeLiftY);
  ctx.lineTo(30, kneeLiftY + 52);
  ctx.stroke();
}

function renderJumpingJackFigure(ctx, depth, isError, color, jointColor) {
  const jump = depth * 12;
  const legSpread = 16 + depth * 38;
  const armEndX = 24 + depth * 28;
  const armEndY = -12 - depth * 105;
  const footY = 110 - jump;

  ctx.fillStyle = jointColor;
  ctx.beginPath();
  ctx.arc(0, -92 - jump, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -76 - jump);
  ctx.lineTo(0, -8 - jump);
  ctx.stroke();

  // Sweeping arms
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-15, -66 - jump);
  ctx.lineTo(-armEndX, armEndY);
  ctx.moveTo(15, -66 - jump);
  ctx.lineTo(armEndX, armEndY);
  ctx.stroke();

  // Jumping legs
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-12, -8 - jump);
  ctx.lineTo(-legSpread, footY);
  ctx.moveTo(12, -8 - jump);
  ctx.lineTo(legSpread, footY);
  ctx.stroke();
}

export const SAMPLE_WORKOUT_PRESETS = [
  {
    id: 'sample-squat-valgus',
    exerciseId: 'basic-squats',
    title: 'Squat – Knee Alignment Check (78% Form)',
    description: 'Realistic session with gentle inward knee movement on ascent.',
    duration: '0:04',
    formScore: '78%',
    isUserWithError: true
  },
  {
    id: 'sample-squat-good',
    exerciseId: 'basic-squats',
    title: 'Squat – Natural Balanced Movement (94% Form)',
    description: 'Smooth parallel depth, balanced stance, and clean knee tracking.',
    duration: '0:04',
    formScore: '94%',
    isUserWithError: false
  },
  {
    id: 'sample-pushup-flare',
    exerciseId: 'pushups',
    title: 'Pushup – Elbow Flare & Hip Sag Check (74% Form)',
    description: 'Elbows flared outward at 90 degrees with gentle core sag.',
    duration: '0:04',
    formScore: '74%',
    isUserWithError: true
  },
  {
    id: 'sample-pushup-good',
    exerciseId: 'pushups',
    title: 'Pushup – Neutral Plank & 45° Elbows (95% Form)',
    description: 'Crisp rigid plank line, chest to floor depth, and clean 45° elbow path.',
    duration: '0:04',
    formScore: '95%',
    isUserWithError: false
  }
];
