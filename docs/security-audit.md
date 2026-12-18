# Dependency audit

On 2026-12-14, the full workspace audit reported seven findings before the
Portfolio MCP changes. Lighthouse CI 0.17.0 removes the affected dependency
paths for `extract-zip`, the old WebDriver BiDi `zod`, and `glob`. The three
previous audit exceptions were removed. The workspace uses `css-what` 8.1.0
through an override until SVGO and css-select accept the patched series.
The SVG optimizer test checks that the patched tokenizer and Astro work together.

- [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4)
- [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942)
- [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff)

Node 26.15.1, pnpm 10.34.9 and Gitleaks 8.30.1 are pinned in `mise.toml`.
CI installs the shared lockfile with frozen resolution, scans full Git history
with secrets redacted and checks both the production and full dependency graphs.
Network errors and incomplete reports fail the audit. The exceptions file is
empty and the policy tests cover stale or expired exceptions and unreviewed paths.

```sh
mise install
mise run setup
mise run audit
mise run security:secrets
mise run test
```

## Previous audit — 2026-12-03

### Scope and results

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

### Package manager and CI

pnpm itself is not covered by the application's dependency audit. Version 10.19.0
is affected by installation path-traversal advisories including
[GHSA-vq4v-j7r6-jq4m](https://github.com/pnpm/pnpm/security/advisories/GHSA-vq4v-j7r6-jq4m)
and [GHSA-c59q-g84q-2gj5](https://github.com/pnpm/pnpm/security/advisories/GHSA-c59q-g84q-2gj5).
The toolchain therefore pins pnpm 10.34.9, with the registry SHA-512 integrity
recorded in `package.json`. Mise uses the npm backend so pnpm runs on the pinned
Node 26.15.1 instead of the old standalone executable's bundled Node 20.

Gitleaks 8.30.1 scans Git history with secret values redacted. CI and deployment
fetch full history and run secret scanning, an unfiltered production dependency
audit, and the full dependency policy check before building. The CI also tests
the policy's rejection of new paths, new advisories, expired/stale exceptions,
and unavailable audit data. Network errors do not pass the dependency check.

GitHub Actions are pinned to verified commit SHAs. Deployment runs the
Cloudflare CLI (`cf deploy ./dist`, 2026-12) from the project's own
dependencies instead of Wrangler Action, so the build and deploy both run on
Node 26.15.1.

Biome remains at 2.4.15. The compatible-range refresh selected 2.6.3, which added
Markdown formatting across existing articles and deprecated the current config.
There was no Biome security finding, so that unrelated formatter migration is
excluded and the previously verified version is pinned explicitly.

### Temporary security overrides

`package.json` narrowly overrides legacy development dependencies:

| Dependency | Patched version | Compatibility checked |
| --- | --- | --- |
| `tmp` below 0.2.7 | 0.2.7 | `fileSync`, private file mode, cleanup callback |
| `@lhci/cli > uuid` | 11.1.1 | CommonJS `v4()` used for report filenames |
| `basic-ftp` at or below 6.2.3 | 6.2.6 | `get-uri` FTP client: `access`, `lastMod`, `list`, `downloadTo`, `close` |
| `ws` 7 below 7.5.14 | 7.5.14 | Same 7.x client already imported by Lighthouse |
| `ws` 8 below 8.23.0 | 8.23.1 | Same 8.x client already imported by Puppeteer and Miniflare |

`basic-ftp` 6.2.6 closes [GHSA-r4jh-29pc-gfqr](https://github.com/advisories/GHSA-r4jh-29pc-gfqr)
and [GHSA-5pm8-86m8-9m6r](https://github.com/advisories/GHSA-5pm8-86m8-9m6r).
`ws` 7.5.14 and 8.23.1 close [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)
on the Lighthouse, Puppeteer, and Wrangler/Miniflare paths. These packages are
development dependencies; production audit does not include them, and the full
policy check does.

These overrides avoid replacing Puppeteer or its schema validator with an
unsupported major version. Remove the overrides when upstream dependencies
request patched versions directly. The Lighthouse integration is exercised
by the complete seven-URL, three-run performance check.

### Remaining development-only findings

| Advisory | Dependency and exact scope | Current exposure and follow-up |
| --- | --- | --- |
| [GHSA-jmr9-qjv8-65gv](https://github.com/advisories/GHSA-jmr9-qjv8-65gv) | `@lhci/cli > lighthouse > puppeteer-core > @puppeteer/browsers > extract-zip@2.0.1` | Archive symlink traversal; no patched `extract-zip` release. This workflow uses installed Chrome, never browser archive downloads or arbitrary ZIP extraction. Update LHCI/Puppeteer when a compatible fix removes or patches this dependency. |
| [GHSA-7pqw-9j4j-h8q3](https://github.com/advisories/GHSA-7pqw-9j4j-h8q3) | Same `extract-zip@2.0.1` path | Archive symlink writes; same unused download/extraction path and follow-up. |
| [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | `@lhci/cli > lighthouse > puppeteer-core > chromium-bidi > zod@3.25.76` | Collection-validation memory exhaustion in WebDriver BiDi. Lighthouse uses CDP, not BiDi; production Astro uses patched Zod 4.6.7. Wait for a compatible Puppeteer/BiDi upgrade rather than substituting Zod 4 into a Zod 3 consumer. |

These exceptions expire on **2027-01-26**. `security/audit-exceptions.json` matches
each GHSA, severity, package, exact installed version, and complete dependency path.
Any other package/version/path, new advisory, expired exception, or obsolete
exception fails `pnpm security:audit`. The separate `pnpm audit --prod` has no
exceptions. If browser downloading, WebDriver BiDi, remote targets, or untrusted
inputs are added to the Lighthouse workflow, reassess these exceptions first.

### Verification commands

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
