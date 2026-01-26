-- Add targeting + rotation metadata for affiliate offers
ALTER TABLE "AffiliateOffer"
  ADD COLUMN "departments" TEXT[] NOT NULL DEFAULT ARRAY['All'],
  ADD COLUMN "rotationEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "servedCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastServedAt" TIMESTAMP(3);
