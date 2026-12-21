import test from "node:test";
import assert from "node:assert/strict";

import {
  buildQuery,
  checkContrast,
  contrastRatio,
  evaluate,
  formatRatio,
  parseHex,
  readColors,
  relativeLuminance,
  shareUrl,
  toHex,
} from "../contrast.js";

test("parseHex: reads 3-digit and 6-digit hex, with or without #", () => {
  assert.deepEqual(parseHex("#fff"), { r: 255, g: 255, b: 255 });
  assert.deepEqual(parseHex("000"), { r: 0, g: 0, b: 0 });
  assert.deepEqual(parseHex("#222222"), { r: 34, g: 34, b: 34 });
  assert.deepEqual(parseHex(" 1A2b3C "), { r: 26, g: 43, b: 60 });
});

test("parseHex: rejects bad input", () => {
  assert.equal(parseHex(""), null);
  assert.equal(parseHex("#12"), null);
  assert.equal(parseHex("#12345"), null);
  assert.equal(parseHex("#gggggg"), null);
  assert.equal(parseHex("red"), null);
  assert.equal(parseHex(null), null);
  assert.equal(parseHex(123456), null);
});

test("toHex: pads short parts and returns lowercase", () => {
  assert.equal(toHex({ r: 0, g: 0, b: 0 }), "#000000");
  assert.equal(toHex({ r: 255, g: 255, b: 255 }), "#ffffff");
  assert.equal(toHex({ r: 26, g: 43, b: 60 }), "#1a2b3c");
  assert.equal(toHex(parseHex("#ABC")), "#aabbcc");
});

test("relativeLuminance: black is 0 and white is 1", () => {
  assert.equal(relativeLuminance({ r: 0, g: 0, b: 0 }), 0);
  assert.ok(Math.abs(relativeLuminance({ r: 255, g: 255, b: 255 }) - 1) < 1e-9);
});

test("contrastRatio: black on white is 21 and same colors are 1", () => {
  const black = { r: 0, g: 0, b: 0 };
  const white = { r: 255, g: 255, b: 255 };
  assert.ok(Math.abs(contrastRatio(black, white) - 21) < 1e-9);
  assert.equal(contrastRatio(black, black), 1);
  assert.equal(contrastRatio(white, white), 1);
});

test("contrastRatio: does not depend on color order", () => {
  const blue = parseHex("#2f6fed");
  const white = parseHex("#ffffff");
  assert.equal(contrastRatio(blue, white), contrastRatio(white, blue));
});

test("contrastRatio: #767676 on white is about 4.54", () => {
  const ratio = contrastRatio(parseHex("#767676"), parseHex("#ffffff"));
  assert.ok(Math.abs(ratio - 4.54) < 0.01);
});

test("formatRatio: rounds down to 2 decimals and drops trailing zeros", () => {
  assert.equal(formatRatio(21), "21:1");
  assert.equal(formatRatio(4.5), "4.5:1");
  assert.equal(formatRatio(4.63), "4.63:1");
  assert.equal(formatRatio(4.499), "4.49:1");
  assert.equal(formatRatio(3.05), "3.05:1");
});

test("checkContrast: applies the AA and AAA thresholds", () => {
  assert.deepEqual(checkContrast(21), {
    normalAA: true,
    normalAAA: true,
    largeAA: true,
    largeAAA: true,
  });
  assert.deepEqual(checkContrast(7), {
    normalAA: true,
    normalAAA: true,
    largeAA: true,
    largeAAA: true,
  });
  assert.deepEqual(checkContrast(4.5), {
    normalAA: true,
    normalAAA: false,
    largeAA: true,
    largeAAA: true,
  });
  assert.deepEqual(checkContrast(4.49), {
    normalAA: false,
    normalAAA: false,
    largeAA: true,
    largeAAA: false,
  });
  assert.deepEqual(checkContrast(3), {
    normalAA: false,
    normalAAA: false,
    largeAA: true,
    largeAAA: false,
  });
  assert.deepEqual(checkContrast(1), {
    normalAA: false,
    normalAAA: false,
    largeAA: false,
    largeAAA: false,
  });
});

test("evaluate: returns normal colors, ratio and grades", () => {
  const result = evaluate("#FFF", " #000 ");
  assert.deepEqual(result.text, "#ffffff");
  assert.deepEqual(result.background, "#000000");
  assert.ok(Math.abs(result.ratio - 21) < 1e-9);
  assert.deepEqual(result.grades, {
    normalAA: true,
    normalAAA: true,
    largeAA: true,
    largeAAA: true,
  });
});

test("evaluate: #777777 on white fails normal-text AA", () => {
  const result = evaluate("#777777", "#ffffff");
  assert.ok(result.ratio > 4.4 && result.ratio < 4.5);
  assert.equal(result.grades.normalAA, false);
  assert.equal(result.grades.largeAA, true);
  assert.equal(formatRatio(result.ratio), "4.47:1");
});

test("evaluate: returns null when a color is invalid", () => {
  assert.equal(evaluate("#fff", "nope"), null);
  assert.equal(evaluate("", "#fff"), null);
});

test("readColors: reads text and bg from a query string", () => {
  assert.deepEqual(readColors("?text=%232563eb&bg=%23ffffff"), {
    text: "#2563eb",
    background: "#ffffff",
  });
  assert.deepEqual(readColors("?text=abc&bg=000"), {
    text: "#aabbcc",
    background: "#000000",
  });
  assert.deepEqual(readColors("text=#ABCDEF&bg=#123"), {
    text: "#abcdef",
    background: "#112233",
  });
});

test("readColors: returns null when a color is missing or invalid", () => {
  assert.equal(readColors(""), null);
  assert.equal(readColors("text=%23fff"), null);
  assert.equal(readColors("bg=%23fff"), null);
  assert.equal(readColors("?text=%23fff&bg=nope"), null);
  assert.equal(readColors("?text=%2312&bg=%23fff"), null);
});

test("buildQuery: builds a query string and round-trips with readColors", () => {
  const query = buildQuery("#FFF", "#000");
  assert.equal(query, "?text=%23ffffff&bg=%23000000");
  assert.deepEqual(readColors(query), {
    text: "#ffffff",
    background: "#000000",
  });
  assert.equal(buildQuery("#abc", "#def"), "?text=%23aabbcc&bg=%23ddeeff");
});

test("buildQuery: returns an empty string for bad input", () => {
  assert.equal(buildQuery("#fff", "nope"), "");
  assert.equal(buildQuery("", "#000"), "");
});

test("shareUrl: adds the colors to a plain URL", () => {
  assert.equal(
    shareUrl("https://sp20078.github.io/contrast-checker/", "#2563eb", "#ffffff"),
    "https://sp20078.github.io/contrast-checker/?text=%232563eb&bg=%23ffffff"
  );
  assert.equal(
    shareUrl("http://localhost:8000/", "#abc", "#000"),
    "http://localhost:8000/?text=%23aabbcc&bg=%23000000"
  );
});

test("shareUrl: replaces an old query string or hash", () => {
  assert.equal(
    shareUrl("https://example.com/app/?text=%23111111&bg=%23222222", "#fff", "#000"),
    "https://example.com/app/?text=%23ffffff&bg=%23000000"
  );
  assert.equal(
    shareUrl("https://example.com/app/#top", "#fff", "#000"),
    "https://example.com/app/?text=%23ffffff&bg=%23000000"
  );
});

test("shareUrl: returns an empty string for bad input", () => {
  assert.equal(shareUrl("https://example.com/", "#fff", "nope"), "");
  assert.equal(shareUrl("https://example.com/", "", "#000"), "");
});
