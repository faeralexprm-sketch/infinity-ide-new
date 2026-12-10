import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeNFKC,
  shannonEntropy,
  scanAndMaskDLP,
  compileNLToAegisWAF,
} from "./aegisFilter";

test("normalizeNFKC strips zero-width characters", () => {
  const input = "PR\u200BM\uFEFF-Spark";
  assert.equal(normalizeNFKC(input), "PRM-Spark");
});

test("scanAndMaskDLP masks API keys and detects prompt/XSS injection", () => {
  const keyResult = scanAndMaskDLP("token sk-test1234567890abcdef1234");
  assert.equal(keyResult.sanitized, true);
  assert.ok(keyResult.cleanText.includes("[AEGIS-MASKED]"));

  const xssResult = scanAndMaskDLP("<script>alert(1)</script>");
  assert.equal(xssResult.blocked, true);
  assert.ok(shannonEntropy("abcdefgh12345678") > 3.5);
});

test("compileNLToAegisWAF outputs valid rule DSL", () => {
  const rateRule = compileNLToAegisWAF("Limit high rate DDoS traffic");
  assert.equal(rateRule.action, "RATE_LIMIT");
  assert.ok(rateRule.dsl.includes("RATE_LIMIT"));

  const botRule = compileNLToAegisWAF("Challenge bot scrapers");
  assert.equal(botRule.action, "CHALLENGE");
});
