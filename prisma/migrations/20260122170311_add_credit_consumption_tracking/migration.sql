-- Baseline migration to match existing database state
ALTER TABLE "Transaction"
  ADD COLUMN "providerRef" TEXT;
