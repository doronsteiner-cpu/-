/**
 * Casino Sound Engine using Web Audio API and SpeechSynthesis
 * Zero external audio files required - 100% reliable and instantaneous.
 */

export type AnnouncerVoicePreset =
  | 'female-soft'
  | 'female-energetic'
  | 'classic-dealer'
  | 'male-deep';

export interface VoicePresetOption {
  id: AnnouncerVoicePreset;
  label: string;
  description: string;
}

export const ANNOUNCER_VOICE_PRESETS: VoicePresetOption[] = [
  { id: 'female-soft', label: 'נשי עדין', description: 'קול נשי רך וברור' },
  { id: 'female-energetic', label: 'נשי נמרץ', description: 'קול נשי קצבי ומודגש' },
  { id: 'classic-dealer', label: 'קלאסי', description: 'טון מאוזן בסגנון מונטה קרלו' },
  { id: 'male-deep', label: 'גברי עמוק', description: 'קול גברי נמוך וסמכותי' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private voiceEnabled: boolean = true;
  private voicePreset: AnnouncerVoicePreset = 'female-soft';
  private selectedVoiceURI: string = 'auto';
  private ballRollingOsc: OscillatorNode | null = null;
  private ballRollingGain: GainNode | null = null;

  constructor() {
    // AudioContext will be initialized on first user gesture
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refresh = () => {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) {
          this.cachedVoices = list;
        }
      };
      refresh();
      window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    }
  }

  private initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted && this.ballRollingGain) {
      try {
        this.ballRollingGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
      } catch {}
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
  }

  public getVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public setVoicePreset(preset: AnnouncerVoicePreset) {
    this.voicePreset = preset;
  }

  public getVoicePreset(): AnnouncerVoicePreset {
    return this.voicePreset;
  }

  public setSelectedVoiceURI(uri: string) {
    this.selectedVoiceURI = uri;
  }

  public getSelectedVoiceURI(): string {
    return this.selectedVoiceURI;
  }

  /**
   * Sound of placing or moving a casino chip
   */
  public playChipClick() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      // High ceramic click
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1200, now);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1600 + Math.random() * 400, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.07);
    } catch {}
  }

  /**
   * Sound of clearing chips / sweep
   */
  public playClearChips() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800 - i * 150, now + i * 0.03);
        gain.gain.setValueAtTime(0.08, now + i * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.06);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.03);
        osc.stop(now + i * 0.03 + 0.07);
      }
    } catch {}
  }

  /**
   * Metal ball bouncing against steel/iron separators / frets
   * Synthesizes sharp resonant metallic pings with high harmonic ringing
   */
  public playBallFretBounce(intensity: number = 1.0) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = Math.min(0.28 * intensity, 0.35);

      // Metallic impact: dual high-frequency harmonic oscillators (steel-on-iron ping)
      const fundamental = 2600 + Math.random() * 400;
      const overtone = fundamental * 1.62; // inharmonic metallic overtone

      [fundamental, overtone].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freq, now);
        filter.Q.setValueAtTime(8, now); // High Q for metallic ringing resonance

        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + 0.04);

        const oscVol = idx === 0 ? vol : vol * 0.45;
        gain.gain.setValueAtTime(oscVol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.05);
      });
    } catch {}
  }

  /**
   * Metal ball settling firmly into pocket
   */
  public playBallPocketDrop() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      // Low metallic clunk
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.09);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);

      // Rapid metallic chatter settles immediately
      this.playBallFretBounce(0.6);
      setTimeout(() => this.playBallFretBounce(0.3), 40);
    } catch {}
  }

  /**
   * Starts a continuous metallic rolling sound while the ball speeds along the brass/iron track
   */
  public startBallRoll() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    this.stopBallRoll();

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      // Bandpass tuned to metal track resonance
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.setValueAtTime(4, now);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);

      gain.gain.setValueAtTime(0.04, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      this.ballRollingOsc = osc;
      this.ballRollingGain = gain;
    } catch {}
  }

  public stopBallRoll() {
    if (this.ballRollingOsc) {
      try {
        if (this.ballRollingGain && this.ctx) {
          this.ballRollingGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.ballRollingGain.gain.setValueAtTime(0, this.ctx.currentTime);
        }
        this.ballRollingOsc.stop();
        this.ballRollingOsc.disconnect();
      } catch {}
      this.ballRollingOsc = null;
      this.ballRollingGain = null;
    }
  }

  /**
   * Stops all active wheel sounds immediately when the wheel stops
   * ensures only the dealer voice speaks with zero sound interference
   */
  public stopAllSpinSounds() {
    this.stopBallRoll();
  }

  /**
   * Win sound effect (played gently)
   */
  public playWin(isBigWin: boolean = false) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const freqs = isBigWin
        ? [523.25, 659.25, 783.99, 1046.5]
        : [523.25, 659.25, 783.99];

      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        const startTime = now + idx * 0.07;
        const duration = 0.25;

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.12, startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.03);
      });
    } catch {}
  }

  private cachedVoices: SpeechSynthesisVoice[] = [];

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      this.cachedVoices = voices;
    }
    return this.cachedVoices;
  }

  public getHebrewVoices(): SpeechSynthesisVoice[] {
    return this.getAvailableVoices().filter(
      (v) =>
        v.lang.toLowerCase().startsWith('he') ||
        v.lang.toLowerCase().startsWith('iw') ||
        /hebrew|עברית/i.test(v.name)
    );
  }

  private resolveVoiceConfig(
    lang: 'he' | 'en',
    preset: AnnouncerVoicePreset = this.voicePreset,
    voiceURI: string = this.selectedVoiceURI
  ): { voice: SpeechSynthesisVoice | null; pitch: number; rate: number } {
    const voices = this.getAvailableVoices();
    const femalePattern =
      /female|hila|carmit|aviva|shira|noa|maya|yael|sara|tamar|michal|samantha|zira|victoria|karen|eva|jenny|aria|natasha|libby|sonia|google\s*(עברית|hebrew)|woman/i;
    const malePattern =
      /\bmale\b|asaf|avi|dan\b|david|ori|yossi|moshe|guy|adam|daniel|alex|tom|mark|george|ryan/i;

    let chosenVoice: SpeechSynthesisVoice | null = null;
    let isKnownFemale = false;
    let isKnownMale = false;

    if (voiceURI && voiceURI !== 'auto') {
      chosenVoice = voices.find((v) => v.voiceURI === voiceURI) || null;
      if (chosenVoice) {
        isKnownFemale = femalePattern.test(chosenVoice.name) && !malePattern.test(chosenVoice.name);
        isKnownMale = malePattern.test(chosenVoice.name);
      }
    }

    if (!chosenVoice && voices.length > 0) {
      const heVoices =
        lang === 'he'
          ? voices.filter(
              (v) =>
                v.lang.toLowerCase().startsWith('he') ||
                v.lang.toLowerCase().startsWith('iw') ||
                /hebrew|עברית/i.test(v.name)
            )
          : [];

      if (preset === 'male-deep') {
        const heMale = heVoices.find((v) => malePattern.test(v.name));
        if (heMale) {
          chosenVoice = heMale;
          isKnownMale = true;
        } else if (heVoices.length > 0) {
          chosenVoice = heVoices[0];
          isKnownFemale = femalePattern.test(chosenVoice.name) && !malePattern.test(chosenVoice.name);
        } else {
          chosenVoice =
            voices.find((v) => v.lang.toLowerCase().startsWith('en') && malePattern.test(v.name)) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
            voices[0];
          isKnownMale = chosenVoice ? malePattern.test(chosenVoice.name) : false;
        }
      } else {
        // Female / Classic preference
        const heFemale = heVoices.find((v) => femalePattern.test(v.name) && !malePattern.test(v.name));
        const heNonMale = heVoices.find((v) => !malePattern.test(v.name));
        if (heFemale) {
          chosenVoice = heFemale;
          isKnownFemale = true;
        } else if (heNonMale) {
          chosenVoice = heNonMale;
          isKnownFemale = true;
        } else if (heVoices.length > 0) {
          chosenVoice = heVoices[0];
          isKnownMale = malePattern.test(chosenVoice.name);
        } else {
          const enFemale = voices.find(
            (v) => v.lang.toLowerCase().startsWith('en') && femalePattern.test(v.name) && !malePattern.test(v.name)
          );
          if (enFemale) {
            chosenVoice = enFemale;
            isKnownFemale = true;
          } else {
            chosenVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
          }
        }
      }
    }

    let pitch = 1.15;
    let rate = 0.96;

    switch (preset) {
      case 'female-soft':
        pitch = isKnownFemale ? 1.15 : isKnownMale ? 1.44 : 1.32;
        rate = 0.94;
        break;
      case 'female-energetic':
        pitch = isKnownFemale ? 1.26 : isKnownMale ? 1.52 : 1.38;
        rate = 1.07;
        break;
      case 'classic-dealer':
        pitch = 1.0;
        rate = 0.98;
        break;
      case 'male-deep':
        pitch = isKnownMale ? 0.85 : isKnownFemale ? 0.72 : 0.78;
        rate = 0.92;
        break;
    }

    return { voice: chosenVoice, pitch, rate };
  }

  /**
   * Play a short sample announcement so the user can audition voice tones
   */
  public previewVoice(
    preset: AnnouncerVoicePreset = this.voicePreset,
    voiceURI: string = this.selectedVoiceURI
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance('17 שחור. אתה זכית ב-100 דולר.');
      utterance.lang = 'he-IL';
      const { voice, pitch, rate } = this.resolveVoiceConfig('he', preset, voiceURI);
      if (voice) {
        utterance.voice = voice;
      }
      utterance.pitch = pitch;
      utterance.rate = rate;
      utterance.volume = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {}
  }

  /**
   * Concise speech synthesis dealer announcement addressed to a male player:
   * First: winning number & color (e.g. "18 אדום")
   * Second: win or loss amount addressed to a man (e.g. "אתה זכית ב-400 דולר")
   */
  public announceSpinResult(
    num: number,
    color: string,
    netProfit: number,
    totalWon: number,
    totalBet: number,
    laPartageRefund: number = 0,
    lang: 'he' | 'en' = 'he'
  ) {
    if (this.isMuted || !this.voiceEnabled || typeof window === 'undefined') return;
    if (!('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      let text = '';

      if (lang === 'he') {
        const colorHe =
          num === 0
            ? 'ירוק'
            : color === 'red'
            ? 'אדום'
            : 'שחור';
        const numText = num === 0 ? 'אפס ירוק' : `${num} ${colorHe}`;

        if (totalWon > 0) {
          if (laPartageRefund > 0) {
            text = `${numText}. אתה זכית ב-${totalWon} דולר, כולל החזר לה פארטאז' של ${laPartageRefund} דולר.`;
          } else {
            text = `${numText}. אתה זכית ב-${totalWon} דולר.`;
          }
        } else if (totalBet > 0) {
          text = `${numText}. אתה הפסדת ${totalBet} דולר. בהצלחה בסיבוב הבא.`;
        } else {
          text = `${numText}.`;
        }
      } else {
        const colorEn = num === 0 ? 'Green Zero' : color === 'red' ? 'Red' : 'Black';
        const numText = num === 0 ? 'Green Zero' : `${num} ${colorEn}`;

        if (totalWon > 0) {
          text = `${numText}. You won ${totalWon} dollars!`;
        } else if (totalBet > 0) {
          text = `${numText}. You lost ${totalBet} dollars.`;
        } else {
          text = `${numText}.`;
        }
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'he' ? 'he-IL' : 'en-US';
      const { voice, pitch, rate } = this.resolveVoiceConfig(lang);
      if (voice) {
        utterance.voice = voice;
      }
      utterance.pitch = pitch;
      utterance.rate = rate;
      utterance.volume = 1.0;

      window.speechSynthesis.speak(utterance);
    } catch {}
  }

  /**
   * Backwards compatible announceWinner
   */
  public announceWinner(num: number, color: string, lang: 'he' | 'en' = 'he') {
    this.announceSpinResult(num, color, 0, 0, 0, 0, lang);
  }
}

export const soundEngine = new SoundEngine();
