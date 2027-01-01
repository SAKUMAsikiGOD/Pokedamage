if (typeof tailwind !== 'undefined') {
    tailwind.config = {
        theme: {
            extend: {
                fontFamily: {
                    sans: ['"Noto Sans JP"', 'Inter', 'sans-serif'],
                },
            }
        }
    };
}

const typeColors = {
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

const typeEnToJp = {
    "normal": "ノーマル", "fire": "ほのお", "water": "みず", "electric": "でんき",
    "grass": "くさ", "ice": "こおり", "fighting": "かくとう", "poison": "どく",
    "ground": "じめん", "flying": "ひこう", "psychic": "エスパー", "bug": "むし",
    "rock": "いわ", "ghost": "ゴースト", "dragon": "ドラゴン", "dark": "あく",
    "steel": "はがね", "fairy": "フェアリー"
};

// オフライン・通信遮断時でも100%確実に表示される安全なインラインSVGモンスターボール
const POKEBALL_FALLBACK_SVG = "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='46' fill='%23ef4444' stroke='%231e293b' stroke-width='6'/%3E%3Cpath d='M 4 50 A 46 46 0 0 0 96 50 Z' fill='%23ffffff' stroke='%231e293b' stroke-width='6'/%3E%3Cline x1='4' y1='50' x2='96' y2='50' stroke='%231e293b' stroke-width='6'/%3E%3Ccircle cx='50' cy='50' r='14' fill='%23ffffff' stroke='%231e293b' stroke-width='6'/%3E%3Ccircle cx='50' cy='50' r='6' fill='%2394a3b8'/%3E%3C/svg%3E";
window.POKEBALL_FALLBACK_SVG = POKEBALL_FALLBACK_SVG;

// 全ポケモンの公式アートワーク画像を100%確実に生成・補完する関数
function getPokemonImageUrl(p) {
    if (!p) return POKEBALL_FALLBACK_SVG;

    // 既に有効な外部画像URLがある場合はそれを使用（ただしモンスターボールSVGや空文字を除く）
    if (p.image && typeof p.image === 'string' && p.image.startsWith('http') && !p.image.includes('data:image')) {
        return p.image;
    }

    const id = p.id;
    const baseId = p.baseId || p.id;

    // 特殊フォルム（ID 10000〜）の場合、まずは自身のアートワークURL
    if (id >= 10000) {
        return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + id + '.png';
    }

    // 通常種（1〜9999）は全国図鑑番号の公式アートワーク
    if (baseId > 0 && baseId < 10000) {
        return 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + baseId + '.png';
    }

    return POKEBALL_FALLBACK_SVG;
}
window.getPokemonImageUrl = getPokemonImageUrl;

// 画像ロードエラー時の安全な多段階フォールバック処理（特殊フォルム破損時は通常種アートワークへ、ダメならドット絵、最後にモンスターボールへ）
window.handlePokemonImageError = function (imgEl, pokemonId, baseId) {
    if (!imgEl) return;

    let step = parseInt(imgEl.dataset.fallbackStep || '0', 10);
    const id = parseInt(pokemonId, 10) || 0;
    const base = parseInt(baseId || pokemonId, 10) || 0;
    const currentSrc = imgEl.currentSrc || imgEl.src || '';

    // ステップ1: 特殊フォルムでエラーが出た場合、通常種(base)の公式アートワークを試す
    if (step === 0) {
        imgEl.dataset.fallbackStep = '1';
        if (base > 0 && base < 10000) {
            const baseArtworkUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + base + '.png';
            if (!currentSrc.includes('/official-artwork/' + base + '.png')) {
                imgEl.onerror = function () {
                    window.handlePokemonImageError(this, id, base);
                };
                imgEl.src = baseArtworkUrl;
                return;
            }
        }
        step = 1;
    }

    // ステップ2: 自身のドット絵スプライトを試す
    if (step === 1) {
        imgEl.dataset.fallbackStep = '2';
        if (id > 0) {
            const spriteUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + id + '.png';
            if (!currentSrc.endsWith('/sprites/pokemon/' + id + '.png')) {
                imgEl.onerror = function () {
                    window.handlePokemonImageError(this, id, base);
                };
                imgEl.src = spriteUrl;
                return;
            }
        }
        step = 2;
    }

    // ステップ3: 通常種のドット絵スプライトを試す
    if (step === 2) {
        imgEl.dataset.fallbackStep = '3';
        if (base > 0 && base < 10000) {
            const baseSpriteUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + base + '.png';
            if (!currentSrc.endsWith('/sprites/pokemon/' + base + '.png')) {
                imgEl.onerror = function () {
                    window.handlePokemonImageError(this, id, base);
                };
                imgEl.src = baseSpriteUrl;
                return;
            }
        }
        step = 3;
    }

    // ステップ4: 最終手段としてモンスターボールSVGを表示（無限ループ抑止のため onerror は完全解除）
    imgEl.dataset.fallbackStep = '4';
    imgEl.onerror = null;
    imgEl.src = POKEBALL_FALLBACK_SVG;
};

const EMBEDDED_FALLBACK_POKEMON = [
    // 通常種
    { id: 1, baseId: 1, name: "フシギダネ", _baseSpeciesName: "フシギダネ", formType: "normal", formLabel: "通常", types: ["くさ", "どく"], hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45, total: 318, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/1.ogg" },
    { id: 4, baseId: 4, name: "ヒトカゲ", _baseSpeciesName: "ヒトカゲ", formType: "normal", formLabel: "通常", types: ["ほのお"], hp: 39, atk: 52, def: 43, spa: 60, spd: 50, spe: 65, total: 309, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/4.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/4.ogg" },
    { id: 6, baseId: 6, name: "リザードン", _baseSpeciesName: "リザードン", formType: "normal", formLabel: "通常", types: ["ほのお", "ひこう"], hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100, total: 534, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/6.ogg" },
    { id: 7, baseId: 7, name: "ゼニガメ", _baseSpeciesName: "ゼニガメ", formType: "normal", formLabel: "通常", types: ["みず"], hp: 44, atk: 48, def: 65, spa: 50, spd: 64, spe: 43, total: 314, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/7.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/7.ogg" },
    { id: 25, baseId: 25, name: "ピカチュウ", _baseSpeciesName: "ピカチュウ", formType: "normal", formLabel: "通常", types: ["でんき"], hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90, total: 320, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/25.ogg" },
    { id: 26, baseId: 26, name: "ライチュウ", _baseSpeciesName: "ライチュウ", formType: "normal", formLabel: "通常", types: ["でんき"], hp: 60, atk: 90, def: 55, spa: 90, spd: 80, spe: 110, total: 485, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/26.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/26.ogg" },
    { id: 80, baseId: 80, name: "ヤドラン", _baseSpeciesName: "ヤドラン", formType: "normal", formLabel: "通常", types: ["みず", "エスパー"], hp: 95, atk: 75, def: 110, spa: 100, spd: 80, spe: 30, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/80.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/80.ogg" },
    { id: 128, baseId: 128, name: "ケンタロス", _baseSpeciesName: "ケンタロス", formType: "normal", formLabel: "通常", types: ["ノーマル"], hp: 75, atk: 100, def: 95, spa: 40, spd: 70, spe: 110, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/128.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/128.ogg" },
    { id: 133, baseId: 133, name: "イーブイ", _baseSpeciesName: "イーブイ", formType: "normal", formLabel: "通常", types: ["ノーマル"], hp: 55, atk: 55, def: 50, spa: 45, spd: 65, spe: 55, total: 325, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/133.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/133.ogg" },
    { id: 150, baseId: 150, name: "ミュウツー", _baseSpeciesName: "ミュウツー", formType: "normal", formLabel: "通常", types: ["エスパー"], hp: 106, atk: 110, def: 90, spa: 154, spd: 90, spe: 130, total: 680, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/150.ogg" },
    { id: 151, baseId: 151, name: "ミュウ", _baseSpeciesName: "ミュウ", formType: "normal", formLabel: "通常", types: ["エスパー"], hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/151.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/151.ogg" },
    { id: 154, baseId: 154, name: "メガニウム", _baseSpeciesName: "メガニウム", formType: "normal", formLabel: "通常", types: ["くさ"], hp: 80, atk: 82, def: 100, spa: 83, spd: 100, spe: 80, total: 525, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/154.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/154.ogg" },
    { id: 445, baseId: 445, name: "ガブリアス", _baseSpeciesName: "ガブリアス", formType: "normal", formLabel: "通常", types: ["ドラゴン", "じめん"], hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/445.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/445.ogg" },
    { id: 469, baseId: 469, name: "メガヤンマ", _baseSpeciesName: "メガヤンマ", formType: "normal", formLabel: "通常", types: ["むし", "ひこう"], hp: 86, atk: 76, def: 86, spa: 116, spd: 56, spe: 95, total: 515, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/469.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/469.ogg" },
    { id: 628, baseId: 628, name: "ウォーグル", _baseSpeciesName: "ウォーグル", formType: "normal", formLabel: "通常", types: ["ノーマル", "ひこう"], hp: 100, atk: 123, def: 75, spa: 57, spd: 75, spe: 80, total: 510, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/628.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/628.ogg" },
    { id: 658, baseId: 658, name: "ゲッコウガ", _baseSpeciesName: "ゲッコウガ", formType: "normal", formLabel: "通常", types: ["みず", "あく"], hp: 72, atk: 95, def: 67, spa: 103, spd: 71, spe: 122, total: 530, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/658.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/658.ogg" },
    { id: 706, baseId: 706, name: "ヌメルゴン", _baseSpeciesName: "ヌメルゴン", formType: "normal", formLabel: "通常", types: ["ドラゴン"], hp: 90, atk: 100, def: 70, spa: 110, spd: 150, spe: 80, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/706.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/706.ogg" },
    { id: 780, baseId: 780, name: "ジジーロン", _baseSpeciesName: "ジジーロン", formType: "normal", formLabel: "通常", types: ["ノーマル", "ドラゴン"], hp: 78, atk: 60, def: 85, spa: 135, spd: 91, spe: 36, total: 485, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/780.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/780.ogg" },
    { id: 870, baseId: 870, name: "タイレーツ", _baseSpeciesName: "タイレーツ", formType: "normal", formLabel: "通常", types: ["かくとう"], hp: 65, atk: 100, def: 100, spa: 70, spd: 60, spe: 75, total: 470, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/870.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/870.ogg" },
    { id: 998, baseId: 998, name: "セグレイブ", _baseSpeciesName: "セグレイブ", formType: "normal", formLabel: "通常", types: ["ドラゴン", "こおり"], hp: 115, atk: 145, def: 92, spa: 75, spd: 86, spe: 87, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/998.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/998.ogg" },
    // 公式全メガシンカ (XY/ORAS 48種＋ゲンシカイキ2種＋Pokémon LEGENDS Z-A・M次元ラッシュ新メガシンカ)
    { id: 10033, baseId: 3, name: "メガフシギバナ", rawName: "venusaur-mega", _baseSpeciesName: "フシギバナ", formType: "mega", formLabel: "メガシンカ", types: ["くさ", "どく"], hp: 80, atk: 100, def: 123, spa: 122, spd: 120, spe: 80, total: 625, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10033.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10033.ogg" },
    { id: 10034, baseId: 6, name: "メガリザードンX", rawName: "charizard-mega-x", _baseSpeciesName: "リザードン", formType: "mega", formLabel: "メガシンカX", types: ["ほのお", "ドラゴン"], hp: 78, atk: 130, def: 111, spa: 130, spd: 85, spe: 100, total: 634, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10034.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10034.ogg" },
    { id: 10035, baseId: 6, name: "メガリザードンY", rawName: "charizard-mega-y", _baseSpeciesName: "リザードン", formType: "mega", formLabel: "メガシンカY", types: ["ほのお", "ひこう"], hp: 78, atk: 104, def: 78, spa: 159, spd: 115, spe: 100, total: 634, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10035.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10035.ogg" },
    { id: 10036, baseId: 9, name: "メガカメックス", rawName: "blastoise-mega", _baseSpeciesName: "カメックス", formType: "mega", formLabel: "メガシンカ", types: ["みず"], hp: 79, atk: 103, def: 120, spa: 135, spd: 115, spe: 78, total: 630, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10036.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10036.ogg" },
    { id: 10090, baseId: 15, name: "メガスピアー", rawName: "beedrill-mega", _baseSpeciesName: "スピアー", formType: "mega", formLabel: "メガシンカ", types: ["むし", "どく"], hp: 65, atk: 150, def: 40, spa: 15, spd: 80, spe: 145, total: 495, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10090.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10090.ogg" },
    { id: 10073, baseId: 18, name: "メガピジョット", rawName: "pidgeot-mega", _baseSpeciesName: "ピジョット", formType: "mega", formLabel: "メガシンカ", types: ["ノーマル", "ひこう"], hp: 83, atk: 80, def: 80, spa: 135, spd: 80, spe: 121, total: 579, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10073.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10073.ogg" },
    { id: 10037, baseId: 65, name: "メガフーディン", rawName: "alakazam-mega", _baseSpeciesName: "フーディン", formType: "mega", formLabel: "メガシンカ", types: ["エスパー"], hp: 55, atk: 50, def: 65, spa: 175, spd: 105, spe: 150, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10037.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10037.ogg" },
    { id: 10071, baseId: 80, name: "メガヤドラン", rawName: "slowbro-mega", _baseSpeciesName: "ヤドラン", formType: "mega", formLabel: "メガシンカ", types: ["みず", "エスパー"], hp: 95, atk: 75, def: 180, spa: 130, spd: 80, spe: 30, total: 590, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10071.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10071.ogg" },
    { id: 10038, baseId: 94, name: "メガゲンガー", rawName: "gengar-mega", _baseSpeciesName: "ゲンガー", formType: "mega", formLabel: "メガシンカ", types: ["ゴースト", "どく"], hp: 60, atk: 65, def: 80, spa: 170, spd: 95, spe: 130, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10038.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10038.ogg" },
    { id: 10039, baseId: 115, name: "メガガルーラ", rawName: "kangaskhan-mega", _baseSpeciesName: "ガルーラ", formType: "mega", formLabel: "メガシンカ", types: ["ノーマル"], hp: 105, atk: 125, def: 100, spa: 60, spd: 100, spe: 100, total: 590, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10039.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10039.ogg" },
    { id: 10040, baseId: 127, name: "メガカイロス", rawName: "pinsir-mega", _baseSpeciesName: "カイロス", formType: "mega", formLabel: "メガシンカ", types: ["むし", "ひこう"], hp: 65, atk: 155, def: 120, spa: 65, spd: 90, spe: 105, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10040.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10040.ogg" },
    { id: 10041, baseId: 130, name: "メガギャラドス", rawName: "gyarados-mega", _baseSpeciesName: "ギャラドス", formType: "mega", formLabel: "メガシンカ", types: ["みず", "あく"], hp: 95, atk: 155, def: 109, spa: 70, spd: 130, spe: 81, total: 640, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10041.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10041.ogg" },
    { id: 10042, baseId: 142, name: "メガプテラ", rawName: "aerodactyl-mega", _baseSpeciesName: "プテラ", formType: "mega", formLabel: "メガシンカ", types: ["いわ", "ひこう"], hp: 80, atk: 135, def: 85, spa: 70, spd: 95, spe: 150, total: 615, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10042.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10042.ogg" },
    { id: 10043, baseId: 150, name: "メガミュウツーX", rawName: "mewtwo-mega-x", _baseSpeciesName: "ミュウツー", formType: "mega", formLabel: "メガシンカX", types: ["エスパー", "かくとう"], hp: 106, atk: 190, def: 100, spa: 154, spd: 100, spe: 130, total: 780, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10043.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10043.ogg" },
    { id: 10044, baseId: 150, name: "メガミュウツーY", rawName: "mewtwo-mega-y", _baseSpeciesName: "ミュウツー", formType: "mega", formLabel: "メガシンカY", types: ["エスパー"], hp: 106, atk: 150, def: 70, spa: 194, spd: 120, spe: 140, total: 780, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10044.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10044.ogg" },
    { id: 10045, baseId: 181, name: "メガデンリュウ", rawName: "ampharos-mega", _baseSpeciesName: "デンリュウ", formType: "mega", formLabel: "メガシンカ", types: ["でんき", "ドラゴン"], hp: 90, atk: 95, def: 105, spa: 165, spd: 110, spe: 45, total: 610, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10045.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10045.ogg" },
    { id: 10072, baseId: 208, name: "メガハガネール", rawName: "steelix-mega", _baseSpeciesName: "ハガネール", formType: "mega", formLabel: "メガシンカ", types: ["はがね", "じめん"], hp: 75, atk: 125, def: 230, spa: 55, spd: 95, spe: 30, total: 610, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10072.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10072.ogg" },
    { id: 10046, baseId: 212, name: "メガハッサム", rawName: "scizor-mega", _baseSpeciesName: "ハッサム", formType: "mega", formLabel: "メガシンカ", types: ["むし", "はがね"], hp: 70, atk: 150, def: 140, spa: 65, spd: 100, spe: 75, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10046.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10046.ogg" },
    { id: 10047, baseId: 214, name: "メガヘラクロス", rawName: "heracross-mega", _baseSpeciesName: "ヘラクロス", formType: "mega", formLabel: "メガシンカ", types: ["むし", "かくとう"], hp: 80, atk: 185, def: 115, spa: 40, spd: 105, spe: 75, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10047.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10047.ogg" },
    { id: 10048, baseId: 229, name: "メガヘルガー", rawName: "houndoom-mega", _baseSpeciesName: "ヘルガー", formType: "mega", formLabel: "メガシンカ", types: ["あく", "ほのお"], hp: 75, atk: 90, def: 90, spa: 140, spd: 90, spe: 115, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10048.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10048.ogg" },
    { id: 10049, baseId: 248, name: "メガバンギラス", rawName: "tyranitar-mega", _baseSpeciesName: "バンギラス", formType: "mega", formLabel: "メガシンカ", types: ["いわ", "あく"], hp: 100, atk: 164, def: 150, spa: 95, spd: 120, spe: 71, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10049.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10049.ogg" },
    { id: 10065, baseId: 254, name: "メガジュカイン", rawName: "sceptile-mega", _baseSpeciesName: "ジュカイン", formType: "mega", formLabel: "メガシンカ", types: ["くさ", "ドラゴン"], hp: 70, atk: 110, def: 75, spa: 145, spd: 85, spe: 145, total: 630, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10065.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10065.ogg" },
    { id: 10050, baseId: 257, name: "メガバシャーモ", rawName: "blaziken-mega", _baseSpeciesName: "バシャーモ", formType: "mega", formLabel: "メガシンカ", types: ["ほのお", "かくとう"], hp: 80, atk: 160, def: 80, spa: 130, spd: 80, spe: 100, total: 630, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10050.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10050.ogg" },
    { id: 10064, baseId: 260, name: "メガラグラージ", rawName: "swampert-mega", _baseSpeciesName: "ラグラージ", formType: "mega", formLabel: "メガシンカ", types: ["みず", "じめん"], hp: 100, atk: 150, def: 110, spa: 95, spd: 110, spe: 70, total: 635, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10064.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10064.ogg" },
    { id: 10051, baseId: 282, name: "メガサーナイト", rawName: "gardevoir-mega", _baseSpeciesName: "サーナイト", formType: "mega", formLabel: "メガシンカ", types: ["エスパー", "フェアリー"], hp: 68, atk: 85, def: 65, spa: 165, spd: 135, spe: 100, total: 618, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10051.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10051.ogg" },
    { id: 10066, baseId: 302, name: "メガヤミラミ", rawName: "sableye-mega", _baseSpeciesName: "ヤミラミ", formType: "mega", formLabel: "メガシンカ", types: ["あく", "ゴースト"], hp: 50, atk: 85, def: 125, spa: 85, spd: 115, spe: 20, total: 480, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10066.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10066.ogg" },
    { id: 10052, baseId: 303, name: "メガクチート", rawName: "mawile-mega", _baseSpeciesName: "クチート", formType: "mega", formLabel: "メガシンカ", types: ["はがね", "フェアリー"], hp: 50, atk: 105, def: 125, spa: 55, spd: 95, spe: 50, total: 480, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10052.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10052.ogg" },
    { id: 10053, baseId: 306, name: "メガボスゴドラ", rawName: "aggron-mega", _baseSpeciesName: "ボスゴドラ", formType: "mega", formLabel: "メガシンカ", types: ["はがね"], hp: 70, atk: 140, def: 230, spa: 60, spd: 80, spe: 50, total: 630, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10053.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10053.ogg" },
    { id: 10054, baseId: 308, name: "メガチャーレム", rawName: "medicham-mega", _baseSpeciesName: "チャーレム", formType: "mega", formLabel: "メガシンカ", types: ["かくとう", "エスパー"], hp: 60, atk: 100, def: 85, spa: 80, spd: 85, spe: 100, total: 510, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10054.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10054.ogg" },
    { id: 10055, baseId: 310, name: "メガライボルト", rawName: "manectric-mega", _baseSpeciesName: "ライボルト", formType: "mega", formLabel: "メガシンカ", types: ["でんき"], hp: 70, atk: 75, def: 80, spa: 135, spd: 80, spe: 135, total: 575, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10055.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10055.ogg" },
    { id: 10070, baseId: 319, name: "メガサメハダー", rawName: "sharpedo-mega", _baseSpeciesName: "サメハダー", formType: "mega", formLabel: "メガシンカ", types: ["みず", "あく"], hp: 70, atk: 140, def: 70, spa: 110, spd: 65, spe: 105, total: 560, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10070.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10070.ogg" },
    { id: 10087, baseId: 323, name: "メガバクーダ", rawName: "camerupt-mega", _baseSpeciesName: "バクーダ", formType: "mega", formLabel: "メガシンカ", types: ["ほのお", "じめん"], hp: 70, atk: 120, def: 100, spa: 145, spd: 105, spe: 20, total: 560, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10087.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10087.ogg" },
    { id: 10067, baseId: 334, name: "メガチルタリス", rawName: "altaria-mega", _baseSpeciesName: "チルタリス", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "フェアリー"], hp: 75, atk: 110, def: 110, spa: 110, spd: 105, spe: 80, total: 590, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10067.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10067.ogg" },
    { id: 10056, baseId: 354, name: "メガジュペッタ", rawName: "banette-mega", _baseSpeciesName: "ジュペッタ", formType: "mega", formLabel: "メガシンカ", types: ["ゴースト"], hp: 64, atk: 165, def: 75, spa: 93, spd: 83, spe: 75, total: 555, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10056.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10056.ogg" },
    { id: 10057, baseId: 359, name: "メガアブソル", rawName: "absol-mega", _baseSpeciesName: "アブソル", formType: "mega", formLabel: "メガシンカ", types: ["あく"], hp: 65, atk: 150, def: 60, spa: 115, spd: 60, spe: 115, total: 565, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10057.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10057.ogg" },
    { id: 10074, baseId: 362, name: "メガオニゴーリ", rawName: "glalie-mega", _baseSpeciesName: "オニゴーリ", formType: "mega", formLabel: "メガシンカ", types: ["こおり"], hp: 80, atk: 120, def: 80, spa: 120, spd: 80, spe: 100, total: 580, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10074.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10074.ogg" },
    { id: 10089, baseId: 373, name: "メガボーマンダ", rawName: "salamence-mega", _baseSpeciesName: "ボーマンダ", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "ひこう"], hp: 95, atk: 145, def: 130, spa: 120, spd: 90, spe: 120, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10089.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10089.ogg" },
    { id: 10076, baseId: 376, name: "メガメタグロス", rawName: "metagross-mega", _baseSpeciesName: "メタグロス", formType: "mega", formLabel: "メガシンカ", types: ["はがね", "エスパー"], hp: 80, atk: 145, def: 150, spa: 105, spd: 110, spe: 110, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10076.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10076.ogg" },
    { id: 10062, baseId: 380, name: "メガラティアス", rawName: "latias-mega", _baseSpeciesName: "ラティアス", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "エスパー"], hp: 80, atk: 100, def: 120, spa: 140, spd: 150, spe: 110, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10062.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10062.ogg" },
    { id: 10063, baseId: 381, name: "メガラティオス", rawName: "latios-mega", _baseSpeciesName: "ラティオス", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "エスパー"], hp: 80, atk: 130, def: 100, spa: 160, spd: 120, spe: 110, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10063.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10063.ogg" },
    { id: 10077, baseId: 382, name: "ゲンシカイオーガ", rawName: "kyogre-primal", _baseSpeciesName: "カイオーガ", formType: "mega", formLabel: "ゲンシカイキ", types: ["みず"], hp: 100, atk: 150, def: 90, spa: 180, spd: 160, spe: 90, total: 770, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10077.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10077.ogg" },
    { id: 10078, baseId: 383, name: "ゲンシグラードン", rawName: "groudon-primal", _baseSpeciesName: "グラードン", formType: "mega", formLabel: "ゲンシカイキ", types: ["じめん", "ほのお"], hp: 100, atk: 180, def: 160, spa: 150, spd: 90, spe: 90, total: 770, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10078.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10078.ogg" },
    { id: 10079, baseId: 384, name: "メガレックウザ", rawName: "rayquaza-mega", _baseSpeciesName: "レックウザ", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "ひこう"], hp: 105, atk: 180, def: 100, spa: 180, spd: 100, spe: 115, total: 780, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10079.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10079.ogg" },
    { id: 10088, baseId: 428, name: "メガミミロップ", rawName: "lopunny-mega", _baseSpeciesName: "ミミロップ", formType: "mega", formLabel: "メガシンカ", types: ["ノーマル", "かくとう"], hp: 65, atk: 136, def: 94, spa: 54, spd: 96, spe: 135, total: 580, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10088.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10088.ogg" },
    { id: 10058, baseId: 445, name: "メガガブリアス", rawName: "garchomp-mega", _baseSpeciesName: "ガブリアス", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "じめん"], hp: 108, atk: 170, def: 115, spa: 120, spd: 95, spe: 92, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10058.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10058.ogg" },
    { id: 10059, baseId: 448, name: "メガルカリオ", rawName: "lucario-mega", _baseSpeciesName: "ルカリオ", formType: "mega", formLabel: "メガシンカ", types: ["かくとう", "はがね"], hp: 70, atk: 145, def: 88, spa: 140, spd: 70, spe: 112, total: 625, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10059.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10059.ogg" },
    { id: 10060, baseId: 460, name: "メガユキノオー", rawName: "abomasnow-mega", _baseSpeciesName: "ユキノオー", formType: "mega", formLabel: "メガシンカ", types: ["くさ", "こおり"], hp: 90, atk: 132, def: 105, spa: 132, spd: 105, spe: 30, total: 594, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10060.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10060.ogg" },
    { id: 10068, baseId: 475, name: "メガエルレイド", rawName: "gallade-mega", _baseSpeciesName: "エルレイド", formType: "mega", formLabel: "メガシンカ", types: ["エスパー", "かくとう"], hp: 68, atk: 165, def: 95, spa: 65, spd: 115, spe: 110, total: 618, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10068.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10068.ogg" },
    { id: 10069, baseId: 531, name: "メガタブンネ", rawName: "audino-mega", _baseSpeciesName: "タブンネ", formType: "mega", formLabel: "メガシンカ", types: ["ノーマル", "フェアリー"], hp: 103, atk: 60, def: 126, spa: 80, spd: 126, spe: 50, total: 545, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10069.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10069.ogg" },
    { id: 10117, baseId: 658, name: "サトシゲッコウガ", rawName: "greninja-ash", _baseSpeciesName: "ゲッコウガ", formType: "other", formLabel: "サトシゲッコウガ", types: ["みず", "あく"], hp: 72, atk: 145, def: 67, spa: 153, spd: 71, spe: 132, total: 640, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10117.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10117.ogg" },
    { id: 10075, baseId: 719, name: "メガディアンシー", rawName: "diancie-mega", _baseSpeciesName: "ディアンシー", formType: "mega", formLabel: "メガシンカ", types: ["いわ", "フェアリー"], hp: 50, atk: 160, def: 110, spa: 160, spd: 110, spe: 110, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10075.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10075.ogg" },
    { id: 10282, baseId: 154, name: "メガメガニウム", rawName: "meganium-mega", _baseSpeciesName: "メガニウム", formType: "mega", formLabel: "メガシンカ", types: ["くさ", "フェアリー"], hp: 80, atk: 92, def: 115, spa: 143, spd: 115, spe: 80, total: 625, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10282.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10282.ogg" },
    // 最新メガシンカ (Pokémon LEGENDS Z-A ＆ DLC)
    { id: 10294, baseId: 658, name: "メガゲッコウガ", rawName: "greninja-mega", _baseSpeciesName: "ゲッコウガ", formType: "mega", formLabel: "メガシンカ", types: ["みず", "あく"], hp: 72, atk: 125, def: 77, spa: 133, spd: 81, spe: 142, total: 630, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10294.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10294.ogg" },
    { id: 10302, baseId: 780, name: "メガジジーロン", rawName: "drampa-mega", _baseSpeciesName: "ジジーロン", formType: "mega", formLabel: "メガシンカ", types: ["ノーマル", "ドラゴン"], hp: 78, atk: 85, def: 110, spa: 160, spd: 116, spe: 36, total: 585, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10302.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10302.ogg" },
    { id: 10303, baseId: 870, name: "メガタイレーツ", rawName: "falinks-mega", _baseSpeciesName: "タイレーツ", formType: "mega", formLabel: "メガシンカ", types: ["かくとう"], hp: 65, atk: 135, def: 135, spa: 70, spd: 65, spe: 100, total: 570, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10303.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10303.ogg" },
    { id: 10304, baseId: 26, name: "メガライチュウX", rawName: "raichu-mega-x", _baseSpeciesName: "ライチュウ", formType: "mega", formLabel: "メガシンカX", types: ["でんき"], hp: 60, atk: 135, def: 95, spa: 90, spd: 95, spe: 110, total: 585, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10304.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10304.ogg" },
    { id: 10305, baseId: 26, name: "メガライチュウY", rawName: "raichu-mega-y", _baseSpeciesName: "ライチュウ", formType: "mega", formLabel: "メガシンカY", types: ["でんき"], hp: 60, atk: 100, def: 55, spa: 160, spd: 80, spe: 130, total: 585, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10305.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10305.ogg" },
    { id: 10307, baseId: 359, name: "メガアブソルZ", rawName: "absol-mega-z", _baseSpeciesName: "アブソル", formType: "mega", formLabel: "メガシンカZ", types: ["あく", "ゴースト"], hp: 65, atk: 154, def: 60, spa: 75, spd: 60, spe: 151, total: 565, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10307.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10307.ogg" },
    { id: 10309, baseId: 445, name: "メガガブリアスZ", rawName: "garchomp-mega-z", _baseSpeciesName: "ガブリアス", formType: "mega", formLabel: "メガシンカZ", types: ["ドラゴン"], hp: 108, atk: 130, def: 85, spa: 141, spd: 85, spe: 151, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10309.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10309.ogg" },
    { id: 10310, baseId: 448, name: "メガルカリオZ", rawName: "lucario-mega-z", _baseSpeciesName: "ルカリオ", formType: "mega", formLabel: "メガシンカZ", types: ["かくとう", "はがね"], hp: 70, atk: 100, def: 70, spa: 164, spd: 70, spe: 151, total: 625, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10310.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10310.ogg" },
    { id: 10325, baseId: 998, name: "メガセグレイブ", rawName: "baxcalibur-mega", _baseSpeciesName: "セグレイブ", formType: "mega", formLabel: "メガシンカ", types: ["ドラゴン", "こおり"], hp: 115, atk: 175, def: 117, spa: 105, spd: 101, spe: 87, total: 700, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10325.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10325.ogg" },
    // 全リージョンフォーム (アローラ・ガラル・ヒスイ・パルデア)
    { id: 10091, baseId: 19, name: "コラッタ (アローラのすがた)", rawName: "rattata-alola", _baseSpeciesName: "コラッタ", formType: "regional", formLabel: "アローラ", types: ["あく", "ノーマル"], hp: 30, atk: 56, def: 35, spa: 25, spd: 35, spe: 72, total: 253, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10091.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10091.ogg" },
    { id: 10092, baseId: 20, name: "ラッタ (アローラのすがた)", rawName: "raticate-alola", _baseSpeciesName: "ラッタ", formType: "regional", formLabel: "アローラ", types: ["あく", "ノーマル"], hp: 75, atk: 71, def: 70, spa: 40, spd: 80, spe: 77, total: 413, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10092.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10092.ogg" },
    { id: 10100, baseId: 26, name: "ライチュウ (アローラのすがた)", rawName: "raichu-alola", _baseSpeciesName: "ライチュウ", formType: "regional", formLabel: "アローラ", types: ["でんき", "エスパー"], hp: 60, atk: 85, def: 50, spa: 95, spd: 85, spe: 110, total: 485, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10100.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10100.ogg" },
    { id: 10101, baseId: 27, name: "サンド (アローラのすがた)", rawName: "sandshrew-alola", _baseSpeciesName: "サンド", formType: "regional", formLabel: "アローラ", types: ["こおり", "はがね"], hp: 50, atk: 75, def: 90, spa: 10, spd: 35, spe: 40, total: 300, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10101.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10101.ogg" },
    { id: 10102, baseId: 28, name: "サンドパン (アローラのすがた)", rawName: "sandslash-alola", _baseSpeciesName: "サンドパン", formType: "regional", formLabel: "アローラ", types: ["こおり", "はがね"], hp: 75, atk: 100, def: 120, spa: 25, spd: 65, spe: 65, total: 450, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10102.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10102.ogg" },
    { id: 10103, baseId: 37, name: "ロコン (アローラのすがた)", rawName: "vulpix-alola", _baseSpeciesName: "ロコン", formType: "regional", formLabel: "アローラ", types: ["こおり"], hp: 38, atk: 41, def: 40, spa: 50, spd: 65, spe: 65, total: 299, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10103.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10103.ogg" },
    { id: 10104, baseId: 38, name: "キュウコン (アローラのすがた)", rawName: "ninetales-alola", _baseSpeciesName: "キュウコン", formType: "regional", formLabel: "アローラ", types: ["こおり", "フェアリー"], hp: 73, atk: 67, def: 75, spa: 81, spd: 100, spe: 109, total: 505, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10104.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10104.ogg" },
    { id: 10105, baseId: 50, name: "ディグダ (アローラのすがた)", rawName: "diglett-alola", _baseSpeciesName: "ディグダ", formType: "regional", formLabel: "アローラ", types: ["じめん", "はがね"], hp: 10, atk: 55, def: 30, spa: 35, spd: 45, spe: 90, total: 265, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10105.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10105.ogg" },
    { id: 10106, baseId: 51, name: "ダグトリオ (アローラのすがた)", rawName: "dugtrio-alola", _baseSpeciesName: "ダグトリオ", formType: "regional", formLabel: "アローラ", types: ["じめん", "はがね"], hp: 35, atk: 100, def: 60, spa: 50, spd: 70, spe: 110, total: 425, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10106.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10106.ogg" },
    { id: 10107, baseId: 52, name: "ニャース (アローラのすがた)", rawName: "meowth-alola", _baseSpeciesName: "ニャース", formType: "regional", formLabel: "アローラ", types: ["あく"], hp: 40, atk: 35, def: 35, spa: 50, spd: 40, spe: 90, total: 290, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10107.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10107.ogg" },
    { id: 10108, baseId: 53, name: "ペルシアン (アローラのすがた)", rawName: "persian-alola", _baseSpeciesName: "ペルシアン", formType: "regional", formLabel: "アローラ", types: ["あく"], hp: 65, atk: 60, def: 60, spa: 75, spd: 65, spe: 115, total: 440, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10108.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10108.ogg" },
    { id: 10109, baseId: 74, name: "イシツブテ (アローラのすがた)", rawName: "geodude-alola", _baseSpeciesName: "イシツブテ", formType: "regional", formLabel: "アローラ", types: ["いわ", "でんき"], hp: 40, atk: 80, def: 100, spa: 30, spd: 30, spe: 20, total: 300, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10109.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10109.ogg" },
    { id: 10110, baseId: 75, name: "ゴローン (アローラのすがた)", rawName: "graveler-alola", _baseSpeciesName: "ゴローン", formType: "regional", formLabel: "アローラ", types: ["いわ", "でんき"], hp: 55, atk: 95, def: 115, spa: 45, spd: 45, spe: 35, total: 390, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10110.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10110.ogg" },
    { id: 10111, baseId: 76, name: "ゴローニャ (アローラのすがた)", rawName: "golem-alola", _baseSpeciesName: "ゴローニャ", formType: "regional", formLabel: "アローラ", types: ["いわ", "でんき"], hp: 80, atk: 120, def: 130, spa: 55, spd: 65, spe: 45, total: 495, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10111.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10111.ogg" },
    { id: 10112, baseId: 88, name: "ベトベター (アローラのすがた)", rawName: "grimer-alola", _baseSpeciesName: "ベトベター", formType: "regional", formLabel: "アローラ", types: ["どく", "あく"], hp: 80, atk: 80, def: 50, spa: 40, spd: 50, spe: 25, total: 325, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10112.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10112.ogg" },
    { id: 10113, baseId: 89, name: "ベトベトン (アローラのすがた)", rawName: "muk-alola", _baseSpeciesName: "ベトベトン", formType: "regional", formLabel: "アローラ", types: ["どく", "あく"], hp: 105, atk: 105, def: 75, spa: 65, spd: 100, spe: 50, total: 500, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10113.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10113.ogg" },
    { id: 10114, baseId: 103, name: "ナッシー (アローラのすがた)", rawName: "exeggutor-alola", _baseSpeciesName: "ナッシー", formType: "regional", formLabel: "アローラ", types: ["くさ", "ドラゴン"], hp: 95, atk: 105, def: 85, spa: 125, spd: 75, spe: 45, total: 530, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10114.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10114.ogg" },
    { id: 10115, baseId: 105, name: "ガラガラ (アローラのすがた)", rawName: "marowak-alola", _baseSpeciesName: "ガラガラ", formType: "regional", formLabel: "アローラ", types: ["ほのお", "ゴースト"], hp: 60, atk: 80, def: 110, spa: 50, spd: 80, spe: 45, total: 425, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10115.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10115.ogg" },
    { id: 10161, baseId: 52, name: "ニャース (ガラルのすがた)", rawName: "meowth-galar", _baseSpeciesName: "ニャース", formType: "regional", formLabel: "ガラル", types: ["はがね"], hp: 50, atk: 65, def: 55, spa: 40, spd: 40, spe: 40, total: 290, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10161.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10161.ogg" },
    { id: 10162, baseId: 77, name: "ポニータ (ガラルのすがた)", rawName: "ponyta-galar", _baseSpeciesName: "ポニータ", formType: "regional", formLabel: "ガラル", types: ["エスパー"], hp: 50, atk: 85, def: 55, spa: 65, spd: 65, spe: 90, total: 410, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10162.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10162.ogg" },
    { id: 10163, baseId: 78, name: "ギャロップ (ガラルのすがた)", rawName: "rapidash-galar", _baseSpeciesName: "ギャロップ", formType: "regional", formLabel: "ガラル", types: ["エスパー", "フェアリー"], hp: 65, atk: 100, def: 70, spa: 80, spd: 80, spe: 105, total: 500, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10163.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10163.ogg" },
    { id: 10164, baseId: 79, name: "ヤドン (ガラルのすがた)", rawName: "slowpoke-galar", _baseSpeciesName: "ヤドン", formType: "regional", formLabel: "ガラル", types: ["エスパー"], hp: 90, atk: 65, def: 65, spa: 40, spd: 40, spe: 15, total: 315, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10164.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10164.ogg" },
    { id: 10165, baseId: 80, name: "ヤドラン (ガラルのすがた)", rawName: "slowbro-galar", _baseSpeciesName: "ヤドラン", formType: "regional", formLabel: "ガラル", types: ["どく", "エスパー"], hp: 95, atk: 100, def: 95, spa: 100, spd: 70, spe: 30, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10165.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10165.ogg" },
    { id: 10166, baseId: 83, name: "カモネギ (ガラルのすがた)", rawName: "farfetchd-galar", _baseSpeciesName: "カモネギ", formType: "regional", formLabel: "ガラル", types: ["かくとう"], hp: 52, atk: 95, def: 55, spa: 58, spd: 62, spe: 55, total: 377, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10166.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10166.ogg" },
    { id: 10167, baseId: 110, name: "マタドガス (ガラルのすがた)", rawName: "weezing-galar", _baseSpeciesName: "マタドガス", formType: "regional", formLabel: "ガラル", types: ["どく", "フェアリー"], hp: 65, atk: 90, def: 120, spa: 85, spd: 70, spe: 60, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10167.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10167.ogg" },
    { id: 10168, baseId: 122, name: "バリヤード (ガラルのすがた)", rawName: "mr-mime-galar", _baseSpeciesName: "バリヤード", formType: "regional", formLabel: "ガラル", types: ["こおり", "エスパー"], hp: 50, atk: 65, def: 65, spa: 90, spd: 90, spe: 100, total: 460, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10168.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10168.ogg" },
    { id: 10169, baseId: 144, name: "フリーザー (ガラルのすがた)", rawName: "articuno-galar", _baseSpeciesName: "フリーザー", formType: "regional", formLabel: "ガラル", types: ["エスパー", "ひこう"], hp: 90, atk: 85, def: 85, spa: 125, spd: 100, spe: 95, total: 580, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10169.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10169.ogg" },
    { id: 10170, baseId: 145, name: "サンダー (ガラルのすがた)", rawName: "zapdos-galar", _baseSpeciesName: "サンダー", formType: "regional", formLabel: "ガラル", types: ["かくとう", "ひこう"], hp: 90, atk: 125, def: 90, spa: 85, spd: 90, spe: 100, total: 580, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10170.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10170.ogg" },
    { id: 10171, baseId: 146, name: "ファイヤー (ガラルのすがた)", rawName: "moltres-galar", _baseSpeciesName: "ファイヤー", formType: "regional", formLabel: "ガラル", types: ["あく", "ひこう"], hp: 90, atk: 85, def: 90, spa: 100, spd: 125, spe: 90, total: 580, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10171.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10171.ogg" },
    { id: 10172, baseId: 199, name: "ヤドキング (ガラルのすがた)", rawName: "slowking-galar", _baseSpeciesName: "ヤドキング", formType: "regional", formLabel: "ガラル", types: ["どく", "エスパー"], hp: 95, atk: 65, def: 80, spa: 110, spd: 110, spe: 30, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10172.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10172.ogg" },
    { id: 10173, baseId: 222, name: "サニーゴ (ガラルのすがた)", rawName: "corsola-galar", _baseSpeciesName: "サニーゴ", formType: "regional", formLabel: "ガラル", types: ["ゴースト"], hp: 60, atk: 55, def: 100, spa: 65, spd: 100, spe: 30, total: 410, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10173.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10173.ogg" },
    { id: 10174, baseId: 263, name: "ジグザグマ (ガラルのすがた)", rawName: "zigzagoon-galar", _baseSpeciesName: "ジグザグマ", formType: "regional", formLabel: "ガラル", types: ["あく", "ノーマル"], hp: 38, atk: 30, def: 41, spa: 30, spd: 41, spe: 60, total: 240, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10174.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10174.ogg" },
    { id: 10175, baseId: 264, name: "マッスグマ (ガラルのすがた)", rawName: "linoone-galar", _baseSpeciesName: "マッスグマ", formType: "regional", formLabel: "ガラル", types: ["あく", "ノーマル"], hp: 78, atk: 70, def: 61, spa: 50, spd: 61, spe: 100, total: 420, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10175.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10175.ogg" },
    { id: 10176, baseId: 554, name: "ダルマッカ (ガラルのすがた)", rawName: "darumaka-galar", _baseSpeciesName: "ダルマッカ", formType: "regional", formLabel: "ガラル", types: ["こおり"], hp: 70, atk: 90, def: 45, spa: 15, spd: 45, spe: 50, total: 315, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10176.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10176.ogg" },
    { id: 10177, baseId: 555, name: "ヒヒダルマ (ガラルのすがた)", rawName: "darmanitan-galar-standard", _baseSpeciesName: "ヒヒダルマ", formType: "regional", formLabel: "ガラル", types: ["こおり"], hp: 105, atk: 140, def: 55, spa: 30, spd: 55, spe: 95, total: 480, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10177.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10177.ogg" },
    { id: 10178, baseId: 555, name: "ヒヒダルマ (ガラルのすがた・ダルマモード)", rawName: "darmanitan-galar-zen", _baseSpeciesName: "ヒヒダルマ", formType: "regional", formLabel: "ガラル (ダルマモード)", types: ["こおり", "ほのお"], hp: 105, atk: 160, def: 55, spa: 30, spd: 55, spe: 135, total: 540, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10178.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10178.ogg" },
    { id: 10179, baseId: 562, name: "デスマス (ガラルのすがた)", rawName: "yamask-galar", _baseSpeciesName: "デスマス", formType: "regional", formLabel: "ガラル", types: ["じめん", "ゴースト"], hp: 38, atk: 55, def: 85, spa: 30, spd: 65, spe: 30, total: 303, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10179.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10179.ogg" },
    { id: 10180, baseId: 618, name: "マッギョ (ガラルのすがた)", rawName: "stunfisk-galar", _baseSpeciesName: "マッギョ", formType: "regional", formLabel: "ガラル", types: ["じめん", "はがね"], hp: 109, atk: 81, def: 99, spa: 66, spd: 84, spe: 32, total: 471, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10180.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10180.ogg" },
    { id: 10229, baseId: 58, name: "ガーディ (ヒスイのすがた)", rawName: "growlithe-hisui", _baseSpeciesName: "ガーディ", formType: "regional", formLabel: "ヒスイ", types: ["ほのお", "いわ"], hp: 60, atk: 75, def: 45, spa: 65, spd: 50, spe: 55, total: 350, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10229.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10229.ogg" },
    { id: 10230, baseId: 59, name: "ウインディ (ヒスイのすがた)", rawName: "arcanine-hisui", _baseSpeciesName: "ウインディ", formType: "regional", formLabel: "ヒスイ", types: ["ほのお", "いわ"], hp: 95, atk: 115, def: 80, spa: 95, spd: 80, spe: 90, total: 555, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10230.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10230.ogg" },
    { id: 10231, baseId: 100, name: "ビリリダマ (ヒスイのすがた)", rawName: "voltorb-hisui", _baseSpeciesName: "ビリリダマ", formType: "regional", formLabel: "ヒスイ", types: ["でんき", "くさ"], hp: 40, atk: 30, def: 50, spa: 55, spd: 55, spe: 100, total: 330, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10231.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10231.ogg" },
    { id: 10232, baseId: 101, name: "マルマイン (ヒスイのすがた)", rawName: "electrode-hisui", _baseSpeciesName: "マルマイン", formType: "regional", formLabel: "ヒスイ", types: ["でんき", "くさ"], hp: 60, atk: 50, def: 70, spa: 80, spd: 80, spe: 150, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10232.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10232.ogg" },
    { id: 10233, baseId: 157, name: "バクフーン (ヒスイのすがた)", rawName: "typhlosion-hisui", _baseSpeciesName: "バクフーン", formType: "regional", formLabel: "ヒスイ", types: ["ほのお", "ゴースト"], hp: 73, atk: 84, def: 78, spa: 119, spd: 85, spe: 95, total: 534, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10233.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10233.ogg" },
    { id: 10234, baseId: 211, name: "ハリーセン (ヒスイのすがた)", rawName: "qwilfish-hisui", _baseSpeciesName: "ハリーセン", formType: "regional", formLabel: "ヒスイ", types: ["あく", "どく"], hp: 65, atk: 95, def: 85, spa: 55, spd: 55, spe: 85, total: 440, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10234.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10234.ogg" },
    { id: 10235, baseId: 215, name: "ニューラ (ヒスイのすがた)", rawName: "sneasel-hisui", _baseSpeciesName: "ニューラ", formType: "regional", formLabel: "ヒスイ", types: ["かくとう", "どく"], hp: 55, atk: 95, def: 55, spa: 35, spd: 75, spe: 115, total: 430, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10235.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10235.ogg" },
    { id: 10236, baseId: 503, name: "ダイケンキ (ヒスイのすがた)", rawName: "samurott-hisui", _baseSpeciesName: "ダイケンキ", formType: "regional", formLabel: "ヒスイ", types: ["みず", "あく"], hp: 90, atk: 108, def: 80, spa: 100, spd: 65, spe: 85, total: 528, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10236.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10236.ogg" },
    { id: 10237, baseId: 549, name: "ドレディア (ヒスイのすがた)", rawName: "lilligant-hisui", _baseSpeciesName: "ドレディア", formType: "regional", formLabel: "ヒスイ", types: ["くさ", "かくとう"], hp: 70, atk: 105, def: 75, spa: 50, spd: 75, spe: 105, total: 480, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10237.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10237.ogg" },
    { id: 10238, baseId: 570, name: "ゾロア (ヒスイのすがた)", rawName: "zorua-hisui", _baseSpeciesName: "ゾロア", formType: "regional", formLabel: "ヒスイ", types: ["ノーマル", "ゴースト"], hp: 35, atk: 60, def: 40, spa: 85, spd: 40, spe: 70, total: 330, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10238.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10238.ogg" },
    { id: 10239, baseId: 571, name: "ゾロアーク (ヒスイのすがた)", rawName: "zoroark-hisui", _baseSpeciesName: "ゾロアーク", formType: "regional", formLabel: "ヒスイ", types: ["ノーマル", "ゴースト"], hp: 55, atk: 100, def: 60, spa: 125, spd: 60, spe: 110, total: 510, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10239.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10239.ogg" },
    { id: 10240, baseId: 628, name: "ウォーグル (ヒスイのすがた)", rawName: "braviary-hisui", _baseSpeciesName: "ウォーグル", formType: "regional", formLabel: "ヒスイ", types: ["エスパー", "ひこう"], hp: 110, atk: 83, def: 70, spa: 112, spd: 70, spe: 65, total: 510, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10240.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10240.ogg" },
    { id: 10241, baseId: 705, name: "ヌメイル (ヒスイのすがた)", rawName: "sliggoo-hisui", _baseSpeciesName: "ヌメイル", formType: "regional", formLabel: "ヒスイ", types: ["はがね", "ドラゴン"], hp: 58, atk: 75, def: 83, spa: 83, spd: 113, spe: 40, total: 452, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10241.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10241.ogg" },
    { id: 10242, baseId: 706, name: "ヌメルゴン (ヒスイのすがた)", rawName: "goodra-hisui", _baseSpeciesName: "ヌメルゴン", formType: "regional", formLabel: "ヒスイ", types: ["はがね", "ドラゴン"], hp: 80, atk: 100, def: 100, spa: 110, spd: 150, spe: 60, total: 600, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10242.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10242.ogg" },
    { id: 10243, baseId: 713, name: "クレベース (ヒスイのすがた)", rawName: "avalugg-hisui", _baseSpeciesName: "クレベース", formType: "regional", formLabel: "ヒスイ", types: ["こおり", "いわ"], hp: 95, atk: 127, def: 184, spa: 34, spd: 36, spe: 38, total: 514, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10243.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10243.ogg" },
    { id: 10244, baseId: 724, name: "ジュナイパー (ヒスイのすがた)", rawName: "decidueye-hisui", _baseSpeciesName: "ジュナイパー", formType: "regional", formLabel: "ヒスイ", types: ["くさ", "かくとう"], hp: 88, atk: 112, def: 80, spa: 95, spd: 95, spe: 60, total: 530, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10244.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10244.ogg" },
    { id: 10250, baseId: 128, name: "ケンタロス (パルデアのすがた・コンバット種)", rawName: "tauros-paldea-combat-breed", _baseSpeciesName: "ケンタロス", formType: "regional", formLabel: "パルデア (かくとう)", types: ["かくとう"], hp: 75, atk: 110, def: 105, spa: 30, spd: 70, spe: 100, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10250.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10250.ogg" },
    { id: 10251, baseId: 128, name: "ケンタロス (パルデアのすがた・ブレイズ種)", rawName: "tauros-paldea-blaze-breed", _baseSpeciesName: "ケンタロス", formType: "regional", formLabel: "パルデア (ほのお)", types: ["かくとう", "ほのお"], hp: 75, atk: 110, def: 105, spa: 30, spd: 70, spe: 100, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10251.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10251.ogg" },
    { id: 10252, baseId: 128, name: "ケンタロス (パルデアのすがた・ウォーター種)", rawName: "tauros-paldea-aqua-breed", _baseSpeciesName: "ケンタロス", formType: "regional", formLabel: "パルデア (みず)", types: ["かくとう", "みず"], hp: 75, atk: 110, def: 105, spa: 30, spd: 70, spe: 100, total: 490, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10252.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10252.ogg" },
    { id: 10253, baseId: 194, name: "ウパー (パルデアのすがた)", rawName: "wooper-paldea", _baseSpeciesName: "ウパー", formType: "regional", formLabel: "パルデア", types: ["どく", "じめん"], hp: 55, atk: 45, def: 45, spa: 25, spd: 25, spe: 15, total: 210, image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10253.png", cry: "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10253.ogg" },

];

let pokemonList = [];
let selectedTypes = new Set();
let currentFormFilter = 'all';
const TOTAL_POKEMON_TARGET = 1251;
const POKETONE_DATA_AUDIT_VERSION = 2;
const API_META_KEY = 'poketone_api_meta_v1';
const DYNAMIC_GEN_META_KEY = 'poketone_gen_meta_v1';
const EMBEDDED_FALLBACK_BY_ID = new Map(EMBEDDED_FALLBACK_POKEMON.map(p => [p.id, p]));
const REPAIRED_FALLBACK_IDS = new Set([10048, 10282, 10294, 10302, 10303, 10307, 10309, 10310, 10325]);
let totalPokemonTarget = TOTAL_POKEMON_TARGET;
let speciesGenMap = {};
const GENERATION_CONFIG = { 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {}, 7: {}, 8: {}, 9: {} };
const DYNAMIC_PRE_EVOLUTION_IDS = new Set();
let isPlayingAudio = false;

// 描画パフォーマンス向上のための変数
const PAGE_SIZE = 48;
let renderedCount = 0;
let currentFilteredList = [];
let infiniteScrollObserver = null;
let searchDebounceTimeout = null;

// 除外判定：キョダイマックス、ピカチュウ/イーブイ/コライドン/ミライドンの不要な姿、重複アローラ姿(totem)、パルデアケンタロスの重複、ノココッチ等同種族値の姿違い重複等
function shouldExcludePokemon(rawName, id, baseId) {
    const n = (rawName || '').toLowerCase();

    // 1. キョダイマックスの姿の完全除外
    if (n.includes('-gmax')) {
        return true;
    }

    // 2. ピカチュウの姿違いを除外 (ID 25 の基本姿のみ残す)
    if ((n.startsWith('pikachu-') || baseId === 25) && id !== 25) {
        return true;
    }

    // 3. イーブイの姿違いを除外 (ID 133 の基本姿のみ残す。パートナーイーブイ等を除外)
    if ((n.startsWith('eevee-') || baseId === 133) && id !== 133) {
        return true;
    }

    // 4. コライドンの派生形態を除外 (ID 1007 の基本姿のみ残す)
    if ((n.startsWith('koraidon-') || baseId === 1007) && id !== 1007) {
        return true;
    }

    // 5. ミライドンの派生形態を除外 (ID 1008 の基本姿のみ残す)
    if ((n.startsWith('miraidon-') || baseId === 1008) && id !== 1008) {
        return true;
    }

    // 6. アローララッタ (ID 20)、ガラガラ (ID 105) などのぬしポケモン(totem)重複を除外
    // 例: raticate-totem-alola, marowak-totem 等の重複を除外
    if (n.includes('-totem')) {
        return true;
    }

    // 7. パルデアケンタロス (ID 128) はコンバット種 (かくとう)、ブレイズ種 (ほのお)、ウォーター種 (みず) の全3種をすべて収録

    // 8. ノココッチの姿違い統一 (ふたふしフォルム ID 982 を残し、みつふしフォルム ID 10255 を除外)
    if (n.includes('dudunsparce-three-segment') || id === 10255) {
        return true;
    }

    // 9. イッカネズミの姿違い統一 (4ひきかぞく ID 925 を残し、3びきかぞく ID 10257 を除外)
    if (n.includes('maushold-family-of-three') || id === 10257) {
        return true;
    }

    // 10. シャリタツの姿違い統一 (そったすがた ID 978, 10322 を残し、たれた/のびた姿 ID 10258, 10259, 10323, 10324 を除外)
    if (n.includes('tatsugiri-droopy') || n.includes('tatsugiri-stretchy') || id === 10258 || id === 10259 || id === 10323 || id === 10324) {
        return true;
    }

    // 11. イキリンコの色違い姿統一 (みどりのすがお ID 931 を残し、あお/きいろ/しろ ID 10260-10262 を除外)
    if (n.includes('squawkabilly-blue') || n.includes('squawkabilly-yellow') || n.includes('squawkabilly-white') || (id >= 10260 && id <= 10262)) {
        return true;
    }

    // 12. バスラオのすじ違い統一 (あかすじ ID 550 を残し、あおすじ ID 10016 / しろすじ ID 10247 を除外)
    if (n.includes('basculin-blue') || n.includes('basculin-white') || id === 10016 || id === 10247) {
        return true;
    }

    // 13. メテノの同値カラーバリエーション除外 (流星ID 774 と コアID 10136 のみを残す)
    if (n.startsWith('minior-') && (n.includes('-meteor') || (id >= 10130 && id <= 10142)) && id !== 774 && id !== 10136) {
        return true;
    }

    // 14. マギアナ (500年前のすがた) の重複除外 (ID 10147, 10318)
    if (n.includes('magearna-original') || id === 10147 || id === 10318) {
        return true;
    }

    // 15. ザルード (とうちゃん) の重複除外 (ID 10192)
    if (n.includes('zarude-dada') || id === 10192) {
        return true;
    }

    // 16. ニャオニクス (メス) の重複除外 (種族値がオスID 678と同一のため ID 10025, 10326 を除外)
    if (n.includes('meowstic-female') || id === 10025 || id === 10326) {
        return true;
    }

    // 17. ストリンダー (ローなすがた) の重複除外 (種族値がハイID 849と同一のため ID 10184 を除外)
    if (n.includes('toxtricity-low-key') || id === 10184) {
        return true;
    }

    // 17.5 ゲッコウガの重複形態（きずなへんげ準備形態 ID 10116）の除外（種族値530で通常ゲッコウガと同一のため除外。種族値640のサトシゲッコウガ ID 10117 は許可）
    if (n.includes('greninja-battle-bond') || id === 10116) {
        return true;
    }

    // 17.6 ミミッキュ (ばけたすがた) の重複除外 (種族値が通常 ID 778 と同一のため ID 10143 を除外)
    if (n.includes('mimikyu-busted') || id === 10143) {
        return true;
    }

    // 18. 非公式・存在しない架空メガシンカ（メガメガヤンマ / メガリザードンZ / メガミュウツーZ）の完全除外
    if (
        n.includes('yanmega-mega') || n.includes('charizard-mega-z') || n.includes('mewtwo-mega-z') ||
        id === 10999 || id === 10538 || id === 10539
    ) {
        return true;
    }

    return false;
}

// ポケモンの基本種族名（メガ、ゲンシ、リージョン名、フォルム名などの付加情報を除去した純粋な名前）を取得
function cleanBaseSpeciesName(name) {
    if (!name) return '';
    let s = String(name).trim();

    // 半角・全角の丸括弧以降（「 (ヒスイのすがた)」「（ガラルのすがた）」等）をすべて一括除去
    // 複数回連結されている場合でも、最初の丸括弧から後ろをすべて切り落とす
    s = s.replace(/[\s\u3000]*[\(\uff08].*$/, '').trim();

    // 「メガニウム」「メガヤンマ」のように元の種族名自体に「メガ」が含まれるポケモンの特殊処理
    // 例: 「メガメガニウム」 -> 「メガニウム」 / 「メガヤンマ」 -> 「メガヤンマ」（先頭のメガを削らない）
    if (/^メガメガニウム/i.test(s)) {
        s = s.replace(/^メガ/, '');
    } else if (/^メガニウム/i.test(s) || /^メガヤンマ/i.test(s)) {
        // 元々の種族名が「メガニウム」「メガヤンマ」なので先頭の「メガ」は削らない
    } else {
        // 通常のポケモン：先頭の「メガ」「ゲンシ」を除去（例: メガルカリオ -> ルカリオ）
        s = s.replace(/^(メガ|ゲンシ)/, '');
    }

    // 末尾のメガシンカ記号 (X, Y, Z) を除去
    // ※ ポリゴンZなどの通常種名の末尾Zを誤って削らないよう保護
    if (s !== 'ポリゴンZ') {
        s = s.replace(/[XYZ]$/, '');
    }

    return s.trim();
}

// フォルム情報の自動判定
function determineFormInfo(rawName, id, speciesName, isDefault = null) {
    const baseName = cleanBaseSpeciesName(speciesName);

    if ((id > 0 && id < 10000) || isDefault === true) {
        return {
            formType: 'normal',
            formLabel: '通常',
            displayName: speciesName || baseName
        };
    }

    const n = (rawName || '').toLowerCase();

    // サトシゲッコウガ（きずなへんげ・種族値640 / メガゲッコウガ10294とは別の特殊フォルム）
    if (n.includes('greninja-ash') || id === 10117) {
        return { formType: 'other', formLabel: 'サトシゲッコウガ', displayName: 'サトシゲッコウガ' };
    }

    // メガシンカ / ゲンシカイキ
    if (n.includes('-mega-z')) {
        return { formType: 'mega', formLabel: 'メガシンカZ', displayName: `メガ${baseName}Z` };
    }
    if (n.includes('-mega-x')) {
        return { formType: 'mega', formLabel: 'メガシンカX', displayName: `メガ${baseName}X` };
    }
    if (n.includes('-mega-y')) {
        return { formType: 'mega', formLabel: 'メガシンカY', displayName: `メガ${baseName}Y` };
    }
    if (n.includes('-mega')) {
        return { formType: 'mega', formLabel: 'メガシンカ', displayName: `メガ${baseName}` };
    }
    if (n.includes('-primal')) {
        return { formType: 'mega', formLabel: 'ゲンシカイキ', displayName: `ゲンシ${baseName}` };
    }

    // リージョンフォーム
    if (n.includes('-alola')) {
        return { formType: 'regional', formLabel: 'アローラ', displayName: `${baseName} (アローラのすがた)` };
    }
    if (n.includes('-galar')) {
        if (n.includes('darmanitan-galar-zen')) {
            return { formType: 'regional', formLabel: 'ガラル (ダルマモード)', displayName: `${baseName} (ガラルのすがた・ダルマモード)` };
        }
        return { formType: 'regional', formLabel: 'ガラル', displayName: `${baseName} (ガラルのすがた)` };
    }
    if (n.includes('-hisui')) {
        return { formType: 'regional', formLabel: 'ヒスイ', displayName: `${baseName} (ヒスイのすがた)` };
    }
    if (n.includes('tauros-paldea-combat') || (n.includes('tauros-paldea') && n.includes('combat'))) {
        return { formType: 'regional', formLabel: 'パルデア (かくとう)', displayName: `${baseName} (パルデアのすがた・コンバット種)` };
    }
    if (n.includes('tauros-paldea-blaze') || (n.includes('tauros-paldea') && n.includes('blaze'))) {
        return { formType: 'regional', formLabel: 'パルデア (ほのお)', displayName: `${baseName} (パルデアのすがた・ブレイズ種)` };
    }
    if (n.includes('tauros-paldea-aqua') || (n.includes('tauros-paldea') && n.includes('aqua'))) {
        return { formType: 'regional', formLabel: 'パルデア (みず)', displayName: `${baseName} (パルデアのすがた・ウォーター種)` };
    }
    if (n.includes('-paldea')) {
        return { formType: 'regional', formLabel: 'パルデア', displayName: `${baseName} (パルデアのすがた)` };
    }

    // キョダイマックス
    if (n.includes('-gmax')) {
        return { formType: 'other', formLabel: 'キョダイマックス', displayName: `${baseName} (キョダイマックス)` };
    }

    // その他の形態
    if (n.includes('-origin')) {
        return { formType: 'other', formLabel: 'オリジン', displayName: `${baseName} (オリジンフォルム)` };
    }
    if (n.includes('-therian')) {
        return { formType: 'other', formLabel: 'れいじゅう', displayName: `${baseName} (れいじゅうフォルム)` };
    }
    if (n.includes('-crowned')) {
        return { formType: 'other', formLabel: 'けんのおう/たてのおう', displayName: `${baseName} (けんのおう/たてのおう)` };
    }
    if (n.includes('-attack')) {
        return { formType: 'other', formLabel: 'アタック', displayName: `${baseName} (アタックフォルム)` };
    }
    if (n.includes('-defense')) {
        return { formType: 'other', formLabel: 'ディフェンス', displayName: `${baseName} (ディフェンスフォルム)` };
    }
    if (n.includes('-speed')) {
        return { formType: 'other', formLabel: 'スピード', displayName: `${baseName} (スピードフォルム)` };
    }
    if (n.includes('-wash')) return { formType: 'other', formLabel: 'ウォッシュ', displayName: `${baseName} (ウォッシュ)` };
    if (n.includes('-heat')) return { formType: 'other', formLabel: 'ヒート', displayName: `${baseName} (ヒート)` };
    if (n.includes('-frost')) return { formType: 'other', formLabel: 'フロスト', displayName: `${baseName} (フロスト)` };
    if (n.includes('-fan')) return { formType: 'other', formLabel: 'スピン', displayName: `${baseName} (スピン)` };
    if (n.includes('-mow')) return { formType: 'other', formLabel: 'カット', displayName: `${baseName} (カット)` };

    // バドレックス合体フォルム（レイスポス・ブリザポス合体）
    if (n.includes('calyrex-ice')) {
        return { formType: 'other', formLabel: 'はくばじょう', displayName: `${baseName} (はくばじょうのすがた)` };
    }
    if (n.includes('calyrex-shadow')) {
        return { formType: 'other', formLabel: 'こくばじょう', displayName: `${baseName} (こくばじょうのすがた)` };
    }

    // キュレム合体フォルム (レシラム・ゼクロム合体)
    if (n.includes('kyurem-white')) {
        return { formType: 'other', formLabel: 'ホワイトキュレム', displayName: `ホワイトキュレム` };
    }
    if (n.includes('kyurem-black')) {
        return { formType: 'other', formLabel: 'ブラックキュレム', displayName: `ブラックキュレム` };
    }

    // ネクロズマ合体フォルム (ソルガレオ・ルナアーラ合体)
    if (n.includes('necrozma-dusk')) {
        return { formType: 'other', formLabel: 'たそがれ', displayName: `${baseName} (たそがれのたてがみ)` };
    }
    if (n.includes('necrozma-dawn')) {
        return { formType: 'other', formLabel: 'あかつき', displayName: `${baseName} (あかつきのつばさ)` };
    }
    if (n.includes('necrozma-ultra')) {
        return { formType: 'other', formLabel: 'ウルトラ', displayName: `ウルトラ${baseName}` };
    }

    // ウーラオス
    if (n.includes('urshifu-rapid-strike')) {
        return { formType: 'other', formLabel: 'れんげき', displayName: `${baseName} (れんげきのかた)` };
    }
    if (n.includes('urshifu-single-strike')) {
        return { formType: 'other', formLabel: 'いちげき', displayName: `${baseName} (いちげきのかた)` };
    }

    const suffix = (rawName || '').split('-').slice(1).join(' ');
    return {
        formType: 'other',
        formLabel: suffix || '別フォルム',
        displayName: suffix ? `${baseName} (${suffix})` : baseName
    };
}

function showAlert(msg) {
    document.getElementById('custom-alert-message').textContent = msg;
    document.getElementById('custom-alert-modal').classList.remove('hidden');
}
function closeCustomAlert() {
    document.getElementById('custom-alert-modal').classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof initDynamicGenerationMeta === 'function') {
        initDynamicGenerationMeta();
    }
    // 起動直後に即座に内蔵フォールバックデータを適用（0件放置の防止＆画像URL完全補完）
    pokemonList = [...EMBEDDED_FALLBACK_POKEMON]
        .filter(p => !shouldExcludePokemon(p.rawName || p.name, p.id, p.baseId))
        .map(p => ({ ...p, _isFallback: true, image: getPokemonImageUrl(p) }));
    if (typeof rebuildDerivedPokemonMeta === 'function') {
        rebuildDerivedPokemonMeta();
    }
    updateLoadedCount();
    updateFormCounts();

    if (typeof switchAppMode === 'function') switchAppMode('quiz'); // クイズモードを初期表示（メイン機能）
    if (typeof initQuizTotalDiffSetting === 'function') {
        initQuizTotalDiffSetting();
    }
    if (typeof renderQuizGenCards === 'function') renderQuizGenCards();
    if (typeof updateQuizRangeSummary === 'function') updateQuizRangeSummary();
    renderTypeFilters();
    initFormFilterEvents();
    if (typeof preloadAllSoundEffectsRaw === 'function') {
        preloadAllSoundEffectsRaw();
    }
    fetchOptimizedPokemonData();

    const searchInput = document.getElementById('search-input');
    const stickySearchInput = document.getElementById('sticky-search-input');
    const sortSelect = document.getElementById('sort-select');
    const stickySortSelect = document.getElementById('sticky-sort-select');

    function onSearchChange(val) {
        if (searchInput && searchInput.value !== val) searchInput.value = val;
        if (stickySearchInput && stickySearchInput.value !== val) stickySearchInput.value = val;
        clearTimeout(searchDebounceTimeout);
        searchDebounceTimeout = setTimeout(() => {
            filterAndRenderPokemon();
        }, 350);
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => onSearchChange(e.target.value));
    }
    if (stickySearchInput) {
        stickySearchInput.addEventListener('input', (e) => onSearchChange(e.target.value));
    }

    function onSortChange(val) {
        if (sortSelect && sortSelect.value !== val) sortSelect.value = val;
        if (stickySortSelect && stickySortSelect.value !== val) stickySortSelect.value = val;
        filterAndRenderPokemon();
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => onSortChange(e.target.value));
    }
    if (stickySortSelect) {
        stickySortSelect.addEventListener('change', (e) => onSortChange(e.target.value));
    }

    function handleResetTypes() {
        selectedTypes.clear();
        syncTypeChips();
        filterAndRenderPokemon();
    }

    const resetBtn1 = document.getElementById('reset-types');
    const resetBtn2 = document.getElementById('sticky-reset-types');
    if (resetBtn1) resetBtn1.addEventListener('click', handleResetTypes);
    if (resetBtn2) resetBtn2.addEventListener('click', handleResetTypes);

    document.getElementById('detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'detail-modal') closeDetailModal();
    });
});

function initFormFilterEvents() {
    const chips = document.querySelectorAll('.form-filter-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const formVal = chip.dataset.form;
            // 既に選択されている項目を再クリックしたら解除（未選択＝すべて表示）
            if (currentFormFilter === formVal) {
                currentFormFilter = 'all';
            } else {
                currentFormFilter = formVal;
            }

            // メイン・sticky両方のすべてのチップのアクティブ状態を同期
            document.querySelectorAll('.form-filter-chip').forEach(c => {
                if (c.dataset.form === currentFormFilter) {
                    c.classList.add('bg-slate-900', 'text-white', 'border-slate-900', 'shadow-xs');
                    c.classList.remove('bg-slate-100', 'text-slate-700', 'border-slate-200');
                } else {
                    c.classList.remove('bg-slate-900', 'text-white', 'border-slate-900', 'shadow-xs');
                    c.classList.add('bg-slate-100', 'text-slate-700', 'border-slate-200');
                }
            });
            filterAndRenderPokemon();
        });
    });
}

function updateFormCounts() {
    const counts = {
        mega: pokemonList.filter(p => p.formType === 'mega').length,
        regional: pokemonList.filter(p => p.formType === 'regional').length,
        normal: pokemonList.filter(p => p.formType === 'normal').length,
        other: pokemonList.filter(p => p.formType === 'other').length
    };

    ['mega', 'regional', 'normal', 'other'].forEach(key => {
        const el1 = document.getElementById(`count-${key}`);
        const el2 = document.getElementById(`sticky-count-${key}`);
        if (el1) el1.textContent = counts[key];
        if (el2) el2.textContent = counts[key];
    });
}

const POKETONE_CACHE_KEY = 'poketone_clean_v13';
const POKETONE_SYNC_FLAG_KEY = 'poketone_mega_sync_v13';
const LEGACY_POKETONE_CACHE_KEYS = [
    'poketone_clean_v12', 'poketone_clean_v11', 'poketone_clean_v10',
    'poketone_clean_v9', 'poketone_clean_v8', 'poketone_clean_v7',
    'poketone_clean_v6', 'poketone_clean_v5', 'poketone_clean_v4',
    'poketone_clean_v3', 'poketone_clean_v2', 'poketone_clean_v1',
    'pokestats_master_v1351_all_forms'
];

function parsePokeApiId(url, resource = '') {
    if (!url || typeof url !== 'string') return 0;
    const pattern = resource
        ? new RegExp(`/${resource}/(\\d+)/?`)
        : /\/(\d+)\/?$/;
    const m = url.match(pattern);
    return m ? parseInt(m[1], 10) : 0;
}

function extractJapaneseName(names, fallback = '') {
    if (!Array.isArray(names) || names.length === 0) return fallback;
    const findByLang = (targets) => names.find(n => targets.includes((n.language?.name || '').toLowerCase()));
    const entry = findByLang(['ja']) || findByLang(['ja-hrkt']) || findByLang(['roomaji', 'ja-roma']);
    return entry?.name || fallback;
}

function loadJsonStorage(key, fallback = null, validator = null) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (typeof validator === 'function' && !validator(parsed)) {
            console.warn(`Corrupted cache structure detected for "${key}". Removing broken entry.`);
            try { localStorage.removeItem(key); } catch (e) { }
            return fallback;
        }
        return parsed;
    } catch (e) {
        console.warn(`JSON parse error in cache "${key}". Removing corrupted entry.`);
        try { localStorage.removeItem(key); } catch (rmErr) { }
        return fallback;
    }
}

function saveJsonStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { }
}

function loadApiMeta() {
    const meta = loadJsonStorage(API_META_KEY, {}, val => val && typeof val === 'object' && !Array.isArray(val));
    return meta || {};
}

function saveApiMeta(patch) {
    const next = { ...loadApiMeta(), ...patch };
    saveJsonStorage(API_META_KEY, next);
    return next;
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        clearTimeout(timeoutId);
    }
}

function rebuildDerivedPokemonMeta() {
    DYNAMIC_PRE_EVOLUTION_IDS.clear();
    if (!Array.isArray(pokemonList)) return;
    pokemonList.forEach(p => {
        if (!p) return;
        if (p.evolvesFromId && Number.isFinite(p.evolvesFromId)) {
            DYNAMIC_PRE_EVOLUTION_IDS.add(p.evolvesFromId);
        }
        if (p.gen && p.baseId) {
            speciesGenMap[p.baseId] = p.gen;
        }
    });
}

function refreshSyncUi(shouldRenderPokedex = false) {
    updateLoadedCount();
    updateFormCounts();
    if (shouldRenderPokedex || currentAppMode === 'pokedex') {
        filterAndRenderPokemon();
    }
    if (typeof invalidateChampionsResolveCache === 'function') {
        invalidateChampionsResolveCache();
    }
    if (currentAppMode === 'champions' && typeof renderChampionsGrid === 'function') {
        renderChampionsGrid();
    }
    if (typeof renderQuizGenCards === 'function') renderQuizGenCards();
    if (typeof quizSelectedDifficulty !== 'undefined' && quizSelectedDifficulty === 'champions' && typeof renderChampionsRegCards === 'function') {
        renderChampionsRegCards();
    }
    if (typeof updateQuizRangeSummary === 'function') updateQuizRangeSummary();
    if (typeof window.onPokedexDataUpdated === 'function') window.onPokedexDataUpdated(pokemonList);
}

// 全世代のポケモンが十分に存在するか検証する関数（完全性チェック）
function checkAllGensPresent(list) {
    if (!list || list.length < 500) return false;
    for (let gen = 1; gen <= 9; gen++) {
        const count = list.filter(p => getPokemonGeneration(p) === gen).length;
        if (count < 5) return false; // 基本1〜9世代に各最低5匹以上存在すること
    }
    return true;
}

/**
 * 単一ポケモンレコードの必須フィールド・種族値整合性を検証する
 */
function isValidPokemonRecord(p) {
    if (!p || typeof p !== 'object') return false;
    if (!Number.isInteger(p.id) || p.id <= 0) return false;
    if (typeof p.name !== 'string' || p.name.trim().length === 0) return false;
    if (typeof p.rawName !== 'string' || p.rawName.trim().length === 0) return false;
    if (!Array.isArray(p.types) || p.types.length === 0 || p.types.some(t => typeof t !== 'string' || t.trim().length === 0)) {
        return false;
    }
    const statKeys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe', 'total'];
    for (const k of statKeys) {
        if (!Number.isFinite(p[k]) || p[k] <= 0) return false;
    }
    if (p.total !== (p.hp + p.atk + p.def + p.spa + p.spd + p.spe)) return false;
    return true;
}

/**
 * キャッシュ配列全体の破損・重複・完全性を検証する
 */
function validatePokemonListIntegrity(rawList) {
    if (!Array.isArray(rawList) || rawList.length === 0) {
        return { valid: false, corrupted: true, reason: 'invalid_array', cleanItems: [], corruptedCount: 0 };
    }
    const seenIds = new Set();
    const cleanItems = [];
    let corruptedCount = 0;

    for (const item of rawList) {
        if (!isValidPokemonRecord(item)) {
            corruptedCount++;
            continue;
        }
        if (seenIds.has(item.id)) {
            corruptedCount++;
            continue;
        }
        seenIds.add(item.id);
        cleanItems.push(item);
    }

    const isComplete = cleanItems.length >= 1000 && checkAllGensPresent(cleanItems);
    return {
        valid: corruptedCount === 0 && isComplete,
        corrupted: corruptedCount > 0,
        isComplete,
        corruptedCount,
        cleanItems
    };
}

function clearAllPokemonDataCache() {
    try {
        [
            POKETONE_CACHE_KEY, POKETONE_SYNC_FLAG_KEY, API_META_KEY, DYNAMIC_GEN_META_KEY,
            'poketone_cache_complete', 'poketone_mega_sync_v12', ...LEGACY_POKETONE_CACHE_KEYS
        ].forEach(k => localStorage.removeItem(k));
        if (window.PokeDamageCalc && typeof window.PokeDamageCalc.clearMoveAndLearnsetCaches === 'function') {
            window.PokeDamageCalc.clearMoveAndLearnsetCaches();
        }
    } catch (e) { }
}

let isRecoveringData = false;
let isCheckingApiUpdates = false;

function cleanAndMigrateCachedPokemon(rawList) {
    const legacyPlaceholderIds = new Set([10535, 10536, 10537, 10538, 10539, 10999]);
    let cleanedList = rawList
        .filter(p => p && (p.name || p.rawName))
        .filter(p => !(p.id === 10284 && p.rawName === 'drampa-mega'))
        .filter(p => !(p.id === 10069 && p.rawName === 'camerupt-mega'))
        .filter(p => !(p.id === 10061 && p.rawName === 'audino-mega'))
        .filter(p => !legacyPlaceholderIds.has(p.id))
        .filter(p => !shouldExcludePokemon(p.rawName || p.name, p.id, p.baseId))
        .map(p => {
            // ID 10165 はヤドラン (ガラルのすがた) であるべき
            if (p.id === 10165 && (p.rawName?.includes('zigzagoon') || p.name?.includes('ジグザグマ'))) {
                p.baseId = 80;
                p.rawName = 'slowbro-galar';
                p._baseSpeciesName = 'ヤドラン';
                p.name = 'ヤドラン (ガラルのすがた)';
                p.formType = 'regional';
                p.formLabel = 'ガラル';
                p.types = ['どく', 'エスパー'];
                p.hp = 95; p.atk = 100; p.def = 95; p.spa = 100; p.spd = 70; p.spe = 30; p.total = 490;
                p.image = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10165.png';
                p.cry = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/10165.ogg';
            }
            // メガニウム / メガヤンマ / メガメガニウム
            if (p.id === 154) {
                p.name = 'メガニウム';
                p._baseSpeciesName = 'メガニウム';
                p.formType = 'normal';
                p.formLabel = '通常';
            } else if (p.id === 469) {
                p.name = 'メガヤンマ';
                p._baseSpeciesName = 'メガヤンマ';
                p.formType = 'normal';
                p.formLabel = '通常';
            } else if (p.id === 10282) {
                p.name = 'メガメガニウム';
                p._baseSpeciesName = 'メガニウム';
                p.formType = 'mega';
                p.formLabel = 'メガシンカ';
            }
            if (p.cry && p.cry.includes('/sprites/pokemon/latest/')) {
                p.cry = p.cry.replace('/sprites/pokemon/latest/', '/cries/pokemon/latest/');
            }
            if (!p.rawName) {
                const fallbackRawById = {
                    10034: 'charizard-mega-x',
                    10035: 'charizard-mega-y',
                    10043: 'mewtwo-mega-x',
                    10044: 'mewtwo-mega-y',
                    10117: 'greninja-ash',
                    10304: 'raichu-mega-x',
                    10305: 'raichu-mega-y'
                };
                if (fallbackRawById[p.id]) p.rawName = fallbackRawById[p.id];
            }
            const cleanBase = cleanBaseSpeciesName(p._baseSpeciesName || p.name);
            p._baseSpeciesName = cleanBase;
            if (p.rawName || p.id === 10117) {
                const parsed = determineFormInfo(p.rawName || 'greninja-ash', p.id, cleanBase, p.id < 10000);
                p.formType = parsed.formType;
                p.formLabel = parsed.formLabel;
                p.name = parsed.displayName;
            } else if (p.formType === 'normal') {
                p.name = cleanBase;
            }
            // 既知の誤データ（フォールバック手書き誤差・旧cry等）を最新定義で自動修復
            if (REPAIRED_FALLBACK_IDS.has(p.id)) {
                const fb = EMBEDDED_FALLBACK_BY_ID.get(p.id);
                if (fb) {
                    const statKeys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe', 'total'];
                    const hasStatMismatch = statKeys.some(k => p[k] !== fb[k]);
                    const hasTypeMismatch = JSON.stringify(p.types || []) !== JSON.stringify(fb.types || []);
                    const hasCryMismatch = fb.cry && p.cry !== fb.cry;
                    if (hasStatMismatch || hasTypeMismatch || hasCryMismatch) {
                        p.types = [...fb.types];
                        statKeys.forEach(k => { p[k] = fb[k]; });
                        if (fb.cry) p.cry = fb.cry;
                    }
                }
            }
            const calcTotal = (p.hp || 0) + (p.atk || 0) + (p.def || 0) + (p.spa || 0) + (p.spd || 0) + (p.spe || 0);
            if (calcTotal > 0 && p.total !== calcTotal) {
                p.total = calcTotal;
            }
            // 画像URLの完全補完（空・無効・モンスターボールなら正しい公式アートワークURLを自動設定）
            if (!p.image || typeof p.image !== 'string' || !p.image.startsWith('http') || p.image.includes('data:image')) {
                p.image = getPokemonImageUrl(p);
            }
            return p;
        });

    // 必須のフォールバックポケモン（最新メガシンカ・全リージョンフォーム等）で欠けているものを補充
    EMBEDDED_FALLBACK_POKEMON.forEach(fb => {
        if (!cleanedList.some(p => p.id === fb.id || (fb.rawName && p.rawName === fb.rawName))) {
            cleanedList.push({ ...fb, _isFallback: true });
        }
    });

    // ソート: 全国図鑑番号（baseId）順かつ同一番号内はID順
    cleanedList.sort((a, b) => {
        const bA = a.baseId || a.id;
        const bB = b.baseId || b.id;
        if (bA === bB) return a.id - b.id;
        return bA - bB;
    });

    return cleanedList;
}

async function syncPokemonDeltaFromApi({ isBackground = false, forceRefresh = false, showSyncBannerWhenNeeded = false } = {}) {
    const prevAvailableSet = typeof getAvailableGenerations === 'function'
        ? new Set(getAvailableGenerations())
        : new Set();

    let genListData = null;
    if (typeof syncGenerationsFromPokeApi === 'function') {
        genListData = await syncGenerationsFromPokeApi(forceRefresh);
    }

    const timeoutMs = forceRefresh ? 15000 : 7000;
    const data = await fetchJsonWithTimeout('https://pokeapi.co/api/v2/pokemon?limit=10000', timeoutMs);

    const allItems = (data.results || []).filter(item => {
        const id = parsePokeApiId(item.url, 'pokemon');
        return !shouldExcludePokemon(item.name, id);
    });

    if (allItems.length > 0) {
        totalPokemonTarget = allItems.length;
    }

    const targetEl = document.getElementById('total-target-count');
    if (targetEl) targetEl.textContent = totalPokemonTarget;

    let loaded = [...pokemonList];
    const speciesMetaCache = {};

    loaded.forEach(p => {
        if (p.baseId && p.formType === 'normal' && !p._isFallback) {
            speciesMetaCache[p.baseId] = {
                name: p.name,
                gen: p.gen || speciesGenMap[p.baseId] || null,
                evolvesFromId: p.evolvesFromId || null
            };
        }
    });

    // まだ取得していない差分ポケモンおよびフォールバック仮データを抽出（既存分でconsecutiveErrorsが誤カウントされるのを防ぐ）
    const itemsToFetch = allItems.filter(item => {
        const id = parsePokeApiId(item.url, 'pokemon');
        if (!id) return false;
        const existingIndex = loaded.findIndex(p => p.id === id);
        return !(existingIndex > -1 && loaded[existingIndex].formType && !loaded[existingIndex]._isFallback);
    });

    const loadingBanner = document.getElementById('loading-banner');
    const loadingText = document.getElementById('loading-text');
    const shouldShowBanner = (!isBackground || (showSyncBannerWhenNeeded && itemsToFetch.length > 0));

    if (shouldShowBanner && itemsToFetch.length > 0) {
        if (loadingBanner) loadingBanner.classList.remove('hidden');
        if (loadingText) {
            loadingText.textContent = isBackground
                ? `新ポケモンデータを同期中... (残り ${itemsToFetch.length} 件)`
                : 'PokeAPIから全ポケモンデータを取得・同期中...（そのままプレイ可能です）';
        }
    }

    const batchSize = 25;
    let consecutiveErrors = 0;

    for (let i = 0; i < itemsToFetch.length; i += batchSize) {
        if (consecutiveErrors >= 3) {
            console.warn("Too many network errors, stopping PokeAPI fetch and using current loaded pokemon.");
            break;
        }

        const batch = itemsToFetch.slice(i, i + batchSize);
        let batchSuccessCount = 0;

        const promises = batch.map(async (item) => {
            const id = parsePokeApiId(item.url, 'pokemon');
            if (!id || shouldExcludePokemon(item.name, id)) return;

            try {
                const pData = await fetchJsonWithTimeout(item.url, 10000);
                const baseId = parsePokeApiId(pData.species?.url, 'pokemon-species') || id;

                if (shouldExcludePokemon(pData.name, id, baseId)) return;

                let spMeta = speciesMetaCache[baseId];
                if (!spMeta || !spMeta.gen) {
                    try {
                        const sUrl = pData.species?.url || (`https://pokeapi.co/api/v2/pokemon-species/${baseId}/`);
                        const sData = await fetchJsonWithTimeout(sUrl, 10000);
                        const jpName = extractJapaneseName(sData.names, spMeta?.name || pData.name);
                        const genNum = parsePokeApiId(sData.generation?.url, 'generation') || speciesGenMap[baseId] || null;
                        const evolvesFromId = parsePokeApiId(sData.evolves_from_species?.url, 'pokemon-species') || null;
                        spMeta = { name: jpName, gen: genNum, evolvesFromId };
                        speciesMetaCache[baseId] = spMeta;

                        if (genNum && typeof ensureGenerationRegistered === 'function') {
                            ensureGenerationRegistered(genNum);
                        }
                    } catch (e) {
                        spMeta = {
                            name: spMeta?.name || pData.name,
                            gen: spMeta?.gen || speciesGenMap[baseId] || null,
                            evolvesFromId: spMeta?.evolvesFromId || null
                        };
                    }
                }

                const speciesName = spMeta.name || pData.name;
                const formInfo = determineFormInfo(pData.name, id, speciesName, pData.is_default);
                const types = (pData.types || []).map(t => typeEnToJp[t.type.name] || t.type.name);
                const stats = {};
                (pData.stats || []).forEach(st => {
                    if (st.stat.name === 'hp') stats.hp = st.base_stat;
                    if (st.stat.name === 'attack') stats.atk = st.base_stat;
                    if (st.stat.name === 'defense') stats.def = st.base_stat;
                    if (st.stat.name === 'special-attack') stats.spa = st.base_stat;
                    if (st.stat.name === 'special-defense') stats.spd = st.base_stat;
                    if (st.stat.name === 'speed') stats.spe = st.base_stat;
                });
                const total = (stats.hp || 0) + (stats.atk || 0) + (stats.def || 0) + (stats.spa || 0) + (stats.spd || 0) + (stats.spe || 0);

                const image = pData.sprites?.other?.['official-artwork']?.front_default
                    || pData.sprites?.front_default
                    || ('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + baseId + '.png');

                const cry = pData.cries?.latest
                    || ('https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/' + id + '.ogg');

                const pokemonObj = {
                    id,
                    baseId,
                    _baseSpeciesName: cleanBaseSpeciesName(speciesName),
                    rawName: pData.name,
                    name: formInfo.displayName,
                    formType: formInfo.formType,
                    formLabel: formInfo.formLabel,
                    types,
                    ...stats,
                    total,
                    image,
                    cry
                };
                if (spMeta.gen) pokemonObj.gen = spMeta.gen;
                if (spMeta.evolvesFromId) pokemonObj.evolvesFromId = spMeta.evolvesFromId;

                const existingIdx = loaded.findIndex(p => p.id === id || (p.rawName && p.rawName === pData.name));
                if (existingIdx > -1) {
                    loaded[existingIdx] = pokemonObj;
                } else {
                    loaded.push(pokemonObj);
                }
                batchSuccessCount++;
            } catch (err) {
                // 個別取得エラーはスキップ
            }
        });

        await Promise.all(promises);

        consecutiveErrors = (batchSuccessCount === 0 && batch.length > 0) ? consecutiveErrors + 1 : 0;

        // ソート
        pokemonList = loaded.filter(p => !shouldExcludePokemon(p.rawName, p.id, p.baseId)).sort((a, b) => {
            if (a.baseId === b.baseId) return a.id - b.id;
            return a.baseId - b.baseId;
        });

        rebuildDerivedPokemonMeta();
        if (typeof syncSelectionWithNewGenerations === 'function') {
            syncSelectionWithNewGenerations(prevAvailableSet);
        }

        // キャッシュ書き込みの間引き
        const batchStep = Math.floor(i / batchSize);
        const isLastBatch = (i + batchSize) >= itemsToFetch.length;
        if (batchStep % 5 === 0 || isLastBatch) {
            saveJsonStorage(POKETONE_CACHE_KEY, pokemonList);
        }

        refreshSyncUi(false);

        if (shouldShowBanner) {
            const percent = Math.min(100, Math.round((pokemonList.length / Math.max(allItems.length, 1)) * 100));
            const pBar = document.getElementById('loading-progress');
            if (pBar) pBar.style.width = percent + '%';
        }
    }

    rebuildDerivedPokemonMeta();
    if (typeof syncSelectionWithNewGenerations === 'function') {
        syncSelectionWithNewGenerations(prevAvailableSet);
    }

    // 全件取得が完了した場合のみ、メタ情報・同期フラグを保存
    if (pokemonList.length >= 1000 && consecutiveErrors < 3) {
        try {
            localStorage.setItem('poketone_cache_complete', 'true');
            localStorage.setItem(POKETONE_SYNC_FLAG_KEY, 'true');
        } catch (e) { }
        saveJsonStorage(POKETONE_CACHE_KEY, pokemonList);
        saveApiMeta({
            apiTotalCount: data.count || allItems.length,
            apiGenCount: genListData?.count || loadApiMeta().apiGenCount || Object.keys(GENERATION_CONFIG).length,
            effectiveTargetCount: allItems.length,
            dataAuditVersion: POKETONE_DATA_AUDIT_VERSION,
            lastFallbackSyncAt: Date.now(),
            speciesGenMap,
            lastCheckedAt: Date.now()
        });
        console.log("Full sync complete! Total loaded:", pokemonList.length);
    }

    refreshSyncUi(currentAppMode === 'pokedex');
    if (loadingBanner) loadingBanner.classList.add('hidden');
}

async function checkAndSyncPokeApiUpdatesInBackground() {
    if (isCheckingApiUpdates || isRecoveringData) return;
    isCheckingApiUpdates = true;
    const prevAvailableSet = typeof getAvailableGenerations === 'function'
        ? new Set(getAvailableGenerations())
        : new Set();

    try {
        const [genList, pokeHead] = await Promise.all([
            fetchJsonWithTimeout('https://pokeapi.co/api/v2/generation', 5000),
            fetchJsonWithTimeout('https://pokeapi.co/api/v2/pokemon?limit=1', 5000)
        ]);

        const apiMeta = loadApiMeta();
        const genResults = Array.isArray(genList?.results) ? genList.results : [];
        const hasNewGen = genResults.some(item => {
            const gId = parsePokeApiId(item.url, 'generation');
            return gId > 0 && !GENERATION_CONFIG[gId];
        }) || (genList?.count && genList.count !== apiMeta.apiGenCount);

        if (hasNewGen && typeof syncGenerationsFromPokeApi === 'function') {
            await syncGenerationsFromPokeApi(false, genList);
            if (typeof syncSelectionWithNewGenerations === 'function') {
                syncSelectionWithNewGenerations(prevAvailableSet);
            }
            refreshSyncUi(false);
        }

        const hasFallbackPending = Array.isArray(pokemonList) && pokemonList.some(p => p && p._isFallback);
        const fallbackCooldownMs = 6 * 60 * 60 * 1000;
        const shouldRetryFallback = hasFallbackPending && (!apiMeta.lastFallbackSyncAt || (Date.now() - apiMeta.lastFallbackSyncAt) > fallbackCooldownMs);
        const needAuditRefresh = !apiMeta.dataAuditVersion || apiMeta.dataAuditVersion < POKETONE_DATA_AUDIT_VERSION;
        const apiTotalChanged = !apiMeta.apiTotalCount || (pokeHead?.count && pokeHead.count !== apiMeta.apiTotalCount) || needAuditRefresh || shouldRetryFallback;
        if (apiTotalChanged) {
            await syncPokemonDeltaFromApi({
                isBackground: true,
                forceRefresh: false,
                showSyncBannerWhenNeeded: true
            });
        } else {
            saveApiMeta({
                apiGenCount: genList?.count || apiMeta.apiGenCount,
                dataAuditVersion: POKETONE_DATA_AUDIT_VERSION,
                lastCheckedAt: Date.now()
            });
        }
    } catch (e) {
        console.warn("Background PokeAPI update check skipped:", e);
    } finally {
        isCheckingApiUpdates = false;
    }
}

async function fetchOptimizedPokemonData(forceRefresh = false) {
    let isBackgroundDiffSync = false;
    let effectiveForceRefresh = forceRefresh;
    let detectedCacheCorruption = false;

    // 1. 既存キャッシュの探索 (forceRefresh でない場合のみ)
    if (!effectiveForceRefresh) {
        let cached = null;
        try {
            cached = localStorage.getItem(POKETONE_CACHE_KEY);
            if (!cached) {
                for (const key of LEGACY_POKETONE_CACHE_KEYS) {
                    cached = localStorage.getItem(key);
                    if (cached) break;
                }
            }
        } catch (e) { }

        if (cached) {
            try {
                const rawList = JSON.parse(cached);
                if (Array.isArray(rawList) && rawList.length > 0) {
                    const migrated = cleanAndMigrateCachedPokemon(rawList);
                    const integrity = validatePokemonListIntegrity(migrated);

                    if (integrity.corrupted) {
                        console.warn(`Detected ${integrity.corruptedCount} corrupted/duplicate pokemon record(s) in cache. Resetting cache for clean re-sync.`);
                        clearAllPokemonDataCache();
                        speciesGenMap = {};
                        pokemonList = [];
                        effectiveForceRefresh = true;
                        detectedCacheCorruption = true;
                    } else {
                        pokemonList = integrity.cleanItems;
                        rebuildDerivedPokemonMeta();
                        saveJsonStorage(POKETONE_CACHE_KEY, pokemonList);

                        refreshSyncUi(true);

                        // キャッシュに破損が検出されなければ、自動でのPokeAPI再取得は行わずそのまま完了する
                        const banner = document.getElementById('loading-banner');
                        if (banner) banner.classList.add('hidden');
                        updateLoadedCount();
                        console.log("Loaded " + pokemonList.length + " pokemon from cache (no corruption detected; skipping auto re-fetch).");
                        return;
                    }
                } else {
                    console.warn("Cached pokemon list structure is invalid. Resetting cache.");
                    clearAllPokemonDataCache();
                    effectiveForceRefresh = true;
                    detectedCacheCorruption = true;
                }
            } catch (e) {
                console.warn("Cache parse error, clearing corrupted cache and re-fetching...", e);
                clearAllPokemonDataCache();
                speciesGenMap = {};
                pokemonList = [];
                effectiveForceRefresh = true;
                detectedCacheCorruption = true;
            }
        }
    } else {
        console.log("Force refresh requested. Clearing cache and fetching fresh data from PokeAPI...");
        clearAllPokemonDataCache();
        speciesGenMap = {};
        pokemonList = [];
        if (typeof resetDynamicGenerationConfig === 'function') {
            resetDynamicGenerationConfig();
        }
    }

    // 初期状態は内蔵フォールバックを表示（画像URL完全補完）
    if (!pokemonList || pokemonList.length === 0) {
        pokemonList = [...EMBEDDED_FALLBACK_POKEMON]
            .filter(p => !shouldExcludePokemon(p.rawName || p.name, p.id, p.baseId))
            .map(p => ({ ...p, _isFallback: true, image: getPokemonImageUrl(p) }));
        rebuildDerivedPokemonMeta();
    }
    refreshSyncUi(true);

    // 2. ネットワーク経由での取得（未取得分の差分取得または再同期）
    try {
        const loadingBanner = document.getElementById('loading-banner');
        const loadingText = document.getElementById('loading-text');
        if (!isBackgroundDiffSync) {
            if (loadingBanner) loadingBanner.classList.remove('hidden');
            if (loadingText) {
                loadingText.textContent = detectedCacheCorruption
                    ? "キャッシュデータの破損を検知したため、最新データを自動再取得中..."
                    : "PokeAPIから全ポケモンデータを取得・同期中...（そのままプレイ可能です）";
            }
        }

        await syncPokemonDeltaFromApi({
            isBackground: isBackgroundDiffSync,
            forceRefresh: effectiveForceRefresh,
            showSyncBannerWhenNeeded: true
        });
    } catch (error) {
        console.warn("Network or PokeAPI error, using current loaded / embedded fallback data.", error);
        const loadingText = document.getElementById('loading-text');
        if (loadingText) loadingText.textContent = "同期を完了しました";
        const banner = document.getElementById('loading-banner');
        if (banner) {
            setTimeout(() => {
                banner.classList.add('hidden');
            }, 800);
        }
    }
}

// 自動データリカバリー（候補0件やデータ破損を検知した時に自動発動）
// autoStartQuiz: true の場合は同期完了後にクイズを開始、false の場合は同期完了メッセージのみ表示（手動再同期時）
async function triggerAutoDataRecovery(autoStartQuiz = true) {
    if (isRecoveringData) return;
    isRecoveringData = true;

    const banner = document.getElementById('loading-banner');
    const loadingText = document.getElementById('loading-text');
    if (banner) banner.classList.remove('hidden');
    if (loadingText) {
        loadingText.textContent = "ポケモンデータの不足・キャッシュ不整合を検知しました。PokeAPIから最新データを自動同期中...";
    }

    try {
        await fetchOptimizedPokemonData(true);
        refreshSyncUi(false);
        isRecoveringData = false;

        if (autoStartQuiz) {
            // クイズ開始からの自動リカバリー時のみ、再度クイズ開始を実行
            const candidates = getFilteredCandidates(quizSelectedDifficulty, quizSelectedGens);
            if (candidates && candidates.length > 0) {
                startConfiguredQuiz();
            } else {
                alert('PokeAPIからデータを再同期しましたが、選択した世代のポケモンが見つかりませんでした。別の世代を選択してください。');
            }
        } else {
            // 手動再同期ボタンを押した時は、勝手にクイズを始めず完了通知のみ表示
            alert(`PokeAPIからの全ポケモンデータの再同期が完了しました！（全 ${pokemonList.length} 匹）`);
        }
    } catch (err) {
        console.error("Auto recovery failed:", err);
        isRecoveringData = false;
        alert('PokeAPIとの通信でエラーが発生しました。インターネット接続を確認の上、再度お試しください。');
    }
}

// 手動再同期関数（ヘッダーや設定画面のボタンから呼び出し：勝手にクイズは開始しない）
async function triggerManualDataSync() {
    if (isRecoveringData) {
        alert('現在データを取得・同期中です。完了までしばらくお待ちください。');
        return;
    }
    if (confirm('PokeAPIから最新の全ポケモンデータを再取得しますか？\n（古いキャッシュをリセットして全件再同期します）')) {
        await triggerAutoDataRecovery(false);
    }
}

function updateLoadedCount() {
    const el = document.getElementById('loaded-count');
    if (el) el.textContent = pokemonList.length;
    const targetEl = document.getElementById('total-target-count');
    const loadingBanner = document.getElementById('loading-banner');
    const isFinished = !loadingBanner || loadingBanner.classList.contains('hidden');

    // 読み込み完了後（またはキャッシュロード完了時）は、実際のデータ件数に最大数（分母）を同期
    const displayTotal = (isFinished && pokemonList.length >= 1000)
        ? pokemonList.length
        : (pokemonList.length > 0 ? Math.max(pokemonList.length, totalPokemonTarget) : totalPokemonTarget);

    if (targetEl) {
        targetEl.textContent = displayTotal;
    }

    const hardCountEl = document.getElementById('quiz-hard-count');
    if (hardCountEl && pokemonList.length > 0) {
        hardCountEl.textContent = displayTotal;
    }
    if (typeof updateQuizRangeSummary === 'function') {
        updateQuizRangeSummary();
    }
    if (typeof renderQuizGenCards === 'function') {
        renderQuizGenCards();
    }

    const loadingText = document.getElementById('loading-text');
    if (loadingText && loadingBanner && !isFinished) {
        const percent = Math.min(100, Math.round((pokemonList.length / displayTotal) * 100));
        loadingText.textContent = `全ポケモンデータを取得中... (${pokemonList.length} / ${displayTotal} 匹 - ${percent}%)`;
        const progressBar = document.getElementById('loading-progress');
        if (progressBar) progressBar.style.width = percent + '%';
    }
}

function selectRandomPokemon() {
    if (pokemonList.length === 0) {
        showAlert('ポケモンデータがまだ読み込まれていません。');
        return;
    }
    const randomIndex = Math.floor(Math.random() * pokemonList.length);
    const randomPokemon = pokemonList[randomIndex];
    openDetailModal(randomPokemon);
}

function playMewMelodyDirectly() {
    if (pokemonList.length === 0) {
        showAlert('ポケモンデータがまだ読み込まれていません。');
        return;
    }
    let mew = pokemonList.find(p => p.id === 151 || (p.baseId === 151 && p.formType === 'normal'));
    if (!mew) {
        mew = pokemonList.find(p => p.name.includes('ミュウ')) || { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100, total: 600 };
    }
    // 詳細モーダルを開かずに、ミュウの種族値音（All 100）のみを直接再生
    playStatMelody(mew);
}

function renderTypeFilters() {
    const containers = [
        document.getElementById('type-filters'),
        document.getElementById('sticky-type-filters')
    ].filter(Boolean);

    containers.forEach(container => {
        container.innerHTML = '';
        Object.keys(typeEnToJp).forEach(enKey => {
            const jpName = typeEnToJp[enKey];
            const colorInfo = typeColors[jpName] || { bg: "bg-slate-500", text: "text-white" };
            const btn = document.createElement('button');
            btn.className = `type-chip px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border border-slate-200/50 shadow-xs hover:scale-105 ${colorInfo.bg} ${colorInfo.text} opacity-90 hover:opacity-100`;
            btn.textContent = jpName;
            btn.dataset.type = jpName;
            btn.onclick = () => {
                if (selectedTypes.has(jpName)) {
                    selectedTypes.delete(jpName);
                } else {
                    selectedTypes.add(jpName);
                }
                syncTypeChips();
                filterAndRenderPokemon();
            };
            container.appendChild(btn);
        });
    });
}

function syncTypeChips() {
    document.querySelectorAll('.type-chip').forEach(el => {
        const type = el.dataset.type;
        if (selectedTypes.has(type)) {
            el.classList.add('ring-2', 'ring-slate-900', 'scale-105');
        } else {
            el.classList.remove('ring-2', 'ring-slate-900', 'scale-105');
        }
    });
    const hasSelected = selectedTypes.size > 0;
    const r1 = document.getElementById('reset-types');
    const r2 = document.getElementById('sticky-reset-types');
    if (r1) r1.classList.toggle('hidden', !hasSelected);
    if (r2) r2.classList.toggle('hidden', !hasSelected);
}

// ひらがな・カタカナ相互変換用ユーティリティ
function toKatakana(str) {
    return str.replace(/[\u3041-\u3096]/g, match => String.fromCharCode(match.charCodeAt(0) + 0x60));
}
function toHiragana(str) {
    return str.replace(/[\u30a1-\u30f6]/g, match => String.fromCharCode(match.charCodeAt(0) - 0x60));
}

function ensureSearchCache(p) {
    if (!p) return null;
    if (!p._sc) {
        const nl = (p.name || '').toLowerCase();
        const fl = (p.formLabel || '').toLowerCase();
        const aliases = getPokemonAliases(p);
        const baseNorm = normalizePokemonQuery(cleanBaseSpeciesName(p._baseSpeciesName || p.name));
        const sharedGenericSet = new Set([
            'メガシンカz', 'メガ進化z', 'メガシンカx', 'メガ進化x', 'メガシンカy', 'メガ進化y', 'パルデアケンタロス'
        ]);
        const aliasesNorm = [];
        const aliasesKata = [];
        const aliasesHira = [];
        const specificAliasesNorm = [];
        const specificAliasesKata = [];
        const specificAliasesHira = [];

        for (let i = 0; i < aliases.length; i++) {
            const an = normalizePokemonQuery(aliases[i]);
            if (!an) continue;
            const ak = toKatakana(an);
            const ah = toHiragana(an);
            aliasesNorm.push(an);
            aliasesKata.push(ak);
            aliasesHira.push(ah);

            const isSharedGeneric = p.formType !== 'normal' && (an === baseNorm || sharedGenericSet.has(an));
            if (!isSharedGeneric) {
                specificAliasesNorm.push(an);
                specificAliasesKata.push(ak);
                specificAliasesHira.push(ah);
            }
        }
        p._sc = {
            name: nl,
            nameHira: toHiragana(nl),
            form: fl,
            formHira: toHiragana(fl),
            rawName: (p.rawName || '').toLowerCase(),
            aliasesNorm,
            aliasesKata,
            aliasesHira,
            specificAliasesNorm,
            specificAliasesKata,
            specificAliasesHira,
            idStr: p.id.toString(),
            baseIdStr: p.baseId ? p.baseId.toString() : '',
            baseIdPad3: p.baseId ? p.baseId.toString().padStart(3, '0') : '',
            baseIdPad4: p.baseId ? p.baseId.toString().padStart(4, '0') : ''
        };
    }
    return p._sc;
}

function filterAndRenderPokemon() {
    const rawQuery = document.getElementById('search-input').value.trim();
    const query = rawQuery.toLowerCase();
    const queryKata = toKatakana(query);
    const queryHira = toHiragana(query);
    const sortType = document.getElementById('sort-select').value;
    const hasQuery = Boolean(query);

    let filtered = pokemonList.filter(p => {
        // 1. フォルムフィルター（最速で判定・脱出）
        if (currentFormFilter === 'mega') {
            if (p.formType !== 'mega') return false;
        } else if (currentFormFilter === 'regional') {
            if (p.formType !== 'regional') return false;
        } else if (currentFormFilter === 'normal') {
            if (p.formType !== 'normal') return false;
        } else if (currentFormFilter === 'other') {
            if (p.formType !== 'other') return false;
        }

        // 2. タイプフィルター（最速で判定・脱出）
        if (selectedTypes.size > 0) {
            for (const t of selectedTypes) {
                if (!p.types.includes(t)) return false;
            }
        }

        if (!hasQuery) return true;

        // 3. 検索文字列キャッシュ（初回のみ計算・2回目以降ゼロコスト）
        const sc = ensureSearchCache(p);
        const normQ = normalizePokemonQuery(query);
        const normKataQ = toKatakana(normQ);
        const normHiraQ = toHiragana(normQ);
        const matchAlias = sc.aliasesNorm.some(a => a.includes(normQ) || a.includes(normKataQ)) ||
            sc.aliasesHira.some(a => a.includes(normHiraQ));

        return sc.name.includes(query) ||
            sc.name.includes(queryKata) ||
            sc.nameHira.includes(query) ||
            sc.nameHira.includes(queryHira) ||
            sc.form.includes(query) ||
            sc.form.includes(queryKata) ||
            sc.formHira.includes(query) ||
            sc.formHira.includes(queryHira) ||
            sc.rawName.includes(query) ||
            matchAlias ||
            sc.idStr === query ||
            sc.baseIdStr === query ||
            sc.baseIdPad3 === query ||
            sc.baseIdPad4 === query;
    });

    // ソート処理
    filtered.sort((a, b) => {
        if (sortType === 'id-asc') {
            if (a.baseId === b.baseId) return a.id - b.id;
            return a.baseId - b.baseId;
        }
        if (sortType === 'id-desc') {
            if (a.baseId === b.baseId) return b.id - a.id;
            return b.baseId - a.baseId;
        }
        if (sortType === 'total-desc') return b.total - a.total;
        if (sortType === 'total-asc') return a.total - b.total;
        if (sortType === 'hp-desc') return b.hp - a.hp;
        if (sortType === 'atk-desc') return b.atk - a.atk;
        if (sortType === 'def-desc') return b.def - a.def;
        if (sortType === 'spa-desc') return b.spa - a.spa;
        if (sortType === 'spd-desc') return b.spd - a.spd;
        if (sortType === 'spe-desc') return b.spe - a.spe;
        return a.baseId - b.baseId;
    });

    renderPokemonGrid(filtered);
}

function getFormBadgeHtml(p) {
    if (p.formType === 'mega') {
        let grad = "from-purple-600 to-pink-600";
        if (p.formLabel.includes('Z')) {
            grad = "from-emerald-600 to-teal-500";
        } else if (p.formLabel.includes('X')) {
            grad = "from-indigo-600 to-blue-500";
        } else if (p.formLabel.includes('Y')) {
            grad = "from-amber-600 to-rose-500";
        }
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-black bg-gradient-to-r ${grad} text-white shadow-xs"><i class="fa-solid fa-dna mr-0.5"></i>${p.formLabel}</span>`;
    }
    if (p.formType === 'regional') {
        let col = "from-sky-500 to-blue-600";
        if (p.formLabel.includes('ガラル')) col = "from-fuchsia-500 to-rose-600";
        if (p.formLabel.includes('ヒスイ')) col = "from-emerald-600 to-teal-700";
        if (p.formLabel.includes('パルデア')) {
            if (p.formLabel.includes('ほのお')) col = "from-amber-500 to-red-600";
            else if (p.formLabel.includes('みず')) col = "from-sky-500 to-blue-700";
            else if (p.formLabel.includes('かくとう')) col = "from-orange-600 to-amber-700";
            else col = "from-amber-500 to-orange-600";
        }
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-black bg-gradient-to-r ${col} text-white shadow-xs"><i class="fa-solid fa-earth-asia mr-0.5"></i>${p.formLabel}</span>`;
    }
    if (p.formType === 'other') {
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-700 text-white shadow-xs">${p.formLabel}</span>`;
    }
    return '';
}

function renderPokemonGrid(list) {
    const grid = document.getElementById('pokemon-grid');
    const emptyState = document.getElementById('empty-state');
    const sentinel = document.getElementById('scroll-sentinel');
    const resCountSpan = document.getElementById('result-count')?.querySelector('span');
    if (resCountSpan) resCountSpan.textContent = list.length;

    currentFilteredList = list;
    renderedCount = 0;
    grid.innerHTML = '';

    if (list.length === 0) {
        emptyState.classList.remove('hidden');
        if (sentinel) sentinel.classList.add('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    renderNextBatch();
    initInfiniteScroll();
}

function renderNextBatch() {
    if (renderedCount >= currentFilteredList.length) {
        const sentinel = document.getElementById('scroll-sentinel');
        if (sentinel) sentinel.classList.add('hidden');
        return;
    }

    const grid = document.getElementById('pokemon-grid');
    const batch = currentFilteredList.slice(renderedCount, renderedCount + PAGE_SIZE);

    const html = batch.map(p => {
        const badge = getFormBadgeHtml(p);
        const displayId = (p.baseId || p.id).toString().padStart(4, '0');

        return `
            <div onclick="openDetailModalFromId(${p.id})" class="pokemon-card-item bg-white rounded-2xl p-4 border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group relative">
                <div class="flex justify-between items-start">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs font-black text-slate-400">#${displayId}</span>
                        ${badge}
                    </div>
                </div>
                <div class="my-2 flex justify-center">
                    <img src="${getPokemonImageUrl(p)}" alt="${p.name}" width="112" height="112" loading="lazy" decoding="async" class="w-28 h-28 object-contain group-hover:scale-110 transition-transform duration-300" onerror="handlePokemonImageError(this, ${p.id}, ${p.baseId || p.id})">
                </div>
                <div class="flex flex-col gap-2">
                    <h3 class="text-sm sm:text-base font-bold text-slate-800 text-center line-clamp-1" title="${p.name}">${p.name}</h3>
                    <div class="flex justify-center gap-1 flex-wrap">
                        ${p.types.map(t => {
            const col = typeColors[t] || { bg: 'bg-slate-500', text: 'text-white' };
            return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${col.bg} ${col.text}">${t}</span>`;
        }).join('')}
                    </div>
                    <div class="bg-slate-50 rounded-xl p-2.5 mt-1 border border-slate-100 flex justify-between items-center text-xs">
                        <span class="text-slate-500 font-medium">種族値合計</span>
                        <strong class="text-slate-900 font-black text-sm">${p.total}</strong>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    grid.insertAdjacentHTML('beforeend', html);
    renderedCount += batch.length;

    const sentinel = document.getElementById('scroll-sentinel');
    if (sentinel) {
        sentinel.classList.toggle('hidden', renderedCount >= currentFilteredList.length);
    }
}

function initInfiniteScroll() {
    const sentinel = document.getElementById('scroll-sentinel');
    if (!sentinel) return;

    if (infiniteScrollObserver) {
        infiniteScrollObserver.disconnect();
    }

    infiniteScrollObserver = new IntersectionObserver((entries) => {
        if (entries[0] && entries[0].isIntersecting) {
            renderNextBatch();
        }
    }, { rootMargin: '400px' });

    infiniteScrollObserver.observe(sentinel);
}

function openDetailModalFromId(id) {
    const p = pokemonList.find(item => item.id === id);
    if (p) openDetailModal(p);
}

function openDetailModal(p) {
    const modal = document.getElementById('detail-modal');
    const content = document.getElementById('modal-content');

    const statsArr = [
        { label: 'HP', val: p.hp, key: 'hp' },
        { label: 'こうげき', val: p.atk, key: 'atk' },
        { label: 'ぼうぎょ', val: p.def, key: 'def' },
        { label: 'とくこう', val: p.spa, key: 'spa' },
        { label: 'とくぼう', val: p.spd, key: 'spd' },
        { label: 'すばやさ', val: p.spe, key: 'spe' }
    ];

    const displayId = (p.baseId || p.id).toString().padStart(4, '0');
    const badge = getFormBadgeHtml(p);

    content.innerHTML = `
        <div class="p-6 bg-slate-900 text-white rounded-t-3xl flex justify-between items-center relative overflow-hidden">
            <div class="absolute -right-6 -bottom-6 w-32 h-32 bg-white/5 rounded-full pointer-events-none"></div>
            <div>
                <div class="flex items-center gap-2 mb-1">
                    <span class="text-xs font-bold text-red-400">#${displayId}</span>
                    ${badge}
                </div>
                <h2 class="text-2xl font-black">${p.name}</h2>
                <div class="flex gap-1.5 mt-2 flex-wrap">
                    ${p.types.map(t => {
        const col = typeColors[t] || { bg: 'bg-slate-500', text: 'text-white' };
        return `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${col.bg} ${col.text}">${t}</span>`;
    }).join('')}
                </div>
            </div>
            <button onclick="closeDetailModal()" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
        <div class="p-6 flex flex-col gap-6">
            <div class="flex flex-col sm:flex-row items-center gap-6 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <img src="${getPokemonImageUrl(p)}" alt="${p.name}" class="w-36 h-36 object-contain drop-shadow-md" onerror="handlePokemonImageError(this, ${p.id}, ${p.baseId || p.id})">
                <div class="flex flex-col gap-2.5 w-full">
                    <button onclick="playPokemonCrySafeCurrent()" class="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer">
                        <i class="fa-solid fa-volume-high"></i>
                        <span>ポケモンの鳴き声を聴く</span>
                    </button>
                    <div class="grid grid-cols-2 gap-2">
                        <button onclick="playStatMelodyCurrent()" id="play-melody-btn" class="py-2.5 px-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer" title="このポケモンの種族値メロディを再生">
                            <i class="fa-solid fa-music"></i>
                            <span class="line-clamp-1">種族値メロディ</span>
                        </button>
                        <button onclick="playMewMelodyDirectly()" class="py-2.5 px-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer" title="全種族値100の基準音（ミュウ）を聴く">
                            <i class="fa-solid fa-cat text-pink-200"></i>
                            <span class="line-clamp-1">ミュウの基準音</span>
                        </button>
                    </div>
                    <div class="bg-white p-2.5 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                        <span class="text-slate-500 font-bold">種族値総合計</span>
                        <span id="total-stat-display" class="text-base font-black text-red-600">${p.total}</span>
                    </div>
                </div>
            </div>

            <div class="flex flex-col gap-3">
                <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider">ステータス詳細</h4>
                <div class="flex flex-col gap-2.5">
                    ${statsArr.map((st, idx) => `
                        <div id="stat-row-${idx}" class="flex items-center gap-3 text-xs transition-colors p-1.5 rounded-lg">
                            <span class="w-20 font-bold text-slate-600">${st.label}</span>
                            <span id="stat-val-${idx}" class="w-8 text-right font-black text-slate-900">${st.val}</span>
                            <div class="flex-grow bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                <div class="bg-red-500 h-full rounded-full transition-all duration-300" style="width: ${Math.min(100, (st.val / 255) * 100)}%"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <button type="button" onclick="closeDetailModal(); if (typeof applySetupToCalcSide === 'function') { applySetupToCalcSide('atk', { pokemon: window.getPokedexPokemonById(${p.id}) }); switchAppMode('calc'); }"
                    class="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer transition-colors">
                    <i class="fa-solid fa-sword mr-1"></i>計算機の攻撃側にセット
                </button>
                <button type="button" onclick="closeDetailModal(); if (typeof applySetupToCalcSide === 'function') { applySetupToCalcSide('def', { pokemon: window.getPokedexPokemonById(${p.id}) }); switchAppMode('calc'); }"
                    class="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer transition-colors">
                    <i class="fa-solid fa-shield mr-1"></i>計算機の防御側にセット
                </button>
            </div>
        </div>
    `;

    currentModalPokemon = p;
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        modal.querySelector('#modal-content').classList.remove('scale-95');
    }, 10);
}

let currentModalPokemon = null;

function playPokemonCrySafeCurrent() {
    if (currentModalPokemon) {
        playPokemonCrySafe(currentModalPokemon);
    }
}

function playStatMelodyCurrent() {
    if (currentModalPokemon) {
        playStatMelody(currentModalPokemon);
    }
}

const _cryBufferCache = new Map();
const _cryBlobUrlCache = new Map();

function detectAudioMimeTypeFromBytes(bytes, fallbackUrl = '') {
    if (bytes && bytes.length >= 4) {
        // "OggS"
        if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
            return 'audio/ogg';
        }
        // "ID3" または MPEG Audio フレームシンク (0xFF 0xE0〜)
        if ((bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
            (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) {
            return 'audio/mpeg';
        }
        // "RIFF" (WAV)
        if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
            return 'audio/wav';
        }
        // "fLaC"
        if (bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) {
            return 'audio/flac';
        }
    }
    return /\.mp3(\?|$)/i.test(fallbackUrl) ? 'audio/mpeg' : 'audio/ogg';
}

function getShowdownCryUrl(p) {
    if (!p || !p.rawName) return null;
    let slug = String(p.rawName).toLowerCase().trim();
    if (!slug) return null;

    // PokeAPIの表記をPokemon ShowdownのMP3ファイル名規則へ変換 (Ogg非対応環境向けフォールバック)
    slug = slug
        .replace(/-mega-x$/, '-megax')
        .replace(/-mega-y$/, '-megay')
        .replace(/-mega-z$/, '-megaz')
        .replace(/^meowstic-(?:male|female)-mega$/, 'meowstic-mega')
        .replace(/^tatsugiri-(?:curly|droopy|stretchy)-mega$/, 'tatsugiri-mega')
        .replace(/^magearna-original-mega$/, 'magearna-mega');

    if (slug === 'mimikyu-disguised' || slug === 'mimikyu-busted') slug = 'mimikyu';
    return `https://play.pokemonshowdown.com/audio/cries/${slug}.mp3`;
}

function playHtmlAudioOnce(src, volume = 0.6) {
    return new Promise((resolve, reject) => {
        try {
            const audio = new Audio(src);
            audio.volume = volume;
            const p = audio.play();
            if (p && typeof p.then === 'function') {
                p.then(resolve).catch(reject);
            } else {
                resolve();
            }
        } catch (err) {
            reject(err);
        }
    });
}

function playDecodedAudioBuffer(audioBuffer, volume = 0.6) {
    const ctx = typeof getSharedAudioContext === 'function' ? getSharedAudioContext() : null;
    if (!ctx || !audioBuffer) return Promise.reject(new Error('AudioContext unavailable'));
    const startSource = () => {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = audioBuffer;
        gain.gain.value = volume;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
    };
    if (ctx.state === 'suspended') {
        return ctx.resume().then(startSource);
    }
    try {
        startSource();
        return Promise.resolve();
    } catch (err) {
        return Promise.reject(err);
    }
}

async function playCryUrlSmart(url, volume = 0.6) {
    if (!url) throw new Error('Empty cry URL');

    if (_cryBufferCache.has(url)) {
        try {
            await playDecodedAudioBuffer(_cryBufferCache.get(url), volume);
            return;
        } catch (e) { /* Blob側へフォールバック */ }
    }
    if (_cryBlobUrlCache.has(url)) {
        await playHtmlAudioOnce(_cryBlobUrlCache.get(url), volume);
        return;
    }

    const isFileProtocol = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
    if (isFileProtocol) {
        await playHtmlAudioOnce(url, volume);
        return;
    }

    // PokeAPIでは拡張子.oggでも中身がMP3の音源（メガシンカの大半等）があるため、
    // バイナリ先頭から真の音声フォーマットを判別し、WebAudio/MIME補正Blobで確実に再生する
    let res;
    try {
        res = await fetch(url, { mode: 'cors' });
    } catch (fetchErr) {
        await playHtmlAudioOnce(url, volume);
        return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const arrayBuf = await res.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf.slice(0, 16));
    const realMime = detectAudioMimeTypeFromBytes(bytes, url);

    const ctx = typeof getSharedAudioContext === 'function' ? getSharedAudioContext() : null;
    if (ctx) {
        try {
            const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
            if (_cryBufferCache.size > 200) _cryBufferCache.clear();
            _cryBufferCache.set(url, decoded);
            await playDecodedAudioBuffer(decoded, volume);
            return;
        } catch (decodeErr) {
            // Safari等のOggデコード非対応や形式差時はMIME補正Blobで再試行
        }
    }

    const blob = new Blob([arrayBuf], { type: realMime });
    const blobUrl = URL.createObjectURL(blob);
    if (_cryBlobUrlCache.size > 200) {
        _cryBlobUrlCache.forEach(u => URL.revokeObjectURL(u));
        _cryBlobUrlCache.clear();
    }
    _cryBlobUrlCache.set(url, blobUrl);
    await playHtmlAudioOnce(blobUrl, volume);
}

function playPokemonCry(url) {
    playCryUrlSmart(url, 0.5).catch(e => {
        console.warn("Audio playback failed", e);
        showAlert('鳴き声の再生に失敗しました。代わりの種族値メロディを再生します。');
    });
}

function playPokemonCrySafe(p, allowBaseFallback = false) {
    if (!p) return;
    if (typeof unlockAudioPlayback === 'function') unlockAudioPlayback();

    const isSpecialForm = (p.id >= 10000) || (p.formType && p.formType !== 'normal');

    // 特殊フォルム（メガシンカ、リージョンフォームなど）の場合
    if (isSpecialForm) {
        // 専用音源URLを決定
        let formCryUrl = p.cry ? p.cry.replace('/sprites/pokemon/latest/', '/cries/pokemon/latest/') : null;

        // もし元の通常ポケモンのbaseId音源が指定されていた場合は専用音源ではないのでフォルム固有IDを試す
        if (formCryUrl && p.baseId && formCryUrl.endsWith(`/${p.baseId}.ogg`) && p.baseId !== p.id) {
            formCryUrl = `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${p.id}.ogg`;
        }
        if (!formCryUrl) {
            formCryUrl = `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${p.id}.ogg`;
        }

        const showdownCryUrl = getShowdownCryUrl(p);

        playCryUrlSmart(formCryUrl, 0.6).catch(err => {
            console.warn(`専用鳴き声の再生に失敗 (${formCryUrl}):`, err);
            const tryBaseFallback = () => {
                if (allowBaseFallback && p.baseId && p.baseId !== p.id) {
                    const baseCryUrl = `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${p.baseId}.ogg`;
                    playCryUrlSmart(baseCryUrl, 0.6).catch(baseErr => {
                        console.warn(`通常種の鳴き声再生にも失敗 (${baseCryUrl}):`, baseErr);
                        showAlert(`「${p.name}」の鳴き声には対応していません。`);
                    });
                    return;
                }
                // クイズヒント等では専用音源がない場合は未対応通知を表示
                showAlert(`「${p.name}」の専用鳴き声には対応していません。`);
            };

            // Safari等のOgg非対応環境向け: ShowdownのMP3フォールバックを試行 (<audio>ならCSP media-src https: で許可)
            if (showdownCryUrl) {
                playHtmlAudioOnce(showdownCryUrl, 0.6).catch(sdErr => {
                    console.warn(`Showdown MP3フォールバック失敗 (${showdownCryUrl}):`, sdErr);
                    tryBaseFallback();
                });
                return;
            }
            tryBaseFallback();
        });
        return;
    }

    // 通常種ポケモンの場合
    const normalCryUrl = p.cry
        ? p.cry.replace('/sprites/pokemon/latest/', '/cries/pokemon/latest/')
        : `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${p.id}.ogg`;
    const showdownNormalUrl = getShowdownCryUrl(p);

    playCryUrlSmart(normalCryUrl, 0.6).catch(err => {
        console.warn(`鳴き声の再生に失敗 (${normalCryUrl}):`, err);
        if (showdownNormalUrl) {
            playHtmlAudioOnce(showdownNormalUrl, 0.6).catch(sdErr => {
                console.warn(`Showdown MP3フォールバック失敗 (${showdownNormalUrl}):`, sdErr);
                showAlert(`「${p.name}」の鳴き声には対応していません。`);
            });
            return;
        }
        showAlert(`「${p.name}」の鳴き声には対応していません。`);
    });
}

let _sharedAudioCtx = null;
let _audioUnlocked = false;

const _seCacheQuery = (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') ? '' : '?v=20261121c';

const SOUND_EFFECT_CONFIG = {
    decision: { src: `sound/decision.mp3${_seCacheQuery}`, volume: 0.85, defaultDurationMs: 550 },
    answer: { src: `sound/answer.mp3${_seCacheQuery}`, volume: 0.85, defaultDurationMs: 1250 }
};

const _soundEffectStates = {
    decision: { audio: null, rawBuffer: null, buffer: null, loadingRaw: false, loading: false, fallbackTimer: null },
    answer: { audio: null, rawBuffer: null, buffer: null, loadingRaw: false, loading: false, fallbackTimer: null }
};

function getSharedAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!_sharedAudioCtx || _sharedAudioCtx.state === 'closed') {
        _sharedAudioCtx = new AudioCtx();
    }
    return _sharedAudioCtx;
}

function preloadSoundEffectRawBuffer(key) {
    const cfg = SOUND_EFFECT_CONFIG[key];
    const st = _soundEffectStates[key];
    if (!cfg || !st || st.rawBuffer || st.loadingRaw) return Promise.resolve(st ? st.rawBuffer : null);
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
        return Promise.resolve(null);
    }
    st.loadingRaw = true;
    return fetch(cfg.src)
        .then(res => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.arrayBuffer();
        })
        .then(buf => {
            st.rawBuffer = buf;
            return buf;
        })
        .catch(err => {
            console.warn(`効果音(${cfg.src})の先行取得をスキップ:`, err);
            return null;
        })
        .finally(() => {
            st.loadingRaw = false;
        });
}

function preloadAllSoundEffectsRaw() {
    Object.keys(SOUND_EFFECT_CONFIG).forEach(key => {
        preloadSoundEffectRawBuffer(key);
        preloadHtmlAudioElement(key);
    });
}

function preloadSoundEffectBuffer(key, ctx) {
    const cfg = SOUND_EFFECT_CONFIG[key];
    const st = _soundEffectStates[key];
    if (!cfg || !st || st.buffer || st.loading || !ctx) return;
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
        return; // file:// では fetch が CORS でブロックされるため <audio> のみ使用
    }
    st.loading = true;
    const rawPromise = st.rawBuffer ? Promise.resolve(st.rawBuffer) : preloadSoundEffectRawBuffer(key);
    rawPromise
        .then(buf => {
            if (!buf) return null;
            return ctx.decodeAudioData(buf.slice(0));
        })
        .then(decoded => {
            if (decoded) st.buffer = decoded;
        })
        .catch(err => {
            console.warn(`効果音(${cfg.src})のWebAudioプリロードをスキップ:`, err);
        })
        .finally(() => {
            st.loading = false;
        });
}

function preloadHtmlAudioElement(key) {
    const cfg = SOUND_EFFECT_CONFIG[key];
    const st = _soundEffectStates[key];
    if (!cfg || !st || st.audio) return;
    try {
        const audio = new Audio(cfg.src);
        audio.preload = 'auto';
        audio.volume = cfg.volume;
        audio.load();
        st.audio = audio;
    } catch (e) { /* ignore */ }
}

function unlockAudioPlayback() {
    try {
        const ctx = getSharedAudioContext();
        if (ctx) {
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => { });
            }
            if (!_audioUnlocked) {
                // iOS Safari等で非同期コールバック内(setTimeout / onended)のAudioContext再生を有効化するための無音アンロック
                const buffer = ctx.createBuffer(1, 1, 22050);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.start(0);
                _audioUnlocked = true;
            }
            Object.keys(SOUND_EFFECT_CONFIG).forEach(key => preloadSoundEffectBuffer(key, ctx));
        }
    } catch (e) { /* ignore */ }

    Object.keys(SOUND_EFFECT_CONFIG).forEach(key => preloadHtmlAudioElement(key));
}

document.addEventListener('pointerdown', unlockAudioPlayback, { once: true, passive: true });
document.addEventListener('keydown', unlockAudioPlayback, { once: true, passive: true });

let _activeStatMelodyNodes = [];
let _statHighlightTimeouts = [];

function resetStatMelodyState() {
    if (window.activeAudioTimeout) {
        clearTimeout(window.activeAudioTimeout);
        window.activeAudioTimeout = null;
    }
    _statHighlightTimeouts.forEach(tid => clearTimeout(tid));
    _statHighlightTimeouts = [];
    _activeStatMelodyNodes.forEach(node => {
        try {
            node.stop();
        } catch (e) { /* already stopped */ }
        try {
            node.disconnect();
        } catch (e) { /* ignore */ }
    });
    _activeStatMelodyNodes = [];
    isPlayingAudio = false;
    document.querySelectorAll('[id^="stat-row-"]').forEach(el => el.classList.remove('bg-red-100', 'font-black'));
    const totalDisp = document.getElementById('total-stat-display');
    if (totalDisp) totalDisp.classList.remove('scale-125', 'text-red-700');
    const btn = document.getElementById('play-melody-btn');
    if (btn) {
        btn.disabled = false;
        btn.classList.remove('opacity-50');
    }
}

function playSoundEffectHtmlAudio(key, finishOnce) {
    const cfg = SOUND_EFFECT_CONFIG[key];
    const st = _soundEffectStates[key];
    if (!cfg || !st) {
        finishOnce();
        return;
    }
    try {
        if (!st.audio) {
            st.audio = new Audio(cfg.src);
            st.audio.preload = 'auto';
            st.audio.volume = cfg.volume;
        }
        st.audio.onended = finishOnce;
        st.audio.onerror = finishOnce;
        if (st.audio.readyState > 0) {
            st.audio.currentTime = 0;
        }

        const playPromise = st.audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(() => {
                const durationMs = Number.isFinite(st.audio.duration) && st.audio.duration > 0
                    ? Math.ceil(st.audio.duration * 1000) + 150
                    : cfg.defaultDurationMs;
                st.fallbackTimer = setTimeout(finishOnce, durationMs);
            }).catch(err => {
                console.warn(`効果音(${cfg.src})の再生に失敗:`, err);
                finishOnce();
            });
        } else {
            st.fallbackTimer = setTimeout(finishOnce, cfg.defaultDurationMs);
        }
    } catch (err) {
        console.warn(`効果音(${cfg.src})の初期化に失敗:`, err);
        finishOnce();
    }
}

function playQuizSoundEffect(key, onFinished = null, targetStartTime = null) {
    const cfg = SOUND_EFFECT_CONFIG[key];
    const st = _soundEffectStates[key];
    if (!cfg || !st) {
        if (typeof onFinished === 'function') onFinished();
        return;
    }

    if (st.fallbackTimer) {
        clearTimeout(st.fallbackTimer);
        st.fallbackTimer = null;
    }

    let finishedCalled = false;
    const finishOnce = () => {
        if (finishedCalled) return;
        finishedCalled = true;
        if (st.fallbackTimer) {
            clearTimeout(st.fallbackTimer);
            st.fallbackTimer = null;
        }
        if (typeof onFinished === 'function') {
            onFinished();
        }
    };

    // 1. Web Audio API (事前デコード済みバッファがあればiOS/Androidでも遅延ゼロで確実に再生)
    const ctx = getSharedAudioContext();
    if (ctx && st.buffer) {
        const playBuffer = () => {
            try {
                const src = ctx.createBufferSource();
                const gain = ctx.createGain();
                src.buffer = st.buffer;
                gain.gain.value = cfg.volume;
                src.connect(gain);
                gain.connect(ctx.destination);
                src.onended = finishOnce;
                const startAt = (typeof targetStartTime === 'number' && targetStartTime > ctx.currentTime)
                    ? targetStartTime
                    : ctx.currentTime;
                src.start(startAt);
                const delayMs = Math.max(0, Math.ceil((startAt - ctx.currentTime) * 1000));
                const durationMs = delayMs + Math.ceil(st.buffer.duration * 1000) + 150;
                st.fallbackTimer = setTimeout(finishOnce, durationMs);
            } catch (err) {
                console.warn(`WebAudio効果音(${cfg.src})再生に失敗:`, err);
                finishOnce();
            }
        };

        if (ctx.state === 'suspended') {
            ctx.resume().then(playBuffer).catch(() => playSoundEffectHtmlAudio(key, finishOnce));
        } else {
            playBuffer();
        }
        return;
    }

    // 2. rawBuffer取得済み・未デコード時 (初回タップ直後の遅延最小化)
    if (ctx && st.rawBuffer && !st.loading) {
        preloadSoundEffectBuffer(key, ctx);
    }

    // 3. HTMLAudioElement フォールバック (file:// 環境や初回プリロード完了前)
    playSoundEffectHtmlAudio(key, finishOnce);
}

function playQuizDecisionSound(onFinished = null, targetStartTime = null) {
    playQuizSoundEffect('decision', onFinished, targetStartTime);
}

function playQuizAnswerSound(onFinished = null, targetStartTime = null) {
    playQuizSoundEffect('answer', onFinished, targetStartTime);
}

function closeDetailModal() {
    const modal = document.getElementById('detail-modal');
    modal.classList.add('opacity-0');
    modal.querySelector('#modal-content').classList.add('scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
    resetStatMelodyState();
}

function playStatMelody(p, targetStartTime = null) {
    if (!p || isPlayingAudio) return;
    isPlayingAudio = true;
    const btn = document.getElementById('play-melody-btn');
    if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-50');
    }

    const scheduleNotes = (ctx) => {
        try {
            const stats = [p.hp, p.atk, p.def, p.spa, p.spd, p.spe];
            const noteDuration = 0.50; // 音の出る速さを約0.5秒おきに調整
            const baseStartTime = (typeof targetStartTime === 'number' && targetStartTime > ctx.currentTime)
                ? targetStartTime
                : ctx.currentTime;
            const startOffsetMs = Math.max(0, (baseStartTime - ctx.currentTime) * 1000);

            function statToFreq(val) {
                return 130 + (val / 255) * 750;
            }

            stats.forEach((val, i) => {
                const startTime = baseStartTime + (i * noteDuration);
                const freq = statToFreq(val);

                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, startTime);

                gain.gain.setValueAtTime(0, startTime);
                gain.gain.linearRampToValueAtTime(0.25, startTime + 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDuration - 0.04);

                osc.connect(gain);
                gain.connect(ctx.destination);

                osc.start(startTime);
                osc.stop(startTime + noteDuration);
                _activeStatMelodyNodes.push(osc);

                const rowTid = setTimeout(() => {
                    document.querySelectorAll('[id^="stat-row-"]').forEach(el => el.classList.remove('bg-red-100', 'font-black'));
                    const row = document.getElementById(`stat-row-${i}`);
                    if (row) {
                        row.classList.add('bg-red-100', 'font-black');
                    }
                }, startOffsetMs + (i * noteDuration * 1000));
                _statHighlightTimeouts.push(rowTid);
            });

            const totalStartTime = baseStartTime + (stats.length * noteDuration);
            const totalDuration = 0.7;
            const totalFreq = 300 + (Math.min(p.total, 720) / 720) * 800;

            const totalTid = setTimeout(() => {
                document.querySelectorAll('[id^="stat-row-"]').forEach(el => el.classList.remove('bg-red-100', 'font-black'));
                const totalDisp = document.getElementById('total-stat-display');
                if (totalDisp) totalDisp.classList.add('scale-125', 'text-red-700', 'transition-transform');
            }, startOffsetMs + (stats.length * noteDuration * 1000));
            _statHighlightTimeouts.push(totalTid);

            const totalOsc = ctx.createOscillator();
            const totalGain = ctx.createGain();

            totalOsc.type = 'sine';
            totalOsc.frequency.setValueAtTime(totalFreq, totalStartTime);

            totalGain.gain.setValueAtTime(0, totalStartTime);
            totalGain.gain.linearRampToValueAtTime(0.35, totalStartTime + 0.1);
            totalGain.gain.exponentialRampToValueAtTime(0.001, totalStartTime + totalDuration);

            totalOsc.connect(totalGain);
            totalGain.connect(ctx.destination);

            totalOsc.start(totalStartTime);
            totalOsc.stop(totalStartTime + totalDuration);
            _activeStatMelodyNodes.push(totalOsc);

            if (window.activeAudioTimeout) clearTimeout(window.activeAudioTimeout);
            window.activeAudioTimeout = setTimeout(() => {
                resetStatMelodyState();
            }, startOffsetMs + ((stats.length * noteDuration + totalDuration) * 1000));
        } catch (e) {
            console.error(e);
            resetStatMelodyState();
        }
    };

    try {
        const ctx = getSharedAudioContext();
        if (!ctx) {
            resetStatMelodyState();
            return;
        }
        if (ctx.state === 'suspended') {
            ctx.resume().then(() => scheduleNotes(ctx)).catch(err => {
                console.warn('AudioContext resume failed:', err);
                resetStatMelodyState();
            });
        } else {
            scheduleNotes(ctx);
        }
    } catch (e) {
        console.error(e);
        resetStatMelodyState();
    }
}

// ---- Top Sticky Floating Trigger & Accordion Panel on scroll ----
(function () {
    const searchCard = document.getElementById('search-card');
    const header = document.querySelector('header');
    const toggleBtn = document.getElementById('sticky-search-toggle');
    const drawer = document.getElementById('sticky-search-drawer');
    const toggleArrow = document.getElementById('sticky-toggle-arrow');
    const toggleText = document.getElementById('sticky-toggle-text');
    const stickyInput = document.getElementById('sticky-search-input');

    if (!header || !toggleBtn || !drawer) return;

    // ヘッダーの実際の高さをCSSカスタムプロパティで管理
    function updateHeaderHeight() {
        const h = header.getBoundingClientRect().height;
        document.documentElement.style.setProperty('--header-h', h + 'px');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            requestAnimationFrame(() => setTimeout(updateHeaderHeight, 50));
        });
    } else {
        requestAnimationFrame(() => setTimeout(updateHeaderHeight, 50));
    }

    if (window.ResizeObserver) {
        new ResizeObserver(updateHeaderHeight).observe(header);
    } else {
        window.addEventListener('resize', updateHeaderHeight, { passive: true });
    }

    let isDrawerOpen = false;

    function openDrawer() {
        isDrawerOpen = true;
        drawer.classList.add('open');
        if (toggleArrow) toggleArrow.classList.add('rotate-180');
        if (toggleText) toggleText.textContent = '検索・絞り込みを閉じる';
        setTimeout(() => {
            if (stickyInput) stickyInput.focus();
        }, 150);
    }

    function closeDrawer() {
        isDrawerOpen = false;
        drawer.classList.remove('open');
        if (toggleArrow) toggleArrow.classList.remove('rotate-180');
        if (toggleText) toggleText.textContent = '検索・絞り込みを表示';
    }

    toggleBtn.addEventListener('click', () => {
        if (isDrawerOpen) {
            closeDrawer();
        } else {
            openDrawer();
        }
    });

    // スクロール検知：元の検索カードが画面上部に隠れたら下向き矢印ボタンを出現
    const THRESHOLD_ON = 280;
    const THRESHOLD_OFF = 160;
    let isVisible = false;
    let ticking = false;

    window.addEventListener('scroll', () => {
        if (currentAppMode !== 'pokedex') {
            if (isVisible) {
                isVisible = false;
                toggleBtn.classList.remove('visible');
                if (isDrawerOpen) closeDrawer();
            }
            return;
        }

        if (!ticking) {
            window.requestAnimationFrame(() => {
                const y = window.scrollY;
                if (!isVisible && y > THRESHOLD_ON) {
                    isVisible = true;
                    toggleBtn.classList.add('visible');
                } else if (isVisible && y < THRESHOLD_OFF) {
                    isVisible = false;
                    toggleBtn.classList.remove('visible');
                    // 最上部付近に戻ったらドロワーも自動的に閉じる
                    if (isDrawerOpen) closeDrawer();
                }
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });
})();


window.getPokedexList = () => pokemonList;
window.getPokedexPokemonById = (id) => pokemonList.find(p => p.id === id) || null;

// ==========================================
// 世代判定 & 動的世代メタ補完 (Poketone同期ロジック用)
// ==========================================
function initDynamicGenerationMeta() {
    const apiMeta = loadApiMeta();
    if (apiMeta.effectiveTargetCount && apiMeta.effectiveTargetCount > totalPokemonTarget) {
        totalPokemonTarget = apiMeta.effectiveTargetCount;
    }
    if (apiMeta.speciesGenMap && typeof apiMeta.speciesGenMap === 'object') {
        speciesGenMap = { ...apiMeta.speciesGenMap };
    }
}

async function syncGenerationsFromPokeApi(forceRefresh = false, preloadedGenList = null) {
    try {
        const genList = preloadedGenList || await fetchJsonWithTimeout('https://pokeapi.co/api/v2/generation', 7000);
        const results = Array.isArray(genList?.results) ? genList.results : [];
        for (const item of results) {
            const genId = parsePokeApiId(item.url, 'generation');
            if (!genId) continue;
            if (forceRefresh || Object.keys(speciesGenMap).length < 500) {
                try {
                    const genDetail = await fetchJsonWithTimeout(item.url, 7000);
                    if (Array.isArray(genDetail?.pokemon_species)) {
                        genDetail.pokemon_species.forEach(sp => {
                            const spId = parsePokeApiId(sp.url, 'pokemon-species');
                            if (spId > 0) speciesGenMap[spId] = genId;
                        });
                    }
                } catch { }
            }
        }
        saveApiMeta({ speciesGenMap });
        return genList;
    } catch {
        return preloadedGenList || null;
    }
}

function getPokemonGeneration(p) {
    if (!p) return 1;
    const raw = (p.rawName || '').toLowerCase();
    const formType = p.formType;

    if (formType === 'regional') {
        if (raw.includes('-paldea')) return 9;
        if (raw.includes('-hisui')) return 8;
        if (raw.includes('-galar')) return 8;
        if (raw.includes('-alola')) return 7;
    }
    if (formType === 'mega' || raw.includes('-mega') || raw.includes('-primal')) return 6;

    if (raw.includes('calyrex-') || raw.includes('-crowned') || raw.includes('urshifu-')) return 8;
    if (raw.includes('necrozma-') || raw.includes('zygarde-')) return 7;
    if (raw.includes('-therian') || raw.includes('kyurem-')) return 5;
    if (raw.includes('rotom-') || raw.includes('giratina-') || raw.includes('shaymin-')) return 4;
    if (raw.includes('deoxys-')) return 3;

    const natId = p.baseId || p.id;
    if (p.gen && Number.isFinite(p.gen) && p.gen >= 1) return p.gen;
    if (natId && speciesGenMap[natId]) return speciesGenMap[natId];

    if (natId <= 151) return 1;
    if (natId <= 251) return 2;
    if (natId <= 386) return 3;
    if (natId <= 493) return 4;
    if (natId <= 649) return 5;
    if (natId <= 721) return 6;
    if (natId <= 809) return 7;
    if (natId <= 905) return 8;
    return 9;
}

// ==========================================
// 検索エイリアス & クエリ正規化 (Poketone移植)
// ==========================================
function getPokemonAliases(p) {
    const aliases = new Set();
    const rawName = p.name || '';
    aliases.add(rawName);

    const baseName = cleanBaseSpeciesName(p._baseSpeciesName || p.name);
    if (baseName) aliases.add(baseName);

    const regions = [
        { label: 'アローラ', hira: 'あろーら', key: 'alola' },
        { label: 'ガラル', hira: 'がらる', key: 'galar' },
        { label: 'ヒスイ', hira: 'ひすい', key: 'hisui' },
        { label: 'パルデア', hira: 'ぱるであ', key: 'paldea' }
    ];

    const pRaw = (p.rawName || '').toLowerCase();
    const isRegional = p.formType === 'regional' || regions.some(r => pRaw.includes(r.key) || rawName.includes(r.label));

    if (isRegional && baseName) {
        regions.forEach(r => {
            if (pRaw.includes(r.key) || rawName.includes(r.label) || (p.formLabel && p.formLabel.includes(r.label))) {
                // 地方名 + ポケモン名（例: ヒスイヌメルゴン, ガラルヤドラン, ヒスイウォーグル, アローラロコン）
                aliases.add(`${r.label}${baseName}`);
                aliases.add(`${r.label}のすがたの${baseName}`);
                aliases.add(`${r.label}の${baseName}`);
                // ポケモン名 + 地方名（例: ヌメルゴンヒスイ）
                aliases.add(`${baseName}${r.label}`);
                aliases.add(`${baseName}(${r.label})`);
                aliases.add(`${baseName} (${r.label})`);
                aliases.add(`${baseName}(${r.label}のすがた)`);
                aliases.add(`${baseName} (${r.label}のすがた)`);
            }
        });
    }

    // パルデアケンタロス専用のエイリアス強化（コンバット種/ブレイズ種/ウォーター種、格闘/炎/水）
    if (baseName === 'ケンタロス') {
        const isCombat = pRaw.includes('combat') || (p.formLabel && p.formLabel.includes('かくとう'));
        const isBlaze = pRaw.includes('blaze') || (p.formLabel && p.formLabel.includes('ほのお'));
        const isAqua = pRaw.includes('aqua') || (p.formLabel && p.formLabel.includes('みず'));

        if (isCombat) {
            aliases.add('パルデアケンタロス');
            aliases.add('ケンタロス(パルデアのすがた・コンバット種)');
            aliases.add('ケンタロス(コンバット種)');
            aliases.add('コンバット種ケンタロス');
            aliases.add('コンバットケンタロス');
            aliases.add('コンバットパルデアケンタロス');
            aliases.add('パルデアケンタロス(コンバット種)');
            aliases.add('パルデアケンタロス(コンバット)');
            aliases.add('パルデアケンタロスコンバット');
            aliases.add('格闘パルデアケンタロス');
            aliases.add('かくとうパルデアケンタロス');
            aliases.add('格闘ケンタロス');
            aliases.add('かくとうケンタロス');
            aliases.add('格闘単パルデアケンタロス');
            aliases.add('単格闘パルデアケンタロス');
            aliases.add('パルデアケンタロス(格闘)');
            aliases.add('パルデアケンタロス(かくとう)');
            aliases.add('パルデアケンタロス格闘');
        } else if (isBlaze) {
            aliases.add('パルデアケンタロス');
            aliases.add('ケンタロス(パルデアのすがた・ブレイズ種)');
            aliases.add('ケンタロス(ブレイズ種)');
            aliases.add('ブレイズ種ケンタロス');
            aliases.add('ブレイズケンタロス');
            aliases.add('ブレイズパルデアケンタロス');
            aliases.add('パルデアケンタロス(ブレイズ種)');
            aliases.add('パルデアケンタロス(ブレイズ)');
            aliases.add('パルデアケンタロスブレイズ');
            aliases.add('炎パルデアケンタロス');
            aliases.add('ほのおパルデアケンタロス');
            aliases.add('炎ケンタロス');
            aliases.add('ほのおケンタロス');
            aliases.add('パルデアケンタロス(炎)');
            aliases.add('パルデアケンタロス(ほのお)');
            aliases.add('パルデアケンタロス炎');
        } else if (isAqua) {
            aliases.add('パルデアケンタロス');
            aliases.add('ケンタロス(パルデアのすがた・ウォーター種)');
            aliases.add('ケンタロス(ウォーター種)');
            aliases.add('ウォーター種ケンタロス');
            aliases.add('ウォーターケンタロス');
            aliases.add('ウォーターパルデアケンタロス');
            aliases.add('パルデアケンタロス(ウォーター種)');
            aliases.add('パルデアケンタロス(ウォーター)');
            aliases.add('パルデアケンタロスウォーター');
            aliases.add('水パルデアケンタロス');
            aliases.add('みずパルデアケンタロス');
            aliases.add('水ケンタロス');
            aliases.add('みずケンタロス');
            aliases.add('パルデアケンタロス(水)');
            aliases.add('パルデアケンタロス(みず)');
            aliases.add('パルデアケンタロス水');
        }
    }

    // メガシンカ
    if (p.formType === 'mega' || /-mega(?:-|$)/.test(pRaw)) {
        let suffix = '';
        if (pRaw.includes('mega-x') || /X$/i.test(rawName)) suffix = 'X';
        if (pRaw.includes('mega-y') || /Y$/i.test(rawName)) suffix = 'Y';
        if (pRaw.includes('mega-z') || /Z$/i.test(rawName)) suffix = 'Z';

        aliases.add(`メガ${baseName}${suffix}`);
        aliases.add(`${baseName}メガ${suffix}`);
        aliases.add(`${baseName}(メガシンカ)${suffix}`);
        aliases.add(`${baseName} (メガシンカ)${suffix}`);
        aliases.add(`${baseName}(メガ)${suffix}`);
        aliases.add(`${baseName} (メガ)${suffix}`);

        if (suffix) {
            aliases.add(`${baseName}${suffix}`);
            aliases.add(`${baseName} ${suffix}`);
            aliases.add(`メガシンカ${baseName}${suffix}`);
            aliases.add(`${baseName}(メガ${suffix})`);
            aliases.add(`${baseName} (メガ${suffix})`);
            aliases.add(`${baseName}(メガシンカ${suffix})`);
            aliases.add(`${baseName} (メガシンカ${suffix})`);
            aliases.add(`メガ${baseName}(${suffix})`);
            aliases.add(`メガ${baseName} (${suffix})`);

            if (suffix === 'X') {
                aliases.add(`メガ${baseName}エックス`);
                aliases.add(`メガ${baseName}えっくす`);
                aliases.add(`${baseName}エックス`);
                aliases.add(`${baseName}えっくす`);
            } else if (suffix === 'Y') {
                aliases.add(`メガ${baseName}ワイ`);
                aliases.add(`メガ${baseName}わい`);
                aliases.add(`${baseName}ワイ`);
                aliases.add(`${baseName}わい`);
            } else if (suffix === 'Z') {
                aliases.add(`メガ${baseName}ゼット`);
                aliases.add(`メガ${baseName}ぜっと`);
                aliases.add(`${baseName}ゼット`);
                aliases.add(`${baseName}ぜっと`);
            }
        }

        // メガメガニウム専用エイリアス強化
        if (baseName === 'メガニウム') {
            aliases.add('メガメガニウム');
            aliases.add('メガニウムメガ');
            aliases.add('メガニウム(メガシンカ)');
            aliases.add('メガニウム (メガシンカ)');
        }
        // メガゲッコウガ専用エイリアス強化
        if (baseName === 'ゲッコウガ') {
            aliases.add('メガゲッコウガ');
            aliases.add('ゲッコウガメガ');
            aliases.add('ゲッコウガ(メガ)');
            aliases.add('ゲッコウガ (メガ)');
            aliases.add('ゲッコウガ(メガシンカ)');
            aliases.add('ゲッコウガ (メガシンカ)');
        }
        // メガシンカZ専用エイリアス強化（メガ○○Z、○○メガZ、メガ進化Z、メガシンカZなど）
        if (suffix === 'Z' || p.formLabel === 'メガシンカZ') {
            aliases.add(`メガ${baseName}Z`);
            aliases.add(`メガ${baseName} Z`);
            aliases.add(`メガ${baseName}・Z`);
            aliases.add(`メガ${baseName}ゼット`);
            aliases.add(`メガシンカZ`);
            aliases.add(`メガ進化Z`);
            aliases.add(`${baseName}メガZ`);
            aliases.add(`${baseName} メガZ`);
        }
        // ジジーロン（メガジジーロン）専用エイリアス強化
        if (baseName === 'ジジーロン') {
            aliases.add('メガジジーロン');
            aliases.add('ジジーロンメガ');
            aliases.add('ジジーロン(メガシンカ)');
            aliases.add('ジジーロン (メガシンカ)');
        }
        // タイレーツ（メガタイレーツ）専用エイリアス強化
        if (baseName === 'タイレーツ') {
            aliases.add('メガタイレーツ');
            aliases.add('タイレーツメガ');
            aliases.add('タイレーツ(メガシンカ)');
            aliases.add('タイレーツ (メガシンカ)');
        }
        // セグレイブ（メガセグレイブ）専用エイリアス強化
        if (baseName === 'セグレイブ') {
            aliases.add('メガセグレイブ');
            aliases.add('セグレイブメガ');
            aliases.add('セグレイブ(メガシンカ)');
            aliases.add('セグレイブ (メガシンカ)');
        }
    }

    // サトシゲッコウガ（きずなへんげ・特殊フォルム）
    if (pRaw.includes('greninja-ash') || p.id === 10117) {
        aliases.add('サトシゲッコウガ');
        aliases.add('ゲッコウガ(サトシゲッコウガ)');
        aliases.add('ゲッコウガ (サトシゲッコウガ)');
    }

    // ゲンシカイキ
    if (pRaw.includes('primal')) {
        aliases.add(`ゲンシ${baseName}`);
        aliases.add(`${baseName}ゲンシ`);
    }

    // オリジン・れいじゅう
    if (pRaw.includes('origin')) {
        aliases.add(`オリジン${baseName}`);
    }
    if (pRaw.includes('therian')) {
        aliases.add(`れいじゅう${baseName}`);
        aliases.add(`霊獣${baseName}`);
    }

    // rawName (PokeAPI英語名)
    if (p.rawName) {
        aliases.add(p.rawName);
    }

    return Array.from(aliases);
}

function normalizePokemonQuery(str) {
    if (!str) return '';
    return str
        .replace(/[\uff01-\uff5e]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0)) // 全角英数・記号を半角化 (Ｘ/Ｙ/Ｚ対応)
        .toLowerCase()
        .replace(/[\s\u3000\-_・]/g, '') // 空白・ハイフン・中黒・アンダースコアを除去
        .replace(/[（\(\)）]/g, '');     // 括弧を除去
}


