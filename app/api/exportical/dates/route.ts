import { NextRequest, NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { getSemesterDateSuggestion } from "@/lib/semesterDates";
import { getUser } from "@/lib/user";

export async function GET(request: NextRequest) {
  const user = await getUser();
  const planId = Number(request.nextUrl.searchParams.get("id"));

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!Number.isInteger(planId) || planId <= 0) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  const coursePlan = await prisma.coursePlan.findFirst({
    where: {
      id: planId,
      userId: user.id,
    },
    select: {
      courses: {
        select: {
          year: true,
          facultyMeet: {
            select: {
              meetingTimes: {
                select: {
                  startDate: true,
                  endDate: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!coursePlan) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  const suggestion = await getSemesterDateSuggestion({
    fallbackTerm: request.cookies.get("termCookie")?.value,
    courseTerms: coursePlan.courses.map(({ year }) => year),
    meetingDates: coursePlan.courses.map(({ facultyMeet }) => ({
      startDate: facultyMeet.meetingTimes.startDate,
      endDate: facultyMeet.meetingTimes.endDate,
    })),
  });

  return NextResponse.json(suggestion);
}
