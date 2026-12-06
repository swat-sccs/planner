import SearchOffRoundedIcon from "@mui/icons-material/SearchOffRounded";

import LinkButton from "@/components/LinkButton";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div className="max-w-md">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
          <SearchOffRoundedIcon fontSize="large" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-default-500">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <LinkButton color="primary" href="/">
            Go to the planner
          </LinkButton>
          <LinkButton href="/profs" variant="flat">
            Browse professors
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
