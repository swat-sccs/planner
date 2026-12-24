import { Card, CardBody, CardFooter, CardHeader } from "@heroui/react";
import Star from "@mui/icons-material/Star";
import MuiRating from "@mui/material/Rating";
import { notFound } from "next/navigation";

import { getProf, getProfRatings } from "@/actions/ratings";
import { decodeHtml } from "@/lib/format";

const Stars = ({ value }: { value: number | null }) => (
  <MuiRating
    className="ml-5"
    value={value}
    readOnly
    emptyIcon={
      <Star fontSize="inherit" style={{ opacity: 0.8, color: "grey" }} />
    }
  />
);

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
};

export default async function ProfRatingsPage({
  params,
}: {
  params: Promise<{ profuid: string }>;
}) {
  const uid = safeDecode((await params).profuid);
  if (!uid || uid.length > 100) notFound();

  const [prof, ratings] = await Promise.all([
    getProf(uid),
    getProfRatings(uid),
  ]);
  if (!prof) notFound();

  return (
    <div className="mt-4 px-2">
      <h1 className="mb-5 text-xl font-bold">{decodeHtml(prof.displayName)}</h1>
      <div className="mt-5 grid max-h-[80vh] gap-3 overflow-y-scroll px-3 lg:grid-cols-2">
        {ratings.map((rating) => (
          <Card key={rating.id} className="p-2 dark:bg-light_foreground">
            <CardHeader className="font-semibold">
              <div className="grid w-full grid-cols-2">
                <span>
                  {rating.courseSubject} {rating.courseNumber}
                </span>
                <span className="justify-self-end">{rating.grade}</span>
              </div>
            </CardHeader>
            <CardBody>
              <div>Overall:</div>
              <Stars value={rating.overallRating} />
              <div>Difficulty:</div>
              <Stars value={rating.difficulty} />
              <p className="mt-10 whitespace-pre-line break-words">
                {rating.review}
              </p>
            </CardBody>
            <CardFooter>
              {rating.termTaken} {rating.yearTaken}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
