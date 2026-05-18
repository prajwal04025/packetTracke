export class Graph {
  constructor() {
    this.nodes = []; // { id, x, y, type }
    this.adjList = new Map();
  }

  addNode(id, x, y, type = 'normal') {
    this.nodes.push({ id, x, y, type });
    this.adjList.set(id, []);
  }

  addEdge(u, v) {
    if (this.adjList.has(u) && this.adjList.has(v)) {
      if (!this.adjList.get(u).includes(v)) {
        this.adjList.get(u).push(v);
        this.adjList.get(v).push(u); // Undirected
      }
    }
  }

  generateRandomGrid(numNodes, width, height) {
    this.nodes = [];
    this.adjList.clear();
    
    const margin = 50;
    const cols = Math.ceil(Math.sqrt(numNodes));
    const rows = Math.ceil(numNodes / cols);
    
    const cellW = (width - margin * 2) / cols;
    const cellH = (height - margin * 2) / rows;

    for (let i = 0; i < numNodes; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      
      const x = margin + c * cellW + (Math.random() * cellW * 0.6);
      const y = margin + r * cellH + (Math.random() * cellH * 0.6);
      
      this.addNode(i, x, y);
    }

    // Create a connected graph by connecting to nearest neighbors
    // First, create a spanning tree to guarantee connectedness
    const unvisited = new Set(this.nodes.map(n => n.id));
    const visited = [];
    
    let current = this.nodes[0].id;
    unvisited.delete(current);
    visited.push(current);

    while (unvisited.size > 0) {
      const currNode = this.nodes.find(n => n.id === current);
      let closestId = null;
      let minD = Infinity;

      for (let uId of unvisited) {
        const uNode = this.nodes.find(n => n.id === uId);
        const d = Math.hypot(currNode.x - uNode.x, currNode.y - uNode.y);
        if (d < minD) {
          minD = d;
          closestId = uId;
        }
      }

      this.addEdge(current, closestId);
      unvisited.delete(closestId);
      visited.push(closestId);
      
      // Randomly jump to another visited node to branch out
      if (Math.random() > 0.5) {
        current = visited[Math.floor(Math.random() * visited.length)];
      } else {
        current = closestId;
      }
    }

    // Add some random extra edges for loops
    const extraEdges = Math.floor(numNodes * 1.5);
    for (let i = 0; i < extraEdges; i++) {
      const u = Math.floor(Math.random() * numNodes);
      
      // Find a close node
      const uNode = this.nodes[u];
      let v = -1;
      let minD = Infinity;
      for (let j = 0; j < numNodes; j++) {
        if (u === j) continue;
        const vNode = this.nodes[j];
        const d = Math.hypot(uNode.x - vNode.x, uNode.y - vNode.y);
        if (d < minD && !this.adjList.get(u).includes(j) && Math.random() > 0.3) {
          minD = d;
          v = j;
        }
      }
      if (v !== -1) {
        this.addEdge(u, v);
      }
    }
  }

  toJSON() {
    return {
      nodes: this.nodes,
      adjList: Object.fromEntries(this.adjList)
    };
  }
}
