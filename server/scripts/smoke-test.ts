#!/usr/bin/env node

/**
 * Smoke Test - Validation rapide de tous les composants
 * À exécuter après chaque déploiement
 */

import http from 'http';
import { PrismaClient } from '@prisma/client';

const API_BASE = process.env.API_BASE || 'http://localhost:3000';

const prisma = new PrismaClient();

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  error?: string;
}

const results: TestResult[] = [];

async function runTest(
  name: string,
  testFn: () => Promise<void>
): Promise<TestResult> {
  const start = Date.now();

  try {
    await testFn();
    const duration = Date.now() - start;
    const result: TestResult = { name, passed: true, duration };
    results.push(result);
    console.log(`   ✅ ${name} (${duration}ms)`);
    return result;
  } catch (error: any) {
    const duration = Date.now() - start;
    const result: TestResult = {
      name,
      passed: false,
      duration,
      error: error.message,
    };
    results.push(result);
    console.log(`   ❌ ${name} (${duration}ms) - ${error.message}`);
    return result;
  }
}

// Tests de connectivité
async function testDatabaseConnection() {
  await prisma.$queryRaw`SELECT 1`;
}

async function testAPIHealth() {
  return new Promise<void>((resolve, reject) => {
    http.get(`${API_BASE}/health`, (res) => {
      if (res.statusCode === 200) resolve();
      else reject(new Error(`Status ${res.statusCode}`));
    }).on('error', reject);
  });
}

async function testAPIAdsEndpoint() {
  return new Promise<void>((resolve, reject) => {
    http.get(`${API_BASE}/api/ads`, (res) => {
      if (res.statusCode === 200) resolve();
      else reject(new Error(`Status ${res.statusCode}`));
    }).on('error', reject);
  });
}

// Tests de données
async function testUsersExist() {
  const count = await prisma.user.count();
  if (count === 0) throw new Error('Aucun utilisateur trouvé');
}

async function testAdsExist() {
  const count = await prisma.ad.count();
  if (count === 0) throw new Error('Aucune annonce trouvée');
}

async function testSubscribersExist() {
  const count = await prisma.subscriber.count();
  if (count === 0) throw new Error('Aucun abonné trouvé');
}

async function testNewsletterConfigsExist() {
  const count = await prisma.newsletterConfig.count();
  if (count === 0) throw new Error('Aucune config newsletter trouvée');
}

async function testEmailProvidersExist() {
  const count = await prisma.emailProvider.count();
  if (count === 0) throw new Error('Aucun provider email trouvé');
}

// Tests de configuration
async function testEnvironmentVariables() {
  const required = ['DATABASE_URL', 'JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Variables manquantes: ${missing.join(', ')}`);
  }
}

async function testRedisConnection() {
  if (!process.env.REDIS_URL) {
    console.warn('   ⚠️ Redis non configuré (optionnel)');
    return;
  }
  // Test Redis connection if ioredis is available
}

// Fonction principale
async function main() {
  console.log('🔥 Smoke Test - Business 2.0\n');
  console.log('Tests de connectivité:\n');

  await runTest('Database Connection', testDatabaseConnection);
  await runTest('API Health Check', testAPIHealth);
  await runTest('API Ads Endpoint', testAPIAdsEndpoint);

  console.log('\nTests de données:\n');

  await runTest('Users exist', testUsersExist);
  await runTest('Ads exist', testAdsExist);
  await runTest('Subscribers exist', testSubscribersExist);
  await runTest('Newsletter configs exist', testNewsletterConfigsExist);
  await runTest('Email providers exist', testEmailProvidersExist);

  console.log('\nTests de configuration:\n');

  await runTest('Environment variables', testEnvironmentVariables);
  await runTest('Redis connection', testRedisConnection);

  // Résultats
  console.log('\n' + '='.repeat(60));
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const totalDuration = results.reduce((sum, r) => sum + r.duration, 0);

  console.log(`\n📊 Résultats: ${passed}/${results.length} tests passés`);
  console.log(`⏱️ Durée totale: ${totalDuration}ms`);

  if (failed > 0) {
    console.log('\n❌ Tests échoués:');
    results
      .filter((r) => !r.passed)
      .forEach((r) => {
        console.log(`   - ${r.name}: ${r.error}`);
      });
    process.exit(1);
  } else {
    console.log('\n✅ Tous les tests sont passés !');
    console.log('\n🚀 La plateforme est prête à être utilisée.');
  }

  console.log('='.repeat(60));

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error('\n❌ Erreur critique:', error);
  process.exit(1);
});
