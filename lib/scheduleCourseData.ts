import "server-only";

import { courseSelect } from "@/lib/courses";
import prisma from "@/lib/prisma";
import { groupScheduleSections } from "@/lib/scheduleCourseGroups";

const identitySelect = {
  year: true,
  subject: true,
  courseNumber: true,
  courseTitle: true,
  scheduleTypeDescription: true,
} as const;

//find alt sections for selected courses
export async function findScheduleSectionGroups(
  term: string,
  courseIds: number[]
) {
  const ids = [...new Set(courseIds)];
  if (!ids.length) return [];

  const selected = await prisma.course.findMany({
    where: { id: { in: ids }, year: term, isShown: true },
    select: { id: true, ...identitySelect },
  });

  if (selected.length !== ids.length) {
    throw new Error("Some selected courses are unavailable in this term");
  }

  const byId = new Map(selected.map(({ id, ...identity }) => [id, identity]));
  const requested = ids.map((id) => byId.get(id)!);
  const sections = await prisma.course.findMany({
    where: { year: term, isShown: true, OR: requested },
    select: {
      ...courseSelect,
      scheduleTypeDescription: true,
      linkedSections: true,
    },
    orderBy: { id: "asc" },
  });

  return groupScheduleSections(requested, sections);
}
