---
name: Vercel dependency compatibility
description: Vercel function-build parsing issues with export-namespace syntax in transitive packages.
---

Vercel's function builder can send transitive package declarations and ESM modules through Babel, even when the app lockfile pins a compatible `tslib`. It also failed on `tar` 7.5's namespace export. Prebuild the Express handler as one CJS bundle; keep runtime package imports statically discoverable, since `createRequire()` around `pdfmake` left it external and caused a production `MODULE_NOT_FOUND`. Include runtime fonts and images with the function.

**Why:** Production logs showed Babel parsing locked-out `tslib` syntax; a ready deployment then returned 503 because bundled PDF modules still required external `pdfmake`. The prebuilt handler and literal dynamic imports resolved both, and production health plus invalid-login requests then returned 200 and handled 401 responses.

**How to apply:** Use `esbuild` with `bundle: true`, `platform: "node"`, and `format: "cjs"` for the API's server graph. Replace `createRequire()` for packages that must be bundled with literal `import()` calls, inspect remaining non-builtin `require()` calls, and test the deployed health and invalid-credential login routes.

Keep the pnpm lockfile synchronized even when a dependency was added using npm locally.

**Why:** Vercel chooses pnpm from the project's package-manager declaration and fails its frozen install when only the npm lockfile was updated. A passing local npm build does not catch that mismatch.

**How to apply:** After dependency changes, run pnpm's frozen-lockfile check before pushing release changes. Resolve lockfile drift rather than disabling frozen installs in production.
