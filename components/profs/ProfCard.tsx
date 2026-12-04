"use client";

import { Avatar, Card, CardBody, Chip, useDisclosure } from "@heroui/react";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

import ProfessorDetailsModal, {
  type Prof,
} from "@/components/profs/ProfessorDetailsModal";
import { decodeHtml } from "@/lib/format";
import { ratingColor } from "@/lib/ratings";

export default function ProfCard({ prof }: { prof: Prof }) {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const subjects = prof.courses.map(({ subject }) => subject);
  const displayName = decodeHtml(prof.displayName);

  return (
    <>
      <Card
        as="article"
        isPressable
        className="group min-h-48 w-full border border-default-200 bg-content1/80 shadow-sm transition-colors hover:border-primary/30 hover:bg-content2"
        shadow="none"
        onPress={onOpen}
      >
        <CardBody className="flex flex-col gap-5 p-5 text-left">
          <div className="flex items-start gap-4">
            <Avatar
              className="shrink-0 bg-primary/10 text-primary"
              classNames={{ name: "text-lg font-bold" }}
              name={displayName}
              size="lg"
              showFallback
            />
            <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold tracking-tight text-foreground">
                  {displayName}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-default-500">
                  {prof.numRatings}{" "}
                  {prof.numRatings === 1 ? "rating" : "ratings"}
                </p>
              </div>
              <Chip
                color={ratingColor(prof.avgRating)}
                size="sm"
                startContent={
                  <StarRoundedIcon className="ml-0.5" fontSize="small" />
                }
                variant="flat"
              >
                <span className="font-bold">{prof.avgRating?.toFixed(1)}</span>
              </Chip>
            </div>
          </div>

          <div className="flex min-h-7 flex-wrap gap-1.5">
            {subjects.slice(0, 4).map((subject) => (
              <Chip key={subject} size="sm" variant="bordered">
                {subject}
              </Chip>
            ))}
            {subjects.length > 4 ? (
              <Chip size="sm" variant="flat">
                +{subjects.length - 4} more
              </Chip>
            ) : null}
            {subjects.length === 0 ? (
              <span className="text-sm text-default-400">
                No current courses listed
              </span>
            ) : null}
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-default-100 pt-3 text-xs font-semibold text-default-500">
            <span>View ratings and courses</span>
            <ArrowForwardRoundedIcon fontSize="small" />
          </div>
        </CardBody>
      </Card>

      <ProfessorDetailsModal
        prof={prof}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
      />
    </>
  );
}
