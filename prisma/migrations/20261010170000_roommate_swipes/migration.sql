-- CreateEnum
CREATE TYPE "RoommateSwipeDirection" AS ENUM ('LIKE', 'PASS');

-- CreateTable
CREATE TABLE "RoommateSwipe" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "direction" "RoommateSwipeDirection" NOT NULL,
    "reason" VARCHAR(280),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoommateSwipe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RoommateSwipe_actorId_targetId_key" ON "RoommateSwipe"("actorId", "targetId");

-- CreateIndex
CREATE INDEX "RoommateSwipe_actorId_idx" ON "RoommateSwipe"("actorId");

-- CreateIndex
CREATE INDEX "RoommateSwipe_targetId_direction_idx" ON "RoommateSwipe"("targetId", "direction");

-- AddForeignKey
ALTER TABLE "RoommateSwipe" ADD CONSTRAINT "RoommateSwipe_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoommateSwipe" ADD CONSTRAINT "RoommateSwipe_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
