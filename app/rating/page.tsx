import { getTerms } from "@/actions/courses";
import { getProfCourses, getRatableProfs } from "@/actions/ratings";
import RatingForm from "@/components/RatingForm";

export default async function RatingPage({
  searchParams,
}: {
  searchParams: Promise<{ prof?: string }>;
}) {
  const [profs, terms, { prof: profParam }] = await Promise.all([
    getRatableProfs(),
    getTerms(),
    searchParams,
  ]);
  const prof = profs.find(({ id }) => String(id) === profParam);
  const courses = prof && (await getProfCourses(prof.id));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pb-5 pt-2 lg:h-[83vh] lg:min-h-0 lg:px-0 lg:pb-0">
      <header className="shrink-0">
        <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-primary">
          Share your experience
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Leave a professor rating
        </h1>
        <p className="mt-1 text-sm text-default-500">
          Help other students make informed course decisions. Required fields
          are marked with an asterisk.
        </p>
      </header>

      <RatingForm
        profs={profs}
        terms={terms}
        initialProf={prof?.id}
        initialCourses={courses}
      />
    </div>
  );
}
