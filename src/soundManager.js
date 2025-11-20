export class SoundManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3; // Master volume
        this.masterGain.connect(this.ctx.destination);

        this.bgmOscillators = [];
        this.isPlayingBgm = false;
        this.isMuted = false;

        // Simple melody sequence (frequencies)
        this.melody = [
            330, 330, 330, 262, 330, 392, 196, // E4, E4, E4, C4, E4, G4, G3
            262, 196, 165, 220, 247, 233, 220, // C4, G3, E3, A3, B3, Bb3, A3
        ];
        this.currentNoteIndex = 0;
        this.nextNoteTime = 0;
        this.tempo = 0.15; // Seconds per note
    }

    init() {
        // Resume context on user interaction if suspended
        if (this.ctx.state === 'suspended') {
            const resume = () => {
                this.ctx.resume();
                window.removeEventListener('click', resume);
                window.removeEventListener('keydown', resume);
            };
            window.addEventListener('click', resume);
            window.addEventListener('keydown', resume);
        }
    }

    playBgm() {
        if (this.isPlayingBgm) return;
        this.isPlayingBgm = true;
        this.nextNoteTime = this.ctx.currentTime;
        this.scheduleNote();
    }

    scheduleNote() {
        if (!this.isPlayingBgm) return;

        const secondsPerBeat = this.tempo;

        // Lookahead: Schedule notes for the next interval
        while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
            this.playNote(this.melody[this.currentNoteIndex], this.nextNoteTime);
            this.nextNoteTime += secondsPerBeat;
            this.currentNoteIndex = (this.currentNoteIndex + 1) % this.melody.length;
        }

        requestAnimationFrame(() => this.scheduleNote());
    }

    playNote(freq, time) {
        if (this.isMuted) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.value = freq;

        gain.gain.setValueAtTime(0.1, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + this.tempo - 0.05);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + this.tempo);
    }

    playShoot() {
        if (this.isMuted) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, time);
        osc.frequency.exponentialRampToValueAtTime(110, time + 0.1);

        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + 0.1);
    }

    playHit() {
        if (this.isMuted) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, time);
        osc.frequency.exponentialRampToValueAtTime(50, time + 0.1);

        gain.gain.setValueAtTime(0.2, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + 0.1);
    }

    playEnemyDie() {
        if (this.isMuted) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        // Noise-like effect using random frequency modulation could be complex, 
        // so we use a low square wave for "crunch"
        osc.type = 'square';
        osc.frequency.setValueAtTime(100, time);
        osc.frequency.exponentialRampToValueAtTime(10, time + 0.2);

        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(time);
        osc.stop(time + 0.2);
    }
}
