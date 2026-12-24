"use client";

import { addToast } from "@heroui/react";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import {
  startTransition,
  useOptimistic,
  useRef,
  useState,
  type RefObject,
} from "react";

import * as actions from "@/actions/plans";
import CreatePlan from "@/components/CreatePlan";
import { announceCourseAdded } from "@/lib/courseAddedEvent";
import type {
  CourseCardData,
  CourseFilters,
  CoursePage,
  PlanData,
} from "@/lib/courses";

// Each page shows only one of these, so it should only download that one.
const Calendar = dynamic(() => import("@/components/Calendar"));
const FullCourseList = dynamic(() => import("@/components/FullCourseList"));

/** Plan state shared by the sidebar, course list and calendar: optimistic on top of the server's `getPlans()`. */
function usePlanner(
  serverPlans: PlanData[],
  serverSelected: PlanData | null,
  newPlanInput: RefObject<HTMLInputElement | null>,
  term?: string
) {
  const signedIn = useSession().status === "authenticated";
  const [highlightedCourseReferenceNumber, setHighlightedCourseReferenceNumber] =
    useState<string | null>(null);
  const [plans, updatePlans] = useOptimistic(
    serverPlans,
    (current, update: (plans: PlanData[]) => PlanData[]) => update(current)
  );
  const [selectedId, setSelectedId] = useOptimistic(serverSelected?.id);
  const selected = plans.find(({ id }) => id === selectedId) ?? null;

  /** Shows `optimistic` at once; the action's response carries the refreshed page, and the overlay drops either way. */
  const run = (
    write: () => Promise<unknown>,
    failure: string,
    optimistic?: () => void
  ) =>
    startTransition(async () => {
      optimistic?.();
      try {
        await write();
      } catch {
        addToast({ title: failure, color: "danger" });
      }
    });

  const patch = (
    planId: number,
    change: (plan: PlanData) => Partial<PlanData>
  ) =>
    updatePlans((current) =>
      current.map((plan) =>
        plan.id === planId ? { ...plan, ...change(plan) } : plan
      )
    );

  // Stands in for a plan the server hasn't created yet.
  const draft = (plan: Omit<PlanData, "id">) => () => {
    updatePlans((current) => [...current, { ...plan, id: 0 }]);
    setSelectedId(0);
  };

  return {
    plans,
    selected,
    signedIn,
    highlightedCourseReferenceNumber,
    highlightCourse: setHighlightedCourseReferenceNumber,
    select: (planId: number) =>
      run(
        () => actions.selectPlan(planId),
        "Couldn't switch plans.",
        () => setSelectedId(planId)
      ),
    create: (name: string) =>
      run(
        () => actions.createPlan(name, term),
        "Couldn't create the plan.",
        draft({ name, year: term ?? "", courses: [] })
      ),
    duplicate: ({ id, name, ...plan }: PlanData) =>
      run(
        () => actions.duplicatePlan(id),
        "Couldn't duplicate the plan.",
        draft({ ...plan, name: `${name} (Copy)` })
      ),
    rename: (planId: number, name: string) =>
      run(
        () => actions.renamePlan(planId, name),
        "Couldn't rename the plan.",
        () => patch(planId, () => ({ name }))
      ),
    remove: (planId: number) =>
      run(
        () => actions.deletePlan(planId),
        "Couldn't delete the plan.",
        () => {
          updatePlans((current) => current.filter(({ id }) => id !== planId));
          // Matches the server, which falls back to the first remaining plan.
          setSelectedId(plans.find(({ id }) => id !== planId)?.id);
        }
      ),
    addCourse(course: CourseCardData) {
      if (!selected) {
        addToast({
          title: signedIn
            ? "Create a plan to start adding courses."
            : "Sign in to add courses to a plan.",
        });
        newPlanInput.current?.focus();
        return;
      }
      run(
        async () => {
          await actions.addCourse(selected.id, course.id);
          announceCourseAdded();
        },
        "Couldn't add the course.",
        () =>
          patch(selected.id, ({ courses }) => ({
            courses: [...courses, course],
          }))
      );
    },
    removeCourse: (planId: number, courseId: number) =>
      run(
        () => actions.removeCourse(planId, courseId),
        "Couldn't remove the course.",
        () =>
          patch(planId, ({ courses }) => ({
            courses: courses.filter(({ id }) => id !== courseId),
          }))
      ),
  };
}

export type Planner = ReturnType<typeof usePlanner>;

export default function CoursePlanContext({
  plans,
  selected,
  results,
}: {
  plans: PlanData[];
  selected: PlanData | null;
  /** Course search results; without them the calendar is shown instead. */
  results?: { page: CoursePage; filters: Required<CourseFilters> };
}) {
  const newPlanInput = useRef<HTMLInputElement>(null);
  const planner = usePlanner(
    plans,
    selected,
    newPlanInput,
    results?.filters.term
  );

  return (
    <>
      {results ? (
        <FullCourseList
          key={JSON.stringify(results.filters)}
          {...results}
          planner={planner}
        />
      ) : (
        <Calendar
          courses={planner.selected?.courses ?? []}
          highlightedCourseReferenceNumber={
            planner.highlightedCourseReferenceNumber
          }
          planId={planner.selected?.id}
        />
      )}
      <div className="col-span-12 min-h-0 lg:col-span-3">
        <CreatePlan
          planner={planner}
          newPlanInput={newPlanInput}
          // Only the calendar highlights; here it would re-render every loaded card.
          onHighlightCourse={results ? undefined : planner.highlightCourse}
        />
      </div>
    </>
  );
}
