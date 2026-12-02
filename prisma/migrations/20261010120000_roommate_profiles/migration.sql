-- CreateEnum
CREATE TYPE "RoommateRole" AS ENUM ('NEED_PLACE', 'HAVE_PLACE');

-- CreateEnum
CREATE TYPE "RoommateProfileStatus" AS ENUM ('LIVE', 'HIDDEN');

-- CreateEnum
CREATE TYPE "RoommateReportReason" AS ENUM ('FAKE_PROFILE', 'HARASSMENT', 'SCAM', 'OTHER');

-- CreateEnum
CREATE TYPE "ConversationKind" AS ENUM ('LISTING', 'ROOMMATE');

-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "kind" "ConversationKind" NOT NULL DEFAULT 'LISTING';
ALTER TABLE "Conversation" ADD COLUMN "pairKey" TEXT;
ALTER TABLE "Conversation" ALTER COLUMN "listingId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_pairKey_key" ON "Conversation"("pairKey");

-- CreateTable
CREATE TABLE "RoommateProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "RoommateRole" NOT NULL,
    "area" VARCHAR(80) NOT NULL,
    "radiusKm" INTEGER,
    "monthlyAmount" DECIMAL(14,2) NOT NULL,
    "moveInMonth" DATE NOT NULL,
    "bio" VARCHAR(280),
    "listingId" TEXT,
    "status" "RoommateProfileStatus" NOT NULL DEFAULT 'LIVE',
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoommateProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoommateReport" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reason" "RoommateReportReason" NOT NULL,
    "dismissedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoommateReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RoommateProfile_userId_key" ON "RoommateProfile"("userId");

-- CreateIndex
CREATE INDEX "RoommateProfile_status_publishedAt_idx" ON "RoommateProfile"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "RoommateProfile_listingId_idx" ON "RoommateProfile"("listingId");

-- CreateIndex
CREATE UNIQUE INDEX "RoommateReport_profileId_reporterId_key" ON "RoommateReport"("profileId", "reporterId");

-- CreateIndex
CREATE INDEX "RoommateReport_dismissedAt_idx" ON "RoommateReport"("dismissedAt");

-- CreateIndex
CREATE INDEX "RoommateReport_reporterId_idx" ON "RoommateReport"("reporterId");

-- AddForeignKey
ALTER TABLE "RoommateProfile" ADD CONSTRAINT "RoommateProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoommateProfile" ADD CONSTRAINT "RoommateProfile_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoommateReport" ADD CONSTRAINT "RoommateReport_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "RoommateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoommateReport" ADD CONSTRAINT "RoommateReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
