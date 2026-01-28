-- Remove default value from departments column in AffiliateOffer
ALTER TABLE "AffiliateOffer" ALTER COLUMN "departments" DROP DEFAULT;
