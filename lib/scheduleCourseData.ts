import "server-only";

import { courseSelect } from "@/lib/courses";
import prisma from "@/lib/prisma";
import { groupScheduleSections } from "@/lib/scheduleCourseGroups";
import {
  linkedSectionReferences,
  MAX_SCHEDULE_SECTIONS,
  searchSchedules,
} from "@/lib/scheduleGenerator";

const identitySelect = {
  year: true,
  subject: true,
  courseNumber: true,
  courseTitle: true,
  scheduleTypeDescription: true,
} as const;

const sectionSelect = {
  ...courseSelect,
  scheduleTypeDescription: true,
  linkedSections: true,
} as const;

const MAX_LINKED_REFERENCES = 2_000;

export async function findScheduleSectionGroups(
  term: string,
  courseIds: number[]
) {
  const ids = [...new Set(courseIds)];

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
    select: sectionSelect,
    orderBy: { id: "asc" },
  });

  // Follow the exact registration references, not every section of an optional course.
  const linkedSections: typeof sections = [];
  const seen = new Set(
    sections.map(({ courseReferenceNumber }) => courseReferenceNumber)
  );
  let frontier = sections;
  let lookupLimitReached = false;
  for (let depth = 0; frontier.length; depth++) {
    const references = [
      ...new Set(
        frontier.flatMap((section) => linkedSectionReferences(section).flat())
      ),
    ].filter((reference) => !seen.has(reference));
    if (!references.length) break;
    if (
      depth >= MAX_SCHEDULE_SECTIONS ||
      seen.size + references.length > MAX_LINKED_REFERENCES
    ) {
      lookupLimitReached = true;
      break;
    }
    references.forEach((reference) => seen.add(reference));
    frontier = await prisma.course.findMany({
      where: {
        year: term,
        isShown: true,
        courseReferenceNumber: { in: references },
      },
      select: sectionSelect,
      orderBy: { id: "asc" },
    });
    linkedSections.push(...frontier);
  }

  return {
    groups: groupScheduleSections(requested, sections),
    linkedSections,
    lookupLimitReached,
  };
}

export async function findGeneratedSchedule(
  term: string,
  sourceIds: number[],
  scheduleIds: number[]
) {
  const { groups, linkedSections } = await findScheduleSectionGroups(
    term,
    sourceIds
  );
  const selectedIds = new Set(scheduleIds);

  if (
    !groups.length ||
    selectedIds.size !== scheduleIds.length ||
    selectedIds.size > MAX_SCHEDULE_SECTIONS
  ) {
    throw new Error("Invalid schedule sections");
  }

  const selectedGroups = groups.map((group) =>
    group.filter(({ id }) => selectedIds.has(id))
  );
  if (selectedGroups.some((group) => group.length !== 1)) {
    throw new Error("The schedule no longer matches the selected courses");
  }

  const { schedules } = searchSchedules(selectedGroups, 1, 10_000, {
    linkedSections: linkedSections.filter(({ id }) => selectedIds.has(id)),
    requiredIds: selectedIds,
  });
  if (!schedules.length) {
    throw new Error(
      "The schedule has conflicting times or invalid linked sections"
    );
  }

  return schedules[0];
}
