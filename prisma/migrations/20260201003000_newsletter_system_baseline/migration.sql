-- Newsletter System Baseline Migration
-- This migration documents the newsletter tracking system added via db push
-- For production deployment

-- Create SubscriberStatus enum
CREATE TYPE "SubscriberStatus" AS ENUM ('ACTIVE', 'UNSUBSCRIBED', 'BOUNCED', 'COMPLAINED');

-- Create NewsletterTemplate table
CREATE TABLE "NewsletterTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "html" TEXT NOT NULL,
    "text" TEXT,
    "variables" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NewsletterTemplate_pkey" PRIMARY KEY ("id")
);

-- Create Subscriber table  
CREATE TABLE "Subscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "SubscriberStatus" NOT NULL DEFAULT 'ACTIVE',
    "unsubscribeToken" TEXT NOT NULL,
    "country" TEXT,
    "department" TEXT,
    "preferences" JSONB,
    "subscribedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unsubscribedAt" TIMESTAMP(3),
    "emailsSent" INTEGER NOT NULL DEFAULT 0,
    "emailsOpened" INTEGER NOT NULL DEFAULT 0,
    "emailsClicked" INTEGER NOT NULL DEFAULT 0,
    "lastOpenedAt" TIMESTAMP(3),
    "lastClickedAt" TIMESTAMP(3),
    "consentIP" TEXT,
    "consentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Subscriber_pkey" PRIMARY KEY ("id")
);

-- Create NewsletterOpen table
CREATE TABLE "NewsletterOpen" (
    "id" TEXT NOT NULL,
    "subscriberId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsletterOpen_pkey" PRIMARY KEY ("id")
);

-- Create TrackedLink table
CREATE TABLE "TrackedLink" (
    "id" TEXT NOT NULL,
    "originalUrl" TEXT NOT NULL,
    "subscriberId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clickedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    CONSTRAINT "TrackedLink_pkey" PRIMARY KEY ("id")
);

-- Create PendingSubscription table
CREATE TABLE "PendingSubscription" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "confirmToken" TEXT NOT NULL,
    "country" TEXT,
    "department" TEXT,
    "preferences" JSONB,
    "ip" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PendingSubscription_pkey" PRIMARY KEY ("id")
);

-- Indexes and constraints
CREATE UNIQUE INDEX "NewsletterTemplate_slug_key" ON "NewsletterTemplate"("slug");
CREATE INDEX "NewsletterTemplate_isActive_idx" ON "NewsletterTemplate"("isActive");
CREATE INDEX "NewsletterTemplate_slug_idx" ON "NewsletterTemplate"("slug");

CREATE UNIQUE INDEX "Subscriber_email_key" ON "Subscriber"("email");
CREATE INDEX "Subscriber_email_idx" ON "Subscriber"("email");
CREATE INDEX "Subscriber_status_idx" ON "Subscriber"("status");
CREATE UNIQUE INDEX "Subscriber_unsubscribeToken_key" ON "Subscriber"("unsubscribeToken");
CREATE INDEX "Subscriber_country_department_idx" ON "Subscriber"("country", "department");

ALTER TABLE "NewsletterOpen" ADD CONSTRAINT "NewsletterOpen_subscriberId_fkey" 
    FOREIGN KEY ("subscriberId") REFERENCES "Subscriber"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NewsletterOpen" ADD CONSTRAINT "NewsletterOpen_jobId_fkey" 
    FOREIGN KEY ("jobId") REFERENCES "NewsletterJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "NewsletterOpen_jobId_idx" ON "NewsletterOpen"("jobId");
CREATE INDEX "NewsletterOpen_subscriberId_idx" ON "NewsletterOpen"("subscriberId");

ALTER TABLE "TrackedLink" ADD CONSTRAINT "TrackedLink_subscriberId_fkey" 
    FOREIGN KEY ("subscriberId") REFERENCES "Subscriber"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrackedLink" ADD CONSTRAINT "TrackedLink_jobId_fkey" 
    FOREIGN KEY ("jobId") REFERENCES "NewsletterJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "TrackedLink_jobId_idx" ON "TrackedLink"("jobId");
CREATE INDEX "TrackedLink_subscriberId_idx" ON "TrackedLink"("subscriberId");

CREATE INDEX "PendingSubscription_email_idx" ON "PendingSubscription"("email");
CREATE UNIQUE INDEX "PendingSubscription_confirmToken_key" ON "PendingSubscription"("confirmToken");
