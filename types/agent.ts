// Agent type definitions for Phase 1

export type AgentType = 'pedestrian' | 'bike' | 'cab' | 'car' | 'bus';

export type AgentState = 'traveling' | 'idle' | 'waiting';

export interface Position {
  lon: number;
  lat: number;
}

export interface RouteGeometry {
  coordinates: Position[];
  totalDistance: number;
}

export interface Agent {
  id: string;
  type: AgentType;
  state: AgentState;

  // Current position and orientation
  position: Position;
  bearing: number; // degrees, 0 = north

  // Trip information (straight line for Phase 1, real routes in Phase 2)
  origin: Position;
  destination: Position;
  route: RouteGeometry;
  routeProgress: number; // 0-1

  // Timing
  startTime: number; // milliseconds
  endTime: number; // milliseconds
  speed: number; // meters per second

  // Visual properties
  color: [number, number, number];
  size: number;

  // Trail for visualization (last N positions)
  trail: Position[];
}

export interface AgentConfig {
  type: AgentType;
  speed: number; // meters per second
  speedVariance: number;
  tripDurationMin: number; // minutes
  tripDurationMax: number; // minutes
  color: [number, number, number];
  spawnWeight: number;
  size: number;
}

// Serialized agent data for efficient transfer to main thread
export interface SerializedAgentData {
  positions: Float32Array; // [lon1, lat1, lon2, lat2, ...]
  bearings: Float32Array;
  colors: Uint8Array; // [r1, g1, b1, r2, g2, b2, ...]
  sizes: Float32Array;
  count: number;
}
