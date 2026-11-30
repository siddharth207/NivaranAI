/**
 * @fileoverview Core Grievance Root-Cause Intelligence & Repeat-Complaint Prevention Engine.
 * @module NivaranAI
 */

const HISTORICAL_TICKETS = Object.freeze([
  { id: "TKT-9012", ward: "Ward 12 - Govindpura", category: "Water/Sanitation", issue: "Main water feeder line leakage near Sector B", closedDaysAgo: 5, rootId: "RC-01" },
  { id: "TKT-8944", ward: "Ward 12 - Govindpura", category: "Water/Sanitation", issue: "Low water pressure & muddy water supply", closedDaysAgo: 11, rootId: "RC-01" },
  { id: "TKT-8810", ward: "MP Nagar Zone 2", category: "Roads/Infra", issue: "Deep potholes causing traffic bottleneck after rain", closedDaysAgo: 8, rootId: "RC-02" },
  { id: "TKT-8795", ward: "App / UPI Gateway", category: "Digital/Billing", issue: "Property tax payment deducted but receipt not generated", closedDaysAgo: 3, rootId: "RC-03" }
]);

const SYSTEM_PROMPT = `You are NivaranAI, an enterprise & civic Grievance Root-Cause Intelligence Engine.
Analyze incoming grievances (Hindi, Hinglish, English) against historical closed tickets.
1. NORMALIZE: Extract core technical/operational issue regardless of language.
2. REPEAT DETECTION: Flag is_repeat=true if a similar issue in the same location/module was closed within 30 days without permanent resolution.
3. ROOT-CAUSE: Identify systemic failure behind the surface symptom.
4. PREVENTION GUARDRAIL: Prescribe an automated workflow rule to prevent recurrence.
Return valid JSON only: {"normalized_issue":"","category":"","is_repeat":boolean,"matched_ticket_id":"","repeat_reason":"","root_cause":"","severity":"","prevention_action":"","auto_close_guardrail":"","preventive_checklist":[]}`;

/**
 * Sanitizes untrusted strings to prevent Cross-Site Scripting (XSS).
 * @param {string} str - Raw user or model text.
 * @returns {string} HTML-escaped string.
 */
function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Validates incoming grievance text and location parameters.
 * @param {string} text - Grievance description.
 * @param {string} location - Zone, ward, or system module.
 * @returns {{valid: boolean, error?: string, cleanText?: string, cleanLocation?: string}}
 */
function validateGrievanceInput(text, location) {
  if (typeof text !== "string" || text.trim().length < 5) {
    return { valid: false, error: "Complaint description must be at least 5 characters." };
  }
  if (text.length > 2000) {
    return { valid: false, error: "Complaint description exceeds 2000 characters limit." };
  }
  const cleanLocation = typeof location === "string" && location.trim() ? location.trim() : "General";
  return { valid: true, cleanText: text.trim(), cleanLocation };
}

/**
 * Calculates repeat-risk score (0-100) based on historical closed tickets and recurrence keywords.
 * @param {string} text - Normalized complaint text.
 * @param {string} location - Target zone or module.
 * @param {Array<Object>} history - Historical closed ticket records.
 * @returns {{riskScore: number, matchedTicket: Object|null, isRepeat: boolean}}
 */
function evaluateRepeatRisk(text, location, history = HISTORICAL_TICKETS) {
  const combined = `${text} ${location}`.toLowerCase();
  const repeatSignals = ["phir", "pichle", "pichli", "again", "dobara", "repeat", "still", "abhi bhi", "closed without"];
  const hasRepeatKeyword = repeatSignals.some((kw) => combined.includes(kw));

  const matchedTicket = history.find((ticket) => {
    const wardMatch = combined.includes(ticket.ward.toLowerCase().split(" ")[0]);
    const topicMatch =
      (ticket.category === "Water/Sanitation" && /(paani|water|pipeline|leak|ganda)/.test(combined)) ||
      (ticket.category === "Roads/Infra" && /(road|pothole|gaddhe|sadak)/.test(combined)) ||
      (ticket.category === "Digital/Billing" && /(upi|payment|tax|receipt|deducted|kat gaye)/.test(combined));
    return wardMatch || topicMatch;
  }) || null;

  let riskScore = 20;
  if (matchedTicket) riskScore += 45;
  if (hasRepeatKeyword) riskScore += 30;
  riskScore = Math.min(100, riskScore);

  return {
    riskScore,
    matchedTicket,
    isRepeat: riskScore >= 65
  };
}

/**
 * Deterministic local classifier for offline resilience and unit testing.
 * @param {string} text - Grievance text.
 * @param {string} location - Zone or module.
 * @returns {Object} Structured root-cause & prevention diagnostic payload.
 */
