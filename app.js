// app.js — Core Application State, Instant Hebrew Search (<30ms), Views & Bookmarks
// Clean ES module with zero external dependencies & single-file bundle compatibility.

import { createPlayer, buildItemUrl, formatTime, getEffectivePlayMode, getLastPlayed, getResumeMap, isAudioPlayable } from "./player.js";
import { createAuditDrawer } from "./audit.js";

const APP_THEME_KEY = "tora1_theme_v1";
const APP_BOOKMARKS_KEY = "tora1_bookmarks_v1";
const APP_BANNER_DISMISSED_KEY = "tora1_banner_dismissed_v1";
const APP_PAGE_SIZE = 50;

const APP_HEBREW_LETTERS = [
  "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט", "י", "כ",
  "ל", "מ", "נ", "ס", "ע", "פ", "צ", "ק", "ר", "ש", "ת"
];

const APP_TAXONOMY = [
  { id: "parasha", label: "פרשת השבוע", desc: "דרשות ופירושים ל-54 פרשיות התורה לפי חומש", icon: "scroll" },
  { id: "halacha", label: "הלכה", desc: "שבת, כשרות, ברכות, תפילה, הלכה יומית ודינים", icon: "scale" },
  { id: "gemara", label: "גמרא והדף היומי", desc: "שיעורי מסכתות, דף יומי ועיונים בש״ס", icon: "book" },
  { id: "tanach", label: "תנ״ך ומדרש", desc: "נביאים, כתובים, תהילים ופרקי אבות", icon: "feather" },
  { id: "mussar", label: "מוסר ועבודת המידות", desc: "מסילת ישרים, חובות הלבבות, שער הביטחון ומידות", icon: "compass" },
  { id: "emuna", label: "אמונה והשקפה", desc: "השגחה פרטית, ביטחון ושאלות יסוד באמונה", icon: "spark" },
  { id: "chasidut", label: "חסידות ופנימיות", desc: "תניא, ליקוטי מוהר״ן, פנימיות התורה וזוהר", icon: "flame" },
  { id: "shalom_bayit", label: "זוגיות ושלום בית", desc: "בניין הבית היהודי, זוגיות ושידוכים", icon: "home" },
  { id: "chinuch", label: "חינוך ילדים ומשפחה", desc: "הורות, חינוך נוער ואווירה בבית", icon: "family" },
  { id: "moadim", label: "מועדים וזמנים", desc: "אלול, ימים נוראים, חנוכה, פורים, פסח ושבועות", icon: "calendar" },
  { id: "stories", label: "סיפורי צדיקים והיסטוריה", desc: "תולדות גדולי ישראל, מעשיות ודברי ימי עולם", icon: "star" },
  { id: "women", label: "שיעורי תורה לנשים", desc: "מדור ייעודי לשיעורי נשים, בית יהודי וחיזוק", icon: "flower" },
  { id: "general", label: "כללי ושונות", desc: "דרשות כלליות, דברי חיזוק והתעוררות", icon: "grid" }
];

const APP_CHUMASHIM = [
  {
    id: "bereshit",
    label: "בראשית",
    parashot: ["בראשית", "נח", "לך לך", "וירא", "חיי שרה", "תולדות", "ויצא", "וישלח", "וישב", "מקץ", "ויגש", "ויחי"]
  },
  {
    id: "shemot",
    label: "שמות",
    parashot: ["שמות", "וארא", "בא", "בשלח", "יתרו", "משפטים", "תרומה", "תצוה", "כי תשא", "ויקהל", "פקודי"]
  },
  {
    id: "vayikra",
    label: "ויקרא",
    parashot: ["ויקרא", "צו", "שמיני", "תזריע", "מצורע", "אחרי מות", "קדושים", "אמור", "בהר", "בחקותי"]
  },
  {
    id: "bamidbar",
    label: "במדבר",
    parashot: ["במדבר", "נשא", "בהעלותך", "שלח", "קרח", "חקת", "בלק", "פינחס", "מטות", "מסעי"]
  },
  {
    id: "devarim",
    label: "דברים",
    parashot: ["דברים", "ואתחנן", "עקב", "ראה", "שופטים", "כי תצא", "כי תבוא", "נצבים", "וילך", "האזינו", "וזאת הברכה"]
  }
];

const APP_STOP_TITLES = new Set([
  "הרב", "רבי", "ר", "הגאון", "הרבנית", "הרהג", "הרהצ", "מוהר", "מורנו",
  "מרן", "הראשון", "לציון", "שליטא", "זצל", "זל", "עיה", "היו", "תליטא", "זיעא", "המגיד"
]);

const APP_SPELLING_CANON = {
  "אהרון": "אהרן",
  "שלומה": "שלמה",
  "יעקוב": "יעקב",
  "בינימין": "בנימין",
  "שימעון": "שמעון",
  "אליהוא": "אליהו",
  "פינחס": "פנחס",
  "חוקת": "חקת",
  "בחוקותי": "בחקותי",
  "ניצבים": "נצבים",
  "תצווה": "תצוה",
  "בהעלותיך": "בהעלותך",
  "וישלחו": "וישלח",
  "שעור": "שיעור",
  "שעורים": "שיעורים",
  "הלכות": "הלכה",
  "פרשת": "פרשה",
  "פרשיות": "פרשה",
  "נישואין": "נשואין",
  "נישואים": "נשואין",
  "חינוך": "חנוך",
  "תיקון": "תקון",
  "סיפורי": "ספורי",
  "סיפורים": "ספורי",
  "תפילות": "תפילה",
  "ברכות": "ברכה",
  "שבתות": "שבת"
};

const APP_OTHER_DESCRIPTIONS = {
  "עלונים": "עלוני שבת שבועיים, דפי פרשת השבוע וקבצי קריאה להדפסה מתוך האתר.",
  "חוברות וספרים": "חוברות תורניות, קונטרסים וספרי קודש להורדה ולעיון.",
  "תפילות וסגולות": "נוסחי תפילות, פרקי תהילים, תיקונים וסגולות מסודרות.",
  "שידור חי": "עמוד השידורים החיים ושיעורי הווידאו הישירים של תורה אחת.",
  "שירה ופיוט": "פיוטים, ניגונים ושירת קודש לשבתות, חגים וימים נוראים."
};

// ============================================================================
// Pure Utility & Normalization Functions
// ============================================================================

function appEscapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function appFormatNum(n) {
  const num = Number(n);
  return Number.isFinite(num) ? num.toLocaleString("he-IL") : "0";
}

function appSafeStorageGet(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function appSafeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {
    // Ignore private mode / quota errors
  }
}

