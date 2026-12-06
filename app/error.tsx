"use client";

import { Button } from "@heroui/react";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import { useEffect } from "react";

import LinkButton from "@/components/LinkButton";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div className="max-w-md" role="alert">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-danger/10 text-danger">
          <ErrorOutlineRoundedIcon fontSize="large" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-6 text-default-500">
          This page could not be loaded. Please try again; if it keeps
          happening, email staff@sccs.swarthmore.edu.
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-xs text-default-400">
            Error reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button color="primary" onPress={reset}>
            Try again
          </Button>
          <LinkButton href="/" variant="flat">
            Go to the planner
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
