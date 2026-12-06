import { Spinner } from "@heroui/react";

/** Route-level loading state while a page's server data loads (see the loading.tsx files). */
export default function PageLoading() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Spinner label="Loading" size="lg" />
    </div>
  );
}
