// Builds lockdown.min.enc.js: the minified build wrapped in a percent-encoded eval, as published before.
const fs = require('fs');
const src = fs.readFileSync('lockdown.min.js', 'utf8');
const hex = Buffer.from(src, 'utf8').toString('hex').replace(/../g, '%$&');
fs.writeFileSync('lockdown.min.enc.js', `eval(decodeURIComponent('${hex}'));\n`);
