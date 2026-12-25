"use client";

import {
  Alert,
  Autocomplete,
  AutocompleteItem,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  Divider,
  Link,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Textarea,
  useDisclosure,
} from "@heroui/react";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import Class from "@mui/icons-material/Class";
import Person from "@mui/icons-material/Person";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import { useState, useTransition } from "react";

import {
  getProfCourses,
  type getRatableProfs,
  submitRating,
} from "@/actions/ratings";
import {
  DIFFICULTY_LABELS,
  emptyDraft,
  RATING_LABELS,
  StarInput,
  useRatingDraft,
} from "@/components/RatingFields";
import LinkButton from "@/components/LinkButton";
import { decodeHtml, termLabel } from "@/lib/format";
import { GRADES } from "@/lib/ratings";

type Courses = Awaited<ReturnType<typeof getProfCourses>>;

const checkboxClasses = {
  base: "m-0 max-w-none rounded-xl border border-default-200 p-3",
  label: "w-full",
};
const submitClass =
  "bg-[#f46523] font-semibold text-white dark:bg-orange-400 dark:text-slate-950";

export default function RatingForm({
  profs,
  terms,
  initialProf,
  initialCourses,
}: {
  profs: Awaited<ReturnType<typeof getRatableProfs>>;
  terms: string[];
  initialProf?: number;
  initialCourses?: Courses;
}) {
  const [prof, setProf] = useState<string | number | null>(initialProf ?? null);
  const [course, setCourse] = useState<string | number | null>(null);
  const [courses, setCourses] = useState(initialCourses);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const { draft, showErrors, update, reset, validate, isInvalid } =
    useRatingDraft(emptyDraft);

  async function selectProf(key: string | number | null) {
    setProf(key);
    setCourse(null);
    setCourses(undefined);
    if (key !== null) setCourses(await getProfCourses(Number(key)));
  }

  function submit() {
    const data = validate();
    if (!data || !prof || !course) return;

    setError(undefined);
    startTransition(async () => {
      try {
        const result = await submitRating(Number(course), Number(prof), data);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        reset(emptyDraft);
        setProf(null);
        setCourse(null);
        setCourses(undefined);
        setSubmitted(true);
      } catch {
        setError("Your rating could not be submitted. Please try again.");
      }
    });
  }

  if (submitted) {
    return (
      <Card className="border border-default-200 bg-content1/80 shadow-sm">
        <CardBody
          aria-live="polite"
          className="grid min-h-80 place-items-center px-6 py-10 text-center"
          role="status"
        >
          <div className="max-w-md">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success">
              <CheckCircleRoundedIcon fontSize="large" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-foreground">
              Thanks, your rating was submitted
            </h2>
            <p className="mt-1 text-sm leading-6 text-default-500">
              It now counts toward the professor&apos;s rating. You can edit it
              any time from My Ratings.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <LinkButton href="/myratings" variant="flat">
                View my ratings
              </LinkButton>
              <Button className={submitClass} onPress={() => setSubmitted(false)}>
                Rate another course
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <>
      {error ? (
        <Alert
          className="shrink-0"
          color="danger"
          description={error}
          isClosable
          title="Rating not submitted"
          onClose={() => setError(undefined)}
        />
      ) : null}

      <Card className="flex min-h-0 flex-1 overflow-hidden border border-default-200 bg-content1/80 shadow-sm">
        <CardHeader className="shrink-0 border-b border-default-200 px-5 py-3 sm:px-6">
          <div>
            <h2 className="font-bold">Review details</h2>
            <p className="text-xs text-default-500">
              Ratings are anonymous to other students.
            </p>
          </div>
        </CardHeader>

        <CardBody className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto px-5 py-4 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent lg:grid-cols-2 lg:overflow-hidden lg:px-6">
          <section className="flex flex-col gap-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-default-500">
              Course information
            </h3>

            <Autocomplete
              isRequired
              label="Professor"
              clearButtonProps={{ "aria-label": "Clear professor" }}
              labelPlacement="outside"
              placeholder="Search professors"
              variant="bordered"
              startContent={<Person className="text-default-400" />}
              selectedKey={prof === null ? null : String(prof)}
              isInvalid={showErrors && !prof}
              errorMessage="Select a professor"
              onSelectionChange={selectProf}
            >
              {profs.map(({ id, displayName, avgRating }) => (
                <AutocompleteItem key={id} textValue={decodeHtml(displayName)}>
                  <div className="flex flex-col">
                    <span className="text-small font-medium">
                      {decodeHtml(displayName)}
                    </span>
                    {avgRating ? (
                      <span className="text-tiny text-default-400">
                        Current rating: {avgRating.toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                </AutocompleteItem>
              ))}
            </Autocomplete>

            <Autocomplete
              isRequired
              isDisabled={!courses}
              label="Course"
              clearButtonProps={{ "aria-label": "Clear course" }}
              labelPlacement="outside"
              placeholder={
                courses ? "Search courses" : "Select a professor first"
              }
              variant="bordered"
              startContent={<Class className="text-default-400" />}
              selectedKey={course === null ? null : String(course)}
              isInvalid={showErrors && !!prof && !course}
              errorMessage="Select a course"
              onSelectionChange={setCourse}
            >
              {(courses ?? []).map(
                ({ id, subject, courseNumber, courseTitle }) => (
                  <AutocompleteItem
                    key={id}
                    textValue={`${subject} ${courseNumber} ${decodeHtml(courseTitle)}`}
                  >
                    <div className="flex flex-col">
                      <span className="text-small font-medium">
                        {subject} {courseNumber}
                      </span>
                      <span className="text-tiny text-default-400">
                        {decodeHtml(courseTitle)}
                      </span>
                    </div>
                  </AutocompleteItem>
                )
              )}
            </Autocomplete>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                isRequired
                label="Semester taken"
                variant="bordered"
                selectedKeys={[draft.semester]}
                isInvalid={isInvalid("semester")}
                errorMessage="Select a semester"
                onChange={(event) => update({ semester: event.target.value })}
              >
                {terms.map((term) => (
                  <SelectItem key={term}>{termLabel(term)}</SelectItem>
                ))}
              </Select>

              <Select
                isRequired
                label="Grade received"
                variant="bordered"
                selectedKeys={[draft.grade]}
                isInvalid={isInvalid("grade")}
                errorMessage="Select a grade"
                onChange={(event) => update({ grade: event.target.value })}
              >
                {GRADES.map((grade) => (
                  <SelectItem key={grade}>{grade}</SelectItem>
                ))}
              </Select>
            </div>

            <Divider />

            <div className="grid gap-4 sm:grid-cols-2">
              <StarInput
                label="Overall rating"
                labels={RATING_LABELS}
                value={draft.overallRating}
                isInvalid={isInvalid("overallRating")}
                onChange={(overallRating) => update({ overallRating })}
              />
              <StarInput
                label="Course difficulty"
                labels={DIFFICULTY_LABELS}
                value={draft.difficulty}
                isInvalid={isInvalid("difficulty")}
                onChange={(difficulty) => update({ difficulty })}
              />
            </div>
          </section>

          <section className="flex min-h-0 flex-col gap-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-default-500">
              Your experience
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <Checkbox
                classNames={checkboxClasses}
                isSelected={draft.takeAgain}
                onValueChange={(takeAgain) => update({ takeAgain })}
              >
                <div className="font-semibold">Would take again</div>
                <div className="text-xs text-default-500">
                  Select if you would take this professor again.
                </div>
              </Checkbox>
              <Checkbox
                classNames={checkboxClasses}
                isSelected={draft.forCredit}
                onValueChange={(forCredit) => update({ forCredit })}
              >
                <div className="font-semibold">Taken CR/NC</div>
                <div className="text-xs text-default-500">
                  Select if you marked this course CR/NC.
                </div>
              </Checkbox>
            </div>

            <Textarea
              value={draft.review}
              maxLength={5000}
              className="min-h-0 flex-1"
              classNames={{
                inputWrapper: "h-full min-h-40",
                input: "h-full min-h-36 resize-none leading-6",
              }}
              labelPlacement="outside"
              label="Written review"
              placeholder="What should other students know about this professor and course?"
              variant="bordered"
              onValueChange={(review) => update({ review })}
            />
          </section>
        </CardBody>

        <CardFooter className="shrink-0 justify-between border-t border-default-200 px-5 py-3 sm:px-6">
          <span className="hidden text-xs text-default-500 sm:block">
            Please keep feedback constructive and course-focused.
          </span>
          <Button
            className={`ml-auto ${submitClass}`}
            size="lg"
            isLoading={isPending}
            startContent={
              isPending ? null : <RateReviewRoundedIcon fontSize="small" />
            }
            onPress={() => validate() && prof && course && onOpen()}
          >
            Review submission
          </Button>
        </CardFooter>
      </Card>

      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        isDismissable={false}
        isKeyboardDismissDisabled
        backdrop="blur"
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1 border-b border-default-200">
                Confirm rating submission
              </ModalHeader>
              <ModalBody className="gap-4 py-5 text-sm leading-6 text-default-600">
                <p>
                  By submitting a rating, you agree to the SCCS
                  <Link
                    className="mx-1 font-semibold"
                    isExternal
                    href="https://www.sccs.swarthmore.edu/docs/policy"
                    title="SCCS Usage & Data Policy"
                  >
                    Usage &amp; Data Policy
                  </Link>
                  .
                </p>
                <p>
                  Reviews are anonymous to other students. SCCS retains limited
                  identifying information for platform safety and may remove
                  reviews that violate community expectations.
                </p>
              </ModalBody>
              <ModalFooter className="border-t border-default-200">
                <Button variant="light" onPress={onClose}>
                  Go back
                </Button>
                <Button
                  className={submitClass}
                  onPress={() => {
                    onClose();
                    submit();
                  }}
                >
                  Submit rating
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