function classifyLocally(text, location) {
  const { cleanText, cleanLocation } = validateGrievanceInput(text, location);
  const combined = `${cleanText} ${cleanLocation}`.toLowerCase();
  const repeatEval = evaluateRepeatRisk(cleanText, cleanLocation);

  if (/(paani|water|ward 12|pipeline|leak)/.test(combined)) {
    return {
      normalized_issue: "Recurring main pipeline leakage & contaminated water supply in Ward 12",
      category: "Water/Sanitation",
      is_repeat: repeatEval.isRepeat,
      repeat_risk_score: repeatEval.riskScore,
      matched_ticket_id: repeatEval.matchedTicket ? repeatEval.matchedTicket.id : "TKT-9012",
      repeat_reason: "Same location (Ward 12) had TKT-9012 closed 5 days ago; temporary clamp failed under peak morning pressure.",
      root_cause: "Corroded main feeder joint in Ward 12 Sector B undergoing superficial patch repairs instead of pipe segment replacement.",
      severity: "CRITICAL",
      prevention_action: "Replace 12m corroded DI pipe segment & deploy pressure-drop sensors across adjacent 3 blocks.",
      auto_close_guardrail: "BLOCKED: Ticket cannot close without geo-tagged pressure gauge reading (>2.5 bar) & citizen OTP sign-off.",
      preventive_checklist: [
        "Verify upstream valve pressure stability for 24 hrs",
        "Collect water turbidity sample post-repair",
        "Trigger citizen SMS confirmation before ticket closure"
      ]
    };
  }

  if (/(road|pothole|gaddhe|mp nagar|sadak)/.test(combined)) {
    return {
      normalized_issue: "Premature failure of pothole patchwork in MP Nagar Zone 2",
      category: "Roads/Infra",
      is_repeat: repeatEval.isRepeat,
      repeat_risk_score: repeatEval.riskScore,
      matched_ticket_id: repeatEval.matchedTicket ? repeatEval.matchedTicket.id : "TKT-8810",
      repeat_reason: "Re-occurred within 8 days of closing TKT-8810 following rainfall.",
      root_cause: "Clogged side-drain causing waterlogging underneath cold-mix bitumen patch.",
      severity: "HIGH",
      prevention_action: "Mandate stormwater drain desilting 50m upstream before road resurfacing.",
      auto_close_guardrail: "BLOCKED: Require pre-patch drainage clearance photo audit by contractor.",
      preventive_checklist: [
        "Clear adjacent storm drain silt within 50m radius",
        "Verify hot-mix compaction density before contractor payout",
        "Schedule 15-day post-rain inspection alert"
      ]
    };
  }

  return {
    normalized_issue: cleanText.slice(0, 90),
    category: "Digital/Billing",
    is_repeat: repeatEval.isRepeat,
    repeat_risk_score: repeatEval.riskScore,
    matched_ticket_id: repeatEval.matchedTicket ? repeatEval.matchedTicket.id : "None",
    repeat_reason: repeatEval.isRepeat ? "Matches recurring UPI callback timeout pattern (TKT-8795)." : "First-time isolated event.",
    root_cause: "Asynchronous payment gateway webhook timeout during peak load windows.",
    severity: "HIGH",
    prevention_action: "Deploy automated 15-minute payment reconciliation cron job to auto-issue receipts.",
    auto_close_guardrail: "Hold ticket open until bank ledger reconciliation ID is verified.",
    preventive_checklist: [
      "Run automated UPI transaction status poll",
      "Auto-generate receipt PDF upon bank settlement",
      "Alert payment ops if failure rate exceeds 1.5%"
    ]
  };
}

/**
 * Clusters a batch of raw grievance lines into systemic root-cause groups.
 * @param {Array<string>} lines - Array of raw complaint strings.
 * @returns {{total_processed: number, clusters: Array<Object>}}
 */
function clusterBatchLocally(lines) {
  const validLines = (Array.isArray(lines) ? lines : []).map((l) => String(l).trim()).filter(Boolean);
  let waterCount = 0;
  let roadCount = 0;
  let billingCount = 0;
  let otherCount = 0;

  validLines.forEach((line) => {
    const low = line.toLowerCase();
    if (/(paani|water|pipeline|leak|ward 12)/.test(low)) waterCount++;
    else if (/(road|pothole|gaddhe|mp nagar|traffic)/.test(low)) roadCount++;
    else if (/(upi|payment|tax|receipt|debited|billing)/.test(low)) billingCount++;
    else otherCount++;
  });

  const clusters = [];
  if (waterCount > 0) {
    clusters.push({
      cluster_name: "Ward 12 Water Contamination & Main Feeder Leak",
      ticket_count: waterCount,
      root_cause: "Unsealed feeder pipe joint causing sewage back-suction during low pressure.",
      prevention_strategy: "Full joint replacement + automated pressure-drop alert before ticket closure."
    });
  }
  if (roadCount > 0) {
    clusters.push({
      cluster_name: "MP Nagar Road Patchwork & Drainage Failure",
      ticket_count: roadCount,
      root_cause: "Surface patching done without clearing blocked stormwater drains.",
      prevention_strategy: "Mandatory drainage audit checklist before road contractor payout."
    });
  }
  if (billingCount > 0) {
    clusters.push({
      cluster_name: "UPI Payment Webhook Reconciliation Lag",
      ticket_count: billingCount,
      root_cause: "Gateway callback timeout leaving settled transactions marked unpaid.",
      prevention_strategy: "Automated 15-minute background ledger sync."
    });
  }
  if (otherCount > 0) {
    clusters.push({
      cluster_name: "Localized Civic Maintenance (Sanitation & Lighting)",
      ticket_count: otherCount,
      root_cause: "Missed beat-level routing schedule in Sector B.",
      prevention_strategy: "GPS route-completion verification for ward vehicles."
    });
  }

  return { total_processed: validLines.length, clusters };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    HISTORICAL_TICKETS,
    SYSTEM_PROMPT,
    escapeHTML,
    validateGrievanceInput,
    evaluateRepeatRisk,
    classifyLocally,
    clusterBatchLocally
  };
}
