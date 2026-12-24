# AGENTS.md

Instructions for developers and coding agents working in `dugout-value`.

## Prerequisites

- **Node.js**: `>=22.13.0` (GitHub Actions CI uses Node.js 22).
- Install dependencies cleanly from `package-lock.json`:

```bash
npm ci
```

## Local Verification Commands

These commands match the four parallel jobs enforced in `.github/workflows/ci.yml`:

### 1. Lint and Typecheck (`lint-and-typecheck`)

```bash
npm run lint
npx tsc --noEmit
```

### 2. Unit Tests (`unit-tests`)

Run all unit test files in `tests/*.test.mjs` excluding the SSR test (`tests/rendered-html.test.mjs`), which requires a production build first:

```bash
bash -euo pipefail -c '
  shopt -s nullglob
  test_files=()
  for file in tests/*.test.mjs; do
    [[ "$file" != "tests/rendered-html.test.mjs" ]] && test_files+=("$file")
  done
  node --test "${test_files[@]}"
'
```

### 3. Cloudflare Vinext Build and SSR Tests (`build-and-ssr`)

`tests/rendered-html.test.mjs` imports `dist/server/index.js`, so `npm run build` must succeed before running it:

```bash
npm run build
node --test tests/rendered-html.test.mjs
```

### 4. Vercel Next.js Build (`build-vercel`)

Matches the `buildCommand` configured in `vercel.json`:

```bash
npm run build:vercel
```

### Full Test Suite

Runs `npm run build` followed by all test files in `tests/*.test.mjs`:

```bash
npm test
```
