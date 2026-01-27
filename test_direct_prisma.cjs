const { PrismaClient } = require('./server/node_modules/.prisma/client');
const prisma = new PrismaClient();

async function testComplete() {
  try {
    console.log('🧪 TEST COMPLET : Simulation création annonce...\n');
    
    const user = await prisma.user.findUnique({
      where: { id: '0263be64-9073-4303-a66b-1ffa3b5c7159' }
    });
    
    if (!user) {
      console.log('❌ Utilisateur non trouvé');
      return;
    }
    console.log('✅ Utilisateur:', user.name, '(' + user.credits + ' crédits)');
    
    const ad = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: '0263be64-9073-4303-a66b-1ffa3b5c7159', credits: { gt: 0 } },
        data: { credits: { decrement: 1 } }
      });
      
      if (updated.count === 0) {
        throw new Error('Crédits insuffisants');
      }
      
      return tx.ad.create({
        data: {
          userId: '0263be64-9073-4303-a66b-1ffa3b5c7159',
          title: 'TEST Via Prisma 299€',
          body: 'Test complet avec transaction Prisma',
          department: '33',
          sector: 'Immobilier',
          country: 'France',
          ctaText: 'Acheter maintenant',
          price: 299,
          status: 'PUBLISHED'
        }
      });
    });
    
    console.log('\n✅ SUCCÈS !');
    console.log('   → Titre:', ad.title);
    console.log('   → Prix:', ad.price, '€');
    console.log('   → Statut:', ad.status);
    console.log('   → ID:', ad.id);
    
    const verification = await prisma.ad.findUnique({
      where: { id: ad.id },
      select: { id: true, title: true, price: true }
    });
    
    console.log('\n✅ Vérification base:', verification ? 'OK (prix=' + verification.price + '€)' : 'FAIL');
    
    // Cleanup
    await prisma.ad.delete({ where: { id: ad.id } });
    console.log('✅ Test nettoyé (annonce supprimée)');
    
    const countWithPrice = await prisma.ad.count({ where: { price: { not: null } } });
    console.log('📊 Annonces avec prix en base:', countWithPrice);
    
  } catch (error) {
    console.error('\n❌ ERREUR:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testComplete();
