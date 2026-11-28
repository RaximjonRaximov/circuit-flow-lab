// CIRCUIT FLOW // Digital Logic Simulator Engine
(function() {
  'use strict';

  const canvas = document.getElementById('pcb-canvas');
  const ctx = canvas.getContext('2d');

  // Web Audio for Buzzer & Switch Click
  let audioCtx = null;
  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playClick() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const t = audioCtx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.03);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.03);
  }

  // --- CIRCUIT STATE ---
  let components = [];
  let wires = [];

  let clockRunning = true;
  let clockRate = 2; // Hz
  let clockState = false;
  let lastClockToggle = Date.now();

  let draggingComp = null;
  let dragOffset = { x: 0, y: 0 };

  let activeWireStart = null; // { compId, pin: 'out'|'in1'|'in2'|'in' }
  let mousePos = { x: 0, y: 0 };

  // --- PIN OFFSETS CONFIG ---
  function getPinCoords(comp, pinName) {
    const w = comp.width || 100;
    const h = comp.height || 60;

    if (pinName === 'out') return { x: comp.x + w, y: comp.y + h / 2 };
    if (pinName === 'in') return { x: comp.x, y: comp.y + h / 2 };
    if (pinName === 'in1') return { x: comp.x, y: comp.y + h * 0.3 };
    if (pinName === 'in2') return { x: comp.x, y: comp.y + h * 0.7 };
    return { x: comp.x, y: comp.y };
  }

  // --- COMPONENT FACTORY ---
  function createComponent(type, x, y, label) {
    const id = `c_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const comp = {
      id,
      type,
      label: label || type.toUpperCase(),
      x,
      y,
      width: (type === 'led' || type === 'switch' || type === 'constant_high') ? 80 : 100,
      height: 60,
      state: false,
      in1: false,
      in2: false,
      in: false,
      out: false
    };
    return comp;
  }

  // --- LOGIC EVALUATION ---
  function evaluateCircuit() {
    // Clock evaluation
    const now = Date.now();
    if (clockRunning && now - lastClockToggle >= (1000 / clockRate) / 2) {
      clockState = !clockState;
      lastClockToggle = now;
    }

    // Set input values
    components.forEach(c => {
      if (c.type === 'switch') c.out = c.state;
      else if (c.type === 'clock') c.out = clockState;
      else if (c.type === 'constant_high') c.out = true;
      else {
        c.in1 = false;
        c.in2 = false;
        c.in = false;
      }
    });

    // Propagate wire signals (Multi-pass for feedback loops/latches)
    for (let pass = 0; pass < 3; pass++) {
      wires.forEach(w => {
        const src = components.find(c => c.id === w.from);
        const dst = components.find(c => c.id === w.to);
        if (src && dst) {
          const val = Boolean(src.out);
          if (w.toPin === 'in1') dst.in1 = val;
          else if (w.toPin === 'in2') dst.in2 = val;
          else if (w.toPin === 'in') dst.in = val;
        }
      });

      // Calculate gate outputs
      components.forEach(c => {
        if (c.type === 'and') c.out = c.in1 && c.in2;
        else if (c.type === 'or') c.out = c.in1 || c.in2;
        else if (c.type === 'not') c.out = !c.in;
        else if (c.type === 'xor') c.out = Boolean(c.in1 ^ c.in2);
        else if (c.type === 'nand') c.out = !(c.in1 && c.in2);
        else if (c.type === 'nor') c.out = !(c.in1 || c.in2);
        else if (c.type === 'led') c.state = c.in;
        else if (c.type === 'buzzer') c.state = c.in;
      });
    }

    // Update Telemetry
    document.getElementById('hud-gates').textContent = components.length;
    document.getElementById('hud-wires').textContent = wires.length;
    let activeSigs = 0;
    components.forEach(c => { if (c.out || c.state) activeSigs++; });
    document.getElementById('hud-signals').textContent = activeSigs;
  }

  // --- RENDERING ---
  let animPhase = 0;

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw PCB Grid dots
    ctx.fillStyle = 'rgba(0, 243, 255, 0.08)';
    const gridStep = 30;
    for (let x = 0; x < canvas.width; x += gridStep) {
      for (let y = 0; y < canvas.height; y += gridStep) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }

    // Draw Wires
    animPhase = (animPhase + 0.1) % 20;

    wires.forEach(w => {
      const src = components.find(c => c.id === w.from);
      const dst = components.find(c => c.id === w.to);
      if (!src || !dst) return;

      const p1 = getPinCoords(src, w.fromPin);
      const p2 = getPinCoords(dst, w.toPin);
      const isHigh = Boolean(src.out);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      // Smooth cubic bezier or orthogonal corner
      const midX = (p1.x + p2.x) / 2;
      ctx.bezierCurveTo(midX, p1.y, midX, p2.y, p2.x, p2.y);

      ctx.strokeStyle = isHigh ? '#00ff66' : '#2a3b50';
      ctx.lineWidth = isHigh ? 3 : 2;
      if (isHigh) {
        ctx.shadowColor = '#00ff66';
        ctx.shadowBlur = 8;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Pulse animation along active wire
      if (isHigh) {
        for (let t = 0.2; t <= 0.8; t += 0.3) {
          const pt = getBezierPoint(p1, midX, p2, (t + animPhase * 0.02) % 1.0);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Draw Active Wiring line in progress
    if (activeWireStart) {
      const src = components.find(c => c.id === activeWireStart.compId);
      if (src) {
        const p1 = getPinCoords(src, activeWireStart.pin);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(mousePos.x, mousePos.y);
        ctx.strokeStyle = '#ffee00';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw Components
    components.forEach(c => {
      drawComponent(c);
    });
  }

  function getBezierPoint(p1, midX, p2, t) {
    const cx1 = midX, cy1 = p1.y;
    const cx2 = midX, cy2 = p2.y;
    const invT = 1 - t;
    const x = Math.pow(invT, 3) * p1.x + 3 * Math.pow(invT, 2) * t * cx1 + 3 * invT * Math.pow(t, 2) * cx2 + Math.pow(t, 3) * p2.x;
    const y = Math.pow(invT, 3) * p1.y + 3 * Math.pow(invT, 2) * t * cy1 + 3 * invT * Math.pow(t, 2) * cy2 + Math.pow(t, 3) * p2.y;
    return { x, y };
  }

  function drawComponent(c) {
    const w = c.width;
    const h = c.height;

    // Body container
    ctx.fillStyle = '#08101e';
    ctx.strokeStyle = c.out ? 'rgba(0, 243, 255, 0.6)' : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(c.x, c.y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Label
    ctx.fillStyle = '#c9d5e4';
    ctx.font = 'bold 11px Fira Code';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, c.x + w / 2, c.y + h / 2 - 4);

    // Sub-state text
    ctx.font = '10px Fira Code';
    if (c.type === 'switch') {
      ctx.fillStyle = c.state ? '#00ff66' : '#ff3344';
      ctx.fillText(c.state ? '[ON / 1]' : '[OFF / 0]', c.x + w / 2, c.y + h / 2 + 12);
    } else if (c.type === 'clock') {
      ctx.fillStyle = c.out ? '#00ff66' : '#637792';
      ctx.fillText(c.out ? 'PULSE 1' : 'PULSE 0', c.x + w / 2, c.y + h / 2 + 12);
    } else if (c.type === 'led') {
      ctx.fillStyle = c.state ? '#00ff66' : '#444';
      ctx.beginPath();
      ctx.arc(c.x + w / 2, c.y + h / 2 + 10, 8, 0, Math.PI * 2);
      ctx.fill();
      if (c.state) {
        ctx.shadowColor = '#00ff66';
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    } else {
      ctx.fillStyle = '#637792';
      ctx.fillText(`OUT: ${c.out ? '1' : '0'}`, c.x + w / 2, c.y + h / 2 + 12);
    }

    // Draw Pins
    // Output pin (Right)
    if (c.type !== 'led' && c.type !== 'buzzer') {
      const pout = getPinCoords(c, 'out');
      drawPin(pout.x, pout.y, c.out);
    }

    // Input pins (Left)
    if (c.type === 'not' || c.type === 'led' || c.type === 'buzzer') {
      const pin = getPinCoords(c, 'in');
      drawPin(pin.x, pin.y, c.in);
    } else if (c.type !== 'switch' && c.type !== 'clock' && c.type !== 'constant_high') {
      const pin1 = getPinCoords(c, 'in1');
      const pin2 = getPinCoords(c, 'in2');
      drawPin(pin1.x, pin1.y, c.in1);
      drawPin(pin2.x, pin2.y, c.in2);
    }
  }

  function drawPin(x, y, active) {
    ctx.fillStyle = active ? '#00ff66' : '#142030';
    ctx.strokeStyle = active ? '#00ff66' : '#637792';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // --- PIN HIT TEST ---
  function findPinAt(x, y) {
    const RADIUS = 12;
    for (const c of components) {
      if (c.type !== 'led' && c.type !== 'buzzer') {
        const p = getPinCoords(c, 'out');
        if (Math.hypot(p.x - x, p.y - y) <= RADIUS) return { compId: c.id, pin: 'out' };
      }
      if (c.type === 'not' || c.type === 'led' || c.type === 'buzzer') {
        const p = getPinCoords(c, 'in');
        if (Math.hypot(p.x - x, p.y - y) <= RADIUS) return { compId: c.id, pin: 'in' };
      } else if (c.type !== 'switch' && c.type !== 'clock' && c.type !== 'constant_high') {
        const p1 = getPinCoords(c, 'in1');
        if (Math.hypot(p1.x - x, p1.y - y) <= RADIUS) return { compId: c.id, pin: 'in1' };
        const p2 = getPinCoords(c, 'in2');
        if (Math.hypot(p2.x - x, p2.y - y) <= RADIUS) return { compId: c.id, pin: 'in2' };
      }
    }
    return null;
  }

  // --- MOUSE & CANVAS INTERACTION ---
  canvas.addEventListener('mousedown', e => {
    initAudio();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Check Pin click for wiring
    const pinHit = findPinAt(mx, my);
    if (pinHit) {
      if (!activeWireStart) {
        if (pinHit.pin === 'out') {
          activeWireStart = pinHit;
        }
      } else {
        // Complete wire connection
        if (pinHit.pin !== 'out' && pinHit.compId !== activeWireStart.compId) {
          wires.push({
            from: activeWireStart.compId,
            fromPin: activeWireStart.pin,
            to: pinHit.compId,
            toPin: pinHit.pin
          });
          playClick();
        }
        activeWireStart = null;
      }
      return;
    }

    activeWireStart = null;

    // Check Component click
    for (let i = components.length - 1; i >= 0; i--) {
      const c = components[i];
      if (mx >= c.x && mx <= c.x + c.width && my >= c.y && my <= c.y + c.height) {
        if (c.type === 'switch') {
          c.state = !c.state;
          playClick();
        }
        draggingComp = c;
        dragOffset = { x: mx - c.x, y: my - c.y };
        return;
      }
    }
  });

  window.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (draggingComp) {
      draggingComp.x = Math.max(10, Math.min(canvas.width - draggingComp.width - 10, mousePos.x - dragOffset.x));
      draggingComp.y = Math.max(10, Math.min(canvas.height - draggingComp.height - 10, mousePos.y - dragOffset.y));
    }
  });

  window.addEventListener('mouseup', () => {
    draggingComp = null;
  });

  // Double click to remove component
  canvas.addEventListener('dblclick', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const hitIdx = components.findIndex(c => mx >= c.x && mx <= c.x + c.width && my >= c.y && my <= c.y + c.height);
    if (hitIdx !== -1) {
      const removedId = components[hitIdx].id;
      components.splice(hitIdx, 1);
      wires = wires.filter(w => w.from !== removedId && w.to !== removedId);
    }
  });

  // --- TOOLBAR EVENTS ---
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      initAudio();
      const type = btn.dataset.type;
      const x = 140 + Math.floor(Math.random() * 200);
      const y = 80 + Math.floor(Math.random() * 200);
      components.push(createComponent(type, x, y));
      playClick();
    });
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    components.forEach(c => {
      c.state = false;
      c.out = false;
    });
  });

  document.getElementById('btn-clear').addEventListener('click', () => {
    components = [];
    wires = [];
    activeWireStart = null;
  });

  document.getElementById('btn-clock-toggle').addEventListener('click', () => {
    clockRunning = !clockRunning;
    document.getElementById('btn-clock-toggle').textContent = clockRunning ? `⚡ CLOCK: ${clockRate}Hz` : '⏸ CLOCK PAUSED';
  });

  // Preset loading
  async function loadPreset(id) {
    try {
      const res = await fetch(`/api/presets/${id}`);
      const data = await res.json();
      components = data.components.map(c => ({
        ...c,
        width: (c.type === 'led' || c.type === 'switch' || c.type === 'constant_high') ? 80 : 100,
        height: 60,
        out: false
      }));
      wires = data.wires;
    } catch (err) {
      console.error(err);
    }
  }

  document.getElementById('btn-presets').addEventListener('click', () => {
    document.getElementById('modal-presets').classList.add('active');
  });

  document.getElementById('btn-close-presets').addEventListener('click', () => {
    document.getElementById('modal-presets').classList.remove('active');
  });

  document.querySelectorAll('.p-item').forEach(item => {
    item.addEventListener('click', () => {
      const id = item.dataset.preset;
      loadPreset(id);
      document.getElementById('modal-presets').classList.remove('active');
    });
  });

  // Truth Table Modal
  document.getElementById('btn-truth-table').addEventListener('click', () => {
    document.getElementById('modal-truth').classList.add('active');
    calculateTruthTable();
  });

  document.getElementById('btn-close-truth').addEventListener('click', () => {
    document.getElementById('modal-truth').classList.remove('active');
  });

  document.getElementById('btn-eval-expr').addEventListener('click', calculateTruthTable);

  async function calculateTruthTable() {
    const expr = document.getElementById('input-expr').value.trim() || 'A ^ B';
    try {
      const res = await fetch('/api/circuits/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs: ['A', 'B'], expression: expr })
      });
      const data = await res.json();
      const table = document.getElementById('table-truth-grid');

      let html = `<thead><tr><th>A</th><th>B</th><th>OUTPUT</th></tr></thead><tbody>`;
      data.truthTable.forEach(row => {
        html += `<tr><td>${row.A}</td><td>${row.B}</td><td class="${row.OUTPUT ? 'bit-high' : 'bit-low'}">${row.OUTPUT}</td></tr>`;
      });
      html += `</tbody>`;
      table.innerHTML = html;
    } catch (_) {}
  }

  // Save Modal
  document.getElementById('btn-save').addEventListener('click', () => {
    document.getElementById('modal-save').classList.add('active');
  });

  document.getElementById('btn-close-save').addEventListener('click', () => {
    document.getElementById('modal-save').classList.remove('active');
  });

  document.getElementById('form-save-circuit').addEventListener('submit', async e => {
    e.preventDefault();
    const title = document.getElementById('input-ckt-title').value.trim();
    const author = document.getElementById('input-ckt-author').value.trim() || 'Circuit Hacker';
    try {
      await fetch('/api/circuits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, author, components, wires })
      });
      document.getElementById('modal-save').classList.remove('active');
      alert(`Circuit '${title}' saved to mainframe archive!`);
    } catch (_) {}
  });

  // Resize canvas
  function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
  }
  window.addEventListener('resize', resize);

  // --- LOOP ---
  function loop() {
    evaluateCircuit();
    render();
    requestAnimationFrame(loop);
  }

  resize();
  loadPreset('half_adder');
  requestAnimationFrame(loop);

})();
