import type { Locale } from "../i18n/config.ts";

export const profile = {
  name: "Tomokichi",
  role: "Frontend Engineer / Web Developer",
  bio: {
    ja: "フロントエンドエンジニア。個人開発、Web開発、AI活用、プロダクト設計、運用改善などを中心に活動しています。技術の力で日常を少し便利に、面白くすることを目指しています。",
    en: "Frontend Engineer. Passionate about indie development, web engineering, AI-assisted development, product design, and operational improvements.",
  } satisfies Record<Locale, string>,
  technicalStack: [
    "TypeScript",
    "Astro",
    "Next.js",
    "React",
    "Tailwind CSS",
    "Cloudflare Workers",
    "Supabase",
    "Biome",
  ],
};
