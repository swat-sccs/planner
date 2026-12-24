"use client";

import {
  addToast,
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
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { useSession } from "next-auth/react";
import { useEffect, useState, useTransition, type ReactNode } from "react";

import { getCourseDetails, getLinkedSections } from "@/actions/courses";
import { addCourse, getPlanOptions } from "@/actions/plans";
import { announceCourseAdded } from "@/lib/courseAddedEvent";
import { decodeHtml, registrationCrn, termLabel } from "@/lib/format";
import { WEEKDAYS, clockTime } from "@/lib/schedule";

type CourseSummary = {
  id: number;
  courseTitle: string;
  subject: string;
  courseNumber: string;
};
type CourseDetails = NonNullable<Awaited<ReturnType<typeof getCourseDetails>>>;
type PlanOption = Awaited<ReturnType<typeof getPlanOptions>>[number];
type LinkedSet = Awaited<ReturnType<typeof getLinkedSections>>[number];
type LinkedSection = LinkedSet[number];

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

type MeetingTimes = CourseDetails["facultyMeet"]["meetingTimes"];

/** "Mon, Wed · 9:30 AM – 10:20 AM" */
function meetingSummary(m: MeetingTimes) {
  const days = WEEKDAYS.filter((day) => m[day])
    .map((day) => day[0].toUpperCase() + day.slice(1, 3))
    .join(", ");

  return {
    days,
    time: m.beginTime
      ? `${clockTime(m.beginTime)} – ${clockTime(m.endTime)}`
      : "",
  };
}

function Meeting({ meeting: m }: { meeting: MeetingTimes }) {
  const { days, time } = meetingSummary(m);

  return (
    <div className="shrink-0 rounded-xl border border-default-200 p-4">
      <div className="text-xs font-bold uppercase tracking-wide text-default-500">
        Meeting details
      </div>
      <div className="mt-2 font-semibold">
        {days || "Schedule unavailable"}
        {time ? ` · ${time}` : ""}
      </div>
      <div className="mt-1 text-sm text-default-500">
        {m.buildingDescription || "Location TBA"}
        {m.room ? ` ${m.room}` : ""}
      </div>
    </div>
  );
}

function LinkedSections({
  sets,
  onOpen,
}: {
  sets: LinkedSet[];
  onOpen: (section: LinkedSection) => void;
}) {
  return (
    <section className="shrink-0">
      <h3 className="font-bold">Linked sections</h3>
      <p className="text-xs text-default-500">
        {sets.some((set) => set.length > 1)
          ? "Register for one of these sets alongside this section."
          : "Register for one of these alongside this section."}
      </p>
      <ul className="mt-2 flex max-h-40 flex-col gap-2 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent">
        {sets.map((set) => (
          <li
            key={set.map(({ id }) => id).join("+")}
            className="shrink-0 divide-y divide-default-200 overflow-hidden rounded-xl border border-default-200"
          >
            {set.map((section) => {
              const { days, time } = meetingSummary(
                section.facultyMeet.meetingTimes
              );

              return (
                <button
                  key={section.id}
                  type="button"
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  onClick={() => onOpen(section)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {section.subject} {section.courseNumber}
                      {section.scheduleTypeDescription
                        ? ` · ${section.scheduleTypeDescription}`
                        : ""}
                    </span>
                    <span className="block truncate text-xs text-default-500">
                      {[days, time].filter(Boolean).join(" · ") ||
                        "Schedule unavailable"}
                    </span>
                  </span>
                  <Chip
                    color={section.seatsAvailable > 0 ? "default" : "danger"}
                    size="sm"
                    variant="flat"
                  >
                    {section.seatsAvailable > 0
                      ? `${section.seatsAvailable} seats`
                      : "Full"}
                  </Chip>
                  <ChevronRightRoundedIcon
                    aria-hidden
                    className="text-default-400"
                    fontSize="small"
                  />
                </button>
              );
            })}
          </li>
        ))}
      </ul>
    </section>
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
  onOpenLinked,
  onBack,
}: {
  course: CourseSummary;
  onClose: () => void;
  onOpenLinked: (section: CourseSummary) => void;
  /** Set when this section was opened from another one's linked sections. */
  onBack?: { label: string; go: () => void };
}) {
  const signedIn = useSession().status === "authenticated";
  // undefined while loading, null if the course couldn't be loaded.
  const [details, setDetails] = useState<CourseDetails | null>();
  const [plans, setPlans] = useState<PlanOption[]>();
  const [linked, setLinked] = useState<LinkedSet[]>([]);
  const [addedTo, setAddedTo] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [adding, startAdding] = useTransition();

  useEffect(() => {
    Promise.all([
      getCourseDetails(course.id),
      signedIn ? getPlanOptions() : [],
      getLinkedSections(course.id).catch(() => []),
    ]).then(
      ([details, plans, linked]) => {
        setDetails(details);
        setPlans(plans);
        setLinked(linked);
      },
      () => setDetails(null)
    );
  }, [course.id, signedIn]);

  const crn =
    details && registrationCrn(details.courseReferenceNumber, details.year);

  async function copyCrn() {
    if (!crn) return;

    try {
      await navigator.clipboard.writeText(crn);
      addToast({ title: "CRN copied", color: "success" });
    } catch {
      addToast({
        title: "Couldn't copy the CRN",
        description: "Select the number to copy it manually.",
        color: "danger",
      });
    }
  }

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
        {onBack ? (
          <Button
            className="-ml-2 mb-1 w-fit"
            size="sm"
            startContent={<ArrowBackRoundedIcon fontSize="small" />}
            variant="light"
            onPress={onBack.go}
          >
            Back to {onBack.label}
          </Button>
        ) : null}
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

            {crn ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <span className="select-text text-sm font-medium">CRN {crn}</span>
                <Button
                  size="sm"
                  startContent={<ContentCopyRoundedIcon fontSize="small" />}
                  variant="flat"
                  onPress={copyCrn}
                >
                  Copy CRN
                </Button>
              </div>
            ) : null}

            <Meeting meeting={details.facultyMeet.meetingTimes} />

            {linked.length > 0 ? (
              <LinkedSections sets={linked} onOpen={onOpenLinked} />
            ) : null}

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
  // Linked sections opened from this course, most recent last; reset when a different course is opened.
  const [trail, setTrail] = useState<CourseSummary[]>([]);
  const [openedFor, setOpenedFor] = useState(course);
  if (openedFor !== course) {
    setOpenedFor(course);
    setTrail([]);
  }
  const current = trail.at(-1) ?? course;
  const previous = trail.length > 1 ? trail.at(-2) : course;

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
          current ? (
            <Details
              key={current.id}
              course={current}
              onClose={onClose}
              onOpenLinked={(section) =>
                setTrail((sections) => [...sections, section])
              }
              onBack={
                trail.length > 0 && previous
                  ? {
                      label: `${previous.subject} ${previous.courseNumber}`,
                      go: () => setTrail((sections) => sections.slice(0, -1)),
                    }
                  : undefined
              }
            />
          ) : null
        }
      </ModalContent>
    </Modal>
  );
}
