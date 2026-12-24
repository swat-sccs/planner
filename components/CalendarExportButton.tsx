"use client";

import { Button } from "@heroui/react";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import dynamic from "next/dynamic";
import { useState } from "react";

// The date picker is large and rarely needed, so load it on the first click.
const CalendarExportModal = dynamic(
  () => import("@/components/CalendarExportModal")
);

export default function CalendarExportButton({ planId }: { planId: number }) {
  const [timesOpened, setTimesOpened] = useState(0);

  return (
    <>
      <Button
        className="border border-slate-200 bg-white/90 font-semibold text-slate-700 shadow-sm dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100"
        size="sm"
        startContent={<CalendarMonthIcon fontSize="small" />}
        variant="bordered"
        onPress={() => setTimesOpened((times) => times + 1)}
      >
        Export
      </Button>
      {timesOpened > 0 ? (
        <CalendarExportModal key={timesOpened} planId={planId} />
      ) : null}
    </>
  );
}
