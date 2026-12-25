"use client";

import {
  Button,
  Card,
  CardHeader,
  Chip,
  Divider,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectItem,
  Tooltip,
} from "@heroui/react";
import AddIcon from "@mui/icons-material/Add";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import HighlightOffIcon from "@mui/icons-material/HighlightOff";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import SaveIcon from "@mui/icons-material/Save";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import { signIn } from "next-auth/react";
import { useRef, useState, type RefObject } from "react";
import { useDebouncedCallback } from "use-debounce";

import ScheduleAlternatives from "@/components/ScheduleAlternatives";
import { generateColorFromName } from "@/components/primitives";
import type { Planner } from "@/components/wrappers/CoursePlanContext";
import type { CourseCardData } from "@/lib/courses";
import { decodeHtml } from "@/lib/format";

function PlannedCourse({
  course,
  highlightTerm,
  onHighlight,
  onRemove,
}: {
  course: CourseCardData;
  highlightTerm: boolean;
  onHighlight?: (courseReferenceNumber: string | null) => void;
  onRemove: () => void;
}) {
  const title = decodeHtml(course.courseTitle);

  return (
    <div
      onMouseEnter={() => onHighlight?.(course.courseReferenceNumber)}
      onMouseLeave={() => onHighlight?.(null)}
      onFocusCapture={() => onHighlight?.(course.courseReferenceNumber)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onHighlight?.(null);
        }
      }}
    >
      <Card
        aria-label={title}
        className="min-h-16 max-h-16 rounded-sm bg-light_foreground drop-shadow-lg duration-500 ease-in-out hover:transition-all md:hover:translate-y-0.5 md:hover:drop-shadow-none"
        shadow="sm"
      >
        <div
          className={`absolute left-0 top-0 h-full w-2 rounded-full ${generateColorFromName(course.subject)}`}
        />
        <CardHeader className="justify-between">
          <div className="ml-2 truncate lg:text-base">
            {course.subject} {course.courseNumber} -{" "}
            <span className={highlightTerm ? "font-bold text-red-500" : ""}>
              {course.year[0] + course.year.slice(3)}
            </span>
            <div className="text-tiny">{title}</div>
          </div>
          <Button
            isIconOnly
            aria-label={`Remove ${title} from plan`}
            size="sm"
            startContent={<HighlightOffIcon />}
            onPress={onRemove}
          />
        </CardHeader>
      </Card>
    </div>
  );
}

