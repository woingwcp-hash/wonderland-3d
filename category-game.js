/********************************************************************
 * [FILE: category-game.js - PART 1 OF 2 (上半部)]
 * 3D 雙區語義分類擴充引擎：支援「水果 / 交通工具 / 動物 / 日常用品」自由配對
 ********************************************************************/
(function initWonderlandMultiCategorySorting() {
    if (window.__wonderlandCategorySortingV3) return;
    window.__wonderlandCategorySortingV3 = true;

    // ==================== 1. 四大語義類別定義（日後加新類別只需喺度加一行！） ====================
    const CATEGORY_META = {
        fruit: {
            id: 'fruit',
            title: '水果',
            icon: '🧺',
            bannerText: '🧺 水果',
            bannerBg: '#E11D48',
            ringHex: 0xFB7185,
            hintCue: '甜甜哋、洗乾淨食得㗎',
            zoneName: '水果籃'
        },
        vehicle: {
            id: 'vehicle',
            title: '交通工具',
            icon: '🚏',
            bannerText: '🚏 交通工具',
            bannerBg: '#0284C7',
            ringHex: 0x38BDF8,
            hintCue: '載我哋出街去唔同地方㗎',
            zoneName: '交通工具車場'
        },
        animal: {
            id: 'animal',
            title: '動物',
            icon: '🐾',
            bannerText: '🐾 動物',
            bannerBg: '#16A34A',
            ringHex: 0x4ADE80,
            hintCue: '有生命、識郁同識叫㗎',
            zoneName: '動物小農莊'
        },
        daily: {
            id: 'daily',
            title: '日常用品',
            icon: '🪥',
            bannerText: '🪥 日常用品',
            bannerBg: '#7C3AED',
            ringHex: 0xA78BFA,
            hintCue: '我哋屋企同返學日日都會用㗎',
            zoneName: '日常用品箱'
        }
    };

    // 頂部一鍵切換嘅 5 大訓練組合
    const CATEGORY_PRESETS = [
        { id: 'fruit_vehicle', label: '🍎🚌 水果 vs 交通', left: 'fruit',   right: 'vehicle' },
        { id: 'animal_daily',  label: '🐶🪥 動物 vs 用品', left: 'animal',  right: 'daily' },
        { id: 'fruit_animal',  label: '🍎🐶 水果 vs 動物', left: 'fruit',   right: 'animal' },
        { id: 'vehicle_daily', label: '🚌🪥 交通 vs 用品', left: 'vehicle', right: 'daily' },
        { id: 'random_mix',    label: '🎲 四類綜合挑戰',   left: null,      right: null }
    ];

    // ==================== 2. 40 款香港 K2 常用詞彙庫 ====================
    const CAT_DB = {
        // --- A. 水果 (10款) ---
        apple:      { id: 'apple',      name: '蘋果',     cat: 'fruit',   msg: '「蘋果」紅卜卜爽甜好味，係水果！' },
        banana:     { id: 'banana',     name: '香蕉',     cat: 'fruit',   msg: '「香蕉」剝開皮就食得，係水果！' },
        orange:     { id: 'orange',     name: '橙',       cat: 'fruit',   msg: '「橙」酸酸甜甜多汁，係水果！' },
        watermelon: { id: 'watermelon', name: '西瓜',     cat: 'fruit',   msg: '「西瓜」多汁又解渴，係水果！' },
        strawberry: { id: 'strawberry', name: '士多啤梨', cat: 'fruit',   msg: '「士多啤梨」香甜好味，係水果！' },
        grapes:     { id: 'grapes',     name: '提子',     cat: 'fruit',   msg: '「提子」一粒粒甜甜哋，係水果！' },
        mango:      { id: 'mango',      name: '芒果',     cat: 'fruit',   msg: '「芒果」黃澄澄好香甜，係水果！' },
        pear:       { id: 'pear',       name: '梨',       cat: 'fruit',   msg: '「梨」清甜又多汁，係水果！' },
        pineapple:  { id: 'pineapple',  name: '菠蘿',     cat: 'fruit',   msg: '「菠蘿」酸甜開胃，係水果！' },
        kiwi:       { id: 'kiwi',       name: '奇異果',   cat: 'fruit',   msg: '「奇異果」切開綠油油，係水果！' },

        // --- B. 交通工具 (10款) ---
        bus:        { id: 'bus',        name: '雙層巴士', cat: 'vehicle', msg: '「雙層巴士」載好多人出街，係交通工具！' },
        taxi:       { id: 'taxi',       name: '的士',     cat: 'vehicle', msg: '紅色「的士」喺馬路載客，係交通工具！' },
        minibus:    { id: 'minibus',    name: '小巴',     cat: 'vehicle', msg: '「小巴」載我哋去唔同地方，係交通工具！' },
        airplane:   { id: 'airplane',   name: '飛機',     cat: 'vehicle', msg: '「飛機」喺天空飛去旅行，係交通工具！' },
        mtr:        { id: 'mtr',        name: '港鐵',     cat: 'vehicle', msg: '「港鐵」喺路軌飛快行駛，係交通工具！' },
        bicycle:    { id: 'bicycle',    name: '單車',     cat: 'vehicle', msg: '「單車」踩去公園玩，係交通工具！' },
        firetruck:  { id: 'firetruck',  name: '消防車',   cat: 'vehicle', msg: '「消防車」載消防員救火，係交通工具！' },
        ambulance:  { id: 'ambulance',  name: '救護車',   cat: 'vehicle', msg: '「救護車」載病人去醫院，係交通工具！' },
        ferry:      { id: 'ferry',      name: '渡輪',     cat: 'vehicle', msg: '「渡輪」喺海面載人過海，係交通工具！' },
        tram:       { id: 'tram',       name: '電車',     cat: 'vehicle', msg: '叮叮「電車」喺馬路行駛，係交通工具！' },

        // --- C. 動物 (10款) ---
        dog:        { id: 'dog',        name: '小狗',     cat: 'animal',  msg: '「小狗」識汪汪叫同搖尾巴，係動物！' },
        cat:        { id: 'cat',        name: '小貓',     cat: 'animal',  msg: '「小貓」識喵喵叫好精靈，係動物！' },
        rabbit:     { id: 'rabbit',     name: '白兔',     cat: 'animal',  msg: '「白兔」有長耳朵識跳跳紮，係動物！' },
        elephant:   { id: 'elephant',   name: '大象',     cat: 'animal',  msg: '「大象」有長長鼻哥，係動物！' },
        lion:       { id: 'lion',       name: '獅子',     cat: 'animal',  msg: '「獅子」有威風鬃毛，係動物！' },
        panda:      { id: 'panda',      name: '熊貓',     cat: 'animal',  msg: '黑白「熊貓」最鍾意食竹葉，係動物！' },
        giraffe:    { id: 'giraffe',    name: '長頸鹿',   cat: 'animal',  msg: '「長頸鹿」條頸長長食樹葉，係動物！' },
        pig:        { id: 'pig',        name: '豬仔',     cat: 'animal',  msg: '粉紅「豬仔」有圓圓豬鼻，係動物！' },
        duck:       { id: 'duck',       name: '鴨仔',     cat: 'animal',  msg: '黃色「鴨仔」識喺水度游，係動物！' },
        frog:       { id: 'frog',       name: '青蛙',     cat: 'animal',  msg: '綠色「青蛙」識呱呱叫同跳高，係動物！' },

        // --- D. 日常用品 (10款) ---
        toothbrush: { id: 'toothbrush', name: '牙刷',     cat: 'daily',   msg: '「牙刷」幫我哋刷乾淨棚牙，係日常用品！' },
        cup:        { id: 'cup',        name: '水杯',     cat: 'daily',   msg: '「水杯」用嚟裝水飲，係日常用品！' },
        towel:      { id: 'towel',      name: '毛巾',     cat: 'daily',   msg: '「毛巾」用嚟洗面抹手，係日常用品！' },
        umbrella:   { id: 'umbrella',   name: '雨遮',     cat: 'daily',   msg: '落雨擔住把「雨遮」唔怕濕，係日常用品！' },
        schoolbag:  { id: 'schoolbag',  name: '書包',     cat: 'daily',   msg: '揹住「書包」返幼稚園，係日常用品！' },
        slippers:   { id: 'slippers',   name: '拖鞋',     cat: 'daily',   msg: '喺屋企著住對「拖鞋」，係日常用品！' },
        spoon:      { id: 'spoon',      name: '匙羹',     cat: 'daily',   msg: '用「匙羹」食飯同飲湯，係日常用品！' },
        comb:       { id: 'comb',       name: '梳',       cat: 'daily',   msg: '用把「梳」梳整齊頭髮，係日常用品！' },
        tissue:     { id: 'tissue',     name: '紙巾',     cat: 'daily',   msg: '用「紙巾」抹嘴抹手好乾淨，係日常用品！' },
        pillow:     { id: 'pillow',     name: '枕頭',     cat: 'daily',   msg: '瞓覺墊住軟綿綿「枕頭」，係日常用品！' }
    };

    const categorySortGroup = new THREE.Group();
    window.categorySortGroup = categorySortGroup;

    const sortState = {
        built: false,
        presetId: 'fruit_vehicle',
        difficulty: 'all4', // 'all4' = 每題4件全分類 | 'one' = 每題單件指定分類
        qIndex: 0,
        totalQuestions: 10,
        questionPlan: [],
        leftCat: 'fruit',
        rightCat: 'vehicle',
        targetSingleCat: null,
        hadHintThisQ: false,
        independentCount: 0,
        scaffoldedCount: 0,
        roundDone: false,
        quizFinished: false,
        zones: {},
        items: [],
        draggingItem: null,
        selectedItem: null,
        hoveredZone: null,
        dragShadowRing: null,
        pointerStart: { x: 0, y: 0 },
        movedPx: 0,
        heroMesh: null,
        heroJumpTimer: 0,
        dynamicGroup: null
    };
    window.catSortState = sortState;

    const _catDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);
    const _catHitPt = new THREE.Vector3();
    let catAutoPromptTimer = null;

    function clearCatAutoPrompt() {
        if (catAutoPromptTimer) {
            clearTimeout(catAutoPromptTimer);
            catAutoPromptTimer = null;
        }
    }

    function scheduleCatAutoPrompt() {
        clearCatAutoPrompt();
        if (gameState.inLobby || gameState.mode !== 'categorysort' || !gameState.settings.autoPrompt || sortState.roundDone || sortState.quizFinished) return;
        catAutoPromptTimer = setTimeout(() => {
            if (gameState.inLobby || gameState.mode !== 'categorysort' || sortState.roundDone || sortState.quizFinished || sortState.draggingItem) return;
            const nextUnsorted = sortState.items.find(i => !i.sorted && (!sortState.targetSingleCat || i.info.cat === sortState.targetSingleCat));
            if (nextUnsorted) {
                sortState.hadHintThisQ = true;
                nextUnsorted.targetY = 0.92;
                const z = sortState.zones[nextUnsorted.info.cat];
                if (z) z.hintTimer = 2.6;
            }
        }, 6000);
    }

    function speakCantonese(text, force = false) {
        if (typeof window.speakCantoneseSmart === 'function') {
            window.speakCantoneseSmart(text, force);
        } else if (window.voiceReadEnabled !== false && 'speechSynthesis' in window && text) {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(text);
            u.lang = 'zh-HK';
            u.rate = 0.94;
            window.speechSynthesis.speak(u);
        }
    }

    function drawRoundBox(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function makeLabelMesh(text, bgHex, textHex, width3D, height3D, fontSize = 58) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 160;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = bgHex;
        drawRoundBox(ctx, 8, 8, 496, 144, 44);
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        ctx.fillStyle = textHex;
        ctx.font = `900 ${fontSize}px "Noto Sans TC", "PingFang HK", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 256, 84);

        const tex = new THREE.CanvasTexture(canvas);
        return new THREE.Mesh(
            new THREE.PlaneGeometry(width3D, height3D),
            new THREE.MeshBasicMaterial({ map: tex, transparent: true })
        );
    }

    // 自動生成 10 題不重複均衡題庫（每題 2 件左類別 + 2 件右類別）
    function generate10QuestionPlan(presetId) {
        const preset = CATEGORY_PRESETS.find(p => p.id === presetId) || CATEGORY_PRESETS[0];
        const allCatKeys = Object.keys(CATEGORY_META);
        const byCat = {};
        allCatKeys.forEach(c => {
            byCat[c] = Object.values(CAT_DB).filter(it => it.cat === c).map(it => it.id);
        });

        const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);
        const pools = {};
        allCatKeys.forEach(c => { pools[c] = shuffle(byCat[c]); });

        const drawTwoFrom = (catKey) => {
            if (pools[catKey].length < 2) {
                pools[catKey] = [...pools[catKey], ...shuffle(byCat[catKey])];
            }
            const first = pools[catKey].shift();
            let secondIdx = pools[catKey].findIndex(x => x !== first);
            if (secondIdx === -1) secondIdx = 0;
            const second = pools[catKey].splice(secondIdx, 1)[0];
            return [first, second];
        };

        const plan = [];
        for (let i = 0; i < 10; i++) {
            let leftCat = preset.left;
            let rightCat = preset.right;
            if (!leftCat || !rightCat) {
                const pair = shuffle(allCatKeys).slice(0, 2);
                leftCat = pair[0];
                rightCat = pair[1];
            }
            const leftItems = drawTwoFrom(leftCat);
            const rightItems = drawTwoFrom(rightCat);
            plan.push({
                leftCat,
                rightCat,
                items: shuffle([...leftItems, ...rightItems])
            });
        }
        return plan;
    }

    // ==================== 3. 40 款 3D 立體模型建構器 ====================
    function build3DItemModel(id) {
        const g = new THREE.Group();
        const mat = (hex, rough = 0.35) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough });

        const addWheels = (w = 0.52, zOff = 0.38, r = 0.19) => {
            const wMat = mat(0x1E293B, 0.6);
            const hubMat = mat(0xE2E8F0, 0.3);
            [[-w, zOff], [w, zOff], [-w, -zOff], [w, -zOff]].forEach(([wx, wz]) => {
                const wheel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 16), wMat);
                wheel.rotation.x = Math.PI / 2;
                wheel.position.set(wx, r, wz);
                const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.16, 12), hubMat);
                hub.rotation.x = Math.PI / 2;
                hub.position.set(wx, r, wz);
                g.add(wheel, hub);
            });
        };

        const addLeafAndStem = (topY) => {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 10), mat(0x78350F, 0.7));
            stem.position.set(0, topY + 0.08, 0);
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat(0x16A34A, 0.4));
            leaf.scale.set(1.5, 0.35, 0.8);
            leaf.position.set(0.18, topY + 0.12, 0);
            leaf.rotation.z = -0.3;
            g.add(stem, leaf);
        };

        const addCuteEyes = (ey, ez, gap = 0.18, s = 0.09) => {
            [-gap, gap].forEach(ex => {
                const w = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 12), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
                w.position.set(ex, ey, ez);
                const p = new THREE.Mesh(new THREE.SphereGeometry(s * 0.52, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0F172A }));
                p.position.set(ex, ey, ez + s * 0.72);
                g.add(w, p);
            });
        };

        const addFourLegs = (colorHex, lx = 0.26, lz = 0.24, h = 0.3) => {
            const legMat = mat(colorHex, 0.45);
            [[-lx, lz], [lx, lz], [-lx, -lz], [lx, -lz]].forEach(([px, pz]) => {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, h, 12), legMat);
                leg.position.set(px, h / 2, pz);
                g.add(leg);
            });
        };

        switch (id) {
            // --- 水果 10 款 ---
            case 'apple': {
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 20), mat(0xEF4444, 0.25));
                body.scale.set(1.06, 0.94, 1.06); body.position.y = 0.52;
                g.add(body); addLeafAndStem(0.98); break;
            }
            case 'banana': {
                const arc = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.18, 16, 26, Math.PI * 0.82), mat(0xFACC15, 0.3));
                arc.position.set(0, 0.66, 0); arc.rotation.z = Math.PI * 1.08;
                const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mat(0x78350F));
                tip.position.set(-0.52, 0.6, 0);
                g.add(arc, tip); break;
            }
            case 'orange': {
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 20), mat(0xFB923C, 0.35));
                body.position.y = 0.54; g.add(body); addLeafAndStem(1.0); break;
            }
            case 'watermelon': {
                const rind = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.32, 24, 1, false, 0, Math.PI), mat(0x15803D, 0.4));
                rind.rotation.set(0, Math.PI / 2, Math.PI / 2); rind.position.y = 0.7;
                const flesh = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.34, 24, 1, false, 0, Math.PI), mat(0xEF4444, 0.3));
                flesh.rotation.set(0, Math.PI / 2, Math.PI / 2); flesh.position.y = 0.7;
                g.add(rind, flesh); break;
            }
            case 'strawberry': {
                const berry = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.94, 20), mat(0xF43F5E, 0.3));
                berry.rotation.x = Math.PI; berry.position.y = 0.54;
                const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.12, 0.14, 7), mat(0x16A34A, 0.4));
                cap.position.y = 1.0; g.add(berry, cap); break;
            }
            case 'grapes': {
                [[-0.22, 0.8, 0], [0.22, 0.8, 0], [0, 0.82, 0.2], [0, 0.82, -0.2], [-0.15, 0.52, 0.14], [0.15, 0.52, 0.14], [0, 0.52, -0.15], [0, 0.28, 0]].forEach(([gx, gy, gz]) => {
                    const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), mat(0x9333EA, 0.25));
                    b.position.set(gx, gy, gz); g.add(b);
                });
                addLeafAndStem(0.98); break;
            }
            case 'mango': {
                const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 18), mat(0xFBBF24, 0.3));
                m.scale.set(1.3, 0.85, 0.88); m.rotation.z = -0.28; m.position.y = 0.5;
                g.add(m); addLeafAndStem(0.9); break;
            }
            case 'pear': {
                const bot = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 18), mat(0xA3E635, 0.35));
                bot.position.y = 0.44;
                const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), mat(0xA3E635, 0.35));
                top.position.y = 0.84;
                g.add(bot, top); addLeafAndStem(1.1); break;
            }
            case 'pineapple': {
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), mat(0xF59E0B, 0.45));
                body.scale.set(0.95, 1.2, 0.95); body.position.y = 0.54;
                const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.5, 7), mat(0x16A34A, 0.4));
                crown.position.y = 1.18; g.add(body, crown); break;
            }
            case 'kiwi': {
                const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 22), mat(0x92400E, 0.65));
                outer.rotation.x = Math.PI / 3; outer.position.y = 0.54;
                const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 22), mat(0x84CC16, 0.3));
                inner.rotation.x = Math.PI / 3; inner.position.y = 0.54;
                const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 14), mat(0xFEF9C3, 0.3));
                core.rotation.x = Math.PI / 3; core.position.y = 0.54;
                g.add(outer, inner, core); break;
            }

            // --- 交通工具 10 款 ---
            case 'bus': {
                const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.02, 0.76), mat(0xD97706, 0.35)); hull.position.y = 0.66;
                const belt = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.78), mat(0xEF4444, 0.3)); belt.position.y = 0.66;
                const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.26, 0.79), mat(0xBAE6FD, 0.2)); w1.position.y = 0.94;
                const w2 = w1.clone(); w2.position.y = 0.44;
                g.add(hull, belt, w1, w2); addWheels(0.48, 0.37, 0.18); break;
            }
            case 'taxi': {
                const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.4, 0.76), mat(0xEF4444, 0.3)); base.position.y = 0.36;
                const cab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.68), mat(0xF8FAFC, 0.3)); cab.position.y = 0.72;
                const gls = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.7), mat(0x38BDF8, 0.2)); gls.position.y = 0.71;
                const top = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.16), mat(0xFEF08A, 0.2)); top.position.y = 0.94;
                g.add(base, cab, gls, top); addWheels(0.45, 0.37, 0.18); break;
            }
            case 'minibus': {
                const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.66, 0.76), mat(0xFEF3C7, 0.35)); body.position.y = 0.48;
                const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.17, 0.78), mat(0xEF4444, 0.35)); roof.position.y = 0.86;
                const win = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.25, 0.78), mat(0x7DD3FC, 0.2)); win.position.y = 0.6;
                g.add(body, roof, win); addWheels(0.44, 0.37, 0.18); break;
            }
            case 'mtr': {
                const trk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.88), mat(0x64748B, 0.6)); trk.position.y = 0.06;
                const car = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.72, 0.74), mat(0xF1F5F9, 0.3)); car.position.y = 0.46;
                const str = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.76), mat(0xE11D48, 0.3)); str.position.y = 0.32;
                const win = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.25, 0.77), mat(0x38BDF8, 0.2)); win.position.y = 0.56;
                g.add(trk, car, str, win); break;
            }
            case 'ferry': {
                const hull = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.34, 0.76), mat(0x15803D, 0.4)); hull.position.y = 0.24;
                const deck = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 0.66), mat(0xFFFBEB, 0.4)); deck.position.y = 0.58;
                const fnl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.3, 14), mat(0xD97706, 0.4)); fnl.position.y = 0.9;
                g.add(hull, deck, fnl); break;
            }
            case 'tram': {
                const body = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.08, 0.66), mat(0x15803D, 0.4)); body.position.y = 0.66;
                const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.68), mat(0xFEF08A, 0.3)); w1.position.y = 0.92;
                const w2 = w1.clone(); w2.position.y = 0.44;
                g.add(body, w1, w2); addWheels(0.3, 0.31, 0.15); break;
            }
            case 'firetruck': {
                const body = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.66, 0.76), mat(0xDC2626, 0.3)); body.position.y = 0.5;
                const lad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.3), mat(0xE2E8F0, 0.3)); lad.position.set(-0.1, 0.88, 0);
                const srn = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 12), mat(0x38BDF8, 0.2)); srn.position.set(0.5, 0.9, 0);
                g.add(body, lad, srn); addWheels(0.45, 0.37, 0.18); break;
            }
            case 'ambulance': {
                const body = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.7, 0.76), mat(0xFFFFFF, 0.3)); body.position.y = 0.52;
                const bnd = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.12, 0.78), mat(0xEF4444, 0.3)); bnd.position.y = 0.36;
                const srn = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.3), mat(0x38BDF8, 0.2)); srn.position.set(0.44, 0.92, 0);
                g.add(body, bnd, srn); addWheels(0.44, 0.37, 0.18); break;
            }
            case 'bicycle': {
                const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 12, 24), mat(0x1E293B)); w1.position.set(-0.44, 0.36, 0);
                const w2 = w1.clone(); w2.position.set(0.44, 0.36, 0);
                const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 10), mat(0x0284C7)); bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.54, 0);
                const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.2), mat(0xEA580C)); seat.position.set(-0.24, 0.72, 0);
                g.add(w1, w2, bar, seat); break;
            }
            case 'airplane': {
                const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.19, 1.5, 18), mat(0xF8FAFC, 0.3)); fus.rotation.z = Math.PI / 2; fus.position.y = 0.6;
                const wng = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 1.5), mat(0x0284C7, 0.3)); wng.position.y = 0.58;
                const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), mat(0x0284C7, 0.3)); tail.position.set(-0.6, 0.85, 0);
                g.add(fus, wng, tail); break;
            }

            // --- 動物 10 款 ---
            case 'dog': {
                addFourLegs(0xD97706);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), mat(0xF59E0B, 0.45)); body.scale.set(1.0, 0.85, 1.25); body.position.set(0, 0.46, -0.08);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), mat(0xF59E0B, 0.45)); head.position.set(0, 0.82, 0.32);
                const snout = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mat(0xFEF3C7, 0.4)); snout.position.set(0, 0.74, 0.62);
                const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mat(0x1E293B)); nose.position.set(0, 0.78, 0.78);
                [-0.32, 0.32].forEach(ex => {
                    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.22), mat(0x92400E, 0.5));
                    ear.position.set(ex, 0.8, 0.28); ear.rotation.z = ex > 0 ? -0.25 : 0.25; g.add(ear);
                });
                g.add(body, head, snout, nose); addCuteEyes(0.9, 0.62, 0.15); break;
            }
            case 'cat': {
                addFourLegs(0xFB923C);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), mat(0xFDBA74, 0.45)); body.scale.set(0.95, 0.85, 1.2); body.position.set(0, 0.45, -0.06);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), mat(0xFDBA74, 0.45)); head.position.set(0, 0.82, 0.3);
                [-0.22, 0.22].forEach(ex => {
                    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), mat(0xEA580C, 0.4));
                    ear.position.set(ex, 1.16, 0.3); g.add(ear);
                });
                const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), mat(0xFB7185)); nose.position.set(0, 0.78, 0.66);
                g.add(body, head, nose); addCuteEyes(0.86, 0.62, 0.15); break;
            }
            case 'rabbit': {
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), mat(0xFFFFFF, 0.4)); body.position.set(0, 0.44, -0.05);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), mat(0xFFFFFF, 0.4)); head.position.set(0, 0.82, 0.22);
                [-0.15, 0.15].forEach(ex => {
                    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 12), mat(0xFCE7F3, 0.4));
                    ear.position.set(ex, 1.28, 0.2); g.add(ear);
                });
                const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), mat(0xF43F5E)); nose.position.set(0, 0.8, 0.56);
                g.add(body, head, nose); addCuteEyes(0.88, 0.52, 0.14); break;
            }
            case 'elephant': {
                addFourLegs(0x64748B, 0.28, 0.26, 0.34);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 16), mat(0x94A3B8, 0.5)); body.scale.set(1.05, 0.9, 1.2); body.position.set(0, 0.54, -0.08);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 16), mat(0x94A3B8, 0.5)); head.position.set(0, 0.84, 0.34);
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.52, 12), mat(0x94A3B8, 0.5));
                trunk.rotation.x = 0.65; trunk.position.set(0, 0.64, 0.72);
                [-0.42, 0.42].forEach(ex => {
                    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mat(0xCBD5E1, 0.5));
                    ear.scale.set(0.35, 1.1, 0.9); ear.position.set(ex, 0.86, 0.28); g.add(ear);
                });
                g.add(body, head, trunk); addCuteEyes(0.92, 0.66, 0.17); break;
            }
            case 'lion': {
                addFourLegs(0xD97706);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), mat(0xFBBF24, 0.45)); body.position.set(0, 0.46, -0.1);
                const mane = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.16, 12, 20), mat(0x9A3412, 0.6)); mane.position.set(0, 0.84, 0.26);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), mat(0xFBBF24, 0.45)); head.position.set(0, 0.84, 0.3);
                g.add(body, mane, head); addCuteEyes(0.88, 0.6, 0.14); break;
            }
            case 'panda': {
                addFourLegs(0x1E293B);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), mat(0xFFFFFF, 0.4)); body.position.set(0, 0.48, -0.05);
                const band = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.22, 18), mat(0x1E293B, 0.5)); band.position.set(0, 0.56, -0.05);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), mat(0xFFFFFF, 0.4)); head.position.set(0, 0.88, 0.24);
                [-0.26, 0.26].forEach(ex => {
                    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), mat(0x1E293B));
                    ear.position.set(ex, 1.18, 0.22); g.add(ear);
                });
                g.add(body, band, head); addCuteEyes(0.92, 0.58, 0.15); break;
            }
            case 'giraffe': {
                addFourLegs(0xD97706, 0.22, 0.2, 0.38);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), mat(0xFACC15, 0.45)); body.position.set(0, 0.5, -0.06);
                const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.72, 12), mat(0xFACC15, 0.45)); neck.position.set(0, 0.92, 0.18); neck.rotation.x = 0.2;
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), mat(0xFDE047, 0.4)); head.position.set(0, 1.28, 0.3);
                g.add(body, neck, head); addCuteEyes(1.32, 0.5, 0.11, 0.07); break;
            }
            case 'pig': {
                addFourLegs(0xF472B6, 0.25, 0.22, 0.26);
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 18), mat(0xFBCFE8, 0.4)); body.scale.set(1.0, 0.9, 1.15); body.position.set(0, 0.52, 0);
                const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), mat(0xF472B6, 0.4));
                snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.52, 0.56);
                g.add(body, snout); addCuteEyes(0.68, 0.46, 0.16); break;
            }
            case 'duck': {
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), mat(0xFACC15, 0.35)); body.scale.set(0.95, 0.8, 1.2); body.position.set(0, 0.4, -0.06);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), mat(0xFACC15, 0.35)); head.position.set(0, 0.82, 0.22);
                const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 12), mat(0xF97316, 0.35)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.78, 0.58);
                g.add(body, head, beak); addCuteEyes(0.88, 0.48, 0.14); break;
            }
            case 'frog': {
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), mat(0x22C55E, 0.35)); body.scale.set(1.12, 0.82, 1.0); body.position.set(0, 0.42, 0);
                [-0.22, 0.22].forEach(ex => {
                    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), mat(0x22C55E, 0.35));
                    bump.position.set(ex, 0.8, 0.14); g.add(bump);
                });
                g.add(body); addCuteEyes(0.84, 0.26, 0.22, 0.1); break;
            }

            // --- 日常用品 10 款 ---
            case 'toothbrush': {
                const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.48), mat(0x06B6D4, 0.3));
                handle.rotation.y = 0.45; handle.position.set(0, 0.42, 0);
                const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.38), mat(0xFFFFFF, 0.5));
                bristles.rotation.y = 0.45; bristles.position.set(0.22, 0.54, 0.45);
                g.add(handle, bristles); break;
            }
            case 'cup': {
                const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.86, 24), mat(0x38BDF8, 0.25)); mug.position.y = 0.46;
                const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.1, 20), mat(0xE0F2FE, 0.2)); inner.position.y = 0.86;
                const ear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 12, 20, Math.PI), mat(0x38BDF8, 0.25));
                ear.rotation.z = -Math.PI / 2; ear.position.set(0.4, 0.48, 0);
                g.add(mug, inner, ear); break;
            }
            case 'towel': {
                const layer1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 0.86), mat(0xF472B6, 0.7)); layer1.position.y = 0.24;
                const layer2 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 0.8), mat(0xFBCFE8, 0.7)); layer2.position.y = 0.46;
                const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.16), mat(0xFFFFFF, 0.6)); stripe.position.set(0, 0.58, 0.22);
                g.add(layer1, layer2, stripe); break;
            }
            case 'umbrella': {
                const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(0xEC4899, 0.35));
                canopy.position.y = 0.68;
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 10), mat(0x475569)); shaft.position.y = 0.62;
                const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 10, 16, Math.PI), mat(0x92400E));
                hook.rotation.x = Math.PI; hook.position.set(0.12, 0.16, 0);
                g.add(canopy, shaft, hook); break;
            }
            case 'schoolbag': {
                const main = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.02, 0.52), mat(0x2563EB, 0.4)); main.position.y = 0.56;
                const flap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.34, 0.56), mat(0xFACC15, 0.35)); flap.position.y = 0.92;
                const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.18), mat(0xEF4444, 0.4)); pocket.position.set(0, 0.38, 0.32);
                g.add(main, flap, pocket); break;
            }
            case 'slippers': {
                [-0.28, 0.28].forEach(sx => {
                    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 18), mat(0x34D399, 0.5));
                    sole.scale.set(0.95, 1, 1.85); sole.position.set(sx, 0.18, 0);
                    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 16, Math.PI), mat(0x10B981, 0.4));
                    strap.position.set(sx, 0.24, -0.05);
                    g.add(sole, strap);
                });
                break;
            }
            case 'spoon': {
                const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), mat(0xCBD5E1, 0.2));
                bowl.scale.set(0.95, 0.42, 1.35); bowl.position.set(0.26, 0.45, 0.26); bowl.rotation.y = 0.78;
                const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.05), mat(0x94A3B8, 0.25));
                stem.position.set(-0.22, 0.45, -0.22); stem.rotation.y = 0.78;
                g.add(bowl, stem); break;
            }
            case 'comb': {
                const spine = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.16, 0.16), mat(0xA855F7, 0.3)); spine.position.set(0, 0.62, 0);
                for (let tx = -0.52; tx <= 0.54; tx += 0.15) {
                    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.12), mat(0xC084FC, 0.3));
                    tooth.position.set(tx, 0.36, 0); g.add(tooth);
                }
                g.add(spine); break;
            }
            case 'tissue': {
                const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.52, 0.72), mat(0x38BDF8, 0.4)); box.position.y = 0.32;
                const paper = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 5), mat(0xFFFFFF, 0.6));
                paper.position.y = 0.78; paper.rotation.z = 0.18;
                g.add(box, paper); break;
            }
            case 'pillow': {
                const pil = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18), mat(0xDDD6FE, 0.65));
                pil.scale.set(1.28, 0.48, 0.92); pil.position.y = 0.38;
                const star = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 5), mat(0xFACC15, 0.4));
                star.position.y = 0.68;
                g.add(pil, star); break;
            }
        }
        return g;
    }
// ==================== 上半部完，請回覆「下半部」繼續貼埋下半部 ====================
/********************************************************************
 * [FILE: category-game.js - PART 2 OF 2 (下半部)]
 * 包含：4款3D專屬分類場景底座、頂部5組主題切換、60FPS拖放互動與主遊戲掛載
 ********************************************************************/

    // ==================== 4. 建立 3D 舞台與 4 種專屬類別底座 ====================
    function ensureStageBuilt() {
        if (sortState.built) return;
        sortState.built = true;
        categorySortGroup.clear();
        categorySortGroup.visible = false;
        if (scene) scene.add(categorySortGroup);

        const sand = new THREE.Mesh(
            new THREE.BoxGeometry(19.4, 0.3, 11.8),
            new THREE.MeshStandardMaterial({ color: 0xFDE68A, roughness: 0.8 })
        );
        sand.position.set(0, 0.1, 0.4);
        categorySortGroup.add(sand);

        const grass = new THREE.Mesh(
            new THREE.BoxGeometry(18.6, 0.36, 11.0),
            new THREE.MeshStandardMaterial({ color: 0x86EFAC, roughness: 0.72 })
        );
        grass.position.set(0, 0.18, 0.4);
        grass.receiveShadow = true;
        categorySortGroup.add(grass);

        // 下方 4 件待分類物件托盤檯
        const tray = new THREE.Mesh(
            new THREE.BoxGeometry(14.8, 0.12, 2.95),
            new THREE.MeshStandardMaterial({ color: 0xFEF3C7, roughness: 0.6 })
        );
        tray.position.set(0, 0.4, 2.85);
        categorySortGroup.add(tray);

        // 拖曳落點光圈
        const shadowRing = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.86, 28),
            new THREE.MeshBasicMaterial({ color: 0xFACC15, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        shadowRing.rotation.x = -Math.PI / 2;
        shadowRing.position.y = 0.48;
        shadowRing.visible = false;
        sortState.dragShadowRing = shadowRing;
        categorySortGroup.add(shadowRing);

        // 馬利奧小裁判
        if (typeof marioHero !== 'undefined' && marioHero.group) {
            const hero = marioHero.group.clone();
            hero.scale.setScalar(0.86);
            hero.position.set(0, 0.36, -2.6);
            sortState.heroMesh = hero;
            categorySortGroup.add(hero);
        }

        sortState.dynamicGroup = new THREE.Group();
        categorySortGroup.add(sortState.dynamicGroup);
    }

    // 根據當前左、右類別動態生成對應 3D 場景底座（果籃 / 停車場 / 動物農莊 / 用品收納箱）
    function createTargetZonesForPair(leftCatKey, rightCatKey) {
        sortState.zones = {};

        const buildSingleZone = (catKey, side, centerX, centerZ) => {
            const meta = CATEGORY_META[catKey] || CATEGORY_META.fruit;
            const root = new THREE.Group();
            root.position.set(centerX, 0.36, centerZ);

            const ringMat = new THREE.MeshBasicMaterial({
                color: meta.ringHex,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.55
            });
            const ring = new THREE.Mesh(new THREE.RingGeometry(2.38, 2.78, 40), ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.04;
            root.add(ring);

            if (catKey === 'fruit') {
                // 🧺 野餐水果果籃
                const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.08, 2.8), new THREE.MeshStandardMaterial({ color: 0xFDA4AF, roughness: 0.6 }));
                cloth.position.y = 0.05;
                const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.85, 0.62, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.6, side: THREE.DoubleSide }));
                wall.position.y = 0.35; wall.scale.set(1.05, 1, 0.72);
                const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.14, 32), new THREE.MeshStandardMaterial({ color: 0xFFF1F2, roughness: 0.5 }));
                floor.position.y = 0.12; floor.scale.set(1.05, 1, 0.72);
                const handle = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.1, 12, 32, Math.PI), new THREE.MeshStandardMaterial({ color: 0x92400E, roughness: 0.5 }));
                handle.position.set(0, 0.64, -0.2);
                root.add(cloth, wall, floor, handle);

            } else if (catKey === 'vehicle') {
                // 🚏 香港交通工具停車場
                const curb = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.12, 3.0), new THREE.MeshStandardMaterial({ color: 0xFACC15, roughness: 0.4 }));
                curb.position.y = 0.04;
                const asphalt = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 2.85), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }));
                asphalt.position.y = 0.09;
                root.add(curb, asphalt);
                [-1.95, 0, 1.95].forEach(lx => {
                    const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 2.1), new THREE.MeshBasicMaterial({ color: 0xF8FAFC }));
                    line.position.set(lx, 0.19, 0.05);
                    root.add(line);
                });
                const poleX = side === 'left' ? -2.05 : 2.05;
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 12), new THREE.MeshStandardMaterial({ color: 0xE2E8F0 }));
                pole.position.set(poleX, 0.98, -1.1);
                const stopHead = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0xEF4444 }));
                stopHead.rotation.x = Math.PI / 2;
                stopHead.position.set(poleX, 1.92, -1.1);
                root.add(pole, stopHead);

            } else if (catKey === 'animal') {
                // 🐾 動物小農莊（綠茵草坪 + 原木圍欄）
                const turf = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.16, 2.9), new THREE.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.65 }));
                turf.position.y = 0.08;
                root.add(turf);

                const woodMat = new THREE.MeshStandardMaterial({ color: 0xB45309, roughness: 0.6 });
                [-2.05, -0.7, 0.7, 2.05].forEach(px => {
                    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.78, 10), woodMat);
                    post.position.set(px, 0.42, -1.32);
                    root.add(post);
                });
                const railTop = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.1, 0.08), woodMat);
                railTop.position.set(0, 0.62, -1.32);
                const railMid = railTop.clone();
                railMid.position.set(0, 0.36, -1.32);
                root.add(railTop, railMid);

                [-2.12, 2.12].forEach(sx => {
                    const sidePost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.72, 10), woodMat);
                    sidePost.position.set(sx, 0.4, 0.95);
                    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.3), woodMat);
                    sideRail.position.set(sx, 0.52, -0.18);
                    root.add(sidePost, sideRail);
                });

            } else {
                // 🪥 日常用品收納箱（粉紫溫馨地墊 + 天藍手柄儲物箱）
                const rug = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 2.95), new THREE.MeshStandardMaterial({ color: 0xEDE9FE, roughness: 0.65 }));
                rug.position.y = 0.04;
                const binFloor = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.16, 2.7), new THREE.MeshStandardMaterial({ color: 0xDDD6FE, roughness: 0.45 }));
                binFloor.position.y = 0.11;
                root.add(rug, binFloor);

                const wallMat = new THREE.MeshStandardMaterial({ color: 0x8B5CF6, roughness: 0.35 });
                const backW = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.58, 0.16), wallMat);
                backW.position.set(0, 0.34, -1.32);
                const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 2.75), wallMat);
                leftW.position.set(-2.12, 0.31, 0);
                const rightW = leftW.clone();
                rightW.position.set(2.12, 0.31, 0);
                const frontLip = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.24, 0.14), wallMat);
                frontLip.position.set(0, 0.18, 1.32);
                root.add(backW, leftW, rightW, frontLip);
            }

            // 區內 2 個白色擺放圓圈提示
            [-1.02, 1.02].forEach(sx => {
                const slotRing = new THREE.Mesh(
                    new THREE.RingGeometry(0.62, 0.76, 24),
                    new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
                );
                slotRing.rotation.x = -Math.PI / 2;
                slotRing.position.set(sx, 0.22, 0.12);
                root.add(slotRing);
            });

            // 大型清晰類別標題牌
            const banner = makeLabelMesh(meta.bannerText, meta.bannerBg, '#FFFFFF', 3.45, 0.98, 62);
            banner.position.set(0, 2.38, -0.85);
            banner.rotation.x = -0.18;
            root.add(banner);

            // 溫和提示用嘅金色向下跳動箭咀
            const hintArrow = new THREE.Mesh(
                new THREE.ConeGeometry(0.45, 0.85, 16),
                new THREE.MeshBasicMaterial({ color: 0xFACC15 })
            );
            hintArrow.rotation.x = Math.PI;
            hintArrow.position.set(0, 3.35, 0);
            hintArrow.visible = false;
            root.add(hintArrow);

            const hitBox = new THREE.Mesh(
                new THREE.BoxGeometry(4.85, 2.8, 3.45),
                new THREE.MeshBasicMaterial({ visible: false })
            );
            hitBox.position.y = 1.2;
            root.add(hitBox);

            sortState.dynamicGroup.add(root);

            const zObj = {
                cat: catKey,
                side,
                meta,
                x: centerX,
                z: centerZ,
                slots: [
                    { x: centerX - 1.02, z: centerZ + 0.14, taken: false },
                    { x: centerX + 1.02, z: centerZ + 0.14, taken: false }
                ],
                root,
                ringMat,
                banner,
                hintArrow,
                hitBox,
                hintTimer: 0
            };
            hitBox.userData = { isSortZone: true, zoneObj: zObj };
            banner.userData = { isSortZone: true, zoneObj: zObj };
            sortState.zones[catKey] = zObj;
        };

        buildSingleZone(leftCatKey, 'left', -3.35, -1.15);
        buildSingleZone(rightCatKey, 'right', 3.35, -1.15);
    }

    function createDraggable3DItem(itemKey, homeX, homeZ, idx) {
        const info = CAT_DB[itemKey];
        const wrap = new THREE.Group();
        wrap.position.set(homeX, 0.48, homeZ);

        const homePad = new THREE.Mesh(
            new THREE.CylinderGeometry(1.05, 1.12, 0.1, 24),
            new THREE.MeshStandardMaterial({ color: 0xFDE047, roughness: 0.5 })
        );
        homePad.position.set(homeX, 0.47, homeZ);
        sortState.dynamicGroup.add(homePad);

        const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.92, 0.98, 0.16, 26),
            new THREE.MeshStandardMaterial({ color: 0xFFFBEB, roughness: 0.4 })
        );
        disc.position.y = 0.08;
        wrap.add(disc);

        const model = build3DItemModel(itemKey);
        model.position.y = 0.14;
        wrap.add(model);

        const nameTag = makeLabelMesh(info.name, '#1E293B', '#FFFFFF', 2.05, 0.62, 62);
        nameTag.position.set(0, 0.28, 1.05);
        nameTag.rotation.x = -0.52;
        wrap.add(nameTag);

        const okBadge = makeLabelMesh(`✓ ${info.name}`, '#16A34A', '#FFFFFF', 1.88, 0.56, 56);
        okBadge.position.set(0, 1.48, 0);
        okBadge.rotation.x = -0.25;
        okBadge.visible = false;
        wrap.add(okBadge);

        const hitMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.28, 1.28, 2.25, 18),
            new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.y = 0.92;
        wrap.add(hitMesh);

        sortState.dynamicGroup.add(wrap);

        const itemObj = {
            idx,
            key: itemKey,
            info,
            homeX,
            homeY: 0.48,
            homeZ,
            targetX: homeX,
            targetY: 0.48,
            targetZ: homeZ,
            targetScale: 1.0,
            sorted: false,
            wobbleTimer: 0,
            wrap,
            model,
            nameTag,
            okBadge,
            hitMesh
        };
        hitMesh.userData = { isSortItem: true, itemObj };
        return itemObj;
    }

    // ==================== 5. 頂部主題切換欄、「下一題」按鈕與總結視窗 ====================
    function ensureCategoryHUD() {
        let nextBar = document.getElementById('cat-sort-next-bar');
        if (!nextBar) {
            nextBar = document.createElement('div');
            nextBar.id = 'cat-sort-next-bar';
            nextBar.className = 'fixed right-3 sm:right-6 bottom-28 sm:bottom-5 z-40 pointer-events-auto hidden items-center gap-3 bg-emerald-500 text-white px-4 py-2.5 sm:px-5 sm:py-3 rounded-3xl border-4 border-white shadow-2xl';
            nextBar.innerHTML = `
                <span class="w-8 h-8 rounded-full bg-white text-emerald-600 font-black text-xl flex items-center justify-center shadow">✓</span>
                <span id="cat-sort-next-msg" class="font-black text-sm sm:text-lg">好叻呀！全部分啱晒！</span>
                <button id="cat-sort-next-btn" type="button" class="btn-toy bg-amber-300 hover:bg-amber-200 text-slate-950 font-black px-4 py-2 sm:px-5 sm:py-2.5 rounded-2xl border-2 border-amber-500 shadow-md text-sm sm:text-lg whitespace-nowrap">
                    下一題 ➔
                </button>
            `;
            document.body.appendChild(nextBar);
        }
        document.getElementById('cat-sort-next-btn').onclick = () => window.nextCategorySortQuestion();

        let modal = document.getElementById('cat-sort-summary-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cat-sort-summary-modal';
            modal.className = 'fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm hidden items-center justify-center p-4';
            modal.innerHTML = `
                <div class="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-md w-full p-6 text-center space-y-4">
                    <div id="cat-sort-summary-icons" class="text-5xl sm:text-6xl">🧺🏆🐾</div>
                    <h2 class="text-2xl sm:text-3xl font-black text-slate-800">好叻呀！分類大成功！</h2>
                    <p id="cat-sort-summary-desc" class="text-base sm:text-lg font-bold text-slate-600 leading-relaxed"></p>
                    <div id="cat-sort-stats" class="bg-amber-50 border-2 border-amber-200 rounded-2xl px-4 py-3 text-sm font-black text-amber-900"></div>
                    <div class="flex flex-col sm:flex-row gap-3 pt-2">
                        <button type="button" id="cat-sort-replay-btn" class="flex-1 btn-toy bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black py-3.5 px-5 rounded-2xl border-2 border-emerald-600 shadow-lg text-lg">
                            🔄 再玩一次
                        </button>
                        <button type="button" id="cat-sort-home-btn" class="btn-toy bg-slate-100 hover:bg-slate-200 text-slate-700 font-black py-3.5 px-4 rounded-2xl border-2 border-slate-300 text-base">
                            🏠 返回大廳
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        document.getElementById('cat-sort-replay-btn').onclick = () => window.restartCategorySortQuiz();
        document.getElementById('cat-sort-home-btn').onclick = () => {
            hideSortModals();
            openLobby('subject');
        };
    }

    function hideSortModals() {
        ['cat-sort-next-bar', 'cat-sort-summary-modal'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
        });
    }

    window.selectCategoryPreset = function (presetId) {
        if (typeof playPopSound === 'function') playPopSound(580);
        sortState.presetId = presetId;
        window.restartCategorySortQuiz();
    };

    window.setCategorySortDifficulty = function (diff) {
        if (typeof playPopSound === 'function') playPopSound(560);
        sortState.difficulty = diff;
        if (typeof gameState !== 'undefined' && gameState.inLobby) {
            window.renderCategoryLobbyModes();
            return;
        }
        window.restartCategorySortQuiz();
    };

    window.renderCategoryLobbyModes = function () {
        const wrap = document.getElementById('lobby-category-presets-wrap');
        if (!wrap) return;
        const isAll4 = (sortState.difficulty === 'all4');
        const presetStyles = [
            'from-rose-50 to-sky-50 hover:from-rose-100 hover:to-sky-100 border-rose-300',
            'from-emerald-50 to-purple-50 hover:from-emerald-100 hover:to-purple-100 border-emerald-300',
            'from-amber-50 to-emerald-50 hover:from-amber-100 hover:to-emerald-100 border-amber-300',
            'from-sky-50 to-indigo-50 hover:from-sky-100 hover:to-indigo-100 border-sky-300',
            'from-yellow-100 via-emerald-50 to-sky-100 hover:from-yellow-200 hover:to-sky-200 border-amber-400 sm:col-span-2'
        ];
        const presetDescs = [
            '分辨香甜水果與馬路／天空交通工具',
            '分辨可愛動物與每日使用嘅生活用品',
            '分辨植物水果與識郁識叫嘅小動物',
            '分辨出街交通工具與屋企日常用品',
            '每題隨機抽兩類混合大挑戰，一次過認識 40 種常用詞彙！'
        ];

        const cardsHtml = CATEGORY_PRESETS.map((p, idx) => `
            <button type="button" onclick="window.startCategoryPresetFromLobby('${p.id}')" class="btn-toy group bg-gradient-to-r ${presetStyles[idx % presetStyles.length]} p-5 rounded-3xl border-4 flex items-center gap-4 text-left shadow-sm">
                <div class="flex-1">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-lg sm:text-xl font-black text-slate-800">${p.label}</span>
                        <span class="text-xs font-black bg-emerald-500 text-white px-2.5 py-1 rounded-full">10 題</span>
                    </div>
                    <p class="text-xs sm:text-sm font-bold text-slate-500 mt-1">${presetDescs[idx] || ''}</p>
                </div>
                <i class="fa-solid fa-circle-arrow-right text-2xl text-emerald-500 group-hover:translate-x-1 transition-transform flex-shrink-0"></i>
            </button>
        `).join('');

        wrap.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border-2 border-emerald-200 rounded-2xl px-4 py-2.5">
                <span class="text-sm font-black text-emerald-900">⚙️ 選擇每題分類難度：</span>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="setCategorySortDifficulty('all4')" class="btn-toy-sm px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black border-2 ${isAll4 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'}">
                        🧩 4件全分（標準）
                    </button>
                    <button type="button" onclick="setCategorySortDifficulty('one')" class="btn-toy-sm px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black border-2 ${!isAll4 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'}">
                        🌱 單件入門（基礎）
                    </button>
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                ${cardsHtml}
            </div>
        `;
    };

    window.startCategoryPresetFromLobby = function (presetId) {
        sortState.presetId = presetId;
        sortState.questionPlan = generate10QuestionPlan(presetId);
        startGameFromLobby('categorysort');
    };

    function renderSortTopBar() {
        const tierBar = document.getElementById('maze-tier-bar');
        if (!tierBar) return;
        const qNum = Math.min(10, sortState.qIndex + 1);
        const isAll4 = (sortState.difficulty === 'all4');
        const sortedNow = sortState.items.filter(i => i.sorted).length;
        const needCount = isAll4 ? 4 : 1;

        const presetBtns = CATEGORY_PRESETS.map(p => {
            const active = (sortState.presetId === p.id);
            const cls = active
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm scale-105'
                : 'bg-slate-100 hover:bg-emerald-50 text-slate-600 border-slate-200';
            return `<button type="button" onclick="selectCategoryPreset('${p.id}')" class="btn-toy-sm px-2.5 py-1 rounded-xl font-black text-xs border ${cls}">${p.label}</button>`;
        }).join('');

        tierBar.innerHTML = `
            <div class="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-2xl border-2 border-emerald-400 shadow-lg">
                <span class="bg-amber-400 text-slate-950 font-black text-xs sm:text-sm px-2.5 py-1 rounded-xl border border-amber-500">
                    📋 第 ${qNum} / 10 題 (${Math.min(needCount, sortedNow)}/${needCount})
                </span>
                ${presetBtns}
                <span class="text-slate-300 font-black hidden sm:inline">|</span>
                <button type="button" onclick="setCategorySortDifficulty('${isAll4 ? 'one' : 'all4'}')" class="btn-toy-sm px-2.5 py-1 rounded-xl font-black text-xs border bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-300" title="切換每題分類4件或1件">
                    ${isAll4 ? '⚙️ 模式：4件全分' : '⚙️ 模式：單件入門'}
                </button>
            </div>
        `;
        if (typeof window.dockTopFloatingBars === 'function') window.dockTopFloatingBars();
    }

    // ==================== 6. 載入題目與動態語義分類回饋 ====================
    function setupSortQuestion(qIdx) {
        ensureStageBuilt();
        ensureCategoryHUD();
        hideSortModals();
        clearCatAutoPrompt();

        if (!sortState.questionPlan || sortState.questionPlan.length !== 10) {
            sortState.questionPlan = generate10QuestionPlan(sortState.presetId);
        }

        sortState.qIndex = qIdx;
        sortState.hadHintThisQ = false;
        sortState.roundDone = false;
        sortState.quizFinished = false;
        sortState.draggingItem = null;
        sortState.selectedItem = null;
        sortState.hoveredZone = null;
        sortState.items = [];
        sortState.dynamicGroup.clear();
        if (sortState.dragShadowRing) sortState.dragShadowRing.visible = false;

        const qPlan = sortState.questionPlan[qIdx % sortState.questionPlan.length];
        sortState.leftCat = qPlan.leftCat;
        sortState.rightCat = qPlan.rightCat;

        createTargetZonesForPair(sortState.leftCat, sortState.rightCat);

        const xSlots = [-4.5, -1.5, 1.5, 4.5];
        qPlan.items.forEach((k, idx) => {
            sortState.items.push(createDraggable3DItem(k, xSlots[idx], 2.85, idx));
        });

        renderSortTopBar();

        const leftMeta = CATEGORY_META[sortState.leftCat];
        const rightMeta = CATEGORY_META[sortState.rightCat];

        const cardEl = document.getElementById('target-number-card');
        const numEl = document.getElementById('target-badge-num');
        const dotsEl = document.getElementById('target-badge-dots');
        if (cardEl && numEl && dotsEl) {
            cardEl.style.background = 'linear-gradient(to bottom, #10B981, #059669)';
            cardEl.style.color = '#FFFFFF';
            numEl.textContent = `${leftMeta.icon}${rightMeta.icon}`;
            dotsEl.textContent = `第${qIdx + 1}/10題`;
        }
        const banner = document.getElementById('counting-banner');
        if (banner) banner.classList.add('hidden');

        if (sortState.difficulty === 'one') {
            const wantCat = (qIdx % 2 === 0) ? sortState.leftCat : sortState.rightCat;
            sortState.targetSingleCat = wantCat;
            const wantMeta = CATEGORY_META[wantCat];
            const dirWord = (wantCat === sortState.leftCat) ? '左邊' : '右邊';
            setPromptUI(`第 ${qIdx + 1} 題：請搵 1 個「${wantMeta.title}」，拖去${dirWord}${wantMeta.zoneName}度！`, ``);
        } else {
            sortState.targetSingleCat = null;
            setPromptUI(`第 ${qIdx + 1} 題：請將「${leftMeta.title}」拖去左邊，將「${rightMeta.title}」拖去右邊！`, ``);
        }
        updateRightButtonForMode();
        scheduleCatAutoPrompt();
    }

    function handleDropOnZone(item, zone) {
        if (!item || !zone || item.sorted || sortState.roundDone) return;
        clearCatAutoPrompt();

        // 單件入門模式：先引導小朋友揀指定類別
        if (sortState.difficulty === 'one' && sortState.targetSingleCat && item.info.cat !== sortState.targetSingleCat) {
            sortState.hadHintThisQ = true;
            if (typeof window.recordCognitiveAttempt === 'function') {
                window.recordCognitiveAttempt('category', item.info.cat, false, false);
            }
            if (typeof playGentleNudge === 'function') playGentleNudge();
            item.targetX = item.homeX; item.targetY = item.homeY; item.targetZ = item.homeZ; item.targetScale = 1.0;
            item.wobbleTimer = 0.55;
            const rightZ = sortState.zones[sortState.targetSingleCat];
            if (rightZ) rightZ.hintTimer = 2.5;
            const wantMeta = CATEGORY_META[sortState.targetSingleCat];
            const dirWord = (sortState.targetSingleCat === sortState.leftCat) ? '左邊' : '右邊';
            setPromptUI(`💡 今題我哋先搵 1 個「${wantMeta.title}」拖去${dirWord}${wantMeta.zoneName}試吓啦！`, ``);
            scheduleCatAutoPrompt();
            return;
        }

        if (item.info.cat === zone.cat) {
            // ✅ 答對：穩妥放入對應區域格位 + 正向鼓勵
            if (typeof window.recordCognitiveAttempt === 'function') {
                window.recordCognitiveAttempt('category', item.info.cat, true, !sortState.hadHintThisQ);
            }
            item.sorted = true;
            const freeSlot = zone.slots.find(s => !s.taken) || { x: zone.x, z: zone.z };
            freeSlot.taken = true;

            item.targetX = freeSlot.x;
            item.targetY = 0.66;
            item.targetZ = freeSlot.z;
            item.targetScale = 0.82;
            item.nameTag.visible = false;
            item.okBadge.visible = true;

            Object.values(sortState.zones).forEach(z => { z.hintTimer = 0; z.hintArrow.visible = false; });

            if (typeof playSuccessChime === 'function') playSuccessChime();
            if (typeof emitStarParticles === 'function') emitStarParticles(new THREE.Vector3(freeSlot.x, 1.4, freeSlot.z));
            sortState.heroJumpTimer = 1.1;
            renderSortTopBar();

            const finishedThisRound = (sortState.difficulty === 'one')
                ? true
                : sortState.items.every(i => i.sorted);

            if (!finishedThisRound) {
                const remain = sortState.items.filter(i => !i.sorted).length;
                setPromptUI(`👍 啱喇！${item.info.msg}仲有 ${remain} 件，繼續拖去啱嘅位置啦！`, ``);
                scheduleCatAutoPrompt();
                return;
            }

            sortState.roundDone = true;
            if (!sortState.hadHintThisQ) sortState.independentCount += 1;
            else sortState.scaffoldedCount += 1;

            const isHalfway = (sortState.qIndex === 4);
            if (isHalfway && typeof awardStarProgress === 'function') {
                awardStarProgress();
            }

            const isLast = (sortState.qIndex >= sortState.totalQuestions - 1);
            setPromptUI(isHalfway ? `⭐ 完成一半 5/10 題！獎勵一粒星星 ⭐！${item.info.msg}` : `🌟 好叻呀！${item.info.msg}本題分類完成！`, ``);

            const bar = document.getElementById('cat-sort-next-bar');
            const msg = document.getElementById('cat-sort-next-msg');
            const btn = document.getElementById('cat-sort-next-btn');
            if (bar && msg && btn) {
                if (isLast) {
                    msg.textContent = '10 題全部分類完成！';
                    btn.textContent = '睇總結獎勵 🏆';
                } else if (isHalfway) {
                    msg.textContent = '完成一半 5/10 題！獎勵一粒星星 ⭐！';
                    btn.textContent = '繼續下一題 ➔';
                } else {
                    msg.textContent = `第 ${sortState.qIndex + 1} 題完成！好叻呀！`;
                    btn.textContent = '下一題 ➔';
                }
                bar.classList.remove('hidden');
                bar.classList.add('flex');
                if (typeof window.upgradeBottomLeftPromptAndBanner === 'function') window.upgradeBottomLeftPromptAndBanner();
            }
            updateRightButtonForMode();
        } else {
            // 💡 答錯：無紅叉懲罰，順滑彈回原位 + 點亮正確目標區金色箭咀與語義特徵提示
            sortState.hadHintThisQ = true;
            if (typeof window.recordCognitiveAttempt === 'function') {
                window.recordCognitiveAttempt('category', item.info.cat, false, false);
            }
            if (typeof playGentleNudge === 'function') playGentleNudge();

            item.targetX = item.homeX;
            item.targetY = item.homeY;
            item.targetZ = item.homeZ;
            item.targetScale = 1.0;
            item.wobbleTimer = 0.6;

            const correctZone = sortState.zones[item.info.cat];
            if (correctZone) {
                correctZone.hintTimer = 2.8;
                const dirWord = (correctZone.side === 'left') ? '左邊' : '右邊';
                const cMeta = correctZone.meta;
                setPromptUI(`💡「${item.info.name}」係${cMeta.hintCue}，試吓拖去${dirWord}「${cMeta.bannerText}」啦！`, ``);
            }
            scheduleCatAutoPrompt();
        }
    }

    window.nextCategorySortQuestion = function () {
        if (typeof playPopSound === 'function') playPopSound(580);
        if (sortState.qIndex < sortState.totalQuestions - 1) {
            setupSortQuestion(sortState.qIndex + 1);
        } else {
            sortState.quizFinished = true;
            hideSortModals();
            if (typeof playStageClearFanfare === 'function') playStageClearFanfare();
            if (typeof awardStarProgress === 'function') awardStarProgress();

            const preset = CATEGORY_PRESETS.find(p => p.id === sortState.presetId) || CATEGORY_PRESETS[0];
            const descEl = document.getElementById('cat-sort-summary-desc');
            if (descEl) {
                descEl.innerHTML = `你已經完成晒 <span class="text-emerald-600 font-black">10 題</span>（${preset.label}）挑戰，全部放晒去正確位置喇！`;
            }
            const stats = document.getElementById('cat-sort-stats');
            if (stats) {
                stats.textContent = `🌟 完成 10 / 10 題 ｜ 獨立完成：${sortState.independentCount} 題 ｜ 提示後完成：${sortState.scaffoldedCount} 題`;
            }
            const modal = document.getElementById('cat-sort-summary-modal');
            if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
            speakCantonese('好叻呀！十題分類全部完成晒喇！撳再玩一次可以繼續挑戰其他類別㗎！', false);
        }
    };

    window.restartCategorySortQuiz = function () {
        if (typeof playPopSound === 'function') playPopSound(540);
        sortState.independentCount = 0;
        sortState.scaffoldedCount = 0;
        sortState.questionPlan = generate10QuestionPlan(sortState.presetId);
        setupSortQuestion(0);
    };

    // ==================== 7. 觸控與滑鼠 3D 拖放事件 ====================
    function setRayFromPointer(e) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
    }

    function bindDragEvents() {
        if (!renderer || !renderer.domElement || renderer.domElement.dataset.catSortV3Bound) return;
        renderer.domElement.dataset.catSortV3Bound = 'true';
        const dom = renderer.domElement;

        dom.addEventListener('pointerdown', (e) => {
            if (gameState.inLobby || gameState.mode !== 'categorysort') return;
            e.stopImmediatePropagation();
            if (sortState.roundDone || sortState.quizFinished) return;
            if (typeof ensureAudioCtx === 'function') ensureAudioCtx();
            clearCatAutoPrompt();

            setRayFromPointer(e);

            const itemHits = raycaster.intersectObjects(sortState.items.filter(i => !i.sorted).map(i => i.hitMesh), false);
            if (itemHits.length > 0 && itemHits[0].object.userData.itemObj) {
                const it = itemHits[0].object.userData.itemObj;
                if (typeof playPopSound === 'function') playPopSound(560);
                sortState.draggingItem = it;
                sortState.selectedItem = it;
                sortState.pointerStart = { x: e.clientX, y: e.clientY };
                sortState.movedPx = 0;
                it.targetY = 1.65;
                it.targetScale = 1.15;
                if (sortState.dragShadowRing) {
                    sortState.dragShadowRing.position.set(it.targetX, 0.48, it.targetZ);
                    sortState.dragShadowRing.visible = true;
                }
                return;
            }

            // 輕觸點選輔助放入（支援點擊區域底座或上方類別標題牌）
            if (sortState.selectedItem && !sortState.selectedItem.sorted) {
                const zoneTargets = Object.values(sortState.zones).flatMap(z => z.banner ? [z.hitBox, z.banner] : [z.hitBox]);
                const zoneHits = raycaster.intersectObjects(zoneTargets, false);
                if (zoneHits.length > 0 && zoneHits[0].object.userData.zoneObj) {
                    const chosen = sortState.selectedItem;
                    sortState.selectedItem = null;
                    handleDropOnZone(chosen, zoneHits[0].object.userData.zoneObj);
                    return;
                }
            }
            scheduleCatAutoPrompt();
        }, true);

        dom.addEventListener('pointermove', (e) => {
            if (gameState.inLobby || gameState.mode !== 'categorysort' || !sortState.draggingItem) return;
            e.stopImmediatePropagation();

            const it = sortState.draggingItem;
            sortState.movedPx = Math.hypot(e.clientX - sortState.pointerStart.x, e.clientY - sortState.pointerStart.y);

            setRayFromPointer(e);
            if (raycaster.ray.intersectPlane(_catDragPlane, _catHitPt)) {
                it.targetX = THREE.MathUtils.clamp(_catHitPt.x, -6.8, 6.8);
                it.targetZ = THREE.MathUtils.clamp(_catHitPt.z, -2.8, 4.4);
                it.targetY = 1.7;

                if (sortState.dragShadowRing) {
                    sortState.dragShadowRing.position.set(it.targetX, 0.48, it.targetZ);
                    sortState.dragShadowRing.visible = true;
                }

                let bestZone = null;
                Object.values(sortState.zones).forEach(z => {
                    if (Math.abs(it.targetX - z.x) < 2.65 && Math.abs(it.targetZ - z.z) < 2.15) {
                        bestZone = z;
                    }
                });
                sortState.hoveredZone = bestZone;
            }
        }, true);

        const onRelease = () => {
            if (gameState.mode !== 'categorysort' || !sortState.draggingItem) return;
            const it = sortState.draggingItem;
            sortState.draggingItem = null;
            const dropZone = sortState.hoveredZone;
            sortState.hoveredZone = null;
            if (sortState.dragShadowRing) sortState.dragShadowRing.visible = false;

            if (dropZone) {
                sortState.selectedItem = null;
                handleDropOnZone(it, dropZone);
            } else if (sortState.movedPx < 10) {
                it.targetX = it.homeX; it.targetZ = it.homeZ; it.targetY = 0.95; it.targetScale = 1.08;
                sortState.items.forEach(o => {
                    if (o !== it && !o.sorted) { o.targetY = o.homeY; o.targetScale = 1.0; }
                });
                const lTitle = CATEGORY_META[sortState.leftCat].title;
                const rTitle = CATEGORY_META[sortState.rightCat].title;
                speakCantonese(`${it.info.name}。請拖去左邊${lTitle}，或者右邊${rTitle}啦！`, false);
                scheduleCatAutoPrompt();
            } else {
                sortState.selectedItem = null;
                it.targetX = it.homeX; it.targetY = it.homeY; it.targetZ = it.homeZ; it.targetScale = 1.0;
                scheduleCatAutoPrompt();
            }
        };

        window.addEventListener('pointerup', onRelease, true);
        window.addEventListener('pointercancel', onRelease, true);
    }

    // ==================== 8. 60FPS 動畫與大廳無縫接駁 ====================
    function updateSortScene(dt, elapsed) {
        if (document.hidden || !categorySortGroup.visible) return;
        if (typeof environmentGroup !== 'undefined') environmentGroup.visible = false;

        const hasSelectedIdle = Boolean(sortState.selectedItem && !sortState.draggingItem && !sortState.selectedItem.sorted);

        Object.values(sortState.zones).forEach(z => {
            const hovered = (sortState.hoveredZone === z);
            z.root.scale.setScalar(THREE.MathUtils.lerp(z.root.scale.x, hovered ? 1.08 : 1.0, dt * 12));

            if (z.hintTimer > 0) {
                z.hintTimer = Math.max(0, z.hintTimer - dt);
                z.ringMat.color.setHex(0xFACC15);
                z.ringMat.opacity = 0.6 + Math.sin(elapsed * 10) * 0.35;
                z.hintArrow.visible = true;
                z.hintArrow.position.y = 3.25 + Math.abs(Math.sin(elapsed * 7)) * 0.35;
            } else {
                z.hintArrow.visible = false;
                z.ringMat.color.setHex(z.meta.ringHex);
                if (hovered) {
                    z.ringMat.opacity = 0.95;
                } else if (hasSelectedIdle) {
                    z.ringMat.opacity = 0.65 + Math.sin(elapsed * 5) * 0.2;
                } else {
                    z.ringMat.opacity = 0.5;
                }
            }
        });

        if (hasSelectedIdle && sortState.dragShadowRing) {
            const sel = sortState.selectedItem;
            sortState.dragShadowRing.visible = true;
            sortState.dragShadowRing.position.set(sel.wrap.position.x, 0.48, sel.wrap.position.z);
            sortState.dragShadowRing.scale.setScalar(1.0 + Math.sin(elapsed * 6) * 0.08);
        } else if (!sortState.draggingItem && sortState.dragShadowRing) {
            sortState.dragShadowRing.visible = false;
            sortState.dragShadowRing.scale.setScalar(1.0);
        }

        sortState.items.forEach((it, idx) => {
            const speed = (sortState.draggingItem === it) ? 24 : 11;
            it.wrap.position.x = THREE.MathUtils.lerp(it.wrap.position.x, it.targetX, Math.min(1, dt * speed));
            it.wrap.position.z = THREE.MathUtils.lerp(it.wrap.position.z, it.targetZ, Math.min(1, dt * speed));
            const bob = (!it.sorted && sortState.draggingItem !== it) ? Math.sin(elapsed * 2.6 + idx) * 0.04 : 0;
            it.wrap.position.y = THREE.MathUtils.lerp(it.wrap.position.y, it.targetY + bob, Math.min(1, dt * speed));
            it.wrap.scale.setScalar(THREE.MathUtils.lerp(it.wrap.scale.x, it.targetScale, Math.min(1, dt * 10)));

            if (!it.sorted && sortState.draggingItem !== it) {
                it.model.rotation.y = Math.sin(elapsed * 1.4 + idx) * 0.25;
            } else {
                it.model.rotation.y = THREE.MathUtils.lerp(it.model.rotation.y, 0, dt * 8);
            }

            if (it.wobbleTimer > 0) {
                it.wobbleTimer = Math.max(0, it.wobbleTimer - dt);
                it.wrap.rotation.z = Math.sin(elapsed * 26) * 0.14;
            } else {
                it.wrap.rotation.z = THREE.MathUtils.lerp(it.wrap.rotation.z, 0, dt * 10);
            }
        });

        if (sortState.heroMesh) {
            if (sortState.heroJumpTimer > 0) {
                sortState.heroJumpTimer = Math.max(0, sortState.heroJumpTimer - dt);
                sortState.heroMesh.position.y = 0.36 + Math.abs(Math.sin(elapsed * 14)) * 0.42;
            } else {
                sortState.heroMesh.position.y = 0.36 + Math.sin(elapsed * 3) * 0.03;
            }
        }

        if (camera) {
            const aspect = window.innerWidth / Math.max(1, window.innerHeight);
            let targetY = 12.2, targetZ = 13.4, lookY = 0.9, lookZ = -0.75;
            if (aspect < 0.75) {
                targetY = 14.8; targetZ = 15.2; lookY = 0.7; lookZ = 0.2;
            } else if (aspect < 1.15) {
                targetY = 13.4; targetZ = 14.6; lookY = 0.85; lookZ = -0.7;
            }
            camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, dt * 5);
            camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, dt * 5);
            camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, dt * 5);
            camera.lookAt(0, lookY, lookZ);
        }
    }

    function injectLobbyCards() {
        const stepSubj = document.getElementById('lobby-step-subject');
        if (stepSubj && !document.getElementById('lobby-subj-category')) {
            const firstBtn = stepSubj.querySelector('button[onclick*="selectSubjectFromLobby"]');
            if (firstBtn && firstBtn.parentElement) {
                const btn = document.createElement('button');
                btn.id = 'lobby-subj-category';
                btn.type = 'button';
                btn.onclick = () => selectSubjectFromLobby('category');
                btn.className = 'btn-toy group relative bg-gradient-to-b from-emerald-400 via-teal-400 to-green-500 hover:from-emerald-300 hover:to-green-400 p-5 sm:p-6 rounded-[28px] border-4 border-white text-left flex sm:flex-col items-center sm:items-center justify-between sm:justify-center gap-4 text-white';
                btn.innerHTML = `
                    <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white/90 shadow-inner flex items-center justify-center text-5xl group-hover:scale-110 transition-transform flex-shrink-0">🧺</div>
                    <div class="flex-1 sm:text-center">
                        <div class="text-2xl font-black tracking-wide">分類樂園</div>
                        <p class="text-xs sm:text-sm font-bold text-white/90 mt-1">水果、交通、動物、日常用品</p>
                    </div>
                `;
                firstBtn.parentElement.appendChild(btn);
            }
        }
    }

    function connectToWonderland() {
        SUBJECT_DISPLAY_META.category = { icon: '🧺', title: '分類樂園', short: '🧺 分類' };
        MODE_DISPLAY_META.categorysort = '🧺🐾 語義分類挑戰';

        const _origOpenLobby = openLobby;
        window.openLobby = openLobby = function (step = 'subject') {
            injectLobbyCards();
            clearCatAutoPrompt();
            hideSortModals();
            _origOpenLobby(step);
        };

        const _origSwitchMode = switchMode;
        window.switchMode = switchMode = function (newMode) {
            bindDragEvents();
            if (newMode === 'categorysort') {
                gameState.subject = 'category';
                ensureStageBuilt();
            } else {
                clearCatAutoPrompt();
                hideSortModals();
                categorySortGroup.visible = false;
            }
            _origSwitchMode(newMode);

            if (newMode === 'categorysort') {
                categorySortGroup.visible = true;
                if (typeof gachaMachineGroup !== 'undefined') gachaMachineGroup.visible = false;
                if (typeof trainGroup !== 'undefined') trainGroup.visible = false;
                if (typeof marioStageGroup !== 'undefined') marioStageGroup.visible = false;
                if (typeof treasureIslandGroup !== 'undefined') treasureIslandGroup.visible = false;
                if (typeof additionArenaGroup !== 'undefined') additionArenaGroup.visible = false;
                if (typeof shapeBridgeGroup !== 'undefined') shapeBridgeGroup.visible = false;
                if (typeof colorSplashGroup !== 'undefined') colorSplashGroup.visible = false;
                if (typeof environmentGroup !== 'undefined') environmentGroup.visible = false;
                const mainFloor = scene ? scene.getObjectByName('mainFloor') : null;
                if (mainFloor) mainFloor.visible = false;
                const dpad = document.getElementById('treasure-dpad-bar');
                if (dpad) { dpad.classList.add('hidden'); dpad.classList.remove('flex'); }
                renderSortTopBar();
            }
        };

        const _origStartNewRound = startNewRound;
        window.startNewRound = startNewRound = function () {
            if (gameState.mode === 'categorysort') {
                if (typeof clearCountingObjects === 'function') clearCountingObjects();
                if (typeof numberBlocksGroup !== 'undefined') numberBlocksGroup.clear();
                interactiveBlocks = [];
                gameState.isBusy = false;
                sortState.independentCount = 0;
                sortState.scaffoldedCount = 0;
                sortState.questionPlan = generate10QuestionPlan(sortState.presetId);
                setupSortQuestion(0);
                return;
            }
            clearCatAutoPrompt();
            categorySortGroup.visible = false;
            hideSortModals();
            _origStartNewRound();
        };

        const _origHint = triggerVisualHint;
        window.triggerVisualHint = triggerVisualHint = function (manualClick = false) {
            if (gameState.mode === 'categorysort') {
                if (sortState.roundDone || sortState.quizFinished) return;
                sortState.hadHintThisQ = true;
                if (manualClick && typeof playPopSound === 'function') playPopSound(660);
                const nextUnsorted = sortState.items.find(i => !i.sorted && (!sortState.targetSingleCat || i.info.cat === sortState.targetSingleCat));
                if (nextUnsorted) {
                    nextUnsorted.targetY = 0.92;
                    const z = sortState.zones[nextUnsorted.info.cat];
                    if (z) {
                        z.hintTimer = 2.6;
                        const dirWord = z.side === 'left' ? '左邊' : '右邊';
                        speakCantonese(`試吓將「${nextUnsorted.info.name}」拖去${dirWord}${z.meta.zoneName}啦！`, false);
                    }
                }
                return;
            }
            _origHint(manualClick);
        };

        const _origUpdateRightBtn = updateRightButtonForMode;
        window.updateRightButtonForMode = updateRightButtonForMode = function () {
            _origUpdateRightBtn();
            if (gameState.mode === 'categorysort') {
                const lbl = document.getElementById('right-btn-label');
                const ico = document.getElementById('right-btn-icon');
                if (lbl && ico) {
                    lbl.textContent = sortState.roundDone ? '下一題' : '重聽提示';
                    ico.className = sortState.roundDone ? 'fa-solid fa-forward-step' : 'fa-solid fa-volume-high';
                }
            }
        };

        const _origRightAction = handleRightActionBtn;
        window.handleRightActionBtn = handleRightActionBtn = function () {
            if (gameState.mode === 'categorysort') {
                if (sortState.roundDone) window.nextCategorySortQuestion();
                else speakCantonese(document.getElementById('prompt-text')?.textContent || '', true);
                return;
            }
            _origRightAction();
        };

        const _origAnim = animate;
        let _lastT = performance.now();
        window.animate = animate = function () {
            const now = performance.now();
            const dt = Math.min((now - _lastT) / 1000, 0.1);
            _lastT = now;
            if (!document.hidden && categorySortGroup.visible) updateSortScene(dt, now / 1000);
            _origAnim();
        };
    }

    // 立即掛載 Hooks（消除 250ms 延遲閃動）
    connectToWonderland();
    injectLobbyCards();
    if (document.readyState === 'complete') bindDragEvents();
    else window.addEventListener('load', bindDragEvents);
})();
