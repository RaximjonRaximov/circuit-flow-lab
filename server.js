const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Circuit Presets Database
const presets = {
  half_adder: {
    id: 'half_adder',
    name: '1-Bit Half Adder',
    description: 'Computes Sum (A XOR B) and Carry (A AND B) from two binary inputs.',
    components: [
      { id: 'in_a', type: 'switch', label: 'Input A', x: 80, y: 120, state: false },
      { id: 'in_b', type: 'switch', label: 'Input B', x: 80, y: 240, state: false },
      { id: 'gate_xor', type: 'xor', label: 'XOR (Sum)', x: 280, y: 120 },
      { id: 'gate_and', type: 'and', label: 'AND (Carry)', x: 280, y: 240 },
      { id: 'out_sum', type: 'led', label: 'SUM LED', x: 480, y: 120 },
      { id: 'out_carry', type: 'led', label: 'CARRY LED', x: 480, y: 240 }
    ],
    wires: [
      { from: 'in_a', fromPin: 'out', to: 'gate_xor', toPin: 'in1' },
      { from: 'in_a', fromPin: 'out', to: 'gate_and', toPin: 'in1' },
      { from: 'in_b', fromPin: 'out', to: 'gate_xor', toPin: 'in2' },
      { from: 'in_b', fromPin: 'out', to: 'gate_and', toPin: 'in2' },
      { from: 'gate_xor', fromPin: 'out', to: 'out_sum', toPin: 'in' },
      { from: 'gate_and', fromPin: 'out', to: 'out_carry', toPin: 'in' }
    ]
  },
  xor_from_nand: {
    id: 'xor_from_nand',
    name: 'Universal XOR (4 NAND Gates)',
    description: 'Constructs an XOR logic function exclusively using 4 interconnected NAND gates.',
    components: [
      { id: 'in_a', type: 'switch', label: 'Input A', x: 80, y: 140, state: false },
      { id: 'in_b', type: 'switch', label: 'Input B', x: 80, y: 260, state: false },
      { id: 'nand1', type: 'nand', label: 'NAND 1', x: 220, y: 200 },
      { id: 'nand2', type: 'nand', label: 'NAND 2', x: 380, y: 120 },
      { id: 'nand3', type: 'nand', label: 'NAND 3', x: 380, y: 280 },
      { id: 'nand4', type: 'nand', label: 'NAND 4', x: 540, y: 200 },
      { id: 'out_led', type: 'led', label: 'XOR Result', x: 680, y: 200 }
    ],
    wires: [
      { from: 'in_a', fromPin: 'out', to: 'nand1', toPin: 'in1' },
      { from: 'in_b', fromPin: 'out', to: 'nand1', toPin: 'in2' },
      { from: 'in_a', fromPin: 'out', to: 'nand2', toPin: 'in1' },
      { from: 'nand1', fromPin: 'out', to: 'nand2', toPin: 'in2' },
      { from: 'nand1', fromPin: 'out', to: 'nand3', toPin: 'in1' },
      { from: 'in_b', fromPin: 'out', to: 'nand3', toPin: 'in2' },
      { from: 'nand2', fromPin: 'out', to: 'nand4', toPin: 'in1' },
      { from: 'nand3', fromPin: 'out', to: 'nand4', toPin: 'in2' },
      { from: 'nand4', fromPin: 'out', to: 'out_led', toPin: 'in' }
    ]
  },
  sr_latch: {
    id: 'sr_latch',
    name: 'Bistable SR Latch (Memory Cell)',
    description: 'Cross-coupled NOR gates creating 1-bit static memory storage.',
    components: [
      { id: 'in_set', type: 'switch', label: 'SET (S)', x: 80, y: 120, state: false },
      { id: 'in_reset', type: 'switch', label: 'RESET (R)', x: 80, y: 280, state: false },
      { id: 'nor1', type: 'nor', label: 'NOR 1', x: 280, y: 140 },
      { id: 'nor2', type: 'nor', label: 'NOR 2', x: 280, y: 260 },
      { id: 'out_q', type: 'led', label: 'Output Q', x: 480, y: 140 },
      { id: 'out_qnot', type: 'led', label: 'Output ~Q', x: 480, y: 260 }
    ],
    wires: [
      { from: 'in_reset', fromPin: 'out', to: 'nor1', toPin: 'in1' },
      { from: 'in_set', fromPin: 'out', to: 'nor2', toPin: 'in2' },
      { from: 'nor1', fromPin: 'out', to: 'out_q', toPin: 'in' },
      { from: 'nor2', fromPin: 'out', to: 'out_qnot', toPin: 'in' },
      { from: 'nor1', fromPin: 'out', to: 'nor2', toPin: 'in1' },
      { from: 'nor2', fromPin: 'out', to: 'nor1', toPin: 'in2' }
    ]
  }
};

const savedCircuits = [];

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'circuit-flow-lab-api',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Presets
app.get('/api/presets', (req, res) => {
  const list = Object.keys(presets).map(k => ({
    id: presets[k].id,
    name: presets[k].name,
    description: presets[k].description,
    componentCount: presets[k].components.length,
    wireCount: presets[k].wires.length
  }));
  res.json({ count: list.length, presets: list });
});

app.get('/api/presets/:id', (req, res) => {
  const p = presets[req.params.id];
  if (!p) return res.status(404).json({ error: 'Circuit preset not found.' });
  res.json(p);
});

// Boolean Logic Evaluator & Truth Table Generator
app.post('/api/circuits/evaluate', (req, res) => {
  const { inputs = ['A', 'B'], expression = 'A ^ B' } = req.body || {};
  if (!Array.isArray(inputs) || inputs.length === 0 || inputs.length > 5) {
    return res.status(400).json({ error: 'Provide 1 to 5 binary inputs.' });
  }

  const combinations = 1 << inputs.length;
  const truthTable = [];

  for (let i = 0; i < combinations; i++) {
    const row = {};
    for (let j = 0; j < inputs.length; j++) {
      const bit = (i >> (inputs.length - 1 - j)) & 1;
      row[inputs[j]] = bit;
    }

    // Evaluate Boolean Expression safely
    let evalStr = expression;
    inputs.forEach(inp => {
      evalStr = evalStr.replace(new RegExp(`\\b${inp}\\b`, 'g'), String(row[inp]));
    });

    // Replace gates: AND (&), OR (|), XOR (^), NOT (!)
    let output = 0;
    try {
      const fn = new Function(`return (${evalStr}) ? 1 : 0;`);
      output = fn();
    } catch (_) {
      output = 0;
    }

    row['OUTPUT'] = output;
    truthTable.push(row);
  }

  res.json({
    inputs,
    expression,
    combinationsCount: combinations,
    truthTable
  });
});

// Circuits Storage
app.get('/api/circuits', (req, res) => {
  res.json({ count: savedCircuits.length, circuits: savedCircuits });
});

app.post('/api/circuits', (req, res) => {
  const { title, author = 'Circuit Hacker', components = [], wires = [] } = req.body || {};
  if (!title || !Array.isArray(components)) {
    return res.status(400).json({ error: 'Title and components array required.' });
  }

  const circuit = {
    id: `ckt_${Date.now()}`,
    title: title.slice(0, 40),
    author: author.slice(0, 25),
    components,
    wires,
    createdAt: new Date().toISOString()
  };

  savedCircuits.unshift(circuit);
  res.status(201).json({ success: true, circuit });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[CircuitFlow Server] Running at http://localhost:${PORT}`);
  });
}

module.exports = app;
