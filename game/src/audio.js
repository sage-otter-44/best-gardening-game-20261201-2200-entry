// VERDANT ACRES — audio.js
// Gentle WebAudio music and sound effects, synthesized live — no audio files.
// Music starts on the player's first interaction (browsers block autoplay).

const MELODY = [
  // A slow pentatonic lullaby: [midi note, beats]. Loops forever.
  [72, 1], [76, 1], [79, 1.5], [76, 0.5], [74, 1], [72, 1],
  [69, 1], [71, 1], [72, 2], [0, 1],
  [72, 1], [76, 1], [81, 1.5], [79, 0.5], [76, 1], [74, 1],
  [76, 1], [79, 1], [76, 2], [0, 1],
];
const BEAT_SECONDS = 0.42;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Create the audio engine. Call `unlock()` from a user gesture. */
export function createAudio() {
  return {
    ctx: null,
    musicTimer: null,
    melodyStep: 0,
    unlocked: false,
    muted: false,
  };
}

/** Start the AudioContext and the music loop. Safe to call repeatedly. */
export function unlockAudio(audio) {
  if (audio.unlocked) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.unlocked = true;
    scheduleMelody(audio);
  } catch {
    audio.unlocked = false;
  }
}

function scheduleMelody(audio) {
  if (!audio.ctx || audio.muted) return;
  const [midi, beats] = MELODY[audio.melodyStep % MELODY.length];
  audio.melodyStep += 1;
  if (midi > 0) pluck(audio.ctx, midiToFreq(midi), BEAT_SECONDS * beats * 0.9, 0.05);
  audio.musicTimer = window.setTimeout(
    () => scheduleMelody(audio),
    BEAT_SECONDS * beats * 1000,
  );
}

/** A soft triangle pluck with a quick fade. */
function pluck(ctx, freq, seconds, gainValue) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(gainValue, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.05);
}

/** A short filtered noise burst (water splash, rustle). */
function noiseBurst(ctx, seconds, gainValue, filterFreq) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

/** Play one named effect: plant, water, harvest, coin, shoo, click, day. */
export function playSfx(audio, name) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  try {
    if (name === 'plant') {
      pluck(ctx, midiToFreq(64), 0.18, 0.08);
      window.setTimeout(() => pluck(ctx, midiToFreq(69), 0.15, 0.06), 70);
    } else if (name === 'water') {
      noiseBurst(ctx, 0.35, 0.12, 1800);
    } else if (name === 'harvest') {
      pluck(ctx, midiToFreq(76), 0.15, 0.08);
      window.setTimeout(() => pluck(ctx, midiToFreq(81), 0.2, 0.08), 80);
    } else if (name === 'coin') {
      pluck(ctx, midiToFreq(88), 0.12, 0.07);
      window.setTimeout(() => pluck(ctx, midiToFreq(93), 0.25, 0.07), 70);
    } else if (name === 'shoo') {
      pluck(ctx, midiToFreq(60), 0.1, 0.06);
      window.setTimeout(() => pluck(ctx, midiToFreq(67), 0.12, 0.06), 60);
    } else if (name === 'day') {
      pluck(ctx, midiToFreq(72), 0.3, 0.05);
      window.setTimeout(() => pluck(ctx, midiToFreq(79), 0.35, 0.05), 150);
    } else {
      pluck(ctx, midiToFreq(67), 0.08, 0.05);
    }
  } catch {
    // A sound that fails must never break the game.
  }
}

/** Mute or unmute music and effects. */
export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.musicTimer !== null) {
    window.clearTimeout(audio.musicTimer);
    audio.musicTimer = null;
  }
  if (!muted && audio.unlocked) scheduleMelody(audio);
}
