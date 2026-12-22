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
    where: { year: term.parse(year), CoursePlan: { some: {} } },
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
 * Sections linked to a course (e.g. its labs, or a lab's lecture), from the scraper's comma-separated CRNs.
 * Those are bare CRNs ("29806"), while courseReferenceNumber has the term in front ("S202729806").
 */
export async function getLinkedSections(courseId: number) {
  const course = await prisma.course.findUnique({
    where: { id: z.number().int().positive().parse(courseId) },
    select: { year: true, linkedSections: true },
  });
  const crns = course?.linkedSections?.split(",").map((crn) => crn.trim()).filter(Boolean) ?? [];
  if (!course || !crns.length) return [];
  const references = crns.slice(0, 50).map((crn) => course.year + crn);

  return prisma.course.findMany({
    where: { year: course.year, isShown: true, courseReferenceNumber: { in: references } },
    select: {
      id: true,
      subject: true,
      courseNumber: true,
      courseTitle: true,
      scheduleTypeDescription: true,
      seatsAvailable: true,
      facultyMeet: { select: { meetingTimes: true } },
    },
    orderBy: [{ courseNumber: "asc" }, { id: "asc" }],
  });
}
