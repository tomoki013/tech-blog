# Claude Code Guidance

This repository is an Astro v7 + Tailwind CSS v4 static engineering blog and portfolio site.

## Before making changes

**Read `docs/frontend-quality-standards.md` before changing UI, pages, routing, content schema, SEO, accessibility, or performance-related code.**

## Architecture constraints

- Preserve the Astro static-first architecture (`output: "static"`).
- Do not add React, MDX, a database, an API, a CMS, analytics, or heavy dependencies without explicit approval.
- Keep client-side JavaScript minimal. The JS gzip budget is 50 KB.
- Keep semantic HTML and accessibility intact (Lighthouse accessibility ≥ 0.95).
- Keep Japanese (`/`) and English (`/en/`) routes consistent and paired.
- Keep performance budgets passing. Run `pnpm perf:js-budget` and `pnpm perf:lhci` after changes.
- Do not loosen Lighthouse or JavaScript budgets silently.

## Technology

- Framework: Astro v7
- Styling: Tailwind CSS v4 (via `@tailwindcss/vite`)
- Language: TypeScript
- Code quality: Biome v2 (`pnpm check`, `pnpm check:write`)
- Package manager: pnpm
- Deployment: Cloudflare Workers Static Assets

## Key paths

| Purpose | Path |
|---|---|
| Quality standards | `docs/frontend-quality-standards.md` |
| Project IDs | `src/data/project-ids.ts` |
| Project data | `src/data/projects.ts` |
| i18n config & paths | `src/i18n/config.ts` |
| UI labels | `src/i18n/ui.ts` |
| Article helpers | `src/lib/articles.ts` |
| Project helpers | `src/lib/projects.ts` |

## Required checks

```bash
pnpm check
pnpm build
pnpm perf:js-budget
pnpm perf:lhci
```

## Final report

When finishing work, summarize:
- Files changed
- Semantic HTML impact
- Accessibility impact
- SEO impact
- Performance impact
- Commands run and results
- Any failures or unresolved issues

開発時は tomoki013/tomokichi-development-rules の審査済み固定版の governance/v1/ADOPTION.md を読み、正本ルートから node governance/v1/dev.mjs doctor OWNER/REPO を実行する。PJの共通判断をそのファイルとCLIに集約する。開始・終了は同手順のstartとfinishで確認する。登録不明、未実行、権限不明は保留。対象SHAの公開はOwnerの別判断。
共通の改善提案・緊急報告・承認範囲は同じ固定版の common/DEVELOPMENT_BASELINE.md に従う。
