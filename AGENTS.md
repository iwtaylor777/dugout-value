# Repository Guidelines

## Node.js Runtime & Dependency Management

- Use **Node 22** (`>=22.13.0`, matching `package.json` `engines.node`), pinned in `.nvmrc` (run `nvm use` if using nvm).
- Use `npm ci` for clean, reproducible installs from `package-lock.json`.
- Whenever you modify `package.json` dependencies or metadata, regenerate and commit `package-lock.json` under Node 22 (`npm install`) and verify `npm ci` passes cleanly before pushing. Do not bypass lockfile mismatches with an `npm install` fallback in CI.

## Verification Commands

Run these checks locally so agents and CI execute the same verification suite:

- `npm ci` — clean install from `package-lock.json`
- `npm run lint` — ESLint checks across the codebase
- `npm test` — builds the Vinext target (`npm run build`) and runs the Node test suite (`node --test tests/*.test.mjs`)
- `npm run build:vercel` — verifies the Vercel Next.js build target configured in `vercel.json`
