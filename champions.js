// ==========================================
// Pokémon Champions 使用率ランキング連携 (API)
// ==========================================
const CHAMPIONS_API_BASE = 'https://championsbattledata.com/api';
const CHAMPIONS_CACHE_PREFIX = 'poketone_champions_v1_';
const CHAMPIONS_CACHE_TTL_MS = 15 * 60 * 1000; // 15分キャッシュ
const CHAMPIONS_GRID_BATCH_SIZE = 60;

let currentChampionsFormat = 'Singles'; // 'Singles' | 'Doubles'
let currentChampionsSeason = 'Current';
let championsDisplayLimit = CHAMPIONS_GRID_BATCH_SIZE;
let _activeChampionsModalToken = 0;

const championsRankingsCache = new Map(); // cacheKey -> { data, fetchedAt }
const championsBattleCache = new Map();   // cacheKey -> { data, fetchedAt }
const championsInflightPromises = new Map();

let _championsLookupIndex = null;
let _championsLookupListLen = -1;
const _championsResolveCache = new Map();

// Showdown ID -> Pokétone rawName / フォルム補完マップ
const CHAMPIONS_SHOWDOWN_ALIASES = {
    aegislash: { rawName: 'aegislash-shield' },
    basculegion: { rawName: 'basculegion-male' },
    basculegionf: { rawName: 'basculegion-female' },
    darmanitan: { rawName: 'darmanitan-standard' },
    darmanitangalar: { rawName: 'darmanitan-galar-standard' },
    deoxys: { rawName: 'deoxys-normal' },
    dudunsparce: { rawName: 'dudunsparce-two-segment' },
    eiscue: { rawName: 'eiscue-ice' },
    enamorus: { rawName: 'enamorus-incarnate' },
    giratina: { rawName: 'giratina-altered' },
    gourgeist: { rawName: 'gourgeist-average' },
    greninjabond: { rawName: 'greninja', formLabel: 'サトシゲッコウガ仕様' },
    indeedee: { rawName: 'indeedee-male' },
    indeedeef: { rawName: 'indeedee-female' },
    keldeo: { rawName: 'keldeo-ordinary' },
    landorus: { rawName: 'landorus-incarnate' },
    lycanroc: { rawName: 'lycanroc-midday' },
    maushold: { rawName: 'maushold-family-of-four' },
    mausholdfour: { rawName: 'maushold-family-of-four', formLabel: '4ひきかぞく' },
    meloetta: { rawName: 'meloetta-aria' },
    meowstic: { rawName: 'meowstic-male' },
    meowsticf: { rawName: 'meowstic-male', formLabel: 'メスのすがた', imageId: 10025 },
    mimikyu: { rawName: 'mimikyu-disguised' },
    minior: { rawName: 'minior-red-meteor' },
    morpeko: { rawName: 'morpeko-full-belly' },
    oinkologne: { rawName: 'oinkologne-male' },
    oinkolognef: { rawName: 'oinkologne-female' },
    oricorio: { rawName: 'oricorio-baile' },
    palafin: { rawName: 'palafin-zero' },
    pumpkaboo: { rawName: 'pumpkaboo-average' },
    pyroar: { rawName: 'pyroar-male' },
    shaymin: { rawName: 'shaymin-land' },
    squawkabilly: { rawName: 'squawkabilly-green-plumage' },
    squawkabillyyellow: { rawName: 'squawkabilly-green-plumage', formLabel: 'イエローフェザー' },
    tatsugiri: { rawName: 'tatsugiri-curly' },
    tatsugiridroopy: { rawName: 'tatsugiri-curly', formLabel: 'たれたすがた' },
    tatsugiristretchy: { rawName: 'tatsugiri-curly', formLabel: 'のびたすがた' },
    taurospaldeaaqua: { rawName: 'tauros-paldea-aqua-breed' },
    taurospaldeablaze: { rawName: 'tauros-paldea-blaze-breed' },
    taurospaldeacombat: { rawName: 'tauros-paldea-combat-breed' },
    thundurus: { rawName: 'thundurus-incarnate' },
    tornadus: { rawName: 'tornadus-incarnate' },
    toxtricity: { rawName: 'toxtricity-amped' },
    toxtricitylowkey: { rawName: 'toxtricity-amped', formLabel: 'ローなすがた' },
    urshifu: { rawName: 'urshifu-single-strike' },
    urshifurapidstrike: { rawName: 'urshifu-rapid-strike' },
    vivillonfancy: { rawName: 'vivillon', formLabel: 'ファンシーなもよう' },
    wishiwashi: { rawName: 'wishiwashi-solo' },
    zygarde: { rawName: 'zygarde-50' }
};

const CHAMPIONS_STAT_JP = {
    hp: 'HP',
    attack: 'こうげき', atk: 'こうげき',
    defense: 'ぼうぎょ', def: 'ぼうぎょ',
    'special attack': 'とくこう', 'sp. atk': 'とくこう', spatk: 'とくこう', spa: 'とくこう',
    'special defense': 'とくぼう', 'sp. def': 'とくぼう', spdef: 'とくぼう', spd: 'とくぼう',
    speed: 'すばやさ', spe: 'すばやさ'
};

const CHAMPIONS_NATURE_JP = {
    hardy: 'がんばりや', lonely: 'さみしがり', brave: 'ゆうかん', adamant: 'いじっぱり', naughty: 'やんちゃ',
    bold: 'ずぶとい', docile: 'すなお', relaxed: 'のんき', impish: 'わんぱく', lax: 'のうてんき',
    timid: 'おくびょう', hasty: 'せっかち', serious: 'まじめ', jolly: 'ようき', naive: 'むじゃき',
    modest: 'ひかえめ', mild: 'おっとり', quiet: 'れいせい', bashful: 'てれや', rash: 'うっかりや',
    calm: 'おだやか', gentle: 'おとなしい', sassy: 'なまいき', careful: 'しんちょう', quirky: 'きまぐれ'
};

