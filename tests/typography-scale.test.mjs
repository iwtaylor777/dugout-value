import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const APP_DIR = path.resolve(import.meta.dirname, "../app");

function findCssFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findCssFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".css")) {
      results.push(full);
    }
  }
  return results.sort();
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => "\n".repeat((m.match(/\n/g) || []).length));
}

test("globals.css defines semantic rem typography tokens and sets no fixed px font-size on html", () => {
  const globals = stripComments(fs.readFileSync(path.join(APP_DIR, "globals.css"), "utf8"));
  const rootMatch = globals.match(/:root\s*\{([^}]+)\}/);
  assert.ok(rootMatch, "Expected :root block in app/globals.css");

  const expectedTokens = [
    "--text-2xs",
    "--text-xs",
    "--text-sm",
    "--text-md",
    "--text-base",
    "--text-lg",
    "--text-xl",
    "--text-2xl",
    "--text-3xl",
    "--text-4xl",
    "--text-5xl",
    "--text-display",
  ];

  for (const token of expectedTokens) {
    const re = new RegExp(`${token}\\s*:\\s*\\d+(?:\\.\\d+)?rem\\s*;`);
    assert.match(rootMatch[1], re, `Expected ${token} in rem inside :root`);
  }

  for (const match of globals.matchAll(/(?:^|[}\s])html\s*\{([^}]+)\}/g)) {
    assert.doesNotMatch(
      match[1],
      /font-size\s*:\s*\d+(?:\.\d+)?px/i,
      "html must not set a fixed px font-size",
    );
  }
});

test("no hardcoded px font-size or font shorthand declarations remain across app stylesheets", () => {
  const cssFiles = findCssFiles(APP_DIR);
  assert.equal(cssFiles.length, 9, "Expected 9 CSS files under app/");

  const violations = [];
  for (const file of cssFiles) {
    const rel = path.relative(path.resolve(APP_DIR, ".."), file);
    const clean = stripComments(fs.readFileSync(file, "utf8"));
    for (const match of clean.matchAll(/(?<![\w-])(font-size|font)\s*:\s*([^;}]+)/g)) {
      const value = match[2].replace(/\s+/g, " ").trim();
      if (!/\d+(?:\.\d+)?px\b/.test(value)) continue;
      // Allow SVG viewBox text units (scaled with SVG container width)
      const before = clean.slice(Math.max(0, match.index - 120), match.index);
      if (before.includes("svg text") && before.lastIndexOf("svg text") > before.lastIndexOf("}")) {
        continue;
      }
      const line = clean.slice(0, match.index).split("\n").length;
      violations.push(`${rel}:${line} ${match[1]}: ${value}`);
    }
  }

  assert.deepEqual(violations, [], `Found hardcoded px font declarations:\n${violations.join("\n")}`);
});

test("all viewport-unit clamp() font declarations are zoom-safe (combine rem + vw and reach max by 640px)", () => {
  const cssFiles = findCssFiles(APP_DIR);
  const globals = stripComments(fs.readFileSync(path.join(APP_DIR, "globals.css"), "utf8"));
  const tokens = {};
  for (const m of globals.matchAll(/(--text-[\w-]+)\s*:\s*(\d+(?:\.\d+)?)rem/g)) {
    tokens[m[1]] = parseFloat(m[2]);
  }

  function resolveRem(expr) {
    const trimmed = expr.trim();
    const varMatch = trimmed.match(/^var\((--text-[\w-]+)\)$/);
    if (varMatch && varMatch[1] in tokens) return tokens[varMatch[1]];
    const remMatch = trimmed.match(/^(\d+(?:\.\d+)?)rem$/);
    if (remMatch) return parseFloat(remMatch[1]);
    return null;
  }

  const violations = [];
  for (const file of cssFiles) {
    const rel = path.relative(path.resolve(APP_DIR, ".."), file);
    const clean = stripComments(fs.readFileSync(file, "utf8"));
    for (const match of clean.matchAll(/(?<![\w-])(font-size|font)\s*:\s*([^;}]+)/g)) {
      const value = match[2].replace(/\s+/g, " ").trim();
      if (!value.includes("clamp(") || !/\d+(?:\.\d+)?vw\b/.test(value)) continue;
      const line = clean.slice(0, match.index).split("\n").length;
      const clampMatch = value.match(
        /clamp\(\s*([^,]+),\s*calc\(\s*([^+]+)\+\s*(\d+(?:\.\d+)?)vw\s*\),\s*((?:var\([^)]+\)|[^)]+))\)/,
      );
      if (!clampMatch) {
        violations.push(`${rel}:${line} non-zoom-safe clamp(): ${value}`);
        continue;
      }
      const baseRem = resolveRem(clampMatch[2]);
      const vw = parseFloat(clampMatch[3]);
      const maxRem = resolveRem(clampMatch[4]);
      if (baseRem === null || maxRem === null) {
        violations.push(`${rel}:${line} could not parse rem bounds: ${value}`);
        continue;
      }
      // At 640px CSS width (200% desktop zoom of 1280px) with 1rem = 16px:
      // baseRem * 16 + vw * 6.4 must be >= maxRem * 16
      const at640Px = baseRem * 16 + vw * 6.4;
      const maxPx = maxRem * 16;
      if (at640Px + 0.01 < maxPx) {
        violations.push(`${rel}:${line} clamp() only reaches ${at640Px.toFixed(2)}px < ${maxPx.toFixed(2)}px at 640px: ${value}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Found F94-violating clamp() rules:\n${violations.join("\n")}`);
});
