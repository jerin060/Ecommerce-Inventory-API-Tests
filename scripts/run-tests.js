#!/usr/bin/env node
/**
 * Cross-platform Newman runner (works the same on Windows, macOS, Linux and CI).
 *
 *   node scripts/run-tests.js live        -> full suite (~52 requests)
 *   node scripts/run-tests.js smoke       -> folder 00 only (~2 requests)
 *   node scripts/run-tests.js crud        -> folders 00, 01, 02, 07 (~16 requests)
 *   node scripts/run-tests.js access      -> folders 00 to 04 and 07: API keys + customer isolation (~43 requests)
 *   node scripts/run-tests.js validation  -> folders 00, 01, 05, 07 (~19 requests)
 *   node scripts/run-tests.js data        -> folder 06, one iteration per CSV row (~18 requests)
 *
 * Everything runs against the real https://reqres.in. The free plan allows 250 requests a day,
 * so while you are building, run only the folder group you are working on.
 *
 * Keys are read from environment variables or from a local .env file:
 *   REQRES_MANAGE_KEY=pro_xxx
 *   REQRES_PUBLIC_KEY=pub_xxx
 * They are injected with --env-var at runtime, so they are never written into the repo.
 */
const fs = require('fs');
const path = require('path');
const newman = require('newman');

const ROOT = path.resolve(__dirname, '..');
const mode = process.argv[2] || 'live';
const COLLECTION = path.join(ROOT, 'collections', 'ecommerce-inventory-access-control.postman_collection.json');
const REPORTS = path.join(ROOT, 'reports');

// --- tiny .env loader (no dependency needed) ---
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  fs.readFileSync(envFile, 'utf8').split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
}

const ENV = 'reqres.template.postman_environment.json';
// Folder names must match the Postman collection exactly.
const F00 = '00 · Setup & Smoke';
const F01 = '01 · Product CRUD (Admin · manage key)';
const F02 = '02 · Inventory Business Rules';
const F03 = '03 · Access Control · API Keys (RBAC)';
const F04 = '04 · Access Control · Customer Isolation';
const F05 = '05 · Input Validation & Error Handling';
const F06 = '06 · Data-Driven · Bulk Catalogue Import';
const F07 = '07 · Teardown';

const modes = {
  live:       { env: ENV },
  smoke:      { env: ENV, folder: [F00] },
  crud:       { env: ENV, folder: [F00, F01, F02, F07] },
  access:     { env: ENV, folder: [F00, F01, F02, F03, F04, F07] },
  validation: { env: ENV, folder: [F00, F01, F05, F07] },
  data:       { env: ENV, folder: [F06], data: 'data/products.csv' },
};
const cfg = modes[mode];
if (!cfg) { console.error(`Unknown mode "${mode}". Use: ${Object.keys(modes).join(' | ')}`); process.exit(2); }

const envVar = [];
{
  const { REQRES_MANAGE_KEY: manage, REQRES_PUBLIC_KEY: pub } = process.env;
  if (!manage || !pub) {
    console.error('\n✖ Missing API keys. Create a .env file (copy .env.example) or set REQRES_MANAGE_KEY and REQRES_PUBLIC_KEY.\n');
    process.exit(2);
  }
  envVar.push({ key: 'manageKey', value: manage }, { key: 'publicKey', value: pub });
}

async function main() {
  fs.mkdirSync(REPORTS, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  newman.run({
    collection: require(COLLECTION),
    environment: require(path.join(ROOT, 'environments', cfg.env)),
    envVar,
    folder: cfg.folder,
    iterationData: cfg.data ? path.join(ROOT, cfg.data) : undefined,
    delayRequest: 250,                  // be polite to the shared public API
    timeoutRequest: 15000,
    color: 'on',
    reporters: ['cli', 'htmlextra', 'junit'],
    reporter: {
      htmlextra: {
        export: path.join(REPORTS, `${mode}-report-${stamp}.html`),
        title: 'E-Commerce Inventory & Access Control — API Test Report',
        browserTitle: 'API Test Report',
        darkTheme: true,
        showMarkdownLinks: true,
        skipSensitiveData: true,        // keys/tokens are not written into the report
        testPaging: true,
      },
      junit: { export: path.join(REPORTS, `${mode}-junit.xml`) },
    },
  }, (err, summary) => {
    if (err) { console.error(err); process.exit(1); }
    const s = summary.run.stats;
    const failures = summary.run.failures.length;
    console.log(`\nRequests: ${s.requests.total} | Assertions: ${s.assertions.total} | Failed: ${s.assertions.failed}`);
    console.log(`HTML report: reports/${mode}-report-${stamp}.html`);
    process.exit(failures ? 1 : 0);
  });
}
main();
