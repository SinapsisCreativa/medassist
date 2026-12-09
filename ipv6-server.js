const http = require('http');

// Set HOSTNAME to :: to listen on IPv6
process.env.HOSTNAME = '::';

// Load the standalone server
require('./.next/standalone/server.js');
