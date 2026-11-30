/**
 * @fileoverview Automated Unit & Integration Test Suite for NivaranAI.
 * Compatible with both Node.js CLI (`node tests.js`) and Browser Runner.
 */

const engine = typeof require !== "undefined" ? require("./app.js") : window;

function runAllNivaranTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, pass: true });
    } catch (err) {
      results.push({ name, pass: false, error: err.message });
    }
  }

  function assertEqual(actual, expected, msg = "") {
    if (actual !== expected) {
      throw new Error(`${msg} Expected "${expected}", got "${actual}"`);
    }
  }

  function assertTrue(condition, msg = "") {
    if (!condition) {
      throw new Error(msg || "Expected condition to be true");
    }
  }

  // 1. Input Validation Tests
  test("Validation rejects empty or whitespace-only complaints", () => {
    assertEqual(engine.validateGrievanceInput("   ", "Ward 12").valid, false);
  });

  test("Validation rejects overly short strings (<5 chars)", () => {
    assertEqual(engine.validateGrievanceInput("help", "Ward 12").valid, false);
  });

  test("Validation rejects payload exceeding 2000 characters", () => {
    assertEqual(engine.validateGrievanceInput("a".repeat(2005), "Ward 12").valid, false);
  });

  test("Validation defaults empty location to General", () => {
    const res = engine.validateGrievanceInput("Pipeline broken near market", "");
    assertEqual(res.valid, true);
    assertEqual(res.cleanLocation, "General");
  });

  // 2. Security & XSS Sanitization Tests
  test("XSS sanitization escapes malicious script tags", () => {
    const clean = engine.escapeHTML("<script>alert('xss')</script>");
    assertEqual(clean, "&lt;script&gt;alert(&#039;xss&#039;)&lt;/script&gt;");
  });

  // 3. Repeat-Complaint Detection Tests
  test("Hinglish repeat water complaint triggers high repeat risk (>=65)", () => {
    const res = engine.evaluateRepeatRisk("Bhai pichle hafte bhi Ward 12 mein paani leak tha", "Ward 12");
    assertTrue(res.isRepeat, "Expected repeat flag to be true");
    assertTrue(res.riskScore >= 65, "Expected riskScore >= 65");
  });

  test("Repeat water grievance links to historical ticket TKT-9012", () => {
    const diag = engine.classifyLocally("Ward 12 mein abhi bhi ganda paani aa raha hai", "Ward 12");
    assertEqual(diag.matched_ticket_id, "TKT-9012");
    assertEqual(diag.severity, "CRITICAL");
  });

  test("Road pothole re-complaint triggers drainage root-cause & prevention checklist", () => {
    const diag = engine.classifyLocally("MP Nagar road potholes broken again after rain", "MP Nagar Zone 2");
    assertEqual(diag.category, "Roads/Infra");
    assertTrue(Array.isArray(diag.preventive_checklist) && diag.preventive_checklist.length >= 3);
  });

  test("UPI payment failure maps to Digital/Billing reconciliation guardrail", () => {
    const diag = engine.classifyLocally("UPI payment deducted twice but receipt not generated", "App");
    assertEqual(diag.category, "Digital/Billing");
    assertTrue(diag.prevention_action.includes("reconciliation"));
  });

  // 4. Bulk Batch Clustering Tests
  test("Bulk batch clustering groups mixed complaints into distinct root-cause clusters", () => {
    const sampleBatch = [
      "Ward 12 water leak",
      "Ward 12 dirty water supply",
      "MP Nagar road potholes",
      "UPI payment failed"
    ];
    const batchRes = engine.clusterBatchLocally(sampleBatch);
    assertEqual(batchRes.total_processed, 4);
    assertEqual(batchRes.clusters.length, 3);
  });

  return results;
}

if (typeof module !== "undefined" && module.exports) {
  const outcomes = runAllNivaranTests();
  const failed = outcomes.filter((o) => !o.pass);
  outcomes.forEach((o) => console.log(`${o.pass ? "PASS" : "FAIL"}: ${o.name}${o.error ? " -> " + o.error : ""}`));
  if (failed.length > 0) process.exit(1);
}
