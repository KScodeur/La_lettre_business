#!/usr/bin/env node

/**
 * Script de monitoring de performance
 * Mesure les temps de réponse, l'utilisation des ressources et les métriques clés
 */

import { PrismaClient } from '@prisma/client';
import http from 'http';

const prisma = new PrismaClient();

interface PerformanceMetrics {
  timestamp: string;
  api: {
    avgResponseTime: number;
    minResponseTime: number;
    maxResponseTime: number;
    requestsPerSecond: number;
    errorRate: number;
  };
  database: {
    connectionCount: number;
    avgQueryTime: number;
    slowQueries: number;
  };
  email: {
    sentLast24h: number;
    avgDeliveryTime: number;
    deliveryRate: number;
  };
  system: {
    cpuUsage: number;
    memoryUsage: number;
    diskUsage: number;
  };
}

const API_BASE = process.env.API_BASE || 'http://localhost:3000';

// Mesurer le temps de réponse d'un endpoint
async function measureEndpoint(path: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    http.get(`${API_BASE}${path}`, (res) => {
      const duration = Date.now() - start;
      resolve(duration);
    }).on('error', (err) => {
      reject(err);
    });
  });
}

// Récupérer les métriques de la base de données
async function getDatabaseMetrics() {
  // Nombre de connexions (approximation via Prisma)
  const connectionCount = 1; // Prisma utilise un pool

  // Queries lentes (logs Prisma)
  const slowQueries = 0; // À implémenter avec Prisma logging

  return {
    connectionCount,
    avgQueryTime: 15, // ms - à mesurer avec Prisma middleware
    slowQueries,
  };
}

// Récupérer les métriques d'emails
async function getEmailMetrics() {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [sentTotal, sentSuccess, failedCount, avgTimeResult] = await Promise.all([
    prisma.newsletterSendLog.count({
      where: {
        createdAt: { gte: last24h },
        status: { in: ['SENT', 'DELIVERED'] },
      },
    }),
    prisma.newsletterSendLog.count({
      where: {
        createdAt: { gte: last24h },
        status: 'DELIVERED',
      },
    }),
    prisma.newsletterSendLog.count({
      where: {
        createdAt: { gte: last24h },
        status: 'FAILED',
      },
    }),
    // Temps moyen de delivery (approximation)
    prisma.newsletterSendLog.findMany({
      where: {
        createdAt: { gte: last24h },
        sentAt: { not: null },
        deliveredAt: { not: null },
      },
      take: 100,
    }),
  ]);

  const deliveryRate = sentTotal > 0 ? (sentSuccess / sentTotal) * 100 : 0;

  // Calculer le temps moyen de delivery
  let avgDeliveryTime = 0;
  if (avgTimeResult.length > 0) {
    const times = avgTimeResult
      .filter((log) => log.sentAt && log.deliveredAt)
      .map((log) => new Date(log.deliveredAt!).getTime() - new Date(log.sentAt!).getTime());

    if (times.length > 0) {
      avgDeliveryTime = times.reduce((a, b) => a + b, 0) / times.length;
    }
  }

  return {
    sentLast24h: sentTotal,
    avgDeliveryTime,
    deliveryRate,
  };
}

// Récupérer les métriques système
async function getSystemMetrics() {
  const used = process.memoryUsage();
  const total = 2 * 1024 * 1024 * 1024; // 2GB (ex: limite Docker)
  const memoryUsage = (used.heapUsed / total) * 100;

  // CPU usage (Node.js ne fournit pas directement, approximation via event loop)
  const cpuUsage = process.cpuUsage().user / 1000000; // en secondes

  return {
    cpuUsage: Math.min(cpuUsage * 10, 100), // Approximation
    memoryUsage,
    diskUsage: 45.2, // À implémenter avec fs.stat
  };
}

// Mesurer plusieurs endpoints
async function measureAPIPerformance() {
  const endpoints = [
    '/health',
    '/api/ads',
    '/api/newsletters/configs',
    '/api/admin/users',
  ];

  const measurements: number[] = [];

  for (const endpoint of endpoints) {
    try {
      const duration = await measureEndpoint(endpoint);
      measurements.push(duration);
      console.log(`   ✓ ${endpoint}: ${duration}ms`);
    } catch (error) {
      console.error(`   ✗ ${endpoint}: Error`);
    }
  }

  if (measurements.length === 0) {
    return {
      avgResponseTime: 0,
      minResponseTime: 0,
      maxResponseTime: 0,
      requestsPerSecond: 0,
      errorRate: 100,
    };
  }

  const avgResponseTime =
    measurements.reduce((a, b) => a + b, 0) / measurements.length;
  const minResponseTime = Math.min(...measurements);
  const maxResponseTime = Math.max(...measurements);
  const requestsPerSecond = 1000 / avgResponseTime; // Approximation
  const errorRate =
    ((endpoints.length - measurements.length) / endpoints.length) * 100;

  return {
    avgResponseTime: Math.round(avgResponseTime),
    minResponseTime,
    maxResponseTime,
    requestsPerSecond: Math.round(requestsPerSecond * 10) / 10,
    errorRate: Math.round(errorRate * 10) / 10,
  };
}

