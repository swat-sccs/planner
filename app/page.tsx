import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import Filters from "@/components/Filters";
import Search from "@/components/Search";
import CoursePlanContext from "@/components/wrappers/CoursePlanContext";
import { siteConfig } from "@/config/site";
import {
  findCourses,
  getFilterOptions,
  getPlans,
  getProfessorOptions,
  parseFilters,
} from "@/lib/courses";

type SearchParams = Record<string, string | string[] | undefined>;
type CookieStore = Awaited<ReturnType<typeof cookies>>;

/** Pages the navbar may remember in `pagePref`; anything else is ignored. */
const REMEMBERED_PAGES = siteConfig.navItems
  .map(({ href }) => href)
  .filter((href) => href !== "/");

async function searchCourses(params: SearchParams, cookieStore: CookieStore) {
  const options = await getFilterOptions();
  const filters = parseFilters(params, {
    query: cookieStore.get("searchTermCookie")?.value,
    term: cookieStore.get("termCookie")?.value || options.terms[0],
  });

  const [professors, page] = await Promise.all([
    // Cached per term, so a made-up ?term= must not add an entry.
    options.terms.includes(filters.term)
      ? getProfessorOptions(filters.term)
      : [],
    findCourses(filters),
  ]);

  return { options: { ...options, professors }, filters, page };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [cookieStore, params] = await Promise.all([cookies(), searchParams]);
  const pagePref = cookieStore.get("pagePref")?.value;
  if (pagePref && REMEMBERED_PAGES.includes(pagePref)) redirect(pagePref);

  const [{ options, filters, page }, { plans, selected }] = await Promise.all([
    searchCourses(params, cookieStore),
    getPlans(),
  ]);

  return (
    <div className="grid h-full grid-cols-12 gap-5 p-3 lg:h-[88.8vh] lg:px-4 lg:py-0">
      <div className="hidden min-h-0 lg:col-span-2 lg:flex">
        <Filters {...options} />
      </div>
      <div className="col-span-12 flex w-[98%] lg:hidden">
        <Search filters={<Filters {...options} />} />
      </div>
      <CoursePlanContext
        plans={plans}
        selected={selected}
        results={{ page, filters }}
      />
    </div>
  );
}
