const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server.js');

let server;
let baseUrl;

test.before((t, done) => {
  server = http.createServer(app);
  server.listen(0, () => {
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    done();
  });
});

test.after((t, done) => {
  server.close(done);
});

test('GET /api/health verifies circuit simulator telemetry', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'circuit-flow-lab-api');
});

test('GET /api/presets lists digital circuit schematics', async () => {
  const res = await fetch(`${baseUrl}/api/presets`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.count >= 3);
  const ha = data.presets.find(p => p.id === 'half_adder');
  assert.ok(ha);
  assert.ok(ha.componentCount >= 4);
});

test('GET /api/presets/:id returns components and wires', async () => {
  const res = await fetch(`${baseUrl}/api/presets/half_adder`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.id, 'half_adder');
  assert.ok(Array.isArray(data.components));
  assert.ok(Array.isArray(data.wires));
});

test('POST /api/circuits/evaluate computes Boolean truth table combinations', async () => {
  const payload = {
    inputs: ['A', 'B'],
    expression: 'A ^ B'
  };

  const res = await fetch(`${baseUrl}/api/circuits/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.combinationsCount, 4);
  assert.equal(data.truthTable.length, 4);

  // XOR check: A=0, B=0 -> 0; A=0, B=1 -> 1; A=1, B=0 -> 1; A=1, B=1 -> 0
  assert.equal(data.truthTable[0].OUTPUT, 0);
  assert.equal(data.truthTable[1].OUTPUT, 1);
  assert.equal(data.truthTable[2].OUTPUT, 1);
  assert.equal(data.truthTable[3].OUTPUT, 0);
});

test('POST /api/circuits stores new circuit and GET /api/circuits lists it', async () => {
  const payload = {
    title: 'Dual Inverter Buffer',
    author: 'Quantum Tech',
    components: [{ id: 'not1', type: 'not' }],
    wires: []
  };

  const postRes = await fetch(`${baseUrl}/api/circuits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(postRes.status, 201);
  const postData = await postRes.json();
  assert.equal(postData.success, true);
  assert.equal(postData.circuit.title, 'Dual Inverter Buffer');

  const getRes = await fetch(`${baseUrl}/api/circuits`);
  const getData = await getRes.json();
  assert.ok(getData.count >= 1);
});
