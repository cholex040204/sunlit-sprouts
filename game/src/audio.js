// Sunlit Sprouts — all sound is synthesised with WebAudio. No audio
// files are loaded, so the game plays fully offline.
export function createSoundBank() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    playPlant() { tone(220, 140, 0.12, 'sine', 0.18); },
    playWater() {
      tone(900, 300, 0.35, 'sine', 0.1);
      tone(1200, 500, 0.3, 'sine', 0.06, 0.05);
    },
    playHarvest() {
      tone(523, 523, 0.12, 'triangle', 0.18);
      tone(659, 659, 0.12, 'triangle', 0.18, 0.1);
      tone(784, 784, 0.2, 'triangle', 0.18, 0.2);
    },
    playCoin() { tone(880, 1320, 0.14, 'sine', 0.16); },
    playBuy() { tone(440, 660, 0.12, 'triangle', 0.15); },
    playWeed() { tone(300, 90, 0.15, 'square', 0.1); },
    playPest() { tone(700, 200, 0.2, 'sawtooth', 0.08); },
    playDay() { tone(523, 784, 0.18, 'sine', 0.14); },
    playSeason() {
      tone(392, 392, 0.18, 'triangle', 0.16);
      tone(523, 523, 0.18, 'triangle', 0.16, 0.16);
      tone(659, 659, 0.3, 'triangle', 0.16, 0.32);
    },
    playWither() { tone(220, 110, 0.4, 'sawtooth', 0.12); },
    playEnd() {
      tone(523, 523, 0.22, 'triangle', 0.18);
      tone(659, 659, 0.22, 'triangle', 0.18, 0.2);
      tone(784, 784, 0.22, 'triangle', 0.18, 0.4);
      tone(1047, 1047, 0.4, 'triangle', 0.18, 0.6);
    },
  };
}
