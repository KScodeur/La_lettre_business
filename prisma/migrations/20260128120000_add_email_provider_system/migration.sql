-- Migration: Add Email Provider System
-- Date: 2026-01-28
-- Description: Add multi-provider email system with provider selection, fallback, and logging

-- Create EmailProvider table
CREATE TABLE "EmailProvider" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,

    -- SMTP Configuration
    "smtpHost" TEXT,
    "smtpPort" INTEGER,
    "smtpSecure" BOOLEAN NOT NULL DEFAULT false,
    "smtpUser" TEXT,
    "smtpPassword" TEXT,
    "smtpFrom" TEXT,

    -- SendGrid Configuration
    "sendgridApiKey" TEXT,

    -- Webhook Configuration
    "webhookUrl" TEXT,
    "webhookHeaders" JSONB,

    -- Rate Limiting
    "dailyLimit" INTEGER,
    "dailySent" INTEGER NOT NULL DEFAULT 0,
    "lastResetAt" TIMESTAMP(3),

    -- Metadata
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailProvider_pkey" PRIMARY KEY ("id")
);

-- Create NewsletterSendLog table
CREATE TABLE "NewsletterSendLog" (
    "id" TEXT NOT NULL,
    "jobId" TEXT,
    "subscriberId" TEXT,
    "providerId" TEXT,
    "providerType" TEXT,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',

    -- Error tracking
    "errorMessage" TEXT,
    "errorCode" TEXT,
    "errorDetails" JSONB,

    -- Timestamps
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "bouncedAt" TIMESTAMP(3),

    -- Provider metadata
    "providerMetadata" JSONB,
    "messageId" TEXT,

    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsletterSendLog_pkey" PRIMARY KEY ("id")
);

-- Create indexes for EmailProvider
CREATE INDEX "EmailProvider_type_active_idx" ON "EmailProvider"("type", "active");
CREATE INDEX "EmailProvider_priority_idx" ON "EmailProvider"("priority");

-- Create indexes for NewsletterSendLog
CREATE INDEX "NewsletterSendLog_jobId_idx" ON "NewsletterSendLog"("jobId");
CREATE INDEX "NewsletterSendLog_subscriberId_idx" ON "NewsletterSendLog"("subscriberId");
CREATE INDEX "NewsletterSendLog_providerId_idx" ON "NewsletterSendLog"("providerId");
CREATE INDEX "NewsletterSendLog_status_idx" ON "NewsletterSendLog"("status");
CREATE INDEX "NewsletterSendLog_sentAt_idx" ON "NewsletterSendLog"("sentAt");

-- Add foreign key constraint
ALTER TABLE "NewsletterSendLog" ADD CONSTRAINT "NewsletterSendLog_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "EmailProvider"("id") ON DELETE SET NULL ON UPDATE CASCADE;
