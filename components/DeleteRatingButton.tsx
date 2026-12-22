"use client";

import {
  addToast,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@heroui/react";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { useState, useTransition } from "react";

import { deleteRating } from "@/actions/ratings";

/** Deletes one of the signed-in student's own ratings after a confirmation. */
export default function DeleteRatingButton({ ratingId }: { ratingId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, startDelete] = useTransition();

  function remove() {
    startDelete(async () => {
      try {
        await deleteRating(ratingId);
        setIsOpen(false);
        addToast({ title: "Rating deleted", color: "success" });
      } catch {
        addToast({ title: "Couldn't delete the rating.", color: "danger" });
      }
    });
  }

  return (
    <Popover
      isOpen={isOpen}
      placement="top"
      showArrow
      onOpenChange={(open) => !isDeleting && setIsOpen(open)}
    >
      <PopoverTrigger>
        <Button
          isIconOnly
          aria-label="Delete rating"
          color="danger"
          size="sm"
          variant="light"
        >
          <DeleteOutlineRoundedIcon fontSize="small" />
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Delete rating">
        <div className="flex max-w-60 flex-col gap-2 px-1 py-2">
          <p className="text-small font-bold">Delete this rating?</p>
          <p className="text-tiny text-default-500">
            It will be removed from the professor&apos;s reviews. This cannot be
            undone.
          </p>
          <Button
            color="danger"
            isLoading={isDeleting}
            size="sm"
            onPress={remove}
          >
            Delete rating
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
