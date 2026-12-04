"use client";

import {
  Button,
  Checkbox,
  Chip,
  Divider,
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
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import { useState, useTransition } from "react";

import { type getMyRatings, updateRating } from "@/actions/ratings";
import {
  DIFFICULTY_LABELS,
  type Draft,
  RATING_LABELS,
  StarInput,
  useRatingDraft,
} from "@/components/RatingFields";
import { decodeHtml, termLabel } from "@/lib/format";
import { GRADES } from "@/lib/ratings";

type Rating = Awaited<ReturnType<typeof getMyRatings>>[number];

const toDraft = (rating: Rating): Draft => ({
  overallRating: rating.overallRating,
  difficulty: rating.difficulty,
  takeAgain: Boolean(rating.takeAgain),
  forCredit: Boolean(rating.forCredit),
  grade: rating.grade ?? "",
  review: rating.review ?? "",
  semester:
    rating.termTaken && rating.yearTaken
      ? `${rating.termTaken[0]}${rating.yearTaken}`
      : "",
});

const checkboxClasses = {
  base: "m-0 max-w-none rounded-xl border border-default-200 p-3",
  label: "w-full",
};

/** "Edit rating" button and the modal it opens. */
export default function EditModal({
  rating,
  terms,
}: {
  rating: Rating;
  terms: string[];
}) {
  const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();
  const { draft, update, reset, validate, isInvalid } = useRatingDraft(
    toDraft(rating)
  );
  const [failed, setFailed] = useState(false);
  const [isSaving, startTransition] = useTransition();

  function open() {
    reset(toDraft(rating));
    setFailed(false);
    onOpen();
  }

  function save() {
    const data = validate();
    if (!data) return;

    startTransition(async () => {
      try {
        await updateRating(rating.id, data);
        onClose();
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <Button
        color="primary"
        size="sm"
        startContent={<EditRoundedIcon fontSize="small" />}
        variant="flat"
        onPress={open}
      >
        Edit rating
      </Button>

      <Modal
        backdrop="blur"
        classNames={{
          base: "max-h-[88vh] border border-default-200 bg-content1",
          wrapper: "overflow-hidden",
        }}
        isOpen={isOpen}
        placement="center"
        scrollBehavior="inside"
        size="2xl"
        onOpenChange={isSaving ? undefined : onOpenChange}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex shrink-0 flex-col gap-1 border-b border-default-200 px-6 py-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
                  Edit your rating
                </p>
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  {decodeHtml(rating.profDisplayName ?? "") || "Professor"}
                </h2>
                <p className="text-sm font-normal text-default-500">
                  {[rating.courseSubject, rating.courseNumber]
                    .filter(Boolean)
                    .join(" ") ||
                    decodeHtml(rating.courseName ?? "") ||
                    "Course not listed"}
                </p>
              </ModalHeader>

              <ModalBody className="gap-5 px-6 py-5 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent">
                {failed ? (
                  <div className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700 dark:bg-danger-50/10">
                    We could not update this rating. Please try again.
                  </div>
                ) : null}

                <section>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-foreground">
                      Semester
                    </h3>
                    {draft.grade ? (
                      <Chip size="sm" variant="flat">
                        Grade {draft.grade}
                      </Chip>
                    ) : null}
                  </div>
                  <Select
                    isRequired
                    className="max-w-sm"
                    label="Semester taken"
                    selectedKeys={[draft.semester]}
                    isInvalid={isInvalid("semester")}
                    errorMessage="Select a semester"
                    onChange={(event) =>
                      update({ semester: event.target.value })
                    }
                  >
                    {terms.map((term) => (
                      <SelectItem key={term}>{termLabel(term)}</SelectItem>
                    ))}
                  </Select>
                </section>

                <Divider />

                <section className="grid gap-5 sm:grid-cols-2">
                  <StarInput
                    className="bg-default-50/60"
                    label="Overall rating"
                    hint="Your overall experience"
                    labels={RATING_LABELS}
                    value={draft.overallRating}
                    isInvalid={isInvalid("overallRating")}
                    onChange={(overallRating) => update({ overallRating })}
                  />
                  <StarInput
                    className="bg-default-50/60"
                    label="Difficulty"
                    hint="How challenging was the course?"
                    labels={DIFFICULTY_LABELS}
                    value={draft.difficulty}
                    isInvalid={isInvalid("difficulty")}
                    onChange={(difficulty) => update({ difficulty })}
                  />
                </section>

                <section className="grid gap-3 sm:grid-cols-2">
                  <Checkbox
                    classNames={checkboxClasses}
                    isSelected={draft.takeAgain}
                    onValueChange={(takeAgain) => update({ takeAgain })}
                  >
                    <span className="text-sm font-semibold">
                      I would take this professor again
                    </span>
                  </Checkbox>
                  <Checkbox
                    classNames={checkboxClasses}
                    isSelected={draft.forCredit}
                    onValueChange={(forCredit) => update({ forCredit })}
                  >
                    <span className="text-sm font-semibold">
                      I took this class CR/NC
                    </span>
                  </Checkbox>
                </section>

                <Select
                  isRequired
                  className="max-w-sm"
                  label="Grade received"
                  selectedKeys={[draft.grade]}
                  isInvalid={isInvalid("grade")}
                  errorMessage="Select a grade"
                  onChange={(event) => update({ grade: event.target.value })}
                >
                  {GRADES.map((grade) => (
                    <SelectItem key={grade}>{grade}</SelectItem>
                  ))}
                </Select>

                <Textarea
                  disableAutosize
                  label="Written review"
                  labelPlacement="outside"
                  maxLength={5000}
                  minRows={5}
                  placeholder="What did you think of this professor and course?"
                  value={draft.review}
                  onValueChange={(review) => update({ review })}
                />
              </ModalBody>

              <ModalFooter className="shrink-0 border-t border-default-200 px-6 py-4">
                <Button isDisabled={isSaving} variant="light" onPress={onClose}>
                  Cancel
                </Button>
                <Button
                  className="bg-[#f46523] font-semibold text-white dark:bg-orange-400 dark:text-slate-950"
                  isLoading={isSaving}
                  startContent={
                    isSaving ? null : <SaveRoundedIcon fontSize="small" />
                  }
                  onPress={save}
                >
                  Save changes
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
