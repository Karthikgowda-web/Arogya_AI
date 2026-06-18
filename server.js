require('dotenv').config();
const path = require('path');
// Resolve the backend server entry point and start it
require(path.join(__dirname, 'backend', 'server.js'));
