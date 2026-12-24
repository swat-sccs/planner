"use client";

import {
  Avatar,
  Button,
  Card,
  CardBody,
  Chip,
  Divider,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
} from "@heroui/react";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import NextLink from "next/link";
import { useEffect, useState } from "react";

import {
  getProfCourses,
  getProfRatings,
  type searchProfs,
} from "@/actions/ratings";
import { decodeHtml } from "@/lib/format";
import { ratingColor } from "@/lib/ratings";

export type Prof = Awaited<ReturnType<typeof searchProfs>>[number];

type Details = {
  ratings: Awaited<ReturnType<typeof getProfRatings>>;
  courses: Awaited<ReturnType<typeof getProfCourses>>;
};

const mean = (values: number[]) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;

export default function ProfessorDetailsModal({
  prof,
  isOpen,
  onOpenChange,
}: {
  prof: Prof;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const [details, setDetails] = useState<Details | "error">();

  useEffect(() => {
    if (!isOpen) return;
    Promise.all([getProfRatings(prof.uid), getProfCourses(prof.id)])
      .then(([ratings, courses]) => setDetails({ ratings, courses }))
      .catch(() => setDetails("error"));
  }, [isOpen, prof.uid, prof.id]);

  const loaded = typeof details === "object";
  const { ratings, courses }: Details = loaded
    ? details
    : { ratings: [], courses: [] };
  const courseCodes = [
    ...new Set(courses.map((c) => `${c.subject} ${c.courseNumber}`)),
  ];
  const difficulty = mean(ratings.flatMap((r) => r.difficulty ?? []));
  const takeAgain = mean(
    ratings.flatMap((r) => (r.takeAgain === null ? [] : Number(r.takeAgain)))
  );
  const displayName = decodeHtml(prof.displayName);
  const stats = [
    {
      label: "Overall rating",
      value: (
        <>
          <StarRoundedIcon className="text-warning" fontSize="small" />
          {prof.avgRating?.toFixed(1) ?? "—"}
        </>
      ),
    },
    { label: "Difficulty", value: difficulty?.toFixed(1) ?? "—" },
    {
      label: "Would take again",
      value: takeAgain === null ? "—" : `${Math.round(takeAgain * 100)}%`,
    },
    { label: "Student ratings", value: prof.numRatings },
  ];

  return (
    <Modal
      classNames={{
        // Keep the layout viewport stable while a pinch changes visualViewport.
        wrapper: "!h-[100dvh]",
      }}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="center"
      scrollBehavior="inside"
      size="3xl"
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader className="flex items-center gap-4 border-b border-default-200 px-6 py-5">
              <Avatar
                className="shrink-0 bg-primary/10 text-primary"
                classNames={{ name: "text-lg font-bold" }}
                name={displayName}
                size="lg"
                showFallback
              />
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold tracking-tight">
                  {displayName}
                </h2>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {prof.courses.map(({ subject }) => (
                    <Chip key={subject} size="sm" variant="flat">
                      {subject}
                    </Chip>
                  ))}
                </div>
              </div>
            </ModalHeader>

            <ModalBody className="gap-5 px-6 py-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.map(({ label, value }) => (
                  <Card
                    key={label}
                    className="border border-default-200 shadow-none"
                  >
                    <CardBody className="gap-1 p-3">
                      <span className="text-xs font-semibold text-default-500">
                        {label}
                      </span>
                      <span className="flex items-center gap-1 text-xl font-bold">
                        {value}
                      </span>
                    </CardBody>
                  </Card>
                ))}
              </div>

              {courseCodes.length > 0 ? (
                <div>
                  <h3 className="text-sm font-bold">Courses taught</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {courseCodes.map((code) => (
                      <Chip key={code} size="sm" variant="bordered">
                        {code}
                      </Chip>
                    ))}
                  </div>
                </div>
              ) : null}

              <Divider />

              <div>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-sm font-bold">Student reviews</h3>
                  {loaded ? (
                    <span className="text-xs text-default-500">
                      {ratings.length}{" "}
                      {ratings.length === 1 ? "review" : "reviews"}
                    </span>
                  ) : null}
                </div>

                {!details ? (
                  <div className="grid min-h-40 place-items-center">
                    <Spinner label="Loading reviews" />
                  </div>
                ) : ratings.length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {ratings.map((rating) => (
                      <Card
                        className="border border-default-200 bg-default-50 shadow-none"
                        key={rating.id}
                      >
                        <CardBody className="gap-3 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="font-bold">
                                {rating.courseSubject} {rating.courseNumber}
                              </div>
                              <div className="text-xs text-default-500">
                                {rating.termTaken} {rating.yearTaken}
                                {rating.grade ? ` · Grade ${rating.grade}` : ""}
                              </div>
                            </div>
                            <Chip
                              color={ratingColor(rating.overallRating)}
                              size="sm"
                              startContent={
                                <StarRoundedIcon
                                  className="ml-0.5"
                                  fontSize="small"
                                />
                              }
                              variant="flat"
                            >
                              {rating.overallRating ?? "—"}
                            </Chip>
                          </div>
                          <p className="whitespace-pre-line break-words text-sm leading-6 text-default-600">
                            {rating.review || "No written review provided."}
                          </p>
                          <div className="text-xs font-medium text-default-500">
                            Difficulty: {rating.difficulty ?? "—"}/5
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="mt-3 border border-dashed border-default-300 shadow-none">
                    <CardBody className="py-8 text-center text-sm text-default-500">
                      {details === "error"
                        ? "Reviews could not be loaded. Please try again."
                        : "No student reviews are available yet."}
                    </CardBody>
                  </Card>
                )}
              </div>
            </ModalBody>

            <ModalFooter className="border-t border-default-200 px-6 py-4">
              <Button variant="light" onPress={onClose}>
                Close
              </Button>
              <Button
                as={NextLink}
                className="bg-[#f46523] font-semibold text-white dark:bg-orange-400 dark:text-slate-950"
                href={`/rating?prof=${prof.id}`}
                startContent={<RateReviewRoundedIcon fontSize="small" />}
              >
                Rate this professor
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
