const http = require('http');

let csrfToken = null;

// 1. Récupérer le token CSRF
http.get('http://localhost:4000/auth/csrf', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    if (res.statusCode === 200) {
      const response = JSON.parse(data);
      csrfToken = response.csrfToken;
      console.log('✅ Token CSRF obtenu:', csrfToken.substring(0, 20) + '...');
      
      // 2. Créer l'annonce avec le token CSRF
      createAd();
    } else {
      console.log('❌ Erreur récupération CSRF:', res.statusCode);
    }
  });
});

function createAd() {
  const testData = {
    title: 'TEST API Prix 150€',
    body: 'Test creation avec token CSRF valide',
    department: '33',
    sector: 'Immobilier',
    price: 150,
    country: 'France',
    ctaText: 'Acheter',
    targetUrl: 'https://example.com'
  };

  const options = {
    hostname: 'localhost',
    port: 4000,
    path: '/ads',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': 'auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwMjYzYmU2NC05MDczLTQzMDMtYTY2Yi0xZmZhM2I1YzcxNTkiLCJyb2xlIjoiQURWRVJUSVNFUiIsImlhdCI6MTc2OTQ0NjI1NSwiZXhwIjoxNzcwMDUxMDU1fQ.-nwTfEsx67L0nklc0HtXSILON6NF1oU2YOy3sHSLNOs; _csrf=' + csrfToken,
      'x-csrf-token': csrfToken
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      console.log('\n📤 Status:', res.statusCode);
      
      if (res.statusCode === 201) {
        const ad = JSON.parse(data);
        console.log('✅ SUCCÈS ! Annonce créée avec prix =', ad.price, '€');
        console.log('   → ID:', ad.id);
        console.log('   → Titre:', ad.title);
        console.log('   → Secteur:', ad.sector);
        console.log('   → Status:', ad.status);
      } else {
        console.log('❌ ÉCHEC - Status:', res.statusCode);
        try {
          const err = JSON.parse(data);
          console.log('   Message:', err.message);
        } catch(e) {
          console.log('   Response:', data.substring(0, 500));
        }
      }
    });
  });

  req.on('error', (error) => {
    console.error('❌ Erreur:', error.message);
  });

  req.write(JSON.stringify(testData));
  req.end();
}
