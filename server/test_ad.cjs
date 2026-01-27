const { PrismaClient } = require('./node_modules/.prisma/client');

const prisma = new PrismaClient();

async function testAdCreate() {
  try {
    console.log('🧪 Test création annonce avec price...');
    
    const ad = await prisma.ad.create({
      data: {
        userId: '0263be64-9073-4303-a66b-1ffa3b5c7159',
        title: 'TEST Prix Functional',
        body: 'Verification du champ price',
        department: '33',
        sector: 'Immobilier',
        price: 250,
        country: 'France',
        ctaText: 'Tester',
      }
    });

    console.log('✅ SUCCÈS ! Annonce créée avec prix =', ad.price, '€');
    console.log('   → ID:', ad.id);
    console.log('   → Titre:', ad.title);

    await prisma.ad.delete({ where: { id: ad.id } });
    console.log('✅ Test nettoyé');

  } catch (error) {
    console.error('❌ ERREUR:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testAdCreate();
