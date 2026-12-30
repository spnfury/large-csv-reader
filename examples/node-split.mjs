// Usage: node examples/node-split.mjs path/to/file.csv [rowsPerPart]
import { openAsBlob } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { openLargeCsv, EXCEL_MAX_ROWS } from '../src/index.js';

const path = process.argv[2];
const rowsPerPart = process.argv[3] ? Number(process.argv[3]) : EXCEL_MAX_ROWS - 1;
if (!path || !Number.isInteger(rowsPerPart) || rowsPerPart < 1) {
    console.error('Usage: node examples/node-split.mjs path/to/file.csv [rowsPerPart]');
    process.exit(1);
}

const csv = await openLargeCsv(await openAsBlob(path));
const stem = basename(path).replace(/\.[^.]+$/, '');
let n = 0;

for await (const part of csv.split(rowsPerPart)) {
    n++;
    const out = `${stem}-part-${n}.csv`;
    await writeFile(out, Buffer.from(await part.arrayBuffer()));
    console.log(`wrote ${out} (${part.size.toLocaleString('en')} bytes)`);
}

console.log(`${csv.rowCount.toLocaleString('en')} data rows → ${n} file(s)`);
