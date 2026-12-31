/********************************************************************
 * [FILE: clay-shop/audio.js]
 * Synthesized playful Web Audio API SFX + strictly MANUAL-ONLY
 * Cantonese voice prompts (zh-HK). Never speaks automatically.
 ********************************************************************/
(function () {
    const STORAGE_KEY = 'wonderland_clay_shop_v1';
    let audioCtx = null;
    let sfxEnabled = true;

    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        if (typeof saved.sfxEnabled === 'boolean') sfxEnabled = saved.sfxEnabled;
    } catch (_) {}

    function ensureCtx() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function saveSfxPref() {
        try {
            const cur = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            cur.sfxEnabled = sfxEnabled;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
        } catch (_) {}
    }

    function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
        if (!sfxEnabled) return;
        const ctx = ensureCtx();
        if (!ctx) return;
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
    }

    // Soft bouncy clay squelch + ascending pentatonic marimba note
    function playScoopPlop(stepIndex = 0) {
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        const f = notes[Math.max(0, stepIndex) % notes.length];
        tone(175, 0.11, 'sine', 0.18, 340, 0);
        tone(f, 0.24, 'triangle', 0.2, f * 1.03, 0.025);
    }

    // Bubbly syrup drop into magic blender
    function playDropSplash() {
        tone(340, 0.09, 'sine', 0.16, 620, 0);
        tone(480, 0.11, 'sine', 0.13, 860, 0.06);
    }

    // Playful rising blender whir + sparkle pop
    function playBlenderWhir() {
        tone(160, 0.34, 'sawtooth', 0.055, 520, 0);
        tone(240, 0.34, 'triangle', 0.09, 640, 0.02);
        tone(987.77, 0.22, 'sine', 0.18, 1318.5, 0.32);
        tone(1318.5, 0.28, 'triangle', 0.15, 1567.98, 0.38);
    }

    // Warm crisp brass counter service bell chime
    function playBellDing() {
        tone(1318.5, 0.72, 'sine', 0.2, null, 0);
        tone(2637.0, 0.42, 'sine', 0.11, null, 0);
        tone(3955.5, 0.22, 'triangle', 0.06, null, 0);
    }

    // Cute crisp wafer biscuit tap
    function playCookieClink() {
        tone(920, 0.07, 'triangle', 0.16, 680, 0);
        tone(1380, 0.06, 'sine', 0.1, 1120, 0.03);
    }

    // Soft descending whoosh tossing scoop away
    function playTossWhoosh() {
        tone(560, 0.24, 'sine', 0.14, 170, 0);
        tone(310, 0.18, 'triangle', 0.09, 130, 0.06);
    }

    // Comical bouncy tumble notes when 6+ scoop tower collapses
    function playToppleCrash() {
        [360, 290, 230, 185, 250].forEach((f, i) => {
            tone(f, 0.13, 'triangle', 0.16, f * 0.65, i * 0.075);
        });
    }

    // Upbeat 4-note happy victory chime
    function playHappyFanfare() {
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((f, i) => {
            tone(f, 0.28, 'triangle', 0.2, f * 1.01, i * 0.085);
            tone(f * 2, 0.18, 'sine', 0.07, null, i * 0.085);
        });
    }

    // Funny shivering brain-freeze sound (too many scoops)
    function playBrainFreeze() {
        for (let i = 0; i < 6; i++) {
            const f = (i % 2 === 0) ? 1040 : 880;
            tone(f, 0.085, 'sine', 0.12, f * 0.94, i * 0.065);
        }
        tone(1480, 0.35, 'triangle', 0.08, 1220, 0.08);
    }

    // Cute low tummy rumble (empty / too few)
    function playTummyRumble() {
        tone(155, 0.2, 'sawtooth', 0.07, 105, 0);
        tone(132, 0.22, 'triangle', 0.12, 92, 0.15);
    }

    // Hilarious rising kettle whistle + comic pop (chili prank!)
    function playChiliSteam() {
        tone(520, 0.52, 'sine', 0.13, 1980, 0);
        tone(280, 0.14, 'square', 0.06, 120, 0.5);
        tone(760, 0.14, 'triangle', 0.16, 1180, 0.56);
    }

    // Crisp pitch-climbing balloon pop
    function playBalloonPop(step = 1) {
        const base = 420 + Math.min(step, 5) * 120;
        tone(base, 0.07, 'sine', 0.2, base * 2.1, 0);
        tone(base * 1.6, 0.14, 'triangle', 0.14, base * 2.4, 0.04);
    }

    // Playful button tap pop
    function playTapPop() {
        tone(560, 0.065, 'sine', 0.13, 740, 0);
    }

    // STRICTLY MANUAL-ONLY Cantonese voice prompts (zh-HK)
    function pickCantoneseVoice() {
        if (!('speechSynthesis' in window)) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        return (
            voices.find(v => /zh[-_]hk/i.test(v.lang)) ||
            voices.find(v => /yue/i.test(v.lang) || /cantonese|廣東|粵/i.test(v.name)) ||
            voices.find(v => /^zh/i.test(v.lang)) ||
            null
        );
    }

    function speakCantoneseManual(text, manualTrigger = false) {
        if (manualTrigger !== true) return false;
        if (!text || !('speechSynthesis' in window)) return false;
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(String(text));
            utter.lang = 'zh-HK';
            const voice = pickCantoneseVoice();
            if (voice) utter.voice = voice;
            utter.rate = 0.92;
            utter.pitch = 1.08;
            utter.volume = 1.0;
            window.speechSynthesis.speak(utter);
            return true;
        } catch (_) {
            return false;
        }
    }

    function toggleSfx() {
        sfxEnabled = !sfxEnabled;
        saveSfxPref();
        if (sfxEnabled) playTapPop();
        return sfxEnabled;
    }

    window.ClayAudio = {
        ensureCtx,
        isSfxEnabled: () => sfxEnabled,
        toggleSfx,
        playScoopPlop,
        playDropSplash,
        playBlenderWhir,
        playBellDing,
        playCookieClink,
        playTossWhoosh,
        playToppleCrash,
        playHappyFanfare,
        playBrainFreeze,
        playTummyRumble,
        playChiliSteam,
        playBalloonPop,
        playTapPop,
        speakCantoneseManual
    };
})();
