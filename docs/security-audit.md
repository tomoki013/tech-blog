# Security audit — 2026-12-03 (updated 2026-12-10)

## Scope and results

The site stays fully static (`output: "static"`). There is no Node server,
runtime image endpoint, user upload, authentication, database, or CMS in production.
Build dependencies still matter: compromised or malicious input can affect a developer
machine or CI even when the published site contains only static assets.

The initial full `pnpm audit` reported 124 findings: 2 critical, 58 high,
48 moderate, and 16 low. After the updates, `pnpm audit --prod` reports zero
known vulnerabilities. The full audit retains three high findings confined to
the Lighthouse CI dependency tree; these are documented below, not hidden from
the raw audit command.

Updated Astro to 7.4.14, Tailwind to 4.3.3, Astro Check to 0.9.12, Lighthouse CI
to 0.15.1, Wrangler to 4.154.0, and transitive packages within their supported
version ranges. Astro's schema import now uses `astro/zod`. Node 26's deprecated
`module.register()` warning and all 13 Astro Check hints are resolved.

The 2026-11-28 production deploy failed `pnpm audit --prod` on Astro 7.4.2:
[GHSA-r3h5-4585-7x3w](https://github.com/advisories/GHSA-r3h5-4585-7x3w) (moderate,
`@astrojs/node` image endpoint; this site has no Node adapter or runtime image
endpoint) and [GHSA-mh32-jxcr-mh9f](https://github.com/advisories/GHSA-mh32-jxcr-mh9f)
(low, dynamic tag names). Both are fixed in Astro 7.4.7 and 7.4.5 respectively.
The direct dependency is now `astro@^7.4.14`.

Astro 7 changes Markdown processing and whitespace handling. The project explicitly
keeps the Unified processor, existing rehype transforms, and `compressHTML: true`.
`@astrojs/markdown-remark` was already part of Astro 6's dependency tree; its explicit
dependency preserves link cards, table wrappers, task-list labels, and highlighting.
It does not enable MDX or add browser JavaScript.

## Package manager and CI

pnpm itself is not covered by the application's dependency audit. Version 10.19.0
is affected by installation path-traversal advisories including
[GHSA-vq4v-j7r6-jq4m](https://github.com/pnpm/pnpm/security/advisories/GHSA-vq4v-j7r6-jq4m)
and [GHSA-c59q-g84q-2gj5](https://github.com/pnpm/pnpm/security/advisories/GHSA-c59q-g84q-2gj5).
The toolchain therefore pins pnpm 10.34.9, with the registry SHA-512 integrity
recorded in `package.json`. Mise uses the npm backend so pnpm runs on the pinned
Node 26.12.1 instead of the old standalone executable's bundled Node 20.

Gitleaks 8.30.1 scans Git history with secret values redacted. CI and deployment
fetch full history and run secret scanning, an unfiltered production dependency
audit, and the full dependency policy check before building. The CI also tests
the policy's rejection of new paths, new advisories, expired/stale exceptions,
and unavailable audit data. Network errors do not pass the dependency check.

GitHub Actions are pinned to verified commit SHAs. Deployment runs the
Cloudflare CLI (`cf deploy ./dist`, 2026-12) from the project's own
dependencies instead of Wrangler Action, so the build and deploy both run on
Node 26.12.1.

Biome is on 2.6 (2026-12-10). Its new Markdown formatter would rewrite the
articles, so `markdown.formatter.enabled` is `false`; the config was migrated
with `biome migrate` (`preset` instead of `recommended`).

## Temporary security overrides

`pnpm-workspace.yaml` narrowly overrides one development dependency:

| Override | Why | Compatibility checked |
| --- | --- | --- |
| `@lhci/cli > chrome-launcher` → `^1.2.3` | `@lhci/cli` 0.16 still asks for chrome-launcher 0.15, whose rimraf 3 pulls glob 7 (absolute `ignore` bypass) | `Launcher.getInstallations` and `launch`, as used by `@lhci/cli/src/utils.js` (`scripts/audit-dependencies.test.mjs`) |

The 2026-12-10 update (LHCI 0.16.1, current Lighthouse/Puppeteer) removed the
earlier `tmp`, `uuid`, `basic-ftp` and `ws` overrides: their patched versions
are now requested directly. Remove the chrome-launcher override when `@lhci/cli`
depends on chrome-launcher 1.x.

## Remaining development-only findings

None. The `extract-zip` and `zod@3` findings under Puppeteer are gone after the
update, so `security/audit-exceptions.json` is empty. Any new advisory fails
`pnpm security:audit`; the separate `pnpm audit --prod` has no exceptions.

## Verification commands

Run inside a mise-enabled shell, or prefix commands with `mise exec --`:

```bash
pnpm install --frozen-lockfile
pnpm audit --prod
pnpm security:audit
pnpm test:security
pnpm security:secrets
pnpm check
pnpm lint
pnpm typecheck
pnpm build
pnpm perf:js-budget
pnpm perf:lhci
pnpm exec cf deploy --dry-run ./dist
```

Use `pnpm audit` for the unchanged, unfiltered full report. It exits nonzero
while the three upstream development findings remain. An audit or secret scan
is a bounded automated check, not a guarantee that every security issue is absent.

The migration comparison covered 45 HTML routes, their titles, canonical and
alternate locale links, heading IDs, main elements, and article export targets.
It preserved four link cards, four tables, and 106 labeled task checkboxes.
The updated Markdown typography corrected one opening curly quotation mark in
an English heading; its anchor ID is unchanged. Light/dark rendering and the
client-side language/article navigation were also checked in the browser.
