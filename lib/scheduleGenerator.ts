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

/** Generate schedules with one section from each course group in the same term. */
export function generateSchedules<T extends ScheduleSection>(
  sectionGroups: T[][]
): T[][] {
  if (sectionGroups.length === 0) return [];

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
    }
  }

  backtrack(0);
  return schedules;
}
