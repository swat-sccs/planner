"use client";

import Star from "@mui/icons-material/Star";
import MuiRating from "@mui/material/Rating";
import { useState } from "react";

import { ratingSchema } from "@/lib/ratings";

export const RATING_LABELS = ["", "Awful", "OK", "Good", "Great", "Awesome"];
export const DIFFICULTY_LABELS = [
  "",
  "Very easy",
  "Easy",
  "Average",
  "Difficult",
  "Very difficult",
];

/** Rating form state; `semester` is a term key such as "F2025". */
export type Draft = {
  overallRating: number | null;
  difficulty: number | null;
  takeAgain: boolean;
  forCredit: boolean;
  grade: string;
  review: string;
  semester: string;
};

export const emptyDraft: Draft = {
  overallRating: null,
  difficulty: null,
  takeAgain: false,
  forCredit: false,
  grade: "",
  review: "",
  semester: "",
};

/** Draft state validated with `ratingSchema`; errors show after the first `validate()`. */
export function useRatingDraft(initial: Draft) {
  const [draft, setDraft] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);
  const { semester, ...fields } = draft;
  const result = ratingSchema.safeParse({
    ...fields,
    termTaken: semester.startsWith("F") ? "Fall" : "Spring",
    yearTaken: Number(semester.slice(1)),
  });
  const errors = new Set(
    showErrors ? result.error?.issues.map(({ path }) => path[0]) : []
  );

  return {
    draft,
    showErrors,
    update: (patch: Partial<Draft>) =>
      setDraft((current) => ({ ...current, ...patch })),
    reset: (next: Draft) => {
      setDraft(next);
      setShowErrors(false);
    },
    validate: () => {
      setShowErrors(true);
      return result.data;
    },
    isInvalid: (field: keyof Draft) =>
      errors.has(field === "semester" ? "yearTaken" : field),
  };
}

export function StarInput({
  label,
  hint,
  labels,
  value,
  isInvalid,
  className = "",
  onChange,
}: {
  label: string;
  hint?: string;
  labels: string[];
  value: number | null;
  isInvalid?: boolean;
  className?: string;
  onChange: (value: number | null) => void;
}) {
  const [hover, setHover] = useState(-1);

  return (
    <div
      className={`rounded-xl border p-4 ${isInvalid ? "border-danger" : "border-default-200"} ${className}`}
    >
      <p className="text-sm font-bold text-foreground">{label}</p>
      {hint ? <p className="text-xs text-default-500">{hint}</p> : null}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <MuiRating
          name={label}
          value={value}
          emptyIcon={
            <Star fontSize="inherit" style={{ color: "grey", opacity: 0.65 }} />
          }
          getLabelText={(stars) =>
            `${stars} star${stars === 1 ? "" : "s"}, ${labels[stars]}`
          }
          onChange={(_event, stars) => onChange(stars)}
          onChangeActive={(_event, stars) => setHover(stars)}
        />
        <span
          className={`text-xs font-semibold ${isInvalid ? "text-danger" : "text-default-500"}`}
        >
          {labels[hover > 0 ? hover : (value ?? 0)] || "Not rated"}
        </span>
      </div>
    </div>
  );
}