const CHAMPIONS_CATEGORY_CONFIG = [
    { key: 'move', title: 'よく使われる技', icon: 'fa-burst', accent: 'rose' },
    { key: 'held_item', title: 'もちもの', icon: 'fa-suitcase', accent: 'amber' },
    { key: 'ability', title: 'とくせい', icon: 'fa-wand-magic-sparkles', accent: 'violet' },
    { key: 'stat_alignment', title: 'せいかく・能力補正', icon: 'fa-sliders', accent: 'emerald' },
    { key: 'stat_points', title: '能力ポイント配分', icon: 'fa-chart-bar', accent: 'indigo' },
    { key: 'teammate', title: '相性の良い味方', icon: 'fa-people-group', accent: 'sky' }
];

function escapeChampionsHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeChampionsKey(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getChampionsFormatLabel(format) {
    return format === 'Singles' ? 'シングル' : 'ダブルス';
}

function getChampionsSeasonLabel(season) {
    if (!season || season === 'Current') return '最新シーズン';
    return `シーズン ${season}`;
}

function invalidateChampionsResolveCache() {
    _championsLookupIndex = null;
    _championsLookupListLen = -1;
    _championsResolveCache.clear();
}

function ensureChampionsLookupIndex() {
    const listLen = Array.isArray(pokemonList) ? pokemonList.length : 0;
    if (_championsLookupIndex && _championsLookupListLen === listLen) {
        return _championsLookupIndex;
    }

    const byRaw = new Map();
    const byNorm = new Map();
    if (Array.isArray(pokemonList)) {
        for (const p of pokemonList) {
            if (!p || !p.rawName) continue;
            const rawLower = String(p.rawName).toLowerCase();
            if (!byRaw.has(rawLower)) byRaw.set(rawLower, p);
            const normKey = normalizeChampionsKey(p.rawName);
            if (normKey && !byNorm.has(normKey)) byNorm.set(normKey, p);
        }
    }

    _championsLookupIndex = { byRaw, byNorm };
    _championsLookupListLen = listLen;
    _championsResolveCache.clear();
    return _championsLookupIndex;
}

/**
 * Showdown形式のポケモン識別子をPokétoneのポケモンデータへ解決する
 */
function resolveChampionsPokemon(entryOrId) {
    const rawCandidate = typeof entryOrId === 'string'
        ? entryOrId
        : (entryOrId?.showdownId || entryOrId?.slug || entryOrId?.name || '');
    const normKey = normalizeChampionsKey(rawCandidate);
    const listLen = Array.isArray(pokemonList) ? pokemonList.length : 0;
    const cacheKey = `${normKey}:${listLen}`;
    if (_championsResolveCache.has(cacheKey)) {
        return _championsResolveCache.get(cacheKey);
    }

    const { byRaw, byNorm } = ensureChampionsLookupIndex();
    const aliasInfo = CHAMPIONS_SHOWDOWN_ALIASES[normKey] || null;
    let matchedPokemon = null;

    if (aliasInfo) {
        matchedPokemon = byRaw.get(aliasInfo.rawName) || byNorm.get(normalizeChampionsKey(aliasInfo.rawName)) || null;
    }
    if (!matchedPokemon && normKey) {
        matchedPokemon = byNorm.get(normKey) || null;
    }

    const fallbackName = typeof entryOrId === 'string'
        ? entryOrId
        : (entryOrId?.name || entryOrId?.battleName || entryOrId?.showdownId || 'Unknown');

    const resolved = {
        pokemon: matchedPokemon,
        displayName: matchedPokemon ? matchedPokemon.name : fallbackName,
        englishName: typeof entryOrId === 'object' && entryOrId?.name ? entryOrId.name : fallbackName,
        formLabel: aliasInfo?.formLabel || '',
        imageUrl: aliasInfo?.imageId
            ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${aliasInfo.imageId}.png`
            : (matchedPokemon ? getPokemonImageUrl(matchedPokemon) : POKEBALL_FALLBACK_SVG),
        imageId: aliasInfo?.imageId || (matchedPokemon ? matchedPokemon.id : 0),
        baseId: matchedPokemon ? (matchedPokemon.baseId || matchedPokemon.id) : 0
    };

    _championsResolveCache.set(cacheKey, resolved);
    return resolved;
}

function getChampionsRankingsCacheKey(format, season) {
    return `${CHAMPIONS_CACHE_PREFIX}rankings_${format}_${season || 'Current'}`;
}

function getChampionsBattleCacheKey(format, showdownId, season) {
    return `${CHAMPIONS_CACHE_PREFIX}battle_${format}_${showdownId}_${season || 'Current'}`;
}

function isValidChampionsCacheRecord(record, expectedType) {
    if (!record || typeof record !== 'object' || !record.data || typeof record.data !== 'object') {
        return false;
    }
    if (!Number.isFinite(record.fetchedAt) || record.fetchedAt <= 0) {
        return false;
    }
    if (expectedType === 'rankings') {
        const list = record.data.rankings;
        if (!Array.isArray(list) || list.length === 0) return false;
        const first = list[0];
        return Boolean(first && typeof first === 'object' && typeof first.showdownId === 'string' && Number.isFinite(first.position));
    }
    if (expectedType === 'battle') {
        const rows = record.data.rows;
        if (!Array.isArray(rows) || rows.length === 0) return false;
        const first = rows[0];
        return Boolean(first && typeof first === 'object' && typeof first.category === 'string');
    }
    return true;
}

function readChampionsCache(memMap, storageKey) {
    const expectedType = (memMap === championsRankingsCache)
        ? 'rankings'
        : (memMap === championsBattleCache ? 'battle' : null);

    let record = memMap.get(storageKey);
    if (!record) {
        const stored = loadJsonStorage(
            storageKey,
            null,
            val => isValidChampionsCacheRecord(val, expectedType)
        );
        if (stored) {
            record = stored;
            memMap.set(storageKey, record);
        }
    } else if (!isValidChampionsCacheRecord(record, expectedType)) {
        memMap.delete(storageKey);
        try { localStorage.removeItem(storageKey); } catch (e) { }
        return null;
    }

    if (!record || !record.data) return null;
    const isExpired = !record.fetchedAt || (Date.now() - record.fetchedAt) > CHAMPIONS_CACHE_TTL_MS;
    return { ...record, isExpired };
}

function writeChampionsCache(memMap, storageKey, data) {
    const record = { data, fetchedAt: Date.now() };
    memMap.set(storageKey, record);
    saveJsonStorage(storageKey, record);
    return record;
}

function updateChampionsControlsUi() {
    const singlesBtn = document.getElementById('champions-btn-singles');
    const doublesBtn = document.getElementById('champions-btn-doubles');
    const seasonSelect = document.getElementById('champions-season-select');

    const activeCls = 'flex-1 lg:flex-initial px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md cursor-pointer';
    const inactiveCls = 'flex-1 lg:flex-initial px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900 cursor-pointer';

    if (singlesBtn) singlesBtn.className = currentChampionsFormat === 'Singles' ? activeCls : inactiveCls;
    if (doublesBtn) doublesBtn.className = currentChampionsFormat === 'Doubles' ? activeCls : inactiveCls;
    if (seasonSelect && seasonSelect.value !== currentChampionsSeason) {
        seasonSelect.value = currentChampionsSeason;
    }
}

function syncChampionsSeasonOptions(seasons) {
    const select = document.getElementById('champions-season-select');
    if (!select || !Array.isArray(seasons) || seasons.length === 0) return;

    const currentVal = currentChampionsSeason || 'Current';
    const optionsHtml = seasons.map(season => {
        const s = String(season);
        const label = getChampionsSeasonLabel(s);
        return `<option value="${escapeChampionsHtml(s)}">${escapeChampionsHtml(label)}</option>`;
    }).join('');
    select.innerHTML = optionsHtml;
    select.value = seasons.includes(currentVal) ? currentVal : String(seasons[0]);
    currentChampionsSeason = select.value;
}

function setChampionsLoadingState(isLoading, message = '') {
    const banner = document.getElementById('champions-loading-banner');
    const textEl = document.getElementById('champions-loading-text');
    const refreshIcon = document.getElementById('champions-refresh-icon');
    if (banner) banner.classList.toggle('hidden', !isLoading);
    if (textEl && message) textEl.textContent = message;
    if (refreshIcon) refreshIcon.classList.toggle('fa-spin', isLoading);
}

function setChampionsErrorState(message = '') {
    const banner = document.getElementById('champions-error-banner');
    const textEl = document.getElementById('champions-error-text');
    if (banner) banner.classList.toggle('hidden', !message);
    if (textEl && message) textEl.textContent = message;
}

function initOrLoadChampionsUsage() {
    fetchChampionsRankings(currentChampionsFormat, currentChampionsSeason, false);
}

function openChampionsUsage(format = 'Doubles') {
    const normalizedFormat = format === 'Singles' ? 'Singles' : 'Doubles';
    currentChampionsFormat = normalizedFormat;
    championsDisplayLimit = CHAMPIONS_GRID_BATCH_SIZE;
    if (currentAppMode !== 'champions') {
        switchAppMode('champions');
        return;
    }
    fetchChampionsRankings(currentChampionsFormat, currentChampionsSeason, false);
}

function onChampionsSeasonChange(season) {
    currentChampionsSeason = season || 'Current';
    championsDisplayLimit = CHAMPIONS_GRID_BATCH_SIZE;
    fetchChampionsRankings(currentChampionsFormat, currentChampionsSeason, false);
}

function refreshChampionsUsage() {
    fetchChampionsRankings(currentChampionsFormat, currentChampionsSeason, true);
}

function formatChampionsTimestamp(isoOrMs) {
    if (!isoOrMs) return '';
    const d = new Date(isoOrMs);
    if (Number.isNaN(d.getTime())) return String(isoOrMs);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function fetchChampionsRankings(format = currentChampionsFormat, season = currentChampionsSeason, forceRefresh = false) {
    currentChampionsFormat = format === 'Singles' ? 'Singles' : 'Doubles';
    currentChampionsSeason = season || 'Current';
    updateChampionsControlsUi();
    setChampionsErrorState('');

    const cacheKey = getChampionsRankingsCacheKey(currentChampionsFormat, currentChampionsSeason);
    const cached = readChampionsCache(championsRankingsCache, cacheKey);

    if (cached && cached.data && Array.isArray(cached.data.rankings)) {
        syncChampionsSeasonOptions(cached.data.seasons);
        renderChampionsGrid();
        if (!forceRefresh && !cached.isExpired) {
            setChampionsLoadingState(false);
            return cached.data;
        }
    } else {
        setChampionsLoadingState(true, `Pokémon Champions ${getChampionsFormatLabel(currentChampionsFormat)}使用率データを読み込み中...`);
    }

    const seasonQuery = currentChampionsSeason && currentChampionsSeason !== 'Current'
        ? `&season=${encodeURIComponent(currentChampionsSeason)}`
        : '';
    const url = `${CHAMPIONS_API_BASE}/rankings?format=${encodeURIComponent(currentChampionsFormat)}${seasonQuery}`;

    try {
        let inflight = championsInflightPromises.get(cacheKey);
        if (!inflight || forceRefresh) {
            inflight = fetchJsonWithTimeout(url, 12000).finally(() => {
                championsInflightPromises.delete(cacheKey);
            });
            championsInflightPromises.set(cacheKey, inflight);
        }

        const data = await inflight;
        if (!data || !Array.isArray(data.rankings)) {
            throw new Error('APIレスポンス形式が不正です');
        }

        writeChampionsCache(championsRankingsCache, cacheKey, data);
        syncChampionsSeasonOptions(data.seasons);
        setChampionsErrorState('');
        renderChampionsGrid();
        return data;
    } catch (err) {
        console.error('Champions rankings fetch error:', err);
        if (cached && cached.data && Array.isArray(cached.data.rankings)) {
            setChampionsErrorState(`最新データの取得に失敗したため、保存済みキャッシュを表示しています (${err.message || '通信エラー'})`);
            renderChampionsGrid();
        } else {
            setChampionsErrorState(`使用率データの取得に失敗しました (${err.message || '通信エラー'})。通信環境をご確認のうえ再試行してください。`);
            renderChampionsGrid();
        }
        return null;
    } finally {
        setChampionsLoadingState(false);
    }
}

function getCrossFormatRank(showdownId, season = currentChampionsSeason) {
    const otherFormat = currentChampionsFormat === 'Doubles' ? 'Singles' : 'Doubles';
    const otherCache = readChampionsCache(championsRankingsCache, getChampionsRankingsCacheKey(otherFormat, season));
    const list = otherCache?.data?.rankings;
    if (!Array.isArray(list)) return null;
    const found = list.find(item => item.showdownId === showdownId);
    return found ? { format: otherFormat, label: getChampionsFormatLabel(otherFormat), position: found.position } : null;
}

function getChampionsRankBadgeStyle(position) {
    if (position === 1) return { badge: 'bg-amber-400 text-amber-950 border-amber-500', bar: 'from-amber-400 to-yellow-500', ring: 'border-amber-300/90' };
    if (position === 2) return { badge: 'bg-slate-200 text-slate-800 border-slate-300', bar: 'from-slate-400 to-slate-500', ring: 'border-slate-300' };
    if (position === 3) return { badge: 'bg-orange-200 text-orange-950 border-orange-300', bar: 'from-orange-400 to-amber-600', ring: 'border-orange-200' };
    if (position <= 10) return { badge: 'bg-indigo-600 text-white border-indigo-700', bar: 'from-indigo-500 to-blue-600', ring: 'border-indigo-200/80' };
    if (position <= 30) return { badge: 'bg-emerald-600 text-white border-emerald-700', bar: 'from-emerald-500 to-teal-500', ring: 'border-slate-200' };
    return { badge: 'bg-slate-700 text-white border-slate-800', bar: 'from-slate-400 to-slate-600', ring: 'border-slate-200' };
}

function showMoreChampionsCards() {
    championsDisplayLimit += CHAMPIONS_GRID_BATCH_SIZE;
    renderChampionsGrid();
}

function renderChampionsGrid() {
    const grid = document.getElementById('champions-grid');
    const emptyState = document.getElementById('champions-empty-state');
    const statusText = document.getElementById('champions-status-text');
    const countText = document.getElementById('champions-count-text');
    const searchInput = document.getElementById('champions-search-input');
    if (!grid) return;

    const cacheKey = getChampionsRankingsCacheKey(currentChampionsFormat, currentChampionsSeason);
    const cached = readChampionsCache(championsRankingsCache, cacheKey);
    const rankingsData = cached?.data;
    const rawList = Array.isArray(rankingsData?.rankings) ? rankingsData.rankings : [];

    const formatLabel = getChampionsFormatLabel(currentChampionsFormat);
    const seasonLabel = getChampionsSeasonLabel(currentChampionsSeason);

    if (statusText) {
        if (rankingsData) {
            const updatedStr = formatChampionsTimestamp(rankingsData.generatedAt || cached.fetchedAt);
            statusText.innerHTML = `
                <span class="inline-flex items-center gap-1.5 font-black text-indigo-700">
                    <i class="fa-solid fa-circle-check text-emerald-500"></i>
                    ${escapeChampionsHtml(formatLabel)} / ${escapeChampionsHtml(seasonLabel)}
                </span>
                ${updatedStr ? `<span class="text-slate-400">最終更新: ${escapeChampionsHtml(updatedStr)}</span>` : ''}
            `;
        } else {
            statusText.textContent = `${formatLabel} / ${seasonLabel} を読み込み中...`;
        }
    }

    if (rawList.length === 0) {
        grid.innerHTML = '';
        if (countText) countText.textContent = '0件表示';
        if (emptyState) emptyState.classList.add('hidden');
        return;
    }

    const queryRaw = (searchInput?.value || '').trim();
    const queryLower = queryRaw.toLowerCase();
    const queryKata = toKatakana(queryLower);
    const queryHira = toHiragana(queryLower);
    const queryNorm = normalizeChampionsKey(queryRaw);
    const rankMatch = queryRaw.replace(/^[#＃]|位$/g, '');
    const isRankNumericSearch = /^\d+$/.test(rankMatch);

    const resolvedItems = rawList.map(entry => ({
        entry,
        resolved: resolveChampionsPokemon(entry)
    }));

    const filtered = !queryRaw ? resolvedItems : resolvedItems.filter(({ entry, resolved }) => {
        if (isRankNumericSearch && String(entry.position) === rankMatch) return true;
        if (entry.name.toLowerCase().includes(queryLower)) return true;
        if (entry.battleName && entry.battleName.toLowerCase().includes(queryLower)) return true;
        if (entry.showdownId && entry.showdownId.toLowerCase().includes(queryLower)) return true;
        if (queryNorm && normalizeChampionsKey(entry.name).includes(queryNorm)) return true;
        if (resolved.formLabel && toHiragana(resolved.formLabel.toLowerCase()).includes(queryHira)) return true;

        const p = resolved.pokemon;
        if (p) {
            const sc = ensureSearchCache(p);
            if (sc) {
                if (
                    sc.name.includes(queryLower) ||
                    sc.nameHira.includes(queryHira) ||
                    sc.form.includes(queryLower) ||
                    sc.formHira.includes(queryHira) ||
                    sc.rawName.includes(queryLower) ||
                    sc.aliasesKata.some(a => a.includes(queryKata)) ||
                    sc.aliasesHira.some(a => a.includes(queryHira))
                ) {
                    return true;
                }
            }
        }
        return false;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        if (countText) countText.textContent = `0 / ${rawList.length}体`;
        return;
    }

    if (emptyState) emptyState.classList.add('hidden');

    const visibleItems = queryRaw ? filtered : filtered.slice(0, championsDisplayLimit);
    const totalRankCount = rankingsData.total || rawList.length;

    if (countText) {
        countText.textContent = queryRaw
            ? `検索結果: ${filtered.length}体 (全${rawList.length}体中)`
            : `${visibleItems.length} / ${rawList.length}体を表示中`;
    }

    const cardsHtml = visibleItems.map(({ entry, resolved }) => {
        const p = resolved.pokemon;
        const style = getChampionsRankBadgeStyle(entry.position);
        const popularityRatio = Math.max(6, Math.round(((totalRankCount - entry.position + 1) / totalRankCount) * 100));
        const crossRank = getCrossFormatRank(entry.showdownId, currentChampionsSeason);

        const typeHtml = p && Array.isArray(p.types)
            ? p.types.map(t => {
                const tc = typeColors[t] || { bg: 'bg-slate-400', text: 'text-white' };
                return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${tc.bg} ${tc.text}">${escapeChampionsHtml(t)}</span>`;
            }).join('')
            : '';

        const formTagHtml = resolved.formLabel
            ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">${escapeChampionsHtml(resolved.formLabel)}</span>`
            : (p ? getFormBadgeHtml(p) : '');

        const safeShowdownId = escapeChampionsHtml(entry.showdownId);
        const melodyBtnHtml = p
            ? `<button type="button" onclick="event.stopPropagation(); playChampionsPokemonMelody('${safeShowdownId}')" title="種族値メロディを聴く"
                    class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold border border-rose-200/80 transition-all flex items-center gap-1 cursor-pointer">
                    <i class="fa-solid fa-music"></i>
                    <span>音</span>
               </button>`
            : '';

        return `
            <div onclick="openChampionsPokemonDetail('${safeShowdownId}')"
                class="bg-white rounded-3xl p-4 border ${style.ring} shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col gap-3 group">
                <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="px-2.5 py-1 rounded-xl text-xs font-black border ${style.badge} shadow-xs">
                            #${entry.position}位
                        </span>
                    </div>
                    ${p ? `<span class="text-[11px] font-extrabold text-slate-400">合計 ${p.total}</span>` : ''}
                </div>

                <div class="flex items-center gap-3">
                    <div class="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center flex-shrink-0 p-1.5 group-hover:scale-105 transition-transform">
                        <img src="${escapeChampionsHtml(resolved.imageUrl)}"
                             alt="${escapeChampionsHtml(resolved.displayName)}"
                             loading="lazy"
                             onerror="handlePokemonImageError(this, ${resolved.imageId || 0}, ${resolved.baseId || 0})"
                             class="w-full h-full object-contain">
                    </div>
                    <div class="min-w-0 flex-grow">
                        <h3 class="font-black text-base text-slate-800 truncate">${escapeChampionsHtml(resolved.displayName)}</h3>
                        <p class="text-[11px] font-semibold text-slate-400 truncate">${escapeChampionsHtml(resolved.englishName)}</p>
                        <div class="flex items-center gap-1 flex-wrap mt-1.5">
                            ${typeHtml}
                            ${formTagHtml}
                        </div>
                    </div>
                </div>

                <div class="flex flex-col gap-1">
                    <div class="flex justify-between items-center text-[10px] font-bold text-slate-500">
                        <span>採用ランキング指標</span>
                        <span>${entry.position} / ${totalRankCount}</span>
                    </div>
                    <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r ${style.bar}" style="width: ${popularityRatio}%"></div>
                    </div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    ${melodyBtnHtml || '<span></span>'}
                    <span class="text-[11px] font-bold text-indigo-600 group-hover:text-indigo-700 flex items-center gap-1 ml-auto">
                        <span>技・持ち物・配分</span>
                        <i class="fa-solid fa-chevron-right text-[10px]"></i>
                    </span>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100" onclick="event.stopPropagation()">
                    <button type="button" onclick="setChampionsToCalc('atk', '${safeShowdownId}', '${escapeChampionsHtml(entry.name)}')"
                        class="py-1.5 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-black transition-colors cursor-pointer">
                        <i class="fa-solid fa-sword mr-1"></i>攻撃側にセット
                    </button>
                    <button type="button" onclick="setChampionsToCalc('def', '${safeShowdownId}', '${escapeChampionsHtml(entry.name)}')"
                        class="py-1.5 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-black transition-colors cursor-pointer">
                        <i class="fa-solid fa-shield mr-1"></i>防御側にセット
                    </button>
                </div>
            </div>
        `;
    }).join('');

    const remaining = !queryRaw ? (filtered.length - visibleItems.length) : 0;
    const loadMoreHtml = remaining > 0
        ? `<div class="col-span-full flex justify-center pt-3">
               <button type="button" onclick="showMoreChampionsCards()"
                   class="px-6 py-3 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-2xl text-xs sm:text-sm font-black shadow-xs transition-all flex items-center gap-2 cursor-pointer">
                   <i class="fa-solid fa-angles-down"></i>
                   <span>さらに表示する（残り ${remaining}体）</span>
               </button>
           </div>`
        : '';

    grid.innerHTML = cardsHtml + loadMoreHtml;
}

