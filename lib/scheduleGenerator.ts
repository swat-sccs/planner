import type { CourseCardData } from "@/lib/courses";
import { parseLinkedSectionSets } from "@/lib/format";
import { findTimeConflict } from "@/lib/schedule";

export type ScheduleSection = Pick<CourseCardData, "id" | "facultyMeet">;

type LinkedScheduleSection = ScheduleSection &
  Pick<CourseCardData, "year" | "courseReferenceNumber"> & {
    linkedSections: string | null;
  };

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

/** Bound both the number of results and the number of candidate sections examined. */
export function searchSchedules<T extends LinkedScheduleSection>(
  sectionGroups: T[][],
  maxResults = 100,
  maxChecks = 10_000
) {
  if (!Number.isSafeInteger(maxResults) || maxResults < 1) {
    throw new RangeError("maxResults must be a positive integer");
  }
  if (!Number.isSafeInteger(maxChecks) || maxChecks < 1) {
    throw new RangeError("maxChecks must be a positive integer");
  }

  const schedules: T[][] = [];
  const selected: T[] = [];
  let checks = 0;
  let searchLimitReached = false;
  let resultLimitReached = false;

  const linkedSets = new Map(
    sectionGroups
      .flat()
      .map((section) => [
        section.id,
        parseLinkedSectionSets(section.linkedSections).map((set) =>
          set.map((crn) => section.year + crn)
        ),
      ])
  );

  const remainingReferences = new Array<Set<string>>(sectionGroups.length + 1);
  remainingReferences[sectionGroups.length] = new Set();
  for (let index = sectionGroups.length - 1; index >= 0; index--) {
    remainingReferences[index] = new Set([
      ...remainingReferences[index + 1],
      ...sectionGroups[index].map(
        ({ courseReferenceNumber }) => courseReferenceNumber
      ),
    ]);
  }

  function linkedSectionsPossible(nextIndex: number) {
    const chosen = new Set(
      selected.map(({ courseReferenceNumber }) => courseReferenceNumber)
    );
    return selected.every((section) => {
      const sets = linkedSets.get(section.id) ?? [];
      return (
        !sets.length ||
        sets.some((set) =>
          set.every(
            (reference) =>
              chosen.has(reference) ||
              remainingReferences[nextIndex].has(reference)
          )
        )
      );
    });
  }

  function backtrack(index: number) {
    if (index === sectionGroups.length) {
      if (schedules.length === maxResults) resultLimitReached = true;
      else schedules.push([...selected]);
      return;
    }

    for (const section of sectionGroups[index]) {
      if (checks === maxChecks) {
        searchLimitReached = true;
        return;
      }
      checks++;
      if (!canAddSection(section, selected)) continue;

      selected.push(section);
      if (linkedSectionsPossible(index + 1)) backtrack(index + 1);
      selected.pop();
      if (searchLimitReached || resultLimitReached) return;
    }
  }

  if (sectionGroups.length && sectionGroups.every((group) => group.length)) {
    backtrack(0);
  }
  return { schedules, searchLimitReached, resultLimitReached };
}

export function generateSchedules<T extends LinkedScheduleSection>(
  sectionGroups: T[][],
  maxResults = 100
): T[][] {
  return searchSchedules(sectionGroups, maxResults).schedules;
}
