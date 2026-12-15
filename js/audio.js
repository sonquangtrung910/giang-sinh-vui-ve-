// Polyphonic Web Audio Christmas music-box tracks + <audio> custom track engine

const NOTE_FREQ = {
  G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
};

// 1. Stille Nacht in 3/4 time (beats per event)
const SILENT_NIGHT_MELODY = [
  ["G4", 1.5, "C3", "E4"], ["A4", 0.5, null, null], ["G4", 1.0, "G3", null],
  ["E4", 3.0, "C3", "C4"],

  ["G4", 1.5, "C3", "E4"], ["A4", 0.5, null, null], ["G4", 1.0, "G3", null],
  ["E4", 3.0, "C3", "C4"],

  ["D5", 2.0, "G3", "B4"], ["D5", 1.0, "D3", null],
  ["B4", 3.0, "G3", "G4"],

  ["C5", 2.0, "C3", "E4"], ["C5", 1.0, "G3", null],
  ["G4", 3.0, "C3", "E4"],

  ["A4", 2.0, "F3", "C4"], ["A4", 1.0, "C3", null],
  ["C5", 1.5, "F3", "A4"], ["B4", 0.5, null, null], ["A4", 1.0, "F3", null],

  ["G4", 1.5, "C3", "E4"], ["A4", 0.5, null, null], ["G4", 1.0, "G3", null],
  ["E4", 3.0, "C3", "C4"],

  ["A4", 2.0, "F3", "C4"], ["A4", 1.0, "C3", null],
  ["C5", 1.5, "F3", "A4"], ["B4", 0.5, null, null], ["A4", 1.0, "F3", null],

  ["G4", 1.5, "C3", "E4"], ["A4", 0.5, null, null], ["G4", 1.0, "G3", null],
  ["E4", 3.0, "C3", "C4"],

  ["D5", 2.0, "G3", "B4"], ["D5", 1.0, "D3", null],
  ["F5", 1.5, "G3", "D4"], ["D5", 0.5, null, null], ["B4", 1.0, "B3", null],

  ["C5", 3.0, "C3", "G4"],
  ["E5", 3.0, "C3", "C4"],

  ["C5", 1.0, "C3", "E4"], ["G4", 1.0, "G3", null], ["E4", 1.0, "E3", null],
  ["G4", 1.5, "G3", "B3"], ["F4", 0.5, null, null], ["D4", 1.0, "D3", null],

  ["C4", 4.5, "C3", "E3"],
];

// 2. Jingle Bells (4/4 festive chorus)
const JINGLE_BELLS_MELODY = [
  ["E4", 1.0, "C3", "C4"], ["E4", 1.0, "G3", null], ["E4", 2.0, "C3", "G4"],
  ["E4", 1.0, "C3", "C4"], ["E4", 1.0, "G3", null], ["E4", 2.0, "C3", "G4"],
  ["E4", 1.0, "C3", "C4"], ["G4", 1.0, "G3", null], ["C4", 1.5, "C3", "E4"], ["D4", 0.5, null, null],
  ["E4", 4.0, "C3", "G4"],

  ["F4", 1.0, "F3", "C4"], ["F4", 1.0, "C3", null], ["F4", 1.5, "F3", "A4"], ["F4", 0.5, null, null],
  ["F4", 1.0, "C3", "C4"], ["E4", 1.0, "G3", null], ["E4", 1.0, "C3", "G4"], ["E4", 0.5, null, null], ["E4", 0.5, null, null],
  ["E4", 1.0, "D3", "A4"], ["D4", 1.0, "Fs3", null], ["D4", 1.0, "D3", "A4"], ["E4", 1.0, "G3", null],
  ["D4", 2.0, "G3", "B4"], ["G4", 2.0, "G3", "D4"],

  ["E4", 1.0, "C3", "C4"], ["E4", 1.0, "G3", null], ["E4", 2.0, "C3", "G4"],
  ["E4", 1.0, "C3", "C4"], ["E4", 1.0, "G3", null], ["E4", 2.0, "C3", "G4"],
  ["E4", 1.0, "C3", "C4"], ["G4", 1.0, "G3", null], ["C4", 1.5, "C3", "E4"], ["D4", 0.5, null, null],
  ["E4", 4.0, "C3", "G4"],

  ["F4", 1.0, "F3", "C4"], ["F4", 1.0, "C3", null], ["F4", 1.5, "F3", "A4"], ["F4", 0.5, null, null],
  ["F4", 1.0, "C3", "C4"], ["E4", 1.0, "G3", null], ["E4", 1.0, "C3", "G4"], ["E4", 0.5, null, null], ["E4", 0.5, null, null],
  ["G4", 1.0, "G3", "B4"], ["G4", 1.0, "D3", null], ["F4", 1.0, "G3", "B3"], ["D4", 1.0, "G3", null],
  ["C4", 4.0, "C3", "E4"],
];

