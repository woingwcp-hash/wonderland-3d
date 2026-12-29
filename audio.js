/********************************************************************
         * [FILE: js/audio.js]
         * 2. PURE WEB AUDIO MUSICAL SYNTHESIZER (TTS VOICE COMPLETELY DISABLED)
         ********************************************************************/
        let audioCtx = null;

        function ensureAudioCtx() {
            if (!gameState.sfxEnabled) return;
            if (!audioCtx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) {
                    audioCtx = new AudioContextClass();
                }
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
        }

        function syncSfxToggleUI() {
            const btn = document.getElementById('btn-sfx-toggle');
            const icon = document.getElementById('sfx-icon');
            const label = document.getElementById('sfx-label');
            if (!btn || !icon || !label) return;
            if (gameState.sfxEnabled) {
                btn.className = 'btn-toy-sm flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-400 text-white font-bold px-3 py-2 rounded-2xl border-2 border-sky-300 text-xs sm:text-sm whitespace-nowrap';
                icon.className = 'fa-solid fa-music text-sm';
                label.textContent = '音效：開';
            } else {
                btn.className = 'btn-toy-sm flex items-center justify-center gap-1.5 bg-slate-400 hover:bg-slate-500 text-white font-bold px-3 py-2 rounded-2xl border-2 border-slate-300 text-xs sm:text-sm whitespace-nowrap';
                icon.className = 'fa-solid fa-volume-xmark text-sm';
                label.textContent = '音效：關';
            }
        }

        function toggleSfx() {
            gameState.sfxEnabled = !gameState.sfxEnabled;
            syncSfxToggleUI();
            if (gameState.sfxEnabled) {
                playPopSound(520);
            }
            if (typeof window.saveGameProgress === 'function') {
                window.saveGameProgress();
            }
        }

        // Play cheerful wooden/clay pop sound on tap
        function playPopSound(freq = 420) {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(freq * 1.8, audioCtx.currentTime + 0.12);
                gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.13);
            } catch (e) {}
        }

        // Classic Mario-style Jump "Boing!" Sound
        function playMarioJumpSound() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(180, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(620, audioCtx.currentTime + 0.18);
                gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.19);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.2);
            } catch (e) {}
        }

        // Classic Mario Coin "Bling!" Sound (B5 -> E6)
        function playCoinSound() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const now = audioCtx.currentTime;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(987.77, now); // B5
                osc.frequency.setValueAtTime(1318.51, now + 0.075); // E6
                gain.gain.setValueAtTime(0.24, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.36);
            } catch (e) {}
        }

        // Classic Stage Clear Fanfare when Hero reaches the Goal Flagpole
        function playStageClearFanfare() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const melody = [
                    { f: 523.25, t: 0, d: 0.12 },
                    { f: 659.25, t: 0.12, d: 0.12 },
                    { f: 783.99, t: 0.24, d: 0.12 },
                    { f: 1046.50, t: 0.36, d: 0.22 },
                    { f: 783.99, t: 0.58, d: 0.14 },
                    { f: 1046.50, t: 0.72, d: 0.42 }
                ];
                melody.forEach(n => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    const st = audioCtx.currentTime + n.t;
                    osc.frequency.setValueAtTime(n.f, st);
                    gain.gain.setValueAtTime(0.25, st);
                    gain.gain.exponentialRampToValueAtTime(0.001, st + n.d);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(st);
                    osc.stop(st + n.d + 0.02);
                });
            } catch (e) {}
        }

        // Musical xylophone scale for counting 1 to 10
        const SCALE_FREQS = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50, 1174.66, 1318.51];
        function playCountingNote(index) {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const freq = SCALE_FREQS[(index - 1) % SCALE_FREQS.length];
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
                gain.gain.setValueAtTime(0.28, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.36);
            } catch (e) {}
        }

        // Cheerful chime for correct answer
        function playSuccessChime() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const notes = [523.25, 659.25, 783.99, 1046.50];
                notes.forEach((freq, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    const startTime = audioCtx.currentTime + idx * 0.08;
                    osc.frequency.setValueAtTime(freq, startTime);
                    gain.gain.setValueAtTime(0.22, startTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(startTime);
                    osc.stop(startTime + 0.36);
                });
            } catch (e) {}
        }

        // Gentle soft wobble sound (no harsh buzzer!)
        function playGentleNudge() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(300, audioCtx.currentTime);
                osc.frequency.linearRampToValueAtTime(250, audioCtx.currentTime + 0.2);
                gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.24);
            } catch (e) {}
        }

        // Cute Train Whistle ("Choo-Choo!")
        function playTrainWhistle() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                [0, 0.28].forEach(offset => {
                    [587.33, 739.99].forEach(freq => {
                        const osc = audioCtx.createOscillator();
                        const gain = audioCtx.createGain();
                        osc.type = 'triangle';
                        const st = audioCtx.currentTime + offset;
                        osc.frequency.setValueAtTime(freq, st);
                        gain.gain.setValueAtTime(0.14, st);
                        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
                        osc.connect(gain);
                        gain.connect(audioCtx.destination);
                        osc.start(st);
                        osc.stop(st + 0.23);
                    });
                });
            } catch (e) {}
        }

        // Magical Treasure Chest Unlock Arpeggio Sound
        function playChestOpenSound() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const notes = [392.00, 493.88, 587.33, 783.99, 987.77, 1174.66];
                notes.forEach((freq, i) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    const st = audioCtx.currentTime + i * 0.065;
                    osc.frequency.setValueAtTime(freq, st);
                    gain.gain.setValueAtTime(0.24, st);
                    gain.gain.exponentialRampToValueAtTime(0.001, st + 0.32);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(st);
                    osc.stop(st + 0.33);
                });
            } catch (e) {}
        }

        // Playful double-bite munch sound ("chomp-chomp!")
        function playMunchSound() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                [0, 0.11].forEach(offset => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    const st = audioCtx.currentTime + offset;
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(240, st);
                    osc.frequency.exponentialRampToValueAtTime(95, st + 0.08);
                    gain.gain.setValueAtTime(0.28, st);
                    gain.gain.exponentialRampToValueAtTime(0.001, st + 0.095);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(st);
                    osc.stop(st + 0.1);
                });
            } catch (e) {}
        }

        // Filtered noise burst + rising bloop for water gun splash
        function playSplashSound() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const now = audioCtx.currentTime;
                const bufLen = Math.floor(audioCtx.sampleRate * 0.16);
                const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
                const data = buf.getChannelData(0);
                for (let i = 0; i < bufLen; i++) {
                    data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
                }
                const noise = audioCtx.createBufferSource();
                noise.buffer = buf;
                const filter = audioCtx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(900, now);
                filter.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
                filter.Q.value = 1.2;
                const nGain = audioCtx.createGain();
                nGain.gain.setValueAtTime(0.22, now);
                nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(audioCtx.destination);
                noise.start(now);

                const osc = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(280, now + 0.03);
                osc.frequency.exponentialRampToValueAtTime(740, now + 0.18);
                g.gain.setValueAtTime(0.18, now + 0.03);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                osc.connect(g);
                g.connect(audioCtx.destination);
                osc.start(now + 0.03);
                osc.stop(now + 0.21);
            } catch (e) {}
        }

        // Comic mallet thump + boing for shape bridge hammering
        function playHammerBonkSound() {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const now = audioCtx.currentTime;
                const thump = audioCtx.createOscillator();
                const tGain = audioCtx.createGain();
                thump.type = 'triangle';
                thump.frequency.setValueAtTime(175, now);
                thump.frequency.exponentialRampToValueAtTime(58, now + 0.12);
                tGain.gain.setValueAtTime(0.36, now);
                tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                thump.connect(tGain);
                tGain.connect(audioCtx.destination);
                thump.start(now);
                thump.stop(now + 0.15);

                const boing = audioCtx.createOscillator();
                const bGain = audioCtx.createGain();
                boing.type = 'sine';
                boing.frequency.setValueAtTime(260, now + 0.05);
                boing.frequency.exponentialRampToValueAtTime(680, now + 0.19);
                bGain.gain.setValueAtTime(0.18, now + 0.05);
                bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                boing.connect(bGain);
                bGain.connect(audioCtx.destination);
                boing.start(now + 0.05);
                boing.stop(now + 0.23);
            } catch (e) {}
        }

        // Crisp ascending bubble pop
        function playBubblePopSound(step = 1) {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const now = audioCtx.currentTime;
                const base = SCALE_FREQS[Math.max(0, (step - 1)) % SCALE_FREQS.length] || 587.33;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(base * 0.72, now);
                osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.075);
                gain.gain.setValueAtTime(0.24, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.1);
            } catch (e) {}
        }

        // Surprise egg crack + hatch chime
        function playEggCrackSound(stage = 1) {
            if (!gameState.sfxEnabled) return;
            try {
                ensureAudioCtx();
                if (!audioCtx) return;
                const now = audioCtx.currentTime;
                const bufLen = Math.floor(audioCtx.sampleRate * 0.06);
                const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
                const data = buf.getChannelData(0);
                for (let i = 0; i < bufLen; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 2);
                }
                const src = audioCtx.createBufferSource();
                src.buffer = buf;
                const hp = audioCtx.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.value = 1800;
                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0.22, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                src.connect(hp);
                hp.connect(gain);
                gain.connect(audioCtx.destination);
                src.start(now);
                if (stage >= 2) {
                    playChestOpenSound();
                } else {
                    playPopSound(660);
                }
            } catch (e) {}
        }

        // No-op stub: Speech synthesis completely removed as requested by user
        function speakCantonese() {
            // Intentionally empty: TTS voice readout disabled
        }
