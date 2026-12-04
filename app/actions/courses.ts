"use server";

import { z } from "zod";

import { findCourses, getFilterOptions } from "@/lib/courses";
import prisma from "@/lib/prisma";

const text = z.string().max(100);
const filtersSchema = z.object({
  query: z.string().max(200).optional(),
  term: text.optional(),
  days: z.array(text).max(7).optional(),
  times: z.array(text).max(100).optional(),
  distributions: z.array(text).max(100).optional(),
});

export async function getCourses(filters: z.input<typeof filtersSchema>, cursor: number | null) {
  return findCourses(filtersSchema.parse(filters), z.number().int().nullable().parse(cursor));
}

export async function getCourseDetails(id: number) {
  return prisma.course.findUnique({
    where: { id },
    include: {
      instructor: { select: { displayName: true, avgRating: true, uid: true } },
      sectionAttributes: { select: { code: true, description: true } },
      facultyMeet: { include: { meetingTimes: true } },
    },
  });
}

/** All scraped terms, newest first. */
export async function getTerms() {
  return (await getFilterOptions()).terms;
}