function playChampionsPokemonMelody(showdownId) {
    const cacheKey = getChampionsRankingsCacheKey(currentChampionsFormat, currentChampionsSeason);
    const cached = readChampionsCache(championsRankingsCache, cacheKey);
    const entry = cached?.data?.rankings?.find(item => item.showdownId === showdownId) || { showdownId };
    const resolved = resolveChampionsPokemon(entry);
    if (resolved.pokemon) {
        playStatMelody(resolved.pokemon);
    }
}

function hasFreshChampionsBattleCache(format, showdownId, season = currentChampionsSeason) {
    const cacheKey = getChampionsBattleCacheKey(format, showdownId, season);
    const cached = readChampionsCache(championsBattleCache, cacheKey);
    return Boolean(cached && cached.data && Array.isArray(cached.data.rows) && !cached.isExpired);
}

async function fetchChampionsBattleData(format, showdownId, season = currentChampionsSeason) {
    const cacheKey = getChampionsBattleCacheKey(format, showdownId, season);
    const cached = readChampionsCache(championsBattleCache, cacheKey);
    if (cached && cached.data && !cached.isExpired) {
        return cached.data;
    }

    let inflight = championsInflightPromises.get(cacheKey);
    if (!inflight) {
        const seasonQuery = season && season !== 'Current' ? `?season=${encodeURIComponent(season)}` : '';
        const url = `${CHAMPIONS_API_BASE}/battle/${encodeURIComponent(format)}/${encodeURIComponent(showdownId)}${seasonQuery}`;
        inflight = fetchJsonWithTimeout(url, 8000).then(data => {
            if (data && Array.isArray(data.rows)) {
                writeChampionsCache(championsBattleCache, cacheKey, data);
            }
            return data;
        }).finally(() => {
            championsInflightPromises.delete(cacheKey);
        });
        championsInflightPromises.set(cacheKey, inflight);
    }

    try {
        return await inflight;
    } catch (err) {
        if (cached && cached.data) return cached.data;
        throw err;
    }
}

