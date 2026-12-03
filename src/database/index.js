const mongoose = require('mongoose');
const dns = require('dns');
require('dotenv').config();

if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(',').map(s => s.trim()));
}

if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not defined on the enviroment variables.');
    process.exit(1);
}

module.exports = mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 15000
}).then(() => {
    console.log('Successfully connected to MongoDB.');
});