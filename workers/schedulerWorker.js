self.onmessage = function(e) {
  const { action, quantum, crews } = e.data;
  
  if (action === 'start') {
    self.postMessage({ type: 'status', state: 'RUNNING', progress: 10 });
    
    // Sort by arrival time initially
    const processQueue = [...crews].sort((a, b) => a.arrival - b.arrival);
    const readyQueue = [];
    const timeline = [];
    
    let currentTime = 0;
    let completed = 0;
    const n = crews.length;
    
    // Initialize remaining burst times
    const remainingBurst = {};
    const turnAroundTime = {};
    const waitingTime = {};
    
    crews.forEach(c => {
      remainingBurst[c.id] = c.burst;
    });

    while (completed < n) {
      // Add newly arrived processes to ready queue
      while (processQueue.length > 0 && processQueue[0].arrival <= currentTime) {
        readyQueue.push(processQueue.shift());
      }
      
      if (readyQueue.length === 0) {
        currentTime++;
        continue;
      }
      
      // Sort readyQueue to put priority (critical) tasks first
      readyQueue.sort((a, b) => {
        if (a.isCritical && !b.isCritical) return -1;
        if (!a.isCritical && b.isCritical) return 1;
        return 0;
      });

      const currentCrew = readyQueue.shift();
      const timeSlice = Math.min(quantum, remainingBurst[currentCrew.id]);
      
      timeline.push({
        crewId: currentCrew.id,
        crewName: currentCrew.name,
        start: currentTime,
        duration: timeSlice,
        isCritical: currentCrew.isCritical
      });
      
      currentTime += timeSlice;
      remainingBurst[currentCrew.id] -= timeSlice;
      
      // Add any processes that arrived during this time slice
      while (processQueue.length > 0 && processQueue[0].arrival <= currentTime) {
        readyQueue.push(processQueue.shift());
      }
      
      if (remainingBurst[currentCrew.id] > 0) {
        readyQueue.push(currentCrew);
      } else {
        completed++;
        turnAroundTime[currentCrew.id] = currentTime - currentCrew.arrival;
        waitingTime[currentCrew.id] = turnAroundTime[currentCrew.id] - currentCrew.burst;
      }
    }
    
    setTimeout(() => {
      self.postMessage({ 
        type: 'result', 
        timeline,
        metrics: crews.map(c => ({
          ...c,
          tat: turnAroundTime[c.id],
          wt: waitingTime[c.id]
        }))
      });
      self.postMessage({ type: 'status', state: 'DONE', progress: 100 });
    }, 1000); // Simulate scheduling delay
  }
};
