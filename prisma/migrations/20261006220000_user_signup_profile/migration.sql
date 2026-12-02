-- CreateEnum
CREATE TYPE "AccountPurpose" AS ENUM ('BROWSE', 'LIST', 'BOTH');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "accountPurpose" "AccountPurpose";
ALTER TABLE "User" ADD COLUMN "listerRole" "ListedBy";
