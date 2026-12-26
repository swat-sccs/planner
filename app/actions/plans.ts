"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getFilterOptions, planSelect } from "@/lib/courses";
import prisma from "@/lib/prisma";
import { findGeneratedSchedule, findScheduleSectionGroups } from "@/lib/scheduleCourseData";
import { MAX_SCHEDULE_SECTIONS, searchSchedules } from "@/lib/scheduleGenerator";
import { getUser, requireUser } from "@/lib/user";

const id = z.number().int().positive();
const planName = z.string().trim().min(1).max(100);
const scheduleIds = z.array(id).min(1).max(MAX_SCHEDULE_SECTIONS);
const MAX_PLANS = 50;

// Every write is scoped to the caller (a plan they don't own is a P2025 "not found")
// and refreshes the page in the same response, so optimistic UI swaps straight to server state.
const owned = async (planId: number) => ({ id: id.parse(planId), userId: (await requireUser()).id });

/** Caps plans per user so a script can't create rows without bound. */
async function assertCanCreatePlan(userId: number) {
  if ((await prisma.coursePlan.count({ where: { userId } })) >= MAX_PLANS) {
    throw new Error(`A user can have at most ${MAX_PLANS} plans`);
  }
}

export async function selectPlan(planId: number) {
  const { id: plan, userId } = await owned(planId);

  await prisma.user.update({
    where: { id: userId, plans: { some: { id: plan } } },
    data: { lastSelectedPlan: String(plan) },
  });
  refresh();
}

export async function createPlan(name: string, term?: string) {
  const user = await requireUser();
  await assertCanCreatePlan(user.id);
  const plan = await prisma.coursePlan.create({
    data: {
      name: planName.parse(name),
      year: term ? z.string().max(10).parse(term) : (await getFilterOptions()).terms[0] ?? "",
      userId: user.id,
    },
    select: planSelect,
  });

  await prisma.user.update({ where: { id: user.id }, data: { lastSelectedPlan: String(plan.id) } });
  refresh();
  return plan;
}

export async function duplicatePlan(planId: number, name?: string) {
  const where = await owned(planId);
  await assertCanCreatePlan(where.userId);
  const source = await prisma.coursePlan.findUniqueOrThrow({
    where,
    select: { name: true, year: true, courses: { select: { id: true } } },
  });
  const plan = await prisma.coursePlan.create({
    data: {
      name: planName.parse(name || `${source.name} (Copy)`),
      year: source.year,
      userId: where.userId,
      courses: { connect: source.courses },
    },
    select: planSelect,
  });

  await prisma.user.update({ where: { id: where.userId }, data: { lastSelectedPlan: String(plan.id) } });
  refresh();
  return plan;
}

export async function renamePlan(planId: number, name: string) {
  await prisma.coursePlan.update({ where: await owned(planId), data: { name: planName.parse(name) } });
  refresh();
}

export async function deletePlan(planId: number) {
  await prisma.coursePlan.delete({ where: await owned(planId) });
  refresh();
}

export async function addCourse(planId: number, courseId: number) {
  await prisma.coursePlan.update({
    where: await owned(planId),
    data: { courses: { connect: { id: id.parse(courseId) } } },
  });
  refresh();
}

export async function removeCourse(planId: number, courseId: number) {
  await prisma.coursePlan.update({
    where: await owned(planId),
    data: { courses: { disconnect: { id: id.parse(courseId) } } },
  });
  refresh();
}

/** Lightweight plan list for pickers (e.g. "add to plan" in the course details modal). */
export async function getPlanOptions() {
  const user = await getUser();

  return user
    ? prisma.coursePlan.findMany({
        where: { userId: user.id },
        select: { id: true, name: true, year: true },
        orderBy: { id: "asc" },
      })
    : [];
}

async function getScheduleSource(where: Awaited<ReturnType<typeof owned>>) {
  const plan = await prisma.coursePlan.findUniqueOrThrow({
    where,
    select: {
      year: true,
      courses: { select: { id: true, year: true }, orderBy: { id: "asc" }, take: MAX_SCHEDULE_SECTIONS + 1 },
    },
  });
  if (plan.courses.length > MAX_SCHEDULE_SECTIONS) {
    throw new Error(`Schedule generation supports at most ${MAX_SCHEDULE_SECTIONS} selected sections`);
  }
  if (plan.courses.some(({ year }) => year !== plan.year)) {
    throw new Error("All selected courses must belong to the plan's semester");
  }

  return { year: plan.year, courseIds: plan.courses.map(({ id }) => id) };
}

/** Generate alternative schedules for the caller's existing plan without modifying it. */
export async function getScheduleAlternatives(planId: number) {
  const { year, courseIds } = await getScheduleSource(await owned(planId));
  const { groups, linkedSections, lookupLimitReached } = await findScheduleSectionGroups(year, courseIds);
  const result = searchSchedules(groups, 100, 10_000, { linkedSections });
  return {
    ...result,
    selectedGroupCount: groups.length,
    searchLimitReached: result.searchLimitReached || lookupLimitReached,
  };
}

export async function saveGeneratedSchedule(
  planId: number,
  name: string,
  courseIds: number[]
) {
  const where = await owned(planId);
  const parsedName = planName.parse(name);
  const ids = scheduleIds.parse(courseIds);
  await assertCanCreatePlan(where.userId);

  const source = await getScheduleSource(where);
  const schedule = await findGeneratedSchedule(source.year, source.courseIds, ids);

  //create and select the new plan in a single transaction
  const plan = await prisma.$transaction(async (tx) => {
    const created = await tx.coursePlan.create({
      data: {
        name: parsedName,
        year: source.year,
        userId: where.userId,
        courses: { connect: schedule.map(({ id }) => ({ id })) },
      },
      select: planSelect,
    });

    await tx.user.update({
      where: { id: where.userId },
      data: { lastSelectedPlan: String(created.id) },
    });

    return created;
  });

  refresh();
  return plan;
}
