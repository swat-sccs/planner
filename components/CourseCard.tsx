import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Chip,
} from "@heroui/react";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorIcon from "@mui/icons-material/Error";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";

import { generateColorFromName } from "@/components/primitives";
import type { CourseCardData } from "@/lib/courses";
import { decodeHtml, termLabel } from "@/lib/format";
import { WEEKDAYS, clockTime, type Weekday } from "@/lib/schedule";

const DAYS: Record<Weekday, [label: string, color: string]> = {
  sunday: ["Su", "#ffbe0b"],
  monday: ["M", "#4CB944"],
  tuesday: ["T", "#fb5607"],
  wednesday: ["W", "#ff006e"],
  thursday: ["TH", "#8338ec"],
  friday: ["F", "#3a86ff"],
  saturday: ["Sa", "#06aed5"],
};

const ratingColor = (rating: number | null) =>
  rating === null
    ? "bg-default-400"
    : rating >= 4
      ? "bg-green-500"
      : rating >= 3
        ? "bg-amber-500"
        : "bg-red-500";

export default function CourseCard({
  course,
  added,
  conflict,
  onAdd,
  onOpen,
}: {
  course: CourseCardData;
  added: boolean;
  /** A course in the selected plan that meets at the same time. */
  conflict?: Pick<CourseCardData, "subject" | "courseNumber">;
  onAdd: (course: CourseCardData) => void;
  onOpen: (course: CourseCardData) => void;
}) {
  const { instructor, sectionAttributes } = course;
  const meeting = course.facultyMeet.meetingTimes;
  const color = generateColorFromName(course.subject);
  const meetingDays = WEEKDAYS.filter((day) => meeting[day]);

  return (
    <Card
      as="article"
      isHoverable
      className="min-h-32 w-[98%] rounded-md bg-light_foreground drop-shadow-lg duration-500 ease-in-out hover:transition-all md:hover:translate-y-0.5 md:hover:drop-shadow-none"
      shadow="sm"
    >
      <div className={`absolute left-0 top-0 z-50 h-full w-2 ${color}`} />
      <CardHeader className="pl-6">
        <div className="flex w-full flex-row items-center justify-between">
          <div className="flex flex-col">
            <h2 className="text-left text-md font-bold lg:text-2xl">
              {/* Stretched over the whole card, so clicking anywhere opens the details. */}
              <button
                type="button"
                className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:z-0 after:rounded-md after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-primary"
                onClick={() => onOpen(course)}
              >
                {decodeHtml(course.courseTitle)}
              </button>
            </h2>
            <div className="flex text-left text-sm lg:text-lg">
              {course.subject} {course.courseNumber} | {course.creditHours}{" "}
              credit(s)
              {sectionAttributes.length > 0 ? (
                <div className="hidden max-w-48 flex-row flex-wrap gap-1 sm:flex md:max-w-full">
                  &nbsp;|&nbsp;
                  {sectionAttributes.map(({ code }) => (
                    <Chip key={code} size="sm" variant="bordered">
                      {code}
                    </Chip>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="relative h-14 rounded-md lg:h-20">
            <Chip
              size="md"
              variant="flat"
              className={`text-white ${color}`}
              aria-label={termLabel(course.year)}
            >
              {course.year[0] + course.year.slice(3)}
            </Chip>
          </div>
        </div>
      </CardHeader>

      <CardBody className="overflow-visible pl-6 pt-0">
        <div className="flex flex-row justify-between gap-3">
          <div className="basis-1/2 gap-4">
            <div className="w-auto max-w-64 rounded-md bg-gray-300 px-2 py-1 text-black shadow-md dark:bg-background_layer dark:text-white lg:px-3 lg:py-2">
              {meeting.room ? (
                <>
                  <div className="text-sm font-semibold lg:text-lg">
                    {meeting.buildingDescription} {meeting.room}
                  </div>
                  {meeting.beginTime ? (
                    <div className="mt-1 text-sm lg:text-base">
                      {clockTime(meeting.beginTime)} -{" "}
                      {clockTime(meeting.endTime)}
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="text-sm lg:text-base">
                  Contact your Professor for additional details.
                </p>
              )}
            </div>
            {meetingDays.length > 0 ? (
              <div
                aria-label={`Meets ${meetingDays.map((day) => day[0].toUpperCase() + day.slice(1)).join(", ")}`}
                className="mt-4 flex flex-row gap-2"
                role="img"
              >
                {meetingDays.map((day) => (
                  <div
                    key={day}
                    aria-hidden
                    className="flex h-6 w-6 items-center justify-center rounded-md lg:h-8 lg:w-8"
                    style={{ backgroundColor: DAYS[day][1] }}
                  >
                    <span className="text-sm font-bold text-white lg:text-base">
                      {DAYS[day][0]}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col justify-center">
            <div className="flex flex-row justify-end gap-5">
              <div className="text-right">
                <div className="text-sm lg:text-lg">Instructor</div>
                <div className="text-md font-bold lg:text-2xl">
                  {decodeHtml(instructor.displayName)}
                </div>
              </div>
              <div
                aria-label={
                  instructor.avgRating === null
                    ? "Instructor not yet rated"
                    : `Instructor rating ${instructor.avgRating.toFixed(1)} out of 5`
                }
                className={`flex h-16 w-16 items-center justify-center rounded-md ${ratingColor(instructor.avgRating)}`}
                role="img"
              >
                <div className="text-3xl font-black text-white">
                  {instructor.avgRating?.toFixed(1) ?? "–"}
                </div>
              </div>
            </div>
            {course.seatsAvailable === 0 ? (
              <div className="flex flex-row items-center justify-end gap-2 pt-2 text-right">
                <span className="hidden text-md lg:flex">
                  No available seats left for this section
                </span>
                <span className="flex text-sm lg:hidden">No seats</span>
                <ErrorIcon color="error" />
              </div>
            ) : (
              <div className="ml-auto pt-1 text-right text-sm lg:pt-2 lg:text-md">
                Seats Available: {course.seatsAvailable}
              </div>
            )}
          </div>
        </div>
      </CardBody>

      <CardFooter>
        {added ? (
          <div className="flex h-5 w-full items-center gap-1 text-green-600 opacity-70 dark:text-green-400">
            Added to Plan
            <CheckCircleOutlineIcon fontSize="small" />
          </div>
        ) : (
          <>
            {conflict ? (
              <div className="flex items-center gap-1 text-sm font-medium text-warning-600 dark:text-warning">
                <WarningAmberRoundedIcon fontSize="small" />
                Overlaps {conflict.subject} {conflict.courseNumber} in your plan
              </div>
            ) : null}
            <Button
              aria-label={`Add ${decodeHtml(course.courseTitle)} to plan`}
              className="relative z-10 ml-auto w-[45%] rounded-md bg-slate-700 p-1 text-white hover:opacity-85 sm:w-[20%]"
              startContent={<AddCircleOutlineIcon fontSize="small" />}
              onPress={() => onAdd(course)}
            >
              Add to Plan
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
