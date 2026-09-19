-- CreateEnum
CREATE TYPE "ListedBy" AS ENUM ('OWNER', 'AGENT', 'TENANT');

-- CreateEnum
CREATE TYPE "PricePeriod" AS ENUM ('ONE_OFF', 'PER_YEAR');

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "listedBy" "ListedBy" NOT NULL DEFAULT 'OWNER';
ALTER TABLE "Listing" ADD COLUMN "pricePeriod" "PricePeriod" NOT NULL DEFAULT 'ONE_OFF';
ALTER TABLE "Listing" ADD COLUMN "agencyFee" DECIMAL(14,2);
ALTER TABLE "Listing" ADD COLUMN "legalFee" DECIMAL(14,2);

-- CreateIndex
CREATE INDEX "Listing_listedBy_idx" ON "Listing"("listedBy");