// 3. We Wish You a Merry Christmas (3/4 warm waltz)
const WE_WISH_YOU_MELODY = [
  ["G4", 1.0, "C3", null],
  ["C5", 1.0, "C3", "E4"], ["C5", 0.5, null, null], ["D5", 0.5, null, null], ["C5", 0.5, "G3", null], ["B4", 0.5, null, null],
  ["A4", 1.0, "F3", "C4"], ["A4", 1.0, "C3", null], ["A4", 1.0, "F3", null],
  ["D5", 1.0, "G3", "B4"], ["D5", 0.5, null, null], ["E5", 0.5, null, null], ["D5", 0.5, "D3", null], ["C5", 0.5, null, null],
  ["B4", 1.0, "G3", "G4"], ["G4", 1.0, "D3", null], ["G4", 1.0, "G3", null],

  ["E5", 1.0, "C3", "G4"], ["E5", 0.5, null, null], ["F5", 0.5, null, null], ["E5", 0.5, "G3", null], ["D5", 0.5, null, null],
  ["C5", 1.0, "A3", "E4"], ["A4", 1.0, "E3", null], ["G4", 0.5, "C3", null], ["G4", 0.5, null, null],
  ["A4", 1.0, "F3", "C4"], ["D5", 1.0, "G3", "B4"], ["B4", 1.0, "G3", "D4"],
  ["C5", 3.0, "C3", "E4"],
];

// 4. O Christmas Tree (O Tannenbaum in 3/4)
const O_CHRISTMAS_TREE_MELODY = [
  ["G4", 1.0, "C3", null],
  ["C5", 0.75, "C3", "E4"], ["C5", 0.25, null, null], ["C5", 1.0, "G3", null], ["D5", 1.0, "G3", "B4"],
  ["E5", 0.75, "C3", "G4"], ["E5", 0.25, null, null], ["E5", 1.5, "G3", null], ["E5", 0.5, null, null],
  ["D5", 0.5, "G3", "B4"], ["E5", 0.5, null, null], ["F5", 1.0, "D3", "A4"], ["B4", 1.0, "G3", "D4"],
  ["D5", 1.0, "G3", "F4"], ["C5", 2.0, "C3", "E4"],

  ["G4", 1.0, "C3", null],
  ["C5", 0.75, "C3", "E4"], ["C5", 0.25, null, null], ["C5", 1.0, "G3", null], ["D5", 1.0, "G3", "B4"],
  ["E5", 0.75, "C3", "G4"], ["E5", 0.25, null, null], ["E5", 1.5, "G3", null], ["E5", 0.5, null, null],
  ["D5", 0.5, "G3", "B4"], ["E5", 0.5, null, null], ["F5", 1.0, "D3", "A4"], ["B4", 1.0, "G3", "D4"],
  ["D5", 1.0, "G3", "F4"], ["C5", 3.0, "C3", "E4"],
];

