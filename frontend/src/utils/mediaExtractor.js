/**
 * Client-side media preparation for PG menu images/PDFs and Food Photo / Short Video analysis.
 * Keeps payloads lightweight and extracts real video keyframes cleanly in-browser.
 */

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function compressImageFileToDataUrl(file, maxEdge = 1024, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxEdge / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 640) * scale));
        const h = Math.max(1, Math.round((img.height || 480) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(url);
        resolve(out);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode selected image.'));
    };
    img.src = url;
  });
}

export function extractVideoKeyframes(file, frameCount = 3, maxEdge = 720) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      try { URL.revokeObjectURL(url); } catch {}
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Could not decode uploaded video format in this browser.'));
    };

    video.onloadedmetadata = async () => {
      try {
        const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 2;
        const timestamps = [];
        const n = Math.max(1, Math.min(3, frameCount));
        for (let i = 0; i < n; i++) {
          timestamps.push(Math.min(dur * 0.95, (dur * (i + 0.5)) / n));
        }

        const frames = [];
        const scale = Math.min(1, maxEdge / Math.max(video.videoWidth || 640, video.videoHeight || 480));
        const w = Math.max(1, Math.round((video.videoWidth || 640) * scale));
        const h = Math.max(1, Math.round((video.videoHeight || 480) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        for (const t of timestamps) {
          await new Promise((resSeek) => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              ctx.drawImage(video, 0, 0, w, h);
              frames.push(canvas.toDataURL('image/jpeg', 0.78));
              resSeek();
            };
            video.addEventListener('seeked', onSeeked, { once: true });
            video.currentTime = t;
          });
        }

        cleanup();
        resolve({ frames, durationSec: Math.round(dur * 10) / 10 });
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.src = url;
  });
}
