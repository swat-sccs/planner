import { getPopularCourses, getTerms } from "@/actions/courses";
import PopularCourses from "@/components/PopularCourses";

export default async function StatsPage() {
  const terms = await getTerms();
  const courses = await getPopularCourses(terms[0] ?? "", 20);

  return <PopularCourses terms={terms} initialCourses={courses} />;
}
