/**
 * Pokédamage - Pokémon Champions ダメージ計算エンジン (Lv.50 / SP 0-32制 / シングルバトル)
 */
(function (global) {
    'use strict';

    // 18タイプ相性表（攻撃タイプ -> 防御タイプ -> 倍率）
    const TYPE_CHART = {
        "ノーマル": { "いわ": 0.5, "ゴースト": 0, "はがね": 0.5 },
        "ほのお": { "ほのお": 0.5, "みず": 0.5, "くさ": 2, "こおり": 2, "むし": 2, "いわ": 0.5, "ドラゴン": 0.5, "はがね": 2 },
        "みず": { "ほのお": 2, "みず": 0.5, "くさ": 0.5, "じめん": 2, "いわ": 2, "ドラゴン": 0.5 },
        "でんき": { "みず": 2, "でんき": 0.5, "くさ": 0.5, "じめん": 0, "ひこう": 2, "ドラゴン": 0.5 },
        "くさ": { "ほのお": 0.5, "みず": 2, "くさ": 0.5, "どく": 0.5, "じめん": 2, "ひこう": 0.5, "むし": 0.5, "いわ": 2, "ドラゴン": 0.5, "はがね": 0.5 },
        "こおり": { "ほのお": 0.5, "みず": 0.5, "くさ": 2, "こおり": 0.5, "じめん": 2, "ひこう": 2, "ドラゴン": 2, "はがね": 0.5 },
        "かくとう": { "ノーマル": 2, "こおり": 2, "どく": 0.5, "ひこう": 0.5, "エスパー": 0.5, "むし": 0.5, "いわ": 2, "ゴースト": 0, "あく": 2, "はがね": 2, "フェアリー": 0.5 },
        "どく": { "くさ": 2, "どく": 0.5, "じめん": 0.5, "いわ": 0.5, "ゴースト": 0.5, "はがね": 0, "フェアリー": 2 },
        "じめん": { "ほのお": 2, "でんき": 2, "くさ": 0.5, "どく": 2, "ひこう": 0, "むし": 0.5, "いわ": 2, "はがね": 2 },
        "ひこう": { "でんき": 0.5, "くさ": 2, "かくとう": 2, "むし": 2, "いわ": 0.5, "はがね": 0.5 },
        "エスパー": { "かくとう": 2, "どく": 2, "エスパー": 0.5, "あく": 0, "はがね": 0.5 },
        "むし": { "ほのお": 0.5, "くさ": 2, "かくとう": 0.5, "どく": 0.5, "ひこう": 0.5, "エスパー": 2, "ゴースト": 0.5, "あく": 2, "はがね": 0.5, "フェアリー": 0.5 },
        "いわ": { "ほのお": 2, "こおり": 2, "かくとう": 0.5, "じめん": 0.5, "ひこう": 2, "むし": 2, "はがね": 0.5 },
        "ゴースト": { "ノーマル": 0, "エスパー": 2, "ゴースト": 2, "あく": 0.5 },
        "ドラゴン": { "ドラゴン": 2, "はがね": 0.5, "フェアリー": 0 },
        "あく": { "かくとう": 0.5, "エスパー": 2, "ゴースト": 2, "あく": 0.5, "フェアリー": 0.5 },
        "はがね": { "ほのお": 0.5, "みず": 0.5, "でんき": 0.5, "こおり": 2, "いわ": 2, "はがね": 0.5, "フェアリー": 2 },
        "フェアリー": { "ほのお": 0.5, "かくとう": 2, "どく": 0.5, "ドラゴン": 2, "あく": 2, "はがね": 0.5 }
    };

    const TYPE_EN_TO_JP = {
        normal: "ノーマル", fire: "ほのお", water: "みず", electric: "でんき",
        grass: "くさ", ice: "こおり", fighting: "かくとう", poison: "どく",
        ground: "じめん", flying: "ひこう", psychic: "エスパー", bug: "むし",
        rock: "いわ", ghost: "ゴースト", dragon: "ドラゴン", dark: "あく",
        steel: "はがね", fairy: "フェアリー"
    };

    // 性格補正テーブル (英語名 -> { jp, up, down })
    const NATURES = {
        Hardy: { jp: "がんばりや", up: null, down: null },
        Lonely: { jp: "さみしがり", up: "atk", down: "def" },
        Brave: { jp: "ゆうかん", up: "atk", down: "spe" },
        Adamant: { jp: "いじっぱり", up: "atk", down: "spa" },
        Naughty: { jp: "やんちゃ", up: "atk", down: "spd" },
        Bold: { jp: "ずぶとい", up: "def", down: "atk" },
        Docile: { jp: "すなお", up: null, down: null },
        Relaxed: { jp: "のんき", up: "def", down: "spe" },
        Impish: { jp: "わんぱく", up: "def", down: "spa" },
        Lax: { jp: "のうてんき", up: "def", down: "spd" },
        Timid: { jp: "おくびょう", up: "spe", down: "atk" },
        Hasty: { jp: "せっかち", up: "spe", down: "def" },
        Serious: { jp: "まじめ", up: null, down: null },
        Jolly: { jp: "ようき", up: "spe", down: "spa" },
        Naive: { jp: "むじゃき", up: "spe", down: "spd" },
        Modest: { jp: "ひかえめ", up: "spa", down: "atk" },
        Mild: { jp: "おっとり", up: "spa", down: "def" },
        Quiet: { jp: "れいせい", up: "spa", down: "spe" },
        Bashful: { jp: "てれや", up: null, down: null },
        Rash: { jp: "うっかりや", up: "spa", down: "spd" },
        Calm: { jp: "おだやか", up: "spd", down: "atk" },
        Gentle: { jp: "おとなしい", up: "spd", down: "def" },
        Sassy: { jp: "なまいき", up: "spd", down: "spe" },
        Careful: { jp: "しんちょう", up: "spd", down: "spa" },
        Quirky: { jp: "きまぐれ", up: null, down: null }
    };

    // 五捨五超入 (4096ベース等で使うポケモンの丸め)
    function pokeRound(val) {
        const frac = val - Math.floor(val);
        return frac > 0.5 ? Math.ceil(val) : Math.floor(val);
    }

    // タイプ相性倍率を計算
    function getTypeEffectiveness(moveTypeJp, defenderTypesJp) {
        if (!moveTypeJp || !Array.isArray(defenderTypesJp)) return 1;
        const chart = TYPE_CHART[moveTypeJp];
        if (!chart) return 1;
        let mult = 1;
        for (const t of defenderTypesJp) {
            if (chart[t] !== undefined) {
                mult *= chart[t];
            }
        }
        return mult;
    }

    // Pokémon Champions 実数値計算 (Lv.50, SP: 0〜32)
    // natureOrMod: 性格名('Adamant'等) または 直接補正倍率(1.1 / 1.0 / 0.9)
    function calcChampionsStats(baseStats, sp = {}, natureOrMod = 'Serious') {
        const b = baseStats || {};
        const directMod = typeof natureOrMod === 'number' ? natureOrMod : null;
        const n = directMod === null ? (NATURES[natureOrMod] || NATURES.Serious) : null;
        const clampSp = (v) => Math.max(0, Math.min(32, parseInt(v, 10) || 0));

        const hpBase = parseInt(b.hp, 10) || 80;
        const hp = hpBase === 1 ? 1 : (hpBase + 75 + clampSp(sp.hp));

        const calcOther = (statKey, baseVal) => {
            const raw = (parseInt(baseVal, 10) || 80) + 20 + clampSp(sp[statKey]);
            let mod = 1.0;
            if (directMod !== null) {
                mod = directMod;
            } else if (n) {
                if (n.up === statKey) mod = 1.1;
                else if (n.down === statKey) mod = 0.9;
            }
            return Math.floor(raw * mod);
        };

        return {
            hp,
            atk: calcOther('atk', b.atk),
            def: calcOther('def', b.def),
            spa: calcOther('spa', b.spa),
            spd: calcOther('spd', b.spd),
            spe: calcOther('spe', b.spe)
        };
    }

    // ランク補正適用 (-6 ~ +6)
    function applyStatStage(stat, stage) {
        const s = Math.max(-6, Math.min(6, parseInt(stage, 10) || 0));
        if (s === 0) return stat;
        if (s > 0) return Math.floor(stat * (2 + s) / 2);
        return Math.floor(stat * 2 / (2 - s));
    }

    // 持ち物による半減木の実対応
    const BERRY_TYPE_MAP = {
        "Occa Berry": "ほのお", "Passho Berry": "みず", "Wacan Berry": "でんき", "Rindo Berry": "くさ",
        "Yache Berry": "こおり", "Chople Berry": "かくとう", "Kebia Berry": "どく", "Shuca Berry": "じめん",
        "Coba Berry": "ひこう", "Payapa Berry": "エスパー", "Tanga Berry": "むし", "Charti Berry": "いわ",
        "Kasib Berry": "ゴースト", "Haban Berry": "ドラゴン", "Colbur Berry": "あく", "Babiri Berry": "はがね",
        "Roseli Berry": "フェアリー", "Chilan Berry": "ノーマル"
    };

    // プレート・おこう・タイプ強化アイテム
    const TYPE_BOOST_ITEMS = {
        "Charcoal": "ほのお", "Flame Plate": "ほのお",
        "Mystic Water": "みず", "Splash Plate": "みず",
        "Miracle Seed": "くさ", "Meadow Plate": "くさ",
        "Magnet": "でんき", "Zap Plate": "でんき",
        "Never-Melt Ice": "こおり", "Icicle Plate": "こおり",
        "Black Belt": "かくとう", "Fist Plate": "かくとう",
        "Poison Barb": "どく", "Toxic Plate": "どく",
        "Soft Sand": "じめん", "Earth Plate": "じめん",
        "Sharp Beak": "ひこう", "Sky Plate": "ひこう",
        "Twisted Spoon": "エスパー", "Mind Plate": "エスパー",
        "Silver Powder": "むし", "Insect Plate": "むし",
        "Hard Stone": "いわ", "Stone Plate": "いわ",
        "Spell Tag": "ゴースト", "Spooky Plate": "ゴースト",
        "Dragon Fang": "ドラゴン", "Draco Plate": "ドラゴン",
        "Black Glasses": "あく", "Dread Plate": "あく",
        "Metal Coat": "はがね", "Iron Plate": "はがね",
        "Fairy Feather": "フェアリー", "Pixie Plate": "フェアリー",
        "Silk Scarf": "ノーマル"
    };

    // よく使われる技のフォールバック/詳細属性辞書（PokeAPI取得と併用）
    const MOVE_PRESETS = {
        "Moonblast": { jp: "ムーンフォース", type: "フェアリー", category: "special", power: 95 },
        "Sparkling Aria": { jp: "うたかたのアリア", type: "みず", category: "special", power: 90 },
        "Aqua Jet": { jp: "アクアジェット", type: "みず", category: "physical", power: 40 },
        "Hydro Pump": { jp: "ハイドロポンプ", type: "みず", category: "special", power: 110 },
        "Surf": { jp: "なみのり", type: "みず", category: "special", power: 90 },
        "Scald": { jp: "ねっとう", type: "みず", category: "special", power: 80 },
        "Earthquake": { jp: "じしん", type: "じめん", category: "physical", power: 100 },
        "Earth Power": { jp: "だいちのちから", type: "じめん", category: "special", power: 90 },
        "Outrage": { jp: "げきりん", type: "ドラゴン", category: "physical", power: 120 },
        "Dragon Claw": { jp: "ドラゴンクロー", type: "ドラゴン", category: "physical", power: 80 },
        "Draco Meteor": { jp: "りゅうせいぐん", type: "ドラゴン", category: "special", power: 130 },
        "Dragon Pulse": { jp: "りゅうのはどう", type: "ドラゴン", category: "special", power: 85 },
        "Dragon Darts": { jp: "ドラゴンアロー", type: "ドラゴン", category: "physical", power: 50, hits: 2 },
        "Scale Shot": { jp: "スケイルショット", type: "ドラゴン", category: "physical", power: 25, hits: 4 },
        "Close Combat": { jp: "インファイト", type: "かくとう", category: "physical", power: 120 },
        "Drain Punch": { jp: "ドレインパンチ", type: "かくとう", category: "physical", power: 75, punch: true },
        "Mach Punch": { jp: "マッハパンチ", type: "かくとう", category: "physical", power: 40, punch: true },
        "Body Press": { jp: "ボディプレス", type: "かくとう", category: "physical", power: 80, useDefAsAtk: true },
        "Aura Sphere": { jp: "はどうだん", type: "かくとう", category: "special", power: 80 },
        "Focus Blast": { jp: "きあいだま", type: "かくとう", category: "special", power: 120 },
        "Flare Blitz": { jp: "フレアドライブ", type: "ほのお", category: "physical", power: 120, recoil: true },
        "Flamethrower": { jp: "かえんほうしゃ", type: "ほのお", category: "special", power: 90 },
        "Fire Blast": { jp: "だいもんじ", type: "ほのお", category: "special", power: 110 },
        "Overheat": { jp: "オーバーヒート", type: "ほのお", category: "special", power: 130 },
        "Heat Wave": { jp: "ねっぷう", type: "ほのお", category: "special", power: 95 },
        "Thunderbolt": { jp: "１０まんボルト", type: "でんき", category: "special", power: 90 },
        "Thunder": { jp: "かみなり", type: "でんき", category: "special", power: 110 },
        "Volt Switch": { jp: "ボルトチェンジ", type: "でんき", category: "special", power: 70 },
        "Wild Charge": { jp: "ワイルドボルト", type: "でんき", category: "physical", power: 90, recoil: true },
        "Ice Beam": { jp: "れいとうビーム", type: "こおり", category: "special", power: 90 },
        "Blizzard": { jp: "ふぶき", type: "こおり", category: "special", power: 110 },
        "Icicle Crash": { jp: "つららおとし", type: "こおり", category: "physical", power: 85 },
        "Ice Shard": { jp: "こおりのつぶて", type: "こおり", category: "physical", power: 40 },
        "Triple Axel": { jp: "トリプルアクセル", type: "こおり", category: "physical", power: 40, hits: 3 },
        "Leaf Storm": { jp: "リーフストーム", type: "くさ", category: "special", power: 130 },
        "Energy Ball": { jp: "エナジーボール", type: "くさ", category: "special", power: 90 },
        "Giga Drain": { jp: "ギガドレイン", type: "くさ", category: "special", power: 75 },
        "Wood Hammer": { jp: "ウッドハンマー", type: "くさ", category: "physical", power: 120, recoil: true },
        "Knock Off": { jp: "はたきおとす", type: "あく", category: "physical", power: 65, knockOff: true },
        "Crunch": { jp: "かみくだく", type: "あく", category: "physical", power: 80, bite: true },
        "Dark Pulse": { jp: "あくのはどう", type: "あく", category: "special", power: 80 },
        "Sucker Punch": { jp: "ふいうち", type: "あく", category: "physical", power: 70 },
        "Foul Play": { jp: "イカサマ", type: "あく", category: "physical", power: 95, foulPlay: true },
        "Shadow Ball": { jp: "シャドーボール", type: "ゴースト", category: "special", power: 80 },
        "Shadow Claw": { jp: "シャドークロー", type: "ゴースト", category: "physical", power: 70 },
        "Shadow Sneak": { jp: "かげうち", type: "ゴースト", category: "physical", power: 40 },
        "Psychic": { jp: "サイコキネシス", type: "エスパー", category: "special", power: 90 },
        "Psyshock": { jp: "サイコショック", type: "エスパー", category: "special", power: 80, psyshock: true },
        "Brave Bird": { jp: "ブレイブバード", type: "ひこう", category: "physical", power: 120, recoil: true },
        "Hurricane": { jp: "ぼうふう", type: "ひこう", category: "special", power: 110 },
        "Air Slash": { jp: "エアスラッシュ", type: "ひこう", category: "special", power: 75 },
        "Dual Wingbeat": { jp: "ダブルウイング", type: "ひこう", category: "physical", power: 40, hits: 2 },
        "Rock Slide": { jp: "いわなだれ", type: "いわ", category: "physical", power: 75 },
        "Stone Edge": { jp: "ストーンエッジ", type: "いわ", category: "physical", power: 100 },
        "Power Gem": { jp: "パワージェム", type: "いわ", category: "special", power: 80 },
        "Flash Cannon": { jp: "ラスターカノン", type: "はがね", category: "special", power: 80 },
        "Iron Head": { jp: "アイアンヘッド", type: "はがね", category: "physical", power: 80 },
        "Bullet Punch": { jp: "バレットパンチ", type: "はがね", category: "physical", power: 40, punch: true },
        "Make It Rain": { jp: "ゴールドラッシュ", type: "はがね", category: "special", power: 120 },
        "Sludge Bomb": { jp: "ヘドロばくだん", type: "どく", category: "special", power: 90 },
        "Gunk Shot": { jp: "ダストシュート", type: "どく", category: "physical", power: 120 },
        "Poison Jab": { jp: "どくづき", type: "どく", category: "physical", power: 80 },
        "U-turn": { jp: "とんぼがえり", type: "むし", category: "physical", power: 70 },
        "First Impression": { jp: "であいがしら", type: "むし", category: "physical", power: 90 },
        "Bug Buzz": { jp: "むしのさざめき", type: "むし", category: "special", power: 90 },
        "Extreme Speed": { jp: "しんそく", type: "ノーマル", category: "physical", power: 80 },
        "Facade": { jp: "からげんき", type: "ノーマル", category: "physical", power: 70 },
        "Hyper Voice": { jp: "ハイパーボイス", type: "ノーマル", category: "special", power: 90, sound: true },
        "Double-Edge": { jp: "すてみタックル", type: "ノーマル", category: "physical", power: 120, recoil: true },
        "Body Slam": { jp: "のしかかり", type: "ノーマル", category: "physical", power: 85 },
        "Dazzling Gleam": { jp: "マジカルシャイン", type: "フェアリー", category: "special", power: 80 },
        "Play Rough": { jp: "じゃれつく", type: "フェアリー", category: "physical", power: 90 },
        "Bitter Blade": { jp: "むねんのつるぎ", type: "ほのお", category: "physical", power: 90 },
        "Sacred Sword": { jp: "せいなるつるぎ", type: "かくとう", category: "physical", power: 90, ignoreDefStage: true },
        "Kowtow Cleave": { jp: "ドゲザン", type: "あく", category: "physical", power: 85 },
        "Flower Trick": { jp: "トリックフラワー", type: "くさ", category: "physical", power: 70, alwaysCrit: true },
        "Wicked Blow": { jp: "あんこくきょうだ", type: "あく", category: "physical", power: 75, alwaysCrit: true },
        "Surging Strikes": { jp: "すいりゅうれんだ", type: "みず", category: "physical", power: 25, hits: 3, alwaysCrit: true }
    };

    const MOVES_STORAGE_KEY = 'pokedamage_moves_v1';
    const API_TIMEOUT_MS = 4500;
    const dynamicMoveCache = new Map();
    const moveInflight = new Map();
    let _movesStoreLoaded = false;
    let _movesSaveTimer = null;

    function fetchWithTimeout(url, timeoutMs = API_TIMEOUT_MS) {
        if (typeof AbortController === 'undefined') {
            return fetch(url);
        }
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), timeoutMs);
        return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(tid));
    }

    function ensureMovesStoreLoaded() {
        if (_movesStoreLoaded) return;
        _movesStoreLoaded = true;
        try {
            const raw = localStorage.getItem(MOVES_STORAGE_KEY);
            if (!raw) return;
            const obj = JSON.parse(raw);
            if (obj && typeof obj === 'object') {
                for (const [k, v] of Object.entries(obj)) {
                    if (v && typeof v === 'object') dynamicMoveCache.set(k, v);
                }
            }
        } catch { }
    }

    function scheduleMovesStoreSave() {
        if (_movesSaveTimer) return;
        _movesSaveTimer = setTimeout(() => {
            _movesSaveTimer = null;
            try {
                const obj = {};
                dynamicMoveCache.forEach((v, k) => { obj[k] = v; });
                localStorage.setItem(MOVES_STORAGE_KEY, JSON.stringify(obj));
            } catch { }
        }, 300);
    }

    async function fetchMoveData(moveNameEn) {
        if (!moveNameEn) return null;
        if (MOVE_PRESETS[moveNameEn]) {
            return { nameEn: moveNameEn, ...MOVE_PRESETS[moveNameEn] };
        }
        ensureMovesStoreLoaded();
        if (dynamicMoveCache.has(moveNameEn)) {
            return dynamicMoveCache.get(moveNameEn);
        }
        if (moveInflight.has(moveNameEn)) {
            return moveInflight.get(moveNameEn);
        }

        const slug = String(moveNameEn).trim().toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const promise = (async () => {
            try {
                const res = await fetchWithTimeout(`https://pokeapi.co/api/v2/move/${slug}`);
                if (!res.ok) return null;
                const data = await res.json();
                const damageClass = data?.damage_class?.name || 'status';
                if (damageClass === 'status' || !data.power) {
                    const info = { nameEn: moveNameEn, jp: moveNameEn, type: TYPE_EN_TO_JP[data?.type?.name] || "ノーマル", category: damageClass, power: data.power || 0 };
                    dynamicMoveCache.set(moveNameEn, info);
                    scheduleMovesStoreSave();
                    return info;
                }
                const jaName = data?.names?.find(n => n.language?.name === 'ja')?.name
                    || data?.names?.find(n => n.language?.name === 'ja-Hrkt')?.name
                    || moveNameEn;
                const minHits = data?.meta?.min_hits || 1;
                const maxHits = data?.meta?.max_hits || 1;
                const hits = minHits > 1 ? Math.round((minHits + maxHits) / 2) : 1;
                const info = {
                    nameEn: moveNameEn,
                    jp: jaName,
                    type: TYPE_EN_TO_JP[data?.type?.name] || "ノーマル",
                    category: damageClass,
                    power: data.power || 0,
                    hits
                };
                dynamicMoveCache.set(moveNameEn, info);
                scheduleMovesStoreSave();
                return info;
            } catch {
                return null;
            } finally {
                moveInflight.delete(moveNameEn);
            }
        })();

        moveInflight.set(moveNameEn, promise);
        return promise;
    }

    /**
     * メインダメージ計算関数
     * @param {Object} params
     * @returns {Object} 計算結果（rolls, min, max, minPct, maxPct, koText, koCategory, breakdown）
     */
    function calculateDamage(params) {
        const atkSide = params.attacker || {};
        const defSide = params.defender || {};
        const move = params.move || {};
        const field = params.field || {};

        const level = 50;
        const atkStats = calcChampionsStats(atkSide.baseStats, atkSide.sp, atkSide.natureMod ?? atkSide.nature);
        const defStats = calcChampionsStats(defSide.baseStats, defSide.sp, defSide.natureMod ?? defSide.nature);
        const maxHp = defStats.hp;

        if (!move || move.category === 'status' || !move.power) {
            return {
                rolls: Array(16).fill(0),
                min: 0, max: 0, minPct: 0, maxPct: 0,
                maxHp,
                koText: 'ダメージなし',
                koCategory: '3+',
                effectiveness: 1,
                breakdown: []
            };
        }

        const isPhysical = move.category === 'physical';
        const isCrit = Boolean(field.isCrit || move.alwaysCrit);
        const weather = field.weather || 'none'; // 'none' | 'sun' | 'rain' | 'sand' | 'snow'
        const terrain = field.terrain || 'none'; // 'none' | 'electric' | 'grassy' | 'psychic' | 'misty'
        const notes = [];

        // 1. 技のタイプ決定（スキン系特性など）
        let moveType = move.type || 'ノーマル';
        const atkAbility = atkSide.ability || '';
        const defAbility = defSide.ability || '';
        const atkItem = atkSide.item || '';
        const defItem = defSide.item || '';

        if (moveType === 'ノーマル') {
            if (atkAbility === 'Pixilate') { moveType = 'フェアリー'; notes.push('フェアリースキン (×1.2)'); }
            else if (atkAbility === 'Aerilate') { moveType = 'ひこう'; notes.push('スカイスキン (×1.2)'); }
            else if (atkAbility === 'Refrigerate') { moveType = 'こおり'; notes.push('フリーズスキン (×1.2)'); }
            else if (atkAbility === 'Galvanize') { moveType = 'でんき'; notes.push('エレキスキン (×1.2)'); }
        }

        // 2. 威力計算
        let power = move.power || 0;
        if (move.knockOff && defItem && defItem !== 'None') {
            power = Math.floor(power * 1.5);
            notes.push('はたきおとす持ち物あり (×1.5)');
        }
        if (['Pixilate', 'Aerilate', 'Refrigerate', 'Galvanize'].includes(atkAbility) && move.type === 'ノーマル') {
            power = pokeRound(power * 1.2);
        }
        if (atkAbility === 'Technician' && power <= 60) {
            power = Math.floor(power * 1.5);
            notes.push('テクニシャン (×1.5)');
        }
        if (atkAbility === 'Reckless' && move.recoil) {
            power = pokeRound(power * 1.2);
            notes.push('すてみ (×1.2)');
        }
        if (atkAbility === 'Sheer Force') {
            power = pokeRound(power * 1.3);
            notes.push('ちからずく (×1.3)');
        }
        if (atkAbility === 'Iron Fist' && move.punch) {
            power = pokeRound(power * 1.2);
            notes.push('てつのこぶし (×1.2)');
        }
        if (atkAbility === 'Strong Jaw' && move.bite) {
            power = Math.floor(power * 1.5);
            notes.push('がんじょうあご (×1.5)');
        }
        if (TYPE_BOOST_ITEMS[atkItem] === moveType) {
            power = pokeRound(power * 1.2);
            notes.push('タイプ強化アイテム (×1.2)');
        }
        if (atkItem === 'Muscle Band' && isPhysical) {
            power = pokeRound(power * 1.1);
            notes.push('ちからのハチマキ (×1.1)');
        }
        if (atkItem === 'Wise Glasses' && !isPhysical) {
            power = pokeRound(power * 1.1);
            notes.push('ものしりメガネ (×1.1)');
        }
        // フィールド威力補正
        if (terrain === 'electric' && moveType === 'でんき') {
            power = pokeRound(power * 1.3);
            notes.push('エレキフィールド (×1.3)');
        } else if (terrain === 'grassy' && moveType === 'くさ') {
            power = pokeRound(power * 1.3);
            notes.push('グラスフィールド (×1.3)');
        } else if (terrain === 'psychic' && moveType === 'エスパー') {
            power = pokeRound(power * 1.3);
            notes.push('サイコフィールド (×1.3)');
        } else if (terrain === 'misty' && moveType === 'ドラゴン') {
            power = Math.floor(power * 0.5);
            notes.push('ミストフィールド (×0.5)');
        }

        // 3. 攻撃・防御実数値（ランク・特性・アイテム）
        const usePhysicalDef = isPhysical || Boolean(move.psyshock);
        let atkStatKey = isPhysical ? 'atk' : 'spa';
        let atkStage = atkSide.stage?.[atkStatKey] || 0;
        let atkVal = isPhysical ? atkStats.atk : atkStats.spa;

        if (move.useDefAsAtk) {
            atkVal = atkStats.def;
            atkStage = atkSide.stage?.def || 0;
            notes.push('ボディプレス (防御参照)');
        } else if (move.foulPlay) {
            atkVal = defStats.atk;
            atkStage = defSide.stage?.atk || 0;
            notes.push('イカサマ (相手攻撃参照)');
        }

        if (isCrit && atkStage < 0) atkStage = 0;
        atkVal = applyStatStage(atkVal, atkStage);

        // 攻撃側特性・アイテム補正
        if (isPhysical && (atkAbility === 'Huge Power' || atkAbility === 'Pure Power')) {
            atkVal = atkVal * 2;
            notes.push('ちからもち/ヨガパワー (×2.0)');
        }
        if (isPhysical && atkAbility === 'Hustle') {
            atkVal = Math.floor(atkVal * 1.5);
            notes.push('はりきり (×1.5)');
        }
        if (isPhysical && atkAbility === 'Guts' && atkSide.burned) {
            atkVal = Math.floor(atkVal * 1.5);
            notes.push('こんじょう (×1.5)');
        }
        if (isPhysical && atkItem === 'Choice Band') {
            atkVal = pokeRound(atkVal * 1.5);
            notes.push('こだわりハチマキ (×1.5)');
        } else if (!isPhysical && atkItem === 'Choice Specs') {
            atkVal = pokeRound(atkVal * 1.5);
            notes.push('こだわりメガネ (×1.5)');
        }
        if (defAbility === 'Tablets of Ruin' && isPhysical) {
            atkVal = pokeRound(atkVal * 0.75);
            notes.push('わざわいのおふだ (×0.75)');
        }
        if (defAbility === 'Vessel of Ruin' && !isPhysical) {
            atkVal = pokeRound(atkVal * 0.75);
            notes.push('わざわいのうつわ (×0.75)');
        }

        let defStatKey = usePhysicalDef ? 'def' : 'spd';
        let defStage = defSide.stage?.[defStatKey] || 0;
        if (isCrit && defStage > 0) defStage = 0;
        if (move.ignoreDefStage) defStage = 0;
        let defVal = applyStatStage(usePhysicalDef ? defStats.def : defStats.spd, defStage);

        // 天候による防御補正（雪の氷防御1.5倍・砂嵐の岩特防1.5倍）
        const defTypes = defSide.types || [];
        if (weather === 'snow' && usePhysicalDef && defTypes.includes('こおり')) {
            defVal = Math.floor(defVal * 1.5);
            notes.push('ゆき×こおり (防御×1.5)');
        }
        if (weather === 'sand' && !usePhysicalDef && defTypes.includes('いわ')) {
            defVal = Math.floor(defVal * 1.5);
            notes.push('すなあらし×いわ (特防×1.5)');
        }
        if (!usePhysicalDef && defItem === 'Assault Vest') {
            defVal = pokeRound(defVal * 1.5);
            notes.push('とつげきチョッキ (×1.5)');
        }
        if (defItem === 'Eviolite') {
            defVal = pokeRound(defVal * 1.5);
            notes.push('しんかのきせき (×1.5)');
        }
        if (atkAbility === 'Sword of Ruin' && usePhysicalDef) {
            defVal = pokeRound(defVal * 0.75);
            notes.push('わざわいのつるぎ (×0.75)');
        }
        if (atkAbility === 'Beads of Ruin' && !usePhysicalDef) {
            defVal = pokeRound(defVal * 0.75);
            notes.push('わざわいのたま (×0.75)');
        }

        atkVal = Math.max(1, atkVal);
        defVal = Math.max(1, defVal);

        // 4. 基礎ダメージ
        let baseDmg = Math.floor(Math.floor(Math.floor(2 * level / 5 + 2) * power * atkVal / defVal) / 50) + 2;

        // 天候ダメージ補正
        if (weather === 'sun') {
            if (moveType === 'ほのお') { baseDmg = pokeRound(baseDmg * 1.5); notes.push('にほんばれ×ほのお (×1.5)'); }
            else if (moveType === 'みず') { baseDmg = pokeRound(baseDmg * 0.5); notes.push('にほんばれ×みず (×0.5)'); }
        } else if (weather === 'rain') {
            if (moveType === 'みず') { baseDmg = pokeRound(baseDmg * 1.5); notes.push('あめ×みず (×1.5)'); }
            else if (moveType === 'ほのお') { baseDmg = pokeRound(baseDmg * 0.5); notes.push('あめ×ほのお (×0.5)'); }
        }

        // 急所補正
        if (isCrit) {
            baseDmg = pokeRound(baseDmg * 1.5);
            notes.push('急所 (×1.5)');
        }

        // タイプ一致・タイプ相性
        const isStab = (atkSide.types || []).includes(moveType);
        const stabMult = isStab ? (atkAbility === 'Adaptability' ? 2.0 : 1.5) : 1.0;
        if (isStab) notes.push(atkAbility === 'Adaptability' ? 'てきおうりょく一致 (×2.0)' : 'タイプ一致 (×1.5)');

        let effectiveness = getTypeEffectiveness(moveType, defTypes);
        // ふゆう等
        if (moveType === 'じめん' && defAbility === 'Levitate') {
            effectiveness = 0;
            notes.push('ふゆう (無効)');
        }
        if (effectiveness > 1) notes.push(`こうかばつぐん (×${effectiveness})`);
        else if (effectiveness > 0 && effectiveness < 1) notes.push(`いまひとつ (×${effectiveness})`);
        else if (effectiveness === 0) notes.push('こうかなし (×0)');

        // 16段階乱数計算
        const hits = move.hits || 1;
        const rolls = [];
        for (let i = 0; i < 16; i++) {
            let d = Math.floor(baseDmg * (85 + i) / 100);
            if (stabMult !== 1.0) d = pokeRound(d * stabMult);
            d = Math.floor(d * effectiveness);

            if (isPhysical && atkSide.burned && atkAbility !== 'Guts' && move.nameEn !== 'Facade') {
                d = pokeRound(d * 0.5);
            }

            // その他最終補正
            let finalMod = 1.0;
            if (atkItem === 'Life Orb') finalMod *= 1.3;
            if (atkItem === 'Expert Belt' && effectiveness > 1) finalMod *= 1.2;
            if (atkAbility === 'Tinted Lens' && effectiveness < 1 && effectiveness > 0) finalMod *= 2.0;
            if (atkAbility === 'Sniper' && isCrit) finalMod *= 1.5;
            if ((defAbility === 'Multiscale' || defAbility === 'Shadow Shield') && field.fullHp !== false) finalMod *= 0.5;
            if ((defAbility === 'Filter' || defAbility === 'Solid Rock' || defAbility === 'Prism Armor') && effectiveness > 1) finalMod *= 0.75;
            if (defAbility === 'Thick Fat' && (moveType === 'ほのお' || moveType === 'こおり')) finalMod *= 0.5;
            if (BERRY_TYPE_MAP[defItem] === moveType && (effectiveness > 1 || moveType === 'ノーマル')) finalMod *= 0.5;
            if (!isCrit && ((isPhysical && field.reflect) || (!isPhysical && field.lightScreen))) finalMod *= 0.5;

            if (finalMod !== 1.0) d = pokeRound(d * finalMod);
            if (effectiveness > 0 && d < 1) d = 1;
            rolls.push(d * hits);
        }

        if (isPhysical && atkSide.burned && atkAbility !== 'Guts' && move.nameEn !== 'Facade') notes.push('やけど (×0.5)');
        if (atkItem === 'Life Orb') notes.push('いのちのたま (×1.3)');
        if (atkItem === 'Expert Belt' && effectiveness > 1) notes.push('たつじんのおび (×1.2)');
        if ((defAbility === 'Multiscale' || defAbility === 'Shadow Shield') && field.fullHp !== false) notes.push('マルチスケイル (×0.5)');
        if ((defAbility === 'Filter' || defAbility === 'Solid Rock') && effectiveness > 1) notes.push('ハードロック/フィルター (×0.75)');
        if (defAbility === 'Thick Fat' && (moveType === 'ほのお' || moveType === 'こおり')) notes.push('あついしぼう (×0.5)');
        if (BERRY_TYPE_MAP[defItem] === moveType && (effectiveness > 1 || moveType === 'ノーマル')) notes.push('半減きのみ (×0.5)');
        if (!isCrit && ((isPhysical && field.reflect) || (!isPhysical && field.lightScreen))) notes.push('壁 (×0.5)');
        if (hits > 1) notes.push(`${hits}回連続攻撃`);

        const min = rolls[0];
        const max = rolls[15];
        const minPct = Number(((min / maxHp) * 100).toFixed(1));
        const maxPct = Number(((max / maxHp) * 100).toFixed(1));

        // 確定数・乱数判定
        const ohkoCount = rolls.filter(r => r >= maxHp).length;
        const ohkoProb = Number(((ohkoCount / 16) * 100).toFixed(1));

        let koText = '';
        let koCategory = '3+'; // 'ohko' | 'rand1' | '2hko' | '3+'
        let rand1Tier = '0'; // ハード用細分化: 'ohko' | 'rand1_high' (>=50%) | 'rand1_low' (<50%) | '2hko' | 'rand2' | '3+'

        if (min >= maxHp) {
            koText = '確定1発 (100%)';
            koCategory = 'ohko';
            rand1Tier = 'ohko';
        } else if (max >= maxHp) {
            koText = `乱数1発 (${ohkoProb}%)`;
            koCategory = 'rand1';
            rand1Tier = ohkoProb >= 50 ? 'rand1_high' : 'rand1_low';
        } else if (min * 2 >= maxHp) {
            koText = '確定2発';
            koCategory = '2hko';
            rand1Tier = '2hko';
        } else if (max * 2 >= maxHp) {
            koText = '乱数2発';
            koCategory = '3+'; // ノーマルでは確定2発未満
            rand1Tier = 'rand2';
        } else if (min * 3 >= maxHp) {
            koText = '確定3発';
            koCategory = '3+';
            rand1Tier = '3+';
        } else {
            const hitsNeeded = max > 0 ? Math.ceil(maxHp / max) : 99;
            koText = hitsNeeded <= 9 ? `確定/乱数${hitsNeeded}発以上` : 'ダメージ極小 / 無効';
            koCategory = '3+';
            rand1Tier = '3+';
        }

        return {
            rolls,
            min,
            max,
            minPct,
            maxPct,
            maxHp,
            atkVal,
            defVal,
            power,
            moveType,
            effectiveness,
            ohkoProb,
            koText,
            koCategory,
            rand1Tier,
            notes
        };
    }

    function toMoveSlug(name) {
        return String(name || '').trim().toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    const MOVE_PRESETS_BY_SLUG = new Map();
    for (const key of Object.keys(MOVE_PRESETS)) {
        MOVE_PRESETS_BY_SLUG.set(toMoveSlug(key), { nameEn: key, ...MOVE_PRESETS[key] });
    }

    const learnsetCache = new Map();
    const learnsetInflight = new Map();
    const LEARNSET_STORAGE_PREFIX = 'pokedamage_learnset_v1_';

    function hasCachedLearnset(pokemon) {
        if (!pokemon || (!pokemon.id && !pokemon.rawName)) return false;
        const cacheId = pokemon.id || pokemon.rawName;
        if (learnsetCache.has(cacheId)) return true;
        try {
            return Boolean(localStorage.getItem(LEARNSET_STORAGE_PREFIX + cacheId));
        } catch {
            return false;
        }
    }

    /**
     * ポケモンが覚える技のスラッグSetをPokeAPIから取得・キャッシュする
     */
    async function fetchPokemonLearnset(pokemon) {
        if (!pokemon || (!pokemon.id && !pokemon.rawName)) return null;
        const cacheId = pokemon.id || pokemon.rawName;
        if (learnsetCache.has(cacheId)) return learnsetCache.get(cacheId);

        try {
            const stored = localStorage.getItem(LEARNSET_STORAGE_PREFIX + cacheId);
            if (stored) {
                const arr = JSON.parse(stored);
                if (Array.isArray(arr) && arr.length > 0) {
                    const s = new Set(arr);
                    learnsetCache.set(cacheId, s);
                    return s;
                }
            }
        } catch { }

        if (learnsetInflight.has(cacheId)) {
            return learnsetInflight.get(cacheId);
        }

        const fetchMovesFor = async (idOrSlug) => {
            try {
                const res = await fetchWithTimeout(`https://pokeapi.co/api/v2/pokemon/${idOrSlug}`);
                if (!res.ok) return [];
                const data = await res.json();
                return (data.moves || []).map(m => m?.move?.name).filter(Boolean);
            } catch {
                return [];
            }
        };

        const promise = (async () => {
            try {
                let slugs = await fetchMovesFor(pokemon.id || pokemon.rawName);
                if (slugs.length === 0 && pokemon.baseId && pokemon.baseId !== pokemon.id) {
                    slugs = await fetchMovesFor(pokemon.baseId);
                }
                if (slugs.length > 0) {
                    const set = new Set(slugs);
                    learnsetCache.set(cacheId, set);
                    try {
                        localStorage.setItem(LEARNSET_STORAGE_PREFIX + cacheId, JSON.stringify(slugs));
                    } catch { }
                    return set;
                }
                return null;
            } finally {
                learnsetInflight.delete(cacheId);
            }
        })();

        learnsetInflight.set(cacheId, promise);
        return promise;
    }

    function clearMoveAndLearnsetCaches() {
        if (_movesSaveTimer) {
            clearTimeout(_movesSaveTimer);
            _movesSaveTimer = null;
        }
        dynamicMoveCache.clear();
        learnsetCache.clear();
        try {
            localStorage.removeItem(MOVES_STORAGE_KEY);
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith(LEARNSET_STORAGE_PREFIX)) {
                    keysToRemove.push(k);
                }
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));
        } catch { }
    }

    function doesPokemonLearnMove(learnset, moveNameEn) {
        if (!learnset || learnset.size === 0) return true; // 取得失敗時はブロックしない
        const slug = toMoveSlug(moveNameEn);
        return learnset.has(slug);
    }

    global.PokeDamageCalc = {
        TYPE_CHART,
        TYPE_EN_TO_JP,
        NATURES,
        MOVE_PRESETS,
        MOVE_PRESETS_BY_SLUG,
        toMoveSlug,
        calcChampionsStats,
        getTypeEffectiveness,
        fetchMoveData,
        fetchPokemonLearnset,
        hasCachedLearnset,
        clearMoveAndLearnsetCaches,
        doesPokemonLearnMove,
        calculateDamage
    };
})(window);
