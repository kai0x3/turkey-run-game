// All sound is synthesised with WebAudio: no audio files, no network.
// A gobble, a flap, a thud, a pickup chirp, a dash whoosh, a stage jingle,
// a caught sting and an escaped fanfare, plus a quiet plucked melody loop.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A pentatonic amble in A major, plucked softly under the run.
  const MELODY = [440, 554, 659, 880, 659, 554, 440, 330, 392, 440, 0, 659, 587, 494, 440, 0];

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone({ frequency, endFrequency, duration, type, volume, when = 0, attack = 0.008 }) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume, when = 0, lowpass = 1200 }) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function gobble() {
    if (!ensure()) return;
    // Three quick descending warbles: the turkey's own voice.
    for (let i = 0; i < 3; i += 1) {
      tone({ frequency: 620 - i * 90, endFrequency: 380 - i * 60, duration: 0.09, type: 'sawtooth', volume: 0.16, when: i * 0.11 });
      tone({ frequency: 930 - i * 120, duration: 0.07, type: 'triangle', volume: 0.1, when: i * 0.11 + 0.02 });
    }
  }

  function flap() {
    noise({ duration: 0.12, volume: 0.12, lowpass: 900 });
    tone({ frequency: 300, endFrequency: 520, duration: 0.1, type: 'sine', volume: 0.08 });
  }

  function thud() {
    tone({ frequency: 140, endFrequency: 55, duration: 0.18, type: 'sine', volume: 0.3 });
    noise({ duration: 0.12, volume: 0.18, lowpass: 500 });
  }

  function pickup() {
    tone({ frequency: 880, endFrequency: 1320, duration: 0.1, type: 'triangle', volume: 0.16 });
    tone({ frequency: 1320, duration: 0.08, type: 'sine', volume: 0.1, when: 0.07 });
  }

  function dash() {
    noise({ duration: 0.25, volume: 0.14, lowpass: 2400 });
  }

  function smash() {
    noise({ duration: 0.16, volume: 0.22, lowpass: 700 });
    tone({ frequency: 220, endFrequency: 70, duration: 0.14, type: 'square', volume: 0.12 });
  }

  function jingle() {
    [523, 659, 784, 1047].forEach((frequency, i) => {
      tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.16, when: i * 0.09 });
    });
  }

  function caughtSting() {
    [392, 370, 349, 311].forEach((frequency, i) => {
      tone({ frequency, duration: 0.3, type: 'sawtooth', volume: 0.14, when: i * 0.16 });
    });
    tone({ frequency: 98, endFrequency: 49, duration: 0.7, type: 'sine', volume: 0.22, when: 0.5 });
  }

  function fanfare() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((frequency, i) => {
      tone({ frequency, duration: 0.28, type: 'triangle', volume: 0.18, when: i * 0.12 });
      tone({ frequency: frequency / 2, duration: 0.28, type: 'sine', volume: 0.08, when: i * 0.12 });
    });
  }

  function startMusic() {
    if (!ensure() || musicTimer !== null) return;
    musicStep = 0;
    musicTimer = window.setInterval(() => {
      if (muted || !context) return;
      const frequency = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      if (frequency > 0) {
        tone({ frequency, duration: 0.3, type: 'triangle', volume: 0.05 });
        tone({ frequency: frequency / 2, duration: 0.34, type: 'sine', volume: 0.03 });
      }
    }, 240);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      ensure();
    },
    gobble,
    flap,
    thud,
    pickup,
    dash,
    smash,
    jingle,
    caughtSting,
    fanfare,
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
