const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { convert } = require('./postman-to-allure.cjs');

const raw = mkdtempSync(path.join(tmpdir(), 'postman-yaml-'));
const results = 'reports/allure-results';
try {
  rmSync(results, { recursive: true, force: true });
  const command = process.platform === 'win32' ? 'postman.cmd' : 'postman';
  const run = spawnSync(command, ['collection', 'run', 'postman/products.postman_collection.json',
    '-e', 'postman/local.postman_environment.json', '--timeout-request', '5000', '--no-report-events',
    '--output', raw], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
  convert(raw, results);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(raw, { recursive: true, force: true });
}
