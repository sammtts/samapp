const mongoose = require('mongoose');
const dns = require('dns');
require('dotenv').config();

dns.setServers(['1.1.1.1', '8.8.8.8']); // for some reason, MongoDB won't connect from my house without Cloudflare DNS

if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not defined on the enviroment variables.');
    process.exit(1);
}

module.exports = mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 15000
}).then(() => {
    console.log('Successfully connected to MongoDB.');
});