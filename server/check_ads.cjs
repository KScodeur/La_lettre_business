const { PrismaClient } = require('./node_modules/.prisma/client');
const prisma = new PrismaClient();

async function checkAds() {
  try {
    const ads = await prisma.ad.findMany({
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: {
        id: true,
        title: true,
        price: true,
        sector: true,
        status: true,
        createdAt: true,
      }
    });

    console.log('📋 Les 3 dernières annonces en base :\n');
    
    if (ads.length === 0) {
      console.log('❌ Aucune annonce trouvée');
      return;
    }

    ads.forEach((ad, i) => {
      console.log((i + 1) + '. ' + ad.title);
      console.log('   Prix: ' + (ad.price ? ad.price + ' €' : 'Non défini'));
      console.log('   Secteur: ' + ad.sector);
      console.log('   Status: ' + ad.status);
      console.log('   Créée le: ' + ad.createdAt.toLocaleString('fr-FR'));
      console.log('');
    });

    const adsWithPrice = await prisma.ad.count({
      where: { price: { not: null } }
    });
    
    const totalAds = await prisma.ad.count();
    
    console.log('📊 Statistiques :');
    console.log('   Total annonces: ' + totalAds);
    console.log('   Annonces avec prix: ' + adsWithPrice);
    console.log('   Annonces sans prix: ' + (totalAds - adsWithPrice));

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkAds();
