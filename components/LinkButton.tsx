"use client";

import { Button, type ButtonProps } from "@heroui/react";
import NextLink from "next/link";

/** A HeroUI button that navigates with next/link; server components can't pass `as={NextLink}` themselves. */
export default function LinkButton(props: ButtonProps & { href: string }) {
  return <Button as={NextLink} {...props} />;
}
