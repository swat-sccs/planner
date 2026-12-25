"use client";

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Chip,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@heroui/react";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { useState } from "react";

import { foldAccents } from "@/lib/format";

export default function ProfessorFilter({
  options,
  value,
  onChange,
}: {
  options: { id: string; name: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const matches = options.filter(({ name }) =>
    foldAccents(name).includes(foldAccents(search.trim()))
  );

  return (
    <section aria-label="Professor filter" className="min-w-0">
      <Popover placement="bottom-start" onOpenChange={() => setSearch("")}>
        <PopoverTrigger>
          <Button
            className="h-12 w-full justify-between border border-default-200 bg-default-50 px-3 text-left shadow-none hover:bg-default-100"
            endContent={<ExpandMoreRoundedIcon aria-hidden fontSize="small" />}
            variant="bordered"
          >
            <span className="flex min-w-0 flex-col">
              <span className="text-xs text-default-500">Professor</span>
              <span className="text-sm">
                {value.length ? `${value.length} selected` : "Any professor"}
              </span>
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose professors"
          className="w-72 max-w-[calc(100vw-2rem)] items-stretch gap-3 p-3"
        >
          <Input
            autoFocus
            aria-label="Search professors"
            isClearable
            placeholder="Search professors"
            size="sm"
            value={search}
            onValueChange={setSearch}
          />
          <div className="max-h-60 overflow-y-auto">
            {matches.length ? (
              <CheckboxGroup
                aria-label="Professors"
                value={value}
                onValueChange={onChange}
              >
                {matches.map(({ id, name }) => (
                  <Checkbox key={id} value={id}>
                    <span className="text-sm">{name}</span>
                  </Checkbox>
                ))}
              </CheckboxGroup>
            ) : (
              <p className="text-sm text-default-500">No professors found</p>
            )}
          </div>
          <Button
            isDisabled={!value.length}
            size="sm"
            variant="light"
            onPress={() => onChange([])}
          >
            Clear professors
          </Button>
        </PopoverContent>
      </Popover>
      {value.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {value.map((id) => (
            <Chip
              key={id}
              className="h-auto max-w-full"
              classNames={{ content: "whitespace-normal break-words" }}
              size="sm"
              variant="flat"
              onClose={() => onChange(value.filter((selected) => selected !== id))}
            >
              {options.find((option) => option.id === id)?.name ?? id}
            </Chip>
          ))}
        </div>
      ) : null}
    </section>
  );
}
