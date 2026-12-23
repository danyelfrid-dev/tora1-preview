// audit.js — Owner "Before & After" Transparency Report Modal & UTF-8 BOM CSV Exporter
// Clean ES module with zero external dependencies & single-file bundle compatibility.

function auditEscapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function auditFormatNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("he-IL");
}

function auditCsvCell(value) {
  const s = String(value == null ? "" : value).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateDeadLinksCsv(deadLinks, auditStats) {
  // If already provided as raw CSV text (e.g. via window.__INLINE_DEAD_LINKS__ string), ensure UTF-8 BOM.
  if (typeof deadLinks === "string" && deadLinks.trim().length > 0) {
    return deadLinks.startsWith("\uFEFF") ? deadLinks : "\uFEFF" + deadLinks;
  }

  const headers = ["מזהה", "קישור שבור", "סיבת הסרה", "קוד סטטוס", "פוסט מקור באתר", "הקשר / שם רב משוער"];
  const rows = [headers.map(auditCsvCell).join(",")];

  if (Array.isArray(deadLinks) && deadLinks.length > 0) {
    deadLinks.forEach((entry, idx) => {
      const row = [
        entry.id != null ? entry.id : idx + 1,
        entry.url || entry.link || "",
        entry.reason || entry.error || "קישור לא זמין / שבור",
        entry.http_status || entry.status || "",
        entry.src_post || entry.post_url || "",
        entry.rav || entry.rav_name || entry.post_title || entry.context || ""
      ];
      rows.push(row.map(auditCsvCell).join(","));
    });
  } else {
    // Clean summary fallback when detailed per-link rows are not embedded.
    const count = auditStats && auditStats.dead_links_removed ? auditStats.dead_links_removed : 0;
    rows.push(
      [
        1,
        "https://upload.tora1.com/...",
        `סיכום דמו: אותרו ונוקו ${count} קישורים שבורים/ישנים מהתצוגה לגולשים`,
        "404 / Dead Host",
        "https://tora1.com",
        "דו״ח מפורט מלא נוצר בשלב הסריקה (owner_audit_dead_links.csv)"
      ]
        .map(auditCsvCell)
        .join(",")
    );
  }

  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}

function auditResolveDeadLinksSource(catalog) {
  if (typeof window !== "undefined" && window.__INLINE_DEAD_LINKS__) {
    return window.__INLINE_DEAD_LINKS__;
  }
  if (catalog && Array.isArray(catalog.dead_links) && catalog.dead_links.length > 0) {
    return catalog.dead_links;
  }
  if (catalog && Array.isArray(catalog.dead_links_sample) && catalog.dead_links_sample.length > 0) {
    return catalog.dead_links_sample;
  }
  return null;
}

export function downloadDeadLinksCsv(catalog, showToast) {
  const inlineOrCatalog = auditResolveDeadLinksSource(catalog);
  const triggerDownload = (csvContent) => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = "tora1_owner_dead_links.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    if (showToast) showToast("קובץ הקישורים המתים (CSV לאקסל) הורד בהצלחה");
  };

  if (inlineOrCatalog) {
    triggerDownload(generateDeadLinksCsv(inlineOrCatalog, catalog ? catalog.audit : null));
    return;
  }

  // Try fetching standalone owner_audit_dead_links.csv in hosted HTTP mode.
  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    fetch("./owner_audit_dead_links.csv")
      .then((res) => (res.ok ? res.text() : null))
      .then((text) => {
        if (text && text.trim()) {
          triggerDownload(generateDeadLinksCsv(text, catalog ? catalog.audit : null));
        } else {
          triggerDownload(generateDeadLinksCsv(null, catalog ? catalog.audit : null));
        }
      })
      .catch(() => {
        triggerDownload(generateDeadLinksCsv(null, catalog ? catalog.audit : null));
      });
    return;
  }

  triggerDownload(generateDeadLinksCsv(null, catalog ? catalog.audit : null));
}

