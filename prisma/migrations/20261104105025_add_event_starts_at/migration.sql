/*
  Warnings:

  - Added the required column `startsAt` to the `Event` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Event" ADD COLUMN "startsAt" TIMESTAMPTZ(6);

UPDATE "Event"
SET "startsAt" =
  ("date" + ("time" - INTERVAL '5 hours')) AT TIME ZONE 'America/New_York';

ALTER TABLE "Event" ALTER COLUMN "startsAt" SET NOT NULL;
