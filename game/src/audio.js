// Neon Kickoff — sound effects via WebAudio, no audio files.
// One job: short synthesized beeps and cheers for kicks, whistles and goals.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    kick() { tone(180, 0.09, 'square', 0.12, 90); },
    pass() { tone(420, 0.07, 'sine', 0.1, 640); },
    bounce() { tone(140, 0.05, 'triangle', 0.08, 90); },
    whistle(long) {
      tone(2200, long ? 0.5 : 0.16, 'square', 0.07);
      if (long) setTimeout(() => tone(2200, 0.5, 'square', 0.07), 120);
    },
    goal() {
      tone(523, 0.18, 'sine', 0.16);
      setTimeout(() => tone(659, 0.18, 'sine', 0.16), 140);
      setTimeout(() => tone(784, 0.4, 'sine', 0.18), 280);
      noise(1.4, 0.22, 900); // crowd roar
    },
    toggleMute() { muted = !muted; return muted; },
  };
}
