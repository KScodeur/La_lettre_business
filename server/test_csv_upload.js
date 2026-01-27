import fs from 'fs';
import http from 'http';

// Read the test CSV file
const csvContent = fs.readFileSync('/var/www/html/LLB-v2/test_simple_valid.csv');

// Create a multipart/form-data boundary
const boundary = '----WebKitFormBoundary' + Date.now();

// Build the multipart body
let body = '';
body += `--${boundary}\r\n`;
body += `Content-Disposition: form-data; name="file"; filename="test.csv"\r\n`;
body += `Content-Type: text/csv\r\n\r\n`;
body += csvContent;
body += `\r\n`;
body += `--${boundary}--\r\n`;

const options = {
  hostname: 'localhost',
  port: 4000,
  path: '/affiliates/import/csv',
  method: 'POST',
  headers: {
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Authorization': 'Bearer ' + (process.env.TEST_TOKEN || 'test-token'),
    'Content-Length': Buffer.byteLength(body)
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', data);
  });
});

req.on('error', (e) => console.error('Error:', e.message));
req.write(body);
req.end();
