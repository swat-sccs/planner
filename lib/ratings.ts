import { z } from "zod";

export const GRADES = [
  "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F",
  "Audit/No Grade", "Dropped", "Not sure yet", "Rather Not Disclose",
] as const;

const stars = z.number().int().min(1).max(5);

/** Fields a student fills in when rating a professor (shared by submit and edit). */
export const ratingSchema = z.object({
  overallRating: stars,
  difficulty: stars,
  takeAgain: z.boolean(),
  forCredit: z.boolean(),
  grade: z.enum(GRADES),
  review: z.string().trim().max(5000),
  termTaken: z.enum(["Fall", "Spring"]),
  yearTaken: z.number().int().min(2000).max(new Date().getFullYear() + 1),
});

export type RatingInput = z.infer<typeof ratingSchema>;

/** HeroUI color for a 1-5 star score. */
export const ratingColor = (score: number | null) =>
  (score ?? 0) >= 4 ? "success" : (score ?? 0) >= 3 ? "warning" : "danger";
