"use client";

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Chip,
  Divider,
  Select,
  SelectItem,
} from "@heroui/react";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import { useCookies } from "next-client-cookies";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useOptimistic } from "react";

import ProfessorFilter from "@/components/ProfessorFilter";
import { startTimePattern, termLabel, toList } from "@/lib/format";
import { WEEKDAYS, clockTime } from "@/lib/schedule";

const DAYS = WEEKDAYS.map((day) => ({
  key: day,
  label: day[0].toUpperCase() + day.slice(1),
}));

const selectClassNames = {
  trigger:
    "border border-default-200 bg-default-50 shadow-none hover:bg-default-100",
};

export const clearFilters = (params: URLSearchParams) =>
  ["dotw", "stime", "startsAfter", "dist", "professors"].forEach((key) =>
    params.delete(key)
  );

/** The page's search params, updated optimistically so controls respond before the server re-renders. */
export function useFilterParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [params, setParams] = useOptimistic<URLSearchParams>(searchParams);

  function update(change: (params: URLSearchParams) => void) {
    const next = new URLSearchParams(params);
    change(next);
    startTransition(() => {
      setParams(next);
      router.replace(`${pathname}?${next}`);
    });
  }

  return { params, update };
}

export default function Filters({
  terms,
  startTimes,
  distributions,
  professors,
}: {
  terms: string[];
  startTimes: string[];
  distributions: string[];
  professors: { id: string; name: string }[];
}) {
  const cookies = useCookies();
  const { params, update } = useFilterParams();
  const days = toList(params.get("dotw"));
  const startsAfterParam = params.get("startsAfter");
  const useCutoff = startsAfterParam !== null;
  const startsAfter =
    startsAfterParam && startTimePattern.test(startsAfterParam)
      ? startsAfterParam
      : "";
  const times = useCutoff ? [] : toList(params.get("stime"));
  const dists = toList(params.get("dist"));
  const selectedProfessors = params.getAll("professors");
  // Mirrors the server's fallback in parseFilters.
  const term = params.get("term") || cookies.get("termCookie") || terms[0];
  const activeCount =
    days.length +
    times.length +
    Number(Boolean(startsAfter)) +
    dists.length +
    selectedProfessors.length;

  const setList = (key: string) => (values: string[]) =>
    update((next) =>
      values.length ? next.set(key, values.join(",")) : next.delete(key)
    );

  function setTerm(value: string) {
    if (!value) return;
    cookies.set("termCookie", value);
    update((next) => {
      next.set("term", value);
      next.delete("professors");
    });
  }

  return (
    <div className="w-full overflow-y-auto">
      <div className="flex flex-col gap-3 px-1 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TuneRoundedIcon className="text-primary" fontSize="small" />
            <h2 className="text-sm font-bold text-foreground">Filters</h2>
          </div>
          <Chip size="sm" variant={activeCount > 0 ? "flat" : "bordered"}>
            {activeCount} active
          </Chip>
        </div>

        <Select
          classNames={selectClassNames}
          disallowEmptySelection
          label="Semester"
          selectedKeys={term ? [term] : []}
          selectionMode="single"
          size="sm"
          onChange={(event) => setTerm(event.target.value)}
        >
          {terms.map((key) => (
            <SelectItem key={key}>{termLabel(key)}</SelectItem>
          ))}
        </Select>

        <Divider />

        <ProfessorFilter
          key={term}
          options={professors}
          value={selectedProfessors}
          onChange={(values) =>
            update((next) => {
              next.delete("professors");
              values.forEach((value) => next.append("professors", value));
            })
          }
        />

        <Select
          classNames={selectClassNames}
          label="Days of the week"
          placeholder="Any day"
          selectedKeys={days}
          selectionMode="multiple"
          size="sm"
          onSelectionChange={(keys) =>
            setList("dotw")(Array.from(keys, String))
          }
        >
          {DAYS.map(({ key, label }) => (
            <SelectItem key={key}>{label}</SelectItem>
          ))}
        </Select>

        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-default-500">
              Distribution
            </h3>
            <span className="text-xs text-default-400">
              {dists.length || "Any"}
            </span>
          </div>
          <CheckboxGroup
            className="max-h-36 overflow-y-scroll pr-1 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent"
            value={dists}
            onValueChange={setList("dist")}
          >
            {distributions.map((distribution) => (
              <Checkbox color="primary" key={distribution} value={distribution}>
                <span className="text-sm">{distribution}</span>
              </Checkbox>
            ))}
          </CheckboxGroup>
        </section>

        <Divider />

        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-default-500">
              Start time
            </h3>
            <span className="text-xs text-default-400">
              {startsAfter ? clockTime(startsAfter) : times.length || "Any"}
            </span>
          </div>
          <div
            aria-label="Start time mode"
            className="mb-2 flex flex-wrap gap-2"
            role="group"
          >
            {(["Exact time", "At or after"] as const).map((label) => {
              const cutoff = label === "At or after";
              const selected = cutoff === useCutoff;

              return (
                <Button
                  key={label}
                  aria-pressed={selected}
                  color={selected ? "primary" : "default"}
                  size="sm"
                  startContent={
                    selected ? (
                      <CheckRoundedIcon aria-hidden fontSize="small" />
                    ) : undefined
                  }
                  variant={selected ? "flat" : "bordered"}
                  onPress={() => {
                    if (selected) return;
                    update((next) => {
                      next.delete("stime");
                      if (cutoff) next.set("startsAfter", "");
                      else next.delete("startsAfter");
                    });
                  }}
                >
                  {label}
                </Button>
              );
            })}
          </div>
          {useCutoff ? (
            <Select
              classNames={selectClassNames}
              disallowEmptySelection
              label="Earliest start"
              selectedKeys={[startsAfter || "any"]}
              size="sm"
              onSelectionChange={(keys) => {
                const value = Array.from(keys, String)[0];
                if (value) {
                  update((next) =>
                    next.set("startsAfter", value === "any" ? "" : value)
                  );
                }
              }}
            >
              {[
                "any",
                ...startTimes.filter((time) => startTimePattern.test(time)),
              ].map((time) => (
                <SelectItem key={time}>
                  {time === "any" ? "Any time" : clockTime(time)}
                </SelectItem>
              ))}
            </Select>
          ) : (
            <CheckboxGroup
              className="max-h-[12vh] overflow-y-scroll pr-1 scrollbar-thin scrollbar-thumb-accent-500 scrollbar-track-transparent lg:max-h-72"
              value={times}
              onValueChange={setList("stime")}
            >
              {startTimes.map((time) => (
                <Checkbox color="secondary" key={time} value={time}>
                  <span className="text-sm">{clockTime(time)}</span>
                </Checkbox>
              ))}
            </CheckboxGroup>
          )}
        </section>
      </div>
    </div>
  );
}
