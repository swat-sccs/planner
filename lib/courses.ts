import "server-only";
import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { cache } from "react";

import { ACCENTS, decodeHtml, foldAccents, sortTerms, startTimePattern, toList } from "@/lib/format";
import prisma from "@/lib/prisma";
import { WEEKDAYS, type Weekday } from "@/lib/schedule";
import { getUser } from "@/lib/user";

export const PAGE_SIZE = 20;

export const courseSelect = {
  id: true,
  courseReferenceNumber: true,
  year: true,
  subject: true,
  courseNumber: true,
  courseTitle: true,
  creditHours: true,
  seatsAvailable: true,
  instructor: { select: { displayName: true, avgRating: true } },
  sectionAttributes: { select: { code: true } },
  facultyMeet: {
    select: {
      meetingTimes: {
        select: {
          ...Object.fromEntries(WEEKDAYS.map((day) => [day, true])),
          beginTime: true,
          endTime: true,
          building: true,
          buildingDescription: true,
          room: true,
        } as Record<Weekday, true> & Prisma.MeetingTimeSelect,
      },
    },
  },
} satisfies Prisma.CourseSelect;

export type CourseCardData = Prisma.CourseGetPayload<{ select: typeof courseSelect }>;

export type CourseFilters = {
  query?: string;
  term?: string;
  days?: string[];
  times?: string[];
  startsAfter?: string;
  distributions?: string[];
  professors?: string[];
};

export type CoursePage = { courses: CourseCardData[]; nextCursor: number | null; total?: number };

/** Each word adds joins to the search query, so its cost climbs steeply with their number. */
const MAX_SEARCH_WORDS = 12;

/** Free-text words, safe for both ILIKE and to_tsquery. */
const words = (text: string) => text.normalize("NFC").match(/[\p{L}\p{N}]+/gu) ?? [];

const insensitive = (value: string) => ({ contains: value, mode: Prisma.QueryMode.insensitive });

/**
 * Titles and instructors with accented letters. They are stored as HTML codes ("N&uacute;&ntilde;ez"),
 * which a text search on what someone types can't match, and there are few enough to compare here.
 */
const getAccentedNames = unstable_cache(
  async () => {
    const codes = Object.keys(ACCENTS).map((accent) => ({ contains: `${accent};` }));
    const [courses, faculty] = await Promise.all([
      prisma.course.findMany({
        where: { isShown: true, OR: codes.map((courseTitle) => ({ courseTitle })) },
        distinct: ["courseTitle"],
        select: { courseTitle: true },
      }),
      prisma.faculty.findMany({
        where: { OR: codes.map((displayName) => ({ displayName })) },
        distinct: ["displayName"],
        select: { displayName: true },
      }),
    ]);

    return {
      titles: courses.map(({ courseTitle }) => courseTitle),
      instructors: faculty.map(({ displayName }) => displayName),
    };
  },
  ["accented-names"],
  { revalidate: 3600 },
);

type AccentedNames = Awaited<ReturnType<typeof getAccentedNames>>;

const matching = (names: string[], word: string) => names.filter((name) => foldAccents(name).includes(foldAccents(word)));

/** What was typed, and the same without accents, so "María" also finds "Maria". */
const spellings = (word: string) => [...new Set([word, foldAccents(word)])];

const titleFilters = (word: string, { titles }: AccentedNames): Prisma.CourseWhereInput[] => [
  ...spellings(word).map((spelling) => ({ courseTitle: insensitive(spelling) })),
  { courseTitle: { in: matching(titles, word) } },
];

const instructorFilters = (word: string, { instructors }: AccentedNames): Prisma.FacultyWhereInput[] => [
  ...spellings(word).map((spelling) => ({ displayName: insensitive(spelling) })),
  { displayName: { in: matching(instructors, word) } },
];

/** Professors whose name contains every word of `text`, with or without its accents. */
export async function professorNameFilter(text: string): Promise<Prisma.FacultyWhereInput> {
  const names = await getAccentedNames();
  return { AND: words(text).map((word) => ({ OR: instructorFilters(word, names) })) };
}

const keywordFilters: Record<string, (value: string, names: AccentedNames) => Prisma.CourseWhereInput> = {
  dist: (value) => ({ sectionAttributes: { some: { code: insensitive(value) } } }),
  dep: (value) => ({ subject: insensitive(value) }),
  prof: (value, names) => ({ instructor: { OR: instructorFilters(value, names) } }),
};

