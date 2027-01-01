/**
 * Pokédamage - メインアプリケーションロジック
 * (クイズ・ダメージ計算機・ポケモン図鑑・Champions使用率・アンチチート)
 */
(function () {
    'use strict';

    if (typeof tailwind !== 'undefined') {
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: { sans: ['"Noto Sans JP"', 'Inter', 'sans-serif'] }
                }
            }
        };
    }

    // ==========================================
    // 定数・カラー定義・フォールバックSVG
    // ==========================================
    const TYPE_COLORS = {
        "ノーマル": { bg: "bg-slate-400", text: "text-white" },
        "ほのお": { bg: "bg-orange-500", text: "text-white" },
        "みず": { bg: "bg-blue-500", text: "text-white" },
        "でんき": { bg: "bg-amber-400", text: "text-slate-900" },
        "くさ": { bg: "bg-emerald-500", text: "text-white" },
        "こおり": { bg: "bg-cyan-400", text: "text-slate-900" },
        "かくとう": { bg: "bg-rose-600", text: "text-white" },
        "どく": { bg: "bg-purple-500", text: "text-white" },
        "じめん": { bg: "bg-amber-600", text: "text-white" },
        "ひこう": { bg: "bg-indigo-400", text: "text-white" },
        "エスパー": { bg: "bg-pink-500", text: "text-white" },
        "むし": { bg: "bg-lime-500", text: "text-slate-900" },
        "いわ": { bg: "bg-stone-500", text: "text-white" },
        "ゴースト": { bg: "bg-violet-700", text: "text-white" },
        "ドラゴン": { bg: "bg-blue-700", text: "text-white" },
        "あく": { bg: "bg-zinc-800", text: "text-white" },
        "はがね": { bg: "bg-slate-500", text: "text-white" },
        "フェアリー": { bg: "bg-pink-300", text: "text-slate-900" }
    };

    const POKEBALL_FALLBACK_SVG = "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='46' fill='%23ef4444' stroke='%231e293b' stroke-width='6'/%3E%3Cpath d='M 4 50 A 46 46 0 0 0 96 50 Z' fill='%23ffffff' stroke='%231e293b' stroke-width='6'/%3E%3Cline x1='4' y1='50' x2='96' y2='50' stroke='%231e293b' stroke-width='6'/%3E%3Ccircle cx='50' cy='50' r='14' fill='%23ffffff' stroke='%231e293b' stroke-width='6'/%3E%3Ccircle cx='50' cy='50' r='6' fill='%2394a3b8'/%3E%3C/svg%3E";

    const CHAMPIONS_API_BASE = 'https://championsbattledata.com/api';
    const DEX_CACHE_KEY = 'pokedamage_dex_v1';
    const POKETONE_DEX_CACHE_KEYS = ['poketone_clean_v13', 'poketone_clean_v12', 'poketone_clean_v11', 'poketone_clean_v10'];
    const CHAMPIONS_CACHE_KEY = 'pokedamage_champions_singles_v1';
    const POKETONE_CHAMPIONS_PREFIX = 'poketone_champions_v1_';

    const CHAMPIONS_SHOWDOWN_ALIASES = {
        aegislash: 'aegislash-shield', basculegion: 'basculegion-male', basculegionf: 'basculegion-female',
        darmanitan: 'darmanitan-standard', darmanitangalar: 'darmanitan-galar-standard',
        deoxys: 'deoxys-normal', dudunsparce: 'dudunsparce-two-segment', eiscue: 'eiscue-ice',
        enamorus: 'enamorus-incarnate', giratina: 'giratina-altered', gourgeist: 'gourgeist-average',
        indeedee: 'indeedee-male', indeedeef: 'indeedee-female', keldeo: 'keldeo-ordinary',
        landorus: 'landorus-incarnate', lycanroc: 'lycanroc-midday', maushold: 'maushold-family-of-four',
        meloetta: 'meloetta-aria', meowstic: 'meowstic-male', mimikyu: 'mimikyu-disguised',
        minior: 'minior-red-meteor', morpeko: 'morpeko-full-belly', oinkologne: 'oinkologne-male',
        oinkolognef: 'oinkologne-female', oricorio: 'oricorio-baile', palafin: 'palafin-zero',
        pumpkaboo: 'pumpkaboo-average', pyroar: 'pyroar-male', shaymin: 'shaymin-land',
        tatsugiri: 'tatsugiri-curly', thundurus: 'thundurus-incarnate', tornadus: 'tornadus-incarnate',
        toxtricity: 'toxtricity-amped', urshifu: 'urshifu-single-strike',
        urshifurapidstrike: 'urshifu-rapid-strike', wishiwashi: 'wishiwashi-solo', zygarde: 'zygarde-50'
    };

    const COMMON_ITEMS = [
        { en: "None", jp: "なし" },
        { en: "Choice Band", jp: "こだわりハチマキ" },
        { en: "Choice Specs", jp: "こだわりメガネ" },
        { en: "Choice Scarf", jp: "こだわりスカーフ" },
        { en: "Life Orb", jp: "いのちのたま" },
        { en: "Assault Vest", jp: "とつげきチョッキ" },
        { en: "Focus Sash", jp: "きあいのタスキ" },
        { en: "Leftovers", jp: "たべのこし" },
        { en: "Sitrus Berry", jp: "オボンのみ" },
        { en: "Expert Belt", jp: "たつじんのおび" },
        { en: "Eviolite", jp: "しんかのきせき" },
        { en: "Rocky Helmet", jp: "ゴツゴツメット" },
        { en: "Heavy-Duty Boots", jp: "あつぞこブーツ" },
        { en: "Booster Energy", jp: "ブーストエナジー" },
        { en: "Muscle Band", jp: "ちからのハチマキ" },
        { en: "Wise Glasses", jp: "ものしりメガネ" }
    ];

    const COMMON_ABILITIES = [
        { en: "None", jp: "なし / その他" },
        { en: "Huge Power", jp: "ちからもち" },
        { en: "Pure Power", jp: "ヨガパワー" },
        { en: "Adaptability", jp: "てきおうりょく" },
        { en: "Technician", jp: "テクニシャン" },
        { en: "Sheer Force", jp: "ちからずく" },
        { en: "Tough Claws", jp: "かたいツメ" },
        { en: "Iron Fist", jp: "てつのこぶし" },
        { en: "Strong Jaw", jp: "がんじょうあご" },
        { en: "Pixilate", jp: "フェアリースキン" },
        { en: "Aerilate", jp: "スカイスキン" },
        { en: "Guts", jp: "こんじょう" },
        { en: "Hustle", jp: "はりきり" },
        { en: "Multiscale", jp: "マルチスケイル" },
        { en: "Thick Fat", jp: "あついしぼう" },
        { en: "Filter", jp: "フィルター" },
        { en: "Solid Rock", jp: "ハードロック" },
        { en: "Levitate", jp: "ふゆう" },
        { en: "Tinted Lens", jp: "いろめがね" },
        { en: "Sniper", jp: "スナイパー" },
        { en: "Sword of Ruin", jp: "わざわいのつるぎ" },
        { en: "Beads of Ruin", jp: "わざわいのたま" },
        { en: "Tablets of Ruin", jp: "わざわいのおふだ" },
        { en: "Vessel of Ruin", jp: "わざわいのうつわ" }
    ];

    // ==========================================
    // グローバル状態
    // ==========================================
    window.currentAppMode = 'quiz';
    let allPokemonList = [];
    let pokemonBySlug = new Map();
    let pokemonById = new Map();
    let pokemonByShowdown = new Map();

    let championsRankings = [];
    let championsSeasons = [];
    let championsCurrentSeason = 'Current';
    const championsBattleCache = new Map();

    // クイズ状態
    const QUIZ_TARGET_COUNT = 10;
    const QUIZ_INITIAL_COUNT = 2;
    let _quizGenerationToken = 0;
    let quizDifficulty = 'normal'; // 'normal' | 'hard'
    let quizState = {
        active: false,
        finished: false,
        questions: [],
        targetTotal: QUIZ_TARGET_COUNT,
        generatingRemaining: false,
        waitingForNextQuestion: false,
        currentIndex: 0,
        score: 0,
        timeBonusTotal: 0,
        correctCount: 0,
        history: [],
        timerId: null,
        timeRemainingMs: 30000,
        maxTimeMs: 30000,
        answeredCurrent: false,
        leaveWarnings: 0
    };

    // ダメージ計算機状態
    let calcState = {
        atkPokemon: null,
        defPokemon: null,
        atkNatureMod: 1.0,
        defNatureMod: 1.0
    };

    // 図鑑状態
    let pokedexSelectedTypes = new Set();
    let pokedexSelectedForm = null; // 'normal' | 'mega' | 'regional' | 'other' | null
    let pokedexDisplayLimit = 60;
    let pokedexFilteredCache = [];
    let pokedexObserver = null;
    let championsDisplayLimit = 60;

    // 音声
    const sfxDecision = new Audio('sound/decision.mp3');
    const sfxAnswer = new Audio('sound/answer.mp3');
    function playSfx(type) {
        try {
            const audio = type === 'decision' ? sfxDecision : sfxAnswer;
            audio.currentTime = 0;
            audio.volume = 0.5;
            audio.play().catch(() => {});
        } catch { }
    }

    // ==========================================
    // ユーティリティ
    // ==========================================
    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function toKana(str) {
        return String(str || '').replace(/[\u3041-\u3096]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60));
    }

    function toShowdownId(name) {
        return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    function translateTerm(category, rawName) {
        const key = String(rawName || '').trim();
        if (!key || key === 'None') return 'なし';
        const dict = window.CHAMPIONS_I18N_DATA && window.CHAMPIONS_I18N_DATA[category];
        if (dict && dict[key]) return dict[key];
        if (category === 'held_item') {
            const found = COMMON_ITEMS.find(i => i.en === key);
            if (found) return found.jp;
        }
        if (category === 'ability') {
            const found = COMMON_ABILITIES.find(a => a.en === key);
            if (found) return found.jp;
        }
        if (category === 'move' && window.PokeDamageCalc?.MOVE_PRESETS?.[key]) {
            return window.PokeDamageCalc.MOVE_PRESETS[key].jp;
        }
        return key;
    }

    function renderTypeBadgesHtml(types) {
        return (types || []).map(t => {
            const c = TYPE_COLORS[t] || { bg: 'bg-slate-500', text: 'text-white' };
            return `<span class="px-2 py-0.5 rounded-md text-[10px] font-black ${c.bg} ${c.text}">${escapeHtml(t)}</span>`;
        }).join('');
    }

    function getPokemonImageUrl(p) {
        if (!p) return POKEBALL_FALLBACK_SVG;
        if (p.image) return p.image;
        return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png`;
    }

    window.handleImgError = function (imgEl, id) {
        if (!imgEl || imgEl.dataset.errDone) return;
        imgEl.dataset.errDone = '1';
        if (id) {
            imgEl.onerror = function () { this.onerror = null; this.src = POKEBALL_FALLBACK_SVG; };
            imgEl.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
        } else {
            imgEl.src = POKEBALL_FALLBACK_SVG;
        }
    };

    function showMessageModal(title, body) {
        document.getElementById('msg-modal-title').textContent = title;
        document.getElementById('msg-modal-body').textContent = body;
        document.getElementById('msg-modal').classList.remove('hidden');
    }
    window.closeMsgModal = function () {
        document.getElementById('msg-modal').classList.add('hidden');
    };

    // ==========================================
    // データ登録・解決 (PokeAPI + Champions)
    // ==========================================
    function inferFormMeta(p) {
        if (p.formType && p.formLabel) return { formType: p.formType, formLabel: p.formLabel };
        const raw = String(p.rawName || '').toLowerCase();
        if (raw.includes('-mega') || raw.includes('-primal')) return { formType: 'mega', formLabel: 'メガシンカ' };
        if (raw.includes('-alola')) return { formType: 'regional', formLabel: 'アローラ' };
        if (raw.includes('-galar')) return { formType: 'regional', formLabel: 'ガラル' };
        if (raw.includes('-hisui')) return { formType: 'regional', formLabel: 'ヒスイ' };
        if (raw.includes('-paldea')) return { formType: 'regional', formLabel: 'パルデア' };
        if (p.id >= 10000) return { formType: 'other', formLabel: '別フォルム' };
        return { formType: 'normal', formLabel: '通常' };
    }

    function getFormBadgeHtml(p) {
        const { formType, formLabel } = inferFormMeta(p);
        if (formType === 'mega') return `<span class="px-1.5 py-0.5 rounded text-[10px] font-black bg-purple-100 text-purple-700 border border-purple-200">${escapeHtml(formLabel)}</span>`;
        if (formType === 'regional') return `<span class="px-1.5 py-0.5 rounded text-[10px] font-black bg-sky-100 text-sky-700 border border-sky-200">${escapeHtml(formLabel)}</span>`;
        if (formType === 'other') return `<span class="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-700 border border-amber-200">${escapeHtml(formLabel)}</span>`;
        return '';
    }

    function registerPokemon(p) {
        if (!p || !p.id) return;
        const meta = inferFormMeta(p);
        p.formType = meta.formType;
        p.formLabel = meta.formLabel;
        if (!pokemonById.has(p.id)) {
            allPokemonList.push(p);
        } else {
            const idx = allPokemonList.findIndex(x => x.id === p.id);
            if (idx >= 0) allPokemonList[idx] = p;
        }
        pokemonById.set(p.id, p);
        if (p.rawName) {
            pokemonBySlug.set(p.rawName.toLowerCase(), p);
            pokemonByShowdown.set(toShowdownId(p.rawName), p);
        }
        if (p.enName) {
            pokemonByShowdown.set(toShowdownId(p.enName), p);
        }
    }

    function resolvePokemonByShowdown(showdownId, nameEn = '') {
        const sid = toShowdownId(showdownId || nameEn);
        if (pokemonByShowdown.has(sid)) return pokemonByShowdown.get(sid);
        const alias = CHAMPIONS_SHOWDOWN_ALIASES[sid];
        if (alias && pokemonBySlug.has(alias)) return pokemonBySlug.get(alias);
        // 部分一致フォールバック
        for (const [k, v] of pokemonByShowdown.entries()) {
            if (k === sid || k.startsWith(sid)) return v;
        }
        return null;
    }

    async function fetchPokemonFromPokeApi(slugOrId) {
        try {
            const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${slugOrId}`);
            if (!res.ok) return null;
            const data = await res.json();
            const stats = {};
            for (const s of (data.stats || [])) {
                const k = s.stat.name;
                if (k === 'hp') stats.hp = s.base_stat;
                else if (k === 'attack') stats.atk = s.base_stat;
                else if (k === 'defense') stats.def = s.base_stat;
                else if (k === 'special-attack') stats.spa = s.base_stat;
                else if (k === 'special-defense') stats.spd = s.base_stat;
                else if (k === 'speed') stats.spe = s.base_stat;
            }
            const types = (data.types || []).map(t => window.PokeDamageCalc.TYPE_EN_TO_JP[t.type.name] || 'ノーマル');
            let jpName = data.name;
            let baseId = data.id;
            try {
                if (data.species?.url) {
                    const spRes = await fetch(data.species.url);
                    if (spRes.ok) {
                        const spData = await spRes.json();
                        baseId = spData.id || data.id;
                        const ja = spData.names?.find(n => n.language.name === 'ja')?.name
                            || spData.names?.find(n => n.language.name === 'ja-Hrkt')?.name;
                        if (ja) jpName = ja;
                    }
                }
            } catch { }

            // フォルム名サフィックス
            if (data.name.includes('-mega-x')) jpName = `メガ${jpName}X`;
            else if (data.name.includes('-mega-y')) jpName = `メガ${jpName}Y`;
            else if (data.name.includes('-mega')) jpName = `メガ${jpName}`;
            else if (data.name.includes('-alola')) jpName = `${jpName}(アローラ)`;
            else if (data.name.includes('-galar')) jpName = `${jpName}(ガラル)`;
            else if (data.name.includes('-hisui')) jpName = `${jpName}(ヒスイ)`;
            else if (data.name.includes('-paldea')) jpName = `${jpName}(パルデア)`;

            const total = (stats.hp || 0) + (stats.atk || 0) + (stats.def || 0) + (stats.spa || 0) + (stats.spd || 0) + (stats.spe || 0);
            const p = {
                id: data.id,
                baseId,
                rawName: data.name,
                enName: data.name,
                name: jpName,
                types,
                hp: stats.hp, atk: stats.atk, def: stats.def,
                spa: stats.spa, spd: stats.spd, spe: stats.spe,
                total,
                image: data.sprites?.other?.['official-artwork']?.front_default
                    || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${data.id}.png`
            };
            registerPokemon(p);
            return p;
        } catch {
            return null;
        }
    }

    async function ensureChampionsPokemonResolved(rankItem) {
        let found = resolvePokemonByShowdown(rankItem.showdownId, rankItem.name);
        if (found) return found;
        const sid = toShowdownId(rankItem.showdownId);
        const slug = CHAMPIONS_SHOWDOWN_ALIASES[sid] || rankItem.slug || rankItem.name.toLowerCase().replace(/\s+/g, '-');
        found = await fetchPokemonFromPokeApi(slug);
        return found;
    }

    function syncPokedexToLookup(list) {
        if (!Array.isArray(list)) return;
        list.forEach(p => {
            if (!p || !p.id) return;
            registerPokemon(p);
        });
        initDamageCalcDefaults();
        if (window.currentAppMode === 'champions') renderChampionsGrid();
    }
    window.onPokedexDataUpdated = syncPokedexToLookup;

    async function initAppData(forceRefresh = false) {
        // pokedex.jsが構築済みのリストを即座に取り込む
        if (typeof window.getPokedexList === 'function') {
            syncPokedexToLookup(window.getPokedexList());
        }

        // Championsシングルランキング取得 (champions.jsの共通関数を利用)
        if (typeof window.fetchChampionsRankings === 'function') {
            const data = await window.fetchChampionsRankings('Singles', 'Current', forceRefresh);
            championsRankings = data?.rankings || [];
        }

        // クイズ用にTOP50を優先解決
        const topTargets = championsRankings.slice(0, 50);
        const missingTop = topTargets.filter(r => !resolvePokemonByShowdown(r.showdownId, r.name));
        if (missingTop.length > 0) {
            const batchSize = 10;
            for (let i = 0; i < missingTop.length; i += batchSize) {
                const batch = missingTop.slice(i, i + batchSize);
                await Promise.all(batch.map(ensureChampionsPokemonResolved));
            }
        }

        document.getElementById('quiz-start-status').textContent = '準備完了！いつでもクイズを開始できます。';
        initDamageCalcDefaults();
    }

    // ==========================================
    // ナビゲーション・モード切替
    // ==========================================
    window.switchAppMode = function (mode) {
        if (quizState.active && !quizState.finished && mode !== 'quiz') {
            showMessageModal('クイズプレイ中', 'クイズをプレイ中は他のタブに移動できません。中断する場合は右上の「×」ボタンで終了してください。');
            return;
        }
        window.currentAppMode = mode;
        const views = {
            quiz: document.getElementById('quiz-main-view'),
            calc: document.getElementById('calc-sub-view'),
            pokedex: document.getElementById('pokedex-sub-view'),
            champions: document.getElementById('champions-sub-view')
        };
        const activeCls = 'px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md cursor-pointer';
        const inactiveCls = 'px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer';

        for (const k of Object.keys(views)) {
            if (views[k]) views[k].classList.toggle('hidden', k !== mode);
            const btn = document.getElementById(`nav-btn-${k}`);
            if (btn) btn.className = k === mode ? activeCls : inactiveCls;
        }
        const stickyWrapper = document.getElementById('sticky-search-wrapper');
        if (stickyWrapper) stickyWrapper.classList.toggle('hidden', mode !== 'pokedex');

        if (mode === 'pokedex' && typeof filterAndRenderPokemon === 'function') filterAndRenderPokemon();
        if (mode === 'champions' && typeof initOrLoadChampionsUsage === 'function') initOrLoadChampionsUsage();
        if (mode === 'calc') recalculateToolDamage();
    };

    window.setChampionsToCalc = async function (side, showdownId, nameEn) {
        let p = resolvePokemonByShowdown(showdownId, nameEn);
        if (!p) p = await ensureChampionsPokemonResolved({ showdownId, name: nameEn });
        if (!p) {
            showMessageModal('エラー', 'ポケモンデータの取得に失敗しました。');
            return;
        }
        let setup = { pokemon: p, sp: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, nature: 'Serious', item: 'None', ability: 'None', moveName: null };
        try {
            const fmt = typeof currentChampionsFormat !== 'undefined' ? currentChampionsFormat : 'Singles';
            const ssn = typeof currentChampionsSeason !== 'undefined' ? currentChampionsSeason : 'Current';
            const b = typeof fetchChampionsBattleData === 'function'
                ? await fetchChampionsBattleData(fmt, showdownId, ssn)
                : null;
            const rows = b?.rows || [];
            const topNature = rows.find(r => r.category === 'stat_alignment')?.name;
            const topItem = rows.find(r => r.category === 'held_item')?.name;
            const topAbility = rows.find(r => r.category === 'ability')?.name;
            const topSp = rows.find(r => r.category === 'stat_points');
            const topMove = rows.find(r => r.category === 'move')?.name;
            if (topNature && window.PokeDamageCalc.NATURES[topNature]) setup.nature = topNature;
            if (topItem) setup.item = topItem;
            if (topAbility) setup.ability = topAbility;
            if (topSp) {
                setup.sp = {
                    hp: parseInt(topSp.hp_points, 10) || 0,
                    atk: parseInt(topSp.attack_points, 10) || 0,
                    def: parseInt(topSp.defense_points, 10) || 0,
                    spa: parseInt(topSp.sp_atk_points, 10) || 0,
                    spd: parseInt(topSp.sp_def_points, 10) || 0,
                    spe: parseInt(topSp.speed_points, 10) || 0
                };
            }
            if (topMove) setup.moveName = topMove;
        } catch { }

        applySetupToCalcSide(side, setup);
        switchAppMode('calc');
    };

    // ==========================================
    // クイズシステム (10問スコアアタック)
    // ==========================================
    window.selectQuizDifficulty = function (diff) {
        quizDifficulty = diff === 'hard' ? 'hard' : 'normal';
        playSfx('decision');
        const cardN = document.getElementById('quiz-diff-card-normal');
        const cardH = document.getElementById('quiz-diff-card-hard');
        const chkN = document.getElementById('quiz-diff-check-normal');
        const chkH = document.getElementById('quiz-diff-check-hard');
        const lbl = document.getElementById('quiz-diff-active-label');

        const activeCls = 'p-5 rounded-2xl bg-rose-50/40 border-2 border-rose-500 ring-2 ring-rose-500/20 transition-all text-left flex flex-col justify-between gap-3 group cursor-pointer shadow-sm hover:shadow-md';
        const inactiveCls = 'p-5 rounded-2xl bg-white border-2 border-slate-200 hover:border-slate-400 transition-all text-left flex flex-col justify-between gap-3 group cursor-pointer shadow-sm hover:shadow-md';
        const chkActive = 'w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] font-black shadow-xs';
        const chkInactive = 'w-5 h-5 rounded-full bg-slate-200 text-transparent flex items-center justify-center text-[10px] font-black';

        if (quizDifficulty === 'normal') {
            cardN.className = activeCls; cardH.className = inactiveCls;
            chkN.className = chkActive; chkH.className = chkInactive;
            lbl.textContent = '選択中：ノーマルモード (TOP50・30秒・4択)';
        } else {
            cardH.className = activeCls; cardN.className = inactiveCls;
            chkH.className = chkActive; chkN.className = chkInactive;
            lbl.textContent = '選択中：ハードモード (ギリギリ厳選＋ギミック・20秒・2〜3択)';
        }
    };

    function pickWeightedOrTop(rows, category, limit = 3) {
        const list = rows.filter(r => r.category === category).slice(0, limit);
        if (list.length === 0) return null;
        return list[Math.floor(Math.random() * list.length)];
    }

    function parseSpRow(row) {
        if (!row) return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
        return {
            hp: parseInt(row.hp_points, 10) || 0,
            atk: parseInt(row.attack_points, 10) || 0,
            def: parseInt(row.defense_points, 10) || 0,
            spa: parseInt(row.sp_atk_points, 10) || 0,
            spd: parseInt(row.sp_def_points, 10) || 0,
            spe: parseInt(row.speed_points, 10) || 0
        };
    }

    const HARD_CHOICE_ORDER = ['ohko', 'rand1_high', 'rand1_low', '2hko', 'rand2', '3+'];
    const HARD_CHOICE_DEFS = {
        ohko: { key: 'ohko', label: '確定1発 (100%)' },
        rand1_high: { key: 'rand1_high', label: '乱数1発 (50%以上)' },
        rand1_low: { key: 'rand1_low', label: '乱数1発 (50%未満)' },
        '2hko': { key: '2hko', label: '確定2発' },
        rand2: { key: 'rand2', label: '乱数2発' },
        '3+': { key: '3+', label: '確定3発以下' }
    };

    /**
     * ハードモード用: ダメージが1発ライン(100%)または2発ライン(50%)の境界にどれだけ近いかを評価
     */
    function getBorderlineDistance(res) {
        if (!res || res.max <= 0) return 999;
        // 乱数1発・乱数2発は常に境界そのもの (距離0)
        if (res.rand1Tier === 'rand1_high' || res.rand1Tier === 'rand1_low' || res.rand1Tier === 'rand2') {
            return 0;
        }
        const d100 = Math.min(Math.abs(res.minPct - 100), Math.abs(res.maxPct - 100));
        const d50 = Math.min(Math.abs(res.minPct - 50), Math.abs(res.maxPct - 50));
        return Math.min(d100, d50);
    }

    function isHardBorderlineResult(res) {
        if (!res || res.max <= 0) return false;
        const { rand1Tier, minPct, maxPct } = res;
        // 1発ライン超ギリギリ (確定1発でもmin 100〜116%、乱数1発、確定2発でもmax 84〜99.9%)
        if (rand1Tier === 'rand1_high' || rand1Tier === 'rand1_low') return true;
        if (rand1Tier === 'ohko' && minPct <= 116) return true;
        if (rand1Tier === '2hko' && maxPct >= 84) return true;
        // 2発ライン超ギリギリ (確定2発でもmin 50〜58%、乱数2発、確定3発でもmax 42〜49.9%)
        if (rand1Tier === 'rand2') return true;
        if (rand1Tier === '2hko' && minPct <= 58) return true;
        if (rand1Tier === '3+' && maxPct >= 42) return true;
        return false;
    }

    /**
     * 問題ごとの実ダメージに応じて、ギリギリ迷う隣接の2〜3択を動的生成する
     */
    function buildHardChoicesForResult(res) {
        const { rand1Tier, minPct, maxPct, ohkoProb } = res;
        let keys;

        if (rand1Tier === 'ohko') {
            keys = minPct <= 108 ? ['ohko', 'rand1_high', 'rand1_low'] : ['ohko', 'rand1_high'];
        } else if (rand1Tier === 'rand1_high') {
            if (minPct >= 93) {
                keys = ['ohko', 'rand1_high'];
            } else if (ohkoProb >= 75) {
                keys = ['ohko', 'rand1_high', 'rand1_low'];
            } else {
                keys = maxPct < 110 ? ['ohko', 'rand1_high', 'rand1_low'] : ['rand1_high', 'rand1_low'];
            }
        } else if (rand1Tier === 'rand1_low') {
            if (ohkoProb >= 31.3) {
                keys = ['rand1_high', 'rand1_low', '2hko'];
            } else if (maxPct <= 104) {
                keys = ['rand1_low', '2hko'];
            } else {
                keys = ['rand1_high', 'rand1_low', '2hko'];
            }
        } else if (rand1Tier === '2hko') {
            if (maxPct >= 92) {
                keys = ['rand1_low', '2hko'];
            } else if (maxPct >= 82) {
                keys = ['rand1_high', 'rand1_low', '2hko'];
            } else if (minPct <= 54) {
                keys = ['2hko', 'rand2'];
            } else if (minPct <= 60) {
                keys = ['2hko', 'rand2', '3+'];
            } else {
                // 中間帯でも近い方の境界に絞る
                keys = (100 - maxPct) <= (minPct - 50) ? ['rand1_low', '2hko'] : ['2hko', 'rand2'];
            }
        } else if (rand1Tier === 'rand2') {
            if (minPct >= 46 && maxPct >= 55) {
                keys = ['2hko', 'rand2'];
            } else if (maxPct <= 54) {
                keys = ['rand2', '3+'];
            } else {
                keys = ['2hko', 'rand2', '3+'];
            }
        } else {
            // '3+'
            keys = maxPct >= 45 ? ['rand2', '3+'] : ['2hko', 'rand2', '3+'];
        }

        // 正解キーを必ず含め、重複排除＆強さ順に並べる
        const set = new Set(keys);
        set.add(rand1Tier);
        return HARD_CHOICE_ORDER.filter(k => set.has(k)).map(k => HARD_CHOICE_DEFS[k]);
    }

    function getCachedQuizPool(pool) {
        if (!Array.isArray(pool) || pool.length === 0) return [];
        const hasBattleFn = typeof hasFreshChampionsBattleCache === 'function';
        const hasLearnsetFn = typeof window.PokeDamageCalc?.hasCachedLearnset === 'function';
        return pool.filter(r => {
            if (!r || !r.showdownId) return false;
            const battleOk = hasBattleFn ? hasFreshChampionsBattleCache('Singles', r.showdownId, 'Current') : false;
            if (!battleOk) return false;
            const p = resolvePokemonByShowdown(r.showdownId, r.name);
            return Boolean(p && (!hasLearnsetFn || window.PokeDamageCalc.hasCachedLearnset(p)));
        });
    }

    function pickRandomPair(sourcePool, secondaryPool = null) {
        if (!Array.isArray(sourcePool) || sourcePool.length === 0) return [null, null];
        const atk = sourcePool[Math.floor(Math.random() * sourcePool.length)];
        const defPool = (secondaryPool && secondaryPool.length >= 2) ? secondaryPool : sourcePool;
        const def = defPool[Math.floor(Math.random() * defPool.length)];
        return [atk, def];
    }

    async function prefetchOneNewPokemon(pool) {
        const cachedSet = new Set(getCachedQuizPool(pool).map(r => r.showdownId));
        const uncached = pool.filter(r => r && r.showdownId && !cachedSet.has(r.showdownId));
        if (uncached.length === 0) return;
        const pick = uncached[Math.floor(Math.random() * uncached.length)];
        try {
            const p = await ensureChampionsPokemonResolved(pick);
            await Promise.all([
                fetchChampionsBattleData('Singles', pick.showdownId, 'Current').catch(() => null),
                p ? window.PokeDamageCalc.fetchPokemonLearnset(p).catch(() => null) : Promise.resolve(null)
            ]);
        } catch { }
    }

    async function evaluateSingleQuizCandidate(pool, isHard, usedPairKeys, atkOverride = null, defOverride = null) {
        const atkRank = atkOverride || pool[Math.floor(Math.random() * pool.length)];
        const defRank = defOverride || pool[Math.floor(Math.random() * pool.length)];
        if (!atkRank || !defRank || atkRank.showdownId === defRank.showdownId) return null;

        const pairKey = `${atkRank.showdownId}>${defRank.showdownId}`;
        if (usedPairKeys && usedPairKeys.has(pairKey)) return null;

        const [atkPoke, defPoke] = await Promise.all([
            ensureChampionsPokemonResolved(atkRank),
            ensureChampionsPokemonResolved(defRank)
        ]);
        if (!atkPoke || !defPoke) return null;

        let atkBattle, defBattle, atkLearnset;
        try {
            [atkBattle, defBattle, atkLearnset] = await Promise.all([
                fetchChampionsBattleData('Singles', atkRank.showdownId, 'Current'),
                fetchChampionsBattleData('Singles', defRank.showdownId, 'Current'),
                window.PokeDamageCalc.fetchPokemonLearnset(atkPoke)
            ]);
        } catch { return null; }

        const atkRows = atkBattle?.rows || [];
        const defRows = defBattle?.rows || [];

        // 攻撃側が実際に覚える、採用率上位のメジャーな攻撃技を選出
        const allMoveRows = atkRows
            .filter(r => r.category === 'move')
            .sort((a, b) => (parseFloat(b.percentage_value) || 0) - (parseFloat(a.percentage_value) || 0));

        let majorRows = allMoveRows.filter(r => (parseFloat(r.percentage_value) || 0) >= 15);
        if (majorRows.length < 3) {
            majorRows = allMoveRows.slice(0, isHard ? 5 : 4);
        } else {
            majorRows = majorRows.slice(0, isHard ? 6 : 4);
        }

        // 技データの取得をPromise.allで完全並列化（直列awaitボトルネックを解消）
        const learnableRows = majorRows.filter(mr => window.PokeDamageCalc.doesPokemonLearnMove(atkLearnset, mr.name));
        const moveDetails = await Promise.all(
            learnableRows.map(mr => window.PokeDamageCalc.fetchMoveData(mr.name).then(md => ({ mr, md })))
        );
        const validMoves = [];
        for (const { mr, md } of moveDetails) {
            if (md && md.category !== 'status' && md.power > 0) {
                validMoves.push({ move: md, weight: Math.max(10, parseFloat(mr.percentage_value) || 20) });
            }
        }

        let fallbackMoves = [];
        if (validMoves.length === 0 && atkLearnset && atkLearnset.size > 0) {
            const presetKeys = Object.keys(window.PokeDamageCalc.MOVE_PRESETS).filter(k =>
                window.PokeDamageCalc.doesPokemonLearnMove(atkLearnset, k)
            );
            const stabKeys = presetKeys.filter(k => (atkPoke.types || []).includes(window.PokeDamageCalc.MOVE_PRESETS[k].type));
            const pickPool = stabKeys.length > 0 ? stabKeys : presetKeys;
            fallbackMoves = pickPool.map(pk => ({ move: { nameEn: pk, ...window.PokeDamageCalc.MOVE_PRESETS[pk] }, weight: 20 }));
        }

        const movePool = validMoves.length > 0 ? validMoves : fallbackMoves;
        if (movePool.length === 0) return null;

        const atkNature = pickWeightedOrTop(atkRows, 'stat_alignment', 3)?.name || 'Serious';
        const defNature = pickWeightedOrTop(defRows, 'stat_alignment', 3)?.name || 'Serious';
        const atkItem = pickWeightedOrTop(atkRows, 'held_item', 3)?.name || 'None';
        const defItem = pickWeightedOrTop(defRows, 'held_item', 3)?.name || 'None';
        const atkAbility = pickWeightedOrTop(atkRows, 'ability', 2)?.name || 'None';
        const defAbility = pickWeightedOrTop(defRows, 'ability', 2)?.name || 'None';
        const atkSp = parseSpRow(pickWeightedOrTop(atkRows, 'stat_points', 3));
        const defSp = parseSpRow(pickWeightedOrTop(defRows, 'stat_points', 3));

        // ハードモードではこの対面で使える全メジャー技を総当たりし、一番ギリギリの技・ギミックを優先採用
        const movesToTest = isHard
            ? movePool.map(v => v.move).sort(() => Math.random() - 0.5)
            : [(() => {
                const totalWeight = movePool.reduce((s, v) => s + v.weight, 0);
                let r = Math.random() * totalWeight;
                for (const v of movePool) {
                    r -= v.weight;
                    if (r <= 0) return v.move;
                }
                return movePool[0].move;
            })()];

        let best = null;
        let bestDist = Infinity;

        for (const chosenMove of movesToTest) {
            const field = { weather: 'none', terrain: 'none', isCrit: false, reflect: false, lightScreen: false };
            const atkStage = { atk: 0, spa: 0 };
            const defStage = { def: 0, spd: 0 };

            if (isHard && Math.random() < 0.45) {
                const roll = Math.random();
                if (roll < 0.2) field.isCrit = true;
                else if (roll < 0.4) field.weather = Math.random() < 0.5 ? 'sun' : 'rain';
                else if (roll < 0.6) {
                    if (chosenMove.category === 'physical') field.reflect = true;
                    else field.lightScreen = true;
                } else if (roll < 0.85) {
                    if (chosenMove.category === 'physical') atkStage.atk = 1;
                    else atkStage.spa = 1;
                } else {
                    field.terrain = 'electric';
                }
            }

            const atkSetup = { pokemon: atkPoke, baseStats: atkPoke, types: atkPoke.types, sp: atkSp, nature: atkNature, item: atkItem, ability: atkAbility, stage: atkStage };
            const defSetup = { pokemon: defPoke, baseStats: defPoke, types: defPoke.types, sp: defSp, nature: defNature, item: defItem, ability: defAbility, stage: defStage };

            const calcResult = window.PokeDamageCalc.calculateDamage({
                attacker: atkSetup,
                defender: defSetup,
                move: chosenMove,
                field
            });

            if (calcResult.max === 0 && (isHard || Math.random() < 0.85)) continue;

            const candidate = {
                pairKey,
                attacker: atkSetup,
                defender: defSetup,
                move: chosenMove,
                field,
                calcResult
            };

            if (!isHard) {
                return candidate;
            }

            const dist = getBorderlineDistance(calcResult);
            if (dist < bestDist) {
                bestDist = dist;
                best = candidate;
            }
            if (isHardBorderlineResult(calcResult)) {
                return candidate;
            }
        }
        return best;
    }

    async function buildQuizQuestion(pool, isHard, usedPairKeys, preferCached = true) {
        const cachedPool = preferCached ? getCachedQuizPool(pool) : [];
        const useCachedFirst = cachedPool.length >= 6;

        if (!isHard) {
            // キャッシュ済みが十分あれば約65%で即座にキャッシュ利用、残りで新規ポケモンも取り込む
            for (let attempt = 0; attempt < 18; attempt++) {
                let atk = null, def = null;
                if (useCachedFirst && Math.random() < 0.65) {
                    [atk, def] = pickRandomPair(cachedPool);
                }
                const c = await evaluateSingleQuizCandidate(pool, false, usedPairKeys, atk, def);
                if (c) return c;
            }
            return null;
        }

        // ハードモード: まず手元キャッシュ同士で爆速ローカル探索（0ms級）し、足りなければ並列新規取得
        let bestFallback = null;
        let bestFallbackDist = Infinity;

        if (useCachedFirst) {
            const cachedRounds = 6;
            const cachedBatch = 4;
            for (let round = 0; round < cachedRounds; round++) {
                const results = await Promise.all(
                    Array.from({ length: cachedBatch }, () => {
                        // 25%は片側をランダムにして多様性も確保
                        const mixNew = Math.random() < 0.25;
                        const [atk, def] = mixNew
                            ? pickRandomPair(cachedPool, pool)
                            : pickRandomPair(cachedPool);
                        return evaluateSingleQuizCandidate(pool, true, usedPairKeys, atk, def);
                    })
                );
                for (const c of results) {
                    if (!c) continue;
                    if (isHardBorderlineResult(c.calcResult)) return c;
                    const dist = getBorderlineDistance(c.calcResult);
                    if (dist < bestFallbackDist) {
                        bestFallbackDist = dist;
                        bestFallback = c;
                    }
                }
            }
        }

        const maxRounds = useCachedFirst ? 6 : 12;
        const batchSize = 3;
        for (let round = 0; round < maxRounds; round++) {
            const results = await Promise.all(
                Array.from({ length: batchSize }, () => evaluateSingleQuizCandidate(pool, true, usedPairKeys))
            );
            for (const c of results) {
                if (!c) continue;
                if (isHardBorderlineResult(c.calcResult)) return c;
                const dist = getBorderlineDistance(c.calcResult);
                if (dist < bestFallbackDist) {
                    bestFallbackDist = dist;
                    bestFallback = c;
                }
            }
        }
        return bestFallback;
    }

    function updateNextButtonPendingState() {
        const nextBtn = document.getElementById('q-next-btn');
        if (!nextBtn) return;
        const hasNextReady = quizState.currentIndex + 1 < quizState.questions.length;
        const isFinalTarget = quizState.currentIndex + 1 >= quizState.targetTotal;
        if (isFinalTarget || (!quizState.generatingRemaining && !hasNextReady)) {
            nextBtn.disabled = false;
            nextBtn.innerHTML = '<span>結果を見る</span><i class="fa-solid fa-trophy"></i>';
        } else if (quizState.waitingForNextQuestion && !hasNextReady) {
            nextBtn.disabled = true;
            nextBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>次の問題を準備中...</span>';
        } else {
            nextBtn.disabled = false;
            nextBtn.innerHTML = '<span>次の問題へ</span><i class="fa-solid fa-arrow-right"></i>';
        }
    }

    async function fillRemainingQuestionsInBackground(token, pool, isHard, usedPairKeys) {
        while (token === _quizGenerationToken && quizState.active && quizState.questions.length < quizState.targetTotal) {
            const q = await buildQuizQuestion(pool, isHard, usedPairKeys, true);
            if (token !== _quizGenerationToken || !quizState.active) break;

            if (q) {
                if (q.pairKey) usedPairKeys.add(q.pairKey);
                quizState.questions.push(q);
                // もしユーザーが次問待機中だったら即座に表示
                if (quizState.waitingForNextQuestion && quizState.currentIndex + 1 < quizState.questions.length) {
                    quizState.waitingForNextQuestion = false;
                    quizState.currentIndex++;
                    renderCurrentQuizQuestion();
                } else {
                    updateNextButtonPendingState();
                }
            }

            // 裏で少しずつ未取得ポケモンも補充して多様性を広げる
            if (token === _quizGenerationToken && quizState.active) {
                prefetchOneNewPokemon(pool);
            }

            if (!q) break;
        }

        if (token === _quizGenerationToken) {
            quizState.generatingRemaining = false;
            if (quizState.waitingForNextQuestion) {
                quizState.waitingForNextQuestion = false;
                if (quizState.currentIndex + 1 < quizState.questions.length) {
                    quizState.currentIndex++;
                    renderCurrentQuizQuestion();
                } else {
                    finishQuizSession();
                }
            } else {
                updateNextButtonPendingState();
            }
        }
    }

    window.startQuizSession = async function () {
        if (championsRankings.length < 10) {
            showMessageModal('データ準備中', 'Champions使用率データを読み込み中です。数秒待ってからもう一度お試しください。');
            return;
        }
        playSfx('decision');
        const token = ++_quizGenerationToken;

        const startBtn = document.getElementById('quiz-start-btn');
        const origHtml = startBtn.innerHTML;
        startBtn.disabled = true;

        const isHard = quizDifficulty === 'hard';
        const pool = isHard ? championsRankings : championsRankings.slice(0, 50);

        const questions = [];
        const usedPairKeys = new Set();
        const initialCount = Math.min(QUIZ_INITIAL_COUNT, QUIZ_TARGET_COUNT);

        for (let i = 0; i < initialCount; i++) {
            startBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>${isHard ? 'ギリギリ問題を準備中' : '問題を準備中'} (${i + 1} / ${initialCount}問)...</span>`;
            const q = await buildQuizQuestion(pool, isHard, usedPairKeys, true);
            if (token !== _quizGenerationToken) {
                startBtn.disabled = false;
                startBtn.innerHTML = origHtml;
                return;
            }
            if (q) {
                if (q.pairKey) usedPairKeys.add(q.pairKey);
                questions.push(q);
            }
        }

        startBtn.disabled = false;
        startBtn.innerHTML = origHtml;

        if (questions.length < 1) {
            showMessageModal('生成エラー', '問題の生成に失敗しました。通信状況をご確認のうえ再試行してください。');
            return;
        }

        quizState = {
            active: true,
            finished: false,
            questions,
            targetTotal: QUIZ_TARGET_COUNT,
            generatingRemaining: questions.length < QUIZ_TARGET_COUNT,
            waitingForNextQuestion: false,
            currentIndex: 0,
            score: 0,
            timeBonusTotal: 0,
            correctCount: 0,
            history: [],
            timerId: null,
            maxTimeMs: isHard ? 20000 : 30000,
            timeRemainingMs: isHard ? 20000 : 30000,
            answeredCurrent: false,
            leaveWarnings: 0
        };

        document.getElementById('quiz-mode-select-screen').classList.add('hidden');
        document.getElementById('quiz-result-screen').classList.add('hidden');
        document.getElementById('quiz-play-screen').classList.remove('hidden');

        renderCurrentQuizQuestion();

        // 3〜10問目をプレイ中に裏で先読み生成
        if (quizState.generatingRemaining) {
            fillRemainingQuestionsInBackground(token, pool, isHard, usedPairKeys);
        }
    };

    function renderCurrentQuizQuestion() {
        const q = quizState.questions[quizState.currentIndex];
        const totalQ = quizState.targetTotal || quizState.questions.length;
        const isHard = quizDifficulty === 'hard';

        quizState.answeredCurrent = false;
        quizState.timeRemainingMs = quizState.maxTimeMs;

        document.getElementById('quiz-q-badge').textContent = `Q${quizState.currentIndex + 1} / ${totalQ}`;
        document.getElementById('quiz-mode-pill').textContent = isHard ? 'ハード (20秒・6択)' : 'ノーマル (30秒・4択)';
        document.getElementById('quiz-score-display').textContent = String(quizState.score);
        document.getElementById('quiz-feedback-panel').classList.add('hidden');

        // 攻撃側
        const atk = q.attacker;
        const atkStats = window.PokeDamageCalc.calcChampionsStats(atk.baseStats, atk.sp, atk.nature);
        document.getElementById('q-atk-img').src = getPokemonImageUrl(atk.pokemon);
        document.getElementById('q-atk-img').onerror = function () { window.handleImgError(this, atk.pokemon.id); };
        document.getElementById('q-atk-name').textContent = atk.pokemon.name;
        document.getElementById('q-atk-types').innerHTML = renderTypeBadgesHtml(atk.types);
        document.getElementById('q-atk-ability').textContent = translateTerm('ability', atk.ability);
        document.getElementById('q-atk-item').textContent = translateTerm('held_item', atk.item);
        document.getElementById('q-atk-nature').textContent = window.PokeDamageCalc.NATURES[atk.nature]?.jp || atk.nature;
        document.getElementById('q-atk-sp').textContent = `A:${atk.sp.atk} / C:${atk.sp.spa}`;

        const isPhys = q.move.category === 'physical';
        const atkStageVal = isPhys ? (atk.stage?.atk || 0) : (atk.stage?.spa || 0);
        const stageStr = atkStageVal > 0 ? ` (+${atkStageVal})` : (atkStageVal < 0 ? ` (${atkStageVal})` : '');
        document.getElementById('q-atk-stat-highlight').textContent = `${isPhys ? 'こうげき' : 'とくこう'} ${isPhys ? atkStats.atk : atkStats.spa}${stageStr}`;

        // 技
        document.getElementById('q-move-name').textContent = q.move.jp || q.move.nameEn;
        const mtColor = TYPE_COLORS[q.move.type] || { bg: 'bg-slate-500', text: 'text-white' };
        const mtEl = document.getElementById('q-move-type');
        mtEl.className = `px-2 py-0.5 rounded-md text-[11px] font-black ${mtColor.bg} ${mtColor.text}`;
        mtEl.textContent = q.move.type;
        document.getElementById('q-move-cat').textContent = isPhys ? '物理' : '特殊';
        document.getElementById('q-move-power').textContent = `威力 ${q.move.power}${q.move.hits > 1 ? `×${q.move.hits}` : ''}`;

        // 防御側
        const def = q.defender;
        const defStats = window.PokeDamageCalc.calcChampionsStats(def.baseStats, def.sp, def.nature);
        document.getElementById('q-def-img').src = getPokemonImageUrl(def.pokemon);
        document.getElementById('q-def-img').onerror = function () { window.handleImgError(this, def.pokemon.id); };
        document.getElementById('q-def-name').textContent = def.pokemon.name;
        document.getElementById('q-def-types').innerHTML = renderTypeBadgesHtml(def.types);
        document.getElementById('q-def-ability').textContent = translateTerm('ability', def.ability);
        document.getElementById('q-def-item').textContent = translateTerm('held_item', def.item);
        document.getElementById('q-def-nature').textContent = window.PokeDamageCalc.NATURES[def.nature]?.jp || def.nature;
        document.getElementById('q-def-sp').textContent = `H:${def.sp.hp} / B:${def.sp.def} / D:${def.sp.spd}`;
        document.getElementById('q-def-stat-highlight').textContent = `HP ${defStats.hp} / ${isPhys ? `ぼうぎょ ${defStats.def}` : `とくぼう ${defStats.spd}`}`;

        // HPバーリセット
        const hpBar = document.getElementById('q-def-hp-bar');
        hpBar.style.width = '100%';
        hpBar.className = 'hp-bar-fill h-full bg-emerald-500 rounded-full';
        document.getElementById('q-def-hp-label').textContent = `${defStats.hp} / ${defStats.hp} (100%)`;
        document.getElementById('q-def-card').classList.remove('animate-hit-shake');

        // 場の状態バッジ
        const badges = [];
        if (q.field.isCrit) badges.push('<span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-black"><i class="fa-solid fa-burst mr-1"></i>急所確定</span>');
        if (q.field.weather === 'sun') badges.push('<span class="px-3 py-1 rounded-full bg-orange-100 text-orange-800 border border-orange-300 text-xs font-black"><i class="fa-solid fa-sun mr-1"></i>にほんばれ</span>');
        if (q.field.weather === 'rain') badges.push('<span class="px-3 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-300 text-xs font-black"><i class="fa-solid fa-cloud-rain mr-1"></i>あめ</span>');
        if (q.field.terrain === 'electric') badges.push('<span class="px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 border border-yellow-300 text-xs font-black"><i class="fa-solid fa-bolt mr-1"></i>エレキフィールド</span>');
        if (q.field.reflect) badges.push('<span class="px-3 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-xs font-black">リフレクターあり</span>');
        if (q.field.lightScreen) badges.push('<span class="px-3 py-1 rounded-full bg-sky-100 text-sky-800 border border-sky-300 text-xs font-black">ひかりのかべあり</span>');

        const fbEl = document.getElementById('quiz-field-badges');
        if (badges.length > 0) {
            fbEl.innerHTML = badges.join('');
            fbEl.classList.remove('hidden');
        } else {
            fbEl.classList.add('hidden');
        }

        // 選択肢描画 (ハードは問題ごとにギリギリ迷う2〜3択を動的生成)
        const choices = isHard
            ? buildHardChoicesForResult(q.calcResult)
            : [
                { key: 'ohko', label: '確定1発 (100%)' },
                { key: 'rand1', label: '乱数1発' },
                { key: '2hko', label: '確定2発' },
                { key: '3+', label: '確定3発以下 (乱2含む)' }
            ];

        document.getElementById('quiz-q-badge').textContent = `Q${quizState.currentIndex + 1} / ${totalQ}`;
        document.getElementById('quiz-mode-pill').textContent = isHard
            ? `ハード (20秒・厳選${choices.length}択)`
            : 'ノーマル (30秒・4択)';

        const container = document.getElementById('quiz-choices-container');
        if (isHard) {
            container.className = choices.length === 2
                ? 'grid grid-cols-2 gap-3 max-w-xl mx-auto w-full'
                : 'grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto w-full';
        } else {
            container.className = 'grid grid-cols-2 sm:grid-cols-4 gap-3';
        }
        container.innerHTML = choices.map(c => `
            <button type="button" data-choice-key="${c.key}" onclick="submitQuizAnswer('${c.key}')"
                class="quiz-choice-btn py-4 px-3 rounded-2xl bg-white border-2 border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 text-slate-800 font-black text-xs sm:text-sm shadow-2xs transition-all cursor-pointer active:scale-95">
                ${escapeHtml(c.label)}
            </button>`).join('');

        startQuestionTimer();
    }

    function startQuestionTimer() {
        clearInterval(quizState.timerId);
        const startAt = Date.now();
        const total = quizState.maxTimeMs;
        const barEl = document.getElementById('quiz-timer-bar');
        const txtEl = document.getElementById('quiz-timer-text');

        quizState.timerId = setInterval(() => {
            if (quizState.answeredCurrent || !quizState.active) {
                clearInterval(quizState.timerId);
                return;
            }
            const elapsed = Date.now() - startAt;
            const rem = Math.max(0, total - elapsed);
            quizState.timeRemainingMs = rem;
            const pct = (rem / total) * 100;

            barEl.style.width = `${pct}%`;
            txtEl.textContent = `${(rem / 1000).toFixed(1)}s`;

            if (pct > 50) {
                barEl.className = 'timer-bar-fill h-full bg-emerald-500 rounded-full';
                txtEl.className = 'text-lg sm:text-xl font-black text-emerald-600 tabular-nums';
            } else if (pct > 25) {
                barEl.className = 'timer-bar-fill h-full bg-amber-500 rounded-full';
                txtEl.className = 'text-lg sm:text-xl font-black text-amber-600 tabular-nums';
            } else {
                barEl.className = 'timer-bar-fill h-full bg-rose-600 rounded-full';
                txtEl.className = 'text-lg sm:text-xl font-black text-rose-600 tabular-nums';
            }

            if (rem <= 0) {
                clearInterval(quizState.timerId);
                submitQuizAnswer('__TIMEOUT__');
            }
        }, 100);
    }

    window.submitQuizAnswer = function (choiceKey) {
        if (quizState.answeredCurrent) return;
        quizState.answeredCurrent = true;
        clearInterval(quizState.timerId);
        playSfx('answer');

        const q = quizState.questions[quizState.currentIndex];
        const res = q.calcResult;
        const isHard = quizDifficulty === 'hard';
        const correctKey = isHard ? res.rand1Tier : res.koCategory;
        const isTimeout = choiceKey === '__TIMEOUT__';
        const isCorrect = !isTimeout && choiceKey === correctKey;

        let gainedBase = 0;
        let gainedBonus = 0;
        if (isCorrect) {
            quizState.correctCount++;
            gainedBase = isHard ? 150 : 100;
            gainedBonus = Math.round((quizState.timeRemainingMs / 1000) * 5);
            quizState.score += gainedBase + gainedBonus;
            quizState.timeBonusTotal += gainedBonus;
        }
        document.getElementById('quiz-score-display').textContent = String(quizState.score);

        // 選択肢ボタンの色付け
        document.querySelectorAll('.quiz-choice-btn').forEach(btn => {
            btn.disabled = true;
            const k = btn.getAttribute('data-choice-key');
            if (k === correctKey) {
                btn.className = 'quiz-choice-btn py-4 px-3 rounded-2xl bg-emerald-500 border-2 border-emerald-600 text-white font-black text-xs sm:text-sm shadow-md';
            } else if (k === choiceKey && !isCorrect) {
                btn.className = 'quiz-choice-btn py-4 px-3 rounded-2xl bg-rose-500 border-2 border-rose-600 text-white font-black text-xs sm:text-sm shadow-md';
            } else {
                btn.className = 'quiz-choice-btn py-4 px-3 rounded-2xl bg-slate-100 border-2 border-slate-200 text-slate-400 font-bold text-xs sm:text-sm opacity-60';
            }
        });

        // 防御側HP減少アニメーション
        const defCard = document.getElementById('q-def-card');
        if (res.max > 0) defCard.classList.add('animate-hit-shake');
        const remHp = Math.max(0, res.maxHp - res.max);
        const remPct = Math.max(0, Math.round((remHp / res.maxHp) * 100));
        const hpBar = document.getElementById('q-def-hp-bar');
        hpBar.style.width = `${remPct}%`;
        hpBar.className = `hp-bar-fill h-full rounded-full ${remPct > 50 ? 'bg-emerald-500' : remPct > 20 ? 'bg-amber-500' : 'bg-rose-600'}`;
        document.getElementById('q-def-hp-label').textContent = `残 ${Math.max(0, res.maxHp - res.max)}〜${Math.max(0, res.maxHp - res.min)} / ${res.maxHp}`;

        // 解説パネル表示
        const fbPanel = document.getElementById('quiz-feedback-panel');
        const fbIcon = document.getElementById('q-fb-icon');
        const fbTitle = document.getElementById('q-fb-title');
        const fbSub = document.getElementById('q-fb-subtitle');

        if (isCorrect) {
            fbPanel.className = 'animate-pop-in bg-white rounded-3xl border-2 border-emerald-400 p-5 shadow-md flex flex-col gap-4';
            fbIcon.className = 'w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl flex-shrink-0';
            fbIcon.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
            fbTitle.className = 'text-lg font-black text-emerald-700';
            fbTitle.textContent = `正解！ +${gainedBase + gainedBonus}pt`;
            fbSub.textContent = `基本点 ${gainedBase}pt ＋ タイムボーナス ${gainedBonus}pt`;
        } else {
            fbPanel.className = 'animate-pop-in bg-white rounded-3xl border-2 border-rose-400 p-5 shadow-md flex flex-col gap-4';
            fbIcon.className = 'w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-xl flex-shrink-0';
            fbIcon.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
            fbTitle.className = 'text-lg font-black text-rose-700';
            fbTitle.textContent = isTimeout ? '時間切れ！' : '不正解…';
            fbSub.textContent = `正解は「${res.koText}」でした`;
        }

        document.getElementById('q-fb-damage').textContent = `${res.min}〜${res.max} (${res.minPct}%〜${res.maxPct}%) / ${res.koText}`;
        document.getElementById('q-fb-notes').innerHTML = (res.notes || []).map(n =>
            `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">${escapeHtml(n)}</span>`
        ).join('');

        quizState.history.push({
            index: quizState.currentIndex,
            question: q,
            isCorrect,
            isTimeout
        });

        updateNextButtonPendingState();
        fbPanel.classList.remove('hidden');
    };

    window.nextQuizQuestion = function () {
        playSfx('decision');
        if (quizState.currentIndex + 1 < quizState.questions.length) {
            quizState.waitingForNextQuestion = false;
            quizState.currentIndex++;
            renderCurrentQuizQuestion();
        } else if (quizState.generatingRemaining && quizState.currentIndex + 1 < quizState.targetTotal) {
            quizState.waitingForNextQuestion = true;
            updateNextButtonPendingState();
        } else {
            finishQuizSession();
        }
    };

    function finishQuizSession() {
        _quizGenerationToken++;
        quizState.active = false;
        quizState.finished = true;
        quizState.generatingRemaining = false;
        quizState.waitingForNextQuestion = false;
        clearInterval(quizState.timerId);

        document.getElementById('quiz-play-screen').classList.add('hidden');
        document.getElementById('quiz-result-screen').classList.remove('hidden');

        const c = quizState.correctCount;
        const total = quizState.questions.length;
        const rank = c >= 9 ? 'S' : c >= 7 ? 'A' : c >= 5 ? 'B' : 'C';
        document.getElementById('res-rank-badge').textContent = rank;
        document.getElementById('res-mode-label').textContent = `${quizDifficulty === 'hard' ? 'ハードモード' : 'ノーマルモード'} (全${total}問)`;
        document.getElementById('res-correct-count').textContent = `${c} / ${total}`;
        document.getElementById('res-total-score').textContent = String(quizState.score);
        document.getElementById('res-time-bonus').textContent = `+${quizState.timeBonusTotal}`;

        document.getElementById('res-history-list').innerHTML = quizState.history.map((h, i) => {
            const q = h.question;
            const res = q.calcResult;
            return `
            <div class="p-3.5 rounded-2xl border ${h.isCorrect ? 'border-emerald-200 bg-emerald-50/30' : 'border-rose-200 bg-rose-50/30'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <span class="w-7 h-7 rounded-lg ${h.isCorrect ? 'bg-emerald-500' : 'bg-rose-500'} text-white text-xs font-black flex items-center justify-center flex-shrink-0">
                        ${i + 1}
                    </span>
                    <div class="min-w-0">
                        <div class="text-xs sm:text-sm font-black text-slate-900 truncate">
                            ${escapeHtml(q.attacker.pokemon.name)} (${escapeHtml(q.move.jp || q.move.nameEn)}) → ${escapeHtml(q.defender.pokemon.name)}
                        </div>
                        <div class="text-[11px] font-bold text-slate-500">
                            ${res.minPct}%〜${res.maxPct}% (${res.koText})
                        </div>
                    </div>
                </div>
                <button type="button" onclick="openHistoryQuestionInCalc(${i})"
                    class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-rose-400 text-slate-700 text-xs font-black cursor-pointer flex-shrink-0">
                    <i class="fa-solid fa-calculator mr-1 text-rose-500"></i>計算機で開く
                </button>
            </div>`;
        }).join('');
    }

    window.abortQuizToSetup = function () {
        _quizGenerationToken++;
        quizState.active = false;
        quizState.finished = false;
        quizState.generatingRemaining = false;
        quizState.waitingForNextQuestion = false;
        clearInterval(quizState.timerId);
        document.getElementById('quiz-play-screen').classList.add('hidden');
        document.getElementById('quiz-result-screen').classList.add('hidden');
        document.getElementById('quiz-mode-select-screen').classList.remove('hidden');
    };

    window.openCurrentQuestionInCalc = function () {
        const q = quizState.questions[quizState.currentIndex];
        if (!q) return;
        loadQuestionToCalc(q);
    };

    window.openHistoryQuestionInCalc = function (idx) {
        const h = quizState.history[idx];
        if (!h) return;
        loadQuestionToCalc(h.question);
    };

    function loadQuestionToCalc(q) {
        _quizGenerationToken++;
        quizState.active = false;
        quizState.finished = true;
        quizState.generatingRemaining = false;
        quizState.waitingForNextQuestion = false;
        clearInterval(quizState.timerId);
        applySetupToCalcSide('atk', {
            pokemon: q.attacker.pokemon,
            nature: q.attacker.nature,
            item: q.attacker.item,
            ability: q.attacker.ability,
            sp: q.attacker.sp,
            stage: q.attacker.stage?.atk || q.attacker.stage?.spa || 0,
            moveName: q.move.nameEn,
            moveObj: q.move
        });
        applySetupToCalcSide('def', {
            pokemon: q.defender.pokemon,
            nature: q.defender.nature,
            item: q.defender.item,
            ability: q.defender.ability,
            sp: q.defender.sp,
            stage: q.defender.stage?.def || q.defender.stage?.spd || 0
        });
        document.getElementById('calc-field-weather').value = q.field.weather || 'none';
        document.getElementById('calc-field-terrain').value = q.field.terrain || 'none';
        document.getElementById('calc-field-crit').checked = Boolean(q.field.isCrit);
        document.getElementById('calc-field-reflect').checked = Boolean(q.field.reflect);
        document.getElementById('calc-field-lightscreen').checked = Boolean(q.field.lightScreen);
        switchAppMode('calc');
    }

    // ==========================================
    // アンチチート (画面離脱検知・DevTools抑止)
    // ==========================================
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && quizState.active && !quizState.finished) {
            quizState.leaveWarnings++;
            const msgEl = document.getElementById('anticheat-message');
            if (quizState.leaveWarnings >= 3) {
                msgEl.textContent = `画面離脱が3回に達したため、フェアプレイ規定によりクイズを終了します。`;
                document.getElementById('anticheat-modal').classList.remove('hidden');
                finishQuizSession();
            } else {
                msgEl.textContent = `クイズプレイ中の別タブ・他アプリへの切り替えは禁止されています。（警告 ${quizState.leaveWarnings} / 3回）`;
                document.getElementById('anticheat-modal').classList.remove('hidden');
            }
        }
    });

    window.dismissAntiCheatModal = function () {
        document.getElementById('anticheat-modal').classList.add('hidden');
    };

    document.addEventListener('contextmenu', e => {
        if (quizState.active && !quizState.finished) e.preventDefault();
    });
    document.addEventListener('keydown', e => {
        if (quizState.active && !quizState.finished) {
            if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(e.key.toUpperCase()))) {
                e.preventDefault();
            }
        }
    });

    // ==========================================
    // ダメージ計算機ツール
    // ==========================================
    function initDamageCalcDefaults() {
        const natures = window.PokeDamageCalc.NATURES;
        const natureHtml = Object.keys(natures).map(k => `<option value="${k}">${natures[k].jp}</option>`).join('');
        const itemHtml = COMMON_ITEMS.map(i => `<option value="${i.en}">${i.jp}</option>`).join('');
        const abilityHtml = COMMON_ABILITIES.map(a => `<option value="${a.en}">${a.jp}</option>`).join('');
        const stageHtml = [6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6].map(s => `<option value="${s}" ${s === 0 ? 'selected' : ''}>${s > 0 ? `+${s}` : s}</option>`).join('');
        const typeHtml = Object.keys(TYPE_COLORS).map(t => `<option value="${t}">${t}</option>`).join('');

        const moves = window.PokeDamageCalc.MOVE_PRESETS;
        const moveHtml = Object.keys(moves).map(k => `<option value="${k}">${moves[k].jp} (${moves[k].type}/${moves[k].power})</option>`).join('');

        ['atk', 'def'].forEach(side => {
            document.getElementById(`calc-${side}-item`).innerHTML = itemHtml;
            document.getElementById(`calc-${side}-ability`).innerHTML = abilityHtml;
            document.getElementById(`calc-${side}-stage`).innerHTML = stageHtml;
        });
        setCalcNatureMod('atk', calcState.atkNatureMod, false);
        setCalcNatureMod('def', calcState.defNatureMod, false);
        document.getElementById('calc-move-type').innerHTML = typeHtml;
        document.getElementById('calc-move-select').innerHTML = moveHtml;

        if (!calcState.atkPokemon && allPokemonList.length > 0) {
            const p1 = allPokemonList.find(p => p.id === 445) || allPokemonList[0];
            const p2 = allPokemonList.find(p => p.id === 151) || allPokemonList[1] || allPokemonList[0];
            applySetupToCalcSide('atk', { pokemon: p1, nature: 'Adamant', sp: { atk: 32 } });
            applySetupToCalcSide('def', { pokemon: p2, nature: 'Bold', sp: { hp: 32, def: 32 } });
            onCalcMoveSelectChange();
        }
    }

    function ensureSelectOption(selectEl, value, label) {
        if (!value) return;
        const exists = Array.from(selectEl.options).some(o => o.value === value);
        if (!exists) {
            const opt = document.createElement('option');
            opt.value = value;
            opt.textContent = label || value;
            selectEl.appendChild(opt);
        }
        selectEl.value = value;
    }

    let _calcMoveUpdateToken = 0;
    const calcDynamicMoves = new Map();
    let calcAllMoveOptions = []; // { move, isMajor }

    function renderCalcMoveOptions(preferredKey = null) {
        const sel = document.getElementById('calc-move-select');
        const catSel = document.getElementById('calc-move-cat');
        if (!sel || !catSel) return;

        const targetCat = catSel.value === 'special' ? 'special' : 'physical';
        let list = calcAllMoveOptions.filter(item => item.move.category === targetCat);
        if (list.length === 0) {
            list = calcAllMoveOptions;
        }

        sel.innerHTML = list.map(({ move: m, isMajor }) => {
            const prefix = isMajor ? '★ ' : '';
            return `<option value="${escapeHtml(m.nameEn)}">${prefix}${escapeHtml(m.jp || m.nameEn)} (${escapeHtml(m.type)}/${m.power})</option>`;
        }).join('');

        if (preferredKey && list.some(item => item.move.nameEn === preferredKey)) {
            sel.value = preferredKey;
        }
        onCalcMoveSelectChange();
    }

    window.onCalcMoveCategoryChange = function () {
        renderCalcMoveOptions(null);
    };

    async function updateCalcMovesForAttacker(pokemon, preferredMoveObj = null, preferredMoveName = null) {
        const token = ++_calcMoveUpdateToken;
        const sel = document.getElementById('calc-move-select');
        const catSel = document.getElementById('calc-move-cat');
        if (!sel || !pokemon) return;

        const learnset = await window.PokeDamageCalc.fetchPokemonLearnset(pokemon);
        if (token !== _calcMoveUpdateToken) return;

        // Champions採用技があれば上位から攻撃技を取得
        const championsMoves = [];
        try {
            const sid = toShowdownId(pokemon.rawName || pokemon.enName || '');
            if (sid && typeof fetchChampionsBattleData === 'function') {
                const fmt = typeof currentChampionsFormat !== 'undefined' ? currentChampionsFormat : 'Singles';
                const ssn = typeof currentChampionsSeason !== 'undefined' ? currentChampionsSeason : 'Current';
                const b = await fetchChampionsBattleData(fmt, sid, ssn).catch(() => null);
                if (token !== _calcMoveUpdateToken) return;
                const moveRows = (b?.rows || []).filter(r => r.category === 'move').slice(0, 8);
                for (const mr of moveRows) {
                    if (!window.PokeDamageCalc.doesPokemonLearnMove(learnset, mr.name)) continue;
                    const md = await window.PokeDamageCalc.fetchMoveData(mr.name);
                    if (md && md.category !== 'status' && md.power > 0) {
                        championsMoves.push(md);
                    }
                }
            }
        } catch { }
        if (token !== _calcMoveUpdateToken) return;

        calcDynamicMoves.clear();
        calcAllMoveOptions = [];
        const addedKeys = new Set();

        const pushOption = (m, isMajor = false) => {
            if (!m || !m.nameEn || addedKeys.has(m.nameEn)) return;
            addedKeys.add(m.nameEn);
            calcDynamicMoves.set(m.nameEn, m);
            calcAllMoveOptions.push({ move: m, isMajor });
        };

        if (preferredMoveObj && preferredMoveObj.nameEn) {
            pushOption(preferredMoveObj, true);
        }
        championsMoves.forEach(m => pushOption(m, true));

        // プリセットのうち、そのポケモンが覚える技のみ追加（タイプ一致を先に）
        const presets = window.PokeDamageCalc.MOVE_PRESETS;
        const learnablePresetKeys = Object.keys(presets).filter(k =>
            window.PokeDamageCalc.doesPokemonLearnMove(learnset, k)
        );
        const stabKeys = learnablePresetKeys.filter(k => (pokemon.types || []).includes(presets[k].type));
        const otherKeys = learnablePresetKeys.filter(k => !(pokemon.types || []).includes(presets[k].type));

        stabKeys.forEach(k => pushOption({ nameEn: k, ...presets[k] }, false));
        otherKeys.forEach(k => pushOption({ nameEn: k, ...presets[k] }, false));

        if (calcAllMoveOptions.length === 0) {
            Object.keys(presets).forEach(k => pushOption({ nameEn: k, ...presets[k] }, false));
        }

        // 優先技または攻撃実数値に合わせて初期分類を決定
        let targetKey = null;
        if (preferredMoveObj && preferredMoveObj.nameEn && addedKeys.has(preferredMoveObj.nameEn)) {
            targetKey = preferredMoveObj.nameEn;
            if (catSel && preferredMoveObj.category) catSel.value = preferredMoveObj.category;
        } else if (preferredMoveName && addedKeys.has(preferredMoveName)) {
            targetKey = preferredMoveName;
            const pm = calcDynamicMoves.get(preferredMoveName);
            if (catSel && pm?.category) catSel.value = pm.category;
        } else if (catSel) {
            const firstMajor = calcAllMoveOptions[0]?.move;
            if (firstMajor?.category) {
                catSel.value = firstMajor.category;
            } else {
                catSel.value = (pokemon.atk || 0) >= (pokemon.spa || 0) ? 'physical' : 'special';
            }
        }

        renderCalcMoveOptions(targetKey);
    }

    window.setCalcSpValue = function (inputId, val) {
        const el = document.getElementById(inputId);
        if (!el) return;
        el.value = String(val);
        recalculateToolDamage();
    };

    window.setCalcNatureMod = function (side, mod, shouldRecalc = true) {
        const val = Number(mod) === 1.1 ? 1.1 : (Number(mod) === 0.9 ? 0.9 : 1.0);
        if (side === 'atk') calcState.atkNatureMod = val;
        else calcState.defNatureMod = val;

        const grp = document.getElementById(`calc-${side}-nature-group`);
        if (grp) {
            grp.querySelectorAll('button[data-mod]').forEach(btn => {
                const bm = Number(btn.getAttribute('data-mod'));
                const active = bm === val;
                if (active) {
                    const activeColor = val === 1.1
                        ? 'bg-rose-600 text-white shadow-xs'
                        : (val === 0.9 ? 'bg-sky-600 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs');
                    btn.className = `py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${activeColor}`;
                } else {
                    btn.className = 'py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer text-slate-600 hover:text-slate-900';
                }
            });
        }
        if (shouldRecalc) recalculateToolDamage();
    };

    function natureToModForSide(side, natureName) {
        const n = window.PokeDamageCalc.NATURES[natureName];
        if (!n) return 1.0;
        const keys = side === 'atk' ? ['atk', 'spa'] : ['def', 'spd'];
        if (keys.includes(n.up)) return 1.1;
        if (keys.includes(n.down)) return 0.9;
        return 1.0;
    }

    function applySetupToCalcSide(side, setup) {
        if (!setup || !setup.pokemon) return;
        const p = setup.pokemon;
        if (side === 'atk') calcState.atkPokemon = p;
        else calcState.defPokemon = p;

        document.getElementById(`calc-${side}-search`).value = p.name;
        document.getElementById(`calc-${side}-img`).src = getPokemonImageUrl(p);
        document.getElementById(`calc-${side}-img`).onerror = function () { window.handleImgError(this, p.id); };
        document.getElementById(`calc-${side}-types`).innerHTML = renderTypeBadgesHtml(p.types);

        if (setup.natureMod !== undefined) setCalcNatureMod(side, setup.natureMod, false);
        else if (setup.nature) setCalcNatureMod(side, natureToModForSide(side, setup.nature), false);
        if (setup.item) ensureSelectOption(document.getElementById(`calc-${side}-item`), setup.item, translateTerm('held_item', setup.item));
        if (setup.ability) ensureSelectOption(document.getElementById(`calc-${side}-ability`), setup.ability, translateTerm('ability', setup.ability));
        if (setup.stage !== undefined) document.getElementById(`calc-${side}-stage`).value = String(setup.stage);

        const sp = setup.sp || {};
        if (side === 'atk') {
            document.getElementById('calc-atk-sp-atk').value = sp.atk ?? 32;
            document.getElementById('calc-atk-sp-spa').value = sp.spa ?? 0;
            if (setup.moveObj) {
                const m = setup.moveObj;
                calcDynamicMoves.set(m.nameEn, m);
                ensureSelectOption(document.getElementById('calc-move-select'), m.nameEn, `${m.jp || m.nameEn} (${m.type}/${m.power})`);
                document.getElementById('calc-move-power').value = m.power;
                document.getElementById('calc-move-type').value = m.type;
                document.getElementById('calc-move-cat').value = m.category;
            }
            updateCalcMovesForAttacker(p, setup.moveObj || null, setup.moveName || null);
        } else {
            document.getElementById('calc-def-sp-hp').value = sp.hp ?? 32;
            document.getElementById('calc-def-sp-def').value = sp.def ?? 0;
            document.getElementById('calc-def-sp-spd').value = sp.spd ?? 0;
        }
        recalculateToolDamage();
    }

    window.onCalcMoveSelectChange = function () {
        const key = document.getElementById('calc-move-select').value;
        const m = calcDynamicMoves.get(key) || window.PokeDamageCalc.MOVE_PRESETS[key];
        if (m) {
            document.getElementById('calc-move-power').value = m.power;
            document.getElementById('calc-move-type').value = m.type;
            document.getElementById('calc-move-cat').value = m.category;
        }
        recalculateToolDamage();
    };

    window.onCalcPokemonSearch = function (side, query) {
        const dd = document.getElementById(`calc-${side}-dropdown`);
        const q = toKana(String(query || '').trim().toLowerCase());
        const matches = allPokemonList.filter(p => !q || toKana(p.name.toLowerCase()).includes(q) || String(p.id) === q).slice(0, 25);
        if (matches.length === 0) {
            dd.classList.add('hidden');
            return;
        }
        dd.innerHTML = matches.map(p => `
            <button type="button" onmousedown="selectCalcPokemon('${side}', ${p.id})"
                class="w-full px-3 py-2 text-left hover:bg-rose-50 flex items-center gap-2 text-xs font-bold border-b border-slate-100 last:border-0 cursor-pointer">
                <img src="${getPokemonImageUrl(p)}" class="w-7 h-7 object-contain">
                <span class="truncate">${escapeHtml(p.name)}</span>
            </button>`).join('');
        dd.classList.remove('hidden');
    };

    window.selectCalcPokemon = function (side, id) {
        const p = pokemonById.get(id);
        document.getElementById(`calc-${side}-dropdown`).classList.add('hidden');
        if (p) applySetupToCalcSide(side, { pokemon: p });
    };

    document.addEventListener('click', e => {
        if (!e.target.closest('#calc-atk-search') && !e.target.closest('#calc-atk-dropdown')) {
            document.getElementById('calc-atk-dropdown')?.classList.add('hidden');
        }
        if (!e.target.closest('#calc-def-search') && !e.target.closest('#calc-def-dropdown')) {
            document.getElementById('calc-def-dropdown')?.classList.add('hidden');
        }
    });

    window.swapCalcSides = function () {
        const tmp = calcState.atkPokemon;
        const tmp2 = calcState.defPokemon;
        if (!tmp || !tmp2) return;
        applySetupToCalcSide('atk', { pokemon: tmp2 });
        applySetupToCalcSide('def', { pokemon: tmp });
    };

    window.recalculateToolDamage = function () {
        if (!calcState.atkPokemon || !calcState.defPokemon) return;
        const atkSp = {
            atk: parseInt(document.getElementById('calc-atk-sp-atk').value, 10) || 0,
            spa: parseInt(document.getElementById('calc-atk-sp-spa').value, 10) || 0
        };
        const defSp = {
            hp: parseInt(document.getElementById('calc-def-sp-hp').value, 10) || 0,
            def: parseInt(document.getElementById('calc-def-sp-def').value, 10) || 0,
            spd: parseInt(document.getElementById('calc-def-sp-spd').value, 10) || 0
        };

        const atkNatureMod = calcState.atkNatureMod ?? 1.0;
        const defNatureMod = calcState.defNatureMod ?? 1.0;

        const atkStats = window.PokeDamageCalc.calcChampionsStats(calcState.atkPokemon, atkSp, atkNatureMod);
        const defStats = window.PokeDamageCalc.calcChampionsStats(calcState.defPokemon, defSp, defNatureMod);

        document.getElementById('calc-atk-stat-atk').textContent = atkStats.atk;
        document.getElementById('calc-atk-stat-spa').textContent = atkStats.spa;
        document.getElementById('calc-def-stat-hp').textContent = defStats.hp;
        document.getElementById('calc-def-stat-def').textContent = defStats.def;
        document.getElementById('calc-def-stat-spd').textContent = defStats.spd;

        document.getElementById('calc-atk-sp-total').textContent = `表示合計: ${atkSp.atk + atkSp.spa} / 66`;
        document.getElementById('calc-def-sp-total').textContent = `表示合計: ${defSp.hp + defSp.def + defSp.spd} / 66`;

        const atkStageVal = parseInt(document.getElementById('calc-atk-stage').value, 10) || 0;
        const defStageVal = parseInt(document.getElementById('calc-def-stage').value, 10) || 0;
        const moveKey = document.getElementById('calc-move-select').value;
        const preset = calcDynamicMoves.get(moveKey) || window.PokeDamageCalc.MOVE_PRESETS[moveKey] || {};

        const res = window.PokeDamageCalc.calculateDamage({
            attacker: {
                baseStats: calcState.atkPokemon,
                types: calcState.atkPokemon.types,
                sp: atkSp,
                natureMod: atkNatureMod,
                item: document.getElementById('calc-atk-item').value,
                ability: document.getElementById('calc-atk-ability').value,
                stage: { atk: atkStageVal, spa: atkStageVal },
                burned: document.getElementById('calc-atk-burned').checked
            },
            defender: {
                baseStats: calcState.defPokemon,
                types: calcState.defPokemon.types,
                sp: defSp,
                natureMod: defNatureMod,
                item: document.getElementById('calc-def-item').value,
                ability: document.getElementById('calc-def-ability').value,
                stage: { def: defStageVal, spd: defStageVal }
            },
            move: {
                ...preset,
                nameEn: moveKey,
                power: parseInt(document.getElementById('calc-move-power').value, 10) || 0,
                type: document.getElementById('calc-move-type').value,
                category: document.getElementById('calc-move-cat').value
            },
            field: {
                weather: document.getElementById('calc-field-weather').value,
                terrain: document.getElementById('calc-field-terrain').value,
                isCrit: document.getElementById('calc-field-crit').checked,
                reflect: document.getElementById('calc-field-reflect').checked,
                lightScreen: document.getElementById('calc-field-lightscreen').checked
            }
        });

        document.getElementById('calc-res-maxhp').textContent = res.maxHp;
        document.getElementById('calc-res-ko').textContent = res.koText;
        document.getElementById('calc-res-dmg-range').textContent = `${res.min} 〜 ${res.max} ダメージ`;
        document.getElementById('calc-res-pct-range').textContent = `${res.minPct}% 〜 ${res.maxPct}%`;

        // HPバー2重アニメーション
        const remMinPct = Math.max(0, 100 - res.maxPct);
        const remMaxPct = Math.max(0, 100 - res.minPct);
        const minBar = document.getElementById('calc-res-hp-min-bar');
        const maxBar = document.getElementById('calc-res-hp-max-bar');
        minBar.style.width = `${remMinPct}%`;
        maxBar.style.width = `${remMaxPct}%`;
        const barColor = remMinPct > 50 ? 'bg-emerald-500' : remMinPct > 20 ? 'bg-amber-500' : 'bg-rose-600';
        minBar.className = `hp-bar-fill absolute left-0 top-0 h-full ${barColor}`;

        // 16段階乱数一覧
        document.getElementById('calc-res-rolls').innerHTML = res.rolls.map((d, idx) => {
            const lethal = d >= res.maxHp;
            return `<div class="px-2 py-1.5 rounded-lg text-center font-mono text-xs font-black border ${lethal ? 'bg-rose-50 border-rose-400 text-rose-700' : 'bg-slate-50 border-slate-200 text-slate-700'}" title="乱数 ${85 + idx}%">
                ${d}
            </div>`;
        }).join('');

        document.getElementById('calc-res-notes').innerHTML = (res.notes.length > 0 ? res.notes : ['補正なし']).map(n =>
            `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">${escapeHtml(n)}</span>`
        ).join('');
    };

    // 外部公開（HTMLのonclickから参照される関数）
    window.pokemonById = pokemonById;
    window.applySetupToCalcSide = applySetupToCalcSide;

    // 起動
    document.addEventListener('DOMContentLoaded', () => {
        initAppData(false);
    });
})();