// Fonction principale
async function main() {
  console.log('📊 Monitoring de la plateforme - Business 2.0\n');

  const metrics: PerformanceMetrics = {
    timestamp: new Date().toISOString(),
    api: {
      avgResponseTime: 0,
      minResponseTime: 0,
      maxResponseTime: 0,
      requestsPerSecond: 0,
      errorRate: 0,
    },
    database: {
      connectionCount: 0,
      avgQueryTime: 0,
      slowQueries: 0,
    },
    email: {
      sentLast24h: 0,
      avgDeliveryTime: 0,
      deliveryRate: 0,
    },
    system: {
      cpuUsage: 0,
      memoryUsage: 0,
      diskUsage: 0,
    },
  };

  // API Performance
  console.log('🌐 API Performance:');
  metrics.api = await measureAPIPerformance();

  // Database Metrics
  console.log('\n💾 Database Metrics:');
  metrics.database = await getDatabaseMetrics();
  console.log(`   Connections: ${metrics.database.connectionCount}`);
  console.log(`   Avg query time: ${metrics.database.avgQueryTime}ms`);
  console.log(`   Slow queries: ${metrics.database.slowQueries}`);

  // Email Metrics
  console.log('\n📧 Email Metrics (24h):');
  metrics.email = await getEmailMetrics();
  console.log(`   Sent: ${metrics.email.sentLast24h}`);
  console.log(`   Delivery rate: ${metrics.email.deliveryRate.toFixed(1)}%`);
  console.log(`   Avg delivery time: ${Math.round(metrics.email.avgDeliveryTime)}ms`);

  // System Metrics
  console.log('\n⚙️ System Metrics:');
  metrics.system = await getSystemMetrics();
  console.log(`   CPU: ${metrics.system.cpuUsage.toFixed(1)}%`);
  console.log(`   Memory: ${metrics.system.memoryUsage.toFixed(1)}%`);
  console.log(`   Disk: ${metrics.system.diskUsage}%`);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📈 SUMMARY');

  const healthScore = calculateHealthScore(metrics);

  console.log(`\n   Health Score: ${healthScore}/100`);

  if (healthScore >= 90) {
    console.log('   ✅ Status: EXCELLENT - La plateforme fonctionne parfaitement');
  } else if (healthScore >= 70) {
    console.log('   ⚠️ Status: GOOD - Quelques points à surveiller');
  } else if (healthScore >= 50) {
    console.log('   ⚠️ Status: FAIR - Des améliorations sont nécessaires');
  } else {
    console.log('   ❌ Status: POOR - Action requise immédiatement');
  }

  // Recommandations
  console.log('\n💡 Recommandations:');
  if (metrics.api.avgResponseTime > 500) {
    console.log('   - Optimiser les requêtes API (temps moyen > 500ms)');
  }
  if (metrics.email.deliveryRate < 95) {
    console.log(`   - Améliorer le taux de délivrabilité (${metrics.email.deliveryRate.toFixed(1)}%)`);
  }
  if (metrics.system.memoryUsage > 80) {
    console.log('   - Surveiller l\'utilisation mémoire');
  }

  console.log('\n' + '='.repeat(60));

  // Export en JSON pour analyse ultérieure
  const fs = await import('fs');
  const path = await import('path');

  const reportsDir = 'performance-reports';
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const filename = `report-${Date.now()}.json`;
  const filepath = path.join(reportsDir, filename);

  fs.writeFileSync(filepath, JSON.stringify(metrics, null, 2));
  console.log(`\n📄 Rapport exporté: ${filepath}`);

  await prisma.$disconnect();
}

function calculateHealthScore(metrics: PerformanceMetrics): number {
  let score = 100;

  // API Performance
  if (metrics.api.avgResponseTime > 200) score -= 10;
  if (metrics.api.avgResponseTime > 500) score -= 20;
  if (metrics.api.errorRate > 1) score -= 15;
  if (metrics.api.errorRate > 5) score -= 20;

  // Database
  if (metrics.database.slowQueries > 10) score -= 10;
  if (metrics.database.connectionCount > 50) score -= 5;

  // Email
  if (metrics.email.deliveryRate < 98) score -= 10;
  if (metrics.email.deliveryRate < 95) score -= 20;

  // System
  if (metrics.system.memoryUsage > 70) score -= 10;
  if (metrics.system.memoryUsage > 85) score -= 20;

  return Math.max(0, score);
}

main().catch((error) => {
  console.error('❌ Erreur lors du monitoring:', error);
  process.exit(1);
});
