// Message types for communication between main thread and workers

export interface WorkerMessage {
  type: string;
  data?: any;
}

export interface SimulationWorkerMessage extends WorkerMessage {
  type: 'init' | 'start' | 'stop' | 'update' | 'positions' | 'stats';
}

export interface DataLoaderWorkerMessage extends WorkerMessage {
  type: 'init' | 'query' | 'result' | 'error';
}

// Simulation worker specific types
export interface AgentPosition {
  id: string;
  lon: number;
  lat: number;
  bearing: number;
  color: [number, number, number];
  type: string;
}

export interface PositionsUpdate {
  positions: Float32Array;
  bearings: Float32Array;
  colors: Uint8Array;
  count: number;
  timestamp: number;
}

export interface SimulationStats {
  activeAgents: number;
  fps: number;
  timestamp: number;
}
