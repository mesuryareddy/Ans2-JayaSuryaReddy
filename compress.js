const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

// Input and output paths
const inputPath = path.join(__dirname, 'public', 'airbnb_with_photos.json');
const outputPath = path.join(__dirname, 'public', 'airbnb_with_photos.json.gz');

// Create a readable stream, compress using gzip, and write to output
const gzip = zlib.createGzip();
const input = fs.createReadStream(inputPath);
const output = fs.createWriteStream(outputPath);

input.pipe(gzip).pipe(output);

output.on('finish', () => {
  console.log('✅ JSON file compressed successfully:', outputPath);
});
