const http = require('http');

const testData = {
  title: 'TEST API Prix 99€',
  body: 'Test de creation via API HTTP avec champ price',
  department: '33',
  sector: 'Immobilier',
  price: 99,
  country: 'France',
  ctaText: 'Tester',
  targetUrl: 'https://example.com'
};

const options = {
  hostname: 'localhost',
  port: 4000,
  path: '/ads',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Cookie': 'auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwMjYzYmU2NC05MDczLTQzMDMtYTY2Yi0xZmZhM2I1YzcxNTkiLCJyb2xlIjoiQURWRVJUSVNFUiIsImlhdCI6MTc2OTQ0NjI1NSwiZXhwIjoxNzcwMDUxMDU1fQ.-nwTfEsx67L0nklc0HtXSILON6NF1oU2YOy3sHSLNOs'
  }
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', data);
    
    if (res.statusCode === 201) {
      const ad = JSON.parse(data);
      console.log('\n✅ SUCCÈS ! Annonce créée :');
      console.log('   - ID:', ad.id);
      console.log('   - Titre:', ad.title);
      console.log('   - Prix:', ad.price, '€');
    } else {
      console.log('\n❌ ÉCHEC - Status:', res.statusCode);
      try {
        const err = JSON.parse(data);
        console.log('   Erreur:', err.message);
      } catch(e) {
        console.log('   Response:', data);
      }
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Erreur de requête:', error.message);
});

req.write(JSON.stringify(testData));
req.end();
