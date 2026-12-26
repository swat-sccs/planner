import type { CourseCardData } from "@/lib/courses";
import { parseLinkedSectionSets } from "@/lib/format";
import { findTimeConflict } from "@/lib/schedule";

export type ScheduleSection = Pick<CourseCardData, "id" | "facultyMeet">;
type LinkedScheduleSection = ScheduleSection &
  Pick<CourseCardData, "year" | "courseReferenceNumber"> & {
    linkedSections: string | null;
  };

export const MAX_SCHEDULE_SECTIONS = 20;

export function linkedSectionReferences(section: LinkedScheduleSection) {
  return parseLinkedSectionSets(section.linkedSections).map((set) =>
    set.map((crn) => section.year + crn)
  );
}

function canAddSection(section: ScheduleSection, selected: ScheduleSection[]) {
  return (
    !selected.some((course) => course.id === section.id) &&
    !findTimeConflict(section, selected)
  );
}

export function getCompatibleSections<T extends ScheduleSection>(
  sections: T[],
  selected: ScheduleSection[]
): T[] {
  return sections.filter((section) => canAddSection(section, selected));
}

type SearchOptions<T> = {
  linkedSections?: T[];
  requiredIds?: ReadonlySet<number>;
};

/** Bound both the number of results and the number of candidate sections examined. */
export function searchSchedules<T extends LinkedScheduleSection>(
  sectionGroups: T[][],
  maxResults = 100,
  maxChecks = 10_000,
  { linkedSections = [], requiredIds }: SearchOptions<T> = {}
) {
  if (!Number.isSafeInteger(maxResults) || maxResults < 1) {
    throw new RangeError("maxResults must be a positive integer");
  }
  if (!Number.isSafeInteger(maxChecks) || maxChecks < 1) {
    throw new RangeError("maxChecks must be a positive integer");
  }

  const schedules: T[][] = [];
  const selected: T[] = [];
  const seen = new Set<string>();
  let checks = 0;
  let searchLimitReached = false;
  let resultLimitReached = false;
  let budgetExhausted = false;
  const byReference = new Map(
    [...sectionGroups.flat(), ...linkedSections].map((section) => [
      section.courseReferenceNumber,
      section,
    ])
  );
  const linkedSets = new Map(
    [...byReference.values()].map((section) => [
      section.courseReferenceNumber,
      linkedSectionReferences(section),
    ])
  );
  const groupByReference = new Map<string, number>();
  sectionGroups.forEach((group, index) => {
    for (const section of group)
      groupByReference.set(section.courseReferenceNumber, index);
  });

  // Remove sections whose required links are unavailable, including indirect links.
  const available = new Set(byReference.keys());
  let changed = true;
  while (changed) {
    changed = false;
    for (const reference of available) {
      const sets = linkedSets.get(reference) ?? [];
      if (
        sets.length &&
        !sets.some((set) => set.every((link) => available.has(link)))
      ) {
        available.delete(reference);
        changed = true;
      }
    }
  }
  const unavailableLinkedSection =
    sectionGroups.find(
      (group) =>
        group.length &&
        group.every((section) => !available.has(section.courseReferenceNumber))
    )?.[0] ?? null;

  function checkBudget() {
    if (checks >= maxChecks) {
      searchLimitReached = true;
      budgetExhausted = true;
      return false;
    }
    checks++;
    return true;
  }

  function linkedSectionsPossible(nextIndex: number) {
    const chosen = new Set(
      selected.map(({ courseReferenceNumber }) => courseReferenceNumber)
    );
    return selected.every(({ courseReferenceNumber }) => {
      const sets = linkedSets.get(courseReferenceNumber) ?? [];
      return (
        !sets.length ||
        sets.some((set) =>
          set.every((reference) => {
            const groupIndex = groupByReference.get(reference);
            return (
              available.has(reference) &&
              (chosen.has(reference) ||
                groupIndex === undefined ||
                groupIndex >= nextIndex)
            );
          })
        )
      );
    });
  }

  function completeLinkedSections() {
    const chosen = new Set(
      selected.map(({ courseReferenceNumber }) => courseReferenceNumber)
    );
    const unresolved = selected.find(({ courseReferenceNumber }) => {
      const sets = linkedSets.get(courseReferenceNumber) ?? [];
      return (
        sets.length &&
        !sets.some((set) => set.every((reference) => chosen.has(reference)))
      );
    });

    if (!unresolved) {
      if (
        requiredIds &&
        ![...requiredIds].every((id) =>
          selected.some((section) => section.id === id)
        )
      )
        return;
      const key = selected
        .map(({ id }) => id)
        .sort((a, b) => a - b)
        .join(",");
      if (seen.has(key)) return;
      seen.add(key);
      if (schedules.length === maxResults) resultLimitReached = true;
      else schedules.push([...selected]);
      return;
    }

    for (const set of linkedSets.get(unresolved.courseReferenceNumber) ?? []) {
      if (!checkBudget()) return;
      const missing = [...new Set(set)].filter(
        (reference) => !chosen.has(reference)
      );
      if (
        missing.some(
          (reference) =>
            !available.has(reference) || groupByReference.has(reference)
        )
      )
        continue;
      if (selected.length + missing.length > MAX_SCHEDULE_SECTIONS) {
        searchLimitReached = true;
        continue;
      }

      const previousLength = selected.length;
      for (const reference of missing) {
        if (!checkBudget()) break;
        const section = byReference.get(reference)!;
        if (!canAddSection(section, selected)) break;
        selected.push(section);
      }
      if (selected.length === previousLength + missing.length)
        completeLinkedSections();
      selected.length = previousLength;
      if (budgetExhausted || resultLimitReached) return;
    }
  }

  function backtrack(index: number) {
    if (index === sectionGroups.length) {
      completeLinkedSections();
      return;
    }

    for (const section of sectionGroups[index]) {
      if (!checkBudget()) return;
      if (
        !available.has(section.courseReferenceNumber) ||
        !canAddSection(section, selected)
      )
        continue;
      selected.push(section);
      if (linkedSectionsPossible(index + 1)) backtrack(index + 1);
      selected.pop();
      if (budgetExhausted || resultLimitReached) return;
    }
  }

  if (
    !unavailableLinkedSection &&
    sectionGroups.length &&
    sectionGroups.every((group) => group.length)
  ) {
    if (sectionGroups.length > MAX_SCHEDULE_SECTIONS) searchLimitReached = true;
    else backtrack(0);
  }
  let conflictingSections: [T, T] | null = null;
  if (!schedules.length && !searchLimitReached && !unavailableLinkedSection) {
    const viableGroups = sectionGroups.map((group) =>
      group.filter((section) => available.has(section.courseReferenceNumber))
    );
    for (let i = 0; i < viableGroups.length && !conflictingSections; i++) {
      const a = viableGroups[i];
      for (const b of viableGroups.slice(i + 1)) {
        if (
          a.length &&
          b.length &&
          a.every((first) =>
            b.every((second) => findTimeConflict(first, [second]))
          )
        ) {
          conflictingSections = [a[0], b[0]];
          break;
        }
      }
    }
  }
  return {
    schedules,
    searchLimitReached,
    resultLimitReached,
    unavailableLinkedSection,
    conflictingSections,
  };
}

export function generateSchedules<T extends LinkedScheduleSection>(
  sectionGroups: T[][],
  maxResults = 100
): T[][] {
  return searchSchedules(sectionGroups, maxResults).schedules;
}
