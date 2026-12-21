import test from "node:test";
import assert from "node:assert/strict";

import {
  checkContrast,
  contrastRatio,
  evaluate,
  formatRatio,
  parseHex,
  relativeLuminance,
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
