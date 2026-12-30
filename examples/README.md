# Examples

These scripts import the local source (`../src/index.js`) so they run from a clone of the repository.

## Sample file

```sh
node examples/generate-sample.mjs sample.csv 10000
```

## Node.js

`openAsBlob()` requires Node.js 20 or newer.

```sh
node examples/node-quickstart.mjs sample.csv
node examples/node-split.mjs sample.csv 3000
node examples/node-scan.mjs sample.csv
```

`node-split.mjs` writes `sample-part-1.csv`, `sample-part-2.csv`, … in the current directory.

## Browser

From the repository root:

```sh
npm run example:browser
```

Then open [http://127.0.0.1:4173/examples/index.html](http://127.0.0.1:4173/examples/index.html) and pick a CSV file. The page never uploads the file.

The production viewer built on this library is [csvcreator.com/en/large-csv-viewer](https://csvcreator.com/en/large-csv-viewer).
