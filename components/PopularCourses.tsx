"use client";

import {
  addToast,
  Button,
  ButtonGroup,
  Card,
  CardBody,
  CircularProgress,
  Select,
  SelectItem,
  useDisclosure,
} from "@heroui/react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  type ChartOptions,
  LinearScale,
  Tooltip,
} from "chart.js";
import { useState, useTransition } from "react";
import { Bar } from "react-chartjs-2";

import { getPopularCourses } from "@/actions/courses";
import CourseDetailsModal from "@/components/CourseDetailsModal";
import { decodeHtml, termLabel } from "@/lib/format";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

type Course = Awaited<ReturnType<typeof getPopularCourses>>[number];

const COUNTS = [5, 10, 20];
const tickFont = { size: 11, weight: 600 };
// Course titles don't fit beside the bars on phones.
const isMobile =
  typeof navigator !== "undefined" &&
  /Android|Mobile|iPod|Windows Phone/i.test(navigator.userAgent);

export default function PopularCourses({
  terms,
  initialCourses,
}: {
  terms: string[];
  initialCourses: Course[];
}) {
  const [term, setTerm] = useState(terms[0] ?? "");
  const [count, setCount] = useState(COUNTS[0]);
  const [courses, setCourses] = useState(initialCourses);
  const [selected, setSelected] = useState<Course | null>(null);
  const [isPending, startTransition] = useTransition();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const shown = courses.slice(0, count);

  function selectTerm(next: string) {
    setTerm(next);
    startTransition(async () => {
      try {
        setCourses(await getPopularCourses(next, 20));
      } catch {
        // Keep the chart and the chosen semester in step.
        setTerm(term);
        addToast({ title: "Couldn't load that semester.", color: "danger" });
      }
    });
  }

  function openCourse(course: Course) {
    setSelected(course);
    onOpen();
  }

  const options: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: "y",
    onClick: (_event, [bar]) => {
      if (bar) openCourse(shown[bar.index]);
    },
    onHover: ({ native }, elements) => {
      if (native?.target instanceof HTMLElement)
        native.target.style.cursor = elements.length ? "pointer" : "default";
    },
    scales: {
      x: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: "rgba(148, 163, 184, 0.16)" },
        ticks: { color: "#94a3b8", precision: 0, font: tickFont },
      },
      y: {
        border: { display: false },
        grid: { display: false },
        ticks: {
          display: !isMobile,
          color: "#64748b",
          font: tickFont,
          padding: 8,
        },
      },
    },
    plugins: {
      tooltip: {
        backgroundColor: "#0f172a",
        titleColor: "#f8fafc",
        bodyColor: "#e2e8f0",
        displayColors: false,
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: ({ parsed }) =>
            `${parsed.x} ${parsed.x === 1 ? "plan" : "plans"}`,
        },
      },
    },
  };

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-4 pb-6 pt-2 lg:h-[80vh] lg:min-h-0 lg:px-0 lg:pb-0">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Planner insights
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Most planned courses
          </h1>
          <p className="mt-1 text-sm text-default-500">
            See which courses students are adding to their schedules most often.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Select
            isRequired
            disallowEmptySelection
            selectedKeys={[term]}
            className="w-full sm:w-56"
            classNames={{
              trigger:
                "border border-default-200 bg-content1 shadow-sm hover:bg-default-100",
            }}
            label="Semester"
            onChange={(event) => selectTerm(event.target.value)}
          >
            {terms.map((option) => (
              <SelectItem key={option}>{termLabel(option)}</SelectItem>
            ))}
          </Select>

          <div>
            <div className="mb-1.5 text-xs font-semibold text-default-500">
              Courses shown
            </div>
            <ButtonGroup
              className="rounded-xl border border-default-200 bg-content1 p-1 shadow-sm"
              size="sm"
            >
              {COUNTS.map((option) => (
                <Button
                  key={option}
                  className="min-w-12 font-semibold"
                  color={count === option ? "primary" : "default"}
                  variant={count === option ? "solid" : "light"}
                  onPress={() => setCount(option)}
                >
                  {option}
                </Button>
              ))}
            </ButtonGroup>
          </div>
        </div>
      </header>

      {isPending ? (
        <Card className="grid min-h-[420px] flex-1 place-items-center border border-default-200 bg-content1/80 shadow-sm">
          <CircularProgress
            label="Fetching statistics"
            aria-label="Loading statistics"
            color="primary"
            size="lg"
          />
        </Card>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <Card className="min-h-[420px] border border-default-200 bg-content1/80 shadow-sm lg:min-h-0">
            <CardBody className="flex min-h-0 flex-col gap-1 p-4 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Course popularity
                  </h2>
                  <p className="text-xs text-default-500">
                    {term ? termLabel(term) : "Current semester"}
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  Top {count}
                </span>
              </div>

              <div className="mt-3 min-h-[340px] flex-1">
                <Bar
                  aria-label="Bar chart of the courses in the most plans"
                  options={options}
                  data={{
                    labels: shown.map((course) =>
                      decodeHtml(course.courseTitle)
                    ),
                    datasets: [
                      {
                        label: "Plans",
                        data: shown.map((course) => course._count.CoursePlan),
                        backgroundColor: "rgba(244, 101, 35, 0.82)",
                        hoverBackgroundColor: "rgba(244, 101, 35, 1)",
                        borderRadius: 7,
                        borderSkipped: false,
                        maxBarThickness: 26,
                      },
                    ],
                  }}
                />
              </div>
            </CardBody>
          </Card>

          <Card className="border border-default-200 bg-content1/80 shadow-sm lg:min-h-0">
            <CardBody className="flex min-h-0 flex-col p-0">
              <div className="border-b border-default-200 px-5 py-4">
                <h2 className="text-base font-bold text-foreground">
                  Rankings
                </h2>
                <p className="text-xs text-default-500">
                  Plans created by students
                </p>
              </div>

              <div className="min-h-0 flex-1 divide-y divide-default-100 overflow-y-auto px-2 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent">
                {shown.map((course, index) => (
                  <button
                    type="button"
                    className="group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-default-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    key={course.id}
                    onClick={() => openCourse(course)}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-default-100 text-xs font-bold text-default-500 group-hover:bg-primary/10 group-hover:text-primary">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {decodeHtml(course.courseTitle)}
                    </span>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                      {course._count.CoursePlan}
                    </span>
                  </button>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      <CourseDetailsModal
        course={selected}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
      />
    </div>
  );
}
