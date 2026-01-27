/**
 * Script de test pour la génération de newsletters
 * Usage: node server/scripts/test-newsletter-generation.cjs
 */

import { prisma } from "../src/db/prisma.js";
import { generatePendingNewsletters } from "../src/jobs/newsletterScheduler.js";
import { logger } from "../src/logger.js";

async function main() {
  try {
    console.log("🚀 Starting newsletter generation test...\n");

    // 1. Vérifier les configurations
    console.log("📋 Checking newsletter configurations...");
    const configs = await prisma.newsletterConfig.findMany({
      where: { active: true },
    });

    console.log(`   Found ${configs.length} active configuration(s)`);

    for (const config of configs) {
      console.log(`   - ${config.country}: ${config.frequency} on ${config.day} at ${config.time}`);
    }

    if (configs.length === 0) {
      console.log("\n⚠️  No active configurations found!");
      console.log("   Please create at least one NewsletterConfig in the database.");
      console.log("   You can do this via Prisma Studio or the API.\n");
      return;
    }

    // 2. Lancer la génération
    console.log("\n🔄 Generating pending newsletters...");
    await generatePendingNewsletters();

    // 3. Vérifier les jobs créés
    console.log("\n📊 Checking created jobs...");
    const recentJobs = await prisma.newsletterJob.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 60000), // Dernière minute
        },
      },
      include: {
        config: true,
        _count: {
          select: { items: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    console.log(`   Found ${recentJobs.length} newly created job(s)`);

    for (const job of recentJobs) {
      console.log(`\n   Job: ${job.id}`);
      console.log(`   Country: ${job.config.country}`);
      console.log(`   Status: ${job.status}`);
      console.log(`   Items: ${job._count.items}`);
      console.log(`   Scheduled: ${job.scheduledAt.toISOString()}`);
    }

    if (recentJobs.length > 0) {
      console.log("\n✅ Newsletter generation test completed successfully!");
      console.log("\n💡 Next steps:");
      console.log("   1. Check the jobs in Prisma Studio: npm run prisma:studio");
      console.log("   2. If REDIS_URL is configured, jobs will be processed automatically");
      console.log("   3. Check logs for newsletter sending status\n");
    } else {
      console.log("\n⚠️  No new jobs were created.");
      console.log("   This is normal if jobs were already created for this period.");
      console.log("   You can delete existing jobs and run this script again.\n");
    }
  } catch (error) {
    console.error("\n❌ Error during test:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
