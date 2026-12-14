const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

// Accept one fresh Postman CLI YAML run (schema v1); never copy HTTP headers or bodies.
function convert(source, destination) {
  const executionFiles = fs.readdirSync(source).filter(name => name.endsWith('.collection-run-executions.yaml'));
  if (executionFiles.length !== 1) throw Error('Expected exactly one fresh Postman execution report.');
  const read = name => fs.readFileSync(path.join(source, name), 'utf8');
  const [header, ...executions] = YAML.parseAllDocuments(read(executionFiles[0])).map(doc => doc.toJS({ maxAliasCount: 0 }));
  const summary = YAML.parse(read(executionFiles[0].replace('-executions.yaml', '-summary.yaml')), { maxAliasCount: 0 });
  if (header?.kind !== 'postman-cli-collection-run-executions' || header.schemaVersion !== 1 ||
      summary?.kind !== 'postman-cli-collection-run-summary' || summary.schemaVersion !== 1 ||
      summary.runId !== header.runId || summary.state !== 'completed' ||
      summary.executionsRecorded !== executions.length || executions.length === 0) {
    throw Error('Postman output is incomplete or not a supported YAML report.');
  }
  const statuses = new Map([['passed', 'passed'], ['failed', 'failed'], ['skipped', 'skipped'], ['pending', 'skipped']]);
  const results = [];
  for (const execution of executions) {
    const item = execution?.item;
    if (!item?.name || !Array.isArray(execution.tests) || !Array.isArray(execution.errors)) {
      throw Error('Postman output contains an unsupported execution.');
    }
    const addResult = (name, status, message) => {
      const fullName = `${item.fullName ?? item.name} :: ${name}`;
      const historyId = createHash('sha256').update(fullName).digest('hex');
      results.push({ uuid: randomUUID(), historyId, fullName, name, status, stage: 'finished',
        labels: [{ name: 'framework', value: 'Postman CLI' }, { name: 'suite', value: item.parent?.name ?? 'Products API' }],
        ...(message ? { statusDetails: { message } } : {}) });
    };
    for (const test of execution.tests) {
      if (!test.name || !statuses.has(test.status)) throw Error('Postman output contains an unsupported assertion.');
      addResult(test.name, statuses.get(test.status), test.status === 'failed' ? 'Assertion failed. See the Postman CLI log for details.' : undefined);
    }
    if (execution.errors.length || (!execution.response && !execution.tests.length)) {
      addResult(`${item.name} (execution error)`, 'broken', 'Request or script execution failed. See the Postman CLI log for details.');
    }
  }
  if (!results.length) throw Error('Postman output had no assertions or execution errors.');
  fs.mkdirSync(destination, { recursive: true });
  for (const result of results) fs.writeFileSync(path.join(destination, `${result.uuid}-result.json`), JSON.stringify(result));
  console.log(`Wrote ${results.length} Allure results.`);
}

if (require.main === module) convert(process.argv[2], process.argv[3]);
module.exports = { convert };