export const BUILTIN_TRACKS = {
  "silent-night": {
    title: "Silent Night (Hộp nhạc Giáng sinh)",
    beatSeconds: 0.46,
    melody: SILENT_NIGHT_MELODY,
  },
  "jingle-bells": {
    title: "Jingle Bells (Chuông Ngân Vang)",
    beatSeconds: 0.34,
    melody: JINGLE_BELLS_MELODY,
  },
  "we-wish-you": {
    title: "We Wish You a Merry Christmas",
    beatSeconds: 0.38,
    melody: WE_WISH_YOU_MELODY,
  },
  "o-christmas-tree": {
    title: "O Christmas Tree (Cây Thông Noel)",
    beatSeconds: 0.42,
    melody: O_CHRISTMAS_TREE_MELODY,
  },
};

export class AudioEngine {
  constructor(audioElement, onStateChange) {
    this.audioEl = audioElement;
    this.onStateChange = onStateChange;

    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.schedulerTimer = null;

    this.unlocked = false;
    this.playing = false;
    this.mode = "builtin"; // "builtin" | "custom"
    this.builtInTrack = "silent-night";
    this.trackTitle = "Silent Night";
    this.customAudioUrl = "";
    this.enabledByDefault = true;
    this.volume = 0.75;

    this.stepIndex = 0;
    this.nextNoteTime = 0;
    this.beatSeconds = 0.46;

    if (this.audioEl) {
      this.audioEl.loop = true;
      this.audioEl.volume = this.volume;
      this.audioEl.addEventListener("error", () => {
        // Keep UI responsive without uncaught errors if a custom audio fails to decode
        if (this.mode === "custom" && this.playing) {
          this.playing = false;
          this._notify();
        }
      });
    }
  }

  applyConfig(musicConfig) {
    const prevUrl = this.customAudioUrl;
    const prevMode = this.mode;
    const prevTrack = this.builtInTrack;

    const requestedTrack = musicConfig?.builtInTrack || "silent-night";
    this.builtInTrack = BUILTIN_TRACKS[requestedTrack] ? requestedTrack : "silent-night";
    this.beatSeconds = BUILTIN_TRACKS[this.builtInTrack].beatSeconds;
    this.trackTitle = musicConfig?.trackTitle || BUILTIN_TRACKS[this.builtInTrack].title;
    this.enabledByDefault = musicConfig?.enabledByDefault !== false;
    this.customAudioUrl = (musicConfig?.customAudioUrl || "").trim();
    this.mode = this.customAudioUrl ? "custom" : "builtin";

    if (this.mode === "custom" && this.audioEl) {
      const urlChanged = prevUrl !== this.customAudioUrl;
      if (urlChanged) {
        try {
          this.audioEl.src = this.customAudioUrl;
          this.audioEl.load();
        } catch {
          // Ignore media load edge errors
        }
      }
      if (this.playing) {
        if (prevMode === "builtin") {
          this._stopBuiltinScheduler();
        }
        if (this.unlocked && (prevMode === "builtin" || urlChanged)) {
          this._playCustom();
        }
      }
    } else {
      if (this.audioEl) {
        try {
          this.audioEl.pause();
          this.audioEl.removeAttribute("src");
          this.audioEl.load();
        } catch {
          // Ignore
        }
      }
      const trackChanged = prevTrack !== this.builtInTrack;
      if (trackChanged) {
        this.stepIndex = 0;
      }
      if ((prevMode === "custom" || trackChanged) && this.playing && this.unlocked) {
        this._startBuiltinScheduler();
      }
    }

    this._notify();
  }