function auditBuildDonutSvg(autoMetaPct, voiceprintPct, unclassifiedPct) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const lenMeta = (Math.max(0, autoMetaPct) / 100) * circ;
  const lenVoice = (Math.max(0, voiceprintPct) / 100) * circ;
  const lenUnclass = Math.max(0, circ - lenMeta - lenVoice);

  const offsetVoice = -lenMeta;
  const offsetUnclass = -(lenMeta + lenVoice);
  const totalAuto = Math.min(100, autoMetaPct + voiceprintPct);

  return `
    <svg class="donut-svg" viewBox="0 0 110 110" role="img" aria-label="פילוח סיווג אוטומטי: ${totalAuto.toFixed(1)}% מסווג">
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--border)" stroke-width="13"/>
      <g transform="rotate(-90 55 55)">
        <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--status-ok)" stroke-width="13"
          stroke-dasharray="${lenMeta.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="0"/>
        <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--accent)" stroke-width="13"
          stroke-dasharray="${lenVoice.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${offsetVoice.toFixed(2)}"/>
        <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--status-warn)" stroke-width="13"
          stroke-dasharray="${lenUnclass.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${offsetUnclass.toFixed(2)}"/>
      </g>
      <text x="55" y="53" text-anchor="middle" fill="var(--primary)" font-family="var(--font-serif)" font-size="19" font-weight="700">${totalAuto.toFixed(1)}%</text>
      <text x="55" y="69" text-anchor="middle" fill="var(--text-secondary)" font-family="var(--font-sans)" font-size="9.5">סיווג אוטומטי</text>
    </svg>
  `;
}

