-- Recompute the cached professor averages: they were truncated to integers
-- on submit and never refreshed when ratings were edited or deleted.
UPDATE "Faculty" f SET "avgRating" = (
  SELECT AVG(r."overallRating") FROM "Rating" r
  WHERE r."profUid" = f."uid" AND r."overallRating" IS NOT NULL
);
