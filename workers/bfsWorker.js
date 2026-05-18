self.onmessage = function(e) {
  const { graphData, startNode, targetNode } = e.data;
  const adjList = graphData.adjList;
  
  self.postMessage({ type: 'status', state: 'RUNNING', progress: 10 });
  
  const queue = [startNode];
  const visited = new Set([startNode]);
  const parent = new Map();
  
  let found = false;
  
  while (queue.length > 0) {
    const current = queue.shift();
    
    if (current === targetNode) {
      found = true;
      break;
    }
    
    const neighbors = adjList[current] || [];
    for (let neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        parent.set(neighbor, current);
        queue.push(neighbor);
      }
    }
  }
  
  const path = [];
  if (found) {
    let curr = targetNode;
    while (curr !== undefined) {
      path.unshift(curr);
      curr = parent.get(curr);
    }
  }
  
  // Simulate some heavy work delay
  setTimeout(() => {
    self.postMessage({ 
      type: 'result', 
      path: path,
      hops: path.length > 0 ? path.length - 1 : 0
    });
    self.postMessage({ type: 'status', state: 'DONE', progress: 100 });
  }, 600);
};
