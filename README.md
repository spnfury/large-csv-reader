# large-csv-reader

Open, page through, search, slice and split **multi-gigabyte CSV files** in the browser or in Node.js without loading them into memory. Zero dependencies, ESM, with TypeScript definitions.

```js
import { openLargeCsv } from 'large-csv-reader';

const csv = await openLargeCsv(file);          // a File from <input type="file"> or drag & drop
console.log(csv.rowCount, csv.header);          // 18402117 ['id', 'date', ...]
const rows = await csv.rows(5_000_000, 100);    // 100 parsed rows starting at row 5,000,000
const hits = await csv.search('C-88213');       // [{ row: 1234567, cells: [...] }, ...]
const sample = await csv.slice(1, 10_000);      // Blob: header + first 10,000 rows
for await (const part of csv.split()) { /* Blobs of 1,048,575 rows: each one opens in Excel */ }
```

**Live demo:** [csvcreator.com/en/large-csv-viewer](https://csvcreator.com/en/large-csv-viewer) is built on this library. Need a big file to try it? [Generate a sample CSV with up to 5 million rows](https://csvcreator.com/en/large-sample-csv-files) in your browser.

## Why

Excel stops at 1,048,576 rows, text editors freeze on files of a few hundred megabytes, and parsing a 2 GB CSV with a regular parser in the browser means holding the whole file, and every row object, in memory. Most of the time you only need to look at some rows, find a few, or cut the file into pieces.

`large-csv-reader` indexes the file once as raw bytes, then jumps to any row, searches in blocks, and copies slices byte for byte.

## Installation

```sh
npm install large-csv-reader
```

The package is native ESM (`"type": "module"`). Import it from Node.js 18+ or from a browser bundler / `<script type="module">`.

```js
import { openLargeCsv, parseCsv, EXCEL_MAX_ROWS } from 'large-csv-reader';
```

From a clone of this repository, import the source directly:

```js
import { openLargeCsv } from './src/index.js';
```

## Quick start

### Browser

Pass a `File` from an `<input type="file">` or a drop event. The file is read from disk with `Blob.slice()` and never uploaded.

```html
<input type="file" id="file" accept=".csv,.tsv,.txt">
<script type="module">
  import { openLargeCsv } from 'https://cdn.jsdelivr.net/npm/large-csv-reader/+esm';

  document.getElementById('file').onchange = async (event) => {
    const csv = await openLargeCsv(event.target.files[0], {
      onProgress: (fraction) => console.log(`Indexing ${Math.round(fraction * 100)}%`),
    });
    console.log(csv.rowCount, csv.header, csv.delimiter, csv.encoding);
    console.log(await csv.rows(1, 20));
  };
</script>
```

A local viewer lives in [`examples/index.html`](examples/index.html). Serve the repository root and open that page:

```sh
npm run example:browser
```

### Node.js

On Node.js 20+, wrap a path with `fs.openAsBlob()` so the file stays on disk:

```js
import { openAsBlob } from 'node:fs';
import { openLargeCsv } from 'large-csv-reader';

const csv = await openLargeCsv(await openAsBlob('transactions.csv'));
console.log(`${csv.rowCount} rows, delimiter ${JSON.stringify(csv.delimiter)}, ${csv.encoding}`);
console.log(await csv.rows(1, 5));
```

On Node.js 18, `openAsBlob` is not available. You can still pass a `Blob`, but constructing one from `readFile()` loads the bytes into memory:

```js
import { readFile } from 'node:fs/promises';
import { openLargeCsv } from 'large-csv-reader';

const blob = new Blob([await readFile('small.csv')]);
const csv = await openLargeCsv(blob);
```

Runnable Node scripts are in [`examples/`](examples/).

### Streaming / block scan

The high-level API is random-access, not a Node.js `stream.Readable`. For a full-file scan with bounded memory, use `forEachBlock()`. Each callback receives a decoded block of whole pages (16 pages × 1,000 records by default):

```js
import { openAsBlob } from 'node:fs';
import { indexCsv, forEachBlock, parseCsv } from 'large-csv-reader';

const blob = await openAsBlob('transactions.csv');
const index = await indexCsv(blob);
let rows = 0;

await forEachBlock(blob, index, (text) => {
  rows += parseCsv(text).length;
});

console.log(rows);
```

`csv.split()` is an async generator of `Blob`s, so you can write Excel-sized parts one at a time without holding the whole output in memory.

## How it works

1. **One pass over raw bytes.** The file is read in 4 MB chunks with `Blob.slice()`. The scanner only looks at two byte values: `"` (0x22) toggles a quoted state and `\n` (0x0A) outside quotes ends a record. Both are single bytes in UTF-8 and Windows-1252, so nothing is decoded during indexing, and a line break inside a quoted field (an address, a comment) does not split the row.
2. **Sparse index.** Every 1,000th record's byte offset is stored. Ten million rows need an array of 10,000 numbers.
3. **Random access.** To read row *n*, the reader jumps to the nearest stored offset and scans at most one page of bytes, then decodes and parses only the rows requested.
4. **Byte-exact slices.** `slice()` and `split()` return `Blob`s built from `file.slice()` ranges plus the header bytes. Nothing is decoded or re-encoded, so a 1 GB part is created instantly and keeps the original quoting, delimiter and encoding.

## Performance

Measured on a 164 MB file with 3,000,000 rows (`bench/bench.js`):

| Operation | Chrome 129, desktop | Node 20, Xeon E5-1650 v3 |
|---|---|---|
| Index the whole file | 1–2 s (85–150 MB/s) | 2.5 s (66 MB/s) |
| Jump to row 2,400,000 and parse 100 rows | a few ms | 2 ms |
| Full-file search, no match | — | 1.5 s (110 MB/s) |
| Full-file search with matches (32 hits) | 5 s | — |

Memory use is bounded by one 4 MB chunk while indexing and one block (16 pages) while searching, regardless of file size.

Run the benchmark on your own file:

```sh
node bench/bench.js path/to/file.csv
```

## API

### `openLargeCsv(blob, options?) → Promise<LargeCsv>`

`blob` is any `Blob`/`File` (in Node 20+, use `fs.openAsBlob(path)`).

| Option | Default | |
|---|---|---|
| `header` | `true` | First record is the header. Row numbers in the API are 1-based data rows. |
| `delimiter` | auto | `,` `;` tab or `\|`, detected from the first 20 lines. |
| `encoding` | auto | `'utf-8'` or `'windows-1252'`, detected from the first megabyte. Any `TextDecoder` label can be passed explicitly. |
| `pageSize` | `1000` | Records between stored offsets. |
| `onProgress(fraction, records)` | | Called after every chunk while indexing. |
| `signal` | | `AbortSignal` to cancel indexing. |

The returned object has `rowCount`, `header`, `delimiter`, `encoding`, `index` and:

- `rows(start, count)` → `Promise<string[][]>` — `count` parsed rows starting at 1-based data row `start`
- `search(query, { limit = 1000, caseSensitive = false, signal, onProgress })` → `Promise<{ row, cells }[]>`
- `slice(start, end)` → `Promise<Blob>` with the header and rows `start..end` (inclusive)
- `split(rowsPerPart = 1048575)` → `AsyncGenerator<Blob>`, each part starting with the header

### Lower-level functions

These are exported for custom pipelines. See [`src/index.d.ts`](src/index.d.ts).

| Export | Description |
|---|---|
| `indexCsv(blob, options?)` | Scan the blob and return `{ offsets, records, pageSize }`. |
| `recordOffset(blob, index, record)` | Byte offset where a 0-based record starts. |
| `readRecordsText(blob, index, from, to, encoding?)` | Decoded text of records `[from, to)`. |
| `forEachBlock(blob, index, visit, options?)` | Visit consecutive blocks of whole pages. Return `false` from `visit` to stop early. |
| `sliceCsv(blob, index, from, to, options?)` | Byte-exact `Blob` of records `[from, to)`, optionally prefixed with the header. |
| `parseCsv(text, delimiter?)` | RFC 4180 parser: quoted fields, doubled quotes, line breaks inside quotes, CRLF. |
| `detectDelimiter(text)` | Picks `,` `;` tab or `\|` from the first lines. |
| `detectEncoding(blob)` | `'utf-8'` or `'windows-1252'` from the first megabyte. |
| `EXCEL_MAX_ROWS` | `1048576`, the Excel sheet row limit including the header. |

### Split a large file for Excel

```js
import { openAsBlob } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { openLargeCsv } from 'large-csv-reader';

const csv = await openLargeCsv(await openAsBlob('transactions.csv'));
let n = 0;
for await (const part of csv.split()) {
  await writeFile(`part-${++n}.csv`, Buffer.from(await part.arrayBuffer()));
}
```

## Limitations

- Quotes must be balanced, as RFC 4180 requires. A stray `"` inside an unquoted field (`27" monitor`) shifts record boundaries, exactly as it would for any compliant parser.
- Only `\n` and `\r\n` line endings are recognised. Files using a bare `\r` (classic Mac OS) are seen as one record.
- Encodings other than UTF-8 and Windows-1252 can be passed explicitly if `TextDecoder` supports them, but multi-byte encodings where `"` or `\n` can appear inside a character (UTF-16) are not supported.
- The index lives in memory; it is not persisted between sessions.
- This is a reader, not a streaming transformer: it does not expose a Node.js `Readable` of row objects.

## Examples

| Path | What it shows |
|---|---|
| [`examples/index.html`](examples/index.html) | Browser pager: open a local file, jump to a row, page through results. |
| [`examples/node-quickstart.mjs`](examples/node-quickstart.mjs) | Open a file, print metadata, read a page, search. |
| [`examples/node-split.mjs`](examples/node-split.mjs) | Split a file into Excel-sized (or custom-sized) parts. |
| [`examples/node-scan.mjs`](examples/node-scan.mjs) | Full-file block scan with `forEachBlock()`. |
| [`examples/generate-sample.mjs`](examples/generate-sample.mjs) | Write a sample CSV for the other examples. |

```sh
node examples/generate-sample.mjs sample.csv 10000
node examples/node-quickstart.mjs sample.csv
node examples/node-split.mjs sample.csv 3000
node examples/node-scan.mjs sample.csv
```

## Tests

```sh
npm test
```

The suite uses the Node.js test runner. The `test` script points at the test file explicitly so it runs on Node 18, 20, 22, 24 and 26 (`node --test test/` is treated as a module path on Node 22 and 24).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and pull requests are welcome.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

MIT. Made by [CSV Creator](https://csvcreator.com), free browser-based CSV tools: [CSV maker](https://csvcreator.com/en), [CSV to Excel](https://csvcreator.com/en/csv-to-excel), [merge CSV files](https://csvcreator.com/en/merge-csv-files), [remove duplicates](https://csvcreator.com/en/remove-duplicates-csv) and more.
