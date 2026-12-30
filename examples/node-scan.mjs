// Usage: node examples/node-scan.mjs path/to/file.csv
// Full-file scan with bounded memory: one decoded block at a time.
import { openAsBlob } from 'node:fs';
import { indexCsv, forEachBlock, parseCsv, detectEncoding, detectDelimiter, readRecordsText } from '../src/index.js';

const path = process.argv[2];
if (!path) {
    console.error('Usage: node examples/node-scan.mjs path/to/file.csv');
    process.exit(1);
}

const blob = await openAsBlob(path);
const encoding = await detectEncoding(blob);
const index = await indexCsv(blob);
const head = await readRecordsText(blob, index, 0, Math.min(index.records, 20), encoding);
const delimiter = detectDelimiter(head);

let records = 0;
let maxColumns = 0;
await forEachBlock(blob, index, (text) => {
    const rows = parseCsv(text, delimiter);
    records += rows.length;
    for (const row of rows) maxColumns = Math.max(maxColumns, row.length);
}, {
    encoding,
    onProgress: (fraction) => {
        process.stderr.write(`\rScanning ${Math.round(fraction * 100)}%`);
    },
});
process.stderr.write('\n');

console.log(`records:     ${records.toLocaleString('en')} (header included)`);
console.log(`max columns: ${maxColumns}`);
console.log(`delimiter:   ${JSON.stringify(delimiter)}`);
console.log(`encoding:    ${encoding}`);
