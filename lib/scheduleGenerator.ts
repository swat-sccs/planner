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
