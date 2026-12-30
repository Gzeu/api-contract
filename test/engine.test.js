import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, formatText, formatJson } from '../src/core.js';

const EXAMPLE = "GET /users 200 auth\nPOST /users 201\nGET /users/{id} 200 auth\nPOST /users 201 auth\nDELETE /users/:id 204\n";
test('analyzes the bundled example', () => {
  const r = analyze(EXAMPLE);
  assert.ok(r && typeof r.summary === 'string');
  assert.ok(Array.isArray(r.items));
  const check = function(r, assert) {
      assert.equal(r.metrics.endpoints, 5);
      assert.ok(r.items.some(x => x.id === "DUPLICATE_ROUTE"));
      assert.ok(r.items.some(x => x.id === "MIXED_PATH_STYLE"));
    };
  check(r, assert);
});
test('formats text and JSON reports', () => {
  const r = analyze(EXAMPLE);
  assert.match(formatText(r), /API Contract/);
  assert.equal(JSON.parse(formatJson(r)).items.length, r.items.length);
});
test('handles empty input without throwing', () => {
  const r = analyze('');
  assert.ok(Array.isArray(r.items));
});
