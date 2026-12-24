"use server";

import { z } from "zod";

import { findCourses, getFilterOptions } from "@/lib/courses";
import { startTimePattern } from "@/lib/format";
import prisma from "@/lib/prisma";

const text = z.string().max(100);
const term = z.string().max(10);
const filtersSchema = z.object({
  query: z.string().max(200).optional(),
  term: term.optional(),
  days: z.array(text).max(7).optional(),
  times: z.array(text).max(100).optional(),
  startsAfter: z.union([z.literal(""), z.string().regex(startTimePattern)]).optional(),
  distributions: z.array(text).max(100).optional(),
  professors: z.array(text).max(100).optional(),
});

export async function getCourses(filters: z.input<typeof filtersSchema>, cursor: number | null) {
  return findCourses(filtersSchema.parse(filters), z.number().int().nullable().parse(cursor));
}

export async function getCourseDetails(id: number) {
  return prisma.course.findUnique({
    where: { id: z.number().int().positive().parse(id) },
    include: {
      instructor: { select: { displayName: true, avgRating: true, uid: true } },
      sectionAttributes: { select: { code: true, description: true } },
      facultyMeet: { include: { meetingTimes: true } },
    },
  });
}

/** The term's courses that appear in the most plans. */
export async function getPopularCourses(year: string, take: number) {
  return prisma.course.findMany({
    where: { year: term.parse(year), isShown: true, CoursePlan: { some: {} } },
    select: { id: true, subject: true, courseNumber: true, courseTitle: true, _count: { select: { CoursePlan: true } } },
    orderBy: { CoursePlan: { _count: "desc" } },
    take: z.number().int().min(1).max(50).parse(take),
  });
}

/** All scraped terms, newest first. */
export async function getTerms() {
  return (await getFilterOptions()).terms;
}

/**
 * The sets of sections that can be registered for along with a course (e.g. a lab and its recitation).
 * The scraper stores bare CRNs, "+" within a set and "," between sets: "29806+29811,29807+29812".
 * courseReferenceNumber has the term in front ("S202729806").
 */
export async function getLinkedSections(courseId: number) {
  const course = await prisma.course.findUnique({
    where: { id: z.number().int().positive().parse(courseId) },
    select: { year: true, linkedSections: true },
  });
  const sets = [...new Set(course?.linkedSections?.split(","))]
    .map((set) => set.split("+").map((crn) => crn.trim()).filter(Boolean))
    .filter((set) => set.length)
    .slice(0, 50);
  if (!course || !sets.length) return [];
  const references = [...new Set(sets.flat())].map((crn) => course.year + crn);

  const sections = await prisma.course.findMany({
    where: { year: course.year, isShown: true, courseReferenceNumber: { in: references } },
    select: {
      id: true,
      courseReferenceNumber: true,
      subject: true,
      courseNumber: true,
      courseTitle: true,
      scheduleTypeDescription: true,
      seatsAvailable: true,
      facultyMeet: { select: { meetingTimes: true } },
    },
    orderBy: [{ courseNumber: "asc" }, { id: "asc" }],
  });
  const byReference = new Map(sections.map((section) => [section.courseReferenceNumber, section]));

  return sets
    .map((set) => set.map((crn) => byReference.get(course.year + crn)))
    // Nobody can register for a set with a section that is hidden or missing.
    .filter((set) => set.every((section) => section !== undefined))
    .sort(([a], [b]) => sections.indexOf(a) - sections.indexOf(b));
}
