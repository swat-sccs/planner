"use client";

import { SwitchProps, useSwitch } from "@heroui/react";
import BedtimeIcon from "@mui/icons-material/Bedtime";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import { useIsSSR } from "@react-aria/ssr";
import { VisuallyHidden } from "@react-aria/visually-hidden";
import clsx from "clsx";
import { useTheme } from "next-themes";

export function ThemeSwitch({
  className,
  classNames,
}: {
  className?: string;
  classNames?: SwitchProps["classNames"];
}) {
  const { theme, setTheme } = useTheme();
  const isSSR = useIsSSR();
  const isSelected = theme === "light" || isSSR;

  const { Component, slots, getBaseProps, getInputProps, getWrapperProps } =
    useSwitch({
      isSelected,
      "aria-label": `Switch to ${isSelected ? "dark" : "light"} mode`,
      onChange: () => setTheme(theme === "light" ? "dark" : "light"),
    });

  return (
    <Component
      {...getBaseProps({
        className: clsx(
          "cursor-pointer px-px transition-opacity hover:opacity-80",
          className,
          classNames?.base
        ),
      })}
    >
      <VisuallyHidden>
        <input {...getInputProps()} />
      </VisuallyHidden>
      <div
        {...getWrapperProps()}
        className={slots.wrapper({
          class: clsx(
            "mx-0 flex h-auto w-auto items-center justify-center rounded-lg bg-transparent px-0 pt-px !text-default-500 group-data-[selected=true]:bg-transparent",
            classNames?.wrapper
          ),
        })}
      >
        {isSelected && !isSSR ? (
          <BedtimeIcon className="text-primary" />
        ) : (
          <Brightness4Icon className="text-primary" />
        )}
      </div>
    </Component>
  );
}
