self.onmessage = function(e) {
  const { graphData, startNode } = e.data;
  const adjList = graphData.adjList;
  
  self.postMessage({ type: 'status', state: 'RUNNING', progress: 10 });
  
  const visited = new Set();
  const stack = [startNode];
  
  while(stack.length > 0) {
    const node = stack.pop();
    if (!visited.has(node)) {
      visited.add(node);
      const neighbors = adjList[node] || [];
      for (let neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          stack.push(neighbor);
        }
      }
    }
  }
  
  setTimeout(() => {
    self.postMessage({ 
      type: 'result', 
      zone: Array.from(visited) 
    });
    self.postMessage({ type: 'status', state: 'DONE', progress: 100 });
  }, 400);
};
