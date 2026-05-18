#include <iostream>
#include <vector>
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <algorithm>
#include <iomanip>

using namespace std;

// --- GRAPH ALGORITHMS ---
class GridGraph {
    unordered_map<int, vector<int>> adjList;
public:
    void addEdge(int u, int v) {
        adjList[u].push_back(v);
        adjList[v].push_back(u);
    }

    // BFS for Shortest Path
    void runBFS(int start, int target) {
        cout << "\n[BFS] Running Shortest Path from " << start << " to " << target << "...\n";
        queue<int> q;
        unordered_set<int> visited;
        unordered_map<int, int> parent;
        
        q.push(start);
        visited.insert(start);

        bool found = false;
        while (!q.empty()) {
            int curr = q.front();
            q.pop();

            if (curr == target) {
                found = true;
                break;
            }

            for (int neighbor : adjList[curr]) {
                if (visited.find(neighbor) == visited.end()) {
                    visited.insert(neighbor);
                    parent[neighbor] = curr;
                    q.push(neighbor);
                }
            }
        }

        if (found) {
            vector<int> path;
            int curr = target;
            while (curr != start) {
                path.push_back(curr);
                curr = parent[curr];
            }
            path.push_back(start);
            reverse(path.begin(), path.end());
            
            cout << "Path found (" << path.size() - 1 << " hops): ";
            for (int i = 0; i < path.size(); i++) {
                cout << path[i] << (i == path.size() - 1 ? "" : " -> ");
            }
            cout << "\n";
        } else {
            cout << "No path found.\n";
        }
    }

    // DFS for Affected Zone
    void runDFS(int start) {
        cout << "\n[DFS] Mapping Affected Zone from Fault Node " << start << "...\n";
        vector<int> stack;
        unordered_set<int> visited;
        
        stack.push_back(start);
        while (!stack.empty()) {
            int curr = stack.back();
            stack.pop_back();

            if (visited.find(curr) == visited.end()) {
                visited.insert(curr);
                for (int neighbor : adjList[curr]) {
                    if (visited.find(neighbor) == visited.end()) {
                        stack.push_back(neighbor);
                    }
                }
            }
        }
        
        cout << "Affected Zone encompasses " << visited.size() << " connected nodes.\n";
    }
};

// --- OS SCHEDULING (ROUND ROBIN) ---
struct Crew {
    string id;
    int arrival;
    int burst;
    bool isCritical;
    int remaining;
    int tat = 0; // Turnaround Time
    int wt = 0;  // Waiting Time
};

void runRoundRobin(vector<Crew>& crews, int quantum) {
    cout << "\n[SCHEDULER] Running Round Robin (Quantum=" << quantum << ")\n";
    
    vector<Crew*> processQueue;
    vector<Crew*> readyQueue;
    
    for(auto& c : crews) {
        c.remaining = c.burst;
        processQueue.push_back(&c);
    }
    
    // Sort by arrival initially
    sort(processQueue.begin(), processQueue.end(), [](Crew* a, Crew* b) {
        return a->arrival < b->arrival;
    });

    int currentTime = 0;
    int completed = 0;
    int n = crews.size();

    cout << string(50, '-') << "\n";
    cout << "Time | Crew | Burst | Status\n";
    cout << string(50, '-') << "\n";

    while (completed < n) {
        // Add arrived processes
        while (!processQueue.empty() && processQueue.front()->arrival <= currentTime) {
            readyQueue.push_back(processQueue.front());
            processQueue.erase(processQueue.begin());
        }

        if (readyQueue.empty()) {
            currentTime++;
            continue;
        }

        // Priority override: move critical to front
        stable_sort(readyQueue.begin(), readyQueue.end(), [](Crew* a, Crew* b) {
            return a->isCritical && !b->isCritical;
        });

        Crew* curr = readyQueue.front();
        readyQueue.erase(readyQueue.begin());

        int timeSlice = min(quantum, curr->remaining);
        
        cout << setw(4) << currentTime << " | " << setw(4) << curr->id 
             << " |   " << timeSlice << "   | " << (curr->isCritical ? "[CRITICAL]" : "[STANDARD]") << "\n";

        currentTime += timeSlice;
        curr->remaining -= timeSlice;

        // Add newly arrived during this slice
        while (!processQueue.empty() && processQueue.front()->arrival <= currentTime) {
            readyQueue.push_back(processQueue.front());
            processQueue.erase(processQueue.begin());
        }

        if (curr->remaining > 0) {
            readyQueue.push_back(curr);
        } else {
            completed++;
            curr->tat = currentTime - curr->arrival;
            curr->wt = curr->tat - curr->burst;
        }
    }
    
    cout << string(50, '-') << "\n";
    cout << "\n[METRICS] Final Schedule Results:\n";
    cout << "Crew | AT | BT | TAT | WT\n";
    for (const auto& c : crews) {
        cout << setw(4) << c.id << " | " 
             << setw(2) << c.arrival << " | " 
             << setw(2) << c.burst << " | " 
             << setw(3) << c.tat << " | " 
             << setw(2) << c.wt << "\n";
    }
}

int main() {
    cout << "========================================\n";
    cout << "  PACKETPATH: SYSTEM BACKEND SIMULATOR  \n";
    cout << "========================================\n";

    // 1. Build Graph
    GridGraph graph;
    // Add 20 nodes with some edges to simulate a grid
    for(int i = 0; i < 19; i++) {
        graph.addEdge(i, i+1);
    }
    graph.addEdge(0, 5); graph.addEdge(5, 10); graph.addEdge(10, 15);
    graph.addEdge(4, 9); graph.addEdge(9, 14); graph.addEdge(14, 19);

    // 2. Run Graph Algorithms
    graph.runBFS(0, 19); // Depot at 0, Fault at 19
    graph.runDFS(10);    // Fault spreading from 10

    // 3. Run OS Scheduling Simulation
    vector<Crew> crews = {
        {"C1", 0, 8, false},
        {"C2", 1, 4, false},
        {"C3", 2, 9, true}  // Critical priority
    };

    runRoundRobin(crews, 3); // Quantum = 3

    return 0;
}
