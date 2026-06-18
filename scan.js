const fs = require('fs');
const path = require('path');

const patterns = [
  /gsk_[a-zA-Z0-9]{20,}/i,
  /AQ\.[a-zA-Z0-9_-]{20,}/i,
  /mongodb\+srv:\/\/[^\s]+/i,
  /ea640b81-f94b-4d2a-8345-3bb9411d0bd1/i,
  /0a0fa67d-7fad-4d3e-8f4e-a5856864f7d5/i,
  /arogya_secret_session_token_key_99/i
];

function scanDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file === 'node_modules' || file === '.git' || file === 'scan.js') {
        continue;
      }
      scanDir(fullPath);
    } else {
      // Skip binary files if possible, or large files that we don't want to load fully
      if (file.endsWith('.pdf') || file.endsWith('.png') || file.endsWith('.jpg') || file.endsWith('.zip')) {
        continue;
      }
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        patterns.forEach(pattern => {
          const match = content.match(pattern);
          if (match) {
            console.log(`FOUND MATCH in ${fullPath}: ${match[0]} (Pattern: ${pattern})`);
          }
        });
      } catch (err) {
        // Ignore files we cannot read
      }
    }
  }
}

console.log('Starting workspace scan...');
scanDir(__dirname);
console.log('Scan finished.');