const CHAMPIONS_DYNAMIC_I18N_KEY = 'poketone_champions_i18n_v1';
let _championsDynamicI18n = null;
const _championsI18nFailedSet = new Set();

function getChampionsDynamicI18nStore() {
    if (_championsDynamicI18n) return _championsDynamicI18n;
    const isValidDictMap = (obj) => obj && typeof obj === 'object' && !Array.isArray(obj)
        && Object.values(obj).every(v => typeof v === 'string');
    const loaded = loadJsonStorage(
        CHAMPIONS_DYNAMIC_I18N_KEY,
        null,
        val => val && typeof val === 'object' && !Array.isArray(val)
            && (!val.move || isValidDictMap(val.move))
            && (!val.held_item || isValidDictMap(val.held_item))
            && (!val.ability || isValidDictMap(val.ability))
    );
    _championsDynamicI18n = loaded
        ? {
            move: loaded.move || {},
            held_item: loaded.held_item || {},
            ability: loaded.ability || {}
        }
        : { move: {}, held_item: {}, ability: {} };
    return _championsDynamicI18n;
}

function saveChampionsDynamicI18nStore() {
    if (_championsDynamicI18n) {
        saveJsonStorage(CHAMPIONS_DYNAMIC_I18N_KEY, _championsDynamicI18n);
    }
}

