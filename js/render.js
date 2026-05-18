export class Renderer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.graph = null;
    this.bfsPath = [];
    this.dfsZone = new Set();
    
    this.depotNode = null;
    this.faultNode = null;
    this.criticalNodes = new Set();

    this.nodeRadius = 12;
  }

  resize() {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight;
    this.draw();
  }

  setGraph(graph) {
    this.graph = graph;
    this.bfsPath = [];
    this.dfsZone = new Set();
    this.depotNode = null;
    this.faultNode = null;
    this.criticalNodes.clear();
    this.draw();
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.graph) return;

    this.ctx.save();
    this.ctx.translate(this.offsetX, this.offsetY);
    this.ctx.scale(this.scale, this.scale);

    // Draw DFS Zone (Hull or highlight)
    if (this.dfsZone.size > 0) {
      this.drawDFSZone();
    }

    // Draw Edges
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = 'rgba(107, 138, 170, 0.3)'; // text-secondary with alpha
    
    const drawnEdges = new Set();
    for (let [u, neighbors] of this.graph.adjList.entries()) {
      const uNode = this.graph.nodes.find(n => n.id === u);
      for (let v of neighbors) {
        const edgeId = u < v ? `${u}-${v}` : `${v}-${u}`;
        if (drawnEdges.has(edgeId)) continue;
        drawnEdges.add(edgeId);

        const vNode = this.graph.nodes.find(n => n.id === v);
        this.ctx.beginPath();
        this.ctx.moveTo(uNode.x, uNode.y);
        this.ctx.lineTo(vNode.x, vNode.y);
        this.ctx.stroke();
      }
    }

    // Draw BFS Path
    if (this.bfsPath.length > 1) {
      this.ctx.lineWidth = 4;
      this.ctx.strokeStyle = '#00b4ff'; // blue
      this.ctx.shadowColor = '#00b4ff';
      this.ctx.shadowBlur = 10;
      this.ctx.beginPath();
      
      const first = this.graph.nodes.find(n => n.id === this.bfsPath[0]);
      this.ctx.moveTo(first.x, first.y);
      for (let i = 1; i < this.bfsPath.length; i++) {
        const node = this.graph.nodes.find(n => n.id === this.bfsPath[i]);
        this.ctx.lineTo(node.x, node.y);
      }
      this.ctx.stroke();
      this.ctx.shadowBlur = 0;
    }

    // Draw Nodes
    for (let node of this.graph.nodes) {
      this.ctx.beginPath();
      this.ctx.arc(node.x, node.y, this.nodeRadius, 0, Math.PI * 2);
      
      if (node.id === this.faultNode) {
        this.ctx.fillStyle = '#ff3b5c'; // red
        this.ctx.shadowColor = '#ff3b5c';
        this.ctx.shadowBlur = 15;
      } else if (node.id === this.depotNode) {
        this.ctx.fillStyle = '#ffaa00'; // amber
        this.ctx.shadowColor = '#ffaa00';
        this.ctx.shadowBlur = 15;
      } else if (this.criticalNodes.has(node.id)) {
        this.ctx.fillStyle = '#bf5fff'; // purple
        this.ctx.shadowColor = '#bf5fff';
        this.ctx.shadowBlur = 10;
      } else {
        this.ctx.fillStyle = '#00ff88'; // green
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
      }

      this.ctx.fill();
      this.ctx.strokeStyle = '#080c18';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
      
      // Node label
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '10px "JetBrains Mono"';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.shadowBlur = 0;
      this.ctx.fillText(`N${node.id}`, node.x, node.y - this.nodeRadius - 6);
    }

    this.ctx.restore();
  }

  drawDFSZone() {
    this.ctx.fillStyle = 'rgba(255, 59, 92, 0.1)'; // translucent red
    this.ctx.strokeStyle = '#ff3b5c';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([5, 5]);

    for (let nodeId of this.dfsZone) {
      const node = this.graph.nodes.find(n => n.id === nodeId);
      if (!node) continue;
      this.ctx.beginPath();
      this.ctx.arc(node.x, node.y, this.nodeRadius * 2.5, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
    }
    this.ctx.setLineDash([]);
  }

  getNodeAt(x, y) {
    if (!this.graph) return null;
    
    // Convert screen coordinates to canvas coordinates based on scale/offset
    const cx = (x - this.offsetX) / this.scale;
    const cy = (y - this.offsetY) / this.scale;

    for (let node of this.graph.nodes) {
      const dx = node.x - cx;
      const dy = node.y - cy;
      if (dx * dx + dy * dy <= this.nodeRadius * this.nodeRadius * 2) {
        return node;
      }
    }
    return null;
  }
}
