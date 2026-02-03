#!/usr/bin/env node

/**
 * Script de test complet pour les newsletters
 * Teste toutes les fonctionnalités liées aux newsletters
 */

import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { config } from '../src/config.js';

const prisma = new PrismaClient();

// Configuration
const BASE_URL = 'https://dev3.business-newsletter.com';
const API_URL = `${BASE_URL}/api`;
const JWT_SECRET = config.JWT_SECRET;
const ADMIN_IMPORT_TOKEN = config.ADMIN_IMPORT_TOKEN ?? 'test-import-token-12345'; // Token qui contourne CSRF

// Variable pour stocker le token CSRF
let csrfToken: string | null = null;

// Couleurs ANSI
const GREEN = '\x1b[0;32m';
const RED = '\x1b[0;31m';
const YELLOW = '\x1b[1;33m';
const NC = '\x1b[0m';

// Compteurs
let testsPassed = 0;
let testsFailed = 0;

interface TestResult {
  name: string;
  passed: boolean;
  httpCode: number;
  response?: any;
  error?: string;
}

/**
 * Test un endpoint API
 */
async function testEndpoint(
  name: string,
  endpoint: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  data?: any,
  token?: string
): Promise<TestResult> {
  try {
    const headers: Record<string, string> = {};

    if (data) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Pour les méthodes qui modifient les données, utiliser le token d'import admin qui contourne CSRF
    if (method !== 'GET' && method !== 'HEAD') {
      headers['X-Admin-Import-Token'] = ADMIN_IMPORT_TOKEN;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    const httpCode = response.status;
    let responseData: any;

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    const passed = httpCode >= 200 && httpCode < 300;

    if (passed) {
      console.log(`${GREEN}✓ PASS${NC} ${name} (HTTP ${httpCode})`);
      testsPassed++;
    } else {
      console.log(`${RED}✗ FAIL${NC} ${name} (HTTP ${httpCode})`);
      console.log(`  Response: ${JSON.stringify(responseData).substring(0, 200)}`);
      testsFailed++;
    }

    return { name, passed, httpCode, response: responseData };
  } catch (error: any) {
    console.log(`${RED}✗ FAIL${NC} ${name} - Error: ${error.message}`);
    testsFailed++;
    return { name, passed: false, httpCode: 0, error: error.message };
  }
}

/**
 * Récupérer le token CSRF
 */
async function fetchCsrfToken(token: string): Promise<Map<string, string>> {
  try {
    const response = await fetch(`${API_URL}/auth/csrf`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Important pour recevoir les cookies
    });

    if (response.ok) {
      const data = await response.json();
      csrfToken = data.csrfToken || null;
      if (csrfToken) {
        console.log(`${GREEN}Token CSRF récupéré${NC}`);
      }
    } else {
      console.warn(`${YELLOW}Impossible de récupérer le token CSRF${NC}`);
    }
  } catch (error: any) {
    console.warn(`${YELLOW}Erreur lors de la récupération du token CSRF: ${error.message}${NC}`);
  }
}

/**
 * Fonction principale
 */
