// Simple JWT token generator for import script
const jwt = require('jsonwebtoken');

const payload = {
  userId: 'import-admin',
  email: 'import@admin.local',
  role: 'super_admin'
};

const secret = 'your-jwt-secret-here';
const token = jwt.sign(payload, secret, { expiresIn: '1h' });

console.log('Bearer', token);