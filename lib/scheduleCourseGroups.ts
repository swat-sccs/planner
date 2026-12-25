import type { Course } from "@prisma/client";

export type ScheduleCourseIdentity = Pick<
  Course,
  | "year"
  | "subject"
  | "courseNumber"
  | "courseTitle"
  | "scheduleTypeDescription"
>;

function courseKey(course: ScheduleCourseIdentity) {
  return JSON.stringify([
    course.year,
    course.subject,
    course.courseNumber,
    course.courseTitle,
    course.scheduleTypeDescription,
  ]);
}

export function groupScheduleSections<T extends ScheduleCourseIdentity>(
  requested: ScheduleCourseIdentity[],
  sections: T[]
): T[][] {
  const groups = new Map<string, T[]>();
  for (const course of requested) groups.set(courseKey(course), []);

  for (const section of sections) {
    groups.get(courseKey(section))?.push(section);
  }

  return [...groups.values()];
}