async function main() {
  console.log('==========================================');
  console.log('TEST COMPLET DES NEWSLETTERS');
  console.log('==========================================\n');

  // 1. Générer un token admin
  console.log('1. Génération du token admin...');
  const adminUser = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
  });

  if (!adminUser) {
    console.error(`${RED}Aucun utilisateur admin trouvé${NC}`);
    process.exit(1);
  }

  const adminToken = jwt.sign(
    { sub: adminUser.id, role: 'ADMIN' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  console.log(`${GREEN}Token admin généré${NC}`);
  console.log(`${GREEN}Utilisation du token ADMIN_IMPORT pour contourner CSRF${NC}\n`);

  // ============================================================
  // TEST 1: Configuration des newsletters
  // ============================================================
  console.log('==========================================');
  console.log('2. TESTS DES CONFIGURATIONS');
  console.log('==========================================\n');

  await testEndpoint(
    'Lister les configs de newsletters',
    '/newsletters/configs',
    'GET',
    undefined,
    adminToken
  );

  await testEndpoint(
    'Mettre à jour la config FR (daily)',
    '/newsletters/configs/test-config-fr-daily',
    'PATCH',
    {
      frequency: 'daily',
      day: null,
      time: '09:00',
      timezone: 'Europe/Paris',
      active: true,
    },
    adminToken
  );

  await testEndpoint(
    'Mettre à jour la config BE (weekly)',
    '/newsletters/configs/test-config-be-weekly',
    'PATCH',
    {
      frequency: 'weekly',
      day: 'Tuesday',
      time: '08:00',
      timezone: 'Europe/Brussels',
      active: true,
    },
    adminToken
  );

  // ============================================================
  // TEST 2: Prévisualisation
  // ============================================================
  console.log('\n==========================================');
  console.log('3. TESTS DE PRÉVISUALISATION');
  console.log('==========================================\n');

  await testEndpoint(
    'Prévisualiser les items (75)',
    '/newsletters/preview',
    'POST',
    { departmentCode: '75', country: 'FR' },
    adminToken
  );

  await testEndpoint(
    'Prévisualiser le HTML (75)',
    '/newsletters/preview-html',
    'POST',
    { departmentCode: '75', country: 'FR' },
    adminToken
  );

  // ============================================================
  // TEST 3: Jobs de newsletter
  // ============================================================
  console.log('\n==========================================');
  console.log('4. TESTS DES JOBS');
  console.log('==========================================\n');

  const jobsResult = await testEndpoint(
    'Lister les jobs',
    '/newsletters/jobs',
    'GET',
    undefined,
    adminToken
  );

  if (jobsResult.response && Array.isArray(jobsResult.response) && jobsResult.response.length > 0) {
    const firstJob = jobsResult.response[0];

    await testEndpoint(
      `Récupérer le HTML du job ${firstJob.id.substring(0, 8)}...`,
      `/newsletters/jobs/${firstJob.id}/html`,
      'GET',
      undefined,
      adminToken
    );

    await testEndpoint(
      `Exporter le job ${firstJob.id.substring(0, 8)}...`,
      `/newsletters/jobs/${firstJob.id}/export`,
      'GET',
      undefined,
      adminToken
    );
  } else {
    console.log(`${YELLOW}Aucun job trouvé pour les tests HTML/export${NC}`);
  }

  // ============================================================
  // TEST 4: Templates
  // ============================================================
  console.log('\n==========================================');
  console.log('5. TESTS DES TEMPLATES');
  console.log('==========================================\n');

  await testEndpoint(
    'Lister les templates',
    '/templates',
    'GET',
    undefined,
    adminToken
  );

  await testEndpoint(
    'Récupérer le template actif',
    '/templates/active',
    'GET',
    undefined,
    adminToken
  );

  // ============================================================
  // TEST 5: Tests avec data de test
  // ============================================================
  console.log('\n==========================================');
  console.log('6. TESTS AVEC DONNÉES DE TEST');
  console.log('==========================================\n');

  const departments = ['69', '13', '31', '33', '06'];
  for (const dept of departments) {
    await testEndpoint(
      `Prévisualiser pour département ${dept}`,
      '/newsletters/preview',
      'POST',
      { departmentCode: dept, country: 'FR' },
      adminToken
    );
  }

  await testEndpoint(
    'Prévisualiser pour BE/Bruxelles',
    '/newsletters/preview',
    'POST',
    { departmentCode: 'BRU', country: 'BE' },
    adminToken
  );

  // ============================================================
  // TEST 6: Créer et envoyer une newsletter
  // ============================================================
  console.log('\n==========================================');
  console.log('7. TEST D\'ENVOI DE NEWSLETTER');
  console.log('==========================================\n');

  const sendResult = await testEndpoint(
    'Créer et mettre en queue une newsletter (75)',
    '/newsletters/send',
    'POST',
    { departmentCode: '75', country: 'FR' },
    adminToken
  );

  // ============================================================
  // RÉSUMÉ
  // ============================================================
  console.log('\n==========================================');
  console.log('RÉSUMÉ DES TESTS');
  console.log('==========================================\n');
  console.log(`Tests réussis: ${GREEN}${testsPassed}${NC}`);
  console.log(`Tests échoués: ${RED}${testsFailed}${NC}`);
  console.log(`Total: ${testsPassed + testsFailed}\n`);

  if (testsFailed === 0) {
    console.log(`${GREEN}✓ Tous les tests sont passés !${NC}`);
  } else {
    console.log(`${RED}✗ Certains tests ont échoué${NC}`);
  }

  await prisma.$disconnect();

  process.exit(testsFailed === 0 ? 0 : 1);
}

// Exécuter les tests
main().catch((error) => {
  console.error('Erreur fatale:', error);
  process.exit(1);
});
