-- Public detail opens increment this counter with raw SQL so updatedAt stays put.
ALTER TABLE "Listing" ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0;
