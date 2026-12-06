import ical, { ICalCalendarMethod, ICalEventRepeatingFreq, ICalWeekday } from "ical-generator";
import { NextRequest, NextResponse } from "next/server";

import { decodeHtml } from "@/lib/format";
import prisma from "@/lib/prisma";
import { WEEKDAYS } from "@/lib/schedule";
import { normalizeDate } from "@/lib/semesterDates";
import { getUser } from "@/lib/user";

const ICAL_DAYS = [
  ICalWeekday.SU, ICalWeekday.MO, ICalWeekday.TU, ICalWeekday.WE, ICalWeekday.TH, ICalWeekday.FR, ICalWeekday.SA,
];

/** "2026-01-20" -> [2026, 0, 20] */
const parseDay = (value: string | null) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  return match && ([+match[1], +match[2] - 1, +match[3]] as const);
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const planId = Number(params.get("id"));
  const start = parseDay(params.get("start"));
  const end = parseDay(params.get("end"));
  const [semesterStart, semesterEnd] = [params.get("start") ?? "", params.get("end") ?? ""];
  const user = await getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!Number.isInteger(planId) || planId <= 0) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  if (!start || !end || new Date(...start) > new Date(...end)) {
    return NextResponse.json({ error: "A valid semester start and end date are required" }, { status: 400 });
  }

  const plan = await prisma.coursePlan.findFirst({
    where: { id: planId, userId: user.id },
    select: {
      name: true,
      courses: {
        select: { courseTitle: true, subject: true, courseNumber: true, facultyMeet: { select: { meetingTimes: true } } },
      },
    },
  });
  if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

  // PUBLISH: a read-only calendar to import, not a meeting invitation (REQUEST needs an organizer).
  const calendar = ical({ name: plan.name, method: ICalCalendarMethod.PUBLISH });

  for (const { courseTitle, subject, courseNumber, facultyMeet: { meetingTimes: m } } of plan.courses) {
    const days = WEEKDAYS.flatMap((day, i) => (m[day] ? [i] : []));
    if (!m.beginTime || !m.endTime || !days.length) continue;

    // Half-semester courses meet for part of the term: narrow to their own dates when they overlap the export range.
    const meetsFrom = normalizeDate(m.startDate);
    const meetsUntil = normalizeDate(m.endDate);
    const overlaps = meetsFrom && meetsUntil && meetsFrom <= semesterEnd && meetsUntil >= semesterStart;
    const from = parseDay(overlaps && meetsFrom > semesterStart ? meetsFrom : semesterStart) ?? start;
    const to = parseDay(overlaps && meetsUntil < semesterEnd ? meetsUntil : semesterEnd) ?? end;

    const first = new Date(...from);
    first.setDate(first.getDate() + Math.min(...days.map((day) => (day - first.getDay() + 7) % 7)));
    const at = (time: string) => new Date(first.getFullYear(), first.getMonth(), first.getDate(), +time.slice(0, 2), +time.slice(2));
    // Event times are written as New York wall-clock times built from local Date fields,
    // while UNTIL is serialized in UTC: 05:00Z the next day is just past midnight in New York.
    const until = new Date(Date.UTC(to[0], to[1], to[2] + 1, 5));

    calendar
      .createEvent({
        start: at(m.beginTime),
        end: at(m.endTime),
        summary: decodeHtml(courseTitle),
        description: `${subject} ${courseNumber}`,
        location: `${m.building} ${m.room}`.trim(),
        timezone: "America/New_York",
      })
      .repeating({ freq: ICalEventRepeatingFreq.WEEKLY, until, byDay: days.map((day) => ICAL_DAYS[day]) });
  }

  return new Response(calendar.toString(), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${plan.name.replace(/[^\w\- ]/g, "_")}.ics"`,
    },
  });
}