function normalizeHe(input, stripTitles) {
  if (!input) return "";
  let s = String(input)
    .toLowerCase()
    // Remove Hebrew niqqud & cantillation marks
    .replace(/[\u0591-\u05C7]/g, "")
    // Remove quotes, geresh, gershayim inside acronyms (e.g. שליט"א -> שליטא, תנ"ך -> תנך)
    .replace(/["'״׳`´]/g, "")
    // Replace punctuation & separators with space
    .replace(/[\-–—_.,:;!?()[\]{}/\\|+*=~@#$%^&<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!s) return "";
  const tokens = s.split(" ");
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    if (!tok) continue;
    if (stripTitles && APP_STOP_TITLES.has(tok)) continue;
    if (APP_SPELLING_CANON[tok]) tok = APP_SPELLING_CANON[tok];
    out.push(tok);
  }
  return out.join(" ");
}

function normalizeHeLoose(normStr) {
  if (!normStr) return "";
  return normStr
    .split(" ")
    .map((tok) => {
      if (tok.length <= 2) return tok;
      let t = tok.replace(/יי/g, "י").replace(/וו/g, "ו");
      if (t.length >= 4) {
        // Reduce internal vowel letters (ktiv male -> chaser) for resilient matching
        t = t[0] + t.slice(1, -1).replace(/[וי]/g, "") + t[t.length - 1];
      }
      return t;
    })
    .join(" ");
}

function normalizeParashaKey(name) {
  if (!name) return "";
  const clean = normalizeHe(String(name).replace(/^פרשת\s+/, ""), false);
  return normalizeHeLoose(clean);
}

function getHebrewInitials(name) {
  const cleaned = String(name || "")
    .replace(/^(הרבנית|הרב|רבי|הגאון|ר['׳])\s+/g, "")
    .replace(/["'״׳]/g, "")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "ת";
  if (words.length === 1) return words[0].slice(0, 2);
  return words[0][0] + words[words.length - 1][0];
}

function getRavFirstLetter(rav) {
  const raw = String((rav && (rav.name || rav.display_name)) || "")
    .replace(/^(הרבנית|הרב|רבי|הגאון)\s+/g, "")
    .replace(/[\u0591-\u05C7"'״׳\s]/g, "");
  const ch = raw[0] || "";
  // Map final letters just in case
  const finals = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };
  return finals[ch] || ch;
}

function getTopicSvg(iconName) {
  const icons = {
    scroll: '<path d="M8 3h10a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2h11M8 3a2 2 0 0 0-2 2v12M8 3a2 2 0 0 1 2 2v12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    scale: '<path d="M12 3v18M5 7h14M7 7l-3 7h6L7 7Zm10 0-3 7h6l-3-7ZM8 21h8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    feather: '<path d="M20.2 4.2a4.8 4.8 0 0 0-6.8 0L5 12.6V19h6.4l8.8-8.4a4.8 4.8 0 0 0 0-6.4ZM16 8 4 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    compass: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m16 8-2.5 6.5L7 17l2.5-6.5L16 8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    spark: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    flame: '<path d="M12 3c2 3.2 6 5.8 6 10a6 6 0 1 1-12 0c0-2.4 1.3-4.6 2.8-6.2.4 1.6 1.5 2.5 2.7 2.8C11.2 7.2 11.4 5 12 3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    family: '<path d="M16 21v-2a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 19v2M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm10 10v-1.5a3 3 0 0 0-2.5-2.96M15.5 4.4a3 3 0 0 1 0 5.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16 3v4M8 3v4M3 10h18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    flower: '<circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3.5a3 3 0 0 1 3 3c0 1.4-1.3 2.5-3 3-1.7-.5-3-1.6-3-3a3 3 0 0 1 3-3Zm0 17a3 3 0 0 1-3-3c0-1.4 1.3-2.5 3-3 1.7.5 3 1.6 3 3a3 3 0 0 1-3 3ZM3.5 12a3 3 0 0 1 3-3c1.4 0 2.5 1.3 3 3-.5 1.7-1.6 3-3 3a3 3 0 0 1-3-3Zm17 0a3 3 0 0 1-3 3c-1.4 0-2.5-1.3-3-3 .5-1.7 1.6-3 3-3a3 3 0 0 1 3 3Z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/>'
  };
  return `<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true">${icons[iconName] || icons.book}</svg>`;
}

// ============================================================================
// Application Controller
// ============================================================================

function initTora1App() {
  // Core Data Stores
  let catalog = null;
  let ravById = new Map();
  let seriesById = new Map();
  let itemById = new Map();
  let topicMetaById = new Map();
  let itemsByRav = new Map();
  let itemsBySeries = new Map();
  let parashaCounts = new Map();

  // Pre-normalized Instant Search Index
  let searchIndex = {
    ravs: [],
    series: [],
    items: []
  };

  // Bookmarks Set
  let bookmarks = new Set(
    (appSafeStorageGet(APP_BOOKMARKS_KEY, []) || []).map((id) => String(id))
  );

  // UI Navigation & Filter State
  const state = {
    activeTab: "ravs",        // ravs | topics | series | other
    viewMode: "tab",          // tab | rav | search
    prevTab: "ravs",

    // Rabbis tab
    ravAudience: "all",       // all | general | women
    ravSort: "count",         // count | alpha | series
    ravLetter: "",            // "" or single Hebrew letter

    // Topics tab
    selectedTopic: null,      // topic id or null
    selectedChumash: "bereshit", // all | bereshit | shemot | vayikra | bamidbar | devarim
    selectedParasha: "",      // "" or parasha display name
    topicSearch: "",
    topicRavFilter: "",
    topicFormatFilter: "all", // all | audio | video | other
    topicPage: 1,

    // Series tab
    seriesTopicFilter: "all",
    seriesSort: "count",      // count | alpha
    seriesSearch: "",

    // Rabbi Profile view
    selectedRavId: null,
    ravProfileSearch: "",
    ravProfileTopic: "all",
    ravProfileFormat: "all",
    ravProfilePage: 1,
    openSeriesIds: new Set(),

    // Global Search view & dropdown
    searchQuery: "",
    searchPage: 1,
    dropdownHighlight: -1,
    lastSearchResults: null,

    // Bookmarks drawer
    drawerTab: "saved"        // saved | history
  };

  // DOM References
  const viewRoot = document.getElementById("viewRoot");
  const demoBanner = document.getElementById("demoBanner");
  const demoBannerSummary = document.getElementById("demoBannerSummary");
  const dismissBannerBtn = document.getElementById("dismissBannerBtn");
  const bannerAuditBtn = document.getElementById("bannerAuditBtn");
  const headerAuditBtn = document.getElementById("headerAuditBtn");
  const footerAuditBtn = document.getElementById("footerAuditBtn");
  const brandLink = document.getElementById("brandLink");
  const siteBrandTitle = document.getElementById("siteBrandTitle");
  const heroStatsLine = document.getElementById("heroStatsLine");
  const footerGeneratedAt = document.getElementById("footerGeneratedAt");
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const searchInput = document.getElementById("globalSearchInput");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const searchTimingBadge = document.getElementById("searchTimingBadge");
  const searchDropdown = document.getElementById("searchDropdown");
  const searchWrap = document.getElementById("searchWrap");
  const resumeBanner = document.getElementById("resumeBanner");
  const bookmarksOpenBtn = document.getElementById("bookmarksOpenBtn");
  const bookmarksCountBadge = document.getElementById("bookmarksCountBadge");
  const bookmarksBackdrop = document.getElementById("bookmarksBackdrop");
  const bookmarksCloseBtn = document.getElementById("bookmarksCloseBtn");
  const bookmarksDrawerBody = document.getElementById("bookmarksDrawerBody");
  const drawerSavedCount = document.getElementById("drawerSavedCount");
  const drawerHistoryCount = document.getElementById("drawerHistoryCount");
  const toastRegion = document.getElementById("toastRegion");

  const tabBtns = Array.from(document.querySelectorAll(".main-tab"));

  // ==========================================================================
  // Toasts & Theme
  // ==========================================================================

  function showToast(message) {
    if (!toastRegion) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    toastRegion.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 200ms ease";
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function applyTheme(theme) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute(
        "aria-label",
        resolved === "dark" ? "החלף למצב יום" : "החלף למצב לילה"
      );
      themeToggleBtn.setAttribute(
        "title",
        resolved === "dark" ? "עבור למצב יום" : "עבור למצב לילה"
      );
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", resolved === "dark" ? "#11161D" : "#16324F");
    }
  }

  const initialTheme = appSafeStorageGet(APP_THEME_KEY, "light");
  applyTheme(initialTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      appSafeStorageSet(APP_THEME_KEY, next);
      applyTheme(next);
    });
  }

  // Dismissible Top Banner
  try {
    if (window.sessionStorage.getItem(APP_BANNER_DISMISSED_KEY) === "1" && demoBanner) {
      demoBanner.hidden = true;
    }
  } catch (_) {}

  if (dismissBannerBtn && demoBanner) {
    dismissBannerBtn.addEventListener("click", () => {
      demoBanner.hidden = true;
      try {
        window.sessionStorage.setItem(APP_BANNER_DISMISSED_KEY, "1");
      } catch (_) {}
    });
  }

  // ==========================================================================
  // Player & Audit Modules Initialization
  // ==========================================================================

  const player = createPlayer({
    getCatalog: () => catalog,
    getRavById: (id) => ravById.get(id) || null,
    getSeriesById: (id) => seriesById.get(id) || null,
    getSeriesItems: (seriesId) => itemsBySeries.get(seriesId) || [],
    onOpenRav: (ravId) => openRavProfile(ravId),
    onStateChange: (pState) => {
      syncPlayingRowIndicators(pState);
      if (pState.isVisible && resumeBanner) {
        resumeBanner.hidden = true;
      }
      if (bookmarksBackdrop && !bookmarksBackdrop.hidden && state.drawerTab === "history") {
        renderBookmarksDrawerBody();
      }
    },
    showToast
  });

  const auditDrawer = createAuditDrawer({
    getCatalog: () => catalog,
    showToast
  });

  [bannerAuditBtn, headerAuditBtn, footerAuditBtn].forEach((btn) => {
    if (btn) {
      btn.addEventListener("click", () => auditDrawer.open(btn));
    }
  });

  // ==========================================================================
  // Catalog Ingestion & Search Index Construction
  // ==========================================================================

  function ingestCatalog(data) {
    catalog = data;
    ravById = new Map();
    seriesById = new Map();
    itemById = new Map();
    topicMetaById = new Map();
    itemsByRav = new Map();
    itemsBySeries = new Map();
    parashaCounts = new Map();

    // Seed all 13 fixed taxonomy topics first
    const catalogTopicsMap = new Map();
    (data.topics || []).forEach((t) => catalogTopicsMap.set(t.id, t));

    const mergedTopics = APP_TAXONOMY.map((base) => {
      const fromCat = catalogTopicsMap.get(base.id);
      const merged = {
        id: base.id,
        label: (fromCat && fromCat.label) || base.label,
        desc: base.desc,
        icon: (fromCat && fromCat.icon) || base.icon,
        count: (fromCat && typeof fromCat.count === "number") ? fromCat.count : 0,
        _computedCount: 0
      };
      topicMetaById.set(base.id, merged);
      return merged;
    });

    // Index rabbis
    (data.ravs || []).forEach((r) => {
      const enriched = {
        ...r,
        unclassified: Boolean(
          r.unclassified ||
          r.id === 0 ||
          /לא ממוין|ממתין לשיוך|לא מזוהה/.test(r.name || r.display_name || "")
        )
      };
      ravById.set(enriched.id, enriched);
      itemsByRav.set(enriched.id, []);
    });

    // Index series
    (data.series || []).forEach((s) => {
      seriesById.set(s.id, s);
      itemsBySeries.set(s.id, []);
    });

    // Index items
    const items = data.items || [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      itemById.set(it.id, it);

      if (!itemsByRav.has(it.r)) itemsByRav.set(it.r, []);
      itemsByRav.get(it.r).push(it);

      if (it.s != null) {
        if (!itemsBySeries.has(it.s)) itemsBySeries.set(it.s, []);
        itemsBySeries.get(it.s).push(it);
      }

      const tp = topicMetaById.get(it.tp) || topicMetaById.get("general");
      if (tp) tp._computedCount += 1;

      if (it.pr) {
        const pk = normalizeParashaKey(it.pr);
        parashaCounts.set(pk, (parashaCounts.get(pk) || 0) + 1);
      }
    }

    // Sort series episodes naturally by ep asc, then title
    itemsBySeries.forEach((arr) => {
      arr.sort((a, b) => {
        const ea = a.ep != null ? Number(a.ep) : 999999;
        const eb = b.ep != null ? Number(b.ep) : 999999;
        if (ea !== eb) return ea - eb;
        return String(a.t || "").localeCompare(String(b.t || ""), "he");
      });
    });

    // Sync computed counts as safe fallbacks if omitted by compiler
    ravById.forEach((rav, rid) => {
      const rItems = itemsByRav.get(rid) || [];
      if (rav.item_count == null) rav.item_count = rItems.length;
      if (rav.series_count == null) {
        let sc = 0;
        seriesById.forEach((s) => { if (s.rav_id === rid) sc++; });
        rav.series_count = sc;
      }
    });
    seriesById.forEach((s, sid) => {
      if (s.item_count == null) s.item_count = (itemsBySeries.get(sid) || []).length;
    });

    // Sync topic counts: if catalog didn't populate counts, use computed counts
    mergedTopics.forEach((tp) => {
      if (!tp.count && tp._computedCount > 0) {
        tp.count = tp._computedCount;
      }
    });
    catalog.topics = mergedTopics;

    // Build pre-normalized search index (<30ms query execution)
    const idxRavs = [];
    ravById.forEach((rav) => {
      const norm = normalizeHe(`${rav.display_name || ""} ${rav.name || ""}`, true);
      idxRavs.push({ rav, norm, loose: normalizeHeLoose(norm) });
    });

    const idxSeries = [];
    seriesById.forEach((s) => {
      const rav = ravById.get(s.rav_id);
      const topic = topicMetaById.get(s.topic_id);
      const ravName = rav ? rav.display_name : "";
      const topicLabel = topic ? topic.label : "";
      const norm = normalizeHe(`${s.title || ""} ${ravName} ${topicLabel}`, true);
      idxSeries.push({ series: s, ravName, topicLabel, norm, loose: normalizeHeLoose(norm) });
    });

    const idxItems = new Array(items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const rav = ravById.get(it.r);
      const topic = topicMetaById.get(it.tp);
      const series = it.s != null ? seriesById.get(it.s) : null;
      const normTitle = normalizeHe(it.t || "", true);
      const normAll = normalizeHe(
        `${it.t || ""} ${rav ? rav.name : ""} ${series ? series.title : ""} ${topic ? topic.label : ""} ${it.pr || ""}`,
        true
      );
      idxItems[i] = {
        item: it,
        normTitle,
        looseTitle: normalizeHeLoose(normTitle),
        normAll,
        looseAll: normalizeHeLoose(normAll)
      };
    }

    searchIndex = { ravs: idxRavs, series: idxSeries, items: idxItems };
    updateGlobalChrome();
  }

  function updateGlobalChrome() {
    if (!catalog) return;
    const audit = catalog.audit || {};
    const organizedCount = audit.total_items_organized || (catalog.items ? catalog.items.length : 0);
    const deadCount = audit.dead_links_removed || 0;
    const realRavCount = Array.from(ravById.values()).filter((r) => !r.unclassified).length;
    const seriesCount = seriesById.size;
    const otherCount = (catalog.other_sections || []).length;

    if (catalog.site_title && siteBrandTitle) {
      const shortTitle = catalog.site_title.split("—")[0].trim();
      siteBrandTitle.textContent = shortTitle || "תורה אחת";
      document.title = catalog.site_title;
    }

    if (demoBannerSummary) {
      demoBannerSummary.innerHTML = `
        <strong>תצוגה מקדימה (דמו אוטומטי):</strong>
        <span class="tabular-nums">${appFormatNum(organizedCount)}</span> שיעורים סודרו אוטומטית
        <span aria-hidden="true">|</span>
        <span class="tabular-nums">${appFormatNum(deadCount)}</span> קישורים מתים נוקו
      `;
    }

    if (heroStatsLine) {
      const itemTotal = catalog.items ? catalog.items.length : 0;
      heroStatsLine.textContent = `${appFormatNum(realRavCount)} רבנים • ${appFormatNum(seriesCount)} סדרות • ${appFormatNum(itemTotal)} שיעורים זמינים להאזנה ישירה`;
    }

    const tabCountRavs = document.getElementById("tabCountRavs");
    const tabCountTopics = document.getElementById("tabCountTopics");
    const tabCountSeries = document.getElementById("tabCountSeries");
    const tabCountOther = document.getElementById("tabCountOther");
    if (tabCountRavs) tabCountRavs.textContent = appFormatNum(realRavCount);
    if (tabCountTopics) tabCountTopics.textContent = "13";
    if (tabCountSeries) tabCountSeries.textContent = appFormatNum(seriesCount);
    if (tabCountOther) tabCountOther.textContent = appFormatNum(otherCount);

    if (footerGeneratedAt && catalog.generated_at) {
      try {
        const dt = new Date(catalog.generated_at);
        if (!Number.isNaN(dt.getTime())) {
          footerGeneratedAt.textContent = `עודכן: ${dt.toLocaleDateString("he-IL")}`;
        }
      } catch (_) {}
    }

    updateBookmarksBadge();
    renderResumeBanner();
  }

  function lookupById(map, rawId) {
    if (rawId == null) return null;
    if (map.has(rawId)) return map.get(rawId);
    const num = Number(rawId);
    if (Number.isFinite(num) && map.has(num)) return map.get(num);
    return map.get(String(rawId)) || null;
  }

  function renderResumeBanner() {
    if (!resumeBanner || !catalog) return;
    const last = getLastPlayed();
    if (!last || last.itemId == null) {
      resumeBanner.hidden = true;
      return;
    }
    const item = lookupById(itemById, last.itemId);
    if (!item || !isAudioPlayable(item)) {
      resumeBanner.hidden = true;
      return;
    }
    const pos = getResumeMap()[String(item.id)];
    const rav = ravById.get(item.r);
    const timeLabel = pos && pos.t > 5 ? `עצרת ב-${formatTime(pos.t)}` : "שיעור אחרון שהאזנת לו";

    resumeBanner.innerHTML = `
      <div class="resume-banner__info">
        <div class="resume-banner__label">המשך האזנה • <span class="tabular-nums">${appEscapeHtml(timeLabel)}</span></div>
        <div class="resume-banner__title">${appEscapeHtml(item.t)}${rav ? ` — ${appEscapeHtml(rav.display_name)}` : ""}</div>
      </div>
      <div class="resume-banner__actions">
        <button type="button" class="btn btn--primary btn--sm" data-action="resume-last" data-item-id="${item.id}">
          <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>
          <span>המשך האזנה</span>
        </button>
        <button type="button" class="icon-btn icon-btn--sm" data-action="hide-resume" aria-label="הסתר תזכורת המשך האזנה">
          <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </div>
    `;
    resumeBanner.hidden = false;
  }

  // ==========================================================================
  // Instant Hebrew Search Engine (< 30ms)
  // ==========================================================================

  function runInstantSearch(rawQuery) {
    const t0 = performance.now();
    const normQ = normalizeHe(rawQuery, true);
    if (!normQ) {
      return { query: rawQuery, ravs: [], series: [], items: [], total: 0, elapsedMs: 0 };
    }

    const tokens = normQ.split(" ").filter(Boolean);
    const looseTokens = tokens.map((t) => normalizeHeLoose(t));

    // Score helper: returns 0 if no match, > 0 for match strength
    function scoreEntry(normText, looseText, normTitle, looseTitle) {
      let score = 0;
      for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        const ltok = looseTokens[i];
        if (normText.includes(tok)) {
          score += 10;
          if (normTitle && normTitle.startsWith(tok)) score += 12;
          else if (normTitle && normTitle.includes(tok)) score += 6;
        } else if (ltok && looseText.includes(ltok)) {
          score += 5;
          if (looseTitle && looseTitle.includes(ltok)) score += 3;
        } else {
          return 0;
        }
      }
      return score;
    }

    const matchedRavs = [];
    for (let i = 0; i < searchIndex.ravs.length; i++) {
      const e = searchIndex.ravs[i];
      const sc = scoreEntry(e.norm, e.loose, e.norm, e.loose);
      if (sc > 0) matchedRavs.push({ rav: e.rav, score: sc + Math.min(5, (e.rav.item_count || 0) / 100) });
    }
    matchedRavs.sort((a, b) => b.score - a.score);

    const matchedSeries = [];
    for (let i = 0; i < searchIndex.series.length; i++) {
      const e = searchIndex.series[i];
      const sc = scoreEntry(e.norm, e.loose, e.norm, e.loose);
      if (sc > 0) matchedSeries.push({ series: e.series, ravName: e.ravName, topicLabel: e.topicLabel, score: sc });
    }
    matchedSeries.sort((a, b) => b.score - a.score);

    const matchedItems = [];
    for (let i = 0; i < searchIndex.items.length; i++) {
      const e = searchIndex.items[i];
      const sc = scoreEntry(e.normAll, e.looseAll, e.normTitle, e.looseTitle);
      if (sc > 0) matchedItems.push({ item: e.item, score: sc });
    }
    matchedItems.sort((a, b) => b.score - a.score);

    const elapsedMs = Math.max(0.1, performance.now() - t0);
    return {
      query: rawQuery,
      ravs: matchedRavs.map((x) => x.rav),
      series: matchedSeries.map((x) => x.series),
      items: matchedItems.map((x) => x.item),
      total: matchedRavs.length + matchedSeries.length + matchedItems.length,
      elapsedMs
    };
  }

  function renderSearchDropdown(res) {
    if (!searchDropdown) return;
    state.lastSearchResults = res;
    state.dropdownHighlight = -1;

    if (!res || !res.query || !res.query.trim()) {
      searchDropdown.hidden = true;
      searchInput.setAttribute("aria-expanded", "false");
      if (searchTimingBadge) searchTimingBadge.hidden = true;
      return;
    }

    if (searchTimingBadge) {
      const msLabel = res.elapsedMs < 1 ? "<1 ms" : `${Math.round(res.elapsedMs)} ms`;
      searchTimingBadge.textContent = `${appFormatNum(res.total)} תוצאות • ${msLabel}`;
      searchTimingBadge.hidden = false;
    }

    if (res.total === 0) {
      searchDropdown.innerHTML = `
        <div class="search-empty">
          לא נמצאו תוצאות עבור <strong>״${appEscapeHtml(res.query)}״</strong>.<br>
          נסו לחפש שם רב, שם פרשה (למשל ״יתרו״) או נושא (למשל ״שלום בית״).
        </div>
      `;
      searchDropdown.hidden = false;
      searchInput.setAttribute("aria-expanded", "true");
      return;
    }

    const parts = [];

    if (res.ravs.length > 0) {
      const topRavs = res.ravs.slice(0, 5);
      parts.push(`
        <div class="search-group">
          <div class="search-group__title">
            <span>רבנים</span>
            <span class="tabular-nums">${appFormatNum(res.ravs.length)}</span>
          </div>
          ${topRavs
            .map(
              (r) => `
            <button type="button" class="search-hit" role="option" data-search-hit="rav" data-rav-id="${r.id}">
              <div class="search-hit__main">
                <div class="search-hit__title">${appEscapeHtml(r.display_name)}</div>
                <div class="search-hit__meta tabular-nums">
                  <span>${appFormatNum(r.item_count)} שיעורים</span>
                  ${r.series_count ? `<span>• ${appFormatNum(r.series_count)} סדרות</span>` : ""}
                  ${r.audience === "women" ? '<span class="badge badge--gold">לנשים</span>' : ""}
                </div>
              </div>
              <span class="badge badge--primary">פרופיל רב</span>
            </button>
          `
            )
            .join("")}
        </div>
      `);
    }

    if (res.series.length > 0) {
      const topSeries = res.series.slice(0, 5);
      parts.push(`
        <div class="search-group">
          <div class="search-group__title">
            <span>סדרות שיעורים</span>
            <span class="tabular-nums">${appFormatNum(res.series.length)}</span>
          </div>
          ${topSeries
            .map((s) => {
              const rav = ravById.get(s.rav_id);
              return `
                <button type="button" class="search-hit" role="option" data-search-hit="series" data-series-id="${s.id}" data-rav-id="${s.rav_id}">
                  <div class="search-hit__main">
                    <div class="search-hit__title">${appEscapeHtml(s.title)}</div>
                    <div class="search-hit__meta">
                      <span>${appEscapeHtml(rav ? rav.display_name : "")}</span>
                      <span class="tabular-nums">• ${appFormatNum(s.item_count)} שיעורים</span>
                    </div>
                  </div>
                  <span class="badge badge--gold">סדרה</span>
                </button>
              `;
            })
            .join("")}
        </div>
      `);
    }

    if (res.items.length > 0) {
      const topItems = res.items.slice(0, 8);
      parts.push(`
        <div class="search-group">
          <div class="search-group__title">
            <span>שיעורים</span>
            <span class="tabular-nums">${appFormatNum(res.items.length)}</span>
          </div>
          ${topItems
            .map((it) => {
              const rav = ravById.get(it.r);
              const tp = topicMetaById.get(it.tp);
              const mode = getEffectivePlayMode(it);
              const modeBadge = mode === "audio" ? "▶ האזן" : mode === "video_inline" ? "וידאו" : mode === "external" ? "קישור" : "הורדה";
              return `
                <button type="button" class="search-hit" role="option" data-search-hit="item" data-item-id="${it.id}">
                  <div class="search-hit__main">
                    <div class="search-hit__title">${appEscapeHtml(it.t)}</div>
                    <div class="search-hit__meta">
                      <span>${appEscapeHtml(rav ? rav.display_name : "")}</span>
                      ${tp ? `<span>• ${appEscapeHtml(tp.label)}</span>` : ""}
                      ${it.pr ? `<span>• פרשת ${appEscapeHtml(it.pr)}</span>` : ""}
                    </div>
                  </div>
                  <span class="badge ${mode === "audio" ? "badge--ok" : "badge--neutral"}">${modeBadge}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      `);
    }

    parts.push(`
      <div class="search-dropdown__footer">
        <span class="results-summary tabular-nums">סה״כ ${appFormatNum(res.total)} התאמות ב-${res.elapsedMs < 1 ? "פחות מ-1" : Math.round(res.elapsedMs)} אלפיות שנייה</span>
        <button type="button" class="btn btn--primary btn--xs" data-action="open-full-search">הצג את כל התוצאות</button>
      </div>
    `);

    searchDropdown.innerHTML = parts.join("");
    searchDropdown.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
  }

  function closeSearchDropdown() {
    if (searchDropdown) searchDropdown.hidden = true;
    if (searchInput) searchInput.setAttribute("aria-expanded", "false");
    state.dropdownHighlight = -1;
  }

  function openFullSearchView(query) {
    state.searchQuery = query;
    state.searchPage = 1;
    state.viewMode = "search";
    closeSearchDropdown();
    if (searchInput && searchInput.value !== query) {
      searchInput.value = query;
    }
    if (searchClearBtn) searchClearBtn.hidden = !query;
    syncActiveTabStyles();
    renderCurrentView();
  }

  // ==========================================================================
  // Bookmarks Management
  // ==========================================================================

  function saveBookmarksToStorage() {
    appSafeStorageSet(APP_BOOKMARKS_KEY, Array.from(bookmarks));
    updateBookmarksBadge();
  }

  function updateBookmarksBadge() {
    if (!bookmarksCountBadge) return;
    const count = bookmarks.size;
    bookmarksCountBadge.textContent = appFormatNum(count);
    bookmarksCountBadge.hidden = count === 0;
  }

  function toggleBookmark(itemId) {
    const key = String(itemId);
    let added = false;
    if (bookmarks.has(key)) {
      bookmarks.delete(key);
    } else {
      bookmarks.add(key);
      added = true;
    }
    saveBookmarksToStorage();
    showToast(added ? "השיעור נשמר ברשימת ״השיעורים ששמרתי״" : "השיעור הוסר מהסימניות");

    // Update all matching bookmark buttons in DOM immediately
    document.querySelectorAll(`[data-action="toggle-bookmark"][data-item-id="${key}"]`).forEach((btn) => {
      btn.classList.toggle("is-active", added);
      btn.setAttribute("aria-pressed", String(added));
      btn.setAttribute("title", added ? "הסר מהשיעורים ששמרתי" : "שמור לשיעורים שלי");
    });

    if (bookmarksBackdrop && !bookmarksBackdrop.hidden) {
      renderBookmarksDrawerBody();
    }
  }

  function openBookmarksDrawer() {
    renderBookmarksDrawerBody();
    if (bookmarksBackdrop) {
      bookmarksBackdrop.hidden = false;
      document.body.classList.add("modal-open");
      if (bookmarksCloseBtn) bookmarksCloseBtn.focus();
    }
  }

  function closeBookmarksDrawer() {
    if (!bookmarksBackdrop || bookmarksBackdrop.hidden) return;
    bookmarksBackdrop.hidden = true;
    document.body.classList.remove("modal-open");
    if (bookmarksOpenBtn) bookmarksOpenBtn.focus();
  }

  function renderBookmarksDrawerBody() {
    if (!bookmarksDrawerBody || !catalog) return;

    const savedItems = Array.from(bookmarks)
      .map((id) => itemById.get(Number(id)) || itemById.get(id))
      .filter(Boolean);

    const resumeMap = getResumeMap();
    const historyItems = Object.entries(resumeMap)
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
      .map(([id, meta]) => ({
        item: itemById.get(Number(id)) || itemById.get(id),
        meta
      }))
      .filter((x) => x.item);

    if (drawerSavedCount) drawerSavedCount.textContent = appFormatNum(savedItems.length);
    if (drawerHistoryCount) drawerHistoryCount.textContent = appFormatNum(historyItems.length);

    document.querySelectorAll(".drawer-tab").forEach((tab) => {
      const active = tab.getAttribute("data-drawer-tab") === state.drawerTab;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    if (state.drawerTab === "saved") {
      if (savedItems.length === 0) {
        bookmarksDrawerBody.innerHTML = `
          <div class="empty-state">
            <div class="empty-state__title">עדיין לא שמרת שיעורים</div>
            <p>לחצו על סמל הסימנייה בכל שיעור כדי לשמור אותו כאן לגישה מהירה להאזנה חוזרת.</p>
          </div>
        `;
        return;
      }
      bookmarksDrawerBody.innerHTML = `
        <div class="lesson-list">
          ${savedItems.map((it) => renderLessonRowHtml(it, { showRav: true, compact: true })).join("")}
        </div>
      `;
    } else {
      if (historyItems.length === 0) {
        bookmarksDrawerBody.innerHTML = `
          <div class="empty-state">
            <div class="empty-state__title">אין עדיין היסטוריית האזנה</div>
            <p>ברגע שתתחילו להאזין לשיעור, נקודת העצירה שלכם תישמר כאן אוטומטית.</p>
          </div>
        `;
        return;
      }
      bookmarksDrawerBody.innerHTML = `
        <div class="lesson-list">
          ${historyItems.map((h) => renderLessonRowHtml(h.item, { showRav: true, compact: true })).join("")}
        </div>
      `;
    }
  }

  // ==========================================================================
  // Shared Component Renderers (Avatar, Lesson Row, Pagination)
  // ==========================================================================

  function renderAvatarHtml(rav, large) {
    const sizeCls = large ? "avatar--lg" : "";
    const toneCls = rav.unclassified ? "avatar--unclassified" : `avatar--tone-${Math.abs(Number(rav.id) || 0) % 5}`;
    const initials = rav.unclassified ? "?" : getHebrewInitials(rav.name || rav.display_name);

    if (rav.photo_url && /^https?:\/\//i.test(rav.photo_url)) {
      return `
        <span class="avatar ${sizeCls} ${toneCls}" data-fallback-initials="${appEscapeHtml(initials)}">
          <img src="${appEscapeHtml(rav.photo_url)}" alt="${appEscapeHtml(rav.display_name)}" loading="lazy">
        </span>
      `;
    }

    return `<span class="avatar ${sizeCls} ${toneCls}" aria-hidden="true">${appEscapeHtml(initials)}</span>`;
  }

  function renderLessonRowHtml(item, opts) {
    const options = opts || {};
    const pState = player.getState();
    const isCurrent = Boolean(pState.item && pState.item.id === item.id);
    const isPlaying = Boolean(isCurrent && pState.isPlaying);
    const mode = getEffectivePlayMode(item);
    const isBookmarked = bookmarks.has(String(item.id));
    const url = buildItemUrl(item, catalog ? catalog.shares : {});
    const rav = ravById.get(item.r);
    const topic = topicMetaById.get(item.tp);
    const resumeEntry = getResumeMap()[String(item.id)];

    let playBtnClass = "lesson-play-btn";
    let playIconSvg = '<path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/>';
    let playAria = `הפעל שיעור: ${item.t}`;

    if (mode === "audio") {
      if (isPlaying) {
        playIconSvg = '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>';
        playAria = `השהה שיעור: ${item.t}`;
      }
    } else if (mode === "video_inline") {
      playBtnClass += " lesson-play-btn--video";
      playIconSvg = '<rect x="3" y="6" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="m16 10 5-3v10l-5-3v-4Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>';
      playAria = `צפה בווידאו: ${item.t}`;
    } else if (mode === "external") {
      playBtnClass += " lesson-play-btn--external";
      playIconSvg = '<path d="M14 4h6v6M10 14 20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>';
      playAria = `פתח קישור חיצוני: ${item.t}`;
    } else {
      playBtnClass += " lesson-play-btn--download";
      playIconSvg = '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>';
      playAria = `הורד קובץ: ${item.t}`;
    }

    const extLabel = item.ext ? item.ext.toUpperCase() : (mode === "external" ? "קישור חיצוני" : "קובץ");
    const modeTag = mode === "video_inline"
      ? `וידאו ${extLabel}`
      : mode === "archive"
        ? `ארכיון ${extLabel}`
        : mode === "external"
          ? "קישור חיצוני"
          : mode === "download_only"
            ? `${extLabel} (להורדה)`
            : extLabel;

    const eqHtml = isPlaying
      ? '<span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>'
      : "";

    const seriesIdAttr = options.seriesId != null ? `data-series-id="${options.seriesId}"` : "";

    return `
      <div class="lesson-row ${isCurrent ? "is-playing" : ""}" data-row-item-id="${item.id}">
        <button type="button" class="${playBtnClass}" data-action="play-item" data-item-id="${item.id}" ${seriesIdAttr} aria-label="${appEscapeHtml(playAria)}" title="${appEscapeHtml(playAria)}">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${playIconSvg}</svg>
        </button>

        <div class="lesson-row__main">
          <div class="lesson-row__title-line">
            ${item.ep != null && options.showEp !== false ? `<span class="lesson-ep-num tabular-nums">פרק ${appEscapeHtml(item.ep)}</span>` : ""}
            <span class="lesson-row__title">${appEscapeHtml(item.t || item.f)}</span>
            ${eqHtml}
          </div>
          <div class="lesson-row__meta">
            ${options.showRav && rav ? `<button type="button" class="lesson-row__rav-link" data-action="open-rav" data-rav-id="${rav.id}">${appEscapeHtml(rav.display_name)}</button>` : ""}
            ${topic && options.showTopic !== false ? `<span class="badge badge--neutral">${appEscapeHtml(topic.label)}</span>` : ""}
            ${item.pr ? `<span class="badge badge--gold">פרשת ${appEscapeHtml(item.pr)}</span>` : ""}
            <span class="badge ${mode === "audio" ? "badge--primary" : "badge--neutral"}">${appEscapeHtml(modeTag)}</span>
            ${item.mb ? `<span class="tabular-nums">${appEscapeHtml(item.mb)} MB</span>` : ""}
            ${resumeEntry && resumeEntry.t > 5 ? `<span class="badge badge--ok tabular-nums">המשך מ-${formatTime(resumeEntry.t)}</span>` : ""}
            ${item.mb_by === "voiceprint" ? '<span class="badge badge--ok" title="זוהה ואומת באמצעות טביעת קול">מאומת קולית</span>' : ""}
          </div>
        </div>

        <div class="lesson-row__actions">
          <button
            type="button"
            class="icon-btn icon-btn--sm ${isBookmarked ? "is-active" : ""}"
            data-action="toggle-bookmark"
            data-item-id="${item.id}"
            aria-pressed="${isBookmarked}"
            aria-label="${isBookmarked ? "הסר מהשיעורים ששמרתי" : "שמור לשיעורים שלי"}"
            title="${isBookmarked ? "הסר מהשיעורים ששמרתי" : "שמור לשיעורים שלי"}"
          >
            <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4.5L5 21V5a1 1 0 0 1 1-1Z" fill="${isBookmarked ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
            </svg>
          </button>

          <a
            class="icon-btn icon-btn--sm"
            href="${appEscapeHtml(url)}"
            target="_blank"
            rel="noopener noreferrer"
            ${mode !== "external" ? `download="${appEscapeHtml(item.f || "")}"` : ""}
            aria-label="${mode === "external" ? "פתח קישור חיצוני" : "הורדה ישירה"}"
            title="${mode === "external" ? "פתח קישור חיצוני" : "הורדה ישירה"}"
          >
            <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true">
              ${mode === "external"
                ? '<path d="M14 4h6v6M10 14 20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
                : '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'}
            </svg>
          </a>
        </div>
      </div>
    `;
  }

  function renderPaginationHtml(totalItems, currentPage, pageTarget) {
    const totalPages = Math.ceil(totalItems / APP_PAGE_SIZE);
    if (totalPages <= 1) return "";

    const start = (currentPage - 1) * APP_PAGE_SIZE + 1;
    const end = Math.min(totalItems, currentPage * APP_PAGE_SIZE);

    const pages = [];
    const maxButtons = 7;
    let first = Math.max(1, currentPage - 2);
    let last = Math.min(totalPages, first + maxButtons - 1);
    if (last - first < maxButtons - 1) {
      first = Math.max(1, last - maxButtons + 1);
    }

    if (first > 1) {
      pages.push(1);
      if (first > 2) pages.push("...");
    }
    for (let p = first; p <= last; p++) pages.push(p);
    if (last < totalPages) {
      if (last < totalPages - 1) pages.push("...");
      pages.push(totalPages);
    }

    return `
      <div class="pagination" aria-label="דפדוף בין עמודי שיעורים">
        <span class="results-summary tabular-nums">מציג ${appFormatNum(start)}–${appFormatNum(end)} מתוך ${appFormatNum(totalItems)} שיעורים</span>
        <div class="pagination__controls">
          <button type="button" class="page-btn" data-action="change-page" data-page-target="${pageTarget}" data-page="${currentPage - 1}" ${currentPage <= 1 ? "disabled" : ""}>הקודם</button>
          ${pages
            .map((p) =>
              p === "..."
                ? '<span style="padding: 0 4px; color: var(--text-muted)">…</span>'
                : `<button type="button" class="page-btn tabular-nums ${p === currentPage ? "is-active" : ""}" data-action="change-page" data-page-target="${pageTarget}" data-page="${p}">${p}</button>`
            )
            .join("")}
          <button type="button" class="page-btn" data-action="change-page" data-page-target="${pageTarget}" data-page="${currentPage + 1}" ${currentPage >= totalPages ? "disabled" : ""}>הבא</button>
        </div>
      </div>
    `;
  }

  function syncPlayingRowIndicators(pState) {
    const activeId = pState.item ? String(pState.item.id) : null;
    document.querySelectorAll(".lesson-row[data-row-item-id]").forEach((row) => {
      const rowId = row.getAttribute("data-row-item-id");
      const isActive = activeId !== null && rowId === activeId;
      row.classList.toggle("is-playing", isActive);
      const item = itemById.get(Number(rowId)) || itemById.get(rowId);
      if (!item || !isAudioPlayable(item)) return;

      const btn = row.querySelector(".lesson-play-btn");
      if (btn) {
        const showPause = isActive && pState.isPlaying;
        btn.innerHTML = showPause
          ? '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>'
          : '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>';
      }

      const titleLine = row.querySelector(".lesson-row__title-line");
      if (titleLine) {
        const existingEq = titleLine.querySelector(".eq-bars");
        if (isActive && pState.isPlaying) {
          if (!existingEq) {
            const span = document.createElement("span");
            span.className = "eq-bars";
            span.setAttribute("aria-hidden", "true");
            span.innerHTML = "<span></span><span></span><span></span>";
            titleLine.appendChild(span);
          }
        } else if (existingEq) {
          existingEq.remove();
        }
      }
    });
  }

  // ==========================================================================
  // Tab 1: Rabbis Directory
  // ==========================================================================

  function renderRavsTab() {
    const allRavs = Array.from(ravById.values());

    // Filter by audience
    const audienceFiltered = allRavs.filter((r) => {
      if (state.ravAudience === "all") return true;
      if (state.ravAudience === "women") return r.audience === "women";
      return r.audience !== "women";
    });

    // Compute available starting letters for Alef-Bet bar
    const availableLetters = new Set();
    audienceFiltered.forEach((r) => {
      if (r.unclassified) return;
      const letter = getRavFirstLetter(r);
      if (letter) availableLetters.add(letter);
    });

    // Filter by selected letter
    let list = audienceFiltered.filter((r) => {
      if (!state.ravLetter) return true;
      if (r.unclassified) return false;
      return getRavFirstLetter(r) === state.ravLetter;
    });

    // Sort (always keep unclassified bucket cleanly at the end)
    list.sort((a, b) => {
      if (a.unclassified !== b.unclassified) return a.unclassified ? 1 : -1;
      if (state.ravSort === "alpha") {
        return String(a.name || a.display_name).localeCompare(String(b.name || b.display_name), "he");
      }
      if (state.ravSort === "series") {
        const ds = (b.series_count || 0) - (a.series_count || 0);
        if (ds !== 0) return ds;
      }
      return (b.item_count || 0) - (a.item_count || 0);
    });

    const alefBetHtml = `
      <div class="alefbet-bar" role="navigation" aria-label="סינון רבנים לפי אות א-ת">
        <button type="button" class="alefbet-btn alefbet-btn--all ${!state.ravLetter ? "is-active" : ""}" data-action="set-letter" data-letter="">הכל</button>
        ${APP_HEBREW_LETTERS.map((ch) => {
          const enabled = availableLetters.has(ch);
          const active = state.ravLetter === ch;
          return `<button type="button" class="alefbet-btn ${active ? "is-active" : ""}" data-action="set-letter" data-letter="${ch}" ${enabled ? "" : "disabled"}>${ch}</button>`;
        }).join("")}
      </div>
    `;

    const cardsHtml = list.length > 0
      ? `
        <div class="rav-grid">
          ${list
            .map((r) => {
              const topTopics = (r.top_topics || []).slice(0, 2);
              const isVerified = r.verified_by && /voiceprint/i.test(r.verified_by);
              return `
                <button type="button" class="rav-card ${r.unclassified ? "rav-card--unclassified" : ""}" data-action="open-rav" data-rav-id="${r.id}">
                  <div class="rav-card__top">
                    ${renderAvatarHtml(r, false)}
                    <div class="rav-card__head">
                      <div class="rav-card__name">
                        <span>${appEscapeHtml(r.display_name)}</span>
                        ${isVerified ? '<span class="verified-dot" title="מאומת קולית ומיפוי AI"><svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12.5 11.2 14.7 15.5 9.5M12 3l7.5 3.5V12c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6.5L12 3Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : ""}
                      </div>
                      <div class="rav-card__counts tabular-nums">
                        ${appFormatNum(r.item_count)} שיעורים${r.series_count ? ` • ${appFormatNum(r.series_count)} סדרות` : ""}
                      </div>
                    </div>
                  </div>
                  <div class="rav-card__tags">
                    ${r.audience === "women" ? '<span class="badge badge--gold">לנשים</span>' : ""}
                    ${r.unclassified ? '<span class="badge badge--warn">ממתין לשיוך</span>' : ""}
                    ${topTopics
                      .map((tpId) => {
                        const meta = topicMetaById.get(tpId);
                        return meta ? `<span class="badge badge--neutral">${appEscapeHtml(meta.label)}</span>` : "";
                      })
                      .join("")}
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      `
      : `
        <div class="empty-state">
          <div class="empty-state__title">לא נמצאו רבנים בסינון הנוכחי</div>
          <p>נסו לבחור אות אחרת או לאפס את הסינון ל״הכל״.</p>
        </div>
      `;

    viewRoot.innerHTML = `
      <div class="section-toolbar">
        <div class="toolbar-group">
          <div class="segmented" role="group" aria-label="סינון לפי קהל יעד">
            <button type="button" class="segmented__btn ${state.ravAudience === "all" ? "is-active" : ""}" data-action="set-audience" data-audience="all">הכל</button>
            <button type="button" class="segmented__btn ${state.ravAudience === "general" ? "is-active" : ""}" data-action="set-audience" data-audience="general">כללי</button>
            <button type="button" class="segmented__btn ${state.ravAudience === "women" ? "is-active" : ""}" data-action="set-audience" data-audience="women">לנשים</button>
          </div>
          <span class="results-summary tabular-nums">מציג ${appFormatNum(list.length)} ${list.length === 1 ? "רב" : "רבנים ומרצים"}</span>
        </div>

        <div class="toolbar-group">
          <label for="ravSortSelect" class="results-summary">מיון:</label>
          <select id="ravSortSelect" class="select-control" data-action="set-rav-sort">
            <option value="count" ${state.ravSort === "count" ? "selected" : ""}>הכי הרבה שיעורים</option>
            <option value="alpha" ${state.ravSort === "alpha" ? "selected" : ""}>א׳–ת׳</option>
            <option value="series" ${state.ravSort === "series" ? "selected" : ""}>הכי הרבה סדרות</option>
          </select>
        </div>
      </div>

      ${alefBetHtml}
      ${cardsHtml}
    `;
  }

  // ==========================================================================
  // Tab 2: Topics & 5-Chumashim / 54-Parashot Picker
  // ==========================================================================

  function renderParashaPickerHtml() {
    const activeChumash = APP_CHUMASHIM.find((c) => c.id === state.selectedChumash) || APP_CHUMASHIM[0];
    const parashaList = state.selectedChumash === "all"
      ? APP_CHUMASHIM.flatMap((c) => c.parashot)
      : activeChumash.parashot;

    return `
      <div class="parasha-picker">
        <div class="parasha-picker__head">
          <div>
            <h3 class="parasha-picker__title">בורר חומשים ופרשות השבוע (54 פרשיות)</h3>
            <p class="results-summary">בחרו חומש ופרשה כדי לסנן מיידית את כל השיעורים והדרשות לאותה פרשה</p>
          </div>
          ${state.selectedParasha
            ? `<button type="button" class="btn btn--outline btn--xs" data-action="select-parasha" data-parasha="">הצג את כל הפרשות</button>`
            : ""}
        </div>

        <div class="chumash-tabs" role="tablist" aria-label="בחירת חומש">
          ${APP_CHUMASHIM.map((c) => `
            <button type="button" class="chumash-tab ${state.selectedChumash === c.id ? "is-active" : ""}" data-action="select-chumash" data-chumash="${c.id}" role="tab" aria-selected="${state.selectedChumash === c.id}">
              חומש ${appEscapeHtml(c.label)}
            </button>
          `).join("")}
          <button type="button" class="chumash-tab ${state.selectedChumash === "all" ? "is-active" : ""}" data-action="select-chumash" data-chumash="all" role="tab" aria-selected="${state.selectedChumash === "all"}">
            כל 54 הפרשות
          </button>
        </div>

        <div class="parasha-grid">
          ${parashaList
            .map((pName) => {
              const cnt = parashaCounts.get(normalizeParashaKey(pName)) || 0;
              const isSelected = state.selectedParasha === pName;
              return `
                <button type="button" class="parasha-chip ${isSelected ? "is-active" : ""} ${cnt === 0 ? "is-empty" : ""}" data-action="select-parasha" data-parasha="${appEscapeHtml(pName)}">
                  <span>${appEscapeHtml(pName)}</span>
                  <span class="parasha-chip__count tabular-nums">(${cnt})</span>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function renderTopicsTab() {
    if (!state.selectedTopic) {
      const topics = catalog.topics || [];
      viewRoot.innerHTML = `
        <div class="section-toolbar">
          <div>
            <h2 class="subsection-heading" style="margin-bottom:2px">13 מדורי התורה בטקסונומיה הקבועה</h2>
            <p class="results-summary">בחרו נושא לעיון בשיעורים, או לחצו על ״פרשת השבוע״ לבורר 5 החומשים ו-54 הפרשיות.</p>
          </div>
        </div>

        <div class="topics-grid">
          ${topics
            .map((tp) => {
              const isFeatured = tp.id === "parasha";
              return `
                <button type="button" class="topic-card ${isFeatured ? "topic-card--featured" : ""}" data-action="select-topic" data-topic-id="${appEscapeHtml(tp.id)}">
                  <div class="topic-card__top">
                    <span class="topic-card__icon">${getTopicSvg(tp.icon)}</span>
                    <span class="badge ${isFeatured ? "badge--gold" : "badge--primary"} tabular-nums">${appFormatNum(tp.count)} שיעורים</span>
                  </div>
                  <div class="topic-card__title">${appEscapeHtml(tp.label)}</div>
                  <div class="topic-card__desc">${appEscapeHtml(tp.desc || "")}</div>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
      return;
    }

    // Topic Detail Explorer
    const topicMeta = topicMetaById.get(state.selectedTopic) || { id: state.selectedTopic, label: state.selectedTopic, desc: "" };
    const allItems = catalog.items || [];

    // Filter base items in this topic
    const baseTopicItems = allItems.filter((it) => {
      if (state.selectedTopic === "women") {
        const rav = ravById.get(it.r);
        return it.tp === "women" || (rav && rav.audience === "women");
      }
      return it.tp === state.selectedTopic;
    });

    // Available rabbis in this topic for dropdown filter
    const ravIdsInTopic = new Set(baseTopicItems.map((it) => it.r));
    const topicRavs = Array.from(ravIdsInTopic)
      .map((id) => ravById.get(id))
      .filter(Boolean)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), "he"));

    // Apply parasha, search, rav, and format filters
    const selectedParashaKey = state.selectedParasha ? normalizeParashaKey(state.selectedParasha) : "";
    const normQuery = normalizeHe(state.topicSearch, true);
    const looseQuery = normalizeHeLoose(normQuery);

    const filtered = baseTopicItems.filter((it) => {
      if (selectedParashaKey) {
        if (!it.pr || normalizeParashaKey(it.pr) !== selectedParashaKey) return false;
      }
      if (state.topicRavFilter && String(it.r) !== String(state.topicRavFilter)) {
        return false;
      }
      if (state.topicFormatFilter !== "all") {
        const mode = getEffectivePlayMode(it);
        if (state.topicFormatFilter === "audio" && mode !== "audio") return false;
        if (state.topicFormatFilter === "video" && mode !== "video_inline") return false;
        if (state.topicFormatFilter === "other" && (mode === "audio" || mode === "video_inline")) return false;
      }
      if (normQuery) {
        const rav = ravById.get(it.r);
        const hay = normalizeHe(`${it.t || ""} ${rav ? rav.name : ""} ${it.pr || ""}`, true);
        if (!hay.includes(normQuery) && !normalizeHeLoose(hay).includes(looseQuery)) {
          return false;
        }
      }
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / APP_PAGE_SIZE));
    if (state.topicPage > totalPages) state.topicPage = totalPages;
    const startIdx = (state.topicPage - 1) * APP_PAGE_SIZE;
    const pageItems = filtered.slice(startIdx, startIdx + APP_PAGE_SIZE);

    viewRoot.innerHTML = `
      <div class="breadcrumb-bar">
        <button type="button" class="btn btn--outline btn--sm" data-action="back-to-topics">
          <span>→ חזרה לכל הנושאים</span>
        </button>
        <span class="results-summary tabular-nums">${appFormatNum(filtered.length)} שיעורים${state.selectedParasha ? ` בפרשת ${appEscapeHtml(state.selectedParasha)}` : ""}</span>
      </div>

      <div class="profile-header">
        <div class="profile-header__identity">
          <span class="topic-card__icon" style="width:54px;height:54px;border-radius:14px">${getTopicSvg(topicMeta.icon)}</span>
          <div>
            <h2 class="profile-header__title">${appEscapeHtml(topicMeta.label)}${state.selectedParasha ? ` — פרשת ${appEscapeHtml(state.selectedParasha)}` : ""}</h2>
            <p class="profile-header__meta">${appEscapeHtml(topicMeta.desc || "")}</p>
          </div>
        </div>
      </div>

      ${state.selectedTopic === "parasha" ? renderParashaPickerHtml() : ""}

      <div class="profile-filters">
        <div class="profile-filters__row">
          <div class="inline-search">
            <svg class="icon icon--sm" style="color:var(--text-muted)" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <input type="search" id="topicInlineSearch" value="${appEscapeHtml(state.topicSearch)}" placeholder="סינון בתוך נושא ${appEscapeHtml(topicMeta.label)}..." aria-label="סינון שיעורים בתוך הנושא">
          </div>

          <select id="topicRavSelect" class="select-control" aria-label="סינון לפי רב">
            <option value="">כל הרבנים (${topicRavs.length})</option>
            ${topicRavs.map((r) => `<option value="${r.id}" ${String(state.topicRavFilter) === String(r.id) ? "selected" : ""}>${appEscapeHtml(r.display_name)}</option>`).join("")}
          </select>

          <select id="topicFormatSelect" class="select-control" aria-label="סינון לפי פורמט">
            <option value="all" ${state.topicFormatFilter === "all" ? "selected" : ""}>כל הפורמטים</option>
            <option value="audio" ${state.topicFormatFilter === "audio" ? "selected" : ""}>שמע להאזנה (MP3)</option>
            <option value="video" ${state.topicFormatFilter === "video" ? "selected" : ""}>וידאו (MP4)</option>
            <option value="other" ${state.topicFormatFilter === "other" ? "selected" : ""}>להורדה / ארכיון / חיצוני</option>
          </select>
        </div>
      </div>

      ${pageItems.length > 0
        ? `
          <div class="lesson-list">
            ${pageItems.map((it) => renderLessonRowHtml(it, { showRav: true, showTopic: false })).join("")}
          </div>
          ${renderPaginationHtml(filtered.length, state.topicPage, "topic")}
        `
        : `
          <div class="empty-state">
            <div class="empty-state__title">אין שיעורים תואמים לסינון</div>
            <p>נסו לבחור פרשה אחרת או לנקות את שדות הסינון.</p>
          </div>
        `}
    `;

    bindTopicDetailInputs();
  }

  function bindTopicDetailInputs() {
    const inp = document.getElementById("topicInlineSearch");
    if (inp) {
      inp.addEventListener("input", (e) => {
        state.topicSearch = e.target.value;
        state.topicPage = 1;
        renderTopicsTab();
        const fresh = document.getElementById("topicInlineSearch");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    const ravSel = document.getElementById("topicRavSelect");
    if (ravSel) {
      ravSel.addEventListener("change", (e) => {
        state.topicRavFilter = e.target.value;
        state.topicPage = 1;
        renderTopicsTab();
      });
    }
    const fmtSel = document.getElementById("topicFormatSelect");
    if (fmtSel) {
      fmtSel.addEventListener("change", (e) => {
        state.topicFormatFilter = e.target.value;
        state.topicPage = 1;
        renderTopicsTab();
      });
    }
  }

  // ==========================================================================
  // Tab 3: Series Directory
  // ==========================================================================

  function renderSeriesTab() {
    const allSeries = Array.from(seriesById.values());
    const usedTopics = new Set(allSeries.map((s) => s.topic_id).filter(Boolean));
    const normQ = normalizeHe(state.seriesSearch, true);
    const looseQ = normalizeHeLoose(normQ);

    const filtered = allSeries.filter((s) => {
      if (state.seriesTopicFilter !== "all" && s.topic_id !== state.seriesTopicFilter) return false;
      if (normQ) {
        const rav = ravById.get(s.rav_id);
        const hay = normalizeHe(`${s.title || ""} ${rav ? rav.name : ""}`, true);
        if (!hay.includes(normQ) && !normalizeHeLoose(hay).includes(looseQ)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (state.seriesSort === "alpha") {
        return String(a.title || "").localeCompare(String(b.title || ""), "he");
      }
      return (b.item_count || 0) - (a.item_count || 0);
    });

    viewRoot.innerHTML = `
      <div class="profile-filters">
        <div class="profile-filters__row">
          <div class="inline-search">
            <svg class="icon icon--sm" style="color:var(--text-muted)" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <input type="search" id="seriesInlineSearch" value="${appEscapeHtml(state.seriesSearch)}" placeholder="חיפוש סדרה או רב..." aria-label="חיפוש סדרות שיעורים">
          </div>

          <select id="seriesSortSelect" class="select-control" aria-label="מיון סדרות">
            <option value="count" ${state.seriesSort === "count" ? "selected" : ""}>הכי הרבה שיעורים</option>
            <option value="alpha" ${state.seriesSort === "alpha" ? "selected" : ""}>א׳–ת׳</option>
          </select>
        </div>

        <div class="filter-pills" role="group" aria-label="סינון סדרות לפי נושא">
          <button type="button" class="filter-pill ${state.seriesTopicFilter === "all" ? "is-active" : ""}" data-action="set-series-topic" data-topic-id="all">כל הנושאים</button>
          ${(catalog.topics || [])
            .filter((tp) => usedTopics.has(tp.id))
            .map((tp) => `
              <button type="button" class="filter-pill ${state.seriesTopicFilter === tp.id ? "is-active" : ""}" data-action="set-series-topic" data-topic-id="${tp.id}">
                ${appEscapeHtml(tp.label)}
              </button>
            `)
            .join("")}
        </div>
      </div>

      ${filtered.length > 0
        ? `
          <div class="series-grid">
            ${filtered
              .map((s) => {
                const rav = ravById.get(s.rav_id);
                const tp = topicMetaById.get(s.topic_id);
                const eps = itemsBySeries.get(s.id) || [];
                const epCount = s.item_count || eps.length;
                const firstPlayable = eps.find((e) => isAudioPlayable(e)) || eps[0];
                return `
                  <article class="series-card">
                    <div class="series-card__top">
                      <div>
                        <h3 class="series-card__title">${appEscapeHtml(s.title)}</h3>
                        <div class="series-card__rav">
                          ${rav ? `<button type="button" data-action="open-rav" data-rav-id="${rav.id}">${appEscapeHtml(rav.display_name)}</button>` : ""}
                        </div>
                      </div>
                      <span class="badge badge--gold tabular-nums">${appFormatNum(epCount)} שיעורים</span>
                    </div>

                    <div>
                      ${tp ? `<span class="badge badge--neutral">${appEscapeHtml(tp.label)}</span>` : ""}
                    </div>

                    <div class="series-card__actions">
                      ${firstPlayable
                        ? `
                          <button type="button" class="btn btn--primary btn--sm" data-action="start-series" data-series-id="${s.id}">
                            <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>
                            <span>התחל משיעור 1</span>
                          </button>
                        `
                        : ""}
                      <button type="button" class="btn btn--outline btn--sm" data-action="open-series-in-rav" data-rav-id="${s.rav_id}" data-series-id="${s.id}">
                        צפה בכל הפרקים
                      </button>
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        `
        : `
          <div class="empty-state">
            <div class="empty-state__title">לא נמצאו סדרות תואמות</div>
            <p>נסו לבחור נושא אחר או לנקות את החיפוש.</p>
          </div>
        `}
    `;

    const inp = document.getElementById("seriesInlineSearch");
    if (inp) {
      inp.addEventListener("input", (e) => {
        state.seriesSearch = e.target.value;
        renderSeriesTab();
        const fresh = document.getElementById("seriesInlineSearch");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    const sel = document.getElementById("seriesSortSelect");
    if (sel) {
      sel.addEventListener("change", (e) => {
        state.seriesSort = e.target.value;
        renderSeriesTab();
      });
    }
  }

  // ==========================================================================
  // Tab 4: Other Sections ("עוד באתר")
  // ==========================================================================

  function renderOtherTab() {
    const sections = (catalog && catalog.other_sections) || [];
    viewRoot.innerHTML = `
      <div class="other-intro">
        <strong>שמירה מלאה על כלל מדורי האתר:</strong>
        לצד שיעורי התורה המאורגנים בדמו, כל המדורים הנוספים הקיימים באתר <span dir="ltr">tora1.com</span> נשמרים כאן בגישה נקייה וישירה.
      </div>

      ${sections.length > 0
        ? `
          <div class="other-grid">
            ${sections
              .map((sec) => {
                const desc = sec.description || APP_OTHER_DESCRIPTIONS[sec.category] || "מדור קיים באתר תורה אחת — גישה ישירה לתכנים.";
                return `
                  <article class="other-card">
                    <div class="topic-card__top">
                      <h3 class="other-card__title">${appEscapeHtml(sec.category)}</h3>
                      ${sec.count != null ? `<span class="badge badge--primary tabular-nums">${appFormatNum(sec.count)} פרסומים</span>` : ""}
                    </div>
                    <p class="other-card__desc">${appEscapeHtml(desc)}</p>
                    <div>
                      <a class="btn btn--outline btn--sm" href="${appEscapeHtml(sec.url || "https://tora1.com")}" target="_blank" rel="noopener noreferrer">
                        <span>פתח באתר tora1.com</span>
                        <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 14 20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
                      </a>
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        `
        : `
          <div class="empty-state">
            <div class="empty-state__title">אין מדורים משניים בקטלוג זה</div>
          </div>
        `}
    `;
  }

  // ==========================================================================
  // Rabbi Profile View (Series Accordion + Paginated Standalone Lessons by Topic)
  // ==========================================================================

  function openRavProfile(ravId, focusSeriesId) {
    const idNum = Number(ravId);
    const rav = ravById.get(idNum) || ravById.get(ravId);
    if (!rav) return;

    if (state.viewMode === "tab") {
      state.prevTab = state.activeTab;
    }
    state.selectedRavId = rav.id;
    state.viewMode = "rav";
    state.ravProfileSearch = "";
    state.ravProfileTopic = "all";
    state.ravProfileFormat = "all";
    state.ravProfilePage = 1;
    state.openSeriesIds = new Set();

    // Auto-open the requested series or the first series if the rabbi has series
    const ravSeriesList = Array.from(seriesById.values()).filter((s) => s.rav_id === rav.id);
    if (focusSeriesId != null) {
      state.openSeriesIds.add(Number(focusSeriesId));
    } else if (ravSeriesList.length > 0) {
      state.openSeriesIds.add(ravSeriesList[0].id);
    }

    closeSearchDropdown();
    if (searchInput && document.activeElement === searchInput) {
      searchInput.blur();
    }
    updateHash(`#rav/${rav.id}`);
    syncActiveTabStyles();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (focusSeriesId != null) {
      setTimeout(() => {
        const el = document.querySelector(`[data-accordion-series="${focusSeriesId}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  }

  function renderRavProfileView() {
    const rav = ravById.get(state.selectedRavId);
    if (!rav) {
      state.viewMode = "tab";
      renderCurrentView();
      return;
    }

    const allRavItems = itemsByRav.get(rav.id) || [];
    const ravTopicIds = new Set(allRavItems.map((it) => it.tp).filter(Boolean));

    const normQ = normalizeHe(state.ravProfileSearch, true);
    const looseQ = normalizeHeLoose(normQ);

    function matchesProfileFilters(item) {
      if (state.ravProfileTopic !== "all" && item.tp !== state.ravProfileTopic) return false;
      if (state.ravProfileFormat !== "all") {
        const mode = getEffectivePlayMode(item);
        if (state.ravProfileFormat === "audio" && mode !== "audio") return false;
        if (state.ravProfileFormat === "video" && mode !== "video_inline") return false;
        if (state.ravProfileFormat === "other" && (mode === "audio" || mode === "video_inline")) return false;
      }
      if (normQ) {
        const tp = topicMetaById.get(item.tp);
        const ser = item.s != null ? seriesById.get(item.s) : null;
        const hay = normalizeHe(`${item.t || ""} ${ser ? ser.title : ""} ${tp ? tp.label : ""} ${item.pr || ""}`, true);
        if (!hay.includes(normQ) && !normalizeHeLoose(hay).includes(looseQ)) return false;
      }
      return true;
    }

    // Series belonging to this rabbi
    const ravSeries = Array.from(seriesById.values())
      .filter((s) => s.rav_id === rav.id)
      .map((s) => {
        const eps = (itemsBySeries.get(s.id) || []).filter(matchesProfileFilters);
        return { series: s, eps };
      })
      .filter((entry) => entry.eps.length > 0)
      .sort((a, b) => b.eps.length - a.eps.length);

    // Standalone items (not belonging to any series)
    const standaloneFiltered = allRavItems
      .filter((it) => it.s == null && matchesProfileFilters(it))
      .sort((a, b) => {
        // Group cleanly by topic first so pagination keeps topics neat
        if (a.tp !== b.tp) return String(a.tp || "").localeCompare(String(b.tp || ""));
        return String(a.t || "").localeCompare(String(b.t || ""), "he");
      });

    const totalStandalonePages = Math.max(1, Math.ceil(standaloneFiltered.length / APP_PAGE_SIZE));
    if (state.ravProfilePage > totalStandalonePages) state.ravProfilePage = totalStandalonePages;
    const startIdx = (state.ravProfilePage - 1) * APP_PAGE_SIZE;
    const standalonePageItems = standaloneFiltered.slice(startIdx, startIdx + APP_PAGE_SIZE);

    // Group current page's standalone lessons by topic
    const groupedStandalone = new Map();
    standalonePageItems.forEach((it) => {
      const tpId = it.tp || "general";
      if (!groupedStandalone.has(tpId)) groupedStandalone.set(tpId, []);
      groupedStandalone.get(tpId).push(it);
    });

    const totalFilteredCount = ravSeries.reduce((acc, s) => acc + s.eps.length, 0) + standaloneFiltered.length;
    const isVerified = rav.verified_by && /voiceprint/i.test(rav.verified_by);

    const seriesAccordionHtml = ravSeries.length > 0
      ? `
        <section aria-label="סדרות שיעורים">
          <h3 class="subsection-heading">
            <span>סדרות שיעורים ממוספרות</span>
            <span class="count-pill tabular-nums">${appFormatNum(ravSeries.length)}</span>
          </h3>
          <div class="series-accordion-list">
            ${ravSeries
              .map(({ series, eps }) => {
                const isOpen = state.openSeriesIds.has(series.id) || Boolean(normQ);
                const tp = topicMetaById.get(series.topic_id);
                return `
                  <div class="accordion-card ${isOpen ? "is-open" : ""}" data-accordion-series="${series.id}">
                    <div class="accordion-header">
                      <button type="button" class="accordion-toggle" data-action="toggle-accordion" data-series-id="${series.id}" aria-expanded="${isOpen}">
                        <svg class="accordion-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        <div>
                          <div class="accordion-title">${appEscapeHtml(series.title)}</div>
                          <div class="accordion-meta">
                            <span class="tabular-nums">${appFormatNum(eps.length)} שיעורים</span>
                            ${tp ? `<span class="badge badge--neutral">${appEscapeHtml(tp.label)}</span>` : ""}
                          </div>
                        </div>
                      </button>

                      <button type="button" class="btn btn--primary btn--sm" data-action="start-series" data-series-id="${series.id}">
                        <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>
                        <span>התחל משיעור 1</span>
                      </button>
                    </div>

                    <div class="accordion-body" ${isOpen ? "" : "hidden"}>
                      <div class="lesson-list">
                        ${eps.map((ep) => renderLessonRowHtml(ep, { showRav: false, showTopic: false, seriesId: series.id })).join("")}
                      </div>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>
      `
      : "";

    const standaloneGroupsHtml = standalonePageItems.length > 0
      ? `
        <section aria-label="שיעורים בודדים לפי נושא">
          <h3 class="subsection-heading">
            <span>שיעורים בודדים לפי נושא</span>
            <span class="count-pill tabular-nums">${appFormatNum(standaloneFiltered.length)}</span>
          </h3>
          ${Array.from(groupedStandalone.entries())
            .map(([tpId, groupItems]) => {
              const tp = topicMetaById.get(tpId) || { label: "כללי ושונות" };
              return `
                <div class="topic-group">
                  <div class="topic-group__header">
                    <h4 class="topic-group__title">
                      <span>${appEscapeHtml(tp.label)}</span>
                      <span class="count-pill tabular-nums">${appFormatNum(groupItems.length)}</span>
                    </h4>
                  </div>
                  <div class="lesson-list">
                    ${groupItems.map((it) => renderLessonRowHtml(it, { showRav: false, showTopic: false, showEp: false })).join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
          ${renderPaginationHtml(standaloneFiltered.length, state.ravProfilePage, "ravProfile")}
        </section>
      `
      : "";

    viewRoot.innerHTML = `
      <div class="breadcrumb-bar">
        <button type="button" class="btn btn--outline btn--sm" data-action="back-from-rav">
          <span>→ חזרה לרשימת הרבנים</span>
        </button>
        <span class="results-summary tabular-nums">מציג ${appFormatNum(totalFilteredCount)} מתוך ${appFormatNum(allRavItems.length)} שיעורים</span>
      </div>

      <div class="profile-header">
        <div class="profile-header__identity">
          ${renderAvatarHtml(rav, true)}
          <div>
            <h2 class="profile-header__title">${appEscapeHtml(rav.display_name)}</h2>
            <div class="profile-header__meta">
              <span class="tabular-nums"><strong>${appFormatNum(allRavItems.length)}</strong> שיעורים</span>
              ${rav.series_count ? `<span class="tabular-nums">• <strong>${appFormatNum(rav.series_count)}</strong> סדרות</span>` : ""}
              ${rav.audience === "women" ? '<span class="badge badge--gold">שיעורים לנשים</span>' : ""}
              ${rav.unclassified ? '<span class="badge badge--warn">אוסף ממתין לשיוך</span>' : ""}
              ${isVerified ? '<span class="badge badge--ok">מאומת קולית + AI</span>' : ""}
              ${rav.sources_merged > 1 ? `<span class="badge badge--primary tabular-nums">אוחד מ-${appFormatNum(rav.sources_merged)} תיקיות מקור</span>` : ""}
            </div>
          </div>
        </div>
      </div>

      <div class="profile-filters">
        <div class="profile-filters__row">
          <div class="inline-search">
            <svg class="icon icon--sm" style="color:var(--text-muted)" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <input type="search" id="ravProfileSearchInput" value="${appEscapeHtml(state.ravProfileSearch)}" placeholder="חיפוש בתוך שיעורי ${appEscapeHtml(rav.display_name)}..." aria-label="חיפוש בתוך שיעורי הרב">
          </div>

          <select id="ravProfileFormatSelect" class="select-control" aria-label="סינון לפי פורמט קובץ">
            <option value="all" ${state.ravProfileFormat === "all" ? "selected" : ""}>כל הפורמטים</option>
            <option value="audio" ${state.ravProfileFormat === "audio" ? "selected" : ""}>שמע להאזנה (MP3/M4A)</option>
            <option value="video" ${state.ravProfileFormat === "video" ? "selected" : ""}>וידאו (MP4)</option>
            <option value="other" ${state.ravProfileFormat === "other" ? "selected" : ""}>להורדה / ארכיון / חיצוני</option>
          </select>
        </div>

        ${ravTopicIds.size > 1
          ? `
            <div class="filter-pills" role="group" aria-label="סינון שיעורי הרב לפי נושא">
              <button type="button" class="filter-pill ${state.ravProfileTopic === "all" ? "is-active" : ""}" data-action="set-rav-topic" data-topic-id="all">כל הנושאים</button>
              ${(catalog.topics || [])
                .filter((tp) => ravTopicIds.has(tp.id))
                .map((tp) => `
                  <button type="button" class="filter-pill ${state.ravProfileTopic === tp.id ? "is-active" : ""}" data-action="set-rav-topic" data-topic-id="${tp.id}">
                    ${appEscapeHtml(tp.label)}
                  </button>
                `)
                .join("")}
            </div>
          `
          : ""}
      </div>

      ${seriesAccordionHtml}
      ${standaloneGroupsHtml}

      ${totalFilteredCount === 0
        ? `
          <div class="empty-state">
            <div class="empty-state__title">לא נמצאו שיעורים תואמים</div>
            <p>נסו לשנות את מילות החיפוש או לאפס את מסנן הנושא והפורמט.</p>
          </div>
        `
        : ""}
    `;

    const inp = document.getElementById("ravProfileSearchInput");
    if (inp) {
      inp.addEventListener("input", (e) => {
        state.ravProfileSearch = e.target.value;
        state.ravProfilePage = 1;
        renderRavProfileView();
        const fresh = document.getElementById("ravProfileSearchInput");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    const fmt = document.getElementById("ravProfileFormatSelect");
    if (fmt) {
      fmt.addEventListener("change", (e) => {
        state.ravProfileFormat = e.target.value;
        state.ravProfilePage = 1;
        renderRavProfileView();
      });
    }
  }

  // ==========================================================================
  // Full Search Results View
  // ==========================================================================

  function renderFullSearchView() {
    const res = runInstantSearch(state.searchQuery);
    const totalPages = Math.max(1, Math.ceil(res.items.length / APP_PAGE_SIZE));
    if (state.searchPage > totalPages) state.searchPage = totalPages;
    const startIdx = (state.searchPage - 1) * APP_PAGE_SIZE;
    const pageItems = res.items.slice(startIdx, startIdx + APP_PAGE_SIZE);

    viewRoot.innerHTML = `
      <div class="breadcrumb-bar">
        <button type="button" class="btn btn--outline btn--sm" data-action="clear-full-search">
          <span>→ חזרה לספרייה</span>
        </button>
        <span class="results-summary tabular-nums">
          נמצאו ${appFormatNum(res.total)} תוצאות עבור <strong>״${appEscapeHtml(state.searchQuery)}״</strong> (${res.elapsedMs < 1 ? "<1" : Math.round(res.elapsedMs)} ms)
        </span>
      </div>

      ${res.ravs.length > 0
        ? `
          <section style="margin-bottom:24px">
            <h3 class="subsection-heading">רבנים תואמים <span class="count-pill tabular-nums">${appFormatNum(res.ravs.length)}</span></h3>
            <div class="rav-grid">
              ${res.ravs.slice(0, 8).map((r) => `
                <button type="button" class="rav-card" data-action="open-rav" data-rav-id="${r.id}">
                  <div class="rav-card__top">
                    ${renderAvatarHtml(r, false)}
                    <div class="rav-card__head">
                      <div class="rav-card__name">${appEscapeHtml(r.display_name)}</div>
                      <div class="rav-card__counts tabular-nums">${appFormatNum(r.item_count)} שיעורים</div>
                    </div>
                  </div>
                </button>
              `).join("")}
            </div>
          </section>
        `
        : ""}

      ${res.series.length > 0
        ? `
          <section style="margin-bottom:24px">
            <h3 class="subsection-heading">סדרות תואמות <span class="count-pill tabular-nums">${appFormatNum(res.series.length)}</span></h3>
            <div class="series-grid">
              ${res.series.slice(0, 6).map((s) => {
                const rav = ravById.get(s.rav_id);
                return `
                  <article class="series-card">
                    <div class="series-card__top">
                      <div>
                        <h4 class="series-card__title">${appEscapeHtml(s.title)}</h4>
                        <div class="series-card__rav">${rav ? appEscapeHtml(rav.display_name) : ""}</div>
                      </div>
                      <span class="badge badge--gold tabular-nums">${appFormatNum(s.item_count)} שיעורים</span>
                    </div>
                    <div class="series-card__actions">
                      <button type="button" class="btn btn--primary btn--sm" data-action="start-series" data-series-id="${s.id}">התחל משיעור 1</button>
                      <button type="button" class="btn btn--outline btn--sm" data-action="open-series-in-rav" data-rav-id="${s.rav_id}" data-series-id="${s.id}">לכל הפרקים</button>
                    </div>
                  </article>
                `;
              }).join("")}
            </div>
          </section>
        `
        : ""}

      ${pageItems.length > 0
        ? `
          <section>
            <h3 class="subsection-heading">שיעורים תואמים <span class="count-pill tabular-nums">${appFormatNum(res.items.length)}</span></h3>
            <div class="lesson-list">
              ${pageItems.map((it) => renderLessonRowHtml(it, { showRav: true })).join("")}
            </div>
            ${renderPaginationHtml(res.items.length, state.searchPage, "search")}
          </section>
        `
        : res.total === 0
          ? `
            <div class="empty-state">
              <div class="empty-state__title">לא נמצאו תוצאות עבור ״${appEscapeHtml(state.searchQuery)}״</div>
              <p>נסו מילות מפתח קצרות יותר או בדקו איות חלופי.</p>
            </div>
          `
          : ""}
    `;
  }

  // ==========================================================================
  // Main View Dispatcher & Routing
  // ==========================================================================

  function syncActiveTabStyles() {
    tabBtns.forEach((btn) => {
      const tab = btn.getAttribute("data-tab");
      const active = state.viewMode === "tab" && state.activeTab === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  function renderCurrentView() {
    if (!catalog) return;
    if (state.viewMode === "rav") {
      renderRavProfileView();
      return;
    }
    if (state.viewMode === "search") {
      renderFullSearchView();
      return;
    }

    if (state.activeTab === "ravs") renderRavsTab();
    else if (state.activeTab === "topics") renderTopicsTab();
    else if (state.activeTab === "series") renderSeriesTab();
    else if (state.activeTab === "other") renderOtherTab();
  }

  function switchTab(tabName, opts) {
    const options = opts || {};
    state.activeTab = tabName;
    state.viewMode = "tab";
    if (!options.keepTopic && tabName !== "topics") {
      state.selectedTopic = null;
      state.selectedParasha = "";
    }
    closeSearchDropdown();
    if (!options.skipHash) {
      updateHash(`#${tabName}`);
    }
    syncActiveTabStyles();
    renderCurrentView();
  }

  function updateHash(hashStr) {
    try {
      if (window.location.hash !== hashStr) {
        window.history.pushState(null, "", hashStr);
      }
    } catch (_) {
      window.location.hash = hashStr;
    }
  }

  function applyHashRoute() {
    if (!catalog) return;
    const raw = decodeURIComponent((window.location.hash || "").replace(/^#/, ""));
    if (!raw || raw === "ravs") {
      switchTab("ravs", { skipHash: true });
      return;
    }
    if (raw.startsWith("rav/")) {
      const id = Number(raw.slice(4));
      if (ravById.has(id)) {
        state.selectedRavId = id;
        state.viewMode = "rav";
        syncActiveTabStyles();
        renderCurrentView();
        return;
      }
    }
    if (raw === "topics") {
      state.selectedTopic = null;
      state.selectedParasha = "";
      switchTab("topics", { skipHash: true, keepTopic: true });
      return;
    }
    if (raw.startsWith("topic/")) {
      const segs = raw.slice(6).split("/");
      state.selectedTopic = segs[0] || null;
      state.selectedParasha = segs[1] || "";
      state.topicPage = 1;
      switchTab("topics", { skipHash: true, keepTopic: true });
      return;
    }
    if (raw === "series") {
      switchTab("series", { skipHash: true });
      return;
    }
    if (raw === "other") {
      switchTab("other", { skipHash: true });
      return;
    }
    switchTab("ravs", { skipHash: true });
  }

  // ==========================================================================
  // Event Listeners & Global Delegation
  // ==========================================================================

  // Brand Home Link
  if (brandLink) {
    brandLink.addEventListener("click", (e) => {
      e.preventDefault();
      state.ravAudience = "all";
      state.ravLetter = "";
      state.selectedTopic = null;
      state.selectedParasha = "";
      if (searchInput) searchInput.value = "";
      if (searchClearBtn) searchClearBtn.hidden = true;
      if (searchTimingBadge) searchTimingBadge.hidden = true;
      switchTab("ravs");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Main Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab");
      if (tab === "topics") {
        state.selectedTopic = null;
        state.selectedParasha = "";
      }
      switchTab(tab);
    });
  });

  // Quick Access Chips
  document.querySelectorAll("[data-quick-action]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const action = chip.getAttribute("data-quick-action");
      const val = chip.getAttribute("data-quick-value");
      if (action === "topic") {
        state.selectedTopic = val;
        state.selectedParasha = "";
        state.topicSearch = "";
        state.topicRavFilter = "";
        state.topicFormatFilter = "all";
        state.topicPage = 1;
        switchTab("topics", { keepTopic: true, skipHash: true });
        updateHash(`#topic/${val}`);
      } else if (action === "search") {
        openFullSearchView(val);
      } else if (action === "audience") {
        state.ravAudience = val;
        state.ravLetter = "";
        switchTab("ravs");
      }
    });
  });

  // Global Instant Search Input
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value;
      if (searchClearBtn) searchClearBtn.hidden = !q;
      if (!q.trim()) {
        closeSearchDropdown();
        if (searchTimingBadge) searchTimingBadge.hidden = true;
        if (state.viewMode === "search") {
          state.viewMode = "tab";
          syncActiveTabStyles();
          renderCurrentView();
        }
        return;
      }
      const res = runInstantSearch(q);
      renderSearchDropdown(res);
    });

    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim()) {
        const res = runInstantSearch(searchInput.value);
        renderSearchDropdown(res);
      }
    });

    searchInput.addEventListener("keydown", (e) => {
      const hits = searchDropdown ? Array.from(searchDropdown.querySelectorAll(".search-hit")) : [];
      if (e.key === "ArrowDown" && hits.length > 0) {
        e.preventDefault();
        state.dropdownHighlight = (state.dropdownHighlight + 1) % hits.length;
        hits.forEach((h, i) => h.classList.toggle("is-highlighted", i === state.dropdownHighlight));
        hits[state.dropdownHighlight].scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp" && hits.length > 0) {
        e.preventDefault();
        state.dropdownHighlight = (state.dropdownHighlight - 1 + hits.length) % hits.length;
        hits.forEach((h, i) => h.classList.toggle("is-highlighted", i === state.dropdownHighlight));
        hits[state.dropdownHighlight].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (state.dropdownHighlight >= 0 && hits[state.dropdownHighlight]) {
          hits[state.dropdownHighlight].click();
        } else if (searchInput.value.trim()) {
          openFullSearchView(searchInput.value.trim());
        }
      } else if (e.key === "Escape") {
        closeSearchDropdown();
      }
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchClearBtn.hidden = true;
      if (searchTimingBadge) searchTimingBadge.hidden = true;
      closeSearchDropdown();
      if (state.viewMode === "search") {
        state.viewMode = "tab";
        syncActiveTabStyles();
        renderCurrentView();
      }
      searchInput.focus();
    });
  }

  // Close search dropdown on outside click
  document.addEventListener("click", (e) => {
    if (searchWrap && !searchWrap.contains(e.target)) {
      closeSearchDropdown();
    }
  });

  // Keyboard shortcut: "/" focuses global search when not inside an input
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
      if (tag !== "input" && tag !== "textarea" && tag !== "select") {
        e.preventDefault();
        if (searchInput) searchInput.focus();
      }
    }
    if (e.key === "Escape" && bookmarksBackdrop && !bookmarksBackdrop.hidden) {
      closeBookmarksDrawer();
    }
  });

  // Search Dropdown Click Delegation
  if (searchDropdown) {
    searchDropdown.addEventListener("click", (e) => {
      const fullBtn = e.target.closest('[data-action="open-full-search"]');
      if (fullBtn) {
        openFullSearchView(searchInput.value.trim());
        return;
      }

      const hit = e.target.closest("[data-search-hit]");
      if (!hit) return;
      const type = hit.getAttribute("data-search-hit");
      if (type === "rav") {
        openRavProfile(hit.getAttribute("data-rav-id"));
      } else if (type === "series") {
        openRavProfile(hit.getAttribute("data-rav-id"), hit.getAttribute("data-series-id"));
      } else if (type === "item") {
        const item = lookupById(itemById, hit.getAttribute("data-item-id"));
        closeSearchDropdown();
        if (item) player.playItem(item);
      }
    });
  }

  // Bookmarks Drawer Listeners
  if (bookmarksOpenBtn) bookmarksOpenBtn.addEventListener("click", openBookmarksDrawer);
  if (bookmarksCloseBtn) bookmarksCloseBtn.addEventListener("click", closeBookmarksDrawer);
  if (bookmarksBackdrop) {
    bookmarksBackdrop.addEventListener("click", (e) => {
      if (e.target === bookmarksBackdrop) closeBookmarksDrawer();
    });
  }
  document.querySelectorAll(".drawer-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.drawerTab = tab.getAttribute("data-drawer-tab");
      renderBookmarksDrawerBody();
    });
  });

  // Unified Action Delegation (ViewRoot + ResumeBanner + BookmarksDrawer)
  function handleActionClick(e) {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const action = target.getAttribute("data-action");

    if (action === "open-rav") {
      closeBookmarksDrawer();
      openRavProfile(target.getAttribute("data-rav-id"));
      return;
    }

    if (action === "open-series-in-rav") {
      openRavProfile(target.getAttribute("data-rav-id"), target.getAttribute("data-series-id"));
      return;
    }

    if (action === "play-item") {
      const item = lookupById(itemById, target.getAttribute("data-item-id"));
      if (!item) return;
      const seriesIdAttr = target.getAttribute("data-series-id");
      const queue = seriesIdAttr != null ? (lookupById(itemsBySeries, seriesIdAttr) || undefined) : undefined;
      player.playItem(item, { queue });
      return;
    }

    if (action === "resume-last") {
      const item = lookupById(itemById, target.getAttribute("data-item-id"));
      if (item) player.playItem(item, { autoResume: true });
      return;
    }

    if (action === "hide-resume") {
      if (resumeBanner) resumeBanner.hidden = true;
      return;
    }

    if (action === "start-series") {
      const eps = lookupById(itemsBySeries, target.getAttribute("data-series-id")) || [];
      const firstPlayable = eps.find((ep) => isAudioPlayable(ep)) || eps[0];
      if (firstPlayable) {
        player.playItem(firstPlayable, { queue: eps, autoResume: false });
      }
      return;
    }

    if (action === "toggle-bookmark") {
      toggleBookmark(target.getAttribute("data-item-id"));
      return;
    }

    if (action === "set-audience") {
      state.ravAudience = target.getAttribute("data-audience");
      state.ravLetter = "";
      renderRavsTab();
      return;
    }

    if (action === "set-letter") {
      state.ravLetter = target.getAttribute("data-letter");
      renderRavsTab();
      return;
    }

    if (action === "select-topic") {
      const tpId = target.getAttribute("data-topic-id");
      state.selectedTopic = tpId;
      state.selectedParasha = "";
      state.topicSearch = "";
      state.topicRavFilter = "";
      state.topicFormatFilter = "all";
      state.topicPage = 1;
      updateHash(`#topic/${tpId}`);
      renderTopicsTab();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (action === "back-to-topics") {
      state.selectedTopic = null;
      state.selectedParasha = "";
      updateHash("#topics");
      renderTopicsTab();
      return;
    }

    if (action === "select-chumash") {
      state.selectedChumash = target.getAttribute("data-chumash");
      renderTopicsTab();
      return;
    }

    if (action === "select-parasha") {
      const pName = target.getAttribute("data-parasha");
      state.selectedParasha = state.selectedParasha === pName ? "" : pName;
      state.topicPage = 1;
      updateHash(state.selectedParasha ? `#topic/parasha/${encodeURIComponent(state.selectedParasha)}` : "#topic/parasha");
      renderTopicsTab();
      return;
    }

    if (action === "set-series-topic") {
      state.seriesTopicFilter = target.getAttribute("data-topic-id");
      renderSeriesTab();
      return;
    }

    if (action === "back-from-rav") {
      switchTab(state.prevTab || "ravs");
      return;
    }

    if (action === "toggle-accordion") {
      const sId = Number(target.getAttribute("data-series-id"));
      if (state.openSeriesIds.has(sId)) state.openSeriesIds.delete(sId);
      else state.openSeriesIds.add(sId);
      renderRavProfileView();
      return;
    }

    if (action === "set-rav-topic") {
      state.ravProfileTopic = target.getAttribute("data-topic-id");
      state.ravProfilePage = 1;
      renderRavProfileView();
      return;
    }

    if (action === "clear-full-search") {
      if (searchInput) searchInput.value = "";
      if (searchClearBtn) searchClearBtn.hidden = true;
      if (searchTimingBadge) searchTimingBadge.hidden = true;
      state.viewMode = "tab";
      syncActiveTabStyles();
      renderCurrentView();
      return;
    }

    if (action === "change-page") {
      const page = Number(target.getAttribute("data-page"));
      const pageTarget = target.getAttribute("data-page-target");
      if (!Number.isFinite(page) || page < 1) return;
      if (pageTarget === "ravProfile") state.ravProfilePage = page;
      else if (pageTarget === "topic") state.topicPage = page;
      else if (pageTarget === "search") state.searchPage = page;
      renderCurrentView();
      window.scrollTo({ top: 180, behavior: "smooth" });
      return;
    }
  }

  if (viewRoot) {
    viewRoot.addEventListener("click", handleActionClick);
    viewRoot.addEventListener("change", (e) => {
      if (e.target && e.target.getAttribute("data-action") === "set-rav-sort") {
        state.ravSort = e.target.value;
        renderRavsTab();
      }
    });
    viewRoot.addEventListener(
      "error",
      (e) => {
        const img = e.target;
        if (img && img.tagName === "IMG" && img.parentElement && img.parentElement.hasAttribute("data-fallback-initials")) {
          img.parentElement.textContent = img.parentElement.getAttribute("data-fallback-initials");
        }
      },
      true
    );
  }
  if (resumeBanner) resumeBanner.addEventListener("click", handleActionClick);
  if (bookmarksDrawerBody) bookmarksDrawerBody.addEventListener("click", handleActionClick);

  window.addEventListener("hashchange", applyHashRoute);

  // ==========================================================================
  // Catalog Bootstrapping (Inline Single-File Mode OR Static Hosted Mode)
  // ==========================================================================

  function loadCatalog() {
    // 1. Single-file standalone HTML bundle mode (works via file:// without fetch)
    if (typeof window !== "undefined" && window.__INLINE_CATALOG__ && typeof window.__INLINE_CATALOG__ === "object") {
      ingestCatalog(window.__INLINE_CATALOG__);
      applyHashRoute();
      return;
    }

    // 2. Hosted static mode: fetch ./catalog.min.json -> fallback ./mock_catalog.json
    fetch("./catalog.min.json")
      .then((res) => {
        if (!res.ok) throw new Error("catalog.min.json unavailable");
        return res.json();
      })
      .catch(() =>
        fetch("./mock_catalog.json").then((res) => {
          if (!res.ok) throw new Error("mock_catalog.json unavailable");
          return res.json();
        })
      )
      .then((data) => {
        ingestCatalog(data);
        applyHashRoute();
      })
      .catch((err) => {
        if (!viewRoot) return;
        viewRoot.innerHTML = `
          <div class="empty-state">
            <div class="empty-state__title">לא ניתן לטעון את קובץ הקטלוג</div>
            <p style="margin-bottom:14px">
              אם פתחת את <code>web/index.html</code> ישירות מקובץ מקומי (<code>file://</code>), הדפדפן חוסם קריאות <code>fetch</code> לקבצי JSON נפרדים.<br>
              הפעל שרת מקומי פשוט או פתח את קובץ הדמו העצמאי <code>tora1-demo.html</code>.
            </p>
            <button type="button" id="retryCatalogBtn" class="btn btn--primary btn--sm">נסה לטעון שוב</button>
            <div style="margin-top:10px;font-size:0.78rem;color:var(--text-muted)">${appEscapeHtml(err && err.message ? err.message : "")}</div>
          </div>
        `;
        const retry = document.getElementById("retryCatalogBtn");
        if (retry) retry.addEventListener("click", loadCatalog);
      });
  }

  loadCatalog();
}

function safeBootTora1App() {
  try {
    window.__TORA1_BOOTED__ = true;
    initTora1App();
  } catch (err) {
    const vr = document.getElementById("viewRoot");
    if (vr) {
      vr.innerHTML = `<div class="empty-state"><div class="empty-state__title">אירעה שגיאה בטעינת הספרייה</div><p>${appEscapeHtml(err && err.message ? err.message : String(err))}</p></div>`;
    }
  }
}

// Start cleanly in both ES module mode and concatenated inline-bundle mode
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", safeBootTora1App);
} else {
  safeBootTora1App();
}