function toChampionsPokeApiSlug(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * 技・持ち物・特性の英語名を公式日本語名に変換する
 */
function translateChampionsTerm(category, rawName) {
    const key = String(rawName || '').trim();
    if (!key) return '';
    const staticDict = (typeof window !== 'undefined' && window.CHAMPIONS_I18N_DATA)
        ? window.CHAMPIONS_I18N_DATA[category]
        : null;
    if (staticDict && staticDict[key]) return staticDict[key];

    const dynStore = getChampionsDynamicI18nStore();
    if (dynStore[category] && dynStore[category][key]) return dynStore[category][key];
    return key;
}

/**
 * 辞書未登録の新規技・持ち物・特性をPokéAPIからオンデマンド補完する
 */
async function resolveMissingChampionsTermsInBackground(rows, token, grouped) {
    if (!Array.isArray(rows) || rows.length === 0) return;

    const endpointMap = { move: 'move', held_item: 'item', ability: 'ability' };
    const slugOverrideMap = { held_item: { Leek: 'stick' } };
    const missing = [];
    const seen = new Set();

    for (const row of rows) {
        const cat = row.category;
        const endpoint = endpointMap[cat];
        const rawName = String(row.name || '').trim();
        if (!endpoint || !rawName) continue;

        const cacheId = `${cat}:${rawName}`;
        if (seen.has(cacheId) || _championsI18nFailedSet.has(cacheId)) continue;
        seen.add(cacheId);

        if (translateChampionsTerm(cat, rawName) === rawName) {
            const slug = slugOverrideMap[cat]?.[rawName] || toChampionsPokeApiSlug(rawName);
            if (slug) missing.push({ cat, endpoint, rawName, slug, cacheId });
        }
    }

    if (missing.length === 0) return;

    const dynStore = getChampionsDynamicI18nStore();
    let updatedCount = 0;
    const targets = missing.slice(0, 12);

    await Promise.all(targets.map(async item => {
        try {
            const data = await fetchJsonWithTimeout(`https://pokeapi.co/api/v2/${item.endpoint}/${item.slug}`, 6000);
            const ja = data?.names?.find(n => n.language?.name === 'ja')?.name
                || data?.names?.find(n => n.language?.name === 'ja-Hrkt')?.name;
            if (ja) {
                dynStore[item.cat][item.rawName] = ja;
                updatedCount++;
            } else {
                _championsI18nFailedSet.add(item.cacheId);
            }
        } catch (e) {
            _championsI18nFailedSet.add(item.cacheId);
        }
    }));

    if (updatedCount > 0) {
        saveChampionsDynamicI18nStore();
        if (token === _activeChampionsModalToken) {
            const bodyEl = document.getElementById('champions-battle-detail-body');
            if (bodyEl) {
                const sectionsHtml = CHAMPIONS_CATEGORY_CONFIG
                    .map(cfg => renderChampionsBattleCategorySection(cfg, grouped[cfg.key] || []))
                    .join('');
                bodyEl.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${sectionsHtml}</div>`;
            }
        }
    }
}

function formatChampionsAlignmentLabel(row) {
    const rawNature = String(row.name || '').trim();
    const natureJp = CHAMPIONS_NATURE_JP[rawNature.toLowerCase()];
    const title = natureJp || rawNature;
    const up = row.stat_up ? (CHAMPIONS_STAT_JP[String(row.stat_up).toLowerCase()] || row.stat_up) : '';
    const down = row.stat_down ? (CHAMPIONS_STAT_JP[String(row.stat_down).toLowerCase()] || row.stat_down) : '';
    const mod = (up && down) ? `${up}↑ ${down}↓` : (up || down ? `${up || down}` : '補正なし');
    return `${title} [${mod}]`;
}

function formatChampionsStatPointsLabel(row) {
    const parts = [
        ['H', row.hp_points],
        ['A', row.attack_points],
        ['B', row.defense_points],
        ['C', row.sp_atk_points],
        ['D', row.sp_def_points],
        ['S', row.speed_points]
    ]
        .filter(([, val]) => Number(val) > 0)
        .map(([label, val]) => `${label}${val}`);
    return parts.length > 0 ? parts.join(' / ') : (row.name || '均等配分');
}

function renderChampionsBattleCategorySection(cfg, rows) {
    const accentBadgeMap = {
        rose: 'bg-rose-50 text-rose-700 border-rose-200',
        amber: 'bg-amber-50 text-amber-800 border-amber-200',
        violet: 'bg-violet-50 text-violet-700 border-violet-200',
        emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        sky: 'bg-sky-50 text-sky-700 border-sky-200'
    };
    const barColorMap = {
        rose: 'bg-rose-500',
        amber: 'bg-amber-500',
        violet: 'bg-violet-500',
        emerald: 'bg-emerald-500',
        indigo: 'bg-indigo-500',
        sky: 'bg-sky-500'
    };

    const items = Array.isArray(rows) ? rows.slice(0, 10) : [];
    const headerCls = accentBadgeMap[cfg.accent] || 'bg-slate-100 text-slate-700 border-slate-200';
    const barCls = barColorMap[cfg.accent] || 'bg-slate-500';

    if (items.length === 0) {
        return `
            <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
                <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black border ${headerCls}">
                    <i class="fa-solid ${cfg.icon}"></i>
                    <span>${escapeChampionsHtml(cfg.title)}</span>
                </div>
                <p class="text-xs text-slate-400 mt-3">集計データがありません</p>
            </div>
        `;
    }

    const rowsHtml = items.map((row, idx) => {
        const hasPct = typeof row.percentage_value === 'number' || Boolean(row.percentage);
        const pct = typeof row.percentage_value === 'number'
            ? row.percentage_value
            : parseFloat(String(row.percentage || '0').replace('%', '')) || 0;
        const pctLabel = row.percentage || `${pct.toFixed(1)}%`;

        if (cfg.key === 'teammate') {
            const tmResolved = resolveChampionsPokemon({ name: row.name, showdownId: row.name });
            const tmRankLabel = hasPct ? pctLabel : `#${row.rank || (idx + 1)}位`;
            const barWidth = hasPct ? Math.min(100, pct) : Math.max(15, 100 - ((row.rank || (idx + 1)) - 1) * 9);
            return `
                <button type="button" onclick="openChampionsPokemonByName('${escapeChampionsHtml(row.name)}')"
                    class="w-full text-left flex items-center gap-2.5 p-2 rounded-xl bg-white hover:bg-sky-50/70 border border-slate-200/80 transition-all cursor-pointer">
                    <img src="${escapeChampionsHtml(tmResolved.imageUrl)}"
                         alt="${escapeChampionsHtml(tmResolved.displayName)}"
                         onerror="handlePokemonImageError(this, ${tmResolved.imageId || 0}, ${tmResolved.baseId || 0})"
                         class="w-8 h-8 object-contain flex-shrink-0">
                    <div class="min-w-0 flex-grow">
                        <div class="flex justify-between items-center gap-2 text-xs">
                            <span class="font-bold text-slate-800 truncate">${escapeChampionsHtml(tmResolved.displayName)}</span>
                            <span class="font-black text-sky-700 whitespace-nowrap">${escapeChampionsHtml(tmRankLabel)}</span>
                        </div>
                        <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                            <div class="h-full ${barCls} rounded-full" style="width: ${barWidth}%"></div>
                        </div>
                    </div>
                </button>
            `;
        }

        let displayLabel = row.name || '';
        if (cfg.key === 'move' || cfg.key === 'held_item' || cfg.key === 'ability') {
            displayLabel = translateChampionsTerm(cfg.key, displayLabel);
        } else if (cfg.key === 'stat_alignment') {
            displayLabel = formatChampionsAlignmentLabel(row);
        } else if (cfg.key === 'stat_points') {
            displayLabel = formatChampionsStatPointsLabel(row);
        }

        return `
            <div class="flex flex-col gap-1">
                <div class="flex justify-between items-center gap-2 text-xs">
                    <span class="font-bold text-slate-700 truncate">${escapeChampionsHtml(displayLabel)}</span>
                    <span class="font-black text-slate-800 whitespace-nowrap">${escapeChampionsHtml(pctLabel)}</span>
                </div>
                <div class="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                    <div class="h-full ${barCls} rounded-full" style="width: ${Math.min(100, pct)}%"></div>
                </div>
            </div>
        `;
    }).join('');

    return `
        <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 flex flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black border ${headerCls}">
                    <i class="fa-solid ${cfg.icon}"></i>
                    <span>${escapeChampionsHtml(cfg.title)}</span>
                </span>
                <span class="text-[10px] font-bold text-slate-400">TOP ${items.length}</span>
            </div>
            <div class="flex flex-col gap-2">
                ${rowsHtml}
            </div>
        </div>
    `;
}

async function openChampionsPokemonByName(nameOrId) {
    const norm = normalizeChampionsKey(nameOrId);
    const cacheKey = getChampionsRankingsCacheKey(currentChampionsFormat, currentChampionsSeason);
    const cached = readChampionsCache(championsRankingsCache, cacheKey);
    const list = cached?.data?.rankings || [];
    const match = list.find(item =>
        normalizeChampionsKey(item.showdownId) === norm ||
        normalizeChampionsKey(item.name) === norm
    );
    await openChampionsPokemonDetail(match ? match.showdownId : norm, match || { name: nameOrId, showdownId: norm });
}

async function switchChampionsModalFormat(showdownId, nextFormat) {
    const normalizedFormat = nextFormat === 'Singles' ? 'Singles' : 'Doubles';
    await openChampionsPokemonDetail(showdownId, null, normalizedFormat);
}

async function openChampionsPokemonDetail(showdownId, fallbackEntry = null, formatOverride = null) {
    const modal = document.getElementById('detail-modal');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    const modalFormat = formatOverride || currentChampionsFormat;
    const modalSeason = currentChampionsSeason || 'Current';
    const token = ++_activeChampionsModalToken;

    const rankingsCache = readChampionsCache(
        championsRankingsCache,
        getChampionsRankingsCacheKey(modalFormat, modalSeason)
    );
    const entry = rankingsCache?.data?.rankings?.find(item => item.showdownId === showdownId)
        || fallbackEntry
        || { showdownId, name: showdownId, position: null };

    const resolved = resolveChampionsPokemon(entry);
    const p = resolved.pokemon;
    currentModalPokemon = p || null;

    const formatLabel = getChampionsFormatLabel(modalFormat);
    const seasonLabel = getChampionsSeasonLabel(modalSeason);
    const safeShowdownId = escapeChampionsHtml(showdownId);

    const typeBadgesHtml = p && Array.isArray(p.types)
        ? p.types.map(t => {
            const tc = typeColors[t] || { bg: 'bg-slate-400', text: 'text-white' };
            return `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${tc.bg} ${tc.text}">${escapeChampionsHtml(t)}</span>`;
        }).join('')
        : '';

    const audioControlsHtml = p
        ? `<div class="grid grid-cols-2 gap-2 mt-3">
               <button type="button" onclick="playStatMelodyCurrent()" id="play-melody-btn"
                   class="py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                   <i class="fa-solid fa-music"></i>
                   <span>種族値メロディ</span>
               </button>
               <button type="button" onclick="playPokemonCrySafeCurrent()" id="play-cry-btn"
                   class="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                   <i class="fa-solid fa-volume-high"></i>
                   <span>鳴き声を聴く</span>
               </button>
           </div>`
        : '';

    content.innerHTML = `
        <div class="p-5 sm:p-6 flex flex-col gap-5">
            <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2.5 py-1 rounded-xl text-xs font-black bg-indigo-600 text-white">
                        ${escapeChampionsHtml(formatLabel)} ${entry.position ? `#${entry.position}位` : '詳細'}
                    </span>
                    <span class="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-600">
                        ${escapeChampionsHtml(seasonLabel)}
                    </span>
                </div>
                <button type="button" onclick="closeDetailModal()" aria-label="閉じる"
                    class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div class="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
                <div class="w-24 h-24 rounded-2xl bg-white border border-slate-200 flex items-center justify-center p-2 flex-shrink-0">
                    <img src="${escapeChampionsHtml(resolved.imageUrl)}"
                         alt="${escapeChampionsHtml(resolved.displayName)}"
                         onerror="handlePokemonImageError(this, ${resolved.imageId || 0}, ${resolved.baseId || 0})"
                         class="w-full h-full object-contain">
                </div>
                <div class="flex-grow text-center sm:text-left min-w-0 w-full">
                    <h3 class="text-xl font-black text-slate-800">${escapeChampionsHtml(resolved.displayName)}</h3>
                    <p class="text-xs font-semibold text-slate-400">${escapeChampionsHtml(resolved.englishName)}</p>
                    <div class="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap mt-2">
                        ${typeBadgesHtml}
                        ${resolved.formLabel ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700">${escapeChampionsHtml(resolved.formLabel)}</span>` : ''}
                        ${p ? `<span class="px-2 py-0.5 rounded text-[10px] font-black bg-red-50 text-red-600 border border-red-200">種族値合計 ${p.total}</span>` : ''}
                    </div>
                    ${audioControlsHtml}
                    <div class="grid grid-cols-2 gap-2 mt-2">
                        <button type="button" onclick="closeDetailModal(); setChampionsToCalc('atk', '${safeShowdownId}', '${escapeChampionsHtml(entry.name)}')"
                            class="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer transition-colors">
                            <i class="fa-solid fa-sword mr-1"></i>攻撃側にセット
                        </button>
                        <button type="button" onclick="closeDetailModal(); setChampionsToCalc('def', '${safeShowdownId}', '${escapeChampionsHtml(entry.name)}')"
                            class="py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer transition-colors">
                            <i class="fa-solid fa-shield mr-1"></i>防御側にセット
                        </button>
                    </div>
                </div>
            </div>

            <!-- モーダル内 シングル / ダブルス切替 -->
            <div class="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button type="button" onclick="switchChampionsModalFormat('${safeShowdownId}', 'Singles')"
                    class="flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${modalFormat === 'Singles' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
                    シングルデータ
                </button>
                <button type="button" onclick="switchChampionsModalFormat('${safeShowdownId}', 'Doubles')"
                    class="flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${modalFormat === 'Doubles' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
                    ダブルスデータ
                </button>
            </div>

            <div id="champions-battle-detail-body" class="flex flex-col gap-3">
                <div class="py-8 text-center text-indigo-600 text-xs font-bold flex items-center justify-center gap-2">
                    <i class="fa-solid fa-circle-notch fa-spin text-base"></i>
                    <span>採用技・持ち物・特性・配分データを取得中...</span>
                </div>
            </div>

            <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-2 text-[11px] text-slate-400">
                <span id="champions-modal-meta-date"></span>
                <span>
                    Battle data provided by
                    <a href="https://championsbattledata.com/" target="_blank" rel="noopener noreferrer"
                        class="underline font-bold text-indigo-600 hover:text-indigo-800">Pokémon Champions Battle Data</a>
                </span>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        modal.querySelector('#modal-content').classList.remove('scale-95');
    }, 10);

    try {
        const battleData = await fetchChampionsBattleData(modalFormat, showdownId, modalSeason);
        if (token !== _activeChampionsModalToken) return;

        const bodyEl = document.getElementById('champions-battle-detail-body');
        const dateEl = document.getElementById('champions-modal-meta-date');
        if (!bodyEl) return;

        if (dateEl) {
            if (battleData?.date) {
                dateEl.textContent = `集計日: ${battleData.date}`;
            } else if (rankingsCache?.data?.generatedAt) {
                dateEl.textContent = `最終更新: ${formatChampionsTimestamp(rankingsCache.data.generatedAt)}`;
            }
        }

        const grouped = {};
        for (const row of (battleData?.rows || [])) {
            const cat = row.category || 'other';
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(row);
        }

        const sectionsHtml = CHAMPIONS_CATEGORY_CONFIG
            .map(cfg => renderChampionsBattleCategorySection(cfg, grouped[cfg.key] || []))
            .join('');

        bodyEl.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${sectionsHtml}</div>`;
        resolveMissingChampionsTermsInBackground(battleData?.rows || [], token, grouped);
    } catch (err) {
        if (token !== _activeChampionsModalToken) return;
        const bodyEl = document.getElementById('champions-battle-detail-body');
        if (bodyEl) {
            bodyEl.innerHTML = `
                <div class="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-center text-rose-700 text-xs font-medium">
                    バトル詳細データの取得に失敗しました (${escapeChampionsHtml(err.message || '通信エラー')})。
                </div>
            `;
        }
    }
}
