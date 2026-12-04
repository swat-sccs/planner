"use client";

import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  Input,
  useDisclosure,
} from "@heroui/react";
import FilterListIcon from "@mui/icons-material/FilterList";
import SearchIcon from "@mui/icons-material/Search";
import { useCookies } from "next-client-cookies";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useDebouncedCallback } from "use-debounce";

import { clearFilters, useFilterParams } from "@/components/Filters";

/** The URL param each page searches on, and the cookie the server falls back to when it's absent. */
const SEARCHES: Record<string, { param: string; cookie?: string }> = {
  "/": { param: "query", cookie: "searchTermCookie" },
  "/profs": { param: "prof" },
};

export default function Search({ filters }: { filters?: ReactNode }) {
  const pathname = usePathname();
  const cookies = useCookies();
  const { params, update } = useFilterParams();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const { param, cookie } = SEARCHES[pathname] ?? SEARCHES["/"];
  const current = params.get(param) ?? (cookie && cookies.get(cookie)) ?? "";
  const [value, setValue] = useState(current);
  const [synced, setSynced] = useState(current);

  // Follow URL changes made elsewhere (the other Search instance, back/forward).
  if (current !== synced) {
    setSynced(current);
    setValue(current);
  }

  const search = useDebouncedCallback((text: string) => {
    if (cookie) cookies.set(cookie, text);
    update((next) => (text ? next.set(param, text) : next.delete(param)));
  }, 200);

  return (
    <div className="w-full">
      <Input
        size="lg"
        className="text-[18px]"
        placeholder="Search"
        value={value}
        onValueChange={(text) => {
          setValue(text);
          search(text);
        }}
        endContent={
          <>
            {filters ? (
              <button
                type="button"
                aria-label="Filters"
                className="col-span-1 -mr-1 flex h-12 w-12 cursor-pointer items-center justify-center bg-default/60 text-black hover:opacity-85 dark:text-white lg:hidden"
                onClick={onOpen}
              >
                <FilterListIcon color="inherit" />
              </button>
            ) : null}
            <div className="col-span-1 flex h-12 w-12 items-center justify-center rounded-e-xl bg-default/60 text-black dark:text-white">
              <SearchIcon />
            </div>
          </>
        }
        classNames={{
          label: "text-black/50 dark:text-white/90",
          input: [
            "bg-transparent",
            "text-black/90 dark:text-white/90",
            "placeholder:text-foreground dark:placeholder:text-white/60",
          ],
          innerWrapper: "bg-transparent pl-4",
          inputWrapper: [
            "shadow-xl",
            "bg-light_foreground",
            "dark:bg-default/60",
            "backdrop-blur-xl",
            "backdrop-saturate-200",
            "dark:hover:bg-default/70",
            "dark:group-data-[focus=true]:bg-default/60",
            "!cursor-text",
            "px-0",
          ],
        }}
      />

      {filters ? (
        <Drawer
          hideCloseButton
          isOpen={isOpen}
          placement="bottom"
          size="3xl"
          onOpenChange={onOpenChange}
        >
          <DrawerContent>
            {(onClose) => (
              <>
                <DrawerHeader className="flex flex-col gap-1">
                  Filter
                </DrawerHeader>
                <DrawerBody>{filters}</DrawerBody>
                <DrawerFooter>
                  <Button
                    color="danger"
                    variant="flat"
                    onPress={() => update(clearFilters)}
                  >
                    Reset
                  </Button>
                  <Button color="primary" variant="flat" onPress={onClose}>
                    Filter
                  </Button>
                </DrawerFooter>
              </>
            )}
          </DrawerContent>
        </Drawer>
      ) : null}
    </div>
  );
}
