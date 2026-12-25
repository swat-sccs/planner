import type { CourseCardData } from "@/lib/courses";
import { findTimeConflict } from "@/lib/schedule";

export type ScheduleSection = Pick<CourseCardData, "id" | "facultyMeet">;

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
export function searchSchedules<T extends ScheduleSection>(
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
      backtrack(index + 1);
      selected.pop();
      if (searchLimitReached || resultLimitReached) return;
    }
  }

  if (sectionGroups.length && sectionGroups.every((group) => group.length)) {
    backtrack(0);
  }
  return { schedules, searchLimitReached, resultLimitReached };
}

export function generateSchedules<T extends ScheduleSection>(
  sectionGroups: T[][],
  maxResults = 100
): T[][] {
  return searchSchedules(sectionGroups, maxResults).schedules;
}
