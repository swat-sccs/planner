import "server-only";

import prisma from "@/lib/prisma";

/** Recomputes the cached average shown on professor cards. */
export async function refreshAvgRating(profUid: string | null) {
  if (!profUid) return;

  const { _avg } = await prisma.rating.aggregate({ where: { profUid }, _avg: { overallRating: true } });
  await prisma.faculty.updateMany({ where: { uid: profUid }, data: { avgRating: _avg.overallRating } });
}