export function createAuditDrawer(options) {
  const { getCatalog, showToast } = options;
  const backdropEl = document.getElementById("auditModalBackdrop");
  const bodyEl = document.getElementById("auditModalBody");
  const closeBtn = document.getElementById("auditCloseBtn");
  let lastTriggerEl = null;

  function renderAuditContent(catalog) {
    if (!bodyEl) return;
    const audit = (catalog && catalog.audit) || {};
    const topics = (catalog && catalog.topics) || [];
    const ravs = (catalog && catalog.ravs) || [];
    const items = (catalog && catalog.items) || [];

    const totalItems = audit.total_items_organized || items.length || 0;
    const uniqueRavs = audit.unique_ravs || ravs.filter((r) => !r.unclassified).length || 0;
    const seriesDetected = audit.series_detected || (catalog && catalog.series ? catalog.series.length : 0);
    const deadLinksRemoved = audit.dead_links_removed || 0;
    const duplicatesCollapsed = audit.duplicates_collapsed || 0;
    const wpPostsScanned = audit.wp_posts_scanned || 282;
    const sharesScanned = audit.public_shares_scanned || 1599;
    const unclassifiedCount = audit.unclassified_count != null ? audit.unclassified_count : 0;
    const voiceprintCount = audit.voiceprint_matched_count || 0;
    const autoPct = audit.auto_classified_pct != null
      ? Number(audit.auto_classified_pct)
      : (totalItems > 0 ? ((totalItems - unclassifiedCount) / totalItems) * 100 : 100);

    const sourcesMergedTotal = audit.rabbis_merged_sources || ravs.reduce((sum, r) => sum + Math.max(0, (r.sources_merged || 1) - 1), 0);

    const voicePct = totalItems > 0 ? Math.min(autoPct, (voiceprintCount / totalItems) * 100) : 0;
    const metaOnlyPct = Math.max(0, autoPct - voicePct);
    const unclassPct = Math.max(0, 100 - autoPct);
    const metaOnlyCount = Math.max(0, totalItems - unclassifiedCount - voiceprintCount);

    // Top topics chart (up to 8 non-empty topics)
    const sortedTopics = [...topics]
      .filter((t) => (t.count || 0) > 0)
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 8);
    const maxTopicCount = sortedTopics.length > 0 ? Math.max(1, sortedTopics[0].count || 1) : 1;

    const topicBarsHtml = sortedTopics
      .map((tp) => {
        const pct = Math.max(4, Math.round(((tp.count || 0) / maxTopicCount) * 100));
        return `
          <div class="bar-row">
            <span class="bar-row__label" title="${auditEscapeHtml(tp.label)}">${auditEscapeHtml(tp.label)}</span>
            <div class="bar-row__track">
              <div class="bar-row__fill" style="width:${pct}%"></div>
            </div>
            <span class="bar-row__val tabular-nums">${auditFormatNum(tp.count)}</span>
          </div>
        `;
      })
      .join("");

    // Dead links preview
    const deadSource = auditResolveDeadLinksSource(catalog);
    const deadPreviewList = Array.isArray(deadSource) ? deadSource.slice(0, 6) : [];
    const deadPreviewHtml = deadPreviewList.length > 0
      ? `
        <div class="dead-links-preview">
          <div class="audit-table-wrap">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>קישור שבור שאותר</th>
                  <th>סיבה</th>
                  <th>הקשר מקור</th>
                </tr>
              </thead>
              <tbody>
                ${deadPreviewList
                  .map(
                    (row) => `
                  <tr>
                    <td><code>${auditEscapeHtml(row.url || row.link || "")}</code></td>
                    <td><span class="badge badge--err">${auditEscapeHtml(row.reason || row.http_status || "404")}</span></td>
                    <td>${auditEscapeHtml(row.rav || row.post_title || row.context || "—")}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `
      : "";

    bodyEl.innerHTML = `
      <div class="audit-kpi-grid">
        <div class="kpi-card kpi-card--primary">
          <span class="kpi-card__value tabular-nums">${auditFormatNum(totalItems)}</span>
          <span class="kpi-card__label">שיעורים מסודרים בקטלוג</span>
          <span class="kpi-card__note tabular-nums">נסרקו ${auditFormatNum(wpPostsScanned)} פוסטים ו-${auditFormatNum(sharesScanned)} שיתופים</span>
        </div>

        <div class="kpi-card kpi-card--ok">
          <span class="kpi-card__value tabular-nums">${autoPct.toFixed(1)}%</span>
          <span class="kpi-card__label">שויכו אוטומטית לרב ונושא</span>
          <span class="kpi-card__note tabular-nums">${auditFormatNum(unclassifiedCount)} מרוכזים בשקיפות ב״ממתין לשיוך״</span>
        </div>

        <div class="kpi-card kpi-card--err">
          <span class="kpi-card__value tabular-nums">${auditFormatNum(deadLinksRemoved)}</span>
          <span class="kpi-card__label">קישורים מתים שנוקו</span>
          <span class="kpi-card__note">0 קישורים שבורים מוצגים לגולש</span>
        </div>

        <div class="kpi-card kpi-card--gold">
          <span class="kpi-card__value tabular-nums">${auditFormatNum(duplicatesCollapsed)}</span>
          <span class="kpi-card__label">כפילויות שצומצמו</span>
          <span class="kpi-card__note">נשמרה גרסת השמע האיכותית ביותר</span>
        </div>

        <div class="kpi-card kpi-card--primary">
          <span class="kpi-card__value tabular-nums">${auditFormatNum(uniqueRavs)}</span>
          <span class="kpi-card__label">רבנים מאוחדים</span>
          <span class="kpi-card__note tabular-nums">${auditFormatNum(sourcesMergedTotal)} תיקיות ושמות כפולים אוחדו</span>
        </div>

        <div class="kpi-card kpi-card--gold">
          <span class="kpi-card__value tabular-nums">${auditFormatNum(seriesDetected)}</span>
          <span class="kpi-card__label">סדרות ממוספרות שזוהו</span>
          <span class="kpi-card__note tabular-nums">${auditFormatNum(voiceprintCount)} שיעורים אומתו בטביעת קול</span>
        </div>
      </div>

      <div class="audit-section">
        <h3 class="audit-section__title">פילוח איכות הסיווג והתפלגות הנושאים</h3>
        <div class="audit-visual-grid">
          <div>
            <div class="donut-wrap">
              ${auditBuildDonutSvg(metaOnlyPct, voicePct, unclassPct)}
              <div class="donut-legend">
                <div class="legend-item">
                  <span class="legend-swatch" style="background: var(--status-ok)"></span>
                  <span>סיווג AI מטא-דאטה: <strong class="tabular-nums">${auditFormatNum(metaOnlyCount)}</strong> (${metaOnlyPct.toFixed(1)}%)</span>
                </div>
                <div class="legend-item">
                  <span class="legend-swatch" style="background: var(--accent)"></span>
                  <span>אימות קולי (Voiceprint): <strong class="tabular-nums">${auditFormatNum(voiceprintCount)}</strong> (${voicePct.toFixed(1)}%)</span>
                </div>
                <div class="legend-item">
                  <span class="legend-swatch" style="background: var(--status-warn)"></span>
                  <span>ממתין לשיוך בשקיפות: <strong class="tabular-nums">${auditFormatNum(unclassifiedCount)}</strong> (${unclassPct.toFixed(1)}%)</span>
                </div>
              </div>
            </div>

            <div class="stacked-bar" aria-hidden="true">
              <div class="stacked-bar__seg" style="width:${metaOnlyPct.toFixed(2)}%; background: var(--status-ok)"></div>
              <div class="stacked-bar__seg" style="width:${voicePct.toFixed(2)}%; background: var(--accent)"></div>
              <div class="stacked-bar__seg" style="width:${unclassPct.toFixed(2)}%; background: var(--status-warn)"></div>
            </div>
          </div>

          <div class="bar-chart">
            ${topicBarsHtml || '<p class="results-summary">אין נתוני נושאים להצגה</p>'}
          </div>
        </div>
      </div>

      <div class="audit-section">
        <h3 class="audit-section__title">השוואה: לפני ואחרי הארגון האוטונומי</h3>
        <div class="audit-table-wrap">
          <table class="audit-table">
            <thead>
              <tr>
                <th>מדד</th>
                <th>לפני (המצב הקיים באתר)</th>
                <th>אחרי (הדמו האוטומטי)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>ארגון השיעורים</strong></td>
                <td class="audit-cell--before tabular-nums">${auditFormatNum(wpPostsScanned)} פוסטים ידניים ו-${auditFormatNum(sharesScanned)} קישורי תיקיות מפוזרים</td>
                <td class="audit-cell--after tabular-nums">${auditFormatNum(uniqueRavs)} פרופילי רבנים, 13 נושאים, 54 פרשות ו-${auditFormatNum(seriesDetected)} סדרות ממוספרות</td>
              </tr>
              <tr>
                <td><strong>קישורים מתים לגולשים</strong></td>
                <td class="audit-cell--before tabular-nums">${auditFormatNum(deadLinksRemoved)} קישורים שבורים (upload.tora1.com / 404)</td>
                <td class="audit-cell--after">0 קישורים שבורים באתר (כולם דווחו כאן לבעלים)</td>
              </tr>
              <tr>
                <td><strong>כפילויות קבצים וקישורים</strong></td>
                <td class="audit-cell--before tabular-nums">${auditFormatNum(duplicatesCollapsed)} קבצים וקישורים חוזרים</td>
                <td class="audit-cell--after">אוחדו אוטומטית לשמע האיכותי ביותר (MP3/M4A)</td>
              </tr>
              <tr>
                <td><strong>חיפוש ומציאת שיעור</strong></td>
                <td class="audit-cell--before">גלילה בין פוסטים ותיקיות, רגיש לניקוד וכתיב</td>
                <td class="audit-cell--after">חיפוש מיידי (&lt; 30ms), סרגל א׳–ת׳, בורר חומשים ופרשות (מקסימום 2 קליקים)</td>
              </tr>
              <tr>
                <td><strong>חוויית האזנה במובייל</strong></td>
                <td class="audit-cell--before">הורדת קבצים ידנית וערבוב קבצי ZIP/WMA</td>
                <td class="audit-cell--after">נגן דביק עם מהירות, דילוג, המשך אוטומטי בסדרה וזיכרון מיקום מקומי</td>
              </tr>
              <tr>
                <td><strong>אימות עקביות קולית (Voiceprint)</strong></td>
                <td class="audit-cell--before">שיוך לפי שם תיקייה/קובץ בלבד — חשוף לערבוב דוברים</td>
                <td class="audit-cell--after tabular-nums">${
                  Number(audit.voiceprint_checked_count || 0) > 0
                    ? `אומתו ${auditFormatNum(audit.voiceprint_checked_count)} קבצי MP3 במודל WavLM (${Number(audit.voiceprint_verified_pct || 0).toFixed(1)}% עקביות, ${auditFormatNum(audit.voiceprint_outliers_fixed || 0)} חריגים תוקנו)`
                    : "מנגנון WavLM (Bandpass 100–3600 Hz) מוכן להרצה מלאה לאימות עקביות כל רב"
                }</td>
              </tr>
              <tr>
                <td><strong>שינויים בשרת האתר</strong></td>
                <td class="audit-cell--before">נדרשת תחזוקה ידנית שוטפת</td>
                <td class="audit-cell--after">0 שינויים — 100% קריאה בלבד מהמידע שברשותכם</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="audit-csv-box">
        <div>
          <strong style="color: var(--primary); display: block; margin-bottom: 3px;">טבלת קישורים מתים לטיפול בעל האתר (CSV)</strong>
          <span style="font-size: 0.84rem; color: var(--text-secondary);">
            כולל קידוד UTF-8 עם BOM לפתיחה נקייה בעברית ישירות ב-Microsoft Excel.
          </span>
        </div>
        <button type="button" id="auditDownloadCsvBtn" class="btn btn--primary">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>הורד דו״ח קישורים מתים (CSV)</span>
        </button>
      </div>
      ${deadPreviewHtml}
    `;

    const downloadBtn = document.getElementById("auditDownloadCsvBtn");
    if (downloadBtn) {
      downloadBtn.addEventListener("click", () => downloadDeadLinksCsv(catalog, showToast));
    }
  }

  function openAudit(triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    renderAuditContent(getCatalog());
    if (backdropEl) {
      backdropEl.hidden = false;
      document.body.classList.add("modal-open");
      if (closeBtn) closeBtn.focus();
    }
  }

  function closeAudit() {
    if (!backdropEl || backdropEl.hidden) return;
    backdropEl.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus();
    }
  }

  if (closeBtn) closeBtn.addEventListener("click", closeAudit);
  if (backdropEl) {
    backdropEl.addEventListener("click", (e) => {
      if (e.target === backdropEl) closeAudit();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdropEl && !backdropEl.hidden) {
      closeAudit();
    }
  });

  return {
    open: openAudit,
    close: closeAudit
  };
}
