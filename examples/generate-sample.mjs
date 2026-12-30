// Usage: node examples/generate-sample.mjs [path=sample.csv] [rows=10000]
import { writeFile } from 'node:fs/promises';

const path = process.argv[2] || 'sample.csv';
const rows = Number(process.argv[3] || 10_000);
if (!Number.isInteger(rows) || rows < 1) {
    console.error('rows must be a positive integer');
    process.exit(1);
}

const lines = ['id,name,note'];
for (let i = 1; i <= rows; i++) {
    const note = i % 7 === 0 ? '"multi\nline, ""quoted"""' : 'plain';
    lines.push(`${i},Name ${i},${note}`);
}

await writeFile(path, lines.join('\n') + '\n');
console.log(`Wrote ${rows.toLocaleString('en')} data rows to ${path}`);
