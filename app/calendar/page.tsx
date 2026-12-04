import CoursePlanContext from "@/components/wrappers/CoursePlanContext";
import { getPlans } from "@/lib/courses";

export default async function CalendarPage() {
  const { plans, selected } = await getPlans();

  return (
    <div className="grid grid-cols-12 grid-rows-2 gap-5 p-3 sm:grid-rows-1 lg:p-4">
      <CoursePlanContext plans={plans} selected={selected} />
    </div>
  );
}
