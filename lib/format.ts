const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };

/** Combining marks for accented letters: "&iacute;" is "i" plus an acute accent. */
export const ACCENTS: Record<string, string> = {
  acute: "\u0301", grave: "\u0300", circ: "\u0302", uml: "\u0308", tilde: "\u0303", cedil: "\u0327", ring: "\u030a",
};

/** Course data is scraped from HTML and still contains entities like `&amp;` and `&iacute;`. */
export const decodeHtml = (text = "") =>
  text
    .replace(/&([a-z])(acute|grave|circ|uml|tilde|cedil|ring);/gi, (_, letter: string, accent: string) =>
      (letter + ACCENTS[accent.toLowerCase()]).normalize("NFC"),
    )
    .replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, entity: string) => ENTITIES[entity]);

/** Lower case without accents, so "nunez" finds "N&uacute;&ntilde;ez". */
export const foldAccents = (text: string) =>
  decodeHtml(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const startTimePattern = /^(?:[01][0-9]|2[0-3])[0-5][0-9]$/;

/** "0930" -> "09:30" */
export const formatTime = (time = "") => `${time.slice(0, 2)}:${time.slice(2)}`;

/** "F2025" -> "Fall 2025" */
export const termLabel = (term: string) => `${term.startsWith("F") ? "Fall" : "Spring"} ${term.slice(1)}`;

/** The CRN students register with; the scraper stores it behind the term ("S202729806" -> "29806"). */
export const registrationCrn = (reference: string, term: string) =>
  reference.startsWith(term) ? reference.slice(term.length) : reference;

export function parseLinkedSectionSets(linkedSections?: string | null): string[][] {
  return [...new Set(linkedSections?.split(","))]
    .map((set) => set.split("+").map((crn) => crn.trim()).filter(Boolean))
    .filter((set) => set.length);
}

/** Newest first; within a calendar year Fall comes after Spring. */
export const sortTerms = (terms: string[]) =>
  [...terms].sort((a, b) => b.slice(1).localeCompare(a.slice(1)) || a.localeCompare(b));

/** URL params may hold a comma-separated string or repeated values. */
export const toList = (value?: string | string[] | null) =>
  (Array.isArray(value) ? value : (value ?? "").split(",")).filter(Boolean);