function courseQuery(
  { query = "", term, days = [], times = [], startsAfter, distributions = [], professors = [] }: CourseFilters,
  names: AccentedNames,
) {
  const and: Prisma.CourseWhereInput[] = [];
  const text = query.replace(/\b(dist|dep|prof):(\S+)/gi, (_, key: string, value: string) => {
    if (and.length < MAX_SEARCH_WORDS) and.push(keywordFilters[key.toLowerCase()](value, names));
    return " ";
  });
  const terms = [...new Set(words(text.toLowerCase()))].slice(0, MAX_SEARCH_WORDS);

  // Every word must match at least one field, so "cpsc 021" and "intro computer" narrow results.
  for (const word of terms) {
    and.push({
      OR: [
        ...titleFilters(word, names),
        { subject: insensitive(word) },
        { courseNumber: insensitive(word) },
        { sectionAttributes: { some: { code: insensitive(word) } } },
        { instructor: { OR: instructorFilters(word, names) } },
      ],
    });
  }
  if (distributions.length) and.push({ sectionAttributes: { some: { code: { in: distributions } } } });
  if (professors.length) and.push({ instructor: { displayName: { in: professors } } });
  if (startsAfter) {
    and.push({ facultyMeet: { meetingTimes: { beginTime: { gte: startsAfter } } } });
  } else if (times.length) {
    and.push({ facultyMeet: { meetingTimes: { beginTime: { in: times } } } });
  }

  const meetingDays = WEEKDAYS.filter((day) => days.includes(day));
  if (meetingDays.length) {
    and.push({ facultyMeet: { meetingTimes: Object.fromEntries(meetingDays.map((day) => [day, true])) } });
  }

  const where: Prisma.CourseWhereInput = { isShown: true, ...(term && { year: term }), AND: and };
  const orderBy: Prisma.CourseOrderByWithRelationInput[] = [{ id: "asc" }];
  if (terms.length) {
    orderBy.unshift({
      _relevance: { fields: ["courseTitle", "subject", "courseNumber"], search: terms.join(" | "), sort: "desc" },
    });
  }

  return { where, orderBy };
}

export async function findCourses(filters: CourseFilters, cursor?: number | null): Promise<CoursePage> {
  const { where, orderBy } = courseQuery(filters, await getAccentedNames());
  const [rows, total] = await Promise.all([
    prisma.course.findMany({
      where,
      orderBy,
      select: courseSelect,
      take: PAGE_SIZE + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    }),
    cursor ? undefined : prisma.course.count({ where }),
  ]);
  const courses = rows.slice(0, PAGE_SIZE);

  return { courses, nextCursor: rows.length > PAGE_SIZE ? courses[courses.length - 1].id : null, total };
}

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

/** Reads the planner filters from page search params, falling back to the remembered query/term. */
export const parseFilters = (
  params: Record<string, string | string[] | undefined>,
  fallback: { query?: string; term: string },
): Required<CourseFilters> => {
  const startsAfter = first(params.startsAfter) ?? "";

  return {
    // Same limit as the getCourses action, so further pages load for whatever the first page accepted.
    query: (first(params.query) ?? fallback.query ?? "").slice(0, 200),
    term: first(params.term) || fallback.term,
    days: toList(params.dotw),
    times: params.startsAfter === undefined ? toList(params.stime) : [],
    startsAfter: startTimePattern.test(startsAfter) ? startsAfter : "",
    distributions: toList(params.dist),
    // Repeated values preserve commas in names such as "Last, First".
    professors: params.professors === undefined ? [] : [params.professors].flat(),
  };
};

/** Filter dropdown options; they only change when the weekly scraper runs. */
export const getFilterOptions = unstable_cache(
  async () => {
    const [years, startTimes, distributions] = await Promise.all([
      prisma.course.findMany({ distinct: ["year"], select: { year: true } }),
      prisma.meetingTime.findMany({
        distinct: ["beginTime"],
        select: { beginTime: true },
        where: { beginTime: { not: "" } },
        orderBy: { beginTime: "asc" },
      }),
      prisma.sectionAttribute.findMany({
        distinct: ["code"],
        select: { code: true },
        where: { code: { not: "" } },
        orderBy: { code: "asc" },
      }),
    ]);

    return {
      terms: sortTerms(years.map(({ year }) => year)),
      startTimes: startTimes.map(({ beginTime }) => beginTime),
      distributions: distributions.map(({ code }) => code),
    };
  },
  ["course-filter-options"],
  { revalidate: 3600 },
);

/** Only named instructors teaching visible courses in this term; cached separately per term. */
export const getProfessorOptions = unstable_cache(
  async (term: string) => {
    const faculty = await prisma.faculty.findMany({
      where: { courses: { some: { year: term, isShown: true } } },
      distinct: ["displayName"],
      select: { displayName: true },
    });

    return faculty
      .map(({ displayName }) => ({ id: displayName, name: decodeHtml(displayName).trim() }))
      .filter(({ name }) => name && !/^(t\.?\s*b\.?\s*a\.?|to be announced|staff|unknown)$/i.test(name))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
  ["course-professor-options"],
  { revalidate: 3600 },
);

export const planSelect = {
  id: true,
  name: true,
  year: true,
  courses: { select: courseSelect, orderBy: { id: "asc" } },
} satisfies Prisma.CoursePlanSelect;

export type PlanData = Prisma.CoursePlanGetPayload<{ select: typeof planSelect }>;

/** The signed-in user's plans and the one they last selected (falls back to their first plan). */
export const getPlans = cache(async () => {
  const user = await getUser();
  const plans = user
    ? await prisma.coursePlan.findMany({ where: { userId: user.id }, select: planSelect, orderBy: { id: "asc" } })
    : [];

  return { plans, selected: plans.find(({ id }) => String(id) === user?.lastSelectedPlan) ?? plans[0] ?? null };
});
