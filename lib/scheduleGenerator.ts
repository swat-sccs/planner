import type { CourseCardData } from "@/lib/courses";
import { findTimeConflict } from "@/lib/schedule";

export type ScheduleSection = Pick<CourseCardData, "id" | "facultyMeet">;

export function getCompatibleSections<T extends ScheduleSection>(
  sections: T[],
  selected: ScheduleSection[]
): T[] {
  return sections.filter(
    (section) =>
      !selected.some((course) => course.id === section.id) &&
      !findTimeConflict(section, selected)
  );
}

export function generateSchedules<T extends ScheduleSection>(
  sectionGroups: T[][],
  maxResults = 100
): T[][] {
  if (!Number.isSafeInteger(maxResults) || maxResults < 1) {
    throw new RangeError("maxResults must be a positive integer");
  }
  if (!sectionGroups.length || sectionGroups.some((group) => !group.length)) {
    return [];
  }

  const schedules: T[][] = [];
  const selected: T[] = [];

  function backtrack(index: number) {
    if (index === sectionGroups.length) {
      schedules.push([...selected]);
      return;
    }

    for (const section of getCompatibleSections(
      sectionGroups[index],
      selected
    )) {
      selected.push(section);
      backtrack(index + 1);
      selected.pop();
      if (schedules.length >= maxResults) break;
    }
  }

  backtrack(0);
  return schedules;
}
