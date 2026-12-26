"use client";

import {
  addToast,
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  Spinner,
  useDisclosure,
} from "@heroui/react";
import dynamic from "next/dynamic";
import { useState, useTransition } from "react";

import {
  getScheduleAlternatives,
  saveGeneratedSchedule,
} from "@/actions/plans";
import type { PlanData } from "@/lib/courses";
import { decodeHtml, registrationCrn, startTimePattern } from "@/lib/format";
import { clockTime, WEEKDAYS } from "@/lib/schedule";
import { MAX_SCHEDULE_SECTIONS } from "@/lib/scheduleGenerator";

const Calendar = dynamic(() => import("@/components/Calendar"), {
  loading: () => <Spinner label="Loading calendar…" />,
});

type Results = Awaited<ReturnType<typeof getScheduleAlternatives>>;

export default function ScheduleAlternatives({ plan }: { plan: PlanData }) {
  const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();
  const [results, setResults] = useState<Results | null>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const [saving, startSaving] = useTransition();
  const [saveFailed, setSaveFailed] = useState(false);
  const invalid =
    plan.courses.length > MAX_SCHEDULE_SECTIONS ||
    plan.courses.some(({ year }) => year !== plan.year);
  const schedule = results?.schedules[index];
  const count = results?.schedules.length ?? 0;

  function generate() {
    setResults(null);
    setIndex(0);
    setFailed(false);
    setShowSaveForm(false);
    setSaveFailed(false);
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
    setSaveFailed(false);
    setShowSaveForm(true);
  }

  function save() {
    if (!schedule || !name.trim() || saving) return;

    setSaveFailed(false);
    startSaving(async () => {
      try {
        await saveGeneratedSchedule(
          plan.id,
          name.trim(),
          schedule.map(({ id }) => id)
        );
        addToast({ title: "Schedule saved as a new plan.", color: "success" });
        onClose();
      } catch {
        setSaveFailed(true);
      }
    });
  }

  if (!plan.courses.length || plan.id <= 0) return null;

  return (
    <div className="shrink-0">
      <Button
        className="w-full"
        color="primary"
        variant="flat"
        isDisabled={invalid || pending || saving}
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
          Select at most {MAX_SCHEDULE_SECTIONS} sections from the plan&apos;s
          semester.
        </p>
      ) : null}
      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        isDismissable={!saving}
        isKeyboardDismissDisabled={saving}
        hideCloseButton={saving}
        scrollBehavior="inside"
        size="5xl"
      >
        <ModalContent>
          <ModalHeader>Schedule alternatives</ModalHeader>
          <ModalBody>
            {pending ? <Spinner label="Finding schedules…" /> : null}
            {failed ? (
              <p role="alert" className="text-sm text-danger">
                Unable to generate schedules. Please try again.
              </p>
            ) : null}
            {results && !pending ? (
              <>
                <p className="text-sm text-default-500" role="status">
                  {count
                    ? `Schedule ${index + 1} of ${count}`
                    : results.searchLimitReached
                      ? "Search limit reached. Try selecting fewer courses."
                      : results.unavailableLinkedSection
                        ? `No compatible linked sections found for ${results.unavailableLinkedSection.subject} ${results.unavailableLinkedSection.courseNumber}.`
                        : "No conflict-free schedules found. Try removing a course."}
                </p>
                {!count &&
                !results.searchLimitReached &&
                results.conflictingSections ? (
                  <p className="text-xs text-default-500">
                    Conflicting courses:{" "}
                    {results.conflictingSections
                      .map(
                        ({ subject, courseNumber, scheduleTypeDescription }) =>
                          `${subject} ${courseNumber} (${scheduleTypeDescription})`
                      )
                      .join(" and ")}
                  </p>
                ) : null}
                {count > 0 &&
                (results.searchLimitReached || results.resultLimitReached) ? (
                  <p className="text-xs text-default-500">
                    The search was limited; additional alternatives may exist.
                  </p>
                ) : null}
                {schedule ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="flat"
                        isDisabled={index === 0 || saving || showSaveForm}
                        onPress={() => setIndex((value) => Math.max(0, value - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="flat"
                        isDisabled={index >= count - 1 || saving || showSaveForm}
                        onPress={() => setIndex((value) => Math.min(count - 1, value + 1))}
                      >
                        Next
                      </Button>
                      {!showSaveForm ? (
                        <Button color="primary" variant="flat" onPress={openSaveForm}>
                          Save as new plan
                        </Button>
                      ) : null}
                    </div>
                    {showSaveForm ? (
                      <>
                        <Input
                          label="New plan name"
                          maxLength={100}
                          value={name}
                          isDisabled={saving}
                          onValueChange={setName}
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="flat"
                            isDisabled={saving}
                            onPress={() => setShowSaveForm(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            color="primary"
                            isDisabled={!name.trim() || saving}
                            isLoading={saving}
                            onPress={save}
                          >
                            Save plan
                          </Button>
                        </div>
                        {saveFailed ? (
                          <p role="alert" className="text-sm text-danger">
                            Could not save the schedule. Check your plan limit and
                            try again, or regenerate the alternatives.
                          </p>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                ) : null}
                {schedule ? (
                  <>
                    {schedule.length > results.selectedGroupCount ? (
                      <p className="text-xs text-default-500">
                        Includes required linked sections.
                      </p>
                    ) : null}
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
                    Check seat availability and any unset meeting times before
                    registering. Your plan has not changed.
                  </p>
                ) : null}

              </>
            ) : null}
          </ModalBody>

        </ModalContent>
      </Modal>
    </div>
  );
}
