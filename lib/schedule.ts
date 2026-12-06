import type { EventInput } from "@fullcalendar/core";

import { generateColorFromName } from "@/components/primitives";
import { decodeHtml, formatTime } from "@/lib/format";

export const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

export type Weekday = (typeof WEEKDAYS)[number];

const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

/** "0930" -> "9:30 AM" */
export const clockTime = (time: string) => (time ? clock.format(new Date(`1970-01-01T${formatTime(time)}Z`)) : "");

export type ScheduledCourse = {
  courseReferenceNumber: string;
  courseTitle: string;
  subject: string;
  courseNumber: string;
  instructor: { displayName: string };
  facultyMeet: {
    meetingTimes: Record<Weekday, boolean> & { beginTime: string; endTime: string; building: string; room: string };
  };
};

/** FullCalendar events for the weekly view; courses without a meeting time are skipped. */
export function toCalendarEvents(courses: ScheduledCourse[]): EventInput[] {
  const scheduled = courses.filter(({ facultyMeet }) => facultyMeet.meetingTimes.beginTime);
  const titleCounts = new Map<string, number>();
  for (const { courseTitle } of scheduled) {
    const title = decodeHtml(courseTitle).trim().toLowerCase();
    titleCounts.set(title, (titleCounts.get(title) ?? 0) + 1);
  }

  const titleIndexes = new Map<string, number>();
  return scheduled.map(({ courseReferenceNumber, courseTitle, subject, courseNumber, instructor, facultyMeet: { meetingTimes: m } }) => {
    const title = decodeHtml(courseTitle);
    const normalizedTitle = title.trim().toLowerCase();
    const duplicateIndex = titleIndexes.get(normalizedTitle) ?? 0;
    titleIndexes.set(normalizedTitle, duplicateIndex + 1);
    const duplicate = (titleCounts.get(normalizedTitle) ?? 0) > 1;

    return {
      title,
      daysOfWeek: WEEKDAYS.flatMap((day, i) => (m[day] ? [i] : [])),
      startTime: formatTime(m.beginTime),
      endTime: formatTime(m.endTime),
      color: "transparent",
      textColor: "white",
      classNames: "font-sans",
      extendedProps: {
        subject,
        courseNumber,
        instructor: decodeHtml(instructor.displayName),
        room: `${m.building} ${m.room}`.trim(),
        daColor: generateColorFromName(duplicate ? normalizedTitle : subject, duplicateIndex),
        sectionLabel: duplicate ? `#${courseReferenceNumber}` : "",
      },
    };
  });
}

/** The visible calendar range: 09:00–17:00, widened to fit every event. */
export function calendarBounds(events: EventInput[]) {
  const times = events.flatMap(({ startTime, endTime }) => [String(startTime), String(endTime)]).sort();
  const [first = "09:00", last = "17:00"] = [times[0], times.at(-1)];

  return { start: first < "09:00" ? first : "09:00", end: last > "17:00" ? last : "17:00" };
}

type Meeting = Record<Weekday, boolean> & { beginTime: string; endTime: string };
type Timed = { id: number; facultyMeet: { meetingTimes: Meeting } };

/** The first course in `others` whose meeting overlaps `course`'s on a shared day ("HHMM" times compare as strings). */
export function findTimeConflict<T extends Timed>(course: Timed, others: T[]) {
  const a = course.facultyMeet.meetingTimes;
  if (!a.beginTime || !a.endTime) return undefined;

  return others.find(({ id, facultyMeet: { meetingTimes: b } }) =>
    id !== course.id &&
    b.beginTime &&
    b.endTime &&
    WEEKDAYS.some((day) => a[day] && b[day]) &&
    a.beginTime < b.endTime &&
    b.beginTime < a.endTime,
  );
}
