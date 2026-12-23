// player.js — Sticky Bottom Audio Player, Direct Nextcloud URL Builder & Video Modal
// Clean ES module with zero external dependencies & single-file bundle compatibility.

const PLAYER_RESUME_KEY = "tora1_resume_positions_v1";
const PLAYER_LAST_KEY = "tora1_last_played_v1";
const PLAYER_SPEED_KEY = "tora1_playback_speed_v1";
const PLAYER_SPEEDS = [1, 1.25, 1.5, 2];
const PLAYER_AUDIO_EXTS = new Set(["mp3", "m4a", "wav", "ogg", "aac", "opus", "flac", ""]);
const PLAYER_VIDEO_INLINE_EXTS = new Set(["mp4", "webm", "m4v"]);
const PLAYER_NON_AUDIO_EXTS = new Set(["wma", "ra", "ram", "zip", "rar", "7z", "tar", "gz", "wmv", "avi", "flv", "mkv", "pdf", "doc", "docx"]);

function playerSafeStorageGet(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function playerSafeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {
    // Ignore storage quota or private mode errors gracefully.
  }
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function getEffectivePlayMode(item) {
  if (!item) return "download_only";
  const pm = String(item.pm || "audio").toLowerCase();
  const ext = String(item.ext || "").toLowerCase().replace(/^\./, "");

  if (pm === "external" || pm === "external_share") return "external";
  if (pm === "archive") return "archive";
  if (pm === "download_only") return "download_only";

  if (pm === "video") {
    return PLAYER_VIDEO_INLINE_EXTS.has(ext) ? "video_inline" : "download_only";
  }

  if (pm === "audio") {
    if (PLAYER_NON_AUDIO_EXTS.has(ext)) return "download_only";
    return PLAYER_AUDIO_EXTS.has(ext) ? "audio" : "download_only";
  }

  return "download_only";
}

export function isAudioPlayable(item) {
  return getEffectivePlayMode(item) === "audio";
}

export function buildItemUrl(item, shares) {
  if (!item) return "#";
  if (item.url && /^https?:\/\//i.test(item.url)) {
    return item.url;
  }

  const shareMap = shares || {};
  const share = item.sh != null ? shareMap[String(item.sh)] : null;

  if (share) {
    if (share.type === "nc") {
      const host = share.host || "share.tora1.com";
      const token = encodeURIComponent(share.token || "");
      if (item.sf) {
        return `https://${host}/s/${token}/download`;
      }
      let dirPath = item.p || "/";
      if (!dirPath.startsWith("/")) {
        dirPath = "/" + dirPath;
      }
      const fileName = item.f || "";
      if (!fileName) {
        return `https://${host}/s/${token}/download`;
      }
      return `https://${host}/s/${token}/download?path=${encodeURIComponent(dirPath)}&files=${encodeURIComponent(fileName)}`;
    }

    if (share.type === "gdrive") {
      if (share.url) return share.url;
      if (share.id) {
        return share.kind === "file"
          ? `https://drive.google.com/file/d/${encodeURIComponent(share.id)}/view`
          : `https://drive.google.com/drive/folders/${encodeURIComponent(share.id)}`;
      }
    }

    if (share.url) {
      return share.url;
    }
  }

  return item.src_post || "#";
}

export function getResumeMap() {
  const data = playerSafeStorageGet(PLAYER_RESUME_KEY, {});
  return data && typeof data === "object" ? data : {};
}

export function getLastPlayed() {
  return playerSafeStorageGet(PLAYER_LAST_KEY, null);
}

function playerSaveResumePosition(itemId, currentTime, duration) {
  if (itemId == null || !Number.isFinite(currentTime)) return;
  const map = getResumeMap();
  const key = String(itemId);

  // If completed (within last 8 seconds of a track longer than 45s), clear resume point.
  if (Number.isFinite(duration) && duration > 45 && currentTime >= duration - 8) {
    delete map[key];
  } else if (currentTime >= 4) {
    map[key] = {
      t: Math.floor(currentTime),
      d: Number.isFinite(duration) ? Math.floor(duration) : 0,
      updatedAt: Date.now()
    };
  }

  // Prune to newest 120 items so localStorage remains compact.
  const entries = Object.entries(map);
  if (entries.length > 120) {
    entries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
    const pruned = {};
    for (let i = 0; i < 120; i++) {
      pruned[entries[i][0]] = entries[i][1];
    }
    playerSafeStorageSet(PLAYER_RESUME_KEY, pruned);
    return;
  }

  playerSafeStorageSet(PLAYER_RESUME_KEY, map);
}

export function createPlayer(options) {
  const {
    getCatalog,
    getRavById,
    getSeriesById,
    getSeriesItems,
    onOpenRav,
    onStateChange,
    showToast
  } = options;

  const stickyEl = document.getElementById("stickyPlayer");
  const audioEl = document.getElementById("audioElement");
  const playPauseBtn = document.getElementById("playerPlayPauseBtn");
  const titleEl = document.getElementById("playerTitle");
  const epBadgeEl = document.getElementById("playerEpBadge");
  const ravBtn = document.getElementById("playerRavBtn");
  const seriesLabelEl = document.getElementById("playerSeriesLabel");
  const prevEpBtn = document.getElementById("playerPrevEpBtn");
  const nextEpBtn = document.getElementById("playerNextEpBtn");
  const skipBackBtn = document.getElementById("playerSkipBackBtn");
  const skipFwdBtn = document.getElementById("playerSkipFwdBtn");
  const currentTimeEl = document.getElementById("playerCurrentTime");
  const durationEl = document.getElementById("playerDurationTime");
  const seekRangeEl = document.getElementById("playerSeekRange");
  const topProgressFillEl = document.getElementById("playerTopProgressFill");
  const speedBtn = document.getElementById("playerSpeedBtn");
  const downloadLinkEl = document.getElementById("playerDownloadLink");
  const closeBtn = document.getElementById("playerCloseBtn");
  const errorStripEl = document.getElementById("playerErrorStrip");
  const errorTextEl = document.getElementById("playerErrorText");
  const retryBtn = document.getElementById("playerRetryBtn");
  const errorDownloadEl = document.getElementById("playerErrorDownload");

  // Video Modal elements
  const videoModalEl = document.getElementById("videoModal");
  const videoTitleEl = document.getElementById("videoModalTitle");
  const videoSubEl = document.getElementById("videoModalSub");
  const videoEl = document.getElementById("videoElement");
  const videoErrorBoxEl = document.getElementById("videoErrorBox");
  const videoDownloadEl = document.getElementById("videoModalDownload");
  const videoCloseBtn = document.getElementById("videoModalCloseBtn");
  const videoDoneBtn = document.getElementById("videoModalDoneBtn");

  const savedSpeed = Number(playerSafeStorageGet(PLAYER_SPEED_KEY, 1));
  let speedIndex = Math.max(0, PLAYER_SPEEDS.indexOf(savedSpeed));
  let currentItem = null;
  let currentQueue = [];
  let currentQueueIdx = -1;
  let pendingResumeSeconds = 0;
  let isSeeking = false;
  let isLoading = false;
  let lastSavedTick = 0;

  function applySpeedUi() {
    const rate = PLAYER_SPEEDS[speedIndex] || 1;
    audioEl.playbackRate = rate;
    if (speedBtn) {
      speedBtn.textContent = `${rate}x`;
      speedBtn.setAttribute("aria-label", `מהירות ניגון נוכחית ${rate}x, לחץ להחלפה`);
    }
  }

  function emitChange() {
    if (typeof onStateChange === "function") {
      onStateChange({
        item: currentItem,
        isPlaying: Boolean(currentItem && !audioEl.paused && !audioEl.ended),
        isLoading,
        isVisible: Boolean(stickyEl && !stickyEl.hidden)
      });
    }
  }

  function setLoadingState(flag) {
    isLoading = flag;
    if (playPauseBtn) {
      playPauseBtn.classList.toggle("is-loading", flag);
    }
    emitChange();
  }

  function updatePlayPauseUi() {
    if (!playPauseBtn) return;
    const playing = !audioEl.paused && !audioEl.ended;
    playPauseBtn.classList.toggle("is-playing", playing);
    playPauseBtn.setAttribute("aria-label", playing ? "השהה שיעור" : "הפעל שיעור");
    emitChange();
  }

  function updateProgressUi() {
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
    const cur = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
    if (!isSeeking) {
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      if (seekRangeEl) seekRangeEl.value = pct.toFixed(2);
      if (topProgressFillEl) topProgressFillEl.style.width = `${pct.toFixed(2)}%`;
    }
    if (currentTimeEl) currentTimeEl.textContent = formatTime(cur);
    if (durationEl) durationEl.textContent = dur > 0 ? formatTime(dur) : "--:--";
  }

  function updateQueueButtons() {
    const hasQueue = currentQueue.length > 1 && currentQueueIdx >= 0;
    if (prevEpBtn) {
      prevEpBtn.hidden = !hasQueue;
      prevEpBtn.disabled = !hasQueue || currentQueueIdx <= 0;
    }
    if (nextEpBtn) {
      nextEpBtn.hidden = !hasQueue;
      nextEpBtn.disabled = !hasQueue || currentQueueIdx >= currentQueue.length - 1;
    }
  }

  function hideError() {
    if (errorStripEl) errorStripEl.hidden = true;
  }

  function showError(msg, url) {
    setLoadingState(false);
    if (errorTextEl) errorTextEl.textContent = msg;
    if (errorDownloadEl) errorDownloadEl.href = url || "#";
    if (errorStripEl) errorStripEl.hidden = false;
  }

  function updateMediaSession(item, rav, series) {
    if (!("mediaSession" in navigator) || typeof window.MediaMetadata !== "function") return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: item.t || "שיעור תורה",
        artist: rav ? rav.display_name : "תורה אחת",
        album: series ? series.title : "תורה אחת — מאגר שיעורי תורה"
      });
      navigator.mediaSession.setActionHandler("play", () => audioEl.play().catch(() => {}));
      navigator.mediaSession.setActionHandler("pause", () => audioEl.pause());
      navigator.mediaSession.setActionHandler("seekbackward", () => seekBy(-15));
      navigator.mediaSession.setActionHandler("seekforward", () => seekBy(30));
    } catch (_) {
      // Optional enhancement; ignore unsupported browsers.
    }
  }

  function openVideoModal(item, url) {
    // Pause background audio when viewing video.
    if (!audioEl.paused) {
      audioEl.pause();
    }
    const rav = getRavById(item.r);
    if (videoTitleEl) videoTitleEl.textContent = item.t || "שיעור וידאו";
    if (videoSubEl) {
      const parts = [];
      if (rav) parts.push(rav.display_name);
      if (item.ext) parts.push(item.ext.toUpperCase());
      if (item.mb) parts.push(`${item.mb} MB`);
      videoSubEl.textContent = parts.join(" • ");
    }
    if (videoDownloadEl) videoDownloadEl.href = url;
    if (videoErrorBoxEl) videoErrorBoxEl.hidden = true;
    if (videoEl) {
      videoEl.src = url;
      videoEl.load();
    }
    if (videoModalEl) {
      videoModalEl.hidden = false;
      document.body.classList.add("modal-open");
      if (videoCloseBtn) videoCloseBtn.focus();
    }
  }

  function closeVideoModal() {
    if (!videoModalEl || videoModalEl.hidden) return;
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();
    }
    videoModalEl.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function handleNonAudioItem(item) {
    const catalog = getCatalog();
    const url = buildItemUrl(item, catalog ? catalog.shares : {});
    const mode = getEffectivePlayMode(item);

    if (mode === "video_inline") {
      openVideoModal(item, url);
      return;
    }

    if (mode === "external") {
      window.open(url, "_blank", "noopener,noreferrer");
      if (showToast) showToast("פותח קישור חיצוני בכרטיסייה חדשה...");
      return;
    }

    // archive or download_only (.zip, .rar, .wma, .wmv, etc.)
    window.open(url, "_blank", "noopener,noreferrer");
    const label = mode === "archive" ? "ארכיון" : (item.ext ? item.ext.toUpperCase() : "קובץ");
    if (showToast) showToast(`מוריד קובץ ${label} ישירות — פורמט זה אינו מנוגן בדפדפן`);
  }

  function resolveSeriesQueue(item, explicitQueue) {
    if (Array.isArray(explicitQueue) && explicitQueue.length > 0) {
      return explicitQueue.filter((q) => isAudioPlayable(q));
    }
    if (item.s != null && typeof getSeriesItems === "function") {
      return getSeriesItems(item.s).filter((q) => isAudioPlayable(q));
    }
    return [item];
  }

  function playItem(item, playOpts) {
    if (!item) return;
    const opts = playOpts || {};
    const mode = getEffectivePlayMode(item);
    if (mode !== "audio") {
      handleNonAudioItem(item);
      return;
    }

    const catalog = getCatalog();
    const url = buildItemUrl(item, catalog ? catalog.shares : {});

    // Toggle play/pause if clicking the currently active track.
    if (currentItem && currentItem.id === item.id && !opts.forceReload) {
      if (stickyEl && stickyEl.hidden) {
        stickyEl.hidden = false;
        document.body.classList.add("has-player");
      }
      if (audioEl.paused) {
        audioEl.play().catch(() => {});
      } else {
        audioEl.pause();
      }
      return;
    }

    // Save previous track's progress before switching.
    if (currentItem && Number.isFinite(audioEl.currentTime)) {
      playerSaveResumePosition(currentItem.id, audioEl.currentTime, audioEl.duration);
    }

    currentItem = item;
    currentQueue = resolveSeriesQueue(item, opts.queue);
    currentQueueIdx = currentQueue.findIndex((q) => q.id === item.id);
    if (currentQueueIdx < 0) {
      currentQueue = [item];
      currentQueueIdx = 0;
    }

    const rav = getRavById(item.r);
    const series = item.s != null ? getSeriesById(item.s) : null;

    // Populate sticky player UI
    if (titleEl) titleEl.textContent = item.t || item.f || "שיעור שמע";
    if (epBadgeEl) {
      if (item.ep != null && series) {
        epBadgeEl.textContent = `פרק ${item.ep}`;
        epBadgeEl.hidden = false;
      } else {
        epBadgeEl.hidden = true;
      }
    }
    if (ravBtn) {
      ravBtn.textContent = rav ? rav.display_name : "";
      ravBtn.hidden = !rav;
    }
    if (seriesLabelEl) {
      if (series) {
        const idxInfo = currentQueue.length > 1 ? ` (${currentQueueIdx + 1}/${currentQueue.length})` : "";
        seriesLabelEl.textContent = `• סדרה: ${series.title}${idxInfo}`;
        seriesLabelEl.hidden = false;
      } else {
        seriesLabelEl.hidden = true;
      }
    }
    if (downloadLinkEl) {
      downloadLinkEl.href = url;
      downloadLinkEl.setAttribute("download", item.f || `${item.t || "shiur"}.${item.ext || "mp3"}`);
    }

    updateQueueButtons();
    hideError();

    // Check saved resume position
    pendingResumeSeconds = 0;
    if (opts.autoResume !== false) {
      const resumeEntry = getResumeMap()[String(item.id)];
      if (resumeEntry && resumeEntry.t > 5) {
        pendingResumeSeconds = resumeEntry.t;
      }
    }

    // Persist last played metadata
    playerSafeStorageSet(PLAYER_LAST_KEY, {
      itemId: item.id,
      seriesId: item.s != null ? item.s : null,
      updatedAt: Date.now()
    });

    if (stickyEl) {
      stickyEl.hidden = false;
      document.body.classList.add("has-player");
    }

    if (seekRangeEl) seekRangeEl.value = "0";
    if (topProgressFillEl) topProgressFillEl.style.width = "0%";
    if (currentTimeEl) currentTimeEl.textContent = pendingResumeSeconds > 0 ? formatTime(pendingResumeSeconds) : "00:00";
    if (durationEl) durationEl.textContent = "--:--";

    setLoadingState(true);
    audioEl.src = url;
    applySpeedUi();
    audioEl.load();
    updateMediaSession(item, rav, series);

    if (opts.autoplay !== false) {
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err) => {
          // AbortError happens during quick track switching; ignore cleanly.
          if (err && err.name === "AbortError") return;
          setLoadingState(false);
          updatePlayPauseUi();
        });
      }
    } else {
      setLoadingState(false);
      updatePlayPauseUi();
    }
  }

  function seekBy(deltaSec) {
    if (!currentItem) return;
    const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : Infinity;
    const target = Math.max(0, Math.min(dur, (audioEl.currentTime || 0) + deltaSec));
    audioEl.currentTime = target;
    updateProgressUi();
    playerSaveResumePosition(currentItem.id, target, audioEl.duration);
  }

  function playStepInQueue(step) {
    const nextIdx = currentQueueIdx + step;
    if (nextIdx < 0 || nextIdx >= currentQueue.length) return false;
    const nextItem = currentQueue[nextIdx];
    playItem(nextItem, { queue: currentQueue, autoResume: false, autoplay: true });
    return true;
  }

  function closePlayer() {
    if (currentItem && Number.isFinite(audioEl.currentTime)) {
      playerSaveResumePosition(currentItem.id, audioEl.currentTime, audioEl.duration);
    }
    audioEl.pause();
    audioEl.removeAttribute("src");
    audioEl.load();
    currentItem = null;
    currentQueue = [];
    currentQueueIdx = -1;
    hideError();
    if (stickyEl) stickyEl.hidden = true;
    document.body.classList.remove("has-player");
    emitChange();
  }

  // Bind audio element events
  audioEl.addEventListener("loadedmetadata", () => {
    applySpeedUi();
    if (pendingResumeSeconds > 0) {
      const dur = audioEl.duration;
      if (Number.isFinite(dur) && pendingResumeSeconds < dur - 8) {
        try {
          audioEl.currentTime = pendingResumeSeconds;
          if (showToast) {
            showToast(`ממשיך מהמקום שבו עצרת (${formatTime(pendingResumeSeconds)})`);
          }
        } catch (_) {
          // Ignore seek errors on non-seekable streams.
        }
      }
      pendingResumeSeconds = 0;
    }
    updateProgressUi();
  });

  audioEl.addEventListener("canplay", () => {
    setLoadingState(false);
    hideError();
    updateProgressUi();
  });

  audioEl.addEventListener("waiting", () => {
    setLoadingState(true);
  });

  audioEl.addEventListener("playing", () => {
    setLoadingState(false);
    hideError();
    updatePlayPauseUi();
  });

  audioEl.addEventListener("pause", () => {
    setLoadingState(false);
    if (currentItem && Number.isFinite(audioEl.currentTime)) {
      playerSaveResumePosition(currentItem.id, audioEl.currentTime, audioEl.duration);
    }
    updatePlayPauseUi();
  });

  audioEl.addEventListener("timeupdate", () => {
    updateProgressUi();
    const now = Date.now();
    if (currentItem && now - lastSavedTick > 4000) {
      lastSavedTick = now;
      playerSaveResumePosition(currentItem.id, audioEl.currentTime, audioEl.duration);
    }
  });

  audioEl.addEventListener("ended", () => {
    if (currentItem) {
      playerSaveResumePosition(currentItem.id, audioEl.duration || 0, audioEl.duration || 0);
    }
    // Auto-advance to next episode if playing a series
    if (currentQueue.length > 1 && currentQueueIdx < currentQueue.length - 1) {
      const nextItem = currentQueue[currentQueueIdx + 1];
      if (showToast) {
        showToast(`עובר אוטומטית לפרק הבא: ${nextItem.t}`);
      }
      playStepInQueue(1);
    } else {
      updatePlayPauseUi();
    }
  });

  audioEl.addEventListener("error", () => {
    if (!currentItem) return;
    const catalog = getCatalog();
    const url = buildItemUrl(currentItem, catalog ? catalog.shares : {});
    showError("לא הצלחנו להזרים את הקובץ ישירות (ייתכן שאין חיבור לרשת או שהקובץ דורש פתיחה ישירה).", url);
    updatePlayPauseUi();
  });

  // Bind sticky player controls
  if (playPauseBtn) {
    playPauseBtn.addEventListener("click", () => {
      if (!currentItem) return;
      if (audioEl.paused) {
        audioEl.play().catch(() => {});
      } else {
        audioEl.pause();
      }
    });
  }

  if (skipBackBtn) skipBackBtn.addEventListener("click", () => seekBy(-15));
  if (skipFwdBtn) skipFwdBtn.addEventListener("click", () => seekBy(30));
  if (prevEpBtn) prevEpBtn.addEventListener("click", () => playStepInQueue(-1));
  if (nextEpBtn) nextEpBtn.addEventListener("click", () => playStepInQueue(1));

  if (seekRangeEl) {
    seekRangeEl.addEventListener("input", () => {
      isSeeking = true;
      const pct = Number(seekRangeEl.value) || 0;
      const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
      if (currentTimeEl && dur > 0) {
        currentTimeEl.textContent = formatTime((pct / 100) * dur);
      }
      if (topProgressFillEl) {
        topProgressFillEl.style.width = `${pct}%`;
      }
    });

    seekRangeEl.addEventListener("change", () => {
      isSeeking = false;
      const pct = Number(seekRangeEl.value) || 0;
      const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
      if (dur > 0) {
        audioEl.currentTime = (pct / 100) * dur;
        if (currentItem) {
          playerSaveResumePosition(currentItem.id, audioEl.currentTime, dur);
        }
      }
    });
  }

  if (speedBtn) {
    speedBtn.addEventListener("click", () => {
      speedIndex = (speedIndex + 1) % PLAYER_SPEEDS.length;
      const rate = PLAYER_SPEEDS[speedIndex];
      playerSafeStorageSet(PLAYER_SPEED_KEY, rate);
      applySpeedUi();
      if (showToast) showToast(`מהירות ניגון: ${rate}x`);
    });
  }

  if (ravBtn) {
    ravBtn.addEventListener("click", () => {
      if (currentItem && typeof onOpenRav === "function") {
        onOpenRav(currentItem.r);
      }
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      if (currentItem) {
        playItem(currentItem, { queue: currentQueue, forceReload: true, autoResume: true });
      }
    });
  }

  if (closeBtn) closeBtn.addEventListener("click", closePlayer);

  // Video Modal bindings
  if (videoEl) {
    videoEl.addEventListener("error", () => {
      if (videoErrorBoxEl) videoErrorBoxEl.hidden = false;
    });
  }
  if (videoCloseBtn) videoCloseBtn.addEventListener("click", closeVideoModal);
  if (videoDoneBtn) videoDoneBtn.addEventListener("click", closeVideoModal);
  if (videoModalEl) {
    videoModalEl.addEventListener("click", (e) => {
      if (e.target === videoModalEl) closeVideoModal();
    });
  }

  window.addEventListener("beforeunload", () => {
    if (currentItem && Number.isFinite(audioEl.currentTime)) {
      playerSaveResumePosition(currentItem.id, audioEl.currentTime, audioEl.duration);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && videoModalEl && !videoModalEl.hidden) {
      closeVideoModal();
    }
  });

  applySpeedUi();

  return {
    playItem,
    handleNonAudioItem,
    close: closePlayer,
    getState() {
      return {
        item: currentItem,
        isPlaying: Boolean(currentItem && !audioEl.paused && !audioEl.ended),
        isLoading
      };
    }
  };
}
