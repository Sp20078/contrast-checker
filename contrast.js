// Pure color contrast functions. No DOM access, so they are easy to test.

/**
 * Read a hex color. Accepts #rgb or #rrggbb, with or without the #.
 * Returns { r, g, b } with values 0-255, or null for bad input.
 */
export function parseHex(value) {
  if (typeof value !== "string") return null;

  let hex = value.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex
      .split("")
      .map(function (part) {
        return part + part;
      })
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;

  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

/**
 * Turn { r, g, b } into a lowercase #rrggbb string.
 */
export function toHex(rgb) {
  function part(value) {
    return value.toString(16).padStart(2, "0");
  }
  return "#" + part(rgb.r) + part(rgb.g) + part(rgb.b);
}

/**
 * WCAG relative luminance of an sRGB color. Runs from 0 (black) to 1 (white).
 */
export function relativeLuminance(rgb) {
  function channel(value) {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  return (
    0.2126 * channel(rgb.r) +
    0.7152 * channel(rgb.g) +
    0.0722 * channel(rgb.b)
  );
}

/**
 * WCAG contrast ratio between two colors. Runs from 1 to 21.
 */
export function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Format a ratio like "4.63:1". It rounds down to 2 decimals, so a
 * failing ratio never shows as a passing value (for example 4.499 -> 4.49).
 */
export function formatRatio(ratio) {
  const floored = Math.floor(ratio * 100) / 100;
  return floored.toFixed(2).replace(/\.?0+$/, "") + ":1";
}

/**
 * WCAG 2.x grades for AA and AAA at normal and large text sizes.
 */
export function checkContrast(ratio) {
  return {
    normalAA: ratio >= 4.5,
    normalAAA: ratio >= 7,
    largeAA: ratio >= 3,
    largeAAA: ratio >= 4.5,
  };
}

/**
 * Check two hex colors. Returns null if either color is invalid.
 */
export function evaluate(textHex, bgHex) {
  const text = parseHex(textHex);
  const background = parseHex(bgHex);
  if (!text || !background) return null;

  const ratio = contrastRatio(text, background);
  return {
    text: toHex(text),
    background: toHex(background),
    ratio: ratio,
    grades: checkContrast(ratio),
  };
}

/**
 * Read text and background colors from a URL query string.
 * Expects ?text=...&bg=... . Returns null if either color is missing or invalid.
 */
export function readColors(search) {
  const params = new URLSearchParams(search);
  const text = parseHex(params.get("text"));
  const background = parseHex(params.get("bg"));
  if (!text || !background) return null;
  return { text: toHex(text), background: toHex(background) };
}

/**
 * Build a URL query string like "?text=%23222222&bg=%23ffffff" for two colors.
 * Returns an empty string if either color is invalid.
 */
export function buildQuery(textHex, bgHex) {
  const result = evaluate(textHex, bgHex);
  if (!result) return "";
  const params = new URLSearchParams({ text: result.text, bg: result.background });
  return "?" + params.toString();
}

/**
 * Build a full shareable URL from a base URL and two colors.
 * Any query string or hash on the base is replaced.
 * Returns an empty string if either color is invalid.
 */
export function shareUrl(base, textHex, bgHex) {
  const query = buildQuery(textHex, bgHex);
  if (!query) return "";
  const clean = String(base).split(/[?#]/)[0];
  return clean + query;
}
