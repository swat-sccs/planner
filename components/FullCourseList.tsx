"use client";

import {
  Button,
  type ButtonProps,
  Card,
  CardBody,
  Chip,
  Skeleton,
  addToast,
  useDisclosure,
} from "@heroui/react";
import ClearAllRoundedIcon from "@mui/icons-material/ClearAllRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import SearchOffRoundedIcon from "@mui/icons-material/SearchOffRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import { useRef, useState, useTransition } from "react";
import { useInView } from "react-intersection-observer";

import { getCourses } from "@/actions/courses";
import CourseCard from "@/components/CourseCard";
import CourseDetailsModal from "@/components/CourseDetailsModal";
import { clearFilters, useFilterParams } from "@/components/Filters";
import type { Planner } from "@/components/wrappers/CoursePlanContext";
import type { CourseCardData, CourseFilters, CoursePage } from "@/lib/courses";
import { termLabel } from "@/lib/format";
import { findTimeConflict } from "@/lib/schedule";

function ClearFiltersButton(props: ButtonProps) {
  const { update } = useFilterParams();

  return (
    <Button
      startContent={<ClearAllRoundedIcon fontSize="small" />}
      onPress={() => update(clearFilters)}
      {...props}
    >
      Clear filters
    </Button>
  );
}

/** Infinite-scrolling search results; keyed on the filters, so it only resets when they change. */
export default function FullCourseList({
  page,
  filters,
  planner,
}: {
  page: CoursePage;
  filters: Required<CourseFilters>;
  planner: Planner;
}) {
  const [courses, setCourses] = useState(page.courses);
  const [cursor, setCursor] = useState(page.nextCursor);
  const [loading, startLoading] = useTransition();
  const [active, setActive] = useState<CourseCardData | null>(null);
  const resultsPanel = useRef<HTMLDivElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const modal = useDisclosure();
  const { ref } = useInView({
    rootMargin: "240px",
    onChange: (inView) => inView && loadMore(),
  });

  const total = page.total ?? courses.length;
  const planned = planner.selected?.courses ?? [];
  const added = new Set(planned.map(({ id }) => id));
  const { query, term, days, times, startsAfter, distributions, professors } = filters;
  const activeFilters = days.length + times.length + Number(Boolean(startsAfter)) + distributions.length + professors.length;

  function loadMore() {
    if (!cursor || loading) return;
    startLoading(async () => {
      try {
        const next = await getCourses(filters, cursor);
        startLoading(() => {
          // Relevance-ordered pages can overlap, so de-duplicate by id.
          setCourses((current) => [
            ...new Map(
              [...current, ...next.courses].map((course) => [course.id, course])
            ).values(),
          ]);
          setCursor(next.nextCursor);
        });
      } catch {
        addToast({ title: "Couldn't load more courses.", color: "danger" });
      }
    });
  }

  function openDetails(course: CourseCardData) {
    setActive(course);
    modal.onOpen();
  }

  return (
    <div className="relative col-span-12 min-h-0 lg:col-span-7">
      <div
        ref={resultsPanel}
        className="h-[60vh] overflow-x-clip overflow-y-scroll scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent lg:h-[88vh]"
        onScroll={(event) => setShowBackToTop(event.currentTarget.scrollTop > 400)}
      >
        <div className="flex min-h-full flex-col gap-3 pr-1">
          <div className="sticky top-0 z-20 flex flex-col gap-3 rounded-xl border border-default-200 bg-background/95 px-4 py-3 shadow-sm backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 ref={resultsHeading} tabIndex={-1} className="text-base font-bold text-foreground">
                  Course results
                </h1>
                <Chip size="sm" variant="flat">
                  {total.toLocaleString()} {total === 1 ? "course" : "courses"}
                </Chip>
              </div>
              <p className="mt-0.5 truncate text-xs text-default-500">
                {query
                  ? `Results for “${query}”`
                  : term
                    ? `Browsing ${termLabel(term)}`
                    : "Browse the current course catalog"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Chip
                size="sm"
                startContent={
                  <TuneRoundedIcon className="ml-0.5" fontSize="small" />
                }
                variant={activeFilters > 0 ? "flat" : "bordered"}
              >
                {activeFilters} active
              </Chip>
              {activeFilters > 0 ? (
                <ClearFiltersButton size="sm" variant="light" />
              ) : null}
            </div>
          </div>

          {courses.length > 0 ? (
            <div className="flex flex-col gap-3">
              {courses.map((course) => (
                <CourseCard
                  key={course.id}
                  added={added.has(course.id)}
                  conflict={
                    added.has(course.id)
                      ? undefined
                      : findTimeConflict(course, planned)
                  }
                  course={course}
                  onAdd={planner.addCourse}
                  onOpen={openDetails}
                />
              ))}
            </div>
          ) : (
            <Card className="border border-default-200 bg-content1/80 shadow-sm">
              <CardBody className="grid min-h-64 place-items-center px-6 text-center">
                <div className="max-w-md">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                    <SearchOffRoundedIcon />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-foreground">
                    No courses found
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-default-500">
                    Try a broader search or clear a few filters to see more of
                    the catalog.
                  </p>
                  {activeFilters > 0 ? (
                    <ClearFiltersButton
                      className="mt-4"
                      color="primary"
                      variant="flat"
                    />
                  ) : null}
                </div>
              </CardBody>
            </Card>
          )}

          {cursor ? (
            <div ref={ref} className="grid gap-3 py-1">
              <Skeleton className="h-28 w-full rounded-xl" />
              {loading ? <Skeleton className="h-28 w-full rounded-xl" /> : null}
            </div>
          ) : courses.length > 0 ? (
            <div className="py-4 text-center text-xs font-semibold text-default-400">
              You have reached the end of the catalog.
            </div>
          ) : null}
        </div>
      </div>

      {showBackToTop ? (
        <Button
          isIconOnly
          aria-label="Back to top of course results"
          className="absolute bottom-5 right-5 z-30 rounded-full border-2 border-white shadow-lg"
          style={{ backgroundColor: "#f46523", color: "#171717" }}
          onPress={() => {
            resultsHeading.current?.focus({ preventScroll: true });
            resultsPanel.current?.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            });
          }}
        >
          <ArrowUpwardRoundedIcon />
        </Button>
      ) : null}

      <CourseDetailsModal
        course={active}
        isOpen={modal.isOpen}
        onOpenChange={modal.onOpenChange}
      />
    </div>
  );
}
