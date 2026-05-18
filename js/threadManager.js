export class ThreadManager {
  constructor() {
    this.workers = {};
    this.callbacks = {};
  }

  createWorker(name, scriptPath) {
    if (this.workers[name]) {
      this.workers[name].terminate();
    }
    const worker = new Worker(scriptPath);
    this.workers[name] = worker;

    worker.onmessage = (e) => {
      if (this.callbacks[name]) {
        this.callbacks[name](e.data);
      }
    };
    
    worker.onerror = (err) => {
      console.error(`Worker [${name}] Error:`, err);
    };

    return worker;
  }

  setCallback(name, callback) {
    this.callbacks[name] = callback;
  }

  postMessage(name, data) {
    if (this.workers[name]) {
      this.workers[name].postMessage(data);
    }
  }

  terminate(name) {
    if (this.workers[name]) {
      this.workers[name].terminate();
      delete this.workers[name];
    }
  }
}
