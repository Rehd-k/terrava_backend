-- Flat and room listings at one building are distinguished by unit label.
ALTER TABLE "Property" ADD COLUMN "unitLabel" TEXT;

-- Meter-based proximity checks use geography. Prisma cannot express this expression index.
CREATE INDEX "Property_location_geography_idx"
ON "Property"
USING GIST ((location::geography));
