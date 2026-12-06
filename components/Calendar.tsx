"use client";

import type { DayHeaderContentArg, EventContentArg } from "@fullcalendar/core";
import listPlugin from "@fullcalendar/list";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { useMemo } from "react";

import CalendarExportButton from "@/components/CalendarExportButton";
import type { CourseCardData } from "@/lib/courses";
import { calendarBounds, toCalendarEvents } from "@/lib/schedule";

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" });

/** Week grid on larger screens, agenda list on phones. */
const VIEWS = [
  { view: "timeGridWeek", display: "hidden sm:flex" },
  { view: "listWeek", display: "flex sm:hidden" },
];

function dayHeader({ date }: DayHeaderContentArg) {
  return (
    <div className="planner-calendar-day-header">
      <span>{weekday.format(date)}</span>
      <strong>{date.getDate()}</strong>
    </div>
  );
}

function eventContent({ event, timeText }: EventContentArg) {
  const { courseNumber, daColor, instructor, room, subject } = event.extendedProps;

  return (
    <div
      className={`planner-calendar-event h-full min-h-0 w-full overflow-hidden rounded-lg px-2 py-1.5 text-white ${daColor}`}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium leading-tight text-white/85">
        <span className="shrink-0">{timeText}</span>
        {room ? (
          <>
            <span aria-hidden className="text-white/45">
              •
            </span>
            <span className="truncate">{room}</span>
          </>
        ) : null}
      </div>
      <div className="mt-1 truncate text-[13px] font-semibold leading-tight tracking-[-0.01em]">
        <span className="font-bold">
          {subject} {courseNumber}
        </span>
        <span className="font-normal text-white/90"> — {event.title}</span>
      </div>
      <div className="mt-1 truncate text-[11px] leading-tight text-white/75">
        {instructor}
      </div>
    </div>
  );
}

export default function Calendar({
  courses,
  highlightedCourseReferenceNumber,
  planId,
}: {
  courses: CourseCardData[];
  highlightedCourseReferenceNumber?: string | null;
  planId?: number;
}) {
  const { events, start, end } = useMemo(() => {
    const events = toCalendarEvents(courses);
    return { events, ...calendarBounds(events) };
  }, [courses]);
  // toCalendarEvents skips courses without a meeting time; say so rather than dropping them silently.
  const unscheduled = courses.filter(
    ({ facultyMeet }) => !facultyMeet.meetingTimes.beginTime
  ).length;
  const emptyMessage = !planId
    ? "Create a plan and add courses to see your weekly schedule."
    : courses.length === 0
      ? "Courses you add to this plan will appear here."
      : events.length === 0
        ? "None of this plan's courses have a scheduled meeting time."
        : null;
  const weekends = events.some(({ daysOfWeek }) =>
    daysOfWeek?.some((day: number) => day === 0 || day === 6)
  );

  return (
    <div className="col-span-12 lg:col-span-9">
      {VIEWS.map(({ view, display }) => (
        <div
          key={view}
          className={`${display} col-span-12 h-[90%] flex-col font-sans font-normal sm:h-[83vh] sm:px-5 md:col-span-9`}
        >
          <div className="planner-calendar relative h-full w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-950/30">
            {planId ? (
              <div className="absolute left-3 top-2 z-10">
                <CalendarExportButton planId={planId} />
              </div>
            ) : null}

            {emptyMessage ? (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-6">
                <p className="max-w-xs rounded-xl border border-default-200 bg-background/90 px-4 py-3 text-center text-sm font-medium text-default-600 shadow-sm backdrop-blur">
                  {emptyMessage}
                </p>
              </div>
            ) : null}
            {unscheduled > 0 && events.length > 0 ? (
              <p className="absolute bottom-2 left-3 z-10 rounded-full bg-background/90 px-3 py-1 text-xs text-default-500 shadow-sm">
                {unscheduled}{" "}
                {unscheduled === 1 ? "course has" : "courses have"} no set
                meeting time and {unscheduled === 1 ? "isn't" : "aren't"} shown
              </p>
            ) : null}

            <FullCalendar
              expandRows
              allDaySlot={false}
              dayHeaderContent={dayHeader}
              editable={false}
              eventContent={eventContent}
              eventClassNames={({ event }) =>
                event.id === highlightedCourseReferenceNumber
                  ? ["planner-calendar-event-highlighted"]
                  : []
              }
              events={events}
              headerToolbar={{
                start: "",
                center: "",
                end: "timeGridWeek,listWeek",
              }}
              height="100%"
              initialView={view}
              noEventsContent={() => null}
              nowIndicator
              plugins={[timeGridPlugin, listPlugin]}
              stickyHeaderDates
              buttonText={{ timeGridWeek: "Week", listWeek: "Agenda" }}
              slotDuration="01:00:00"
              slotLabelFormat={{
                hour: "numeric",
                minute: "2-digit",
                omitZeroMinute: true,
                meridiem: "short",
              }}
              slotMaxTime={end}
              slotMinTime={start}
              weekends={weekends}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
