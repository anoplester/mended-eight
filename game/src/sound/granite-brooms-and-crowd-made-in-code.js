// Every sound of the game, built from noise and plain tones: no files. A stone is low noise that brightens with
// speed, a broom is high noise that comes and goes with each stroke, a knock is a click with granite's short ring,
// and the crowd is a handful of rough voices.

const LOUDEST = 0.5;
const SMOOTHLY = 0.05;

/** Build the whole roof on an audio context. `play` takes what-the-roof-sounds-like-now, once a frame. */
export function buildTheSound(context, out = context.destination) {
  const all = context.createGain();
  all.gain.value = LOUDEST;
  const limit = context.createDynamicsCompressor();
  all.connect(limit).connect(out);
  const noise = noiseFor(context);

  const rumble = loop(context, noise, 'lowpass', 120, all);
  const grain = loop(context, noise, 'bandpass', 700, all);
  const scrub = loop(context, noise, 'bandpass', 3200, all);
  // Each stroke swells and fades: a slow wave turns the scrubbing up and down.
  const stroke = context.createOscillator();
  const swell = context.createGain();
  swell.gain.value = 0;
  stroke.connect(swell).connect(scrub.level.gain);
  stroke.start();

  const ease = (param, value) => param.setTargetAtTime(value, context.currentTime, SMOOTHLY);
  return {
    setLoudness: (share) => ease(all.gain, LOUDEST * share),
    play(now) {
      ease(rumble.level.gain, 0.85 * now.rumble ** 0.7);
      ease(rumble.filter.frequency, 90 + 330 * now.rumble);
      ease(grain.level.gain, 0.07 * now.rumble);
      ease(scrub.level.gain, 0.13 * now.scrub);
      ease(swell.gain, 0.12 * now.scrub);
      if (now.strokes > 0) ease(stroke.frequency, now.strokes);
      for (const loudness of now.knocks) knock(context, noise, all, loudness);
      if (now.crowd !== null) crowdCalls(context, noise, all, now.crowd);
    },
  };
}

function noiseFor(context) {
  const buffer = context.createBuffer(1, 2 * context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = 2 * Math.random() - 1;
  return buffer;
}

function loop(context, noise, type, frequency, out) {
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  const level = context.createGain();
  level.gain.value = 0;
  source.connect(filter).connect(level).connect(out);
  source.start();
  return { filter, level };
}

/** A gain that jumps to `loud` and dies away over `seconds`. */
function dyingAway(context, out, loud, seconds, after = 0, rise = 0.002) {
  const level = context.createGain();
  const from = context.currentTime + after;
  level.gain.setValueAtTime(0.0001, from);
  level.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud), from + rise);
  level.gain.exponentialRampToValueAtTime(0.0001, from + rise + seconds);
  level.connect(out);
  return { level, from, until: from + rise + seconds + 0.02 };
}

/** Granite on granite: a crack of noise, a short glassy ring, and a thud under a hard one. */
function knock(context, noise, out, loudness) {
  const crack = dyingAway(context, out, 1.5 * loudness, 0.035 + 0.05 * loudness);
  const source = context.createBufferSource();
  source.buffer = noise;
  const bright = context.createBiquadFilter();
  bright.type = 'bandpass';
  bright.frequency.value = 1300 + 1500 * loudness;
  bright.Q.value = 0.8;
  source.connect(bright).connect(crack.level);
  source.start(crack.from, Math.random());
  source.stop(crack.until);
  for (const [pitch, loud, seconds] of [[1180, 0.34, 0.1], [1930, 0.2, 0.07], [2870, 0.11, 0.05], [95, 0.9 * loudness, 0.16]]) {
    const ring = dyingAway(context, out, loud * loudness, seconds);
    const tone = context.createOscillator();
    tone.frequency.value = pitch * (0.97 + 0.06 * Math.random());
    tone.connect(ring.level);
    tone.start(ring.from);
    tone.stop(ring.until);
  }
}

/** For each mood: how many voices, where their pitch starts and ends, how long, how loud, and the vowel they shout. */
const CALLS = {
  cheer: { voices: 9, from: 1, to: 1.25, seconds: 1.1, loud: 0.075, vowel: 900, claps: 16 },
  gasp: { voices: 7, from: 1.1, to: 0.95, seconds: 0.45, loud: 0.06, vowel: 700, claps: 0 },
  groan: { voices: 7, from: 0.95, to: 0.68, seconds: 0.95, loud: 0.065, vowel: 480, claps: 0 },
};

function crowdCalls(context, noise, out, mood) {
  const { voices, from, to, seconds, loud, vowel, claps } = CALLS[mood];
  for (let i = 0; i < voices; i += 1) {
    const voice = dyingAway(context, out, loud, seconds * (0.7 + 0.5 * Math.random()), 0.16 * Math.random(), 0.09);
    const mouth = context.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.frequency.value = vowel * (0.85 + 0.3 * Math.random());
    mouth.Q.value = 2.2;
    const throat = context.createOscillator();
    throat.type = 'sawtooth';
    const pitch = (i % 2 ? 150 : 245) * (0.85 + 0.35 * Math.random());
    throat.frequency.setValueAtTime(pitch * from, voice.from);
    throat.frequency.linearRampToValueAtTime(pitch * to, voice.until);
    throat.connect(mouth).connect(voice.level);
    throat.start(voice.from);
    throat.stop(voice.until);
  }
  // Mittens clapping.
  for (let i = 0; i < claps; i += 1) {
    const clap = dyingAway(context, out, 0.09 + 0.07 * Math.random(), 0.05, 0.15 + 1.2 * Math.random());
    const source = context.createBufferSource();
    source.buffer = noise;
    const soft = context.createBiquadFilter();
    soft.type = 'bandpass';
    soft.frequency.value = 700 + 500 * Math.random();
    source.connect(soft).connect(clap.level);
    source.start(clap.from, Math.random());
    source.stop(clap.until);
  }
}
