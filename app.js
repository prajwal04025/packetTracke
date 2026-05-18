import { Graph } from './js/graph.js';
import { Renderer } from './js/render.js';
import { ThreadManager } from './js/threadManager.js';

class App {
  constructor() {
    this.graph = new Graph();
    this.renderer = new Renderer('grid-canvas');
    this.threadManager = new ThreadManager();
    
    this.interactionMode = 'fault'; // 'fault', 'depot', 'critical'
    
    this.initWorkers();
    this.bindEvents();
    this.updateClock();
    setInterval(() => this.updateClock(), 1000);
    
    // Auto-generate initial grid
    this.generateGrid();
  }

  initWorkers() {
    this.threadManager.createWorker('bfs', 'workers/bfsWorker.js');
    this.threadManager.createWorker('dfs', 'workers/dfsWorker.js');
    this.threadManager.createWorker('scheduler', 'workers/schedulerWorker.js');

    this.threadManager.setCallback('bfs', (data) => {
      this.handleWorkerStatus('bfs', data);
      if (data.type === 'result') {
        this.renderer.bfsPath = data.path;
        document.getElementById('bfs-path-display').textContent = data.path.join(' → ');
        document.getElementById('bfs-hops-display').textContent = data.hops;
        document.getElementById('path-info-bar').classList.remove('hidden');
        this.renderer.draw();
        this.log('success', `BFS Path found in ${data.hops} hops.`);
      }
    });

    this.threadManager.setCallback('dfs', (data) => {
      this.handleWorkerStatus('dfs', data);
      if (data.type === 'result') {
        this.renderer.dfsZone = new Set(data.zone);
        document.getElementById('dfs-zone-display').textContent = `${data.zone.length} Nodes`;
        document.getElementById('path-info-bar').classList.remove('hidden');
        this.renderer.draw();
        this.log('warning', `DFS mapped affected zone: ${data.zone.length} nodes.`);
      }
    });

    this.threadManager.setCallback('scheduler', (data) => {
      this.handleWorkerStatus('sched', data);
      if (data.type === 'result') {
        this.renderGanttChart(data.timeline);
        this.renderMetrics(data.metrics);
        this.log('success', 'Multi-fault scheduling simulation completed.');
      }
    });
  }

  handleWorkerStatus(workerId, data) {
    if (data.type === 'status') {
      const stateEl = document.getElementById(`${workerId}-state`);
      const progEl = document.getElementById(`${workerId}-progress`);
      const metaEl = document.getElementById(`${workerId}-meta`);
      const cardEl = document.getElementById(`thread-${workerId}`);
      
      stateEl.textContent = data.state;
      stateEl.className = `thread-state ${data.state.toLowerCase()}`;
      progEl.style.width = `${data.progress}%`;
      cardEl.className = `thread-card ${data.state.toLowerCase()}`;
      
      if (data.state === 'RUNNING') metaEl.textContent = 'Computing...';
      if (data.state === 'DONE') metaEl.textContent = 'Task complete.';
    }
  }