function SignInPrompt() {
  return (
    <div className="mt-5 h-auto min-h-80 w-full lg:mt-0 lg:h-[83vh]">
      <div className="grid h-full place-items-center px-6 text-center">
        <div className="max-w-xs">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
            <SchoolRoundedIcon fontSize="large" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-primary">
            Plan builder
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Save your schedule
          </h2>
          <p className="mt-2 text-sm leading-6 text-default-500">
            Sign in with your free SCCS account to create plans and keep your
            courses organized.
          </p>
          <Button
            className="mt-5 bg-[#f46523] font-semibold text-white dark:bg-orange-400 dark:text-slate-950"
            startContent={<LoginRoundedIcon fontSize="small" />}
            onPress={() => signIn("keycloak", { callbackUrl: "/" })}
          >
            Get started
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function CreatePlan({
  planner,
  newPlanInput,
  onHighlightCourse,
}: {
  planner: Planner;
  newPlanInput: RefObject<HTMLInputElement | null>;
  /** Called as courses are hovered or focused; omit it when nothing shows the highlight. */
  onHighlightCourse?: (courseReferenceNumber: string | null) => void;
}) {
  const { plans, selected } = planner;
  const header = useRef<HTMLDivElement>(null);
  const [newName, setNewName] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  // The plan name being typed while renaming; null when not renaming.
  const [draftName, setDraftName] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const saveName = useDebouncedCallback(planner.rename, 500, {
    flushOnExit: true,
  });
  const courses = selected?.courses ?? [];
  const mixedTerms = new Set(courses.map(({ year }) => year)).size > 1;

  function create() {
    const name = newName.trim();
    setNameMissing(!name);
    if (!name) return;
    planner.create(name);
    setNewName("");
  }

  function rename(name: string) {
    setDraftName(name);
    if (selected && name.trim()) saveName(selected.id, name.trim());
  }

  function toggleScroll() {
    if (scrolled) window.scrollTo({ top: 0, behavior: "smooth" });
    else
      header.current?.scrollIntoView({ behavior: "smooth", inline: "start" });
    setScrolled(!scrolled);
  }

  return (
    <>
      <Button
        className="fixed bottom-5 right-5 z-20 h-12 w-12 rounded-full shadow-md md:hidden"
        color="secondary"
        isIconOnly
        aria-label={scrolled ? "Back to top" : "Jump to your plan"}
        onPress={toggleScroll}
      >
        <ExpandLessIcon
          className={`transition-transform ${scrolled ? "rotate-0" : "rotate-180"}`}
        />
      </Button>

      {!planner.signedIn ? (
        <SignInPrompt />
      ) : (
        <div className="mt-5 h-auto w-full lg:mt-0 lg:h-[83vh] lg:min-h-0">
          <div className="flex h-full min-h-0 flex-col gap-4 px-1 py-2">
            <div className="shrink-0" ref={header}>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
                Plan builder
              </p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  Your schedule
                </h2>
                <Chip size="sm" variant="flat">
                  {courses.length} {courses.length === 1 ? "course" : "courses"}
                </Chip>
              </div>
            </div>

            <section className="shrink-0 rounded-xl border border-default-200 bg-default-50/60 p-3">
              <h3 className="text-xs font-bold text-default-500">
                Create a plan
              </h3>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  ref={newPlanInput}
                  isRequired
                  aria-label="New plan name"
                  classNames={{ inputWrapper: "bg-content1 shadow-none" }}
                  placeholder="Name your plan"
                  size="sm"
                  value={newName}
                  onValueChange={setNewName}
                />
                <Button
                  isIconOnly
                  aria-label="Create new plan"
                  color="primary"
                  size="sm"
                  startContent={<AddIcon />}
                  onPress={create}
                />
              </div>
              {nameMissing ? (
                <p className="mt-2 text-xs font-medium text-danger">
                  A name is required to create a course plan.
                </p>
              ) : null}
            </section>

            <Divider className="shrink-0" />

            <section className="shrink-0">
              <h3 className="text-xs font-bold text-default-500">
                {draftName === null ? "Current plan" : "Rename current plan"}
              </h3>
              <div className="mt-2 flex items-center gap-2">
                {draftName === null ? (
                  <Select
                    className="min-w-0 flex-1"
                    classNames={{
                      trigger:
                        "border border-default-200 bg-default-50 shadow-none",
                    }}
                    disallowEmptySelection
                    items={plans}
                    label="Current plan"
                    selectedKeys={selected ? [String(selected.id)] : []}
                    selectionMode="single"
                    size="sm"
                    onChange={(event) =>
                      event.target.value &&
                      planner.select(Number(event.target.value))
                    }
                  >
                    {(plan) => (
                      <SelectItem key={plan.id}>{plan.name}</SelectItem>
                    )}
                  </Select>
                ) : (
                  <Input
                    isRequired
                    className="min-w-0 flex-1"
                    label="Plan name"
                    size="sm"
                    value={draftName}
                    onValueChange={rename}
                  />
                )}

                <Tooltip content="Duplicate plan" showArrow>
                  <Button
                    isIconOnly
                    aria-label="Duplicate the current plan"
                    isDisabled={!selected}
                    size="sm"
                    startContent={<ContentCopyIcon fontSize="small" />}
                    variant="flat"
                    onPress={() => selected && planner.duplicate(selected)}
                  />
                </Tooltip>

                <Tooltip content="Delete plan">
                  <Popover
                    color="foreground"
                    isOpen={confirmDelete}
                    placement="bottom"
                    showArrow
                    onOpenChange={setConfirmDelete}
                  >
                    <PopoverTrigger>
                      <Button
                        isIconOnly
                        aria-label="Delete the current plan"
                        color="danger"
                        isDisabled={!selected}
                        size="sm"
                        startContent={<DeleteIcon fontSize="small" />}
                        variant="light"
                      />
                    </PopoverTrigger>
                    <PopoverContent aria-label="Delete plan">
                      <div className="flex flex-col gap-2 px-1 py-2">
                        <p className="text-small font-bold">
                          Delete this plan?
                        </p>
                        <Button
                          color="danger"
                          size="sm"
                          onPress={() => {
                            if (selected) planner.remove(selected.id);
                            setConfirmDelete(false);
                          }}
                        >
                          Delete plan
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </Tooltip>

                {draftName === null ? (
                  <Tooltip content="Rename plan" showArrow>
                    <Button
                      isIconOnly
                      aria-label="Rename current plan"
                      isDisabled={!selected}
                      size="sm"
                      startContent={<EditIcon fontSize="small" />}
                      variant="flat"
                      onPress={() => setDraftName(selected?.name ?? "")}
                    />
                  </Tooltip>
                ) : (
                  <Button
                    isIconOnly
                    aria-label="Finish renaming plan"
                    color="success"
                    size="sm"
                    startContent={<SaveIcon fontSize="small" />}
                    variant="flat"
                    onPress={() => {
                      saveName.flush();
                      setDraftName(null);
                    }}
                  />
                )}
              </div>
            </section>

            {selected ? (
              <ScheduleAlternatives
                key={`${selected.id}:${selected.year}:${courses.map(({ id }) => id).join(",")}`}
                plan={selected}
              />
            ) : null}

            {mixedTerms ? (
              <div className="shrink-0 rounded-lg bg-danger-50 px-3 py-2 text-center text-xs font-semibold text-danger-600 dark:bg-danger-50/10">
                Different semesters detected
              </div>
            ) : null}

            <div className="flex min-h-0 flex-1 flex-col">
              <h3 className="mb-2 shrink-0 text-xs font-bold uppercase tracking-[0.1em] text-default-500">
                Planned courses
              </h3>
              <div
                aria-label="List of courses in plan"
                className="flex min-h-36 flex-1 flex-col gap-3 overflow-y-scroll pr-1 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent"
              >
                {courses.length > 0 ? (
                  courses.map((course) => (
                    <PlannedCourse
                      key={course.id}
                      course={course}
                      highlightTerm={mixedTerms}
                      onHighlight={onHighlightCourse}
                      onRemove={() =>
                        selected && planner.removeCourse(selected.id, course.id)
                      }
                    />
                  ))
                ) : (
                  <div className="grid min-h-32 place-items-center rounded-xl border border-dashed border-default-300 px-4 text-center text-sm text-default-500">
                    Add a course from the results to begin building this plan.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
