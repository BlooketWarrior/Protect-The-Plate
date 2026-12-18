const SFX_MUTE_KEY = 'ptp_sfx_muted_v1';
    const CHEER_MP3_URL = 'https://cdn.jsdelivr.net/gh/BlooketWarrior/Protect-The-Plate@ea519f900b7f38ecfa8dd318408f54b525db4ee1/vishiv-crowd-cheering-in-stadium-435357.mp3';
    const BOO_MP3_URL = 'https://cdn.jsdelivr.net/gh/BlooketWarrior/Protect-The-Plate@ea519f900b7f38ecfa8dd318408f54b525db4ee1/freesound_community-crowd-large-outrage-then-booing-reaction-hockey-game-2011-25915.mp3';
    const CHEER_START_SEC = 24, CHEER_END_SEC = 30, BOO_START_SEC = 17, BOO_END_SEC = 20;
    let sfxMuted = localStorage.getItem(SFX_MUTE_KEY) === 'true';
    let audioCtx = null, noiseBuffer = null, cheerAudioEl = null, booAudioEl = null;
    let cheerStopHandler = null, booStopHandler = null, sfxSourceMode = 'SYNTH', sfxTestToggle = false;
    function attachClipWindow(audioEl, startSec, endSec, storeRef) {
      if (storeRef.handler) audioEl.removeEventListener('timeupdate', storeRef.handler);
      storeRef.handler = () => { if (audioEl.currentTime >= endSec) { audioEl.pause(); audioEl.currentTime = startSec; } };
      audioEl.addEventListener('timeupdate', storeRef.handler);
    }
    function initExternalAudioIfConfigured() {
      if (CHEER_MP3_URL && !cheerAudioEl) { cheerAudioEl = new Audio(CHEER_MP3_URL); cheerAudioEl.preload = 'auto'; cheerAudioEl.crossOrigin = 'anonymous'; cheerAudioEl.addEventListener('canplaythrough', () => { sfxSourceMode = 'MP3'; updateSfxButton(); }, { once: true }); }
      if (BOO_MP3_URL && !booAudioEl) { booAudioEl = new Audio(BOO_MP3_URL); booAudioEl.preload = 'auto'; booAudioEl.crossOrigin = 'anonymous'; }
    }
    function ensureAudioContext() {
      if (sfxMuted) return null;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      if (!noiseBuffer) { const len = audioCtx.sampleRate * 2.5; noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate); const data = noiseBuffer.getChannelData(0); for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1; }
      return audioCtx;
    }
    function updateSfxButton() { const btn = document.getElementById('sfxToggleBtn'); if (!btn) return; btn.textContent = sfxMuted ? 'SFX: OFF' : `SFX: ON (${sfxSourceMode})`; btn.classList.toggle('muted', sfxMuted); }
    function toggleSfxMute() { sfxMuted = !sfxMuted; localStorage.setItem(SFX_MUTE_KEY, String(sfxMuted)); updateSfxButton(); if (!sfxMuted) { initExternalAudioIfConfigured(); ensureAudioContext(); playCrowdCheerSfx(); } }
    function playFallbackCheer() { const ctxAudio = ensureAudioContext(); if (!ctxAudio || !noiseBuffer) return; const now = ctxAudio.currentTime; const roar = ctxAudio.createBufferSource(); roar.buffer = noiseBuffer; const roarFilter = ctxAudio.createBiquadFilter(); roarFilter.type = 'bandpass'; roarFilter.frequency.setValueAtTime(900, now); roarFilter.frequency.exponentialRampToValueAtTime(1950, now + 0.35); roarFilter.Q.value = 0.65; const roarGain = ctxAudio.createGain(); roarGain.gain.setValueAtTime(0.01, now); roarGain.gain.linearRampToValueAtTime(0.55, now + 0.14); roarGain.gain.exponentialRampToValueAtTime(0.005, now + 1.6); roar.connect(roarFilter); roarFilter.connect(roarGain); roarGain.connect(ctxAudio.destination); roar.start(now); roar.stop(now + 1.65); }
    function playFallbackBoo() { const ctxAudio = ensureAudioContext(); if (!ctxAudio || !noiseBuffer) return; const now = ctxAudio.currentTime; const boo = ctxAudio.createBufferSource(); boo.buffer = noiseBuffer; const booFilter = ctxAudio.createBiquadFilter(); booFilter.type = 'bandpass'; booFilter.frequency.setValueAtTime(360, now); booFilter.frequency.linearRampToValueAtTime(240, now + 1.35); booFilter.Q.value = 2.1; const booGain = ctxAudio.createGain(); booGain.gain.setValueAtTime(0.32, now); booGain.gain.linearRampToValueAtTime(0.62, now + 0.25); booGain.gain.exponentialRampToValueAtTime(0.005, now + 1.65); boo.connect(booFilter); booFilter.connect(booGain); booGain.connect(ctxAudio.destination); boo.start(now); boo.stop(now + 1.7); }
    function playClipWindow(audioEl, startSec, endSec, storeRef, fallbackFn) {
      initExternalAudioIfConfigured(); if (!audioEl) { fallbackFn(); return; }
      try {
        if (booAudioEl && booAudioEl !== audioEl) booAudioEl.pause();
        if (cheerAudioEl && cheerAudioEl !== audioEl) cheerAudioEl.pause();
        audioEl.pause(); attachClipWindow(audioEl, startSec, endSec, storeRef);
        const seekAndPlay = () => { const maxSeek = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? Math.min(startSec, Math.max(0, audioEl.duration - 0.5)) : startSec; audioEl.currentTime = maxSeek; audioEl.volume = 0.92; const p = audioEl.play(); if (p && typeof p.catch === 'function') p.catch(() => fallbackFn()); };
        if (audioEl.readyState >= 1) seekAndPlay(); else audioEl.addEventListener('loadedmetadata', seekAndPlay, { once: true });
      } catch { fallbackFn(); }
    }
    function playCrowdCheerSfx() { if (!sfxMuted) playClipWindow(cheerAudioEl, CHEER_START_SEC, CHEER_END_SEC, { get handler() { return cheerStopHandler; }, set handler(v) { cheerStopHandler = v; } }, playFallbackCheer); }
    function playCrowdBooSfx() { if (!sfxMuted) playClipWindow(booAudioEl, BOO_START_SEC, BOO_END_SEC, { get handler() { return booStopHandler; }, set handler(v) { booStopHandler = v; } }, playFallbackBoo); }
    function testCrowdSfx() { if (sfxMuted) { sfxMuted = false; localStorage.setItem(SFX_MUTE_KEY, 'false'); updateSfxButton(); } sfxTestToggle = !sfxTestToggle; if (sfxTestToggle) { playCrowdCheerSfx(); promptText.textContent = 'Testing crowd CHEER (0:24 - 0:30)...'; } else { playCrowdBooSfx(); promptText.textContent = 'Testing crowd BOO (0:17 - 0:20)...'; } }

    const GOOGLE_CLIENT_ID = "281461594707-shb4iadtbtev48ue1bo2ltbv7bpk9um4.apps.googleusercontent.com";
    const FIREBASE_DB_URL = "https://protect-the-plate-ca932-default-rtdb.firebaseio.com";
    const FIRST_DAILY_YEAR = 2027, FIRST_DAILY_MONTH = 0, FIRST_DAILY_DATE_STR = '2027-01-01';
    const TOTAL_PLAYS = 10, CALL_TIME_LIMIT_MS = 10000;
    const AUTH_STORAGE_KEY = 'ptp_google_user_v3', STATS_STORAGE_KEY = 'ptp_umpire_stats_v1';

    function getSanitizedEmailKey(email) {
      return String(email || '').trim().toLowerCase().replace(/[.#$\[\]]/g, '_');
    }
    function getUserCloudKey(user) {
      const rawId = (user && (user.sub || user.email)) ? String(user.sub || user.email).toLowerCase() : "";
      return rawId.replace(/[.#$\[\]]/g, "_");
    }
    function mergeStatsObjects(localObj, cloudObj) {
      if (!cloudObj || typeof cloudObj !== "object") return localObj;
      const mergedDailySeconds = { ...(cloudObj.dailySeconds || {}) };
      for (const [dayKey, secVal] of Object.entries(localObj.dailySeconds || {})) mergedDailySeconds[dayKey] = Math.max(mergedDailySeconds[dayKey] || 0, Number(secVal) || 0);
      const mergedBySection = {};
      ["PITCHING", "SAFE_OUT", "FAIR_FOUL"].forEach(sec => {
        const lSec = (localObj.bySection && localObj.bySection[sec]) || { calls: 0, correct: 0 };
        const cSec = (cloudObj.bySection && cloudObj.bySection[sec]) || { calls: 0, correct: 0 };
        mergedBySection[sec] = { calls: Math.max(Number(lSec.calls) || 0, Number(cSec.calls) || 0), correct: Math.max(Number(lSec.correct) || 0, Number(cSec.correct) || 0) };
      });
      const seen = new Set();
      const mergedHistory = [...(localObj.pitchHistory || []), ...(cloudObj.pitchHistory || [])].filter(item => item && item.id && !seen.has(item.id) && seen.add(item.id)).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 300);
      const mergedDailyZonesByYear = { ...(cloudObj.dailyZonesByYear || {}) };
      for (const [yr, arr] of Object.entries(localObj.dailyZonesByYear || {})) {
        const cArr = Array.isArray(mergedDailyZonesByYear[yr]) ? mergedDailyZonesByYear[yr] : [];
        const lArr = Array.isArray(arr) ? arr : [];
        const s = new Set();
        mergedDailyZonesByYear[yr] = [...lArr, ...cArr].filter(p => p && p.id && !s.has(p.id) && s.add(p.id)).slice(-300);
      }
      const seenFree = new Set();
      const mergedFreeZones = [...(localObj.freeZonePitches || []), ...(cloudObj.freeZonePitches || [])].filter(p => p && p.id && !seenFree.has(p.id) && seenFree.add(p.id)).slice(-300);
      return {
        freePitches: Math.max(Number(localObj.freePitches) || 0, Number(cloudObj.freePitches) || 0),
        dailyPitches: Math.max(Number(localObj.dailyPitches) || 0, Number(cloudObj.dailyPitches) || 0),
        totalCalls: Math.max(Number(localObj.totalCalls) || 0, Number(cloudObj.totalCalls) || 0),
        correctCalls: Math.max(Number(localObj.correctCalls) || 0, Number(cloudObj.correctCalls) || 0),
        wrongCalls: Math.max(Number(localObj.wrongCalls) || 0, Number(cloudObj.wrongCalls) || 0),
        bestStreak: Math.max(Number(localObj.bestStreak) || 0, Number(cloudObj.bestStreak) || 0),
        currentStreak: Number(cloudObj.currentStreak) || Number(localObj.currentStreak) || 0,
        totalSecondsPlayed: Math.max(Number(localObj.totalSecondsPlayed) || 0, Number(cloudObj.totalSecondsPlayed) || 0),
        dailySeconds: mergedDailySeconds, bySection: mergedBySection, pitchHistory: mergedHistory,
        freeZonePitches: mergedFreeZones, dailyZonesByYear: mergedDailyZonesByYear
      };
    }
    async function pushStatsToCloud() {
      if (!FIREBASE_DB_URL || !googleUser || !googleUser.email) return;
      const base = FIREBASE_DB_URL.replace(/\/+$/, "");
      const payload = JSON.stringify({ ...statsData, updatedAt: Date.now(), email: googleUser.email });
      const key = getUserCloudKey(googleUser);
      const emailKey = getSanitizedEmailKey(googleUser.email);
      const writes = [];
      if (key) writes.push(fetch(`${base}/ptp_users/${encodeURIComponent(key)}/stats.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: payload }).catch(() => {}));
      if (emailKey) writes.push(fetch(`${base}/ptp_users_by_email/${encodeURIComponent(emailKey)}/stats.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: payload }).catch(() => {}));
      await Promise.all(writes);
    }
    async function pullAndMergeCloudStats() {
      if (!FIREBASE_DB_URL || !googleUser || !googleUser.email) return;
      const base = FIREBASE_DB_URL.replace(/\/+$/, "");
      const key = getUserCloudKey(googleUser);
      const emailKey = getSanitizedEmailKey(googleUser.email);
      try {
        let cloudStats = null;
        if (emailKey) {
          const r1 = await fetch(`${base}/ptp_users_by_email/${encodeURIComponent(emailKey)}/stats.json`);
          if (r1.ok) cloudStats = await r1.json();
        }
        if (!cloudStats && key) {
          const r2 = await fetch(`${base}/ptp_users/${encodeURIComponent(key)}/stats.json`);
          if (r2.ok) cloudStats = await r2.json();
        }
        if (cloudStats) { statsData = mergeStatsObjects(statsData, cloudStats); localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(statsData)); renderStatsView(); renderMiniConsistencyVisual(); }
        await pushStatsToCloud();
      } catch {}
    }
    function collectLocalDailySummary() {
      const entries = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('ptp_daily_v10_')) continue;
        try {
          const d = JSON.parse(localStorage.getItem(k));
          if (!d || !d.dateStr) continue;
          const arr = Array.isArray(d.results) ? d.results : [];
          entries[`${d.dateStr}_${d.section}_${d.mode}`] = {
            dateStr: d.dateStr, section: d.section, mode: d.mode,
            answered: arr.length, total: TOTAL_PLAYS, correct: arr.filter(Boolean).length,
            completed: Boolean(d.completed || arr.length >= TOTAL_PLAYS), updatedAt: d.updatedAt || Date.now()
          };
        } catch {}
      }
      return entries;
    }
    async function pushDailySyncToCloud() {
      if (!FIREBASE_DB_URL) return;
      const payload = { firstDailyDate: FIRST_DAILY_DATE_STR, todayDate: getRealTodayDateStr(), updatedAt: Date.now(), entries: collectLocalDailySummary() };
      try { await fetch(`${FIREBASE_DB_URL.replace(/\/+$/, '')}/ptp_daily_sync.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); } catch {}
    }

    const canvas = document.getElementById('fieldCanvas'), ctx = canvas.getContext('2d');
    const zoneCanvas = document.getElementById('zonePlotCanvas'), zctx = zoneCanvas.getContext('2d');
    const statsFreeZoneCanvas = document.getElementById('statsFreeZoneCanvas'), fzctx = statsFreeZoneCanvas.getContext('2d');
    const statsDailyZoneCanvas = document.getElementById('statsDailyZoneCanvas'), dzctx = statsDailyZoneCanvas.getContext('2d');
    const headerBackBtn = document.getElementById('headerBackBtn'), headerAuthChip = document.getElementById('headerAuthChip');
    const headerAuthAvatar = document.getElementById('headerAuthAvatar'), headerAuthText = document.getElementById('headerAuthText');
    const sessionBadge = document.getElementById('sessionBadge'), hudAccTag = document.getElementById('hudAccTag'), hudStreakTag = document.getElementById('hudStreakTag');
    const timerBadge = document.getElementById('timerBadge'), timerBarFill = document.getElementById('timerBarFill'), circlesRow = document.getElementById('circlesRow');
    const resultBanner = document.getElementById('resultBanner'), playInfoEl = document.getElementById('playInfo'), promptText = document.getElementById('promptText');
    const leftCallBtn = document.getElementById('leftCallBtn'), rightCallBtn = document.getElementById('rightCallBtn'), nextBtn = document.getElementById('nextBtn');
    const endScreen = document.getElementById('endScreen'), replayZoneBtn = document.getElementById('replayZoneBtn'), miniCardLabel = document.getElementById('miniCardLabel');
    const ZONE = { left: 335, right: 465, top: 290, bottom: 435 }, BALL_RADIUS = 12.5;
    const DIAMOND = { home: { x: 400, y: 525 }, first: { x: 615, y: 390 }, second: { x: 400, y: 270 }, third: { x: 185, y: 390 }, mound: { x: 400, y: 395 } };
    const FOUL_POLES = { left: { x: 56, y: 292, topY: 102 }, right: { x: 744, y: 292, topY: 102 } };
    const PITCH_TYPES = [
      { name: "4-Seam Fastball", mph: [94, 99], breakX: 0, breakY: -6 },
      { name: "12-6 Curveball", mph: [78, 83], breakX: 6, breakY: 46 },
      { name: "Slider", mph: [85, 90], breakX: 40, breakY: 16 },
      { name: "Changeup", mph: [82, 86], breakX: -22, breakY: 24 },
      { name: "Cutter", mph: [89, 93], breakX: 24, breakY: 5 },
      { name: "Sinker", mph: [91, 95], breakX: -28, breakY: 20 }
    ];
    const SECTION_LABELS = { PITCHING: "BALLS & STRIKES", SAFE_OUT: "SAFE OR OUT", FAIR_FOUL: "FAIR OR FOUL" };
    const DIFFICULTY_DESC = {
      PITCHING: { EASY: "Strike zone stays visible the whole time.", MEDIUM: "Zone fades into a faint outline on delivery.", HARD: "Zone flashes briefly, then disappears until wrong call.", CHALLENGE: "No strike zone shown unless your call is wrong." },
      SAFE_OUT: { EASY: "Clear runner & throw cues on single, double & triple plays.", MEDIUM: "Timing cues fade before the final throw reaches the bag.", HARD: "Fast infield relays—judge runner vs. throw at full speed.", CHALLENGE: "Tightest bang-bang plays on 1B, 2B & 3B with zero hints." },
      FAIR_FOUL: { EASY: "Foul lines shown from home plate to both foul poles.", MEDIUM: "Foul lines shown from home plate to both foul poles.", HARD: "Foul lines hidden—only shown if you get the call wrong.", CHALLENGE: "Foul lines hidden—only shown if you get the call wrong." }
    };
    let currentView = 'MENU', gameType = 'FREE', section = 'PITCHING', calSection = 'PITCHING', statsSection = 'PITCHING', difficulty = 'EASY';
    let selectedDailyDateStr = FIRST_DAILY_DATE_STR, calViewYear = 2027, calViewMonth = 0;
    let currentPlayIndex = 0, results = [], sessionPitches = [], playDeck = [];
    let gameState = 'IDLE', currentPlay = null, animProgress = 0, lastCallCorrect = false;
    let animFrameId = null, zoneAnimFrameId = null, statsZoneAnimId = null, selectedPitchForPlot = null;
    let countdownIntervalId = null, countdownDeadline = 0;
    let googleUser = loadGoogleUser(), statsData = loadStatsData(), activePlayTickStart = null, gsiInitialized = false;

    function getCurrentSeasonYear() { return String(new Date().getFullYear()); }
    function isYearEndPhotoWindow() { const now = new Date(); return now.getMonth() === 11 && now.getDate() >= 26; }
    function getDailyZonePitchesForYear(yr) { const byYr = statsData.dailyZonesByYear || {}; return Array.isArray(byYr[yr]) ? byYr[yr] : []; }
    function decodeJwtPayload(token) { const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=')).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''))); }
    function handleCredentialResponse(r) { if (!r || !r.credential) return; try { const u = decodeJwtPayload(r.credential); if (u.email) saveGoogleUser({ sub: u.sub || '', name: u.name || u.email, email: u.email, picture: u.picture || '' }); } catch {} }
    function initGoogleIdentityButton() { const el = document.getElementById('g_id_signin'); if (!el) return; if (window.google?.accounts?.id) { if (!gsiInitialized) { google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCredentialResponse }); gsiInitialized = true; } el.innerHTML = ''; google.accounts.id.renderButton(el, { theme: 'outline', size: 'large' }); if (!googleUser) google.accounts.id.prompt(); } }
    function loadGoogleUser() { try { const p = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)); if (!p?.email || p.email.toLowerCase() === 'umpire@gmail.com') { localStorage.removeItem(AUTH_STORAGE_KEY); return null; } return p; } catch { return null; } }
    function saveGoogleUser(u) { if (u?.email) { localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(u)); googleUser = u; } else { localStorage.removeItem(AUTH_STORAGE_KEY); googleUser = null; } syncAuthUI(); pullAndMergeCloudStats(); }
    function loadStatsData() { const fallback = { freePitches: 0, dailyPitches: 0, totalCalls: 0, correctCalls: 0, wrongCalls: 0, bestStreak: 0, currentStreak: 0, totalSecondsPlayed: 0, dailySeconds: {}, bySection: { PITCHING: { calls: 0, correct: 0 }, SAFE_OUT: { calls: 0, correct: 0 }, FAIR_FOUL: { calls: 0, correct: 0 } }, pitchHistory: [], freeZonePitches: [], dailyZonesByYear: {} }; try { const p = JSON.parse(localStorage.getItem(STATS_STORAGE_KEY)); if (!p) return fallback; return { ...fallback, ...p, dailySeconds: p.dailySeconds || {}, bySection: { PITCHING: { calls: 0, correct: 0, ...(p.bySection?.PITCHING || {}) }, SAFE_OUT: { calls: 0, correct: 0, ...(p.bySection?.SAFE_OUT || {}) }, FAIR_FOUL: { calls: 0, correct: 0, ...(p.bySection?.FAIR_FOUL || {}) } }, pitchHistory: Array.isArray(p.pitchHistory) ? p.pitchHistory : [], freeZonePitches: Array.isArray(p.freeZonePitches) ? p.freeZonePitches : [], dailyZonesByYear: p.dailyZonesByYear && typeof p.dailyZonesByYear === 'object' ? p.dailyZonesByYear : {} }; } catch { return fallback; } }
    function persistStats() { localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(statsData)); pushStatsToCloud(); }
    function recordPlayTimeSeconds(sec) { if (!sec || sec <= 0) return; const k = getRealTodayDateStr(); statsData.totalSecondsPlayed += Math.min(30, sec); statsData.dailySeconds[k] = (statsData.dailySeconds[k] || 0) + Math.min(30, sec); persistStats(); }
    function recordPitchAttempt(modeType, secKey, wasCorrect, entry) {
      if (modeType === 'FREE') statsData.freePitches += 1; else statsData.dailyPitches += 1;
      statsData.totalCalls += 1;
      if (wasCorrect) { statsData.correctCalls += 1; statsData.currentStreak += 1; statsData.bestStreak = Math.max(statsData.bestStreak, statsData.currentStreak); }
      else { statsData.wrongCalls += 1; statsData.currentStreak = 0; }
      if (statsData.bySection[secKey]) { statsData.bySection[secKey].calls += 1; if (wasCorrect) statsData.bySection[secKey].correct += 1; }
      if (secKey === 'PITCHING' && typeof entry.endX === 'number') {
        if (modeType === 'FREE') { statsData.freeZonePitches.push(entry); statsData.freeZonePitches = statsData.freeZonePitches.slice(-300); }
        else { const yr = String((selectedDailyDateStr || getRealTodayDateStr()).slice(0, 4)); if (!statsData.dailyZonesByYear[yr]) statsData.dailyZonesByYear[yr] = []; statsData.dailyZonesByYear[yr].push(entry); statsData.dailyZonesByYear[yr] = statsData.dailyZonesByYear[yr].slice(-300); }
      }
      statsData.pitchHistory.unshift(entry); statsData.pitchHistory = statsData.pitchHistory.slice(0, 300);
      persistStats(); updateHudTags();
    }
    function updateHudTags() { const acc = statsData.totalCalls > 0 ? Math.round((statsData.correctCalls / statsData.totalCalls) * 100) : 0; hudAccTag.textContent = `ACC: ${acc}%`; hudStreakTag.textContent = `STREAK: ${statsData.currentStreak}`; }
    function formatDuration(s) { const n = Math.max(0, Math.floor(s)), h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), sec = n % 60; return h > 0 ? `${h}h ${m}m ${sec}s` : `${m}m ${sec}s`; }
    function syncAuthUI() {
      const lockBadge = document.getElementById('menuStatsLockBadge'), userAvatarEl = document.getElementById('statsUserAvatar'), userTextEl = document.getElementById('statsUserText');
      if (googleUser?.email) { headerAuthChip.style.display = 'inline-flex'; headerAuthText.textContent = googleUser.email; if (googleUser.picture) { headerAuthAvatar.src = googleUser.picture; headerAuthAvatar.style.display = 'block'; } if (userTextEl) userTextEl.textContent = `${googleUser.name} • ${googleUser.email}`; if (userAvatarEl && googleUser.picture) { userAvatarEl.src = googleUser.picture; userAvatarEl.style.display = 'block'; } if (lockBadge) lockBadge.textContent = '✓ UNLOCKED'; }
      else { headerAuthChip.style.display = 'none'; if (lockBadge) lockBadge.textContent = '🔒 GOOGLE LOGIN'; initGoogleIdentityButton(); }
      renderStatsView();
    }
    function signOutGoogle() { if (window.google?.accounts?.id) google.accounts.id.disableAutoSelect(); saveGoogleUser(null); initGoogleIdentityButton(); }
    function openStatsView() { syncAuthUI(); showView('STATS'); initGoogleIdentityButton(); pullAndMergeCloudStats(); }

    function drawZoneOnCanvas(targetCanvas, targetCtx, pitches, animState = null, opts = {}) {
      const w = targetCanvas.width, h = targetCanvas.height;
      targetCtx.clearRect(0, 0, w, h); targetCtx.fillStyle = '#050912'; targetCtx.fillRect(0, 0, w, h);
      const zL = w * 0.25, zR = w * 0.75, zT = h * 0.22, zB = h * 0.78, zw = zR - zL, zh = zB - zT;
      targetCtx.strokeStyle = 'rgba(148, 163, 184, 0.2)'; targetCtx.setLineDash([4, 4]); targetCtx.strokeRect(zL - 18, zT - 18, zw + 36, zh + 36); targetCtx.setLineDash([]);
      targetCtx.fillStyle = 'rgba(253, 224, 71, 0.08)'; targetCtx.fillRect(zL, zT, zw, zh);
      targetCtx.strokeStyle = '#fde047'; targetCtx.lineWidth = Math.max(2, w * 0.008); targetCtx.strokeRect(zL, zT, zw, zh);
      targetCtx.strokeStyle = 'rgba(253, 224, 71, 0.28)'; targetCtx.lineWidth = 1;
      for (let i = 1; i <= 2; i++) { targetCtx.beginPath(); targetCtx.moveTo(zL + (zw / 3) * i, zT); targetCtx.lineTo(zL + (zw / 3) * i, zB); targetCtx.stroke(); targetCtx.beginPath(); targetCtx.moveTo(zL, zT + (zh / 3) * i); targetCtx.lineTo(zR, zT + (zh / 3) * i); targetCtx.stroke(); }
      if (opts.watermark) { targetCtx.save(); targetCtx.fillStyle = 'rgba(253, 224, 71, 0.14)'; targetCtx.font = `900 ${Math.round(w * 0.075)}px Inter, sans-serif`; targetCtx.textAlign = 'center'; targetCtx.fillText(opts.watermark, w * 0.5, h * 0.93); targetCtx.restore(); }
      pitches.filter(p => p.section === 'PITCHING' && typeof p.endX === 'number').forEach((p, idx) => {
        const px = zL + ((p.endX - ZONE.left) / (ZONE.right - ZONE.left)) * zw, py = zT + ((p.endY - ZONE.top) / (ZONE.bottom - ZONE.top)) * zh;
        const sel = selectedPitchForPlot?.id === p.id, r = Math.max(5, w * 0.024);
        targetCtx.save(); targetCtx.beginPath(); targetCtx.arc(px, py, sel ? r + 2 : r, 0, Math.PI * 2); targetCtx.fillStyle = p.correct ? '#22c55e' : '#ef4444'; targetCtx.fill(); targetCtx.lineWidth = sel ? 2.5 : 1.4; targetCtx.strokeStyle = sel ? '#fde047' : '#ffffff'; targetCtx.stroke();
        if (w >= 240) { targetCtx.fillStyle = '#050912'; targetCtx.font = '900 8px Inter, sans-serif'; targetCtx.textAlign = 'center'; targetCtx.textBaseline = 'middle'; targetCtx.fillText(String(idx + 1), px, py + 0.5); }
        targetCtx.restore();
      });
      if (animState && typeof animState.endX === 'number') {
        const tx = zL + ((animState.endX - ZONE.left) / (ZONE.right - ZONE.left)) * zw, ty = zT + ((animState.endY - ZONE.top) / (ZONE.bottom - ZONE.top)) * zh;
        const sx = w * 0.5, sy = h * 0.05, t = animState.t, cx = sx + (tx - sx) * t, cy = sy + (ty - sy) * t, col = animState.correct ? '#22c55e' : '#ef4444';
        targetCtx.save(); targetCtx.strokeStyle = col; targetCtx.lineWidth = 3; targetCtx.beginPath(); targetCtx.moveTo(sx, sy); targetCtx.lineTo(cx, cy); targetCtx.stroke();
        if (t > 0.72) { targetCtx.beginPath(); targetCtx.arc(tx, ty, 13 + Math.sin(t * Math.PI * 4) * 3, 0, Math.PI * 2); targetCtx.stroke(); }
        targetCtx.beginPath(); targetCtx.arc(cx, cy, 6, 0, Math.PI * 2); targetCtx.fillStyle = '#ffffff'; targetCtx.fill(); targetCtx.stroke(); targetCtx.restore();
      }
    }
    function drawConsistencyGraph(targetCanvas, targetCtx, entries, animProgressRatio = 1, secLabel = '') {
      const w = targetCanvas.width, h = targetCanvas.height;
      targetCtx.clearRect(0, 0, w, h); targetCtx.fillStyle = '#050912'; targetCtx.fillRect(0, 0, w, h);
      const padL = w >= 240 ? 38 : 16, padR = w >= 240 ? 14 : 10, padT = w >= 240 ? 28 : 14, padB = w >= 240 ? 30 : 18;
      const plotW = Math.max(20, w - padL - padR), plotH = Math.max(20, h - padT - padB);
      targetCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)'; targetCtx.lineWidth = 1;
      [0, 0.5, 1].forEach(ratio => { const y = padT + plotH * (1 - ratio); targetCtx.beginPath(); targetCtx.moveTo(padL, y); targetCtx.lineTo(padL + plotW, y); targetCtx.stroke(); if (w >= 240) { targetCtx.fillStyle = '#94a3b8'; targetCtx.font = '800 10px Inter, sans-serif'; targetCtx.textAlign = 'right'; targetCtx.textBaseline = 'middle'; targetCtx.fillText(`${Math.round(ratio * 100)}%`, padL - 6, y); } });
      const list = entries.slice(-24);
      if (!list.length) { targetCtx.fillStyle = '#64748b'; targetCtx.font = `800 ${w >= 240 ? 14 : 10}px Inter, sans-serif`; targetCtx.textAlign = 'center'; targetCtx.textBaseline = 'middle'; targetCtx.fillText('No calls yet', w * 0.5, h * 0.5); return; }
      const visibleCount = Math.max(1, Math.ceil(list.length * animProgressRatio)), slice = list.slice(0, visibleCount), slotW = plotW / list.length, barW = Math.max(3, slotW * 0.58);
      slice.forEach((item, idx) => { const x = padL + idx * slotW + (slotW - barW) * 0.5, val = item.correct ? 1 : 0.22, bh = plotH * val, y = padT + plotH - bh; targetCtx.fillStyle = item.correct ? 'rgba(34, 197, 94, 0.55)' : 'rgba(239, 68, 68, 0.65)'; targetCtx.fillRect(x, y, barW, bh); });
      let cumCorrect = 0;
      const pts = slice.map((item, idx) => { if (item.correct) cumCorrect += 1; const acc = cumCorrect / (idx + 1); return { x: padL + idx * slotW + slotW * 0.5, y: padT + plotH * (1 - acc), acc }; });
      targetCtx.strokeStyle = '#38bdf8'; targetCtx.lineWidth = w >= 240 ? 3 : 2; targetCtx.beginPath();
      pts.forEach((pt, idx) => { if (idx === 0) targetCtx.moveTo(pt.x, pt.y); else targetCtx.lineTo(pt.x, pt.y); });
      targetCtx.stroke();
      pts.forEach(pt => { targetCtx.beginPath(); targetCtx.arc(pt.x, pt.y, w >= 240 ? 3.5 : 2, 0, Math.PI * 2); targetCtx.fillStyle = '#fde047'; targetCtx.fill(); });
      const latestAcc = Math.round(pts[pts.length - 1].acc * 100);
      if (w >= 240) { targetCtx.fillStyle = '#fde047'; targetCtx.font = '900 12px Inter, sans-serif'; targetCtx.textAlign = 'left'; targetCtx.textBaseline = 'top'; targetCtx.fillText(`${secLabel} Consistency: ${latestAcc}%`, padL, 8); targetCtx.fillStyle = '#94a3b8'; targetCtx.font = '800 10px Inter, sans-serif'; targetCtx.textAlign = 'center'; targetCtx.textBaseline = 'bottom'; targetCtx.fillText(`Last ${list.length} Calls (Bars = Outcome • Line = Rolling Acc)`, padL + plotW * 0.5, h - 6); }
    }
    function getHistoryForStats(modeType, secKey) { const seasonYear = getCurrentSeasonYear(); return (statsData.pitchHistory || []).filter(p => p.section === secKey && (p.gameType || 'FREE') === modeType && (modeType === 'FREE' || String(new Date(p.timestamp || 0).getFullYear()) === seasonYear)).slice().reverse(); }
    function selectStatsSection(sec) { statsSection = sec; document.querySelectorAll('.stats-section-tabs .section-pill-btn').forEach(b => b.classList.toggle('active', b.dataset.statsec === sec)); renderStatsVisuals(); }
    function renderStatsVisuals(animFreeRatio = 1, animDailyRatio = 1, animZoneFree = null, animZoneDaily = null) {
      const seasonYear = getCurrentSeasonYear(), freeTitleEl = document.getElementById('freeZoneTitle'), dailyTitleEl = document.getElementById('dailyZoneTitle'), freeBadgeEl = document.getElementById('freeZoneCountBadge'), dailyBadgeEl = document.getElementById('dailyZoneCountBadge'), freeLegendEl = document.getElementById('freeZoneLegend'), dailyLegendEl = document.getElementById('dailyZoneLegend'), freeNoteEl = document.getElementById('freeZoneNote'), dailyNoteEl = document.getElementById('dailyZoneSeasonNote'), dlBtn = document.getElementById('downloadDailyPhotoBtn');
      if (statsSection === 'PITCHING') {
        const freeList = statsData.freeZonePitches || [], dailyList = getDailyZonePitchesForYear(seasonYear);
        drawZoneOnCanvas(statsFreeZoneCanvas, fzctx, freeList, animZoneFree); drawZoneOnCanvas(statsDailyZoneCanvas, dzctx, dailyList, animZoneDaily);
        freeTitleEl.textContent = 'FREE PLAY ZONE'; dailyTitleEl.textContent = `DAILY ZONE (${seasonYear})`; freeBadgeEl.textContent = `${freeList.length} Pitches`; dailyBadgeEl.textContent = `${dailyList.length} Pitches`;
        document.getElementById('replayFreeZoneBtn').disabled = freeList.length === 0; document.getElementById('replayDailyZoneBtn').disabled = dailyList.length === 0;
        freeLegendEl.innerHTML = `<span><i class="zone-legend-dot" style="background:#22c55e;"></i>Right</span><span><i class="zone-legend-dot" style="background:#ef4444;"></i>Wrong</span>`; dailyLegendEl.innerHTML = freeLegendEl.innerHTML;
        freeNoteEl.textContent = 'All-time Free Play strike zone locations. Click any pitch below to animate entry.';
        const unlocked = isYearEndPhotoWindow();
        if (dlBtn) { dlBtn.style.display = 'inline-block'; dlBtn.textContent = unlocked ? `⬇ SAVE ${seasonYear} PHOTO` : '🔒 YEAR PHOTO'; dlBtn.classList.toggle('locked-photo', !unlocked); }
        dailyNoteEl.textContent = unlocked ? `Year-end archive unlocked! Download your ${seasonYear} Daily strike zone photo before 1/1 resets.` : `Refreshes every 1/1 to the beginning. Year-end photo unlocks Dec 26–31 (${seasonYear} season).`;
      } else {
        const label = SECTION_LABELS[statsSection], freeHist = getHistoryForStats('FREE', statsSection), dailyHist = getHistoryForStats('DAILY', statsSection);
        drawConsistencyGraph(statsFreeZoneCanvas, fzctx, freeHist, animFreeRatio, label); drawConsistencyGraph(statsDailyZoneCanvas, dzctx, dailyHist, animDailyRatio, label);
        freeTitleEl.textContent = `FREE PLAY • ${label}`; dailyTitleEl.textContent = `DAILY (${seasonYear}) • ${label}`; freeBadgeEl.textContent = `${freeHist.length} Calls`; dailyBadgeEl.textContent = `${dailyHist.length} Calls`;
        document.getElementById('replayFreeZoneBtn').disabled = freeHist.length === 0; document.getElementById('replayDailyZoneBtn').disabled = dailyHist.length === 0;
        const legendHtml = `<span><i class="zone-legend-dot" style="background:#38bdf8;"></i>Consistency</span><span><i class="zone-legend-dot" style="background:#22c55e;"></i>Right</span><span><i class="zone-legend-dot" style="background:#ef4444;"></i>Wrong</span>`;
        freeLegendEl.innerHTML = legendHtml; dailyLegendEl.innerHTML = legendHtml;
        freeNoteEl.textContent = `No strike zone needed—tracks ${label} call consistency across Free Play.`;
        if (dlBtn) dlBtn.style.display = 'none';
        dailyNoteEl.textContent = `No strike zone needed—tracks ${label} call consistency across ${seasonYear} Daily Challenges.`;
      }
    }
    function replayStatsVisual(modeType) { if (statsZoneAnimId) cancelAnimationFrame(statsZoneAnimId); if (statsSection === 'PITCHING') { const seasonYear = getCurrentSeasonYear(), list = modeType === 'FREE' ? (statsData.freeZonePitches || []) : getDailyZonePitchesForYear(seasonYear), last = list[list.length - 1]; if (!last) return; let t = 0; const step = () => { t = Math.min(1, t + 0.06); renderStatsVisuals(1, 1, modeType === 'FREE' ? { ...last, t } : null, modeType === 'DAILY' ? { ...last, t } : null); statsZoneAnimId = t < 1 ? requestAnimationFrame(step) : null; }; statsZoneAnimId = requestAnimationFrame(step); } else { let ratio = 0.05; const step = () => { ratio = Math.min(1, ratio + 0.07); renderStatsVisuals(modeType === 'FREE' ? ratio : 1, modeType === 'DAILY' ? ratio : 1); statsZoneAnimId = ratio < 1 ? requestAnimationFrame(step) : null; }; statsZoneAnimId = requestAnimationFrame(step); } }
    function downloadDailyYearPhoto() { const seasonYear = getCurrentSeasonYear(); if (!isYearEndPhotoWindow()) { alert(`Daily Year Photo unlocks at the end of the year (Dec 26–31). Every 1/1 the Daily strike zone plot refreshes to the beginning.`); return; } const dailyList = getDailyZonePitchesForYear(seasonYear), exportCanvas = document.createElement('canvas'); exportCanvas.width = 720; exportCanvas.height = 840; const ectx = exportCanvas.getContext('2d'); ectx.fillStyle = '#090d16'; ectx.fillRect(0, 0, 720, 840); ectx.fillStyle = '#fde047'; ectx.font = '900 34px Inter, sans-serif'; ectx.textAlign = 'center'; ectx.fillText(`PROTECT THE PLATE • ${seasonYear} DAILY ZONE`, 360, 62); const correctCount = dailyList.filter(p => p.correct).length, pct = dailyList.length ? Math.round((correctCount / dailyList.length) * 100) : 0; ectx.fillStyle = '#cbd5e1'; ectx.font = '800 20px Inter, sans-serif'; ectx.fillText(`${dailyList.length} Pitches • ${correctCount}/${dailyList.length} Right (${pct}%) • Resets 1/1`, 360, 100); const plotCanvas = document.createElement('canvas'); plotCanvas.width = 600; plotCanvas.height = 600; drawZoneOnCanvas(plotCanvas, plotCanvas.getContext('2d'), dailyList, null, { watermark: `${seasonYear} DAILY ARCHIVE` }); ectx.drawImage(plotCanvas, 60, 130); const link = document.createElement('a'); link.download = `protect-the-plate-daily-zone-${seasonYear}.png`; link.href = exportCanvas.toDataURL('image/png'); link.click(); }
    function renderStatsView() {
      const gate = document.getElementById('statsLoginGate'), dash = document.getElementById('statsDashboard'); if (!gate || !dash) return;
      if (!googleUser?.email) { gate.style.display = 'block'; dash.style.display = 'none'; return; }
      gate.style.display = 'none'; dash.style.display = 'block';
      const todayKey = getRealTodayDateStr(), todaySec = statsData.dailySeconds[todayKey] || 0, acc = statsData.totalCalls > 0 ? Math.round((statsData.correctCalls / statsData.totalCalls) * 100) : 0;
      document.getElementById('statFreePitches').textContent = statsData.freePitches; document.getElementById('statDailyPitches').textContent = statsData.dailyPitches;
      document.getElementById('statTotalTime').textContent = formatDuration(statsData.totalSecondsPlayed); document.getElementById('statTodayTime').textContent = `Today: ${formatDuration(todaySec)}`;
      document.getElementById('statAccuracy').textContent = `${acc}%`; document.getElementById('statCorrectCount').textContent = `${statsData.correctCalls} / ${statsData.totalCalls} Correct`;
      document.getElementById('statBestStreak').textContent = statsData.bestStreak; document.getElementById('statCurrentStreak').textContent = `Current: ${statsData.currentStreak}`; document.getElementById('statWrongCalls').textContent = statsData.wrongCalls;
      renderStatsVisuals();
      const timeListEl = document.getElementById('dailyTimeList'); timeListEl.innerHTML = ''; const dates = Object.keys(statsData.dailySeconds).sort().reverse();
      if (!dates.length) timeListEl.innerHTML = `<div class="daily-time-row"><span>${formatDisplayDate(todayKey)}</span><span>0m 0s</span></div>`;
      else dates.forEach(d => { const r = document.createElement('div'); r.className = 'daily-time-row'; r.innerHTML = `<span>${formatDisplayDate(d)}</span><span>${formatDuration(statsData.dailySeconds[d])}</span>`; timeListEl.appendChild(r); });
      const secListEl = document.getElementById('sectionBreakdownList'); secListEl.innerHTML = '';
      ['PITCHING', 'SAFE_OUT', 'FAIR_FOUL'].forEach(k => { const o = statsData.bySection[k] || { calls: 0, correct: 0 }, pct = o.calls ? Math.round((o.correct / o.calls) * 100) : 0; const item = document.createElement('div'); item.className = 'section-stat-item'; item.innerHTML = `<span>${SECTION_LABELS[k]}</span><span>${o.correct}/${o.calls} (${pct}%)</span>`; secListEl.appendChild(item); });
      const logEl = document.getElementById('statsPitchLog'); logEl.innerHTML = ''; const hist = (statsData.pitchHistory || []).slice(0, 25);
      if (!hist.length) logEl.innerHTML = `<div class="daily-time-row"><span>No calls recorded yet</span><span>—</span></div>`;
      else hist.forEach(item => { const r = document.createElement('div'); r.className = `pitch-log-item ${item.correct ? '' : 'wrong'}`; r.innerHTML = `<span>${item.correct ? '✓' : '✕'} [${item.gameType || 'FREE'}] ${item.label || item.actualAnswer}</span><span>Call: ${item.userCall} • Actual: ${item.actualAnswer}</span>`; r.onclick = () => { selectedPitchForPlot = item; selectStatsSection(item.section || 'PITCHING'); replayStatsVisual(item.gameType === 'DAILY' ? 'DAILY' : 'FREE'); }; logEl.appendChild(r); });
    }
    function renderMiniConsistencyVisual(animState = null) { if (section === 'PITCHING') { miniCardLabel.innerHTML = `ZONE • <span style="color:#22c55e;">✓</span>/<span style="color:#ef4444;">✕</span>`; zoneCanvas.width = 160; zoneCanvas.height = 160; drawZoneOnCanvas(zoneCanvas, zctx, sessionPitches, animState); } else { miniCardLabel.innerHTML = `CONSISTENCY • <span style="color:#38bdf8;">LINE</span>`; zoneCanvas.width = 200; zoneCanvas.height = 150; const ratio = animState && typeof animState.t === 'number' ? animState.t : 1; drawConsistencyGraph(zoneCanvas, zctx, sessionPitches, ratio, SECTION_LABELS[section]); } }
    function animatePitchIntoZone(entry) { if (zoneAnimFrameId) cancelAnimationFrame(zoneAnimFrameId); let t = 0; const step = () => { t = Math.min(1, t + 0.07); if (section === 'PITCHING') renderMiniConsistencyVisual(entry && typeof entry.endX === 'number' ? { ...entry, t } : null); else renderMiniConsistencyVisual({ t }); zoneAnimFrameId = t < 1 ? requestAnimationFrame(step) : null; }; zoneAnimFrameId = requestAnimationFrame(step); }
    function replayLastPitchIntoZone() { const target = selectedPitchForPlot || sessionPitches[sessionPitches.length - 1]; if (target || sessionPitches.length) animatePitchIntoZone(target); }
    function runLoadingScreen() { const screen = document.getElementById('loadingScreen'), fill = document.getElementById('loadingBarFill'), subtext = document.getElementById('loadingSubtext'), img = document.getElementById('loadingScreenImg'); let imgLoaded = img.complete, progress = 35; fill.style.width = progress + '%'; const finish = () => { fill.style.width = '100%'; subtext.textContent = 'READY TO PLAY!'; setTimeout(() => { screen.classList.add('hidden'); initGoogleIdentityButton(); pullAndMergeCloudStats(); pushDailySyncToCloud(); }, 220); }; const step = setInterval(() => { progress = Math.min(92, progress + 18); fill.style.width = progress + '%'; if (imgLoaded && progress >= 90) { clearInterval(step); finish(); } }, 140); img.addEventListener('load', () => { imgLoaded = true; if (progress >= 70) { clearInterval(step); finish(); } }); img.addEventListener('error', () => { imgLoaded = true; clearInterval(step); finish(); }); setTimeout(() => { clearInterval(step); finish(); }, 1500); }
    function formatDateKey(y, m, d) { return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
    function formatDisplayDate(s) { const [y, m, d] = s.split('-'); return `${m}/${d}/${y}`; }
    function getRealTodayDateStr() { const n = new Date(); return formatDateKey(n.getFullYear(), n.getMonth(), n.getDate()); }
    function isDateUnlocked(s) { return s >= FIRST_DAILY_DATE_STR && s <= getRealTodayDateStr(); }
    function getDailyStorageKey(s, sec, m) { return `ptp_daily_v10_${s}_${sec}_${m}`; }
    function getDailyRecord(s, sec, m) { try { return JSON.parse(localStorage.getItem(getDailyStorageKey(s, sec, m))); } catch { return null; } }
    function saveDailyProgress(s, sec, m, res) { localStorage.setItem(getDailyStorageKey(s, sec, m), JSON.stringify({ dateStr: s, section: sec, mode: m, results: res, completed: res.length >= TOTAL_PLAYS, updatedAt: Date.now() })); pushDailySyncToCloud(); }
    function findMostRecentInProgressDaily() { let latest = null; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith('ptp_daily_v10_')) { try { const d = JSON.parse(localStorage.getItem(k)); if (d && isDateUnlocked(d.dateStr) && !d.completed && Array.isArray(d.results) && d.results.length > 0 && d.results.length < TOTAL_PLAYS && (!latest || (d.updatedAt || 0) > (latest.updatedAt || 0))) latest = d; } catch {} } } return latest; }
    function refreshMenuResumeBanner() { const banner = document.getElementById('menuResumeBanner'), ip = findMostRecentInProgressDaily(); if (ip) { document.getElementById('menuResumeText').textContent = `${formatDisplayDate(ip.dateStr)} • ${SECTION_LABELS[ip.section] || ip.section} • ${ip.mode} (${ip.results.length}/10 Calls Made)`; document.getElementById('menuResumeBtn').onclick = () => startDailyChallenge(ip.dateStr, ip.section, ip.mode); banner.style.display = 'flex'; } else banner.style.display = 'none'; }
    function stopAllTimers() { if (activePlayTickStart) { recordPlayTimeSeconds((Date.now() - activePlayTickStart) / 1000); activePlayTickStart = null; } if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; } if (zoneAnimFrameId) { cancelAnimationFrame(zoneAnimFrameId); zoneAnimFrameId = null; } if (statsZoneAnimId) { cancelAnimationFrame(statsZoneAnimId); statsZoneAnimId = null; } if (countdownIntervalId) { clearInterval(countdownIntervalId); countdownIntervalId = null; } }
    function resetTimerDisplay() { timerBadge.textContent = '⏱ 10.0s'; timerBadge.classList.remove('urgent'); timerBarFill.style.width = '100%'; timerBarFill.classList.remove('urgent'); }
    function startCallCountdown() { if (countdownIntervalId) clearInterval(countdownIntervalId); countdownDeadline = Date.now() + CALL_TIME_LIMIT_MS; resetTimerDisplay(); countdownIntervalId = setInterval(() => { const rem = Math.max(0, countdownDeadline - Date.now()), sec = rem / 1000; timerBadge.textContent = `⏱ ${sec.toFixed(1)}s`; timerBarFill.style.width = `${(rem / CALL_TIME_LIMIT_MS) * 100}%`; if (sec <= 3.0) { timerBadge.classList.add('urgent'); timerBarFill.classList.add('urgent'); } if (rem <= 0) { clearInterval(countdownIntervalId); countdownIntervalId = null; if (gameState === 'WAITING_CALL') makeCall('TIMEOUT'); } }, 50); }
    function showView(v) { stopAllTimers(); currentView = v; document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active')); if (v === 'MENU') { document.getElementById('viewMenu').classList.add('active'); headerBackBtn.style.display = 'none'; refreshMenuResumeBanner(); syncAuthUI(); } else if (v === 'STATS') { document.getElementById('viewStats').classList.add('active'); headerBackBtn.style.display = 'block'; headerBackBtn.textContent = 'MAIN MENU'; renderStatsView(); initGoogleIdentityButton(); pullAndMergeCloudStats(); } else if (v === 'CALENDAR') { document.getElementById('viewCalendar').classList.add('active'); headerBackBtn.style.display = 'block'; headerBackBtn.textContent = 'MAIN MENU'; } else { document.getElementById('viewGame').classList.add('active'); headerBackBtn.style.display = 'block'; headerBackBtn.textContent = gameType === 'DAILY' ? 'CALENDAR' : 'MAIN MENU'; updateHudTags(); renderMiniConsistencyVisual(); } }
    function goBack() { stopAllTimers(); if (currentView === 'GAME' && gameType === 'DAILY') openDailyCalendar(section); else showView('MENU'); }
    function toggleFreePlayPanel() { document.getElementById('freePlayPanel').classList.toggle('open'); renderFreeDifficultyCards(); }
    function selectFreeSection(sec) { section = sec; document.querySelectorAll('#freePlayPanel .section-pill-btn').forEach(b => b.classList.toggle('active', b.dataset.sec === sec)); renderFreeDifficultyCards(); }
    function renderFreeDifficultyCards() { const grid = document.getElementById('freeDifficultyGrid'); grid.innerHTML = ''; [{ key: 'EASY', label: 'EASY', cls: 'bg-easy' }, { key: 'MEDIUM', label: 'MEDIUM', cls: 'bg-medium' }, { key: 'HARD', label: 'HARD', cls: 'bg-hard' }, { key: 'CHALLENGE', label: 'CHALLENGE', cls: 'bg-challenge' }].forEach(m => { const b = document.createElement('button'); b.className = `mode-choice-btn ${m.cls}`; b.innerHTML = `<span class="m-title">${m.label}</span><span class="m-desc">${DIFFICULTY_DESC[section][m.key]}</span>`; b.onclick = () => startFreePlay(section, m.key); grid.appendChild(b); }); }
    function openDailyCalendar(pre = null) { if (pre) calSection = pre; document.querySelectorAll('.cal-section-tabs .section-pill-btn').forEach(b => b.classList.toggle('active', b.dataset.calsec === calSection)); const [y, m] = selectedDailyDateStr.split('-').map(Number); calViewYear = Math.max(FIRST_DAILY_YEAR, y); calViewMonth = (calViewYear === FIRST_DAILY_YEAR) ? Math.max(FIRST_DAILY_MONTH, m - 1) : (m - 1); renderCalendar(); renderSelectedDayModes(); showView('CALENDAR'); }
    function selectCalendarSection(sec) { calSection = sec; document.querySelectorAll('.cal-section-tabs .section-pill-btn').forEach(b => b.classList.toggle('active', b.dataset.calsec === sec)); renderCalendar(); renderSelectedDayModes(); }
    function changeMonth(delta) { let nm = calViewMonth + delta, ny = calViewYear; if (nm < 0) { nm = 11; ny--; } else if (nm > 11) { nm = 0; ny++; } if (ny < FIRST_DAILY_YEAR || (ny === FIRST_DAILY_YEAR && nm < FIRST_DAILY_MONTH)) return; calViewYear = ny; calViewMonth = nm; renderCalendar(); }
    function renderCalendar() { const names = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"]; document.getElementById('calMonthTitle').textContent = `${names[calViewMonth]} ${calViewYear}`; document.getElementById('prevMonthBtn').disabled = (calViewYear === FIRST_DAILY_YEAR && calViewMonth === FIRST_DAILY_MONTH); const grid = document.getElementById('calGrid'); grid.innerHTML = ''; const first = new Date(calViewYear, calViewMonth, 1).getDay(), days = new Date(calViewYear, calViewMonth + 1, 0).getDate(), today = getRealTodayDateStr(); for (let i = 0; i < first; i++) { const e = document.createElement('div'); e.className = 'cal-day empty'; grid.appendChild(e); } const modes = ['EASY', 'MEDIUM', 'HARD', 'CHALLENGE']; for (let d = 1; d <= days; d++) { const ds = formatDateKey(calViewYear, calViewMonth, d), un = isDateUnlocked(ds), c = document.createElement('div'); c.className = 'cal-day'; if (!un) c.classList.add('disabled'); if (ds === selectedDailyDateStr) c.classList.add('selected'); if (ds === today) c.classList.add('today-ring'); c.innerHTML = `<span>${d}</span>`; if (un) { const dw = document.createElement('div'); dw.className = 'cal-day-dots'; modes.forEach(m => { const rec = getDailyRecord(ds, calSection, m); if (rec?.results?.length) { const dot = document.createElement('div'); dot.className = rec.completed ? 'cal-dot' : 'cal-dot in-progress'; dw.appendChild(dot); } }); if (dw.children.length) c.appendChild(dw); } c.onclick = () => { selectedDailyDateStr = ds; renderCalendar(); renderSelectedDayModes(); }; grid.appendChild(c); } }
    function renderSelectedDayModes() { const disp = formatDisplayDate(selectedDailyDateStr); document.getElementById('selectedDayTitle').textContent = `${SECTION_LABELS[calSection]} • ${disp}`; const con = document.getElementById('dailyModesContainer'); con.innerHTML = ''; if (!isDateUnlocked(selectedDailyDateStr)) { con.innerHTML = `<div class="locked-day-notice">🔒 Locked until ${disp}. Daily Challenges start 01/01/2027 and unlock on each day as it arrives.</div>`; return; } const grid = document.createElement('div'); grid.className = 'daily-modes-grid'; [{ key: 'EASY', label: 'EASY', cls: 'bg-easy' }, { key: 'MEDIUM', label: 'MEDIUM', cls: 'bg-medium' }, { key: 'HARD', label: 'HARD', cls: 'bg-hard' }, { key: 'CHALLENGE', label: 'CHALLENGE', cls: 'bg-challenge' }].forEach(m => { const rec = getDailyRecord(selectedDailyDateStr, calSection, m.key); let st = 'PLAY ▶', res = false; if (rec?.results) { if (rec.completed || rec.results.length >= TOTAL_PLAYS) st = `✓ ${rec.results.filter(Boolean).length}/10`; else if (rec.results.length > 0) { st = `RESUME ACTIVITY (${rec.results.length}/10) ▶`; res = true; } } const b = document.createElement('button'); b.className = `daily-mode-card ${m.cls}`; b.innerHTML = `<span class="dm-name">${m.label}</span><span class="dm-status ${res ? 'resume-pill' : ''}">${st}</span>`; b.onclick = () => startDailyChallenge(selectedDailyDateStr, calSection, m.key); grid.appendChild(b); }); con.appendChild(grid); }
    function mulberry32(seed) { return function() { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function getDailySeed(ds, sec, m) { const s = `${ds}_${sec}_${m}_PROTECT_THE_PLATE_2027`; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    function isBallInStrikeZone(bx, by) { const cx = Math.max(ZONE.left, Math.min(bx, ZONE.right)), cy = Math.max(ZONE.top, Math.min(by, ZONE.bottom)); return ((bx - cx) ** 2 + (by - cy) ** 2) <= (BALL_RADIUS ** 2); }
    function createPitchingPlay(rng) { const type = PITCH_TYPES[Math.floor(rng() * PITCH_TYPES.length)], speed = Math.floor(rng() * (type.mph[1] - type.mph[0] + 1)) + type.mph[0]; let tx, ty; if (rng() < 0.75) { const e = Math.floor(rng() * 4), off = (rng() * 46) - 23; tx = e === 0 ? ZONE.left + off : e === 1 ? ZONE.right + off : ZONE.left + rng() * (ZONE.right - ZONE.left); ty = e === 2 ? ZONE.top + off : e === 3 ? ZONE.bottom + off : ZONE.top + rng() * (ZONE.bottom - ZONE.top); } else { tx = 285 + rng() * 230; ty = 245 + rng() * 235; } tx = Math.round(tx * 100) / 100; ty = Math.round(ty * 100) / 100; return { section: 'PITCHING', name: type.name, speed, startX: 400, startY: 215, endX: tx, endY: ty, breakX: type.breakX, breakY: type.breakY, actualAnswer: isBallInStrikeZone(tx, ty) ? 'STRIKE' : 'BALL' }; }
    function createSafeOutPlay(rng) { const roll = rng(), playKind = roll < 0.44 ? 'SINGLE_OUT' : (roll < 0.78 ? 'DOUBLE_PLAY' : 'TRIPLE_PLAY'), isSafe = rng() < 0.5, gap = (difficulty === 'HARD' || difficulty === 'CHALLENGE') ? (0.035 + rng() * 0.045) : (0.095 + rng() * 0.11); const opts = playKind === 'SINGLE_OUT' ? [{ role: 'SS', pos: { x: 315, y: 295 }, desc: 'Grounder to SS -> Throw to 1B' }, { role: '3B', pos: { x: 225, y: 345 }, desc: 'Grounder to 3B -> Throw to 1B' }, { role: '2B', pos: { x: 485, y: 295 }, desc: 'Grounder to 2B -> Throw to 1B' }] : [{ role: 'SS', pos: { x: 310, y: 292 }, desc: 'Relay DP/TP' }, { role: '2B', pos: { x: 488, y: 292 }, desc: 'Relay DP/TP' }]; const chosen = opts[Math.floor(rng() * opts.length)]; return { section: 'SAFE_OUT', playKind, fielderRole: chosen.role, fielderStart: chosen.pos, detailLabel: chosen.desc, promptLabel: `Ball hit to ${chosen.role}—judge the throw to 1st Base!`, finalRunnerArrival: isSafe ? 0.88 : Math.min(1, 0.88 + gap), finalThrowArrival: isSafe ? Math.min(1, 0.88 + gap) : 0.88, actualAnswer: isSafe ? 'SAFE' : 'OUT' }; }
    function createFairFoulPlay(rng) { const side = rng() < 0.5 ? 'LEFT_LINE' : 'RIGHT_LINE', spread = (difficulty === 'CHALLENGE' || difficulty === 'HARD') ? 0.24 : 0.44, finalT = Math.round(((rng() * spread) - (spread / 2)) * 1000) / 1000, isFair = finalT >= -0.005; return { section: 'FAIR_FOUL', side, detailLabel: `${side === 'LEFT_LINE' ? 'Left' : 'Right'} Foul Line • ${isFair ? 'Fair Ball' : 'Foul Ball'}`, finalT, actualAnswer: isFair ? 'FAIR' : 'FOUL' }; }
    function generateDeck() { const rng = (gameType === 'DAILY') ? mulberry32(getDailySeed(selectedDailyDateStr, section, difficulty)) : Math.random; return Array.from({ length: TOTAL_PLAYS }, () => section === 'PITCHING' ? createPitchingPlay(rng) : section === 'SAFE_OUT' ? createSafeOutPlay(rng) : createFairFoulPlay(rng)); }
    function configureCallButtonsForSection() { if (section === 'PITCHING') { leftCallBtn.textContent = "STRIKE!"; rightCallBtn.textContent = "BALL!"; } else if (section === 'SAFE_OUT') { leftCallBtn.textContent = "SAFE!"; rightCallBtn.textContent = "OUT!"; } else { leftCallBtn.textContent = "FAIR!"; rightCallBtn.textContent = "FOUL!"; } }
    function mapButtonToAnswer(s) { if (section === 'PITCHING') return s === 'LEFT' ? 'STRIKE' : 'BALL'; if (section === 'SAFE_OUT') return s === 'LEFT' ? 'SAFE' : 'OUT'; return s === 'LEFT' ? 'FAIR' : 'FOUL'; }
    function renderCircles(con = circlesRow) { con.innerHTML = ''; for (let i = 0; i < TOTAL_PLAYS; i++) { const c = document.createElement('div'); c.className = 'call-circle'; if (i < results.length) { c.classList.add(results[i] ? 'correct' : 'wrong'); c.textContent = results[i] ? '✓' : '✕'; } else if (i === currentPlayIndex && con === circlesRow) c.classList.add('current'); con.appendChild(c); } }
    function startFreePlay(sec, mode) { gameType = 'FREE'; section = sec; difficulty = mode; sessionPitches = []; selectedPitchForPlot = null; replayZoneBtn.disabled = true; sessionBadge.textContent = `FREE PLAY • ${SECTION_LABELS[sec]} • ${mode}`; configureCallButtonsForSection(); showView('GAME'); initGameplay(); }
    function startDailyChallenge(ds, sec, mode) { if (!isDateUnlocked(ds)) return; gameType = 'DAILY'; section = sec; selectedDailyDateStr = ds; difficulty = mode; sessionPitches = []; selectedPitchForPlot = null; replayZoneBtn.disabled = true; sessionBadge.textContent = `DAILY (${formatDisplayDate(ds)}) • ${SECTION_LABELS[sec]} • ${mode}`; configureCallButtonsForSection(); showView('GAME'); initGameplay(); }
    function initGameplay() { stopAllTimers(); endScreen.style.display = 'none'; sessionPitches = []; selectedPitchForPlot = null; replayZoneBtn.disabled = true; playDeck = generateDeck(); if (gameType === 'DAILY') { const rec = getDailyRecord(selectedDailyDateStr, section, difficulty); if (rec?.results) { if (rec.completed || rec.results.length >= TOTAL_PLAYS) { results = rec.results.slice(0, TOTAL_PLAYS); currentPlayIndex = TOTAL_PLAYS; renderCircles(); drawScene(); resetTimerDisplay(); renderMiniConsistencyVisual(); showEndScreen(true); return; } if (rec.results.length > 0) { results = [...rec.results]; currentPlayIndex = results.length; renderCircles(); renderMiniConsistencyVisual(); startPlay(); return; } } } currentPlayIndex = 0; results = []; renderCircles(); renderMiniConsistencyVisual(); startPlay(); }
    function drawPlayerFigure(fx, fy, opts = {}) { const { scale = 1, facing = 1, hasBat = true, swingProgress = null, stridePhase = 0, isChallenging = false } = opts; ctx.save(); ctx.translate(fx, fy); ctx.scale(scale * facing, scale); ctx.fillStyle = '#0f172a'; const ls = Math.sin(stridePhase) * 14, bb = Math.abs(Math.cos(stridePhase)) * -4; ctx.translate(0, bb); ctx.save(); ctx.translate(-21, -95); ctx.rotate((ls * Math.PI) / 180); ctx.fillRect(-9, 0, 18, 95); ctx.restore(); ctx.save(); ctx.translate(9, -95); ctx.rotate((-ls * Math.PI) / 180); ctx.fillRect(-9, 0, 18, 95); ctx.restore(); ctx.fillRect(-33, -195, 54, 105); ctx.beginPath(); ctx.arc(0, -222, 22, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(0, -228, 32, 7); if (isChallenging) { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -248, 16, Math.PI, 0); ctx.stroke(); } else if (swingProgress !== null) { const a = (-125 + swingProgress * 175) * (Math.PI / 180); ctx.save(); ctx.translate(16, -178); ctx.rotate(a); ctx.strokeStyle = '#d97706'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(74, -10); ctx.stroke(); ctx.restore(); } else if (hasBat) { ctx.strokeStyle = '#d97706'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(20, -175); ctx.lineTo(-15, -280); ctx.stroke(); } ctx.restore(); }
    function drawFullBaseballDiamond(opts = {}) { const { showPitcher = true, showBases = true, showFoulPoles = false, showOutfieldWall = false, showFoulLines = true } = opts; ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, canvas.width, 165); ctx.fillStyle = '#15803d'; ctx.fillRect(0, 165, canvas.width, 435); if (showOutfieldWall) { ctx.save(); ctx.fillStyle = '#064e3b'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(FOUL_POLES.left.x, FOUL_POLES.left.y); ctx.quadraticCurveTo(400, 148, FOUL_POLES.right.x, FOUL_POLES.right.y); ctx.lineTo(FOUL_POLES.right.x, FOUL_POLES.right.y - 16); ctx.quadraticCurveTo(400, 132, FOUL_POLES.left.x, FOUL_POLES.left.y - 16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.moveTo(DIAMOND.home.x, DIAMOND.home.y + 42); ctx.lineTo(DIAMOND.first.x + 56, DIAMOND.first.y + 6); ctx.quadraticCurveTo(DIAMOND.second.x, DIAMOND.second.y - 68, DIAMOND.third.x - 56, DIAMOND.third.y + 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.moveTo(DIAMOND.home.x, DIAMOND.home.y - 28); ctx.lineTo(DIAMOND.first.x - 28, DIAMOND.first.y); ctx.lineTo(DIAMOND.second.x, DIAMOND.second.y + 22); ctx.lineTo(DIAMOND.third.x + 28, DIAMOND.third.y); ctx.closePath(); ctx.fill(); if (showFoulLines) { ctx.save(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(DIAMOND.home.x, DIAMOND.home.y); ctx.lineTo(FOUL_POLES.left.x, FOUL_POLES.left.y); ctx.moveTo(DIAMOND.home.x, DIAMOND.home.y); ctx.lineTo(FOUL_POLES.right.x, FOUL_POLES.right.y); ctx.stroke(); ctx.restore(); } ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.ellipse(DIAMOND.mound.x, DIAMOND.mound.y, 34, 14, 0, 0, Math.PI * 2); ctx.fill(); if (showPitcher) drawPlayerFigure(DIAMOND.mound.x, DIAMOND.mound.y - 2, { scale: 0.24, facing: 1, hasBat: false }); if (showBases) [DIAMOND.first, DIAMOND.second, DIAMOND.third].forEach(pos => { ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -10, 20, 20); ctx.restore(); }); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(386, 515); ctx.lineTo(414, 515); ctx.lineTo(414, 527); ctx.lineTo(400, 536); ctx.lineTo(386, 527); ctx.closePath(); ctx.fill(); if (showFoulPoles) [FOUL_POLES.left, FOUL_POLES.right].forEach(p => { ctx.save(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.topY); ctx.stroke(); ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(p.x, p.topY, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }); }
    function drawSafeOutDiamondPlay() { drawFullBaseballDiamond({ showPitcher: true, showBases: true }); const p = currentPlay, hitStart = 0.14, fieldDone = 0.36, bBox = { x: 365, y: 525 }, f1B = { x: DIAMOND.first.x - 10, y: DIAMOND.first.y - 4 }; if (animProgress < hitStart + 0.08) drawPlayerFigure(bBox.x, bBox.y, { scale: 0.25, hasBat: true, swingProgress: animProgress / (hitStart + 0.08) }); else { const r1 = Math.min(1, Math.max(0, (animProgress - (hitStart + 0.08)) / (p.finalRunnerArrival - (hitStart + 0.08)))); drawPlayerFigure(bBox.x + (DIAMOND.first.x - 6 - bBox.x) * r1, bBox.y + (DIAMOND.first.y + 4 - bBox.y) * r1, { scale: 0.25, hasBat: false, stridePhase: gameState === 'ANIMATING' && r1 < 1 ? animProgress * 55 : 0 }); } drawPlayerFigure(p.fielderStart.x, p.fielderStart.y, { scale: 0.25, hasBat: false }); drawPlayerFigure(f1B.x, f1B.y, { scale: 0.25, facing: -1, hasBat: false }); const bx = animProgress < fieldDone ? DIAMOND.home.x + (p.fielderStart.x - DIAMOND.home.x) * (animProgress / fieldDone) : p.fielderStart.x + (f1B.x - p.fielderStart.x) * Math.min(1, (animProgress - fieldDone) / (p.finalThrowArrival - fieldDone)); const by = animProgress < fieldDone ? DIAMOND.home.y + (p.fielderStart.y - 14 - DIAMOND.home.y) * (animProgress / fieldDone) : (p.fielderStart.y - 18) + ((f1B.y - 18) - (p.fielderStart.y - 18)) * Math.min(1, (animProgress - fieldDone) / (p.finalThrowArrival - fieldDone)); drawPitchBaseball(bx, by, 6.5, gameState === 'REVEALED'); }
    function drawFairFoulFullField(isChallenging) { const vis = (difficulty === 'EASY' || difficulty === 'MEDIUM') || (gameState === 'REVEALED' && !lastCallCorrect); drawFullBaseballDiamond({ showPitcher: true, showBases: false, showFoulPoles: true, showOutfieldWall: true, showFoulLines: vis }); drawPlayerFigure(365, 525, { scale: 0.25, hasBat: true, isChallenging }); const h = DIAMOND.home, pole = currentPlay.side === 'LEFT_LINE' ? FOUL_POLES.left : FOUL_POLES.right, t = Math.min(1, animProgress), sign = currentPlay.side === 'LEFT_LINE' ? 1 : -1; drawPitchBaseball(h.x + (pole.x - h.x) * t + (currentPlay.finalT * 120 * t * sign), h.y + (pole.y - h.y) * t, 6.5, gameState === 'REVEALED'); }
    function drawBaseStadiumField(opts = {}) { ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, canvas.width, 220); ctx.fillStyle = '#15803d'; ctx.fillRect(0, 220, canvas.width, 130); ctx.fillStyle = '#92400e'; ctx.fillRect(0, 310, canvas.width, 290); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(335, 485); ctx.lineTo(465, 485); ctx.lineTo(465, 515); ctx.lineTo(400, 545); ctx.lineTo(335, 515); ctx.closePath(); ctx.fill(); if (opts.showHomeBatter) drawPlayerFigure(255, 490, opts); }
    function getPitchZoneOpacity() { if (gameState === 'REVEALED') return 1; if (difficulty === 'EASY') return 1; if (difficulty === 'MEDIUM') return gameState === 'ANIMATING' ? Math.max(0.18, 1 - animProgress * 1.3) : 0.18; if (difficulty === 'HARD') return gameState === 'ANIMATING' ? Math.max(0, 1 - animProgress * 2.4) : 0; return 0; }
    function drawStrikeZone(op) { if (op <= 0.01) return; ctx.save(); ctx.globalAlpha = op; const rev = gameState === 'REVEALED'; ctx.fillStyle = rev ? (lastCallCorrect ? 'rgba(34, 197, 94, 0.18)' : 'rgba(239, 68, 68, 0.18)') : 'rgba(255, 255, 255, 0.16)'; ctx.fillRect(ZONE.left, ZONE.top, ZONE.right - ZONE.left, ZONE.bottom - ZONE.top); ctx.strokeStyle = rev ? (lastCallCorrect ? '#22c55e' : '#ef4444') : '#fde047'; ctx.lineWidth = 3.5; ctx.strokeRect(ZONE.left, ZONE.top, ZONE.right - ZONE.left, ZONE.bottom - ZONE.top); ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)'; ctx.lineWidth = 1.5; const w3 = (ZONE.right - ZONE.left) / 3, h3 = (ZONE.bottom - ZONE.top) / 3; for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(ZONE.left + w3 * i, ZONE.top); ctx.lineTo(ZONE.left + w3 * i, ZONE.bottom); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ZONE.left, ZONE.top + h3 * i); ctx.lineTo(ZONE.right, ZONE.top + h3 * i); ctx.stroke(); } ctx.restore(); }
    function drawPitchBaseball(x, y, r, rev) { ctx.save(); if (rev) { ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.fillStyle = lastCallCorrect ? 'rgba(34, 197, 94, 0.65)' : 'rgba(239, 68, 68, 0.65)'; ctx.fill(); } ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = rev ? (lastCallCorrect ? '#16a34a' : '#dc2626') : '#374151'; ctx.stroke(); ctx.restore(); }
    function drawScene() { const ov = (gameState === 'REVEALED' && !lastCallCorrect); if (section === 'PITCHING') { drawBaseStadiumField({ showHomeBatter: true, hasBat: true, isChallenging: ov }); drawStrikeZone(getPitchZoneOpacity()); if (gameState === 'REVEALED') drawPitchBaseball(currentPlay.endX, currentPlay.endY, BALL_RADIUS, true); } else if (section === 'SAFE_OUT') drawSafeOutDiamondPlay(); else drawFairFoulFullField(ov); }
    function animatePlay() { const step = section === 'PITCHING' ? (currentPlay.speed / 95) * 0.032 : section === 'SAFE_OUT' ? (currentPlay.playKind === 'SINGLE_OUT' ? 0.015 : 0.012) * (difficulty === 'CHALLENGE' ? 1.25 : 1) : (difficulty === 'CHALLENGE' ? 0.022 : 0.017); animProgress += step; if (animProgress >= 1) { animProgress = 1; drawScene(); gameState = 'WAITING_CALL'; promptText.textContent = "MAKE THE CALL BEFORE TIME RUNS OUT!"; leftCallBtn.disabled = false; rightCallBtn.disabled = false; startCallCountdown(); return; } drawScene(); if (section === 'PITCHING') { const t = animProgress, cf = Math.sin(t * Math.PI) * 0.65; drawPitchBaseball(currentPlay.startX + (currentPlay.endX - currentPlay.startX) * t - (currentPlay.breakX * cf), currentPlay.startY + (currentPlay.endY - currentPlay.startY) * t - (currentPlay.breakY * cf), 4 + (BALL_RADIUS - 4) * t, false); } animFrameId = requestAnimationFrame(animatePlay); }
    function startPlay() { stopAllTimers(); resetTimerDisplay(); currentPlay = playDeck[currentPlayIndex]; animProgress = 0; gameState = 'ANIMATING'; activePlayTickStart = Date.now(); resultBanner.style.display = 'none'; playInfoEl.style.display = 'none'; nextBtn.style.display = 'none'; leftCallBtn.disabled = true; rightCallBtn.disabled = true; promptText.textContent = section === 'PITCHING' ? "Watch the pitch..." : section === 'SAFE_OUT' ? currentPlay.promptLabel : "Watch the ball toward the foul line & pole!"; animatePlay(); }
    function makeCall(btnSide) {
      if (gameState !== 'WAITING_CALL') return; gameState = 'REVEALED';
      if (activePlayTickStart) { recordPlayTimeSeconds((Date.now() - activePlayTickStart) / 1000); activePlayTickStart = null; }
      if (countdownIntervalId) { clearInterval(countdownIntervalId); countdownIntervalId = null; }
      leftCallBtn.disabled = true; rightCallBtn.disabled = true;
      const playerAnswer = mapButtonToAnswer(btnSide), actualAnswer = currentPlay.actualAnswer, timedOut = (btnSide === 'TIMEOUT');
      lastCallCorrect = (!timedOut && playerAnswer === actualAnswer); results.push(lastCallCorrect);
      if (lastCallCorrect) playCrowdCheerSfx(); else playCrowdBooSfx();
      const entry = { id: `${Date.now()}_${currentPlayIndex}_${Math.random().toString(36).slice(2, 7)}`, playNum: currentPlayIndex + 1, section, gameType, userCall: timedOut ? 'TIMEOUT' : playerAnswer, actualAnswer, correct: lastCallCorrect, speed: currentPlay.speed || null, endX: currentPlay.endX, endY: currentPlay.endY, label: currentPlay.name || currentPlay.detailLabel || actualAnswer, timestamp: Date.now() };
      sessionPitches.push(entry); selectedPitchForPlot = entry; replayZoneBtn.disabled = false;
      window.dispatchEvent(new CustomEvent('ptp:call-recorded', { detail: { entry, state: window.PTPGameBridge ? window.PTPGameBridge.getState() : null } }));
      recordPitchAttempt(gameType, section, lastCallCorrect, entry);
      if (gameType === 'DAILY') saveDailyProgress(selectedDailyDateStr, section, difficulty, results);
      renderCircles(); drawScene(); animatePitchIntoZone(entry);
      if (lastCallCorrect) { resultBanner.textContent = `CORRECT! (${actualAnswer})`; resultBanner.className = 'overlay-banner banner-correct'; promptText.textContent = "Spot-on umpire call!"; }
      else if (timedOut) { resultBanner.textContent = `TIME EXPIRED! IT WAS ${actualAnswer}`; resultBanner.className = 'overlay-banner banner-challenge'; promptText.textContent = "10-second clock expired!"; }
      else { resultBanner.textContent = `${section === 'PITCHING' ? 'BATTER CHALLENGES! ' : 'CHALLENGED! '}IT WAS ${actualAnswer}`; resultBanner.className = 'overlay-banner banner-challenge'; promptText.textContent = "Call overturned on review!"; }
      resultBanner.style.display = 'block';
      playInfoEl.textContent = section === 'PITCHING' ? `${currentPlay.name} • ${currentPlay.speed} MPH` : currentPlay.detailLabel; playInfoEl.style.display = 'block';
      nextBtn.textContent = currentPlayIndex >= TOTAL_PLAYS - 1 ? "SEE FINAL RESULTS" : "NEXT PLAY"; nextBtn.style.display = 'block';
    }
    function nextPlay() { if (currentPlayIndex >= TOTAL_PLAYS - 1) { currentPlayIndex++; renderCircles(); showEndScreen(false); return; } currentPlayIndex++; renderCircles(); startPlay(); }
    function showEndScreen(already) { const c = results.filter(Boolean).length; if (gameType === 'DAILY' && !already) saveDailyProgress(selectedDailyDateStr, section, difficulty, results); let g = "ROOKIE UMP"; if (c === 10) g = "PERFECT 10/10! HALL OF FAME!"; else if (c >= 8) g = "BIG LEAGUE UMPIRE!"; else if (c >= 6) g = "TRIPLE-A CALLER"; else if (c >= 4) g = "MINOR LEAGUE UMP"; document.getElementById('finalGrade').textContent = g; document.getElementById('finalStats').textContent = `${gameType === 'DAILY' ? `Daily (${formatDisplayDate(selectedDailyDateStr)}) • ${SECTION_LABELS[section]} • ${difficulty}: ` : ''}You got ${c} out of ${TOTAL_PLAYS} calls right.`; renderCircles(document.getElementById('endCircles')); document.getElementById('endPrimaryBtn').textContent = gameType === 'DAILY' ? "DAILY CALENDAR" : "PLAY AGAIN"; endScreen.style.display = 'flex'; }
    function handleEndPrimary() { if (gameType === 'DAILY') openDailyCalendar(section); else initGameplay(); }

    window.onload = function() { initExternalAudioIfConfigured(); initGoogleIdentityButton(); pullAndMergeCloudStats(); pushDailySyncToCloud(); };
    updateSfxButton(); syncAuthUI(); updateHudTags(); renderFreeDifficultyCards(); refreshMenuResumeBanner(); renderMiniConsistencyVisual(); runLoadingScreen();
    // External reader / bridge API so separate JS modules or scripts can read live game state
    window.PTPGameBridge = {
      getConfig: () => ({
        firebaseDbUrl: FIREBASE_DB_URL,
        firstDailyDate: FIRST_DAILY_DATE_STR,
        totalPlays: TOTAL_PLAYS,
        callTimeLimitMs: CALL_TIME_LIMIT_MS
      }),
      getState: () => ({
        currentView,
        gameType,
        section,
        calSection,
        statsSection,
        difficulty,
        selectedDailyDateStr,
        currentPlayIndex,
        gameState,
        lastCallCorrect,
        results: [...results],
        sessionPitches: [...sessionPitches],
        currentPlay: currentPlay ? { ...currentPlay } : null
      }),
      getStats: () => JSON.parse(JSON.stringify(statsData)),
      getUser: () => (googleUser ? { ...googleUser } : null),
      getDailySummary: () => collectLocalDailySummary(),
      syncNow: async () => {
        await Promise.all([pushStatsToCloud(), pushDailySyncToCloud()]);
      },
      onCallRecorded(callback) {
        if (typeof callback !== 'function') return () => {};
        window.addEventListener('ptp:call-recorded', (ev) => callback(ev.detail));
        return () => window.removeEventListener('ptp:call-recorded', callback);
      }
    };
