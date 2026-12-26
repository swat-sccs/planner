import "server-only";

import { courseSelect } from "@/lib/courses";
import prisma from "@/lib/prisma";
import { groupScheduleSections } from "@/lib/scheduleCourseGroups";
import { searchSchedules } from "@/lib/scheduleGenerator";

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

export async function findGeneratedSchedule(
  term: string,
  sourceIds: number[],
  scheduleIds: number[]
) {
  const groups = await findScheduleSectionGroups(term, sourceIds);
  const selectedIds = new Set(scheduleIds);

  if (
    !groups.length ||
    selectedIds.size !== scheduleIds.length ||
    selectedIds.size !== groups.length
  ) {
    throw new Error("Select exactly one section for each planned course");
  }

  const schedule = groups.map((group) => {
    const selected = group.filter(({ id }) => selectedIds.has(id));
    if (selected.length !== 1) {
      throw new Error("The schedule no longer matches the selected courses");
    }
    return selected[0];
  });

  //reuse the generator to check conflicts and linked sections
  if (!searchSchedules(schedule.map((section) => [section]), 1).schedules.length) {
    throw new Error("The schedule has conflicting times or invalid linked sections");
  }

  return schedule;
}
