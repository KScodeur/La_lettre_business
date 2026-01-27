const http = require('http');
let csrfToken = null;

console.log('🧪 TEST API COMPLET : Création annonce via HTTP API...\n');

// 1. Get CSRF token
const getCsrf = () => {
  return new Promise((resolve, reject) => {
    const req = http.get('http://localhost:4000/auth/csrf', (res) => {
      let data = '';
      res.on('data', (d) => { data += d; });
      res.on('end', () => {
        if (res.statusCode === 200) {
          const response = JSON.parse(data);
          csrfToken = response.csrfToken;
          console.log('✅ CSRF Token:', csrfToken.substring(0, 15) + '...');
          resolve();
        } else {
          reject(new Error('CSRF failed: ' + res.statusCode));
        }
      });
    });
    req.on('error', reject);
  });
};

// 2. Create ad
const createAd = () => {
  return new Promise((resolve, reject) => {
    const testData = {
      title: 'TEST API HTTP 175€',
      body: 'Test complet via API HTTP avec champ price et transaction',
      department: '33',
      sector: 'Immobilier',
      price: 175,
      country: 'France',
      ctaText: 'Commander',
      targetUrl: 'https://example.com'
    };

    const options = {
      hostname: 'localhost',
      port: 4000,
      path: '/ads',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwMjYzYmU2NC05MDczLTQzMDMtYTY2Yi0xZmZhM2I1YzcxNTkiLCJyb2xlIjoiQURWRSVVJUSVNFUiIsImlhdCI6MTc2OTQ0NjI1NSwiZXhwIjoxNzcwMDUxMDU1fQ.-nwTfEsx67L0nklc0HtXSILON6NF1oU2YOy3sHSLNOs; _csrf=' + csrfToken,
        'x-csrf-token': csrfToken
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (d) => { data += d; });
      res.on('end', () => {
        console.log('\n📤 Status:', res.statusCode);
        
        if (res.statusCode === 201) {
          const ad = JSON.parse(data);
          console.log('✅ SUCCÈS API !');
          console.log('   → ID:', ad.id);
          console.log('   → Titre:', ad.title);
          console.log('   → Prix:', ad.price, '€');
          console.log('   → Statut:', ad.status);
          resolve(ad);
        } else if (res.statusCode === 500) {
          console.log('❌ ERREUR 500');
          try {
            const err = JSON.parse(data);
            console.log('   Message:', err.message);
            console.log('\n🔍 Détails de l\'erreur Prisma (extrait):');
            const details = err.message.match(/Unknown argument [`'](.+?)[`']\./);
            if (details) {
              console.log('   Champ inconnu:', details[1]);
            }
          } catch(e) {
            console.log('   Réponse:', data.substring(0, 300));
          }
          reject(new Error('API returned 500'));
        } else {
          console.log('❌ Status:', res.statusCode);
          reject(new Error('Unexpected status'));
        }
      });
    });
    
    req.on('error', reject);
    req.write(JSON.stringify(testData));
    req.end();
  });
};

// Execute test
getCsrf()
  .then(() => createAd())
  .then((ad) => {
    console.log('\n🎉 TEST RÉUSSI !');
    console.log('   L\'annonce a été créée via l\'API HTTP avec le prix !');
  })
  .catch((err) => {
    console.error('\n❌ TEST ÉCHOUÉ:', err.message);
  });
