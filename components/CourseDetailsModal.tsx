"use client";

import {
  Button,
  Chip,
  CircularProgress,
  Divider,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@heroui/react";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { useSession } from "next-auth/react";
import { useEffect, useState, useTransition, type ReactNode } from "react";

import { getCourseDetails } from "@/actions/courses";
import { addCourse, getPlanOptions } from "@/actions/plans";
import { announceCourseAdded } from "@/lib/courseAddedEvent";
import { decodeHtml, termLabel } from "@/lib/format";
import { WEEKDAYS, clockTime } from "@/lib/schedule";

type CourseSummary = {
  id: number;
  courseTitle: string;
  subject: string;
  courseNumber: string;
};
type CourseDetails = NonNullable<Awaited<ReturnType<typeof getCourseDetails>>>;
type PlanOption = Awaited<ReturnType<typeof getPlanOptions>>[number];

/** Scraped descriptions are HTML; render them as text. */
const plainText = (html: string) =>
  decodeHtml(
    html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/�/g, " ")
  );

function safeLink(href: string) {
  try {
    const url = new URL(plainText(href));
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** Description text with its anchors kept as (http/https only) links. */
function renderDescription(description: string) {
  const output: ReactNode[] = [];
  let cursor = 0;

  for (const match of description.matchAll(/<a\s+([^>]*?)>([\s\S]*?)<\/a>/gi)) {
    const [anchor, attributes, text] = match;
    const href = safeLink(
      /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
        .exec(attributes)
        ?.slice(1)
        .find(Boolean) ?? ""
    );
    const label = plainText(text);

    output.push(
      plainText(description.slice(cursor, match.index)),
      href ? (
        <a
          key={match.index}
          className="font-semibold text-primary underline decoration-primary/35 underline-offset-2 hover:decoration-primary"
          href={href}
          rel="noopener noreferrer"
          target="_blank"
        >
          {label}
        </a>
      ) : (
        label
      )
    );
    cursor = match.index + anchor.length;
  }

  output.push(plainText(description.slice(cursor)));
  return output;
}

function Meeting({
  meeting: m,
}: {
  meeting: CourseDetails["facultyMeet"]["meetingTimes"];
}) {
  const days = WEEKDAYS.filter((day) => m[day])
    .map((day) => day[0].toUpperCase() + day.slice(1, 3))
    .join(", ");

  return (
    <div className="shrink-0 rounded-xl border border-default-200 p-4">
      <div className="text-xs font-bold uppercase tracking-wide text-default-500">
        Meeting details
      </div>
      <div className="mt-2 font-semibold">
        {days || "Schedule unavailable"}
        {m.beginTime
          ? ` · ${clockTime(m.beginTime)} – ${clockTime(m.endTime)}`
          : ""}
      </div>
      <div className="mt-1 text-sm text-default-500">
        {m.buildingDescription || "Location TBA"}
        {m.room ? ` ${m.room}` : ""}
      </div>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-default-100 p-3">
      <div className="text-xs font-semibold text-default-500">{label}</div>
      <div className="mt-1 truncate text-sm font-bold">{children}</div>
    </div>
  );
}

function Details({
  course,
  onClose,
}: {
  course: CourseSummary;
  onClose: () => void;
}) {
  const signedIn = useSession().status === "authenticated";
  // undefined while loading, null if the course couldn't be loaded.
  const [details, setDetails] = useState<CourseDetails | null>();
  const [plans, setPlans] = useState<PlanOption[]>();
  const [addedTo, setAddedTo] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [adding, startAdding] = useTransition();

  useEffect(() => {
    Promise.all([
      getCourseDetails(course.id),
      signedIn ? getPlanOptions() : [],
    ]).then(
      ([details, plans]) => {
        setDetails(details);
        setPlans(plans);
      },
      () => setDetails(null)
    );
  }, [course.id, signedIn]);

  function addTo(plan: PlanOption) {
    setFailed(false);
    startAdding(async () => {
      try {
        await addCourse(plan.id, course.id);
        setAddedTo(plan.name);
        announceCourseAdded();
      } catch {
        setFailed(true);
      }
    });
  }

  const footnote = !signedIn
    ? "Sign in to add courses to a plan."
    : plans?.length === 0
      ? "Create a plan before adding this course."
      : failed
        ? "The course could not be added. Please try again."
        : "";

  return (
    <>
      <ModalHeader className="flex shrink-0 flex-col gap-1 border-b border-default-200 px-6 py-5">
        <span className="text-xl font-bold tracking-tight">
          {decodeHtml(course.courseTitle) || "Course details"}
        </span>
        <span className="text-sm font-medium text-default-500">
          {course.subject} {course.courseNumber}
        </span>
      </ModalHeader>

      <ModalBody className="min-h-0 gap-5 overflow-hidden px-6 py-5">
        {details === undefined ? (
          <div className="grid min-h-64 place-items-center">
            <CircularProgress
              aria-label="Loading course details"
              label="Loading course details"
              size="lg"
            />
          </div>
        ) : details ? (
          <>
            <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Instructor">
                {decodeHtml(details.instructor.displayName) || "TBA"}
              </Stat>
              <Stat label="Credits">{details.creditHours}</Stat>
              <Stat label="Seats available">{details.seatsAvailable}</Stat>
              <Stat label="Semester">{termLabel(details.year)}</Stat>
            </div>

            <Meeting meeting={details.facultyMeet.meetingTimes} />

            {details.sectionAttributes.length > 0 ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                {details.sectionAttributes.map(({ code }) => (
                  <Chip key={code} color="primary" size="sm" variant="flat">
                    {code}
                  </Chip>
                ))}
              </div>
            ) : null}

            <Divider className="shrink-0" />

            <div className="flex min-h-0 flex-1 flex-col">
              <h3 className="shrink-0 font-bold">Course description</h3>
              <div className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-3 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent">
                <p className="whitespace-pre-line text-sm leading-6 text-default-600">
                  {details.description
                    ? renderDescription(details.description)
                    : "No course description is currently available."}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-default-500">
            Course details could not be loaded.
          </div>
        )}
      </ModalBody>

      <ModalFooter className="shrink-0 border-t border-default-200 px-6 py-4">
        <div className="mr-auto self-center text-sm text-default-500">
          {footnote}
        </div>
        <Button variant="light" onPress={onClose}>
          Close
        </Button>
        <Dropdown placement="bottom-end">
          <DropdownTrigger>
            <Button
              className={
                addedTo
                  ? "!bg-emerald-500 !text-white dark:!bg-emerald-400 dark:!text-slate-950"
                  : "!bg-[#f46523] !text-white shadow-md shadow-orange-950/15 hover:!bg-[#dc571d] dark:!bg-orange-400 dark:!text-slate-950 dark:hover:!bg-orange-300"
              }
              isDisabled={!details || !plans?.length}
              isLoading={adding}
              startContent={
                addedTo ? (
                  <CheckCircleOutlineIcon fontSize="small" />
                ) : (
                  <AddCircleOutlineIcon fontSize="small" />
                )
              }
              endContent={<KeyboardArrowDownIcon fontSize="small" />}
            >
              {addedTo ? `Added to ${addedTo}` : "Add to plan"}
            </Button>
          </DropdownTrigger>
          <DropdownMenu
            aria-label="Choose a plan for this course"
            items={plans ?? []}
            onAction={(key) => {
              const plan = plans?.find(({ id }) => id === Number(key));
              if (plan) addTo(plan);
            }}
          >
            {(plan) => (
              <DropdownItem key={plan.id} description={termLabel(plan.year)}>
                {plan.name}
              </DropdownItem>
            )}
          </DropdownMenu>
        </Dropdown>
      </ModalFooter>
    </>
  );
}

/** Course details with "add to plan"; `course` only needs the fields shown while the rest loads. */
export default function CourseDetailsModal({
  course,
  isOpen,
  onOpenChange,
}: {
  course: CourseSummary | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <Modal
      classNames={{
        wrapper: "!fixed !inset-0 !h-[100dvh] !overflow-hidden",
        base: "!m-0 h-[92dvh] max-h-[92dvh] overflow-hidden",
        body: "!overflow-hidden",
      }}
      isOpen={isOpen && !!course}
      onOpenChange={onOpenChange}
      placement="center"
      scrollBehavior="inside"
      shouldBlockScroll
      size="2xl"
    >
      <ModalContent>
        {(onClose) =>
          course ? (
            <Details
              key={course.id}
              course={course}
              onClose={onClose}
            />
          ) : null
        }
      </ModalContent>
    </Modal>
  );
}
