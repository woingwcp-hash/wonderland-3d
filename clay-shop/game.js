/********************************************************************
 * [FILE: clay-shop/game.js]
 * Handmade Polymer Claymation 2D Physics Ice Cream Shop
 * Powered by Matter.js rigid-body physics + 18 cutout clay sprites.
 *
 * Strictly clean architecture:
 * - Zero auto-win (only ringing the golden service bell evaluates)
 * - Strictly manual-only Cantonese voice prompts (order bubble / HUD)
 * - Real 1:1 drag & flick for scoops, shape cookies, and chili prank
 * - Real tower topple physics at 6+ scoops
 * - Zero dependencies on the legacy 3D game files
 ********************************************************************/
(function () {
    const STORAGE_KEY = 'wonderland_clay_shop_v1';
    const FIXED_STEP_MS = 1000 / 60;

    const { Engine, World, Bodies, Body, Events } = window.Matter;

    const FLAVORS = {
        red:    { id: 'red',    name: '士多啤梨紅', short: '紅', hex: '#E56B6F', dot: '#EE6067', sprite: 'scoop_red' },
        yellow: { id: 'yellow', name: '芒果黃',     short: '黃', hex: '#F4B942', dot: '#F7C23B', sprite: 'scoop_yellow' },
        blue:   { id: 'blue',   name: '藍莓藍',     short: '藍', hex: '#8FAEC9', dot: '#6BA7D6', sprite: 'scoop_blue' },
        orange: { id: 'orange', name: '香橙',       short: '橙', hex: '#ED8239', dot: '#F37A29', sprite: 'scoop_orange', recipe: ['red', 'yellow'] },
        green:  { id: 'green',  name: '薄荷綠',     short: '綠', hex: '#8BC1A4', dot: '#65BA8E', sprite: 'scoop_green',  recipe: ['yellow', 'blue'] },
        purple: { id: 'purple', name: '提子紫',     short: '紫', hex: '#A57DBE', dot: '#A46EC4', sprite: 'scoop_purple', recipe: ['red', 'blue'] }
    };

    const PRIMARY_IDS = ['red', 'yellow', 'blue'];
    const MIXED_IDS = ['orange', 'green', 'purple'];
    const ALL_FLAVOR_IDS = ['red', 'yellow', 'blue', 'orange', 'green', 'purple'];

    const MIX_TABLE = {
        'red+yellow': 'orange', 'yellow+red': 'orange',
        'yellow+blue': 'green', 'blue+yellow': 'green',
        'red+blue': 'purple',   'blue+red': 'purple'
    };

    const SHAPES = {
        star:   { id: 'star',   name: '星形餅乾',   sprite: 'top_star' },
        heart:  { id: 'heart',  name: '心形餅乾',   sprite: 'top_heart' },
        circle: { id: 'circle', name: '圓形馬卡龍', sprite: 'top_circle' },
        square: { id: 'square', name: '方形格仔餅', sprite: 'top_square' },
        chili:  { id: 'chili',  name: '辣辣辣椒',   sprite: 'top_chili' }
    };
    const COOKIE_IDS = ['star', 'heart', 'circle', 'square'];
    const TRAY_IDS = ['star', 'heart', 'circle', 'square', 'chili'];

    const CUSTOMERS = [
        { id: 'bear',  name: '焦糖小熊', sprite: 'char_bear',  earX: 0.31, earY: 0.25 },
        { id: 'bunny', name: '蜜桃兔兔', sprite: 'char_bunny', earX: 0.34, earY: 0.35 },
        { id: 'dino',  name: '薄荷恐龍', sprite: 'char_dino',  earX: 0.28, earY: 0.38 }
    ];

    // Load 18 handmade polymer clay assets
    const ASSET_MANIFEST = {
        bg_shop: 'assets/bg_shop.jpg',
        char_bear: 'assets/char_bear.png',
        char_bunny: 'assets/char_bunny.png',
        char_dino: 'assets/char_dino.png',
        cone: 'assets/cone.png',
        scoop_red: 'assets/scoop_red.png',
        scoop_yellow: 'assets/scoop_yellow.png',
        scoop_blue: 'assets/scoop_blue.png',
        scoop_orange: 'assets/scoop_orange.png',
        scoop_green: 'assets/scoop_green.png',
        scoop_purple: 'assets/scoop_purple.png',
        prop_bell: 'assets/prop_bell.png',
        prop_blender: 'assets/prop_blender.png',
        top_star: 'assets/top_star.png',
        top_heart: 'assets/top_heart.png',
        top_circle: 'assets/top_circle.png',
        top_square: 'assets/top_square.png',
        top_chili: 'assets/top_chili.png'
    };

    const images = {};
    let loadedAssets = 0;
    const totalAssets = Object.keys(ASSET_MANIFEST).length;

    Object.entries(ASSET_MANIFEST).forEach(([key, src]) => {
        const img = new Image();
        img.onload = () => { loadedAssets += 1; };
        img.src = src;
        images[key] = img;
    });

    // Canvas setup
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Persistent progress
    let stars = 0;
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        if (typeof saved.stars === 'number' && Number.isFinite(saved.stars)) {
            stars = Math.max(0, Math.floor(saved.stars));
        }
    } catch (_) {}

    function saveProgress() {
        try {
            const cur = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            cur.stars = stars;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
        } catch (_) {}
    }

    // Matter.js Physics setup
    const engine = Engine.create({
        positionIterations: 8,
        velocityIterations: 6
    });
    engine.gravity.x = 0;
    engine.gravity.y = 1.65;
    const world = engine.world;

    let counterBody = null;
    let coneCradle = null;
    let partyWalls = [];

    // Game State Machine
    let mode = 'count'; // 'count' | 'mix' | 'shape'
    let phase = 'IDLE_BUILDING';
    let roundIndex = 0;
    let currentCustomer = CUSTOMERS[0];
    let currentOrder = { flavor: 'red', count: 2, shape: null };
    let lastOrderSig = '';

    let layout = null;
    let stackScoops = [];     // active scoops in cone column
    let looseScoops = [];     // toppled or tossed scoops
    let toppings = [];        // active toppings on cone or flying away
    let particles = [];       // confetti, steam puffs, snowflakes, sparkles
    let balloons = [];        // 3 buoyant Matter.js party balloons
    let poppedBalloons = 0;
    let flyingStars = [];     // star flying to jar

    let towerToppled = false;
    let blenderDrops = [];    // 0..2 primary colors
    let blenderResult = null; // 'orange' | 'green' | 'purple'
    let blenderWhirTimer = 0;
    let showMixHintTimer = 0;
    let bellPressAnim = 0;
    let customerSlideX = 0;   // 0 = arrived, negative = sliding in
    let customerSquash = 0;
    let reactionTimer = 0;
    let toppleResetTimer = 0;
    let partyTimer = 0;
    let orderPulseTimer = 0;
    let extraPulseTimer = 0;
    let toastTimer = null;
    let dragTarget = null;    // { type: 'scoop'|'topping', obj, isNewTopping }
    let pointerPos = { x: 0, y: 0 };

    // ==================== RESPONSIVE LAYOUT ENGINE ====================
    function computeLayout(w, h) {
        const isPortrait = (w / Math.max(1, h)) < 0.92;
        const headerH = w <= 720 ? 52 : 60;

        if (isPortrait) {
            const counterY = Math.round(h * 0.43);
            const charH = Math.min(200, Math.max(155, Math.round(h * 0.23)));
            const scoopR = Math.min(30, Math.max(24, Math.round(w * 0.068)));
            const physR = scoopR * 0.60;
            const coneH = Math.round(scoopR * 3.15);
            const coneW = coneH * (154 / 260);
            const coneX = Math.round(w * 0.52);
            const coneRimY = counterY - coneH + 14;
            const bellSize = Math.min(82, Math.max(66, Math.round(w * 0.19)));
            const blenderH = Math.min(96, Math.max(82, Math.round(h * 0.11)));
            const blenderW = blenderH * (168 / 260);
            const blenderX = 68;
            const blenderY = counterY + blenderH + 22;

            const dispY = Math.round(h * 0.655);
            const trayY = Math.round(h * 0.79);

            // Dispenser buttons positioned inside portrait width
            const dispensers = [];
            if (mode === 'count') {
                const xs = [w * 0.20, w * 0.50, w * 0.80];
                PRIMARY_IDS.forEach((fid, i) => {
                    dispensers.push({ flavor: fid, x: xs[i], y: dispY, r: 38, isMixedOutput: false });
                });
            } else if (mode === 'mix') {
                const xs = [w * 0.15, w * 0.37, w * 0.59, w * 0.85];
                PRIMARY_IDS.forEach((fid, i) => {
                    dispensers.push({ flavor: fid, x: xs[i], y: dispY, r: 30, isSyrup: true });
                });
                dispensers.push({ flavor: 'mixed', x: xs[3], y: dispY, r: 36, isMixedOutput: true });
            } else {
                // shape mode: 3 primary dispensers + mixed slot at right
                const xs = [w * 0.14, w * 0.35, w * 0.56, w * 0.83];
                PRIMARY_IDS.forEach((fid, i) => {
                    dispensers.push({ flavor: fid, x: xs[i], y: dispY, r: 29, isDualPrimary: true });
                });
                dispensers.push({ flavor: 'mixed', x: xs[3], y: dispY, r: 33, isMixedOutput: true });
            }

            const toppingSlots = [];
            if (mode === 'shape') {
                const step = (w - 36) / TRAY_IDS.length;
                TRAY_IDS.forEach((tid, i) => {
                    toppingSlots.push({
                        shape: tid,
                        x: Math.round(18 + step * (i + 0.5)),
                        y: trayY,
                        r: Math.min(31, Math.max(26, Math.round(step * 0.43)))
                    });
                });
            }

            const bowlY = mode === 'shape' ? Math.round(h - 48) : trayY + 26;
            return {
                isPortrait: true, w, h, headerH, counterY,
                customer: { x: Math.round(w * 0.24), y: counterY + 12, h: charH },
                orderBubble: { x: Math.round(w * 0.69), y: Math.round(headerH + (counterY - headerH) * 0.42), w: Math.min(204, Math.round(w * 0.52)), h: 112 },
                cone: { x: coneX, y: coneRimY + coneH / 2, rimY: coneRimY, w: coneW, h: coneH },
                scoopR, physR,
                bell: { x: Math.round(w * 0.83), y: counterY - 8, size: bellSize },
                blender: { x: blenderX, y: blenderY, w: blenderW, h: blenderH, rinseX: Math.round(blenderX + blenderW * 0.68), rinseY: Math.round(blenderY - blenderH + 18), rinseR: 16 },
                clearBtn: { x: Math.round(w * 0.84), y: bowlY, w: 86, h: 40 },
                bowl: { x: Math.round(w * 0.16), y: bowlY, r: 34 },
                dispensers,
                toppingSlots
            };
        }

        // Landscape layout (1280x800, 1024x768, etc.)
        const counterY = Math.round(h * 0.60);
        const charH = Math.min(315, Math.max(220, Math.round(h * 0.39)));
        const scoopR = Math.min(44, Math.max(32, Math.round(Math.min(w * 0.036, h * 0.056))));
        const physR = scoopR * 0.60;
        const coneH = Math.round(scoopR * 3.1);
        const coneW = coneH * (154 / 260);
        const coneX = Math.round(w * 0.64);
        const coneRimY = counterY - coneH + 34;
        const bellSize = Math.min(126, Math.max(92, Math.round(h * 0.155)));
        const blenderH = Math.min(165, Math.max(125, Math.round(h * 0.21)));
        const blenderW = blenderH * (168 / 260);

        const bubbleW = Math.min(268, Math.max(210, Math.round(w * 0.22)));
        const bubbleH = Math.min(144, Math.max(122, Math.round(h * 0.18)));
        const apronMidY = Math.round(counterY + (h - counterY) * 0.56);

        const dispensers = [];
        if (mode === 'count') {
            const spacing = Math.min(175, Math.round(w * 0.145));
            const cx = Math.round(w * 0.50);
            PRIMARY_IDS.forEach((fid, i) => {
                dispensers.push({ flavor: fid, x: cx + (i - 1) * spacing, y: apronMidY, r: 52, isMixedOutput: false });
            });
        } else if (mode === 'mix') {
            const startX = Math.round(w * 0.28);
            const step = Math.min(126, Math.round(w * 0.10));
            PRIMARY_IDS.forEach((fid, i) => {
                dispensers.push({ flavor: fid, x: startX + i * step, y: apronMidY, r: 44, isSyrup: true });
            });
            dispensers.push({ flavor: 'mixed', x: Math.round(w * 0.72), y: apronMidY, r: 54, isMixedOutput: true });
        } else {
            // shape mode: left-center flavor buttons, right-side cookie + chili tray
            const startX = Math.round(w * 0.23);
            const step = Math.min(92, Math.round(w * 0.072));
            PRIMARY_IDS.forEach((fid, i) => {
                dispensers.push({ flavor: fid, x: startX + i * step, y: apronMidY, r: 36, isDualPrimary: true });
            });
            dispensers.push({ flavor: 'mixed', x: startX + 3 * step + 18, y: apronMidY, r: 42, isMixedOutput: true });
        }

        const toppingSlots = [];
        if (mode === 'shape') {
            const trayStartX = Math.round(w * 0.585);
            const trayEndX = Math.round(w * 0.96);
            const step = (trayEndX - trayStartX) / TRAY_IDS.length;
            TRAY_IDS.forEach((tid, i) => {
                toppingSlots.push({
                    shape: tid,
                    x: Math.round(trayStartX + step * (i + 0.5)),
                    y: apronMidY,
                    r: Math.min(40, Math.max(30, Math.round(step * 0.44)))
                });
            });
        }

        return {
            isPortrait: false, w, h, headerH, counterY,
            customer: { x: Math.round(w * 0.21), y: counterY + 18, h: charH },
            orderBubble: { x: Math.round(w * 0.39), y: Math.round(Math.max(headerH + bubbleH * 0.5 + 10, h * 0.26)), w: bubbleW, h: bubbleH },
            cone: { x: coneX, y: coneRimY + coneH / 2, rimY: coneRimY, w: coneW, h: coneH },
            scoopR, physR,
            bell: { x: Math.round(w * 0.85), y: counterY - 6, size: bellSize },
            blender: { x: Math.round(w * 0.41), y: counterY - 4, w: blenderW, h: blenderH, rinseX: Math.round(w * 0.41 + blenderW * 0.62), rinseY: Math.round(counterY - blenderH + 26), rinseR: 22 },
            clearBtn: { x: coneX, y: counterY + 38, w: 96, h: 36 },
            bowl: { x: Math.round(w * 0.095), y: apronMidY + 8, r: 46 },
            dispensers,
            toppingSlots
        };
    }

    function rebuildPhysicsBounds() {
        if (counterBody) World.remove(world, counterBody);
        if (coneCradle) World.remove(world, coneCradle);
        partyWalls.forEach(wb => World.remove(world, wb));
        partyWalls = [];

        counterBody = Bodies.rectangle(vw / 2, layout.counterY + 26, vw + 700, 52, {
            isStatic: true,
            friction: 0.72,
            restitution: 0.16,
            label: 'counter'
        });

        coneCradle = Bodies.rectangle(
            layout.cone.x,
            layout.cone.rimY + layout.physR * 0.42,
            layout.scoopR * 1.48,
            14,
            {
                isStatic: true,
                friction: 0.88,
                restitution: 0.08,
                label: 'coneCradle',
                collisionFilter: {
                    category: 0x0002,
                    mask: towerToppled ? 0x0000 : 0xFFFF
                }
            }
        );

        const wallThickness = 60;
        partyWalls = [
            Bodies.rectangle(-wallThickness / 2, vh / 2, wallThickness, vh + 200, { isStatic: true, restitution: 0.8, label: 'wall', collisionFilter: { category: 0x0004, mask: 0x0008 } }),
            Bodies.rectangle(vw + wallThickness / 2, vh / 2, wallThickness, vh + 200, { isStatic: true, restitution: 0.8, label: 'wall', collisionFilter: { category: 0x0004, mask: 0x0008 } }),
            Bodies.rectangle(vw / 2, layout.headerH + 10 - wallThickness / 2, vw + 200, wallThickness, { isStatic: true, restitution: 0.8, label: 'wall', collisionFilter: { category: 0x0004, mask: 0x0008 } })
        ];

        World.add(world, [counterBody, coneCradle, ...partyWalls]);
    }

    function resize() {
        vw = window.innerWidth;
        vh = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const oldConeX = layout ? layout.cone.x : vw / 2;
        const oldRimY = layout ? layout.cone.rimY : vh * 0.5;
        layout = computeLayout(vw, vh);
        rebuildPhysicsBounds();

        // Keep stacked scoops anchored over resized cone
        const dx = layout.cone.x - oldConeX;
        const dy = layout.cone.rimY - oldRimY;
        stackScoops.forEach(s => {
            Body.setPosition(s.body, {
                x: s.body.position.x + dx,
                y: s.body.position.y + dy
            });
        });
    }

    // ==================== ORDER & UI SYNC ====================
    function syncHeaderUI() {
        ['count', 'mix', 'shape'].forEach(m => {
            const btn = document.getElementById(`mode-${m}`);
            if (btn) btn.classList.toggle('active', mode === m);
        });
        const cnt = document.getElementById('star-count');
        if (cnt) cnt.textContent = String(stars);
        const slots = document.querySelectorAll('#star-jar .star-slot');
        const filled = stars === 0 ? 0 : ((stars - 1) % 5) + 1;
        slots.forEach((el, i) => {
            el.classList.toggle('filled', i < filled);
        });
        const sfxBtn = document.getElementById('btn-sfx');
        const sfxIcon = document.getElementById('sfx-icon');
        if (sfxBtn && sfxIcon && window.ClayAudio) {
            const on = window.ClayAudio.isSfxEnabled();
            sfxBtn.classList.toggle('muted', !on);
            sfxIcon.textContent = on ? '🔊' : '🔇';
        }
    }

    function showToast(text, ms = 1600) {
        const el = document.getElementById('clay-toast');
        if (!el) return;
        el.textContent = text;
        el.classList.remove('hidden');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
    }

    function generateNewOrder() {
        currentCustomer = CUSTOMERS[roundIndex % CUSTOMERS.length];
        roundIndex += 1;
        customerSlideX = -vw * 0.45;
        customerSquash = 0.16;

        let next = null;
        for (let tries = 0; tries < 10; tries++) {
            if (mode === 'count') {
                const flavor = PRIMARY_IDS[Math.floor(Math.random() * PRIMARY_IDS.length)];
                const count = (roundIndex === 1) ? (2 + Math.floor(Math.random() * 3)) : (1 + Math.floor(Math.random() * 5));
                next = { flavor, count, shape: null };
            } else if (mode === 'mix') {
                const flavor = MIXED_IDS[Math.floor(Math.random() * MIXED_IDS.length)];
                const count = 1 + Math.floor(Math.random() * 3);
                next = { flavor, count, shape: null };
            } else {
                const useMix = (roundIndex % 2 === 0);
                const pool = useMix ? MIXED_IDS : PRIMARY_IDS;
                const flavor = pool[Math.floor(Math.random() * pool.length)];
                const count = 1 + Math.floor(Math.random() * 3);
                const shape = COOKIE_IDS[Math.floor(Math.random() * COOKIE_IDS.length)];
                next = { flavor, count, shape };
            }
            const sig = `${next.flavor}:${next.count}:${next.shape || ''}`;
            if (sig !== lastOrderSig) {
                lastOrderSig = sig;
                break;
            }
        }
        currentOrder = next;
        blenderDrops = [];
        blenderResult = null;
        showMixHintTimer = 0;
        clearAllConeItems(true);
        phase = 'IDLE_BUILDING';
    }

    function speakCurrentOrderManual() {
        if (!window.ClayAudio) return;
        const fl = FLAVORS[currentOrder.flavor];
        let text = `${currentCustomer.name}想要 ${currentOrder.count} 球${fl.name}雪糕`;
        if (currentOrder.shape) {
            text += `，上面再加一塊${SHAPES[currentOrder.shape].name}`;
        }
        text += '！整好之後拍金色叮叮鐘交餐啦！';
        window.ClayAudio.speakCantoneseManual(text, true);
    }

    function setMode(newMode) {
        if (!['count', 'mix', 'shape'].includes(newMode)) return;
        if (window.ClayAudio) window.ClayAudio.playTapPop();
        mode = newMode;
        balloons.forEach(b => World.remove(world, b.body));
        balloons = [];
        layout = computeLayout(vw, vh);
        rebuildPhysicsBounds();
        syncHeaderUI();
        generateNewOrder();
    }

    // ==================== CONE & MATTER.JS SCOOP ACTIONS ====================
    function clearAllConeItems(silent = false) {
        stackScoops.forEach(s => World.remove(world, s.body));
        looseScoops.forEach(s => World.remove(world, s.body));
        stackScoops = [];
        looseScoops = [];
        toppings = [];
        towerToppled = false;
        dragTarget = null;
        if (coneCradle) coneCradle.collisionFilter.mask = 0xFFFF;
        if (!silent && window.ClayAudio) window.ClayAudio.playTossWhoosh();
        if (phase === 'TOWER_TOPPLE') phase = 'IDLE_BUILDING';
    }

    function dispenseScoop(flavorId, fromX, fromY) {
        if (phase !== 'IDLE_BUILDING' || towerToppled) return;
        const fl = FLAVORS[flavorId];
        if (!fl) return;

        // Limit runaway loose scoops
        if (stackScoops.length >= 7) return;

        const targetX = layout.cone.x + (Math.random() - 0.5) * 6;
        const spawnY = Math.max(layout.headerH + 34, layout.cone.rimY - stackScoops.length * (layout.physR * 1.95) - 68);
        const body = Bodies.circle(targetX, spawnY, layout.physR, {
            restitution: 0.14,
            friction: 0.85,
            frictionAir: 0.035,
            density: 0.0022,
            label: 'scoop',
            collisionFilter: {
                category: 0x0001,
                mask: 0x0001 | 0x0002
            }
        });
        Body.setVelocity(body, { x: (Math.random() - 0.5) * 0.6, y: 1.5 });
        World.add(world, body);

        const sObj = {
            id: Math.random().toString(36).slice(2, 9),
            flavor: flavorId,
            body,
            squash: 0.36,
            extraPulse: 0,
            fromAnim: { x: fromX, y: fromY, t: 0 }
        };
        stackScoops.push(sObj);

        if (window.ClayAudio) window.ClayAudio.playScoopPlop(stackScoops.length - 1);
        spawnSparkles(targetX, spawnY + 10, fl.dot, 5);

        // Real physics topple when 6+ scoops are stacked!
        if (stackScoops.length >= 6 && !towerToppled) {
            triggerTowerTopple();
        }
    }

    function triggerTowerTopple() {
        towerToppled = true;
        phase = 'TOWER_TOPPLE';
        toppleResetTimer = 2.4;
        if (coneCradle) coneCradle.collisionFilter.mask = 0x0000;
        const dir = Math.random() < 0.5 ? -1 : 1;
        stackScoops.forEach((s, idx) => {
            Body.setVelocity(s.body, {
                x: dir * (3.6 + idx * 1.25),
                y: -(1.8 + idx * 0.55)
            });
            Body.setAngularVelocity(s.body, dir * (0.14 + idx * 0.04));
            looseScoops.push(s);
        });
        stackScoops = [];
        // Detach perched toppings into the tumbling fun
        toppings.forEach(t => {
            t.perched = false;
            t.flying = true;
            t.vx = dir * (4 + Math.random() * 2);
            t.vy = -7 - Math.random() * 3;
            t.vr = dir * 6;
        });
        if (window.ClayAudio) window.ClayAudio.playToppleCrash();
        customerSquash = 0.25;
        showToast('💥 呀！疊太高冧晒喇！', 1900);
    }

    function addBlenderDrop(primaryId) {
        if (phase !== 'IDLE_BUILDING') return;
        if (!PRIMARY_IDS.includes(primaryId)) return;

        // If already mixed and player starts a new mix
        if (blenderResult) {
            blenderDrops = [];
            blenderResult = null;
        }
        if (blenderDrops.length === 1 && blenderDrops[0] === primaryId) {
            blenderWhirTimer = 0.22;
            if (window.ClayAudio) window.ClayAudio.playTummyRumble();
            return;
        }
        blenderDrops.push(primaryId);
        if (window.ClayAudio) window.ClayAudio.playDropSplash();
        spawnSparkles(layout.blender.x, layout.blender.y - layout.blender.h * 0.62, FLAVORS[primaryId].dot, 7);

        if (blenderDrops.length === 2) {
            const mixed = MIX_TABLE[`${blenderDrops[0]}+${blenderDrops[1]}`];
            if (mixed) {
                blenderResult = mixed;
                blenderWhirTimer = 0.55;
                if (window.ClayAudio) window.ClayAudio.playBlenderWhir();
                spawnSparkles(layout.blender.x, layout.blender.y - layout.blender.h * 0.58, FLAVORS[mixed].dot, 14);
            }
        }
    }

    function rinseBlender() {
        if (window.ClayAudio) window.ClayAudio.playTossWhoosh();
        blenderDrops = [];
        blenderResult = null;
        blenderWhirTimer = 0.2;
    }

    // ==================== SERVICE BELL EVALUATION (ZERO AUTO-WIN) ====================
    function ringServiceBell() {
        if (phase !== 'IDLE_BUILDING') return;
        bellPressAnim = 1.0;
        if (window.ClayAudio) window.ClayAudio.playBellDing();

        const hasChili = toppings.some(t => t.shape === 'chili' && t.perched);
        if (hasChili) {
            phase = 'REACT_CHILI';
            reactionTimer = 2.1;
            customerSquash = 0.28;
            if (window.ClayAudio) window.ClayAudio.playChiliSteam();
            // Launch chili spinning away off the cone
            toppings.forEach(t => {
                if (t.shape === 'chili') {
                    t.perched = false;
                    t.flying = true;
                    t.vx = (Math.random() < 0.5 ? -1 : 1) * 3.8;
                    t.vy = -12;
                    t.vr = 11;
                }
            });
            showToast('🌶️ 嘩！好辣呀～噴煙喇！', 1800);
            return;
        }

        const scoopCount = stackScoops.length;
        if (scoopCount === 0) {
            phase = 'REACT_EMPTY';
            reactionTimer = 1.25;
            orderPulseTimer = 1.6;
            if (window.ClayAudio) window.ClayAudio.playTummyRumble();
            showToast('🤔 空雪糕筒喎～加幾球雪糕先！', 1500);
            return;
        }

        const wrongColor = stackScoops.some(s => s.flavor !== currentOrder.flavor);
        if (wrongColor) {
            phase = 'REACT_WRONG_COLOR';
            reactionTimer = 1.5;
            orderPulseTimer = 2.0;
            if (MIXED_IDS.includes(currentOrder.flavor)) showMixHintTimer = 4.2;
            if (window.ClayAudio) window.ClayAudio.playTummyRumble();
            showToast(`🎨 我想要「${FLAVORS[currentOrder.flavor].name}」呀！`, 1700);
            return;
        }

        if (scoopCount > currentOrder.count) {
            phase = 'REACT_TOO_MANY';
            reactionTimer = 1.85;
            extraPulseTimer = 3.2;
            customerSquash = 0.24;
            if (window.ClayAudio) window.ClayAudio.playBrainFreeze();
            const diff = scoopCount - currentOrder.count;
            showToast(`🥶 好凍呀！多咗 ${diff} 球，拖走佢啦！`, 1900);
            return;
        }

        if (scoopCount < currentOrder.count) {
            phase = 'REACT_TOO_FEW';
            reactionTimer = 1.4;
            orderPulseTimer = 2.0;
            if (window.ClayAudio) window.ClayAudio.playTummyRumble();
            const diff = currentOrder.count - scoopCount;
            showToast(`😋 唔夠飽呀～仲差 ${diff} 球！`, 1600);
            return;
        }

        if (mode === 'shape' && currentOrder.shape) {
            const hasMatchingCookie = toppings.some(t => t.perched && t.shape === currentOrder.shape);
            const hasOtherCookie = toppings.some(t => t.perched && t.shape !== currentOrder.shape && t.shape !== 'chili');
            if (!hasMatchingCookie || hasOtherCookie) {
                phase = 'REACT_WRONG_SHAPE';
                reactionTimer = 1.45;
                orderPulseTimer = 2.2;
                if (window.ClayAudio) window.ClayAudio.playTummyRumble();
                showToast(`🍪 仲想要一塊「${SHAPES[currentOrder.shape].name}」！`, 1700);
                return;
            }
        }

        // PERFECT MATCH!
        phase = 'REACT_HAPPY';
        reactionTimer = 1.7;
        customerSquash = 0.3;
        stars += 1;
        saveProgress();
        syncHeaderUI();
        if (window.ClayAudio) window.ClayAudio.playHappyFanfare();
        spawnConfetti(layout.customer.x, layout.customer.y - layout.customer.h * 0.55, 28);
        spawnConfetti(layout.cone.x, layout.cone.rimY - 30, 18);
        flyingStars.push({
            x: layout.customer.x,
            y: layout.customer.y - layout.customer.h * 0.72,
            tx: vw - 180,
            ty: layout.headerH / 2,
            t: 0
        });
        showToast('🎉 好味到飛起！獲得 ⭐', 1500);
    }

    // ==================== 3-STAR PARTY BALLOONS ====================
    function startPartyBalloons() {
        phase = 'PARTY_BALLOONS';
        partyTimer = 8.0;
        poppedBalloons = 0;
        balloons.forEach(b => World.remove(world, b.body));
        balloons = [];

        const palette = ['#FB7185', '#FBBF24', '#38BDF8'];
        const count = 3;
        for (let i = 0; i < count; i++) {
            const r = layout.isPortrait ? 40 : 52;
            const bx = vw * (0.25 + i * 0.25);
            const by = vh * (0.68 + (i % 2) * 0.08);
            const body = Bodies.circle(bx, by, r, {
                restitution: 0.85,
                frictionAir: 0.04,
                density: 0.001,
                label: 'balloon',
                collisionFilter: { category: 0x0008, mask: 0x0004 | 0x0008 }
            });
            Body.setVelocity(body, { x: (i - 1) * 1.4, y: -3.2 - Math.random() * 1.2 });
            World.add(world, body);
            balloons.push({ body, r, color: palette[i % palette.length], popped: false, wobble: i * 1.8 });
        }
        showToast('🎈 篤爆 3 個慶祝氣球！', 2200);
    }

    function popBalloon(b) {
        if (!b || b.popped) return;
        b.popped = true;
        poppedBalloons += 1;
        const pos = b.body.position;
        World.remove(world, b.body);
        if (window.ClayAudio) window.ClayAudio.playBalloonPop(poppedBalloons);
        spawnConfetti(pos.x, pos.y, 20);
        if (poppedBalloons >= balloons.length) {
            partyTimer = Math.min(partyTimer, 0.5);
        }
    }

    // ==================== PARTICLES ====================
    function spawnSparkles(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
            const spd = 1.6 + Math.random() * 2.8;
            particles.push({
                kind: 'dot', x, y,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.2,
                r: 4 + Math.random() * 4, color, life: 0.55 + Math.random() * 0.25, maxLife: 0.8
            });
        }
    }

    function spawnConfetti(x, y, count = 20) {
        const cols = ['#FB7185', '#FBBF24', '#34D399', '#60A5FA', '#C084FC', '#FB923C'];
        for (let i = 0; i < count; i++) {
            const ang = -Math.PI + Math.random() * Math.PI * 2;
            const spd = 2.5 + Math.random() * 5.2;
            particles.push({
                kind: 'confetti', x, y,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2.6,
                w: 8 + Math.random() * 6, h: 5 + Math.random() * 4,
                rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 12,
                color: cols[i % cols.length], life: 0.95 + Math.random() * 0.5, maxLife: 1.45
            });
        }
    }

    function spawnSteamPuff(x, y, dir) {
        particles.push({
            kind: 'steam', x, y,
            vx: dir * (1.8 + Math.random() * 2.2),
            vy: -1.4 - Math.random() * 1.2,
            r: 12 + Math.random() * 12,
            life: 0.65, maxLife: 0.65
        });
    }

    function spawnSnowflake(x, y) {
        particles.push({
            kind: 'snow', x, y,
            vx: (Math.random() - 0.5) * 2.4,
            vy: -1.2 + Math.random() * 1.6,
            r: 6 + Math.random() * 5,
            life: 0.9, maxLife: 0.9
        });
    }

    // ==================== HELPER: TOP SCOOP ANCHOR ====================
    function getHighestScoop() {
        if (stackScoops.length === 0) return null;
        return stackScoops.reduce((best, cur) => (cur.body.position.y < best.body.position.y ? cur : best), stackScoops[0]);
    }

    function getToppingDrawPos(t) {
        if (t.dragging || t.flying) return { x: t.x, y: t.y, rot: t.rot || 0 };
        if (t.perched) {
            const top = getHighestScoop();
            if (top) {
                return {
                    x: top.body.position.x + (t.offsetX || 0),
                    y: top.body.position.y - layout.scoopR * 0.96,
                    rot: top.body.angle * 0.5 + (t.offsetAngle || 0)
                };
            }
            return {
                x: layout.cone.x + (t.offsetX || 0),
                y: layout.cone.rimY - 12,
                rot: t.offsetAngle || 0
            };
        }
        return { x: t.x, y: t.y, rot: 0 };
    }

    // ==================== POINTER EVENTS (1:1 REAL DRAG & TAP) ====================
    function getCanvasPoint(e) {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', (e) => {
        if (window.ClayAudio) window.ClayAudio.ensureCtx();
        const pt = getCanvasPoint(e);
        pointerPos = pt;

        // 1. Party balloons take priority
        if (phase === 'PARTY_BALLOONS') {
            for (const b of balloons) {
                if (b.popped) continue;
                const d = Math.hypot(pt.x - b.body.position.x, pt.y - b.body.position.y);
                if (d <= b.r * 1.25) {
                    popBalloon(b);
                    return;
                }
            }
            return;
        }

        // 2. Clicking the Order Bubble = MANUAL Cantonese voice prompt!
        const ob = layout.orderBubble;
        if (pt.x >= ob.x - ob.w / 2 && pt.x <= ob.x + ob.w / 2 && pt.y >= ob.y - ob.h / 2 && pt.y <= ob.y + ob.h / 2) {
            speakCurrentOrderManual();
            orderPulseTimer = 0.65;
            return;
        }

        // 3. Clear button works even during topple
        const cb = layout.clearBtn;
        if (pt.x >= cb.x - cb.w / 2 && pt.x <= cb.x + cb.w / 2 && pt.y >= cb.y - cb.h / 2 && pt.y <= cb.y + cb.h / 2) {
            clearAllConeItems(false);
            return;
        }

        if (phase !== 'IDLE_BUILDING') return;

        // 4. Service Bell
        const bell = layout.bell;
        if (Math.hypot(pt.x - bell.x, pt.y - (bell.y - bell.size * 0.42)) <= bell.size * 0.58) {
            ringServiceBell();
            return;
        }

        // 5. Magic Blender rinse button & glowing pitcher tap (mix & shape)
        if (mode === 'mix' || mode === 'shape') {
            const bl = layout.blender;
            if (Math.hypot(pt.x - bl.rinseX, pt.y - bl.rinseY) <= bl.rinseR + 8) {
                rinseBlender();
                return;
            }
            if (blenderResult && Math.abs(pt.x - bl.x) <= bl.w * 0.58 && pt.y >= bl.y - bl.h && pt.y <= bl.y + 8) {
                dispenseScoop(blenderResult, bl.x, bl.y - bl.h * 0.6);
                return;
            }
        }

        // 6. Drag already-perched topping off the cone
        for (let i = toppings.length - 1; i >= 0; i--) {
            const t = toppings[i];
            if (!t.perched) continue;
            const tp = getToppingDrawPos(t);
            if (Math.hypot(pt.x - tp.x, pt.y - tp.y) <= layout.scoopR * 0.9) {
                t.perched = false;
                t.dragging = true;
                t.x = pt.x; t.y = pt.y;
                dragTarget = { type: 'topping', obj: t, isNew: false };
                if (window.ClayAudio) window.ClayAudio.playTapPop();
                return;
            }
        }

        // 7. Drag any scoop on the cone (topmost first) for real physical subtraction!
        const sortedScoops = [...stackScoops].sort((a, b) => a.body.position.y - b.body.position.y);
        for (const s of sortedScoops) {
            const d = Math.hypot(pt.x - s.body.position.x, pt.y - s.body.position.y);
            if (d <= layout.scoopR * 1.08) {
                stackScoops = stackScoops.filter(x => x !== s);
                Body.setVelocity(s.body, { x: 0, y: 0 });
                Body.setAngularVelocity(s.body, 0);
                s.body.collisionFilter.mask = 0; // pass smoothly while dragged
                dragTarget = { type: 'scoop', obj: s };
                if (window.ClayAudio) window.ClayAudio.playTapPop();
                return;
            }
        }

        // 8. Grab new Shape Cookie or Chili from tray (real 1:1 drag!)
        if (mode === 'shape') {
            for (const slot of layout.toppingSlots) {
                if (Math.hypot(pt.x - slot.x, pt.y - slot.y) <= slot.r + 10) {
                    const tObj = {
                        id: Math.random().toString(36).slice(2, 9),
                        shape: slot.shape,
                        x: pt.x, y: pt.y,
                        perched: false,
                        dragging: true,
                        flying: false,
                        offsetX: 0,
                        offsetAngle: slot.shape === 'chili' ? 0.35 : (Math.random() - 0.5) * 0.14
                    };
                    toppings.push(tObj);
                    dragTarget = { type: 'topping', obj: tObj, isNew: true };
                    if (window.ClayAudio) window.ClayAudio.playTapPop();
                    return;
                }
            }
        }

        // 9. Scoop Dispensers / Syrup Buttons
        for (const d of layout.dispensers) {
            if (Math.hypot(pt.x - d.x, pt.y - d.y) <= d.r + 8) {
                if (d.isSyrup) {
                    addBlenderDrop(d.flavor);
                } else if (d.isMixedOutput) {
                    if (blenderResult) dispenseScoop(blenderResult, d.x, d.y);
                    else {
                        showMixHintTimer = 2.6;
                        if (window.ClayAudio) window.ClayAudio.playTummyRumble();
                        showToast('🧪 先溝 2 種顏色！', 1300);
                    }
                } else if (d.isDualPrimary) {
                    // In 'shape' mode: tap primary to feed blender if blender has 1 drop or order needs mix; otherwise dispense scoop directly!
                    const needsMix = MIXED_IDS.includes(currentOrder.flavor);
                    if (needsMix || blenderDrops.length === 1) {
                        addBlenderDrop(d.flavor);
                    } else {
                        dispenseScoop(d.flavor, d.x, d.y);
                    }
                } else {
                    dispenseScoop(d.flavor, d.x, d.y);
                }
                return;
            }
        }
    });

    canvas.addEventListener('pointermove', (e) => {
        const pt = getCanvasPoint(e);
        pointerPos = pt;
        if (!dragTarget) return;
        if (dragTarget.type === 'scoop') {
            Body.setPosition(dragTarget.obj.body, { x: pt.x, y: pt.y });
            Body.setVelocity(dragTarget.obj.body, { x: 0, y: 0 });
        } else if (dragTarget.type === 'topping') {
            dragTarget.obj.x = pt.x;
            dragTarget.obj.y = pt.y;
        }
    });

    function handlePointerEnd(e) {
        if (!dragTarget) return;
        const pt = e ? getCanvasPoint(e) : pointerPos;
        const dtg = dragTarget;
        dragTarget = null;

        if (dtg.type === 'scoop') {
            const s = dtg.obj;
            const nearCone = Math.abs(pt.x - layout.cone.x) < layout.scoopR * 2.2 && pt.y < layout.counterY + 20 && !towerToppled;
            if (nearCone) {
                s.body.collisionFilter.mask = 0x0001 | 0x0002;
                Body.setVelocity(s.body, { x: 0, y: 1.0 });
                s.squash = 0.25;
                stackScoops.push(s);
                if (window.ClayAudio) window.ClayAudio.playScoopPlop(stackScoops.length - 1);
            } else {
                // Toss playfully toward Munch/Trash bowl & remove!
                s.tossed = true;
                s.tossStart = { x: s.body.position.x, y: s.body.position.y };
                s.tossT = 0;
                looseScoops.push(s);
                if (window.ClayAudio) window.ClayAudio.playTossWhoosh();
            }
        } else if (dtg.type === 'topping') {
            const t = dtg.obj;
            t.dragging = false;
            const overCone = Math.abs(pt.x - layout.cone.x) < layout.scoopR * 2.5 && pt.y < layout.counterY + 30;
            if (overCone && !towerToppled) {
                // Keep at most 1 cookie of non-chili type to stay clean (replacing previous cookie)
                if (t.shape !== 'chili') {
                    toppings = toppings.filter(x => x === t || x.shape === 'chili');
                }
                const top = getHighestScoop();
                const anchorX = top ? top.body.position.x : layout.cone.x;
                t.perched = true;
                t.offsetX = Math.max(-layout.scoopR * 0.6, Math.min(layout.scoopR * 0.6, pt.x - anchorX));
                t.x = anchorX + t.offsetX;
                if (window.ClayAudio) window.ClayAudio.playCookieClink();
                spawnSparkles(pt.x, pt.y, '#FDE047', 6);
            } else {
                // Remove tossed topping cleanly
                toppings = toppings.filter(x => x !== t);
                if (window.ClayAudio) window.ClayAudio.playTossWhoosh();
            }
        }
    }

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    // ==================== FIXED-STEP SIMULATION ====================
    let lastTime = performance.now();
    let accum = 0;
    let elapsed = 0;

    function stepPhysics(dtSec) {
        elapsed += dtSec;

        // Smooth customer slide-in & bounce
        customerSlideX += (0 - customerSlideX) * Math.min(1, dtSec * 8);
        customerSquash = Math.max(0, customerSquash - dtSec * 1.4);
        bellPressAnim = Math.max(0, bellPressAnim - dtSec * 4.5);
        blenderWhirTimer = Math.max(0, blenderWhirTimer - dtSec);
        showMixHintTimer = Math.max(0, showMixHintTimer - dtSec);
        orderPulseTimer = Math.max(0, orderPulseTimer - dtSec);
        extraPulseTimer = Math.max(0, extraPulseTimer - dtSec);

        // Apply gentle centering spring to valid cone stack (<= 5 scoops)
        if (!towerToppled) {
            stackScoops.forEach(s => {
                const dx = layout.cone.x - s.body.position.x;
                const fx = dx * 0.00022 * s.body.mass - s.body.velocity.x * 0.0018 * s.body.mass;
                Body.applyForce(s.body, s.body.position, { x: fx, y: 0 });
                Body.setAngularVelocity(s.body, s.body.angularVelocity * 0.80 - s.body.angle * 0.16);
                s.squash = Math.max(0, s.squash - dtSec * 2.4);
                if (s.fromAnim) {
                    s.fromAnim.t += dtSec * 5;
                    if (s.fromAnim.t >= 1) s.fromAnim = null;
                }
            });
        }

        // Apply buoyant upward lift to active celebration balloons
        if (phase === 'PARTY_BALLOONS') {
            balloons.forEach(b => {
                if (b.popped) return;
                Body.applyForce(b.body, b.body.position, {
                    x: Math.sin(elapsed * 2.2 + b.wobble) * 0.00025 * b.body.mass,
                    y: -0.0020 * b.body.mass
                });
                if (b.body.position.y < layout.headerH + b.r + 18) {
                    Body.setVelocity(b.body, { x: b.body.velocity.x, y: Math.abs(b.body.velocity.y) * 0.6 + 0.8 });
                }
            });
            partyTimer -= dtSec;
            if (partyTimer <= 0) {
                balloons.forEach(b => { if (!b.popped) World.remove(world, b.body); });
                balloons = [];
                generateNewOrder();
            }
        }

        // Advance Matter.js world
        Engine.update(engine, FIXED_STEP_MS);

        // Animate tossed scoops smoothly into Munch Bowl and clean up
        for (let i = looseScoops.length - 1; i >= 0; i--) {
            const s = looseScoops[i];
            if (s.tossed) {
                s.tossT += dtSec * 3.1;
                if (s.tossT >= 1) {
                    World.remove(world, s.body);
                    spawnSparkles(layout.bowl.x, layout.bowl.y - 8, FLAVORS[s.flavor].dot, 6);
                    looseScoops.splice(i, 1);
                } else {
                    const p = s.tossT;
                    const x = s.tossStart.x + (layout.bowl.x - s.tossStart.x) * p;
                    const y = s.tossStart.y + (layout.bowl.y - s.tossStart.y) * p - Math.sin(p * Math.PI) * 110;
                    Body.setPosition(s.body, { x, y });
                    Body.setAngle(s.body, p * 5);
                }
            } else if (s.body.position.y > vh + 120 || s.body.position.x < -160 || s.body.position.x > vw + 160) {
                World.remove(world, s.body);
                looseScoops.splice(i, 1);
            }
        }

        // Animate flying toppings (chili blast / toppled cookies)
        for (let i = toppings.length - 1; i >= 0; i--) {
            const t = toppings[i];
            if (t.flying) {
                t.x += t.vx * 60 * dtSec;
                t.y += t.vy * 60 * dtSec;
                t.vy += 0.45 * 60 * dtSec;
                t.rot = (t.rot || 0) + (t.vr || 4) * dtSec;
                if (t.y > vh + 120 || t.y < -180 || t.x < -160 || t.x > vw + 160) {
                    toppings.splice(i, 1);
                }
            }
        }

        // Reactions & Timers
        if (phase === 'TOWER_TOPPLE') {
            toppleResetTimer -= dtSec;
            if (toppleResetTimer <= 0) {
                clearAllConeItems(true);
            }
        } else if (phase.startsWith('REACT_')) {
            if (phase === 'REACT_CHILI' && Math.random() < 0.35) {
                const cx = layout.customer.x + customerSlideX;
                const cy = layout.customer.y - layout.customer.h * 0.62;
                spawnSteamPuff(cx - layout.customer.h * 0.34, cy, -1);
                spawnSteamPuff(cx + layout.customer.h * 0.34, cy, 1);
            }
            if (phase === 'REACT_TOO_MANY' && Math.random() < 0.25) {
                const cx = layout.customer.x + customerSlideX + (Math.random() - 0.5) * layout.customer.h * 0.6;
                const cy = layout.customer.y - layout.customer.h * 0.85;
                spawnSnowflake(cx, cy);
            }
            reactionTimer -= dtSec;
            if (reactionTimer <= 0) {
                if (phase === 'REACT_HAPPY') {
                    if (stars > 0 && stars % 3 === 0) {
                        clearAllConeItems(true);
                        startPartyBalloons();
                    } else {
                        generateNewOrder();
                    }
                } else {
                    phase = 'IDLE_BUILDING';
                }
            }
        }

        // Flying stars to header jar
        for (let i = flyingStars.length - 1; i >= 0; i--) {
            const fs = flyingStars[i];
            fs.t += dtSec * 1.45;
            if (fs.t >= 1) flyingStars.splice(i, 1);
        }

        // Particles update
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= dtSec;
            if (p.life <= 0) {
                particles.splice(i, 1);
                continue;
            }
            p.x += p.vx * 60 * dtSec;
            p.y += p.vy * 60 * dtSec;
            if (p.kind === 'confetti') {
                p.vy += 0.16 * 60 * dtSec;
                p.rot += p.vr * dtSec;
            } else if (p.kind === 'steam') {
                p.r += 24 * dtSec;
            } else if (p.kind === 'dot') {
                p.vy += 0.12 * 60 * dtSec;
            }
        }
    }

    // ==================== CLAYMATION RENDERING ====================
    function drawRoundRect(x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function drawBackground() {
        const bg = images.bg_shop;
        if (bg && bg.complete && bg.naturalWidth > 0) {
            const imgRatio = bg.naturalWidth / bg.naturalHeight;
            const scrRatio = vw / vh;
            let dw = vw, dh = vh, ox = 0, oy = 0;
            if (scrRatio > imgRatio) {
                dh = vw / imgRatio;
                oy = (vh - dh) * 0.3;
            } else {
                dw = vh * imgRatio;
                ox = (vw - dw) * 0.5;
            }
            ctx.drawImage(bg, ox, oy, dw, dh);
        } else {
            ctx.fillStyle = '#E8F6EF';
            ctx.fillRect(0, 0, vw, vh);
        }
    }

    function drawCustomer() {
        const img = images[currentCustomer.sprite];
        if (!img || !img.complete || img.naturalWidth === 0) return;

        const c = layout.customer;
        const aspect = img.naturalWidth / img.naturalHeight;
        const ch = c.h;
        const cw = ch * aspect;

        let cx = c.x + customerSlideX;
        let cy = c.y;
        let rot = 0;
        let sx = 1, sy = 1;

        const idleBob = Math.sin(elapsed * 2.8) * 4;
        cy += idleBob;

        if (phase === 'REACT_HAPPY') {
            cy -= Math.abs(Math.sin(elapsed * 14)) * 22;
            rot = Math.sin(elapsed * 10) * 0.08;
        } else if (phase === 'REACT_CHILI') {
            cx += Math.sin(elapsed * 42) * 7;
            cy -= Math.abs(Math.sin(elapsed * 18)) * 10;
            rot = Math.sin(elapsed * 26) * 0.1;
        } else if (phase === 'REACT_TOO_MANY') {
            cx += Math.sin(elapsed * 55) * 5;
        } else if (phase === 'REACT_WRONG_COLOR' || phase === 'REACT_WRONG_SHAPE') {
            rot = Math.sin(elapsed * 8) * 0.12;
        } else if (phase === 'REACT_EMPTY' || phase === 'REACT_TOO_FEW') {
            cy += Math.sin(elapsed * 6) * 5;
            rot = 0.05;
        } else if (phase === 'TOWER_TOPPLE') {
            cy -= Math.abs(Math.sin(elapsed * 12)) * 12;
            rot = Math.sin(elapsed * 14) * 0.08;
        }

        if (customerSquash > 0) {
            const wv = Math.sin(customerSquash * Math.PI * 3) * customerSquash * 0.5;
            sx = 1 + wv;
            sy = 1 - wv;
        }

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.scale(sx, sy);

        // Soft studio shadow behind clay figure
        ctx.save();
        ctx.fillStyle = 'rgba(74, 55, 40, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, -10, cw * 0.36, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (phase === 'REACT_CHILI' || phase === 'REACT_TOO_MANY') {
            if (!window.__clayCharFxCanvas) window.__clayCharFxCanvas = document.createElement('canvas');
            const fx = window.__clayCharFxCanvas;
            const fw = Math.max(1, Math.ceil(cw));
            const fh = Math.max(1, Math.ceil(ch));
            if (fx.width !== fw) fx.width = fw;
            if (fx.height !== fh) fx.height = fh;
            const fctx = fx.getContext('2d');
            fctx.clearRect(0, 0, fw, fh);
            fctx.globalCompositeOperation = 'source-over';
            fctx.drawImage(img, 0, 0, fw, fh);
            fctx.globalCompositeOperation = 'source-atop';
            fctx.fillStyle = phase === 'REACT_CHILI'
                ? `rgba(239, 68, 68, ${0.30 + Math.sin(elapsed * 24) * 0.12})`
                : 'rgba(56, 189, 248, 0.30)';
            fctx.fillRect(0, 0, fw, fh);
            fctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(fx, -cw / 2, -ch, cw, ch);
        } else {
            ctx.drawImage(img, -cw / 2, -ch, cw, ch);
        }
        ctx.restore();

        // Reaction emoji badge above head
        let badge = '';
        if (phase === 'REACT_HAPPY') badge = '😍';
        else if (phase === 'REACT_CHILI') badge = '🥵';
        else if (phase === 'REACT_TOO_MANY') badge = '🥶';
        else if (phase === 'REACT_EMPTY') badge = '❓';
        else if (phase === 'REACT_TOO_FEW') badge = '🥺';
        else if (phase === 'REACT_WRONG_COLOR') badge = '🤔';
        else if (phase === 'REACT_WRONG_SHAPE') badge = '🍪?';
        else if (phase === 'TOWER_TOPPLE') badge = '😆';

        if (badge) {
            ctx.save();
            ctx.font = `${layout.isPortrait ? 38 : 50}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const pop = 1 + Math.sin(elapsed * 14) * 0.1;
            ctx.translate(cx, cy - ch - 22);
            ctx.scale(pop, pop);
            ctx.fillText(badge, 0, 0);
            ctx.restore();
        }
    }

    function drawOrderBubble() {
        const ob = layout.orderBubble;
        const pulse = orderPulseTimer > 0 ? (1 + Math.sin(elapsed * 16) * 0.06) : 1;

        ctx.save();
        ctx.translate(ob.x, ob.y);
        ctx.scale(pulse, pulse);

        // Soft shadow
        ctx.fillStyle = 'rgba(74, 55, 40, 0.16)';
        drawRoundRect(-ob.w / 2 + 3, -ob.h / 2 + 7, ob.w, ob.h, 28);
        ctx.fill();

        // Bubble tail pointing left toward customer
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.moveTo(-ob.w / 2 + 6, 8);
        ctx.lineTo(-ob.w / 2 - 22, 22);
        ctx.lineTo(-ob.w / 2 + 8, 28);
        ctx.closePath();
        ctx.fill();

        // Main plump white bubble
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = orderPulseTimer > 0 ? '#F59E0B' : '#FDE68A';
        ctx.lineWidth = orderPulseTimer > 0 ? 6 : 4;
        drawRoundRect(-ob.w / 2, -ob.h / 2, ob.w, ob.h, 28);
        ctx.fill();
        ctx.stroke();

        // Tiny voice hint speaker icon in top-right corner
        ctx.font = `${layout.isPortrait ? 14 : 16}px sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.globalAlpha = 0.72;
        ctx.fillText('🔊', ob.w / 2 - 12, -ob.h / 2 + 9);
        ctx.globalAlpha = 1;

        // Chunky number badge on left side of bubble
        const fl = FLAVORS[currentOrder.flavor];
        const hasShape = Boolean(currentOrder.shape);
        const numX = -ob.w / 2 + (layout.isPortrait ? 34 : 44);
        ctx.fillStyle = fl.dot;
        ctx.beginPath();
        ctx.arc(numX, 0, layout.isPortrait ? 22 : 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${layout.isPortrait ? 28 : 36}px Fredoka, "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(currentOrder.count), numX, 2);

        // Actual miniature clay scoops stacked vertically (pure visual subitizing!)
        const scoopImg = images[fl.sprite];
        const stackAreaX = hasShape ? -4 : (ob.w * 0.16);
        const miniW = layout.isPortrait ? 36 : (currentOrder.count >= 4 ? 38 : 44);
        const miniH = miniW * 0.83;
        const step = currentOrder.count >= 5 ? 12 : (currentOrder.count === 4 ? 15 : 19);
        const startY = ((currentOrder.count - 1) * step) / 2 + 12;

        if (scoopImg && scoopImg.complete) {
            for (let i = 0; i < currentOrder.count; i++) {
                const sy = startY - i * step;
                const filled = (stackScoops.filter(s => s.flavor === currentOrder.flavor).length > i);
                ctx.save();
                ctx.globalAlpha = filled ? 1.0 : 0.92;
                ctx.drawImage(scoopImg, stackAreaX - miniW / 2, sy - miniH / 2 - 4, miniW, miniH);
                if (filled) {
                    ctx.fillStyle = '#10B981';
                    ctx.beginPath();
                    ctx.arc(stackAreaX + miniW * 0.56, sy - miniH * 0.14, 7, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        }

        // Shape cookie requested (shape mode)
        if (hasShape) {
            const cookieImg = images[SHAPES[currentOrder.shape].sprite];
            const cx = ob.w / 2 - (layout.isPortrait ? 38 : 52);
            ctx.fillStyle = '#FEF3C7';
            ctx.beginPath();
            ctx.arc(cx, 6, layout.isPortrait ? 26 : 33, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([5, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
            if (cookieImg && cookieImg.complete) {
                const cw = layout.isPortrait ? 38 : 48;
                const ch = cw * (cookieImg.naturalHeight / cookieImg.naturalWidth);
                ctx.drawImage(cookieImg, cx - cw / 2, 6 - ch / 2, cw, ch);
            }
        }

        ctx.restore();
    }

    function drawCounter() {
        const y = layout.counterY;
        // Soft lip shadow under counter edge
        ctx.fillStyle = 'rgba(74, 55, 40, 0.18)';
        ctx.fillRect(0, y + 18, vw, 14);

        // Counter top warm cream clay surface
        const topGrad = ctx.createLinearGradient(0, y - 4, 0, y + 26);
        topGrad.addColorStop(0, '#FFF8EE');
        topGrad.addColorStop(1, '#F3DFC6');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, y - 4, vw, 28);

        // Pastel sculpted mint-peach counter front apron
        const apronGrad = ctx.createLinearGradient(0, y + 24, 0, vh);
        apronGrad.addColorStop(0, '#FBE6CE');
        apronGrad.addColorStop(1, '#EFCEAC');
        ctx.fillStyle = apronGrad;
        ctx.fillRect(0, y + 24, vw, vh - y);

        // Subtle decorative vertical scalloped stripes on apron
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        const stripeW = layout.isPortrait ? 28 : 44;
        for (let sx = 0; sx < vw; sx += stripeW * 2) {
            ctx.fillRect(sx, y + 24, stripeW, vh - y);
        }
        ctx.restore();

        // Rounded clay ledge highlight line
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, y - 4, vw, 4);
        ctx.fillStyle = '#E6C29C';
        ctx.fillRect(0, y + 22, vw, 5);
    }

    function drawBlender() {
        if (mode !== 'mix' && mode !== 'shape') return;
        const bl = layout.blender;
        const img = images.prop_blender;
        if (!img || !img.complete) return;

        ctx.save();
        const shake = blenderWhirTimer > 0 ? Math.sin(elapsed * 58) * 5 : 0;
        const rot = blenderWhirTimer > 0 ? Math.sin(elapsed * 42) * 0.06 : 0;
        ctx.translate(bl.x + shake, bl.y);
        ctx.rotate(rot);

        // Soft glowing aura when mixed flavor is ready
        if (blenderResult) {
            ctx.save();
            const pulse = 1 + Math.sin(elapsed * 8) * 0.08;
            ctx.fillStyle = FLAVORS[blenderResult].dot;
            ctx.globalAlpha = 0.28;
            ctx.beginPath();
            ctx.ellipse(0, -bl.h * 0.56, bl.w * 0.58 * pulse, bl.h * 0.42 * pulse, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Shadow
        ctx.fillStyle = 'rgba(74, 55, 40, 0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 2, bl.w * 0.38, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw colored liquid inside the clear glass pitcher BEFORE the glass outline sheen
        const glassX = -bl.w * 0.22;
        const glassY = -bl.h * 0.72;
        const glassW = bl.w * 0.40;
        const glassH = bl.h * 0.29;
        if (blenderResult) {
            ctx.fillStyle = FLAVORS[blenderResult].dot;
            ctx.beginPath();
            drawRoundRect(glassX, glassY + 4, glassW, glassH - 2, 10);
            ctx.fill();
            // Swirl highlights
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(glassX + glassW * 0.5, glassY + glassH * 0.55, 10, elapsed * 5, elapsed * 5 + Math.PI * 1.2);
            ctx.stroke();
        } else if (blenderDrops.length === 1) {
            ctx.fillStyle = FLAVORS[blenderDrops[0]].dot;
            ctx.beginPath();
            drawRoundRect(glassX, glassY + glassH * 0.45, glassW, glassH * 0.55, 8);
            ctx.fill();
        }

        ctx.drawImage(img, -bl.w / 2, -bl.h, bl.w, bl.h);
        ctx.restore();

        // Visual recipe hint dots (shown on mix error or whenever order needs mixing in mix/shape)
        if ((showMixHintTimer > 0 || !blenderResult) && MIXED_IDS.includes(currentOrder.flavor)) {
            const recipe = FLAVORS[currentOrder.flavor].recipe;
            if (recipe) {
                const hx = layout.isPortrait ? (bl.x + bl.w * 0.5 + 62) : bl.x;
                const hy = layout.isPortrait ? (bl.y - bl.h * 0.45) : (bl.y - bl.h - 22);
                ctx.save();
                ctx.fillStyle = 'rgba(255,253,249,0.92)';
                ctx.strokeStyle = '#FDE68A';
                ctx.lineWidth = 2.5;
                drawRoundRect(hx - 48, hy - 14, 96, 28, 14);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = FLAVORS[recipe[0]].dot;
                ctx.beginPath(); ctx.arc(hx - 28, hy, 8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#4A3728';
                ctx.font = '900 14px Fredoka, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('+', hx - 14, hy + 1);
                ctx.fillStyle = FLAVORS[recipe[1]].dot;
                ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#4A3728';
                ctx.fillText('=', hx + 14, hy + 1);
                ctx.fillStyle = FLAVORS[currentOrder.flavor].dot;
                ctx.beginPath(); ctx.arc(hx + 29, hy, 9, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        }

        // Cute rinse mini-button (only visible if blender has drops)
        if (blenderDrops.length > 0 || blenderResult) {
            ctx.save();
            ctx.fillStyle = '#FFFDF9';
            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(bl.rinseX, bl.rinseY, bl.rinseR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = `${layout.isPortrait ? 16 : 19}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔄', bl.rinseX, bl.rinseY + 1);
            ctx.restore();
        }
    }

    function drawConeAndStand() {
        const cn = layout.cone;
        const standY = layout.counterY + 2;

        // Cute clay cone holder stand
        ctx.save();
        ctx.fillStyle = 'rgba(74, 55, 40, 0.18)';
        ctx.beginPath();
        ctx.ellipse(cn.x, standY + 4, cn.w * 0.56, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FBCFE8';
        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cn.x, standY - 2, cn.w * 0.48, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Waffle cone clay sprite
        const img = images.cone;
        if (img && img.complete) {
            ctx.drawImage(img, cn.x - cn.w / 2, cn.rimY, cn.w, cn.h);
        }

        // Clear mini pill button below cone
        const cb = layout.clearBtn;
        ctx.save();
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = '#FDBA74';
        ctx.lineWidth = 2.5;
        drawRoundRect(cb.x - cb.w / 2, cb.y - cb.h / 2, cb.w, cb.h, cb.h / 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9A3412';
        ctx.font = `900 ${layout.isPortrait ? 12 : 13}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧹 清空', cb.x, cb.y + 1);
        ctx.restore();
    }

    function drawSingleScoop(s, isDragged = false, isExtraHighlight = false) {
        const img = images[FLAVORS[s.flavor].sprite];
        if (!img || !img.complete) return;

        const b = s.body;
        const dispW = layout.scoopR * 2.55;
        const dispH = dispW * (img.naturalHeight / img.naturalWidth);
        let drawX = b.position.x;
        let drawY = b.position.y;
        if (s.fromAnim) {
            const p = Math.min(1, s.fromAnim.t);
            const ease = 1 - Math.pow(1 - p, 3);
            drawX = s.fromAnim.x + (drawX - s.fromAnim.x) * ease;
            drawY = s.fromAnim.y + (drawY - s.fromAnim.y) * ease;
        }

        const scBase = s.tossed ? Math.max(0.25, 1 - s.tossT * 0.65) : (isDragged ? 1.12 : 1.0);
        const sq = Math.sin(s.squash * Math.PI * 2) * s.squash * 0.45;
        const sx = scBase * (1 + sq);
        const sy = scBase * Math.max(0.62, 1 - sq);

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(b.angle);
        ctx.scale(sx, sy);

        if (isDragged) {
            ctx.shadowColor = 'rgba(74, 55, 40, 0.35)';
            ctx.shadowBlur = 14;
            ctx.shadowOffsetY = 10;
        }
        if (isExtraHighlight) {
            ctx.fillStyle = `rgba(254, 240, 138, ${0.45 + Math.sin(elapsed * 14) * 0.3})`;
            ctx.beginPath();
            ctx.arc(0, -layout.physR * 0.15, layout.scoopR * 1.15, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.drawImage(img, -dispW / 2, -dispH / 2 - layout.physR * 0.25, dispW, dispH);
        ctx.restore();
    }

    function drawToppings() {
        toppings.forEach(t => {
            const sh = SHAPES[t.shape];
            const img = images[sh.sprite];
            if (!img || !img.complete) return;
            const pos = getToppingDrawPos(t);
            const size = t.shape === 'chili' ? layout.scoopR * 1.55 : layout.scoopR * 1.38;
            const aspect = img.naturalWidth / img.naturalHeight;
            const dw = aspect >= 1 ? size : size * aspect;
            const dh = aspect >= 1 ? size / aspect : size;
            ctx.save();
            ctx.translate(pos.x, pos.y);
            ctx.rotate(pos.rot);
            if (t.dragging) {
                ctx.scale(1.16, 1.16);
                ctx.shadowColor = 'rgba(74,55,40,0.34)';
                ctx.shadowBlur = 12;
                ctx.shadowOffsetY = 8;
            }
            ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();
        });
    }

    function drawServiceBell() {
        const bell = layout.bell;
        const img = images.prop_bell;
        if (!img || !img.complete) return;

        const w = bell.size;
        const h = w * (img.naturalHeight / img.naturalWidth);
        const readyGlow = (phase === 'IDLE_BUILDING' && stackScoops.length > 0 && !towerToppled);

        ctx.save();
        ctx.translate(bell.x, bell.y);

        if (readyGlow) {
            const pulse = 1 + Math.sin(elapsed * 5.2) * 0.08;
            ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
            ctx.beginPath();
            ctx.ellipse(0, -h * 0.45, w * 0.56 * pulse, h * 0.48 * pulse, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Shadow
        ctx.fillStyle = 'rgba(74, 55, 40, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 3, w * 0.42, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        const press = Math.sin(bellPressAnim * Math.PI) * 0.16;
        ctx.scale(1 + press * 0.65, 1 - press);
        ctx.drawImage(img, -w / 2, -h, w, h);
        ctx.restore();

        // Tiny label under bell
        ctx.save();
        ctx.fillStyle = '#78350F';
        ctx.font = `900 ${layout.isPortrait ? 13 : 15}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('🔔 出餐', bell.x, bell.y + 22);
        ctx.restore();
    }

    function drawMunchBowl() {
        const b = layout.bowl;
        ctx.save();
        ctx.translate(b.x, b.y);
        // Cute clay recycle/munch bowl
        ctx.fillStyle = 'rgba(74,55,40,0.16)';
        ctx.beginPath(); ctx.ellipse(0, 14, b.r * 0.9, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FED7AA';
        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.78, 0, Math.PI, false);
        ctx.lineTo(-b.r * 0.85, -8);
        ctx.lineTo(b.r * 0.85, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.ellipse(0, -8, b.r * 0.85, b.r * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9A3412';
        ctx.font = `900 ${layout.isPortrait ? 12 : 14}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('丟走', 0, 12);
        ctx.restore();
    }

    function drawDispensersAndTray() {
        // Scoop / syrup dispenser buttons
        layout.dispensers.forEach(d => {
            ctx.save();
            ctx.translate(d.x, d.y);

            const isMixed = Boolean(d.isMixedOutput);
            const activeFlavor = isMixed ? blenderResult : d.flavor;
            const disabled = isMixed && !blenderResult;

            // 3D clay bottom lip
            ctx.fillStyle = disabled ? '#CBD5E1' : (activeFlavor ? FLAVORS[activeFlavor].hex : '#CBD5E1');
            ctx.beginPath();
            ctx.arc(0, 6, d.r, 0, Math.PI * 2);
            ctx.fill();

            // Button top face
            ctx.fillStyle = disabled ? '#F1F5F9' : '#FFFDF9';
            ctx.strokeStyle = isMixed && blenderResult ? '#F59E0B' : '#FFFDF9';
            ctx.lineWidth = isMixed && blenderResult ? 4 : 3;
            ctx.beginPath();
            ctx.arc(0, 0, d.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (activeFlavor) {
                const fl = FLAVORS[activeFlavor];
                if (d.isSyrup) {
                    // Big glossy clay paint droplet for blender syrup
                    ctx.fillStyle = fl.dot;
                    ctx.beginPath();
                    ctx.arc(0, 4, d.r * 0.52, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.moveTo(0, -d.r * 0.62);
                    ctx.lineTo(-d.r * 0.42, 0);
                    ctx.lineTo(d.r * 0.42, 0);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.55)';
                    ctx.beginPath();
                    ctx.arc(-d.r * 0.16, 0, d.r * 0.14, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    const img = images[fl.sprite];
                    if (img && img.complete) {
                        const iw = d.r * 1.48;
                        const ih = iw * (img.naturalHeight / img.naturalWidth);
                        ctx.drawImage(img, -iw / 2, -ih / 2 - 2, iw, ih);
                    }
                }
            } else {
                // Waiting mixed slot icon
                ctx.font = `${Math.round(d.r * 0.72)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🧪', 0, 2);
            }

            // Small color label
            ctx.fillStyle = disabled ? '#64748B' : '#4A3728';
            ctx.font = `900 ${layout.isPortrait ? 11 : 13}px "Noto Sans TC", sans-serif`;
            ctx.textAlign = 'center';
            const lbl = disabled ? '未溝色' : (activeFlavor ? FLAVORS[activeFlavor].short : '');
            ctx.fillText(lbl, 0, d.r + 18);
            ctx.restore();
        });

        // Shape cookie + chili tray
        if (mode === 'shape' && layout.toppingSlots.length > 0) {
            const first = layout.toppingSlots[0];
            const last = layout.toppingSlots[layout.toppingSlots.length - 1];
            const padX = first.r + 10;
            const padY = first.r + 10;
            ctx.save();
            ctx.fillStyle = 'rgba(255, 253, 249, 0.78)';
            ctx.strokeStyle = '#FFFDF9';
            ctx.lineWidth = 3;
            drawRoundRect(first.x - padX, first.y - padY, (last.x - first.x) + padX * 2, padY * 2, 24);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            layout.toppingSlots.forEach(slot => {
                const sh = SHAPES[slot.shape];
                const img = images[sh.sprite];
                ctx.save();
                ctx.translate(slot.x, slot.y);
                ctx.fillStyle = slot.shape === 'chili' ? '#FEE2E2' : '#FEF9C3';
                ctx.beginPath();
                ctx.arc(0, 0, slot.r * 0.96, 0, Math.PI * 2);
                ctx.fill();
                if (img && img.complete) {
                    const sz = slot.shape === 'chili' ? slot.r * 1.48 : slot.r * 1.38;
                    const asp = img.naturalWidth / img.naturalHeight;
                    const dw = asp >= 1 ? sz : sz * asp;
                    const dh = asp >= 1 ? sz / asp : sz;
                    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
                }
                ctx.restore();
            });
        }
    }

    function drawBalloons() {
        if (phase !== 'PARTY_BALLOONS') return;
        balloons.forEach(b => {
            if (b.popped) return;
            const p = b.body.position;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.sin(elapsed * 2.5 + b.wobble) * 0.08);
            // String
            ctx.strokeStyle = 'rgba(255,255,255,0.9)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, b.r * 0.98);
            ctx.quadraticCurveTo(8, b.r * 1.35, -4, b.r * 1.75);
            ctx.stroke();
            // Knot
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.moveTo(-6, b.r * 0.98); ctx.lineTo(6, b.r * 0.98); ctx.lineTo(0, b.r * 0.85);
            ctx.closePath(); ctx.fill();
            // Plump clay balloon
            ctx.beginPath();
            ctx.ellipse(0, 0, b.r * 0.92, b.r, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFDF9';
            ctx.lineWidth = 4;
            ctx.stroke();
            // Shine
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.beginPath();
            ctx.ellipse(-b.r * 0.3, -b.r * 0.34, b.r * 0.22, b.r * 0.32, -0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    function drawParticlesAndFlyingStars() {
        particles.forEach(p => {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            if (p.kind === 'dot') {
                ctx.fillStyle = p.color;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            } else if (p.kind === 'confetti') {
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            } else if (p.kind === 'steam') {
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            } else if (p.kind === 'snow') {
                ctx.font = `${Math.round(p.r * 2.1)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('❄️', p.x, p.y);
            }
            ctx.restore();
        });

        flyingStars.forEach(fs => {
            const p = Math.min(1, fs.t);
            const ease = 1 - Math.pow(1 - p, 2);
            const x = fs.x + (fs.tx - fs.x) * ease;
            const y = fs.y + (fs.ty - fs.y) * ease - Math.sin(p * Math.PI) * 90;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(p * Math.PI * 4);
            ctx.font = `${Math.round(38 - p * 12)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⭐', 0, 0);
            ctx.restore();
        });
    }

    function render() {
        drawBackground();
        drawCustomer();
        drawOrderBubble();
        drawCounter();
        drawBlender();
        drawServiceBell();
        drawConeAndStand();
        drawMunchBowl();
        drawDispensersAndTray();

        // Draw stacked scoops from bottom to top so skirts nest cleanly!
        const ordered = [...stackScoops].sort((a, b) => b.body.position.y - a.body.position.y);
        const extraStartIdx = (extraPulseTimer > 0 && ordered.length > currentOrder.count) ? currentOrder.count : 999;
        ordered.forEach((s, i) => drawSingleScoop(s, false, i >= extraStartIdx));

        // Loose / toppled / tossed scoops
        looseScoops.forEach(s => drawSingleScoop(s, false, false));

        // Perched / flying toppings
        drawToppings();

        // Active dragged scoop ALWAYS on top
        if (dragTarget && dragTarget.type === 'scoop') {
            drawSingleScoop(dragTarget.obj, true, false);
        }

        drawParticlesAndFlyingStars();
        drawBalloons();
    }

    function loop(now) {
        const dtMs = Math.min(50, Math.max(0, now - lastTime));
        lastTime = now;
        accum += dtMs;
        while (accum >= FIXED_STEP_MS) {
            stepPhysics(FIXED_STEP_MS / 1000);
            accum -= FIXED_STEP_MS;
        }
        render();
        requestAnimationFrame(loop);
    }

    // ==================== BOOT & TESTABLE PUBLIC API ====================
    window.addEventListener('resize', resize);
    resize();
    syncHeaderUI();
    generateNewOrder();
    requestAnimationFrame(loop);

    window.clayShop = {
        setMode,
        speakCurrentOrderManual,
        toggleSfxUI: () => {
            if (window.ClayAudio) window.ClayAudio.toggleSfx();
            syncHeaderUI();
        },
        clearCone: () => clearAllConeItems(false),
        getState: () => ({
            mode,
            phase,
            stars,
            roundIndex,
            customer: currentCustomer.id,
            scoopCount: stackScoops.length,
            looseCount: looseScoops.length,
            scoopFlavors: stackScoops.map(s => s.flavor),
            perchedToppings: toppings.filter(t => t.perched).map(t => t.shape),
            towerToppled,
            blenderDrops: [...blenderDrops],
            blenderResult,
            balloonCount: balloons.filter(b => !b.popped).length,
            poppedBalloons,
            assetsReady: loadedAssets === totalAssets,
            loadedAssets,
            totalAssets
        }),
        getOrder: () => ({ ...currentOrder }),
        getLayout: () => JSON.parse(JSON.stringify(layout)),
        getBodiesInfo: () => ({
            scoops: stackScoops.map(s => ({ id: s.id, flavor: s.flavor, x: Math.round(s.body.position.x), y: Math.round(s.body.position.y) })),
            toppings: toppings.filter(t => t.perched).map(t => ({ shape: t.shape, ...getToppingDrawPos(t) })),
            balloons: balloons.filter(b => !b.popped).map(b => ({ x: Math.round(b.body.position.x), y: Math.round(b.body.position.y), r: b.r }))
        }),
        getAssetStatus: () => ({
            total: totalAssets,
            loaded: loadedAssets,
            broken: Object.entries(images).filter(([, im]) => !(im.complete && im.naturalWidth > 0)).map(([k]) => k)
        })
    };
})();
