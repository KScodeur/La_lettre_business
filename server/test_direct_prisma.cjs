const { PrismaClient } = require('./server/node_modules/.prisma/client');
const prisma = new PrismaClient();

async function testComplete() {
  try {
    console.log('🧪 TEST COMPLET : Simulation création annonce...\n');
    
    // 1. Vérifier l'utilisateur
    const user = await prisma.user.findUnique({
      where: { id: '0263be64-9073-4303-a66b-1ffa3b5c7159' }
    });
    
    if (!user) {
      console.log('❌ Utilisateur non trouvé');
      return;
    }
    console.log('✅ Utilisateur trouvé:', user.name);
    console.log('   Crédits avant:', user.credits);
    
    // 2. Créer l'annonce avec price
    const ad = await prisma.$transaction(async (tx) => {
      // Décrémenter les crédits
      const updated = await tx.user.updateMany({
        where: { id: '0263be64-9073-4303-a66b-1ffa3b5c7159', credits: { gt: 0 } },
        data: { credits: { decrement: 1 } }
      });
      
      if (updated.count === 0) {
        throw new Error('Crédits insuffisants');
      }
      
      // Créer l'annonce
      return tx.ad.create({
        data: {
          userId: '0263be64-9073-4303-a66b-1ffa3b5c7159',
          title: 'TEST Via Prisma Direct 299€',
          body: 'Test complet avec champ price, credits decrementes, etc.',
          department: '33',
          sector: 'Immobilier',
          country: 'France',
          ctaText: 'Acheter maintenant',
          price: 299,
          status: 'PUBLISHED'
        }
      });
    });
    
    console.log('\n✅ SUCCÈS TOTAL !');
    console.log('   → Annonce créée:');
    console.log('     • ID:', ad.id);
    console.log('     • Titre:', ad.title);
    console.log('     • Prix:', ad.price, '€');
    console.log('     • Statut:', ad.status);
    console.log('\n📊 Vérifications en base...');
    
    // Vérifier que l'annonce existe bien
    const verification = await prisma.ad.findUnique({
      where: { id: ad.id },
      select: { id: true, title: true, price: true, status: true }
    });
    
    if (verification && verification.price === 299) {
      console.log('✅ Annonce vérifiée en base avec prix =', verification.price, '€');
    } else {
      console.log('❌ Problème de vérification');
    }
    
    // Compter les annonces avec prix
    const countWithPrice = await prisma.ad.count({
      where: { price: { not: null } }
    });
    console.log('📊 Total annonces avec prix en base:', countWithPrice);
    
  } catch (error) {
    console.error('\n❌ ERREUR:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testComplete();
