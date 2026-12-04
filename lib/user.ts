import "server-only";
import type { Session } from "next-auth";
import { cache } from "react";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

/** The database row for a signed-in Keycloak user, created on first sight. */
export async function findOrCreateUser({ id, email, name }: Session["user"]) {
  return (
    (await prisma.user.findUnique({ where: { uuid: id } })) ??
    prisma.user.upsert({
      where: { uuid: id },
      update: {},
      create: { uuid: id, email: email ?? id, name },
    })
  );
}

export const getUser = cache(async () => {
  const user = (await auth())?.user;
  return user?.id ? findOrCreateUser(user) : null;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function requireAdmin() {
  if ((await auth())?.user.role !== "admin") throw new Error("Unauthorized");
}

/** Records at most one visit per user per UTC day. */
export async function recordDailyActivity(user: Session["user"]) {
  const { id: userId } = await findOrCreateUser(user);
  const date = new Date(new Date().toISOString().slice(0, 10));

  await prisma.userActivity.createMany({ data: { userId, date }, skipDuplicates: true });
}
