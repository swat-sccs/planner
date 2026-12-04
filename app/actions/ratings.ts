"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { ratingSchema, type RatingInput } from "@/lib/ratings";
import { refreshAvgRating } from "@/lib/ratingStats";
import { getUser, requireUser } from "@/lib/user";

const id = z.number().int().positive();

/** What anyone may see of a rating: never who wrote it. */
const publicRating = {
  id: true,
  courseSubject: true,
  courseNumber: true,
  courseName: true,
  profDisplayName: true,
  profUid: true,
  overallRating: true,
  difficulty: true,
  takeAgain: true,
  forCredit: true,
  grade: true,
  review: true,
  termTaken: true,
  yearTaken: true,
  createdAt: true,
} as const;

export async function getMyRatings() {
  const user = await getUser();

  return user
    ? prisma.rating.findMany({ where: { userId: user.id }, select: publicRating, orderBy: { createdAt: "desc" } })
    : [];
}

/** Professors for the rating form, one entry per name. */
export async function getRatableProfs() {
  return prisma.faculty.findMany({
    distinct: ["displayName"],
    select: { id: true, displayName: true, avgRating: true },
    orderBy: { displayName: "asc" },
  });
}

/** A professor's distinct courses across all terms. */
export async function getProfCourses(facultyId: number) {
  return prisma.course.findMany({
    where: { facultyId: id.parse(facultyId) },
    distinct: ["subject", "courseNumber", "courseTitle"],
    select: { id: true, subject: true, courseNumber: true, courseTitle: true },
    orderBy: [{ subject: "asc" }, { courseNumber: "asc" }],
  });
}

export async function submitRating(courseId: number, facultyId: number, input: RatingInput) {
  const user = await requireUser();
  const data = ratingSchema.parse(input);
  const [course, prof] = await Promise.all([
    prisma.course.findUniqueOrThrow({ where: { id: id.parse(courseId) } }),
    prisma.faculty.findUniqueOrThrow({ where: { id: id.parse(facultyId) } }),
  ]);

  await prisma.rating.create({
    data: {
      ...data,
      userId: user.id,
      courseSubject: course.subject,
      courseNumber: course.courseNumber,
      courseName: course.courseTitle,
      profDisplayName: prof.displayName,
      profBannerId: prof.bannerId,
      profUid: prof.uid,
    },
  });
  await refreshAvgRating(prof.uid);
}

export async function updateRating(ratingId: number, input: RatingInput) {
  const user = await requireUser();
  const { profUid } = await prisma.rating.update({
    where: { id: id.parse(ratingId), userId: user.id },
    data: ratingSchema.parse(input),
    select: { profUid: true },
  });

  await refreshAvgRating(profUid);
  revalidatePath("/myratings");
}
