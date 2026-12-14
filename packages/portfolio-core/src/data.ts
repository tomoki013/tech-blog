import type { Locale, PublicPortfolio } from "./schemas.ts";

export async function loadPortfolio(locale: Locale): Promise<PublicPortfolio> {
  return locale === "en"
    ? (await import("../generated/en.json")).default
    : (await import("../generated/ja.json")).default;
}