  setVolume(level01) {
    const clamped = Math.min(1, Math.max(0, Number(level01)));
    this.volume = Number.isFinite(clamped) ? clamped : 0.75;
    if (this.masterGain) {
      this.masterGain.gain.value = 0.32 * this.volume;
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  async unlockAndMaybeStart() {
    this.unlocked = true;
    this._ensureContext();

    if (this.ctx && this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore headless autoplay block
      }
    }

    if (this.enabledByDefault) {
      await this.play();
    } else {
      this._notify();
    }
  }

  async toggle() {
    this.unlocked = true;
    if (this.playing) {
      this.pause();
    } else {
      await this.play();
    }
  }

  async play() {
    this.unlocked = true;
    if (this.mode === "custom") {
      this._stopBuiltinScheduler();
      await this._playCustom();
    } else {
      this._stopCustomAudio();
      await this._startBuiltinScheduler();
    }
    this._notify();
  }

  pause() {
    this.playing = false;
    this._stopBuiltinScheduler();
    this._stopCustomAudio();
    this._notify();
  }

  _ensureContext() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.32 * this.volume;

      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.88;

      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.26;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.22;
      const wetFilter = this.ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 2400;

      this.masterGain.connect(dryGain);
      dryGain.connect(this.ctx.destination);

      this.masterGain.connect(this.delayNode);
      this.delayNode.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(this.delayNode);
      wetFilter.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  async _startBuiltinScheduler() {
    this._ensureContext();
    if (!this.ctx) {
      this.playing = true;
      return;
    }

    if (this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore in headless environments
      }
    }

    this._stopBuiltinScheduler();
    this.playing = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    const scheduleAhead = () => {
      if (!this.playing || this.mode !== "builtin" || !this.ctx) return;
      const track = BUILTIN_TRACKS[this.builtInTrack] || BUILTIN_TRACKS["silent-night"];
      const melodyList = track.melody;
      const beatSec = track.beatSeconds;
      const horizon = this.ctx.currentTime + 0.28;
      while (this.nextNoteTime < horizon) {
        const [melody, beats, bass, harmony] = melodyList[this.stepIndex % melodyList.length];
        const dur = beats * beatSec;

        if (melody && NOTE_FREQ[melody]) {
          this._triggerMusicBoxNote(NOTE_FREQ[melody], this.nextNoteTime, dur * 1.15, 0.34, "melody");
        }
        if (bass && NOTE_FREQ[bass]) {
          this._triggerMusicBoxNote(NOTE_FREQ[bass], this.nextNoteTime, dur * 1.4, 0.16, "bass");
        }
        if (harmony && NOTE_FREQ[harmony]) {
          this._triggerMusicBoxNote(NOTE_FREQ[harmony], this.nextNoteTime + 0.06, dur * 1.1, 0.12, "harmony");
        }

        this.nextNoteTime += dur;
        this.stepIndex = (this.stepIndex + 1) % melodyList.length;
      }
    };

    scheduleAhead();
    this.schedulerTimer = window.setInterval(scheduleAhead, 90);
  }

  _triggerMusicBoxNote(freq, startTime, duration, peakGain, voice) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc1.type = voice === "bass" ? "triangle" : "sine";
      osc1.frequency.setValueAtTime(freq, startTime);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const harmonicGain = this.ctx.createGain();
      harmonicGain.gain.value = voice === "melody" ? 0.2 : 0.08;

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.25, duration));

      osc1.connect(env);
      osc2.connect(harmonicGain);
      harmonicGain.connect(env);
      env.connect(this.masterGain);

      const stopAt = startTime + Math.max(0.3, duration) + 0.05;
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
    } catch {
      // Ignore scheduling errors
    }
  }

  _stopBuiltinScheduler() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  async _playCustom() {
    if (!this.audioEl || !this.customAudioUrl) {
      this.playing = false;
      return;
    }
    try {
      if (!this.audioEl.src || !this.audioEl.src.endsWith(this.customAudioUrl)) {
        this.audioEl.src = this.customAudioUrl;
      }
      this.playing = true;
      const playPromise = this.audioEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        await playPromise;
      }
    } catch {
      // Headless or blocked autoplay: keep UI clean with zero uncaught errors
      this.playing = false;
    }
  }

  _stopCustomAudio() {
    if (!this.audioEl) return;
    try {
      this.audioEl.pause();
    } catch {
      // Ignore
    }
  }

  _notify() {
    if (typeof this.onStateChange === "function") {
      this.onStateChange({
        playing: this.playing,
        mode: this.mode,
        trackTitle: this.trackTitle,
      });
    }
  }
}
