"use client";

import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
  useDisclosure,
} from "@heroui/react";
import dynamic from "next/dynamic";
import { useState, useTransition } from "react";

import { getScheduleAlternatives } from "@/actions/plans";
import type { PlanData } from "@/lib/courses";
import { decodeHtml, registrationCrn, startTimePattern } from "@/lib/format";
import { clockTime, WEEKDAYS } from "@/lib/schedule";

const Calendar = dynamic(() => import("@/components/Calendar"), {
  loading: () => <Spinner label="Loading calendar…" />,
});

type Results = Awaited<ReturnType<typeof getScheduleAlternatives>>;

export default function ScheduleAlternatives({ plan }: { plan: PlanData }) {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [results, setResults] = useState<Results | null>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const invalid =
    plan.courses.length > 10 ||
    plan.courses.some(({ year }) => year !== plan.year);
  const schedule = results?.schedules[index];
  const count = results?.schedules.length ?? 0;

  function generate() {
    setResults(null);
    setIndex(0);
    setFailed(false);
    setShowSaveForm(false);
    setName("");
    onOpen();
    startTransition(async () => {
      try {
        setResults(await getScheduleAlternatives(plan.id));
      } catch {
        setFailed(true);
      }
    });
  }

  function openSaveForm() {
    const suffix = ` (Alternative ${index + 1})`;
    setName(plan.name.slice(0, 100 - suffix.length) + suffix);
    setShowSaveForm(true);
  }

  if (!plan.courses.length || plan.id <= 0) return null;

  return (
    <div className="shrink-0">
      <Button
        className="w-full"
        color="primary"
        variant="flat"
        isDisabled={invalid || pending}
        onPress={generate}
      >
        Auto-generate schedules
      </Button>
      <p className="mt-1 text-xs text-default-500">
        Find alternative sections of your selected courses without time
        conflicts.
      </p>
      {invalid ? (
        <p className="mt-1 text-xs text-default-500">
          Select at most 10 courses from the plan&apos;s semester.
        </p>
      ) : null}
      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        scrollBehavior="inside"
        size="5xl"
      >
        <ModalContent>
          <ModalHeader>Schedule alternatives</ModalHeader>
          <ModalBody>
            {pending ? <Spinner label="Finding schedules…" /> : null}
            {failed ? (
              <p role="alert" className="text-sm text-danger">
                Could not generate schedules. Check your selected courses and
                try again.
              </p>
            ) : null}
            {results && !pending ? (
              <>
                <p className="text-sm text-default-500" role="status">
                  {count
                    ? `Schedule ${index + 1} of ${count}`
                    : results.searchLimitReached
                      ? "Search limit reached before a schedule was found."
                      : "No schedules match the selected courses and their linked section requirements. Check that your plan includes required labs or recitations."}
                </p>
                {results.searchLimitReached || results.resultLimitReached ? (
                  <p className="text-xs text-default-500">
                    The search was limited; additional alternatives may exist.
                  </p>
                ) : null}
                {schedule ? (
                  <>
                    <Calendar courses={schedule} preview />
                    <ul className="space-y-2">
                      {schedule.map((course) => {
                        const meeting = course.facultyMeet.meetingTimes;
                        const days = WEEKDAYS.filter((day) => meeting[day])
                          .map((day) =>
                            day
                              .slice(0, 3)
                              .replace(/^./, (letter) => letter.toUpperCase())
                          )
                          .join(", ");
                        const timed =
                          days &&
                          startTimePattern.test(meeting.beginTime) &&
                          startTimePattern.test(meeting.endTime);
                        return (
                          <li
                            key={course.id}
                            className="rounded-lg border border-default-200 p-3 text-sm"
                          >
                            <p className="font-semibold">
                              {course.subject} {course.courseNumber} —{" "}
                              {decodeHtml(course.courseTitle)}
                            </p>
                            <p className="text-default-600">
                              {timed
                                ? `${days} · ${clockTime(meeting.beginTime)} – ${clockTime(meeting.endTime)}`
                                : "Meeting time not set"}
                            </p>
                            <p className="text-xs text-default-500">
                              {decodeHtml(course.instructor.displayName)} · CRN{" "}
                              {registrationCrn(
                                course.courseReferenceNumber,
                                course.year
                              )}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : null}
                {count ? (
                  <p className="text-xs text-default-500">
                    Linked sections are checked against the available
                    registration data. Check seat availability and any unset
                    meeting times before registering. Your plan has not changed.
                  </p>
                ) : null}
                {schedule && showSaveForm ? (
                  <Input
                    label="New plan name"
                    maxLength={100}
                    value={name}
                    onValueChange={setName}
                  />
                ) : null}
              </>
            ) : null}
          </ModalBody>
          {count > 0 && !pending ? (
            <ModalFooter className="justify-between">
              <Button
                variant="flat"
                isDisabled={index === 0}
                onPress={() => setIndex((value) => Math.max(0, value - 1))}
              >
                Previous
              </Button>
              <Button
                variant="flat"
                isDisabled={index >= count - 1}
                onPress={() =>
                  setIndex((value) => Math.min(count - 1, value + 1))
                }
              >
                Next
              </Button>
              <Button
                color="primary"
                variant="flat"
                onPress={() =>
                  showSaveForm ? setShowSaveForm(false) : openSaveForm()
                }
              >
                {showSaveForm ? "Cancel" : "Save as new plan"}
              </Button>
            </ModalFooter>
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
