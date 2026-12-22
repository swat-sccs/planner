const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };

/** Course data is scraped from HTML and still contains entities like `&amp;`. */
export const decodeHtml = (text = "") =>
  text.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, entity: string) => ENTITIES[entity]);

export const startTimePattern = /^(?:[01][0-9]|2[0-3])[0-5][0-9]$/;

/** "0930" -> "09:30" */
export const formatTime = (time = "") => `${time.slice(0, 2)}:${time.slice(2)}`;

/** "F2025" -> "Fall 2025" */
export const termLabel = (term: string) => `${term.startsWith("F") ? "Fall" : "Spring"} ${term.slice(1)}`;

/** The CRN students register with; the scraper stores it behind the term ("S202729806" -> "29806"). */
export const registrationCrn = (reference: string, term: string) =>
  reference.startsWith(term) ? reference.slice(term.length) : reference;

/** Newest first; within a calendar year Fall comes after Spring. */
export const sortTerms = (terms: string[]) =>
  [...terms].sort((a, b) => b.slice(1).localeCompare(a.slice(1)) || a.localeCompare(b));

/** URL params may hold a comma-separated string or repeated values. */
export const toList = (value?: string | string[] | null) =>
  (Array.isArray(value) ? value : (value ?? "").split(",")).filter(Boolean);
