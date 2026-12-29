/********************************************************************
 * [FILE: flagship-engine.js]
 * Direction B + D Flagship 3D Toy World Engine:
 * - Game Juice (camera micro-shake, squash & stretch, pop-bubbles finale)
 * - New Flagship Mode: monsterfeed (🦖 貪食怪獸水果派對 + 敲爆驚喜蛋)
 * - Direct-Tap & Direct-Drag Overhaul for colorsplash & shapebridge (Zero D-pad)
 * - Kids-First Decluttered HUD & Optional Parent Long-Press Lock
 * - Strictly manual-only Cantonese voice prompts (never auto-speaks)
 ********************************************************************/
(function initWonderlandFlagshipEngine() {
    if (window.__wonderlandFlagshipApplied) return;
    window.__wonderlandFlagshipApplied = true;

    const FLAGSHIP_MODES = ['monsterfeed', 'colorsplash', 'shapebridge'];

    // Shared protected FX group (bubbles, sparkles)
    const flagshipFxGroup = new THREE.Group();
    window.flagshipFxGroup = flagshipFxGroup;

    // Shared protected Monster Feed stage group
    const monsterFeedGroup = new THREE.Group();
    monsterFeedGroup.visible = false;
    window.monsterFeedGroup = monsterFeedGroup;

    // ==================== PART A: GAME JUICE UTILITIES ====================
    const juiceState = {
        shakeIntensity: 0,
        shakeTimer: 0,
        shakeDuration: 0.18,
        squashes: [],
        bubbles: [],
        bubblesTotal: 0,
        bubblesPopped: 0,
        bubblesCallback: null,
        bubblesFallbackTimer: null,
        bubbleGeo: null,
        highlightGeo: null,
        coinGeo: null,
        coinMat: null
    };

    const _fxRay = new THREE.Raycaster();
    const _fxPtr = new THREE.Vector2();
    const _camFwd = new THREE.Vector3();
    const _camRight = new THREE.Vector3();
    const _camUp = new THREE.Vector3();
    const _tmpVec = new THREE.Vector3();

    function ensureFxAttached() {
        if (typeof scene !== 'undefined' && scene && flagshipFxGroup.parent !== scene) {
            scene.add(flagshipFxGroup);
        }
    }

    function triggerCameraShake(intensity = 0.16, duration = 0.18) {
        if (typeof gameState !== 'undefined' && gameState.settings.lowDistraction) {
            intensity *= 0.4;
        }
        juiceState.shakeIntensity = Math.max(juiceState.shakeIntensity, intensity);
        juiceState.shakeDuration = Math.max(0.08, duration);
        juiceState.shakeTimer = juiceState.shakeDuration;
    }

    function triggerSquash(obj, strength = 0.28, duration = 0.26) {
        if (!obj || !obj.scale) return;
        const existing = juiceState.squashes.find(s => s.obj === obj);
        if (existing) {
            existing.t = 0;
            existing.dur = duration;
            existing.strength = strength;
            return;
        }
        juiceState.squashes.push({
            obj,
            baseX: obj.scale.x,
            baseY: obj.scale.y,
            baseZ: obj.scale.z,
            t: 0,
            dur: duration,
            strength
        });
    }

    function showMiniBanner(html, accentClass = 'border-amber-300 bg-white/95 text-slate-800') {
        const host = document.getElementById('flagship-mini-hud');
        if (!host) return;
        host.classList.remove('hidden');
        host.innerHTML = `<div class="mini-pill animate-juice-pop inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full border-3 shadow-xl font-black text-sm sm:text-base ${accentClass}" style="border-width:3px">${html}</div>`;
    }

    function hideMiniBanner() {
        const host = document.getElementById('flagship-mini-hud');
        if (!host) return;
        host.classList.add('hidden');
        host.innerHTML = '';
    }

    function clearPopBubbles() {
        if (juiceState.bubblesFallbackTimer) {
            clearTimeout(juiceState.bubblesFallbackTimer);
            juiceState.bubblesFallbackTimer = null;
        }
        while (flagshipFxGroup.children.length > 0) {
            flagshipFxGroup.remove(flagshipFxGroup.children[0]);
        }
        juiceState.bubbles = [];
        juiceState.bubblesTotal = 0;
        juiceState.bubblesPopped = 0;
        juiceState.bubblesCallback = null;
    }

    function finishPopBubbles() {
        const cb = juiceState.bubblesCallback;
        clearPopBubbles();
        if (typeof cb === 'function') cb();
    }

    function popSingleBubble(bubbleObj) {
        if (!bubbleObj || bubbleObj.popped) return;
        bubbleObj.popped = true;
        juiceState.bubblesPopped += 1;

        const wp = new THREE.Vector3();
        bubbleObj.group.getWorldPosition(wp);
        flagshipFxGroup.remove(bubbleObj.group);

        if (typeof playBubblePopSound === 'function') playBubblePopSound(juiceState.bubblesPopped);
        else if (typeof playCoinSound === 'function') playCoinSound();
        if (typeof emitColorSplashParticles === 'function') emitColorSplashParticles(wp, bubbleObj.colorHex);
        triggerCameraShake(0.08, 0.1);

        const remain = juiceState.bubblesTotal - juiceState.bubblesPopped;
        if (remain > 0) {
            const icon = bubbleObj.isCoin ? '🪙' : '🫧';
            showMiniBanner(`<span>${icon}</span><span>${'✨'.repeat(juiceState.bubblesPopped)}${'○'.repeat(remain)}</span><span class="text-pink-600">再篤 ${remain} 粒！</span>`, 'border-pink-300 bg-white/95 text-slate-800');
        } else {
            finishPopBubbles();
        }
    }

    function spawnPopBubbles({ count = 3, colors = [0xFF595E, 0xFFCA3A, 0x00BBF9], isCoin = false, bannerText = '', onAllPopped = null } = {}) {
        ensureFxAttached();
        clearPopBubbles();
        if (!camera) {
            if (typeof onAllPopped === 'function') onAllPopped();
            return;
        }
        if (!juiceState.bubbleGeo) juiceState.bubbleGeo = new THREE.SphereGeometry(0.78, 22, 22);
        if (!juiceState.highlightGeo) juiceState.highlightGeo = new THREE.SphereGeometry(0.2, 12, 12);
        if (!juiceState.coinGeo) juiceState.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20);
        if (!juiceState.coinMat) juiceState.coinMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.6, depthTest: false, depthWrite: false });

        camera.updateMatrixWorld();
        camera.getWorldDirection(_camFwd).normalize();
        _camRight.crossVectors(_camFwd, camera.up).normalize();
        _camUp.crossVectors(_camRight, _camFwd).normalize();

        const aspect = window.innerWidth / Math.max(1, window.innerHeight);
        const dist = aspect < 0.75 ? 6.8 : 5.4;
        const spread = aspect < 0.75 ? 1.15 : 1.72;

        juiceState.bubblesTotal = count;
        juiceState.bubblesPopped = 0;
        juiceState.bubblesCallback = onAllPopped;

        for (let i = 0; i < count; i++) {
            const offsetX = (i - (count - 1) / 2) * spread;
            const offsetY = (i % 2 === 1 ? 0.35 : -0.15);
            const colorHex = colors[i % colors.length];

            const group = new THREE.Group();
            group.position.copy(camera.position)
                .addScaledVector(_camFwd, dist)
                .addScaledVector(_camRight, offsetX)
                .addScaledVector(_camUp, offsetY);

            const shellMat = new THREE.MeshPhysicalMaterial({
                color: colorHex,
                transparent: true,
                opacity: 0.66,
                roughness: 0.08,
                metalness: 0.05,
                depthTest: false,
                depthWrite: false
            });
            const shell = new THREE.Mesh(juiceState.bubbleGeo, shellMat);
            shell.renderOrder = 999;
            group.add(shell);

            const spec = new THREE.Mesh(juiceState.highlightGeo, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }));
            spec.position.set(-0.24, 0.28, 0.56);
            spec.renderOrder = 1001;
            group.add(spec);

            let core = null;
            if (isCoin) {
                core = new THREE.Mesh(juiceState.coinGeo, juiceState.coinMat);
                core.rotation.x = Math.PI / 2;
                core.renderOrder = 1000;
                group.add(core);
            }

            const hit = new THREE.Mesh(
                new THREE.SphereGeometry(1.1, 12, 12),
                new THREE.MeshBasicMaterial({ visible: false })
            );
            group.add(hit);

            flagshipFxGroup.add(group);
            const bObj = {
                idx: i,
                group,
                hit,
                core,
                colorHex,
                isCoin,
                dist,
                offsetX,
                offsetY,
                basePos: group.position.clone(),
                phase: i * 1.4,
                popped: false
            };
            group.quaternion.copy(camera.quaternion);
            hit.userData = { isFxBubble: true, bubbleObj: bObj };
            juiceState.bubbles.push(bObj);
            triggerSquash(group, 0.32, 0.32);
        }

        const label = bannerText || (isCoin ? '🪙 篤爆 3 粒金幣泡泡贏星星！' : '🫧 篤爆 3 粒彩虹泡泡贏星星！');
        showMiniBanner(`<span class="animate-bounce inline-block">${isCoin ? '🪙' : '🫧'}</span><span>${label}</span>`, isCoin ? 'border-amber-400 bg-amber-50/95 text-amber-900' : 'border-pink-400 bg-pink-50/95 text-pink-900');

        juiceState.bubblesFallbackTimer = setTimeout(() => {
            if (juiceState.bubbles.length > 0 && juiceState.bubblesPopped < juiceState.bubblesTotal) {
                finishPopBubbles();
            }
        }, 9000);
    }

    function updateJuiceFrame(dt, elapsed) {
        if (juiceState.shakeTimer > 0) {
            juiceState.shakeTimer = Math.max(0, juiceState.shakeTimer - dt);
        }

        for (let i = juiceState.squashes.length - 1; i >= 0; i--) {
            const s = juiceState.squashes[i];
            if (!s.obj || !s.obj.scale) {
                juiceState.squashes.splice(i, 1);
                continue;
            }
            s.t += dt;
            const p = Math.min(1, s.t / s.dur);
            if (p >= 1) {
                s.obj.scale.set(s.baseX, s.baseY, s.baseZ);
                juiceState.squashes.splice(i, 1);
            } else {
                const wave = Math.sin(p * Math.PI * 2) * (1 - p) * s.strength;
                s.obj.scale.set(
                    s.baseX * (1 + wave),
                    s.baseY * Math.max(0.55, 1 - wave),
                    s.baseZ * (1 + wave)
                );
            }
        }

        const hasActiveBubbles = juiceState.bubbles.some(b => !b.popped);
        if (camera && hasActiveBubbles) {
            camera.updateMatrixWorld();
            camera.getWorldDirection(_camFwd).normalize();
            _camRight.crossVectors(_camFwd, camera.up).normalize();
            _camUp.crossVectors(_camRight, _camFwd).normalize();
            juiceState.bubbles.forEach(b => {
                if (b.popped) return;
                b.group.position.copy(camera.position)
                    .addScaledVector(_camFwd, b.dist)
                    .addScaledVector(_camRight, b.offsetX + Math.cos(elapsed * 1.9 + b.phase) * 0.08)
                    .addScaledVector(_camUp, b.offsetY + Math.sin(elapsed * 2.8 + b.phase) * 0.22);
                b.group.quaternion.copy(camera.quaternion);
                if (b.core) b.core.rotation.z += dt * 3.0;
            });
        }
    }

    window.wonderlandJuice = {
        triggerCameraShake,
        triggerSquash,
        spawnPopBubbles,
        clearPopBubbles,
        getActiveBubbles: () => juiceState.bubbles.filter(b => !b.popped),
        showMiniBanner,
        hideMiniBanner
    };

    // ==================== PART B: FLAGSHIP MODE 1 — 🦖 貪食怪獸水果派對 ====================
    const MONSTER_PALETTES = [
        { name: '薄荷小恐龍', body: 0x34D399, belly: 0xECFDF5, horn: 0xFBBF24, cheek: 0xFB7185 },
        { name: '士多啤梨怪獸', body: 0xFB7185, belly: 0xFFF1F2, horn: 0xFDE047, cheek: 0xF43F5E },
        { name: '天空兔怪獸', body: 0x38BDF8, belly: 0xF0F9FF, horn: 0xF472B6, cheek: 0xFDA4AF },
        { name: '太陽鴨怪獸', body: 0xFBBF24, belly: 0xFFFBEB, horn: 0xFB923C, cheek: 0xF87171 }
    ];

    const FRUIT_CATALOG = [
        { id: 'apple',      name: '蘋果',     emoji: '🍎', hex: 0xEF4444 },
        { id: 'orange',     name: '橙',       emoji: '🍊', hex: 0xF97316 },
        { id: 'banana',     name: '香蕉',     emoji: '🍌', hex: 0xFACC15 },
        { id: 'strawberry', name: '士多啤梨', emoji: '🍓', hex: 0xE11D48 },
        { id: 'grapes',     name: '提子',     emoji: '🍇', hex: 0x9333EA }
    ];

    const mfState = {
        built: false,
        phase: 'feed', // 'feed' | 'egg' | 'hatched'
        tier: '1-5',
        target: 3,
        eaten: 0,
        roundIndex: 0,
        fruitMeta: FRUIT_CATALOG[0],
        palette: MONSTER_PALETTES[0],
        decoGroup: null,
        dynamicGroup: null,
        monsterGroup: null,
        monsterBody: null,
        bellyMesh: null,
        hornMats: [],
        bodyMat: null,
        bellyMat: null,
        cheekMats: [],
        leftPupil: null,
        rightPupil: null,
        leftArm: null,
        rightArm: null,
        mouthGroup: null,
        thoughtMesh: null,
        dragRing: null,
        fruits: [],
        flyingFruits: [],
        draggingFruit: null,
        dragStart: { x: 0, y: 0 },
        dragMoved: 0,
        chompTimer: 0,
        happyTimer: 0,
        shakeHeadTimer: 0,
        hintPulseTimer: 0,
        eggGroup: null,
        eggTop: null,
        eggCrackBand: null,
        eggToy: null,
        eggHit: null,
        eggTaps: 0,
        eggWobble: 0,
        eggAutoTimer: null,
        roundNextTimer: null
    };
    window.monsterFeedState = mfState;

    const _mfDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.05);
    const _mfHitPt = new THREE.Vector3();

    function clearMfTimers() {
        if (mfState.eggAutoTimer) { clearTimeout(mfState.eggAutoTimer); mfState.eggAutoTimer = null; }
        if (mfState.roundNextTimer) { clearTimeout(mfState.roundNextTimer); mfState.roundNextTimer = null; }
    }

    function buildFruitMesh(fruitId) {
        const g = new THREE.Group();
        if (fruitId === 'apple') {
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 18), new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.25 }));
            body.scale.set(1.04, 0.92, 1.04);
            body.position.y = 0.44;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x78350F }));
            stem.position.y = 0.88;
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshStandardMaterial({ color: 0x22C55E }));
            leaf.scale.set(1.3, 0.35, 0.7);
            leaf.position.set(0.14, 0.92, 0);
            leaf.rotation.z = 0.35;
            g.add(body, stem, leaf);
        } else if (fruitId === 'orange') {
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 18), new THREE.MeshStandardMaterial({ color: 0xF97316, roughness: 0.35 }));
            body.position.y = 0.46;
            const top = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x16A34A }));
            top.position.y = 0.92;
            g.add(body, top);
        } else if (fruitId === 'banana') {
            const arc = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.13, 12, 20, Math.PI * 1.15), new THREE.MeshStandardMaterial({ color: 0xFACC15, roughness: 0.3 }));
            arc.rotation.z = Math.PI * 0.9;
            arc.position.set(0, 0.48, 0);
            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0x78350F }));
            tip.position.set(-0.34, 0.56, 0);
            g.add(arc, tip);
        } else if (fruitId === 'strawberry') {
            const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 18), new THREE.MeshStandardMaterial({ color: 0xE11D48, roughness: 0.28 }));
            body.rotation.x = Math.PI;
            body.position.y = 0.45;
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.14, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0x22C55E }));
            cap.position.y = 0.82;
            g.add(body, cap);
        } else if (fruitId === 'grapes') {
            const mat = new THREE.MeshStandardMaterial({ color: 0x9333EA, roughness: 0.22 });
            [[-0.2, 0.7, 0], [0.2, 0.7, 0], [0, 0.72, 0.18], [-0.14, 0.44, 0.08], [0.14, 0.44, 0.08], [0, 0.24, 0]].forEach(([x, y, z]) => {
                const b = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), mat);
                b.position.set(x, y, z);
                g.add(b);
            });
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x16A34A }));
            stem.position.y = 0.94;
            g.add(stem);
        } else {
            // Silly chili prop for playful distraction on higher tiers
            const chili = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 14), new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.2, emissive: 0x991B1B, emissiveIntensity: 0.2 }));
            chili.rotation.z = -0.65;
            chili.position.set(0.05, 0.45, 0);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x16A34A }));
            cap.position.set(-0.24, 0.72, 0);
            cap.rotation.z = -0.65;
            g.add(chili, cap);
        }
        return g;
    }

    function updateMonsterThoughtBubble() {
        if (!mfState.thoughtMesh) return;
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');

        // Rounded white cloud bubble
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 14;
        if (typeof roundRectCanvas === 'function') {
            roundRectCanvas(ctx, 18, 14, 476, 192, 48);
        } else {
            ctx.beginPath(); ctx.rect(18, 14, 476, 192);
        }
        ctx.fill();
        ctx.stroke();

        // Top row: Big target number + fruit emoji
        ctx.fillStyle = '#0F172A';
        ctx.font = '900 108px "Fredoka", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(mfState.target), 178, 86);
        ctx.font = '900 84px sans-serif';
        ctx.fillText(mfState.fruitMeta.emoji, 336, 88);

        // Bottom row: Subitizing dots (filled = eaten, hollow = remaining)
        const total = mfState.target;
        const cols = Math.min(total, 10);
        const r = total > 7 ? 15 : (total > 5 ? 18 : 22);
        const gap = total > 7 ? 40 : (total > 5 ? 48 : 60);
        const startX = 256 - ((cols - 1) * gap) / 2;
        for (let i = 0; i < total; i++) {
            const cx = startX + i * gap;
            const cy = 166;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            if (i < mfState.eaten) {
                ctx.fillStyle = '#22C55E';
                ctx.fill();
                ctx.strokeStyle = '#15803D';
                ctx.lineWidth = 5;
                ctx.stroke();
            } else {
                ctx.fillStyle = '#F1F5F9';
                ctx.fill();
                ctx.strokeStyle = '#94A3B8';
                ctx.lineWidth = 5;
                ctx.stroke();
            }
        }

        if (mfState.thoughtMesh.material.map && typeof mfState.thoughtMesh.material.map.dispose === 'function') {
            mfState.thoughtMesh.material.map.dispose();
        }
        const tex = new THREE.CanvasTexture(canvas);
        mfState.thoughtMesh.material.map = tex;
        mfState.thoughtMesh.material.needsUpdate = true;
    }

    function ensureMonsterStageBuilt() {
        if (mfState.built) return;
        mfState.built = true;
        monsterFeedGroup.clear();
        if (typeof scene !== 'undefined' && scene && monsterFeedGroup.parent !== scene) {
            scene.add(monsterFeedGroup);
        }

        // Sunny meadow island
        const meadow = new THREE.Mesh(
            new THREE.CylinderGeometry(16, 17, 0.4, 48),
            new THREE.MeshStandardMaterial({ color: 0x86EFAC, roughness: 0.78 })
        );
        meadow.position.set(0, 0.05, 0.5);
        meadow.receiveShadow = true;
        monsterFeedGroup.add(meadow);

        // Picnic blanket tray in front of monster
        const blanket = new THREE.Mesh(
            new THREE.BoxGeometry(10.8, 0.12, 3.2),
            new THREE.MeshStandardMaterial({ color: 0xFFF7ED, roughness: 0.7 })
        );
        blanket.position.set(0, 0.3, 2.35);
        blanket.receiveShadow = true;
        monsterFeedGroup.add(blanket);

        const trim = new THREE.Mesh(
            new THREE.BoxGeometry(11.1, 0.08, 3.5),
            new THREE.MeshStandardMaterial({ color: 0xFDA4AF, roughness: 0.65 })
        );
        trim.position.set(0, 0.27, 2.35);
        monsterFeedGroup.add(trim);

        // Decorative background trees (hidden on lowDistraction)
        const deco = new THREE.Group();
        [[-7.2, -3.5, 0x38BDF8], [7.2, -3.2, 0xFACC15], [-9.2, 0.8, 0xF472B6], [9.2, 0.6, 0x4ADE80]].forEach(([tx, tz, col]) => {
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.5, 10), new THREE.MeshStandardMaterial({ color: 0xA16207 }));
            trunk.position.set(tx, 0.9, tz);
            const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 16), new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
            crown.position.set(tx, 2.15, tz);
            deco.add(trunk, crown);
        });
        mfState.decoGroup = deco;
        monsterFeedGroup.add(deco);

        // Cute 3D Expressive Monster
        const mGroup = new THREE.Group();
        mGroup.position.set(0, 0.35, -1.7);

        mfState.bodyMat = new THREE.MeshStandardMaterial({ color: 0x34D399, roughness: 0.35 });
        mfState.bellyMat = new THREE.MeshStandardMaterial({ color: 0xECFDF5, roughness: 0.45 });
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.3 });
        mfState.hornMats = [hornMat];

        const body = new THREE.Mesh(new THREE.SphereGeometry(1.48, 28, 24), mfState.bodyMat);
        body.scale.set(1.06, 1.0, 0.96);
        body.position.y = 1.48;
        body.castShadow = true;
        mfState.monsterBody = body;
        mGroup.add(body);

        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.95, 22, 18), mfState.bellyMat);
        belly.scale.set(0.98, 0.80, 0.42);
        belly.position.set(0, 0.96, 0.96);
        mfState.bellyMesh = belly;
        mGroup.add(belly);

        [-0.82, 0.82].forEach(hx => {
            const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 12), hornMat);
            horn.position.set(hx, 2.86, 0.05);
            horn.rotation.z = hx > 0 ? -0.35 : 0.35;
            mGroup.add(horn);
        });

        // Feet
        [-0.65, 0.65].forEach(fx => {
            const foot = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), mfState.bodyMat);
            foot.scale.set(1.0, 0.6, 1.35);
            foot.position.set(fx, 0.2, 0.5);
            mGroup.add(foot);
        });

        // Stubby waving arms
        const lArm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), mfState.bodyMat);
        lArm.scale.set(0.8, 1.45, 0.8);
        lArm.position.set(-1.55, 1.55, 0.25);
        lArm.rotation.z = 0.5;
        const rArm = lArm.clone();
        rArm.position.set(1.55, 1.55, 0.25);
        rArm.rotation.z = -0.5;
        mfState.leftArm = lArm;
        mfState.rightArm = rArm;
        mGroup.add(lArm, rArm);

        // Eyes with tracking pupils
        const whiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0F172A });
        const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), whiteMat);
        lEye.position.set(-0.56, 2.02, 1.18);
        const rEye = lEye.clone();
        rEye.position.set(0.56, 2.02, 1.18);
        const lPupil = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), pupilMat);
        lPupil.position.set(-0.56, 2.02, 1.48);
        const rPupil = lPupil.clone();
        rPupil.position.set(0.56, 2.02, 1.48);
        mfState.leftPupil = lPupil;
        mfState.rightPupil = rPupil;
        mGroup.add(lEye, rEye, lPupil, rPupil);

        // Rosy cheeks
        const cheekMat = new THREE.MeshBasicMaterial({ color: 0xFB7185, transparent: true, opacity: 0.65 });
        mfState.cheekMats = [cheekMat];
        [-0.98, 0.98].forEach(cx => {
            const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), cheekMat);
            cheek.scale.set(1.15, 0.72, 0.4);
            cheek.position.set(cx, 1.62, 1.24);
            mGroup.add(cheek);
        });

        // Animated mouth (dark cavity + tongue + tooth)
        const mouthGroup = new THREE.Group();
        mouthGroup.position.set(0, 1.54, 1.46);
        const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), new THREE.MeshBasicMaterial({ color: 0x450A0A }));
        mouthIn.scale.set(1.3, 0.42, 0.35);
        const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), new THREE.MeshBasicMaterial({ color: 0xFB7185 }));
        tongue.scale.set(1.25, 0.35, 0.4);
        tongue.position.set(0, -0.1, 0.1);
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
        tooth.rotation.x = Math.PI;
        tooth.position.set(-0.22, 0.14, 0.12);
        const tooth2 = tooth.clone();
        tooth2.position.set(0.22, 0.14, 0.12);
        mouthGroup.add(mouthIn, tongue, tooth, tooth2);
        mfState.mouthGroup = mouthGroup;
        mGroup.add(mouthGroup);

        mfState.monsterGroup = mGroup;
        monsterFeedGroup.add(mGroup);

        // Overhead visual thought bubble
        const thoughtMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(4.1, 1.85),
            new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true })
        );
        thoughtMesh.position.set(0, 4.35, -1.7);
        thoughtMesh.rotation.x = -0.1;
        mfState.thoughtMesh = thoughtMesh;
        monsterFeedGroup.add(thoughtMesh);

        // Golden drag shadow ring
        const dragRing = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.85, 24),
            new THREE.MeshBasicMaterial({ color: 0xFACC15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        dragRing.rotation.x = -Math.PI / 2;
        dragRing.position.y = 0.42;
        dragRing.visible = false;
        mfState.dragRing = dragRing;
        monsterFeedGroup.add(dragRing);

        // Surprise Egg Finale assembly
        const eggGroup = new THREE.Group();
        eggGroup.position.set(0, 1.48, 1.55);
        eggGroup.visible = false;

        const eggMat = new THREE.MeshStandardMaterial({ color: 0xFFFBEB, roughness: 0.22 });
        const eggBottom = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
            eggMat
        );
        eggBottom.scale.set(1.0, 1.18, 1.0);
        eggGroup.add(eggBottom);

        const dotMat1 = new THREE.MeshStandardMaterial({ color: 0xF472B6, roughness: 0.3 });
        const dotMat2 = new THREE.MeshStandardMaterial({ color: 0x38BDF8, roughness: 0.3 });
        [[-0.5, -0.25, 0.72, dotMat1], [0.55, -0.3, 0.68, dotMat2], [0, -0.65, 0.68, dotMat1]].forEach(([dx, dy, dz, m]) => {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), m);
            dot.position.set(dx, dy, dz);
            eggGroup.add(dot);
        });

        const eggTop = new THREE.Group();
        const topShell = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
            eggMat
        );
        topShell.scale.set(1.0, 1.25, 1.0);
        eggTop.add(topShell);
        const topDot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshStandardMaterial({ color: 0xFACC15, roughness: 0.25 }));
        topDot.position.set(0, 0.65, 0.66);
        eggTop.add(topDot);
        mfState.eggTop = eggTop;
        eggGroup.add(eggTop);

        const crackBand = new THREE.Mesh(
            new THREE.TorusGeometry(0.92, 0.06, 8, 24),
            new THREE.MeshBasicMaterial({ color: 0x334155 })
        );
        crackBand.rotation.x = Math.PI / 2;
        crackBand.visible = false;
        mfState.eggCrackBand = crackBand;
        eggGroup.add(crackBand);

        // Mini star-toy surprise inside egg
        const eggToy = new THREE.Group();
        const toyStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: 0.35, roughness: 0.18 }));
        const toyRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 20), new THREE.MeshStandardMaterial({ color: 0xEC4899, roughness: 0.25 }));
        toyRing.rotation.x = Math.PI / 3;
        eggToy.add(toyStar, toyRing);
        eggToy.visible = false;
        mfState.eggToy = eggToy;
        eggGroup.add(eggToy);

        const eggHit = new THREE.Mesh(
            new THREE.SphereGeometry(1.45, 14, 14),
            new THREE.MeshBasicMaterial({ visible: false })
        );
        eggGroup.add(eggHit);
        mfState.eggHit = eggHit;
        monsterFeedGroup.add(eggGroup);
        mfState.eggGroup = eggGroup;

        mfState.dynamicGroup = new THREE.Group();
        monsterFeedGroup.add(mfState.dynamicGroup);
    }

    function pickMonsterTarget() {
        const locked = (gameState.settings.lockedTargets && Array.isArray(gameState.settings.lockedTargets.number))
            ? gameState.settings.lockedTargets.number.map(Number).filter(n => n >= 1 && n <= 10)
            : [];
        if (locked.length > 0) {
            return locked[mfState.roundIndex % locked.length];
        }
        const range = mfState.tier || gameState.settings.range || '1-5';
        const min = range === '6-10' ? 6 : 1;
        const max = range === '1-5' ? 5 : 10;
        const pool = [];
        for (let n = min; n <= max; n++) pool.push(n);
        return pool[Math.floor(Math.random() * pool.length)];
    }

    function renderMonsterTierBar() {
        const tierBar = document.getElementById('maze-tier-bar');
        if (!tierBar) return;
        const tiers = [
            { id: '1-5',  label: '🌱 1–5' },
            { id: '6-10', label: '🚀 6–10' },
            { id: '1-10', label: '🎲 1–10' }
        ];
        let html = `<div class="pointer-events-auto flex items-center justify-center gap-1.5 bg-white/92 backdrop-blur-md px-2.5 py-1 rounded-full border-2 border-amber-300 shadow-md">`;
        tiers.forEach(t => {
            const active = (mfState.tier === t.id);
            const cls = active
                ? 'bg-orange-500 text-white border-orange-600 shadow-sm'
                : 'bg-slate-100 hover:bg-amber-50 text-slate-600 border-slate-200';
            html += `<button type="button" onclick="window.selectMonsterTier('${t.id}')" class="btn-toy-sm px-3 py-1 rounded-full font-black text-xs sm:text-sm border whitespace-nowrap ${cls}">${t.label}</button>`;
        });
        html += `</div>`;
        tierBar.innerHTML = html;
        if (typeof window.dockTopFloatingBars === 'function') window.dockTopFloatingBars();
    }

    window.selectMonsterTier = function (tierId) {
        if (typeof playPopSound === 'function') playPopSound(560);
        mfState.tier = tierId;
        gameState.settings.range = tierId;
        if (typeof window.saveGameProgress === 'function') window.saveGameProgress();
        setupMonsterFeedRound();
    };

    function updateMonsterMiniHUD() {
        if (mfState.phase === 'egg') {
            const left = Math.max(0, 2 - mfState.eggTaps);
            showMiniBanner(`<span class="animate-bounce inline-block">🥚</span><span>連篤 ${left} 下敲爆驚喜蛋！</span>`, 'border-amber-400 bg-amber-50/95 text-amber-900');
            return;
        }
        if (mfState.phase === 'hatched') {
            showMiniBanner(`<span>🎉</span><span>好叻呀！獲得星星 ⭐</span>`, 'border-emerald-400 bg-emerald-50/95 text-emerald-900');
            return;
        }
        let dots = '';
        for (let i = 0; i < mfState.target; i++) {
            dots += (i < mfState.eaten)
                ? `<span class="inline-block w-4 h-4 rounded-full bg-emerald-500 border-2 border-emerald-700 star-earned"></span>`
                : `<span class="inline-block w-4 h-4 rounded-full bg-slate-200 border-2 border-slate-300"></span>`;
        }
        showMiniBanner(`<span class="text-lg">${mfState.fruitMeta.emoji}</span><span class="flex items-center gap-1">${dots}</span><span class="text-orange-600 ml-1">${mfState.eaten}/${mfState.target}</span>`, 'border-orange-300 bg-white/95 text-slate-800');
    }

    function setupMonsterFeedRound() {
        ensureMonsterStageBuilt();
        clearPopBubbles();
        clearMfTimers();

        gameState.subject = 'number';
        gameState.isBusy = false;
        gameState.roundUsedHint = false;
        mfState.phase = 'feed';
        mfState.eaten = 0;
        mfState.fruits = [];
        mfState.flyingFruits = [];
        mfState.draggingFruit = null;
        mfState.chompTimer = 0;
        mfState.happyTimer = 0;
        mfState.shakeHeadTimer = 0;
        mfState.hintPulseTimer = 0;
        mfState.eggTaps = 0;

        mfState.dynamicGroup.clear();
        if (mfState.dragRing) mfState.dragRing.visible = false;
        if (mfState.eggGroup) {
            mfState.eggGroup.visible = false;
            mfState.eggTop.position.set(0, 0, 0);
            mfState.eggTop.rotation.set(0, 0, 0);
            mfState.eggTop.visible = true;
            mfState.eggCrackBand.visible = false;
            mfState.eggToy.visible = false;
            mfState.eggToy.position.set(0, 0, 0);
        }

        mfState.palette = MONSTER_PALETTES[mfState.roundIndex % MONSTER_PALETTES.length];
        mfState.fruitMeta = FRUIT_CATALOG[mfState.roundIndex % FRUIT_CATALOG.length];
        mfState.target = pickMonsterTarget();
        mfState.roundIndex += 1;

        gameState.targetKey = mfState.target;
        gameState.targetNumber = mfState.target;
        if (typeof updateTargetBadgeUI === 'function') updateTargetBadgeUI(mfState.target, false);

        if (mfState.bodyMat) mfState.bodyMat.color.setHex(mfState.palette.body);
        if (mfState.bellyMat) mfState.bellyMat.color.setHex(mfState.palette.belly);
        mfState.hornMats.forEach(m => m.color.setHex(mfState.palette.horn));
        mfState.cheekMats.forEach(m => m.color.setHex(mfState.palette.cheek));
        if (mfState.bellyMesh) mfState.bellyMesh.scale.set(0.98, 0.80, 0.42);
        if (mfState.decoGroup) mfState.decoGroup.visible = !gameState.settings.lowDistraction;

        const spawnCount = Math.min(10, mfState.target + (mfState.target <= 5 ? 2 : 1));
        const hasSilly = (mfState.tier !== '1-5' && spawnCount < 10);
        const totalObjs = spawnCount + (hasSilly ? 1 : 0);

        const itemsList = Array.from({ length: spawnCount }, () => ({ id: mfState.fruitMeta.id, isSilly: false }));
        if (hasSilly) itemsList.splice(Math.floor(Math.random() * itemsList.length), 0, { id: 'chili', isSilly: true });

        const rows = totalObjs > 6 ? 2 : 1;
        const perRow = Math.ceil(totalObjs / rows);
        itemsList.forEach((def, idx) => {
            const r = rows === 1 ? 0 : Math.floor(idx / perRow);
            const c = rows === 1 ? idx : idx % perRow;
            const cntInRow = (r === rows - 1) ? (totalObjs - r * perRow) : perRow;
            const spacing = cntInRow > 5 ? 1.5 : 1.72;
            const hx = (c - (cntInRow - 1) / 2) * spacing;
            const hz = rows === 1 ? 2.35 : (r === 0 ? 1.75 : 2.95);

            const wrap = new THREE.Group();
            wrap.position.set(hx, 0.38, hz);
            const model = buildFruitMesh(def.id);
            wrap.add(model);

            const hit = new THREE.Mesh(
                new THREE.CylinderGeometry(0.86, 0.86, 1.8, 12),
                new THREE.MeshBasicMaterial({ visible: false })
            );
            hit.position.y = 0.72;
            wrap.add(hit);

            mfState.dynamicGroup.add(wrap);
            const fObj = {
                idx,
                id: def.id,
                isSilly: def.isSilly,
                eaten: false,
                flying: false,
                homeX: hx,
                homeY: 0.38,
                homeZ: hz,
                targetX: hx,
                targetY: 0.38,
                targetZ: hz,
                wrap,
                model,
                hit
            };
            hit.userData = { isMfFruit: true, fruitObj: fObj };
            mfState.fruits.push(fObj);
        });

        updateMonsterThoughtBubble();
        renderMonsterTierBar();
        updateMonsterMiniHUD();
        setPromptUI(`🦖 ${mfState.palette.name}想食 ${mfState.target} 個「${mfState.fruitMeta.name}」！直接篤或者拖去佢個口餵佢食啦！`, ``);
        syncFlagshipHUDVisibility();
    }

    function launchFruitToMonster(fObj) {
        if (!fObj || fObj.eaten || fObj.flying || mfState.phase !== 'feed') return;
        fObj.flying = true;
        mfState.flyingFruits.push({
            fObj,
            progress: 0,
            start: fObj.wrap.position.clone()
        });
    }

    function spawnSurpriseEggFinale() {
        mfState.phase = 'egg';
        mfState.eggTaps = 0;
        mfState.happyTimer = 2.0;
        gameState.isBusy = false;

        // Hide remaining uneaten fruits politely
        mfState.fruits.forEach(f => {
            if (!f.eaten) f.wrap.visible = false;
        });

        if (mfState.eggGroup) {
            mfState.eggGroup.visible = true;
            mfState.eggGroup.scale.setScalar(1.0);
            triggerSquash(mfState.eggGroup, 0.36, 0.38);
        }

        if (typeof playStageClearFanfare === 'function') playStageClearFanfare();
        if (typeof window.recordCognitiveAttempt === 'function') {
            window.recordCognitiveAttempt('number', mfState.target, true, !gameState.roundUsedHint);
        }
        if (typeof awardStarProgress === 'function') awardStarProgress();
        updateMonsterMiniHUD();

        mfState.eggAutoTimer = setTimeout(() => {
            if (mfState.phase === 'egg') hatchSurpriseEgg();
        }, 5200);
    }

    function hatchSurpriseEgg() {
        if (mfState.phase === 'hatched') return;
        mfState.phase = 'hatched';
        if (mfState.eggAutoTimer) { clearTimeout(mfState.eggAutoTimer); mfState.eggAutoTimer = null; }
        if (typeof playEggCrackSound === 'function') playEggCrackSound(2);
        triggerCameraShake(0.2, 0.24);
        if (mfState.eggTop) mfState.eggTop.visible = false;
        if (mfState.eggCrackBand) mfState.eggCrackBand.visible = false;
        if (mfState.eggToy) {
            mfState.eggToy.visible = true;
            mfState.eggToy.position.set(0, 0.2, 0);
        }
        if (typeof emitStarParticles === 'function') emitStarParticles(new THREE.Vector3(0, 1.9, 1.55));
        if (typeof emitColorSplashParticles === 'function') emitColorSplashParticles(new THREE.Vector3(0, 1.7, 1.55), mfState.fruitMeta.hex);
        mfState.happyTimer = 1.8;
        updateMonsterMiniHUD();

        mfState.roundNextTimer = setTimeout(() => {
            if (!gameState.inLobby && gameState.mode === 'monsterfeed' && !isToyModalOpen()) {
                setupMonsterFeedRound();
            }
        }, 1650);
    }

    function handleEggTap() {
        if (mfState.phase !== 'egg') return;
        mfState.eggTaps += 1;
        mfState.eggWobble = 0.55;
        triggerCameraShake(0.14, 0.16);
        if (mfState.eggGroup) triggerSquash(mfState.eggGroup, 0.34, 0.25);

        if (mfState.eggTaps === 1) {
            if (typeof playEggCrackSound === 'function') playEggCrackSound(1);
            if (mfState.eggCrackBand) mfState.eggCrackBand.visible = true;
            updateMonsterMiniHUD();
        } else {
            hatchSurpriseEgg();
        }
    }

    function completeFruitBite(fObj) {
        if (fObj.isSilly) {
            fObj.flying = false;
            fObj.targetX = fObj.homeX;
            fObj.targetY = fObj.homeY;
            fObj.targetZ = fObj.homeZ;
            mfState.shakeHeadTimer = 0.7;
            if (typeof playGentleNudge === 'function') playGentleNudge();
            showMiniBanner(`<span>🌶️</span><span>辣辣呀！怪獸想食${mfState.fruitMeta.emoji}${mfState.fruitMeta.name}！</span>`, 'border-rose-400 bg-rose-50/95 text-rose-700');
            return;
        }

        fObj.eaten = true;
        fObj.flying = false;
        fObj.wrap.visible = false;
        mfState.eaten += 1;
        mfState.chompTimer = 0.42;

        if (typeof playMunchSound === 'function') playMunchSound();
        if (typeof playCountingNote === 'function') playCountingNote(mfState.eaten);
        if (mfState.monsterBody) triggerSquash(mfState.monsterBody, 0.32, 0.28);
        triggerCameraShake(0.08, 0.1);
        if (typeof emitColorSplashParticles === 'function') {
            emitColorSplashParticles(new THREE.Vector3(0, 1.85, -0.35), mfState.fruitMeta.hex);
        }
        if (mfState.bellyMesh) {
            const grow = Math.min(0.28, mfState.eaten * 0.032);
            mfState.bellyMesh.scale.set(0.98 + grow, 0.80 + grow * 0.42, 0.42 + grow * 0.16);
        }

        updateMonsterThoughtBubble();
        updateMonsterMiniHUD();

        if (mfState.eaten >= mfState.target && mfState.phase === 'feed') {
            spawnSurpriseEggFinale();
        }
    }

    function updateMonsterFeedFrame(dt, elapsed) {
        if (!monsterFeedGroup.visible || !mfState.built) return;
        if (typeof environmentGroup !== 'undefined') environmentGroup.visible = false;
        if (mfState.decoGroup) mfState.decoGroup.visible = !gameState.settings.lowDistraction;

        // Responsive camera framing
        if (camera) {
            const aspect = window.innerWidth / Math.max(1, window.innerHeight);
            let ty = 6.9, tz = 14.5, ly = 2.25, lz = 0.0;
            if (aspect < 0.75) {
                ty = 8.9; tz = 18.2; ly = 2.1; lz = 0.15;
            } else if (aspect < 1.15) {
                ty = 7.4; tz = 15.8; ly = 2.2; lz = 0.0;
            }
            camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, Math.min(1, dt * 6));
            camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, Math.min(1, dt * 6));
            camera.position.z = THREE.MathUtils.lerp(camera.position.z, tz, Math.min(1, dt * 6));
            camera.lookAt(0, ly, lz);
        }

        // Monster idle / happy / head-shake motion
        if (mfState.monsterGroup) {
            if (mfState.happyTimer > 0) {
                mfState.happyTimer = Math.max(0, mfState.happyTimer - dt);
                mfState.monsterGroup.position.y = 0.35 + Math.abs(Math.sin(elapsed * 12)) * 0.48;
                mfState.monsterGroup.rotation.y = Math.sin(elapsed * 8) * 0.28;
            } else if (mfState.shakeHeadTimer > 0) {
                mfState.shakeHeadTimer = Math.max(0, mfState.shakeHeadTimer - dt);
                mfState.monsterGroup.position.y = 0.35;
                mfState.monsterGroup.rotation.y = Math.sin(elapsed * 30) * 0.35;
            } else {
                mfState.monsterGroup.position.y = 0.35 + Math.sin(elapsed * 2.8) * 0.05;
                mfState.monsterGroup.rotation.y = THREE.MathUtils.lerp(mfState.monsterGroup.rotation.y, 0, dt * 6);
            }
        }

        if (mfState.leftArm && mfState.rightArm) {
            const wave = mfState.happyTimer > 0 ? Math.sin(elapsed * 14) * 0.45 : Math.sin(elapsed * 3.0) * 0.15;
            mfState.leftArm.rotation.z = 0.55 + wave;
            mfState.rightArm.rotation.z = -0.55 - wave;
        }

        // Eye tracking + mouth opening anticipation
        let wantOpen = 0.42;
        let lookX = 0, lookY = 0;
        if (mfState.draggingFruit) {
            const wp = mfState.draggingFruit.wrap.position;
            lookX = THREE.MathUtils.clamp(wp.x * 0.025, -0.11, 0.11);
            lookY = THREE.MathUtils.clamp((wp.y - 1.5) * 0.03, -0.07, 0.07);
            const dist = Math.hypot(wp.x, wp.z + 1.5);
            if (dist < 4.2) wantOpen = 1.65;
        } else if (mfState.flyingFruits.length > 0) {
            wantOpen = 1.75;
        }
        if (mfState.chompTimer > 0) {
            mfState.chompTimer = Math.max(0, mfState.chompTimer - dt);
            wantOpen = 0.3 + Math.abs(Math.sin(elapsed * 34)) * 1.1;
        } else if (mfState.happyTimer > 0) {
            wantOpen = 1.35;
        }
        if (mfState.mouthGroup) {
            mfState.mouthGroup.scale.y = THREE.MathUtils.lerp(mfState.mouthGroup.scale.y, wantOpen, Math.min(1, dt * 14));
        }
        if (mfState.leftPupil && mfState.rightPupil) {
            mfState.leftPupil.position.x = THREE.MathUtils.lerp(mfState.leftPupil.position.x, -0.56 + lookX, dt * 10);
            mfState.rightPupil.position.x = THREE.MathUtils.lerp(mfState.rightPupil.position.x, 0.56 + lookX, dt * 10);
            mfState.leftPupil.position.y = THREE.MathUtils.lerp(mfState.leftPupil.position.y, 2.02 + lookY, dt * 10);
            mfState.rightPupil.position.y = THREE.MathUtils.lerp(mfState.rightPupil.position.y, 2.02 + lookY, dt * 10);
        }

        // Flying fruits parabolic arc to monster mouth
        for (let i = mfState.flyingFruits.length - 1; i >= 0; i--) {
            const ff = mfState.flyingFruits[i];
            ff.progress += dt * 2.9;
            const p = Math.min(1, ff.progress);
            const endX = 0, endY = 1.78, endZ = -0.35;
            ff.fObj.wrap.position.x = THREE.MathUtils.lerp(ff.start.x, endX, p);
            ff.fObj.wrap.position.z = THREE.MathUtils.lerp(ff.start.z, endZ, p);
            ff.fObj.wrap.position.y = THREE.MathUtils.lerp(ff.start.y, endY, p) + Math.sin(p * Math.PI) * 1.6;
            ff.fObj.model.rotation.y += dt * 8;
            if (p >= 1) {
                mfState.flyingFruits.splice(i, 1);
                completeFruitBite(ff.fObj);
            }
        }

        // Idle & dragged fruit smoothing
        if (mfState.hintPulseTimer > 0) mfState.hintPulseTimer = Math.max(0, mfState.hintPulseTimer - dt);
        mfState.fruits.forEach((f, idx) => {
            if (f.eaten || f.flying) return;
            const isDrag = (mfState.draggingFruit === f);
            const spd = isDrag ? 22 : 12;
            const bob = isDrag ? 0 : Math.sin(elapsed * 2.8 + idx) * 0.04;
            f.wrap.position.x = THREE.MathUtils.lerp(f.wrap.position.x, f.targetX, Math.min(1, dt * spd));
            f.wrap.position.z = THREE.MathUtils.lerp(f.wrap.position.z, f.targetZ, Math.min(1, dt * spd));
            f.wrap.position.y = THREE.MathUtils.lerp(f.wrap.position.y, f.targetY + bob, Math.min(1, dt * spd));
            if (mfState.hintPulseTimer > 0 && !f.isSilly && idx === mfState.fruits.findIndex(x => !x.eaten && !x.flying && !x.isSilly)) {
                const sc = 1.15 + Math.sin(elapsed * 12) * 0.1;
                f.wrap.scale.setScalar(sc);
            } else {
                f.wrap.scale.setScalar(THREE.MathUtils.lerp(f.wrap.scale.x, isDrag ? 1.2 : 1.0, dt * 10));
            }
        });

        // Surprise egg wobble & hatched toy dance
        if (mfState.eggGroup && mfState.eggGroup.visible) {
            if (mfState.phase === 'egg') {
                mfState.eggWobble = Math.max(0, mfState.eggWobble - dt);
                const amp = mfState.eggWobble > 0 ? 0.25 : 0.08;
                const spd = mfState.eggWobble > 0 ? 28 : 5;
                mfState.eggGroup.rotation.z = Math.sin(elapsed * spd) * amp;
            } else if (mfState.phase === 'hatched' && mfState.eggToy) {
                mfState.eggGroup.rotation.z = 0;
                mfState.eggToy.position.y = Math.min(1.05, mfState.eggToy.position.y + dt * 2.5) + Math.sin(elapsed * 8) * 0.06;
                mfState.eggToy.rotation.y += dt * 4.2;
            }
        }
    }

    // ==================== PART C: OVERHAUL COLORSPLASH & SHAPEBRIDGE (ZERO D-PAD) ====================
    let csFinaleSpawned = false;
    let sbFinaleSpawned = false;
    let sbHammerBonkedFor = null;
    let directDrag = null; // { mode: 'colorsplash'|'shapebridge', minion, startX, startY, moved }

    function setRay(e) {
        if (!renderer || !camera) return;
        const rect = renderer.domElement.getBoundingClientRect();
        _fxPtr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _fxPtr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _fxRay.setFromCamera(_fxPtr, camera);
    }

    function updateColorSplashMiniHUD() {
        if (gameState.mode !== 'colorsplash' || typeof colorSplashState === 'undefined') return;
        if (colorSplashState.tier === 'mix' && colorSplashState.tankColors && colorSplashState.tankColors.length === 1) {
            const s1 = getVividSpec(colorSplashState.tankColors[0]);
            showMiniBanner(`<span class="text-lg">🧪</span><span>已裝 ${s1.short}色 ＋ 再篤第 2 隻原色！</span>`, 'border-purple-300 bg-white/95 text-slate-800');
        } else if (colorSplashState.loadedColor) {
            const sp = getVividSpec(colorSplashState.loadedColor);
            showMiniBanner(`<span class="text-lg">💦</span><span style="color:${sp.hex}">● ${sp.title}</span><span>篤對岸白色玩具噴射！</span>`, 'border-sky-300 bg-white/95 text-slate-800');
        } else {
            const remain = colorSplashState.sculptures ? colorSplashState.sculptures.filter(s => !s.painted).length : 3;
            const dots = colorSplashState.sculptures
                ? colorSplashState.sculptures.map(s => s.painted
                    ? `<span class="inline-block w-4 h-4 rounded-full border-2 border-white shadow" style="background:${s.spec.hex}"></span>`
                    : `<span class="inline-block w-4 h-4 rounded-full bg-slate-200 border-2 border-slate-300"></span>`
                ).join('')
                : '';
            showMiniBanner(`<span>🎨</span><span class="flex items-center gap-1">${dots}</span><span class="text-pink-600">剩 ${remain} 件</span>`, 'border-pink-300 bg-white/95 text-slate-800');
        }
    }

    function updateShapeBridgeMiniHUD() {
        if (gameState.mode !== 'shapebridge' || typeof shapeBridgeState === 'undefined') return;
        if (shapeBridgeState.carryingMinion) {
            const m = getCognitiveItemMeta(shapeBridgeState.carryingMinion.itemKey, 'shape');
            showMiniBanner(`<span class="text-lg">🔨</span><span style="color:${m.hex}">${m.badgeSymbol} ${m.title}</span><span>篤發光橋窿打樁！</span>`, 'border-amber-400 bg-amber-50/95 text-amber-950');
        } else {
            const pills = shapeBridgeState.slots
                ? shapeBridgeState.slots.map(s => {
                    const m = getCognitiveItemMeta(s.requiredShapeId || s.shapeId, 'shape');
                    return s.filled
                        ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-xs">✓${m.badgeSymbol}</span>`
                        : `<span class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-xs" style="color:${shapeBridgeState.tier === 'shadow' ? '#334155' : m.hex}">${shapeBridgeState.tier === 'shadow' ? '❓' : m.badgeSymbol}</span>`;
                }).join('')
                : '';
            showMiniBanner(`<span>🌉</span><span class="flex items-center gap-1">${pills}</span><span class="text-teal-700">篤形狀小兵修橋</span>`, 'border-teal-300 bg-white/95 text-slate-800');
        }
    }

    // Override tier bars for concise icon-first single-row pills
    if (typeof renderColorSplashTierBarUI === 'function') {
        window.renderColorSplashTierBarUI = renderColorSplashTierBarUI = function () {
            const tierBar = document.getElementById('maze-tier-bar');
            if (!tierBar) return;
            const shortLabels = { match: '🎨 配對', object: '🦆 聯想', mix: '🧪 混色', memory: '⚡ 記憶' };
            const cur = colorSplashState.tier || 'match';
            let html = `<div class="pointer-events-auto flex items-center justify-center gap-1.5 bg-white/92 backdrop-blur-md px-2.5 py-1 rounded-full border-2 border-pink-300 shadow-md">`;
            COLOR_SPLASH_TIERS.forEach(t => {
                const active = cur === t.id;
                const cls = active ? 'bg-pink-500 text-white border-pink-600 shadow-sm' : 'bg-slate-100 hover:bg-pink-50 text-slate-600 border-slate-200';
                html += `<button type="button" onclick="selectColorSplashTier('${t.id}')" class="btn-toy-sm px-2.5 py-1 rounded-full font-black text-xs border whitespace-nowrap ${cls}">${shortLabels[t.id] || t.label}</button>`;
            });
            html += `</div>`;
            tierBar.innerHTML = html;
            if (typeof window.dockTopFloatingBars === 'function') window.dockTopFloatingBars();
        };
    }

    if (typeof renderShapeBridgeTierBarUI === 'function') {
        window.renderShapeBridgeTierBarUI = renderShapeBridgeTierBarUI = function () {
            const tierBar = document.getElementById('maze-tier-bar');
            if (!tierBar) return;
            const shortLabels = { turtle: '🐢 基礎', shadow: '🕵️ 黑影', windmill: '🔄 旋轉', split: '🧩 雙拼' };
            const cur = shapeBridgeState.tier || 'turtle';
            let html = `<div class="pointer-events-auto flex items-center justify-center gap-1.5 bg-white/92 backdrop-blur-md px-2.5 py-1 rounded-full border-2 border-emerald-300 shadow-md">`;
            SHAPE_BRIDGE_TIERS.forEach(t => {
                const active = cur === t.id;
                const cls = active ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm' : 'bg-slate-100 hover:bg-emerald-50 text-slate-600 border-slate-200';
                html += `<button type="button" onclick="selectShapeBridgeTier('${t.id}')" class="btn-toy-sm px-2.5 py-1 rounded-full font-black text-xs border whitespace-nowrap ${cls}">${shortLabels[t.id] || t.label}</button>`;
            });
            html += `</div>`;
            tierBar.innerHTML = html;
            if (typeof window.dockTopFloatingBars === 'function') window.dockTopFloatingBars();
        };
    }

    // Wrap ColorSplash / ShapeBridge core actions for immediate juice & mini HUD sync
    if (typeof handleColorMinionLoaded === 'function') {
        const _origColorLoad = handleColorMinionLoaded;
        window.handleColorMinionLoaded = handleColorMinionLoaded = function (minion) {
            if (minion && minion.group) triggerSquash(minion.group, 0.3, 0.24);
            const res = _origColorLoad.apply(this, arguments);
            updateColorSplashMiniHUD();
            return res;
        };
    }
    if (typeof fireColorWaterGunAt === 'function') {
        const _origFire = fireColorWaterGunAt;
        window.fireColorWaterGunAt = fireColorWaterGunAt = function (sculp) {
            const beforePhase = colorSplashState.phase;
            const res = _origFire.apply(this, arguments);
            if (beforePhase === 'paint' && colorSplashState.phase === 'spraying') {
                if (typeof playSplashSound === 'function') playSplashSound();
                triggerCameraShake(0.14, 0.18);
                if (sculp && sculp.toyGroup) triggerSquash(sculp.toyGroup, 0.34, 0.3);
            }
            updateColorSplashMiniHUD();
            return res;
        };
    }
    if (typeof handleShapeBridgeMinionCaught === 'function') {
        const _origSbCatch = handleShapeBridgeMinionCaught;
        window.handleShapeBridgeMinionCaught = handleShapeBridgeMinionCaught = function (minion) {
            if (minion && minion.group) triggerSquash(minion.group, 0.3, 0.24);
            const res = _origSbCatch.apply(this, arguments);
            updateShapeBridgeMiniHUD();
            return res;
        };
    }
    if (typeof triggerPlugMinionIntoBridgeSlot === 'function') {
        const _origSbPlug = triggerPlugMinionIntoBridgeSlot;
        window.triggerPlugMinionIntoBridgeSlot = triggerPlugMinionIntoBridgeSlot = function (slot) {
            const res = _origSbPlug.apply(this, arguments);
            if (shapeBridgeState.phase === 'jumping') {
                if (typeof playHammerBonkSound === 'function') playHammerBonkSound();
                triggerCameraShake(0.18, 0.22);
                if (slot && slot.group) triggerSquash(slot.group, 0.28, 0.28);
            }
            updateShapeBridgeMiniHUD();
            return res;
        };
    }
    if (typeof updateColorSplashBanner === 'function') {
        const _origUpdateCsBanner = updateColorSplashBanner;
        window.updateColorSplashBanner = updateColorSplashBanner = function () {
            const res = _origUpdateCsBanner.apply(this, arguments);
            if (gameState.mode === 'colorsplash' && !gameState.inLobby) {
                const b = document.getElementById('counting-banner');
                if (b) b.classList.add('hidden');
                if (juiceState.bubbles.length === 0) updateColorSplashMiniHUD();
            }
            return res;
        };
    }
    if (typeof updateShapeBridgeBanner === 'function') {
        const _origUpdateSbBanner = updateShapeBridgeBanner;
        window.updateShapeBridgeBanner = updateShapeBridgeBanner = function () {
            const res = _origUpdateSbBanner.apply(this, arguments);
            if (gameState.mode === 'shapebridge' && !gameState.inLobby) {
                const b = document.getElementById('counting-banner');
                if (b) b.classList.add('hidden');
                if (juiceState.bubbles.length === 0) updateShapeBridgeMiniHUD();
            }
            return res;
        };
    }

    // ==================== PART D: KIDS-FIRST HUD, LOBBY & PARENT LONG-PRESS LOCK ====================
    let parentHoldTimer = null;
    let parentLongPressFired = false;

    window.toggleMoreModesDrawer = function () {
        if (typeof playPopSound === 'function') playPopSound(500);
        const drawer = document.getElementById('lobby-more-modes-drawer');
        const chev = document.getElementById('more-modes-chevron');
        if (!drawer) return;
        const willOpen = drawer.classList.contains('hidden');
        drawer.classList.toggle('hidden', !willOpen);
        if (chev) chev.textContent = willOpen ? '▴' : '▾';
    };

    window.startFlagshipMode = function (modeKey) {
        if (typeof playSuccessChime === 'function') playSuccessChime();
        if (modeKey === 'monsterfeed') gameState.subject = 'number';
        else if (modeKey === 'colorsplash') gameState.subject = 'color';
        else if (modeKey === 'shapebridge') gameState.subject = 'shape';
        gameState.inLobby = false;
        const overlay = document.getElementById('lobby-overlay');
        if (overlay) overlay.classList.add('hidden');
        const drawer = document.getElementById('lobby-more-modes-drawer');
        if (drawer) drawer.classList.add('hidden');
        const chev = document.getElementById('more-modes-chevron');
        if (chev) chev.textContent = '▾';
        switchMode(modeKey);
    };

    window.handleSettingsBtnDown = function () {
        if (!gameState.settings.parentLock) return;
        parentLongPressFired = false;
        const btn = document.getElementById('btn-settings-open');
        if (btn) btn.classList.add('parent-holding');
        if (parentHoldTimer) clearTimeout(parentHoldTimer);
        parentHoldTimer = setTimeout(() => {
            parentHoldTimer = null;
            parentLongPressFired = true;
            if (btn) btn.classList.remove('parent-holding');
            toggleSettingsModal(true);
        }, 1200);
    };

    window.handleSettingsBtnUp = function () {
        const btn = document.getElementById('btn-settings-open');
        if (btn) btn.classList.remove('parent-holding');
        if (parentHoldTimer) {
            clearTimeout(parentHoldTimer);
            parentHoldTimer = null;
        }
    };

    window.handleSettingsBtnClick = function (e) {
        if (e) e.preventDefault();
        if (!gameState.settings.parentLock) {
            toggleSettingsModal(true);
            return;
        }
        if (parentLongPressFired) {
            parentLongPressFired = false;
            return;
        }
        if (typeof playGentleNudge === 'function') playGentleNudge();
        showMiniBanner(`<span>🔒</span><span>長按右上方齒輪 1.2 秒開啟家長設定</span>`, 'border-indigo-300 bg-indigo-50/95 text-indigo-800');
        setTimeout(() => {
            if (gameState.inLobby) hideMiniBanner();
            else if (gameState.mode === 'monsterfeed') updateMonsterMiniHUD();
            else if (gameState.mode === 'colorsplash') updateColorSplashMiniHUD();
            else if (gameState.mode === 'shapebridge') updateShapeBridgeMiniHUD();
        }, 1800);
    };

    function syncFlagshipHUDVisibility() {
        const isFlagship = FLAGSHIP_MODES.includes(gameState.mode);
        const showTextBar = Boolean(gameState.settings.showTextBar);
        const targetBadge = document.getElementById('target-number-card');
        const promptCard = targetBadge ? targetBadge.parentElement : null;
        const dpad = document.getElementById('treasure-dpad-bar');
        const banner = document.getElementById('counting-banner');
        const btnChangeMode = document.getElementById('btn-change-mode');
        const statusPill = document.getElementById('top-current-status');

        if (isFlagship && !gameState.inLobby) {
            if (dpad) { dpad.classList.add('hidden'); dpad.classList.remove('flex'); }
            if (banner) banner.classList.add('hidden');
            if (promptCard) promptCard.classList.toggle('hidden', !showTextBar);
            if (btnChangeMode) { btnChangeMode.classList.add('hidden'); btnChangeMode.classList.remove('flex'); }
            if (statusPill) { statusPill.classList.add('hidden'); statusPill.classList.remove('md:flex'); }
            const mini = document.getElementById('flagship-mini-hud');
            if (mini) mini.classList.remove('hidden');
            // Avoid overlapping mini HUD if teacher turns text bar back on
            if (showTextBar && promptCard && mini) {
                const pRect = promptCard.getBoundingClientRect();
                mini.style.bottom = pRect.height > 0 ? `${Math.round(window.innerHeight - pRect.top + 8)}px` : '86px';
            } else if (mini) {
                mini.style.bottom = '';
            }
        } else {
            hideMiniBanner();
            if (promptCard) promptCard.classList.remove('hidden');
            if (btnChangeMode && !gameState.inLobby) {
                btnChangeMode.classList.remove('hidden');
                btnChangeMode.classList.add('flex');
            }
            if (statusPill && !gameState.inLobby) {
                statusPill.classList.add('md:flex');
            }
        }
    }
    window.syncFlagshipHUDVisibility = syncFlagshipHUDVisibility;

    // ==================== POINTER CAPTURE FOR BUBBLES, MONSTERFEED & DIRECT-DRAG ====================
    function bindFlagshipPointerEvents() {
        if (!renderer || !renderer.domElement || renderer.domElement.dataset.flagshipBound) return;
        renderer.domElement.dataset.flagshipBound = 'true';
        const dom = renderer.domElement;

        dom.addEventListener('pointerdown', (e) => {
            if (gameState.inLobby) return;
            if (typeof ensureAudioCtx === 'function') ensureAudioCtx();

            // 1. Intercept active celebration bubbles first on ANY mode
            const activeBubbles = juiceState.bubbles.filter(b => !b.popped);
            if (activeBubbles.length > 0) {
                setRay(e);
                const hits = _fxRay.intersectObjects(activeBubbles.map(b => b.hit), false);
                if (hits.length > 0 && hits[0].object.userData.bubbleObj) {
                    e.stopImmediatePropagation();
                    popSingleBubble(hits[0].object.userData.bubbleObj);
                    return;
                }
            }

            // 2. Monster Feed tap/drag
            if (gameState.mode === 'monsterfeed' && mfState.built) {
                e.stopImmediatePropagation();
                setRay(e);
                if (mfState.phase === 'egg' && mfState.eggHit) {
                    const eggHits = _fxRay.intersectObject(mfState.eggHit, false);
                    if (eggHits.length > 0) {
                        handleEggTap();
                    }
                    return;
                }
                if (mfState.phase === 'feed') {
                    const available = mfState.fruits.filter(f => !f.eaten && !f.flying).map(f => f.hit);
                    const fHits = _fxRay.intersectObjects(available, false);
                    if (fHits.length > 0 && fHits[0].object.userData.fruitObj) {
                        const f = fHits[0].object.userData.fruitObj;
                        if (typeof playPopSound === 'function') playPopSound(580);
                        mfState.draggingFruit = f;
                        mfState.dragStart = { x: e.clientX, y: e.clientY };
                        mfState.dragMoved = 0;
                        f.targetY = 1.65;
                        triggerSquash(f.wrap, 0.22, 0.18);
                        if (mfState.dragRing) {
                            mfState.dragRing.position.set(f.wrap.position.x, 0.42, f.wrap.position.z);
                            mfState.dragRing.visible = true;
                        }
                    }
                }
                return;
            }

            // 3. Direct-Tap & Direct-Drag for ColorSplash (zero walking wait!)
            if (gameState.mode === 'colorsplash' && typeof colorSplashState !== 'undefined' && colorSplashState.phase === 'paint' && !gameState.isBusy) {
                setRay(e);
                const minions = interactiveBlocks.filter(b => b.isShapeBridgeMinion && b.isArenaMinion && b.group.visible && b.bodyMesh);
                const mHits = _fxRay.intersectObjects(minions.map(m => m.bodyMesh), false);
                if (mHits.length > 0 && mHits[0].object.userData.parentWrapper) {
                    e.stopImmediatePropagation();
                    const m = mHits[0].object.userData.parentWrapper;
                    handleColorMinionLoaded(m);
                    directDrag = { mode: 'colorsplash', minion: m, startX: e.clientX, startY: e.clientY, moved: 0 };
                    return;
                }
                // Direct tap white sculpture to paint
                const scTargets = (colorSplashState.sculptures || []).filter(s => !s.painted).flatMap(s => [s.hitBox, s.signMesh]).filter(Boolean);
                const scHits = _fxRay.intersectObjects(scTargets, false);
                if (scHits.length > 0 && scHits[0].object.userData.sculpObj) {
                    e.stopImmediatePropagation();
                    const sc = scHits[0].object.userData.sculpObj;
                    if (colorSplashState.loadedColor) fireColorWaterGunAt(sc);
                    else showMiniBanner(`<span>💦</span><span>先篤下方顏色小兵裝水槍！</span>`, 'border-sky-300 bg-white/95 text-sky-800');
                    return;
                }
            }

            // 4. Direct-Tap & Direct-Drag for ShapeBridge (zero walking wait!)
            if (gameState.mode === 'shapebridge' && typeof shapeBridgeState !== 'undefined' && shapeBridgeState.phase === 'repair' && !gameState.isBusy) {
                setRay(e);
                const minions = interactiveBlocks.filter(b => b.isShapeBridgeMinion && b.isArenaMinion && b.group.visible && b.bodyMesh);
                const mHits = _fxRay.intersectObjects(minions.map(m => m.bodyMesh), false);
                if (mHits.length > 0 && mHits[0].object.userData.parentWrapper) {
                    e.stopImmediatePropagation();
                    const m = mHits[0].object.userData.parentWrapper;
                    handleShapeBridgeMinionCaught(m);
                    directDrag = { mode: 'shapebridge', minion: m, startX: e.clientX, startY: e.clientY, moved: 0 };
                    return;
                }
                const holeTargets = (shapeBridgeState.slots || []).filter(s => !s.filled && s.hitMesh).map(s => s.hitMesh);
                const hHits = _fxRay.intersectObjects(holeTargets, false);
                if (hHits.length > 0 && hHits[0].object.userData.slotObj) {
                    e.stopImmediatePropagation();
                    const slot = hHits[0].object.userData.slotObj;
                    if (shapeBridgeState.carryingMinion) triggerPlugMinionIntoBridgeSlot(slot);
                    else showMiniBanner(`<span>🔨</span><span>先篤下方形狀小兵！</span>`, 'border-teal-300 bg-white/95 text-teal-800');
                    return;
                }
            }
        }, true);

        dom.addEventListener('pointermove', (e) => {
            if (gameState.inLobby) return;
            if (gameState.mode === 'monsterfeed' && mfState.draggingFruit) {
                e.stopImmediatePropagation();
                const f = mfState.draggingFruit;
                mfState.dragMoved = Math.hypot(e.clientX - mfState.dragStart.x, e.clientY - mfState.dragStart.y);
                setRay(e);
                if (_fxRay.ray.intersectPlane(_mfDragPlane, _mfHitPt)) {
                    f.targetX = THREE.MathUtils.clamp(_mfHitPt.x, -5.2, 5.2);
                    f.targetZ = THREE.MathUtils.clamp(_mfHitPt.z, -2.2, 4.2);
                    f.targetY = 1.72;
                    if (mfState.dragRing) {
                        mfState.dragRing.position.set(f.targetX, 0.42, f.targetZ);
                        mfState.dragRing.visible = true;
                    }
                }
                return;
            }
            if (directDrag) {
                directDrag.moved = Math.hypot(e.clientX - directDrag.startX, e.clientY - directDrag.startY);
            }
        }, true);

        const onRelease = (e) => {
            if (gameState.mode === 'monsterfeed' && mfState.draggingFruit) {
                const f = mfState.draggingFruit;
                mfState.draggingFruit = null;
                if (mfState.dragRing) mfState.dragRing.visible = false;
                const distToMouth = Math.hypot(f.targetX, f.targetZ + 1.55);
                if (mfState.dragMoved < 14 || distToMouth < 3.4) {
                    launchFruitToMonster(f);
                } else {
                    f.targetX = f.homeX;
                    f.targetY = f.homeY;
                    f.targetZ = f.homeZ;
                }
                return;
            }

            if (directDrag) {
                const d = directDrag;
                directDrag = null;
                if (d.moved > 22) {
                    setRay(e);
                    if (d.mode === 'colorsplash' && colorSplashState.loadedColor && colorSplashState.phase === 'paint') {
                        const scTargets = (colorSplashState.sculptures || []).filter(s => !s.painted).flatMap(s => [s.hitBox, s.signMesh]).filter(Boolean);
                        const scHits = _fxRay.intersectObjects(scTargets, false);
                        if (scHits.length > 0 && scHits[0].object.userData.sculpObj) {
                            fireColorWaterGunAt(scHits[0].object.userData.sculpObj);
                        }
                    } else if (d.mode === 'shapebridge' && shapeBridgeState.carryingMinion && shapeBridgeState.phase === 'repair') {
                        const holeTargets = (shapeBridgeState.slots || []).filter(s => !s.filled && s.hitMesh).map(s => s.hitMesh);
                        const hHits = _fxRay.intersectObjects(holeTargets, false);
                        if (hHits.length > 0 && hHits[0].object.userData.slotObj) {
                            triggerPlugMinionIntoBridgeSlot(hHits[0].object.userData.slotObj);
                        }
                    }
                }
            }
        };

        window.addEventListener('pointerup', onRelease, true);
        window.addEventListener('pointercancel', onRelease, true);
    }

    // ==================== CONNECT HOOKS TO WONDERLAND ====================
    function connectFlagshipHooks() {
        if (typeof SUBJECT_DISPLAY_META !== 'undefined') {
            SUBJECT_DISPLAY_META.number = SUBJECT_DISPLAY_META.number || { icon: '🔢', title: '數字樂園', short: '🔢 數字' };
        }
        if (typeof MODE_DISPLAY_META !== 'undefined') {
            MODE_DISPLAY_META.monsterfeed = '🦖🍎 貪食怪獸派對';
        }

        const _origOpenLobby = openLobby;
        window.openLobby = openLobby = function (step = 'subject') {
            clearPopBubbles();
            clearMfTimers();
            hideMiniBanner();
            _origOpenLobby(step);
            syncFlagshipHUDVisibility();
        };

        const _origSwitchMode = switchMode;
        window.switchMode = switchMode = function (newMode) {
            bindFlagshipPointerEvents();
            clearPopBubbles();
            clearMfTimers();
            csFinaleSpawned = false;
            sbFinaleSpawned = false;
            sbHammerBonkedFor = null;

            if (newMode === 'monsterfeed') {
                gameState.subject = 'number';
                ensureMonsterStageBuilt();
                monsterFeedGroup.visible = true;
            } else {
                monsterFeedGroup.visible = false;
            }
            _origSwitchMode(newMode);

            if (newMode === 'monsterfeed') {
                if (typeof gachaMachineGroup !== 'undefined') gachaMachineGroup.visible = false;
                if (typeof trainGroup !== 'undefined') trainGroup.visible = false;
                if (typeof marioStageGroup !== 'undefined') marioStageGroup.visible = false;
                if (typeof treasureIslandGroup !== 'undefined') treasureIslandGroup.visible = false;
                if (typeof additionArenaGroup !== 'undefined') additionArenaGroup.visible = false;
                if (typeof shapeBridgeGroup !== 'undefined') shapeBridgeGroup.visible = false;
                if (typeof colorSplashGroup !== 'undefined') colorSplashGroup.visible = false;
                if (typeof window.categorySortGroup !== 'undefined') window.categorySortGroup.visible = false;
                if (typeof environmentGroup !== 'undefined') environmentGroup.visible = false;
                const mainFloor = scene ? scene.getObjectByName('mainFloor') : null;
                if (mainFloor) mainFloor.visible = false;
            }
            if (newMode === 'colorsplash') updateColorSplashMiniHUD();
            if (newMode === 'shapebridge') updateShapeBridgeMiniHUD();
            syncFlagshipHUDVisibility();
        };

        const _origStartNewRound = startNewRound;
        window.startNewRound = startNewRound = function () {
            clearPopBubbles();
            csFinaleSpawned = false;
            sbFinaleSpawned = false;
            sbHammerBonkedFor = null;
            if (gameState.mode === 'monsterfeed') {
                if (typeof clearCountingObjects === 'function') clearCountingObjects();
                if (typeof numberBlocksGroup !== 'undefined') numberBlocksGroup.clear();
                interactiveBlocks = [];
                setupMonsterFeedRound();
                return;
            }
            monsterFeedGroup.visible = false;
            _origStartNewRound();
            if (gameState.mode === 'colorsplash') updateColorSplashMiniHUD();
            if (gameState.mode === 'shapebridge') updateShapeBridgeMiniHUD();
            syncFlagshipHUDVisibility();
        };

        const _origUpdateSetting = updateSetting;
        window.updateSetting = updateSetting = function (key, value) {
            _origUpdateSetting(key, value);
            if (key === 'lowDistraction' && mfState.decoGroup) {
                mfState.decoGroup.visible = !value;
            }
            if (key === 'showTextBar' || key === 'parentLock') {
                syncFlagshipHUDVisibility();
            }
        };

        const _origHint = triggerVisualHint;
        window.triggerVisualHint = triggerVisualHint = function (manualClick = false) {
            if (gameState.mode === 'monsterfeed') {
                gameState.roundUsedHint = true;
                if (manualClick && typeof playPopSound === 'function') playPopSound(660);
                if (mfState.phase === 'feed') mfState.hintPulseTimer = 2.6;
                else if (mfState.phase === 'egg') mfState.eggWobble = 0.8;
                return;
            }
            _origHint(manualClick);
        };

        const _origRightUpdate = updateRightButtonForMode;
        window.updateRightButtonForMode = updateRightButtonForMode = function () {
            _origRightUpdate();
            if (gameState.mode === 'monsterfeed') {
                const lbl = document.getElementById('right-btn-label');
                const ico = document.getElementById('right-btn-icon');
                if (lbl && ico) {
                    lbl.textContent = '換怪獸';
                    ico.className = 'fa-solid fa-rotate';
                }
            }
        };

        const _origRightAct = handleRightActionBtn;
        window.handleRightActionBtn = handleRightActionBtn = function () {
            if (gameState.mode === 'monsterfeed') {
                setupMonsterFeedRound();
                return;
            }
            _origRightAct();
        };

        // Hook render for non-drifting camera micro-shake
        function installShakeHook() {
            if (!renderer || renderer.__juiceShakeHooked) return;
            renderer.__juiceShakeHooked = true;
            const _rawRender = renderer.render.bind(renderer);
            renderer.render = function (sc, cam) {
                let ox = 0, oy = 0;
                const shaking = (juiceState.shakeTimer > 0 && sc === scene && cam === camera);
                if (shaking) {
                    const fade = juiceState.shakeTimer / juiceState.shakeDuration;
                    ox = (Math.random() * 2 - 1) * juiceState.shakeIntensity * fade;
                    oy = (Math.random() * 2 - 1) * juiceState.shakeIntensity * fade;
                    cam.position.x += ox;
                    cam.position.y += oy;
                }
                const out = _rawRender(sc, cam);
                if (shaking) {
                    cam.position.x -= ox;
                    cam.position.y -= oy;
                }
                return out;
            };
        }

        const _origInit3D = initThreeScene;
        window.initThreeScene = initThreeScene = function () {
            const res = _origInit3D.apply(this, arguments);
            installShakeHook();
            ensureFxAttached();
            bindFlagshipPointerEvents();
            return res;
        };

        // Hook animate loop for Monster Feed, Juice & Bubble Finales
        const _origAnim = animate;
        let _lastT = performance.now();
        window.animate = animate = function () {
            const now = performance.now();
            const dt = Math.min((now - _lastT) / 1000, 0.1);
            _lastT = now;

            if (!document.hidden) {
                installShakeHook();
                ensureFxAttached();
                updateJuiceFrame(dt, now / 1000);

                if (monsterFeedGroup.visible) {
                    updateMonsterFeedFrame(dt, now / 1000);
                }

                // Trigger interactive rainbow bubbles when ColorSplash reaches crossing phase
                if (gameState.mode === 'colorsplash' && !gameState.inLobby && typeof colorSplashState !== 'undefined') {
                    if (colorSplashState.phase === 'crossing' && !csFinaleSpawned) {
                        csFinaleSpawned = true;
                        colorSplashState.phase = 'celebrate';
                        ensureColorSplashActionBtn().classList.add('hidden');
                        spawnPopBubbles({
                            count: 3,
                            colors: [0xFF595E, 0xFFCA3A, 0x00BBF9],
                            isCoin: false,
                            bannerText: '🫧 篤爆 3 粒彩虹泡泡贏星星！',
                            onAllPopped: () => {
                                if (typeof playStageClearFanfare === 'function') playStageClearFanfare();
                                if (typeof awardStarProgress === 'function') awardStarProgress();
                                setTimeout(() => {
                                    if (!gameState.inLobby && gameState.mode === 'colorsplash' && !isToyModalOpen()) {
                                        startNewRound();
                                    }
                                }, 450);
                            }
                        });
                    }
                    // Hide floating D-pad immediately during flagship mode
                    const dpad = document.getElementById('treasure-dpad-bar');
                    if (dpad && !dpad.classList.contains('hidden')) {
                        dpad.classList.add('hidden');
                        dpad.classList.remove('flex');
                    }
                }

                // Trigger interactive golden coin bubbles when ShapeBridge completes repair
                if (gameState.mode === 'shapebridge' && !gameState.inLobby && typeof shapeBridgeState !== 'undefined') {
                    if (shapeBridgeState.phase === 'crossing' && !sbFinaleSpawned) {
                        sbFinaleSpawned = true;
                        shapeBridgeState.phase = 'celebrate';
                        spawnPopBubbles({
                            count: 3,
                            colors: [0xFDE047, 0xFB923C, 0x34D399],
                            isCoin: true,
                            bannerText: '🪙 篤爆 3 粒金幣泡泡贏星星！',
                            onAllPopped: () => {
                                if (typeof playStageClearFanfare === 'function') playStageClearFanfare();
                                if (typeof awardStarProgress === 'function') awardStarProgress();
                                setTimeout(() => {
                                    if (!gameState.inLobby && gameState.mode === 'shapebridge' && !isToyModalOpen()) {
                                        startNewRound();
                                    }
                                }, 450);
                            }
                        });
                    }
                    // Detect hammer impact moment for extra bonk juice
                    if (shapeBridgeState.phase === 'hammering' && shapeBridgeState.jumpingAnim && sbHammerBonkedFor !== shapeBridgeState.jumpingAnim.slot) {
                        sbHammerBonkedFor = shapeBridgeState.jumpingAnim.slot;
                        if (typeof playHammerBonkSound === 'function') playHammerBonkSound();
                        triggerCameraShake(0.22, 0.24);
                    }
                    const dpad = document.getElementById('treasure-dpad-bar');
                    if (dpad && !dpad.classList.contains('hidden')) {
                        dpad.classList.add('hidden');
                        dpad.classList.remove('flex');
                    }
                }

                // Keep #maze-tier-bar visible for monsterfeed too
                const tierBarEl = document.getElementById('maze-tier-bar');
                if (tierBarEl && gameState.mode === 'monsterfeed' && !gameState.inLobby) {
                    if (tierBarEl.style.display !== 'flex') tierBarEl.style.display = 'flex';
                }
            }

            _origAnim();
        };
    }

    connectFlagshipHooks();
    if (document.readyState === 'complete') {
        bindFlagshipPointerEvents();
        syncFlagshipHUDVisibility();
    } else {
        window.addEventListener('load', () => {
            bindFlagshipPointerEvents();
            syncFlagshipHUDVisibility();
        });
    }
})();