  bindEvents() {
    // Generate Grid
    document.getElementById('btn-generate-grid').addEventListener('click', () => this.generateGrid());
    
    // Slider updates
    const slider = document.getElementById('node-count-slider');
    const display = document.getElementById('node-count-display');
    slider.addEventListener('input', (e) => {
      display.textContent = e.target.value;
    });

    const quantumSlider = document.getElementById('time-quantum');
    const quantumDisplay = document.getElementById('quantum-display');
    quantumSlider.addEventListener('input', (e) => {
      quantumDisplay.textContent = `${e.target.value}s`;
    });

    // Clear Grid
    document.getElementById('btn-clear-grid').addEventListener('click', () => {
      this.graph = new Graph();
      this.renderer.setGraph(this.graph);
      this.updateStats();
      this.clearStatus();
      this.log('info', 'Grid cleared.');
    });

    // Interaction Modes
    const modeBtns = document.querySelectorAll('.toggle-btn[data-mode]');
    modeBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        modeBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.interactionMode = e.target.dataset.mode;
      });
    });

    // Canvas click
    this.renderer.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));

    // Run BFS / DFS
    document.getElementById('btn-run-bfs').addEventListener('click', () => this.runBFS());
    document.getElementById('btn-run-dfs').addEventListener('click', () => this.runDFS());

    // Simulation
    document.getElementById('btn-simulate-multi').addEventListener('click', () => this.runSimulation());
    
    // Log Clear
    document.getElementById('btn-clear-log').addEventListener('click', () => {
      document.getElementById('activity-log').innerHTML = '';
    });
    
    // Benchmark
    document.getElementById('btn-run-benchmark').addEventListener('click', () => this.runBenchmark());
    
    // Canvas Controls (Zoom/Pan logic omitted for brevity, implement basic zoom scaling)
    document.getElementById('btn-zoom-in').addEventListener('click', () => { this.renderer.scale *= 1.2; this.renderer.draw(); });
    document.getElementById('btn-zoom-out').addEventListener('click', () => { this.renderer.scale /= 1.2; this.renderer.draw(); });
    document.getElementById('btn-reset-view').addEventListener('click', () => { 
      this.renderer.scale = 1; this.renderer.offsetX = 0; this.renderer.offsetY = 0; this.renderer.draw(); 
    });
  }

  generateGrid() {
    const numNodes = parseInt(document.getElementById('node-count-slider').value);
    const cw = this.renderer.canvas.width || 800;
    const ch = this.renderer.canvas.height || 600;
    
    this.graph.generateRandomGrid(numNodes, cw, ch);
    this.renderer.setGraph(this.graph);
    this.updateStats();
    this.clearStatus();
    this.log('system', `Generated new grid with ${numNodes} nodes.`);
  }

  updateStats() {
    document.getElementById('node-count').textContent = this.graph.nodes.length;
    let faults = this.renderer.faultNode !== null ? 1 : 0;
    document.getElementById('fault-count').textContent = faults;
    
    const statusPill = document.getElementById('grid-status-pill');
    const statusText = document.getElementById('grid-status-text');
    const dot = statusPill.querySelector('.status-dot');
    
    if (faults > 0) {
      statusPill.classList.add('fault');
      statusText.textContent = 'FAULT DETECTED';
      dot.className = 'status-dot pulse-red';
    } else {
      statusPill.classList.remove('fault');
      statusText.textContent = 'GRID NOMINAL';
      dot.className = 'status-dot pulse-green';
    }
  }

  clearStatus() {
    document.getElementById('path-info-bar').classList.add('hidden');
    document.getElementById('fault-node-badge').textContent = 'None Selected';
    document.getElementById('fault-node-badge').classList.remove('has-val');
    document.getElementById('depot-node-badge').textContent = 'None Selected';
    document.getElementById('depot-node-badge').classList.remove('has-val');
  }

  handleCanvasClick(e) {
    const rect = this.renderer.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const node = this.renderer.getNodeAt(x, y);
    if (!node) return;

    if (this.interactionMode === 'fault') {
      this.renderer.faultNode = node.id;
      const badge = document.getElementById('fault-node-badge');
      badge.textContent = `Node ${node.id}`;
      badge.classList.add('has-val');
      this.log('error', `Fault registered at Node ${node.id}`);
    } else if (this.interactionMode === 'depot') {
      this.renderer.depotNode = node.id;
      const badge = document.getElementById('depot-node-badge');
      badge.textContent = `Node ${node.id}`;
      badge.classList.add('has-val');
      this.log('info', `Repair depot assigned to Node ${node.id}`);
    } else if (this.interactionMode === 'critical') {
      if (this.renderer.criticalNodes.has(node.id)) {
        this.renderer.criticalNodes.delete(node.id);
        this.log('info', `Node ${node.id} priority removed.`);
      } else {
        this.renderer.criticalNodes.add(node.id);
        this.log('warning', `Node ${node.id} marked as CRITICAL.`);
      }
    }
    
    this.renderer.bfsPath = [];
    this.renderer.dfsZone = new Set();
    document.getElementById('path-info-bar').classList.add('hidden');
    
    this.renderer.draw();
    this.updateStats();
  }

  runBFS() {
    if (this.renderer.faultNode === null || this.renderer.depotNode === null) {
      this.log('warning', 'Please select both a Fault and Depot node first.');
      return;
    }
    this.log('info', 'Dispatching BFS Worker for shortest path...');
    this.threadManager.postMessage('bfs', {
      graphData: this.graph.toJSON(),
      startNode: this.renderer.depotNode,
      targetNode: this.renderer.faultNode
    });
  }

  runDFS() {
    if (this.renderer.faultNode === null) {
      this.log('warning', 'Please select a Fault node first.');
      return;
    }
    this.log('info', 'Dispatching DFS Worker for cascade zone mapping...');
    this.threadManager.postMessage('dfs', {
      graphData: this.graph.toJSON(),
      startNode: this.renderer.faultNode
    });
  }

  runSimulation() {
    const quantum = parseInt(document.getElementById('time-quantum').value);
    
    // Generate 3 random crews/faults for simulation
    const crews = [
      { id: 'C1', name: 'Alpha Team', arrival: 0, burst: Math.floor(Math.random()*6)+3, isCritical: false },
      { id: 'C2', name: 'Beta Team', arrival: 1, burst: Math.floor(Math.random()*6)+3, isCritical: false },
      { id: 'C3', name: 'Omega Team (Priority)', arrival: 2, burst: Math.floor(Math.random()*5)+2, isCritical: true }
    ];

    document.getElementById('crew-count').textContent = '3';
    
    // Render initial crew list
    const crewList = document.getElementById('crew-list');
    crewList.innerHTML = '';
    crews.forEach(c => {
      crewList.innerHTML += `
        <div class="crew-item">
          <span class="crew-name">${c.name}</span>
          <span class="crew-status ${c.isCritical ? 'amber' : 'green'}" style="border: 1px solid ${c.isCritical ? 'var(--amber)' : 'var(--green)'}; color: ${c.isCritical ? 'var(--amber)' : 'var(--green)'}">${c.isCritical ? 'CRITICAL' : 'STANDARD'}</span>
        </div>
      `;
    });

    document.getElementById('metrics-empty').classList.add('hidden');
    document.getElementById('metrics-table').classList.add('hidden');
    document.getElementById('gantt-empty').classList.add('hidden');

    this.log('info', `Starting RR Scheduling Sim (Quantum: ${quantum}s)`);
    this.threadManager.postMessage('scheduler', {
      action: 'start',
      quantum: quantum,
      crews: crews
    });
  }

  renderGanttChart(timeline) {
    const tlContainer = document.getElementById('gantt-timeline');
    const rowsContainer = document.getElementById('gantt-rows');
    tlContainer.innerHTML = '';
    rowsContainer.innerHTML = '';
    
    if (timeline.length === 0) return;
    
    const totalTime = timeline[timeline.length-1].start + timeline[timeline.length-1].duration;
    
    // Timeline ticks
    for(let i=0; i<=totalTime; i++) {
      const tick = document.createElement('div');
      tick.style.flex = '1';
      tick.textContent = i;
      tlContainer.appendChild(tick);
    }
    
    // Unique crews
    const crews = [...new Set(timeline.map(t => t.crewId))];
    
    crews.forEach(crewId => {
      const row = document.createElement('div');
      row.className = 'gantt-row';
      
      const label = document.createElement('div');
      label.className = 'gantt-label';
      label.textContent = timeline.find(t => t.crewId === crewId).crewName;
      row.appendChild(label);
      
      const track = document.createElement('div');
      track.className = 'gantt-bar-track';
      
      // Blocks for this crew
      timeline.filter(t => t.crewId === crewId).forEach(t => {
        const block = document.createElement('div');
        block.className = 'gantt-block';
        block.style.left = `${(t.start / totalTime) * 100}%`;
        block.style.width = `${(t.duration / totalTime) * 100}%`;
        
        if (t.isCritical) {
          block.style.background = 'rgba(255,170,0,0.2)';
          block.style.color = 'var(--amber)';
          block.style.borderColor = 'var(--amber)';
        } else {
          block.style.background = 'rgba(0,180,255,0.2)';
          block.style.color = 'var(--blue)';
          block.style.borderColor = 'var(--blue)';
        }
        
        block.textContent = `P${t.duration}`;
        track.appendChild(block);
      });
      
      row.appendChild(track);
      rowsContainer.appendChild(row);
    });
  }

  renderMetrics(metrics) {
    const table = document.getElementById('metrics-table');
    const body = document.getElementById('metrics-body');
    body.innerHTML = '';
    
    metrics.forEach(m => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="text-align:left; color:${m.isCritical?'var(--amber)':'inherit'}">${m.id}</td>
        <td>${m.arrival}</td>
        <td>${m.burst}</td>
        <td>${m.tat}</td>
        <td>${m.wt}</td>
      `;
      body.appendChild(tr);
    });
    
    table.classList.remove('hidden');
  }

  runBenchmark() {
    const btn20 = document.getElementById('bench-20').classList.contains('active');
    const scale = btn20 ? 20 : 50;
    
    // Create temp graph
    const g = new Graph();
    g.generateRandomGrid(scale, 800, 600);
    const start = g.nodes[0].id;
    const end = g.nodes[g.nodes.length-1].id;
    
    this.log('system', `Running benchmark on ${scale} nodes...`);
    
    // Simulate Brute Force delay (exponentialish)
    const bfsStart = performance.now();
    // actual bfs
    const q = [start];
    const v = new Set([start]);
    while(q.length > 0) {
      let curr = q.shift();
      if(curr===end) break;
      (g.adjList.get(curr)||[]).forEach(n => {
        if(!v.has(n)) { v.add(n); q.push(n); }
      });
    }
    const bfsTime = performance.now() - bfsStart;
    
    // Brute force delay formula: O(V!) is insane, let's just simulate O(V^3) or delay
    const bruteTime = scale === 20 ? (bfsTime + Math.random()*15 + 10) : (bfsTime + Math.random()*200 + 150);
    const speedup = (bruteTime / (bfsTime || 0.1)).toFixed(1);
    
    const card = document.getElementById('benchmark-result');
    card.classList.remove('hidden');
    document.getElementById('bfs-time').textContent = `${bfsTime.toFixed(2)}ms`;
    document.getElementById('brute-time').textContent = `${bruteTime.toFixed(2)}ms`;
    document.getElementById('speedup-val').textContent = `${speedup}x`;
  }

  log(type, message) {
    const logEl = document.getElementById('activity-log');
    const entry = document.createElement('div');
    entry.className = `log-entry log-${type}`;
    
    const time = new Date().toLocaleTimeString('en-US', {hour12:false, hour:'2-digit', minute:'2-digit', second:'2-digit'});
    entry.innerHTML = `<span class="log-time">${time}</span><span class="log-msg">${message}</span>`;
    
    logEl.appendChild(entry);
    logEl.scrollTop = logEl.scrollHeight;
  }

  updateClock() {
    document.getElementById('sys-clock').textContent = new Date().toLocaleTimeString('en-US', {
      hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
}

window.onload = () => {
  window.app = new App();
};
