import { Avatar, Card, CardBody, Chip } from "@heroui/react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

import { getTerms } from "@/actions/courses";
import { getMyRatings } from "@/actions/ratings";
import DeleteRatingButton from "@/components/DeleteRatingButton";
import EditModal from "@/components/EditModal";
import LinkButton from "@/components/LinkButton";
import { decodeHtml } from "@/lib/format";
import { ratingColor } from "@/lib/ratings";

const ctaClass =
  "bg-[#f46523] font-semibold text-white dark:bg-orange-400 dark:text-slate-950";

type Rating = Awaited<ReturnType<typeof getMyRatings>>[number];

function RatingCard({ rating, terms }: { rating: Rating; terms: string[] }) {
  const displayName =
    decodeHtml(rating.profDisplayName ?? "") || "Unknown professor";

  return (
    <Card className="min-h-64 w-full border border-default-200 bg-content1/80 shadow-sm transition-colors hover:border-primary/30 hover:bg-content2">
      <CardBody className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-4">
          <Avatar
            className="shrink-0 bg-primary/10 text-primary"
            classNames={{ name: "text-base font-bold" }}
            name={displayName}
            showFallback
          />
          <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-tight text-foreground">
                {displayName}
              </h2>
              <p className="mt-0.5 truncate text-sm font-medium text-default-500">
                {[rating.courseSubject, rating.courseNumber]
                  .filter(Boolean)
                  .join(" ") ||
                  decodeHtml(rating.courseName ?? "") ||
                  "Unknown course"}
              </p>
            </div>
            {/* The icon is a child, not startContent: Chip clones startContent, which
                doesn't survive the server-to-client boundary and broke hydration. */}
            <Chip
              aria-label={`Overall rating ${rating.overallRating ?? "not given"}`}
              color={ratingColor(rating.overallRating)}
              size="sm"
              variant="flat"
            >
              <span className="flex items-center gap-0.5 font-bold">
                <StarRoundedIcon aria-hidden fontSize="inherit" />
                {rating.overallRating ?? "—"}
              </span>
            </Chip>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip size="sm" variant="bordered">
            Difficulty {rating.difficulty ?? "—"}/5
          </Chip>
          <Chip size="sm" variant="bordered">
            Take again:{" "}
            {rating.takeAgain === null
              ? "Not answered"
              : rating.takeAgain
                ? "Yes"
                : "No"}
          </Chip>
          {rating.grade ? (
            <Chip size="sm" variant="bordered">
              Grade {rating.grade}
            </Chip>
          ) : null}
        </div>

        <p className="line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-default-600">
          {rating.review || "No written review provided."}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-default-100 pt-3">
          <span className="text-xs font-semibold text-default-500">
            {[rating.termTaken, rating.yearTaken].filter(Boolean).join(" ") ||
              "Semester not listed"}
          </span>
          <div className="flex items-center gap-1">
            <DeleteRatingButton ratingId={rating.id} />
            <EditModal rating={rating} terms={terms} />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export default async function MyRatingsPage() {
  const [ratings, terms] = await Promise.all([getMyRatings(), getTerms()]);

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-4 pb-6 pt-2 lg:h-[88.8vh] lg:min-h-0 lg:px-0 lg:pb-0">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Your contributions
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My ratings
          </h1>
          <p className="mt-1 text-sm text-default-500">
            Revisit, update or delete the professor reviews you have shared.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-fit rounded-full bg-default-100 px-3 py-1.5 text-xs font-semibold text-default-500">
            {ratings.length} {ratings.length === 1 ? "rating" : "ratings"}
          </div>
          <LinkButton
            className={ctaClass}
            href="/rating"
            startContent={<AddRoundedIcon fontSize="small" />}
          >
            Leave a rating
          </LinkButton>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent">
        {ratings.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ratings.map((rating) => (
              <RatingCard key={rating.id} rating={rating} terms={terms} />
            ))}
          </div>
        ) : (
          <Card className="border border-default-200 bg-content1/80 shadow-sm">
            <CardBody className="grid min-h-64 place-items-center px-6 text-center">
              <div className="max-w-md">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                  <RateReviewRoundedIcon />
                </div>
                <h2 className="mt-4 text-lg font-bold text-foreground">
                  You have not left a rating yet
                </h2>
                <p className="mt-1 text-sm leading-6 text-default-500">
                  Share your experience to help other students choose their
                  courses and professors.
                </p>
                <LinkButton
                  className={`mt-4 ${ctaClass}`}
                  href="/rating"
                >
                  Write your first rating
                </LinkButton>
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}
