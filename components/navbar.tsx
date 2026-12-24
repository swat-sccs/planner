"use client";

import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Navbar as HeroUINavbar,
  Link,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuItem,
  NavbarMenuToggle,
} from "@heroui/react";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import InputIcon from "@mui/icons-material/Input";
import { signIn, signOut, useSession } from "next-auth/react";
import { useCookies } from "next-client-cookies";
import Image from "next/image";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import NotificationBell from "@/components/NotificationBell";
import Search from "@/components/Search";
import { ThemeSwitch } from "@/components/theme-switch";
import { siteConfig } from "@/config/site";

function Account({ className }: { className: string }) {
  const { data: session } = useSession();

  if (!session) {
    return (
      <Button
        variant="bordered"
        className={className}
        onPress={() => signIn("keycloak", { callbackUrl: "/" })}
      >
        <InputIcon /> Log In
      </Button>
    );
  }

  return (
    <Dropdown
      classNames={{
        content: "border border-default-200 bg-light_foreground px-1 py-1",
      }}
    >
      <DropdownTrigger>
        <Button variant="bordered" className={className}>
          <AccountCircleIcon />
          {session.user.name || "Account"}
        </Button>
      </DropdownTrigger>
      <DropdownMenu aria-label="Account">
        {session.user.role === "admin" ? (
          <DropdownItem key="admin" className="text-center" href="/admin">
            Admin
          </DropdownItem>
        ) : null}
        <DropdownItem key="myRatings" className="text-center" href="/myratings">
          My Ratings
        </DropdownItem>
        <DropdownItem
          key="signOut"
          className="text-center"
          onPress={() => signOut()}
        >
          Sign Out
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}

export const Navbar = () => {
  const cookies = useCookies();
  const pathname = usePathname();
  // The path the menu was opened on, so navigating closes it.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const isMenuOpen = menuPath === pathname;

  // "/" redirects to the page in this cookie (see app/page.tsx). It's set on
  // press start so it is already sent with the navigation request.
  const remember = (href: string) => () => cookies.set("pagePref", href);

  return (
    <div className="h-auto bg-background_navbar">
      <HeroUINavbar
        classNames={{ toggleIcon: ["text-primary"] }}
        className="bg-inherit lg:py-1"
        maxWidth="full"
        position="sticky"
        isMenuOpen={isMenuOpen}
        onMenuOpenChange={(open) => setMenuPath(open ? pathname : null)}
      >
        <NavbarContent as="div" className="lg:basis-full">
          <NavbarBrand as="div" className="max-w-10 gap-2 lg:mr-5 lg:max-w-fit">
            <Link
              as={NextLink}
              aria-label={siteConfig.name}
              className="flex items-center justify-start"
              href="/"
              onPressStart={remember("/")}
            >
              <Image
                alt=""
                className="h-9 w-auto lg:h-12"
                height={48}
                loading="eager"
                src="/logo.svg"
                width={48}
              />
            </Link>
          </NavbarBrand>

          <NavbarContent className="hidden flex-row gap-4 lg:flex">
            {siteConfig.navItems.map(({ href, label }) => (
              <NavbarItem key={href} isActive={pathname === href}>
                <Link
                  as={NextLink}
                  className="dark text-lg"
                  color={pathname === href ? "secondary" : "foreground"}
                  href={href}
                  onPressStart={remember(href)}
                >
                  {label}
                </Link>
              </NavbarItem>
            ))}
          </NavbarContent>
        </NavbarContent>

        {pathname === "/" || pathname === "/profs" ? (
          <NavbarContent
            as="div"
            className="hidden lg:flex lg:w-full lg:basis-full"
          >
            <Search />
          </NavbarContent>
        ) : null}

        <NavbarContent
          className="hidden basis-1/5 lg:flex lg:basis-full"
          justify="end"
        >
          <NavbarItem>
            <Account className="border-primary font-medium text-primary" />
          </NavbarItem>
          <NavbarItem>
            <NotificationBell />
          </NavbarItem>
          <NavbarItem className="hidden gap-2 lg:flex">
            <ThemeSwitch />
          </NavbarItem>
        </NavbarContent>

        <NavbarContent as="div" className="flex lg:hidden" justify="end">
          <NotificationBell />
          <ThemeSwitch />
          <NavbarMenuToggle
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          />
        </NavbarContent>

        <NavbarMenu className="lg:flex">
          <div className="mx-4 mt-5 flex flex-col text-center text-6xl">
            {siteConfig.navItems.map(({ href, label }) => (
              <NavbarMenuItem key={href}>
                <Link
                  as={NextLink}
                  className="w-full text-lg"
                  color={pathname === href ? "secondary" : "foreground"}
                  href={href}
                  size="lg"
                  onPressStart={remember(href)}
                >
                  <div className="text-4xl">{label}</div>
                </Link>
              </NavbarMenuItem>
            ))}
          </div>
          <NavbarItem className="justify-center text-center">
            <Account className="border-black text-black dark:border-primary dark:text-primary" />
          </NavbarItem>
        </NavbarMenu>
      </HeroUINavbar>
    </div>
  );
};
