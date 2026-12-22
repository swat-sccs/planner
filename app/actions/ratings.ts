"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { ratingSchema, type RatingInput } from "@/lib/ratings";
import { refreshAvgRating } from "@/lib/ratingStats";
import { getUser, requireUser } from "@/lib/user";

const id = z.number().int().positive();
const uid = z.string().min(1).max(100);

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

/**
 * The scraper gives a professor one Faculty row (and uid) per department they teach in,
 * so ratings pages treat rows with the same name as one person.
 */
export async function getProfRatings(profUid: string) {
  const prof = await prisma.faculty.findUnique({ where: { uid: uid.parse(profUid) }, select: { displayName: true } });
  const rows = prof ? await prisma.faculty.findMany({ where: prof, select: { uid: true } }) : [];

  return prisma.rating.findMany({
    where: { profUid: { in: [profUid, ...rows.map((row) => row.uid)] } },
    select: publicRating,
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyRatings() {
  const user = await getUser();

  return user
    ? prisma.rating.findMany({ where: { userId: user.id }, select: publicRating, orderBy: { createdAt: "desc" } })
    : [];
}

/** Placeholder instructor the scraper uses for sections without a professor. */
const TBA_UID = "TBA";

/** Professors for the rating form, one entry per name. */
export async function getRatableProfs() {
  return prisma.faculty.findMany({
    where: { uid: { not: TBA_UID } },
    distinct: ["displayName"],
    select: { id: true, displayName: true, avgRating: true },
    orderBy: { displayName: "asc" },
  });
}

/** A professor's distinct courses across all terms and departments. */
export async function getProfCourses(facultyId: number) {
  const prof = await prisma.faculty.findUnique({ where: { id: id.parse(facultyId) }, select: { displayName: true } });
  if (!prof) return [];

  return prisma.course.findMany({
    where: { instructor: prof },
    distinct: ["subject", "courseNumber", "courseTitle"],
    select: { id: true, subject: true, courseNumber: true, courseTitle: true },
    orderBy: [{ subject: "asc" }, { courseNumber: "asc" }],
  });
}

/** Professors with at least one rating, optionally filtered by name. */
export async function searchProfs(query = "") {
  const stats = await prisma.rating.groupBy({
    by: ["profUid"],
    where: { profUid: { not: null }, overallRating: { not: null } },
    _count: { _all: true },
    _avg: { overallRating: true },
  });
  const byUid = new Map(stats.map((s) => [s.profUid, s]));
  const profs = await prisma.faculty.findMany({
    where: {
      uid: { in: [...byUid.keys()].filter((uid): uid is string => uid !== null && uid !== TBA_UID) },
      AND: (z.string().max(100).parse(query).match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => ({
        displayName: { contains: word, mode: "insensitive" as const },
      })),
    },
    select: { id: true, uid: true, displayName: true, courses: { distinct: ["subject"], select: { subject: true } } },
    orderBy: { displayName: "asc" },
  });

  const byName = new Map<string, typeof profs>();
  for (const prof of profs) byName.set(prof.displayName, [...(byName.get(prof.displayName) ?? []), prof]);

  return [...byName.values()].map((rows) => {
    const rated = rows.map((row) => byUid.get(row.uid)!);
    const numRatings = rated.reduce((sum, { _count }) => sum + _count._all, 0);
    const total = rated.reduce((sum, { _avg, _count }) => sum + (_avg.overallRating ?? 0) * _count._all, 0);

    return {
      ...rows[0],
      courses: [...new Map(rows.flatMap(({ courses }) => courses).map((course) => [course.subject, course])).values()],
      avgRating: numRatings ? total / numRatings : null,
      numRatings,
    };
  });
}

export async function getProf(profUid: string) {
  return prisma.faculty.findUnique({
    where: { uid: uid.parse(profUid) },
    select: { id: true, uid: true, displayName: true, avgRating: true },
  });
}

export async function submitRating(courseId: number, facultyId: number, input: RatingInput) {
  const user = await requireUser();
  const data = ratingSchema.parse(input);
  const [course, chosen] = await Promise.all([
    prisma.course.findUniqueOrThrow({ where: { id: id.parse(courseId) }, include: { instructor: true } }),
    prisma.faculty.findUniqueOrThrow({ where: { id: id.parse(facultyId) }, select: { displayName: true } }),
  ]);
  const prof = course.instructor;
  if (prof.displayName !== chosen.displayName) {
    return { ok: false as const, error: "That course isn't taught by this professor." };
  }

  // One rating per student for each course and professor; later changes go through "Edit rating".
  const existing = await prisma.rating.findFirst({
    where: { userId: user.id, profUid: prof.uid, courseSubject: course.subject, courseNumber: course.courseNumber },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false as const,
      error: "You have already rated this course with this professor. You can edit that rating from My Ratings.",
    };
  }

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
  revalidatePath("/myratings");
  return { ok: true as const };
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

export async function deleteRating(ratingId: number) {
  const user = await requireUser();
  const { profUid } = await prisma.rating.delete({
    where: { id: id.parse(ratingId), userId: user.id },
    select: { profUid: true },
  });

  await refreshAvgRating(profUid);
  revalidatePath("/myratings");
}
