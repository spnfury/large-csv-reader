// Usage: node examples/node-quickstart.mjs path/to/file.csv
import { openAsBlob } from 'node:fs';
import { openLargeCsv } from '../src/index.js';

const path = process.argv[2];
if (!path) {
    console.error('Usage: node examples/node-quickstart.mjs path/to/file.csv');
    process.exit(1);
}

const csv = await openLargeCsv(await openAsBlob(path), {
    onProgress: (fraction, records) => {
        process.stderr.write(`\rIndexing ${Math.round(fraction * 100)}% · ${records.toLocaleString('en')} records`);
    },
});
process.stderr.write('\n');

console.log(`rows:      ${csv.rowCount.toLocaleString('en')}`);
console.log(`header:    ${csv.header.join(', ')}`);
console.log(`delimiter: ${JSON.stringify(csv.delimiter)}`);
console.log(`encoding:  ${csv.encoding}`);

const page = await csv.rows(1, 5);
console.log('\nfirst rows:');
for (const row of page) console.log(row.join(' | '));

const needle = csv.header[0] ? String((await csv.rows(1, 1))[0]?.[0] ?? '') : '';
if (needle) {
    const hits = await csv.search(needle, { limit: 3 });
    console.log(`\nsearch ${JSON.stringify(needle)}: ${hits.length} hit(s)`);
    for (const hit of hits) console.log(`  row ${hit.row}: ${hit.cells.join(' | ')}`);
}
