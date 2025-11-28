const functions = require('firebase-functions');
const app = require('./server/index');

exports.api = functions.https.onRequest(app);
