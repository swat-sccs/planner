-- CreateIndex
CREATE INDEX "Course_facultyId_idx" ON "Course"("facultyId");

-- CreateIndex
CREATE INDEX "Course_facultyMeetId_idx" ON "Course"("facultyMeetId");

-- CreateIndex
CREATE INDEX "CoursePlan_userId_idx" ON "CoursePlan"("userId");

-- CreateIndex
CREATE INDEX "MeetingsFaculty_meetingTimeID_idx" ON "MeetingsFaculty"("meetingTimeID");

-- CreateIndex
CREATE INDEX "Rating_profUid_idx" ON "Rating"("profUid");

-- CreateIndex
CREATE INDEX "Rating_userId_idx" ON "Rating"("userId");

-- CreateIndex
CREATE INDEX "sectionAttribute_courseId_idx" ON "sectionAttribute"("courseId");


-- Recompute the cached professor averages (previously truncated to integers and never refreshed).
UPDATE "Faculty" f SET "avgRating" = (
  SELECT AVG(r."overallRating") FROM "Rating" r
  WHERE r."profUid" = f."uid" AND r."overallRating" IS NOT NULL
);
