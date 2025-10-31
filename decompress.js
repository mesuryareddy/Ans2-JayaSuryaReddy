const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const compressedPath = path.join(__dirname, 'public', 'airbnb_with_photos.json.gz');
const decompressedPath = path.join(__dirname, 'public', 'airbnb_with_photos_uncompressed.json');

const gunzip = zlib.createGunzip();
const input = fs.createReadStream(compressedPath);
const output = fs.createWriteStream(decompressedPath);

input.pipe(gunzip).pipe(output);

output.on('finish', () => {
  console.log('✅ JSON file decompressed successfully:', decompressedPath);
});
