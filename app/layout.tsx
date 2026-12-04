import "../styles/globals.css";
import { Metadata, Viewport } from "next";
import { after } from "next/server";
import clsx from "clsx";
import { CookiesProvider } from "next-client-cookies/server";

import { NextAuthProvider } from "../components/providers/NextAuthProvider";
import { sccsLD, siteConfig } from "../config/site";
import { fontSans } from "../config/fonts";
import { Navbar } from "../components/navbar";
import FooterInfo from "../components/FooterInfo";
import SwatGptPromo from "../components/SwatGptPromo";

import { Providers } from "./providers";
import { auth } from "@/lib/auth";
import { recordDailyActivity } from "@/lib/user";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#31425D" },
    { media: "(prefers-color-scheme: dark)", color: "#141C2A" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (session?.user.id) after(() => recordDailyActivity(session.user));

  return (
    <CookiesProvider>
      <NextAuthProvider session={session}>
        <html suppressHydrationWarning lang="en">
          <head>
            <script
              defer
              data-domain="plan.sccs.swarthmore.edu"
              src="https://plausible.sccs.swarthmore.edu/js/script.file-downloads.js"
            ></script>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(sccsLD) }}
            />
          </head>
          <body
            suppressHydrationWarning
            className={clsx(
              "min-h-screen bg-background font-sans antialiased",
              fontSans.variable
            )}
          >
            <Providers
              themeProps={{
                children: children,
                attribute: "class",
                defaultTheme: "dark",
              }}
            >
              <div className="flex flex-col h-screen ">
                <Navbar />
                <main className="container mx-auto lg:mx-0 px-1 lg:px-7 lg:pt-5 justify-center items-center flex-grow max-w-full">
                  {children}
                </main>
                <SwatGptPromo />
                <FooterInfo />
              </div>
            </Providers>
          </body>
        </html>
      </NextAuthProvider>
    </CookiesProvider>
  );
}
