# ⚡ CIRCUIT FLOW // Digital Logic Gate Simulator & PCB Lab

[![CI Pipeline](https://github.com/RaximjonRaximov/circuit-flow-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/RaximjonRaximov/circuit-flow-lab/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)

> **CIRCUIT FLOW** is an interactive digital electronics and Boolean logic gate simulator. Build logic circuits, connect component pins with live signal traces, watch electrical signal pulses flow through wires in real-time, toggle binary switches, and automatically evaluate truth tables through an Express REST API.

---

## 🌟 Key Features

- **🔌 Rich Logic Component Library:**
  - **Inputs:** Toggle Switches, Clock Frequency Pulse Generator (2Hz), Constant HIGH (1).
  - **Logic Gates:** AND, OR, NOT (Inverter), XOR, NAND, NOR.
  - **Outputs:** Glowing LED Bulbs, Audio Buzzers with Web Audio feedback.

- **⚡ Interactive Wiring & Real-Time Signal Flow:**
  - Click any output pin (right side) and link to an input pin (left side) with smooth Bezier traces.
  - Live animated electron pulses flowing along active wires when signal is HIGH (1 / TRUE).
  - Drag components across the breadboard grid to reorganize schematics cleanly.
  - Double-click any component to delete it along with connected wires.

- **📚 Pre-Engineered Circuit Architectures:**
  1. **1-Bit Half Adder:** XOR gate (Sum) + AND gate (Carry).
  2. **Universal XOR from 4 NAND Gates:** Demonstrates NAND universality.
  3. **Bistable SR Latch:** Cross-coupled NOR gates creating 1-bit static RAM memory.

- **⚡ Full-Stack REST API:**
  - `GET /api/health` — Microservice telemetry and uptime.
  - `GET /api/presets` — Catalog of pre-configured circuit schematics.
  - `POST /api/circuits/evaluate` — Server-side Boolean logic truth table calculator ($2^N$ input combinations).
  - `GET /api/circuits` & `POST /api/circuits` — Cloud schematic storage for custom circuits.

- **🐳 Production Ready:**
  - Multi-stage Alpine Linux `Dockerfile`.
  - Built-in test runner (`node:test`).
  - Automated CI workflow with GitHub Actions.

---

## 🚀 Quick Start

### 1. Local Run

```bash
# Clone the repository
git clone https://github.com/RaximjonRaximov/circuit-flow-lab.git
cd circuit-flow-lab

# Install dependencies
npm install

# Run automated tests
npm test

# Start the simulator server
npm start
```

Open **`http://localhost:3000`** in your browser.

---

### 2. Docker Run

```bash
docker build -t circuit-flow-lab .
docker run -d -p 3000:3000 --name circuit-lab circuit-flow-lab
```

---

## 🕹️ Controls Guide

| Action | Control |
| :--- | :--- |
| **Add Component** | Click any gate/input in the left sidebar |
| **Move Component** | Click & drag component across the breadboard |
| **Connect Wire** | Click output pin (right), then click input pin (left) |
| **Toggle Switch** | Click the switch box to toggle between [0] and [1] |
| **Delete Component** | Double-click the component box |
| **Verify Truth Table** | Click `TRUTH TABLE` in top navigation bar |

---

## 📄 License

MIT © [Raximjon Raximov](https://github.com/RaximjonRaximov)
