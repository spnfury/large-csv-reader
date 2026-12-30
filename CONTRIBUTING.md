# Contributing

Thanks for helping improve `large-csv-reader`. This is a small, dependency-free library; keep changes focused and easy to review.

## Setup

```sh
git clone https://github.com/spnfury/large-csv-reader.git
cd large-csv-reader
npm test
```

Node.js 18 or newer is required. There is no install step and no build step: the published entry point is `src/index.js`.

## Tests

```sh
npm test
```

Please add or update tests in `test/index.test.js` when you change parsing, indexing, search, slicing or splitting. The suite must pass on Node 18, 20, 22, 24 and 26.

Do not use `node --test test/` as the test command. Node 22 and Node 24 treat that directory argument as a module path.

## Examples

```sh
node examples/generate-sample.mjs sample.csv 10000
node examples/node-quickstart.mjs sample.csv
npm run example:browser
```

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Make the change, with tests if behaviour changed.
3. Run `npm test`.
4. Open a pull request that explains the problem and the fix.

## Code style

- Keep the library ESM and free of runtime dependencies.
- Prefer the existing byte-oriented indexing approach; do not decode the whole file to find rows.
- Match the current formatting: 4-space indent, no semicolons unless they are already used in that file.
- Update `README.md` and `src/index.d.ts` when the public API changes.
- Record user-facing changes in `CHANGELOG.md` under `[Unreleased]`.

## Reporting bugs

Open an issue at [github.com/spnfury/large-csv-reader/issues](https://github.com/spnfury/large-csv-reader/issues) with:

- Node.js or browser version
- A small CSV sample, or a description of quoting, delimiter and encoding
- Expected vs actual row counts or cell values
