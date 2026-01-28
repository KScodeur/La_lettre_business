-- Alter table to make day column optional
ALTER TABLE "NewsletterConfig" ALTER COLUMN "day" DROP NOT NULL;
