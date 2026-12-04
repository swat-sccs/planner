import { Card, CardBody } from "@heroui/react";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";

import { searchProfs } from "@/actions/ratings";
import LinkButton from "@/components/LinkButton";
import ProfCard from "@/components/profs/ProfCard";
import Search from "@/components/Search";

export default async function ProfsPage({
  searchParams,
}: {
  searchParams: Promise<{ prof?: string | string[] }>;
}) {
  const { prof = "" } = await searchParams;
  const profs = await searchProfs(String(prof).slice(0, 100));

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-4 pb-6 pt-2 lg:h-[88.8vh] lg:min-h-0 lg:px-0 lg:pb-0">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Community reviews
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Professor ratings
          </h1>
          <p className="mt-1 text-sm text-default-500">
            Browse instructors, their departments, and student ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-fit rounded-full bg-default-100 px-3 py-1.5 text-xs font-semibold text-default-500">
            {profs.length} {profs.length === 1 ? "professor" : "professors"}
          </div>
          <LinkButton
            className="bg-[#f46523] font-semibold text-white dark:bg-orange-400 dark:text-slate-950"
            href="/rating"
            startContent={<RateReviewRoundedIcon fontSize="small" />}
          >
            Leave a rating
          </LinkButton>
        </div>
      </header>

      <div className="w-full lg:hidden">
        <Search />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent">
        {profs.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {profs.map((prof) => (
              <ProfCard key={prof.id} prof={prof} />
            ))}
          </div>
        ) : (
          <Card className="border border-default-200 bg-content1/80 shadow-sm">
            <CardBody className="grid min-h-52 place-items-center text-center">
              <div>
                <h2 className="font-bold text-foreground">
                  No professors found
                </h2>
                <p className="mt-1 text-sm text-default-500">
                  Try a different name in the search field.
                </p>
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}
