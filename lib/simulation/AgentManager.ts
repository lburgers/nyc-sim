// AgentManager - Handles agent lifecycle, spawning, and updates

import type { Agent, AgentConfig, SerializedAgentData, RouteGeometry, Position } from '@/types/agent';
import { randomNYCPosition, calculateDistance } from '@/lib/utils/geo';
import { createStraightLineRoute } from './interpolation';
import { interpolateRoutePosition, interpolateRouteBearing } from './interpolation';

// Phase 1: Simple agent config (pedestrians only for now)
// Speed multiplied by 20x for better visualization
const DEFAULT_AGENT_CONFIG: AgentConfig = {
  type: 'pedestrian',
  speed: 28, // m/s (1.4 * 20 for faster movement)
  speedVariance: 6,
  tripDurationMin: 5, // minutes
  tripDurationMax: 30,
  color: [66, 135, 245],
  spawnWeight: 1,
  size: 4, // Smaller, like bikemap.nyc
};

interface PrecomputedRoute {
  id: number;
  origin: Position;
  destination: Position;
  coordinates: Position[];
  distance: number;
  duration: number;
}

export class AgentManager {
  private agents: Map<string, Agent> = new Map();
  private nextAgentId: number = 0;
  private maxAgents: number;
  private config: AgentConfig;
  private precomputedRoutes: PrecomputedRoute[] = [];
  private useRealRoutes: boolean = false;

  constructor(maxAgents: number = 1000, config?: AgentConfig, routes?: PrecomputedRoute[]) {
    this.maxAgents = maxAgents;
    this.config = config || DEFAULT_AGENT_CONFIG;

    if (routes && routes.length > 0) {
      this.precomputedRoutes = routes;
      this.useRealRoutes = true;
      console.log(`[AgentManager] Loaded ${routes.length} pre-computed routes`);
    } else {
      console.log(`[AgentManager] Using straight-line routes (no pre-computed routes provided)`);
    }

    console.log(`[AgentManager] Initialized with max ${maxAgents} agents`);
  }

  /**
   * Load routes from data (called from worker after fetching routes.json)
   */
  loadRoutes(routes: PrecomputedRoute[]): void {
    this.precomputedRoutes = routes;
    this.useRealRoutes = routes.length > 0;
    console.log(`[AgentManager] Loaded ${routes.length} pre-computed routes`);
  }

  /**
   * Initialize agents to the maximum count
   */
  initializeAgents(currentTime: number): void {
    for (let i = 0; i < this.maxAgents; i++) {
      this.spawnAgent(currentTime);
    }
    console.log(`[AgentManager] Spawned ${this.agents.size} initial agents`);
  }

  /**
   * Spawn a new agent
   */
  private spawnAgent(currentTime: number): Agent | null {
    if (this.agents.size >= this.maxAgents) {
      return null;
    }

    const id = `agent_${this.nextAgentId++}`;
    let origin: Position;
    let destination: Position;
    let route: RouteGeometry;
    let distance: number;

    // Use pre-computed route if available
    if (this.useRealRoutes && this.precomputedRoutes.length > 0) {
      // Randomly select a pre-computed route
      const selectedRoute =
        this.precomputedRoutes[
          Math.floor(Math.random() * this.precomputedRoutes.length)
        ];

      origin = selectedRoute.origin;
      destination = selectedRoute.destination;
      distance = selectedRoute.distance;

      route = {
        coordinates: selectedRoute.coordinates,
        totalDistance: distance,
      };
    } else {
      // Fallback to straight-line route
      origin = randomNYCPosition();
      destination = randomNYCPosition();
      distance = calculateDistance(origin, destination);
      route = createStraightLineRoute(origin, destination, distance);
    }

    // Calculate trip duration based on speed
    const speed =
      this.config.speed +
      (Math.random() - 0.5) * 2 * this.config.speedVariance;
    const durationSeconds = distance / speed;

    const agent: Agent = {
      id,
      type: this.config.type,
      state: 'traveling',
      position: origin,
      bearing: interpolateRouteBearing(route, 0),
      origin,
      destination,
      route,
      routeProgress: 0,
      startTime: currentTime,
      endTime: currentTime + durationSeconds * 1000,
      speed,
      color: [...this.config.color] as [number, number, number],
      size: this.config.size,
      trail: [origin], // Initialize trail with starting position
    };

    this.agents.set(id, agent);
    return agent;
  }

  /**
   * Update all agents for the current time
   */
  updateAgents(currentTime: number): void {
    const agentsToRespawn: string[] = [];
    const MAX_TRAIL_LENGTH = 15; // Keep last 15 positions for trail

    for (const [id, agent] of this.agents.entries()) {
      const tripDuration = agent.endTime - agent.startTime;
      const elapsed = currentTime - agent.startTime;
      const progress = Math.min(1, Math.max(0, elapsed / tripDuration));

      agent.routeProgress = progress;

      // Update position and bearing
      const newPosition = interpolateRoutePosition(agent.route, progress);
      agent.bearing = interpolateRouteBearing(agent.route, progress);

      // Add to trail if position changed significantly (avoid duplicates)
      const lastTrailPos = agent.trail[agent.trail.length - 1];
      const distanceFromLast = lastTrailPos
        ? calculateDistance(lastTrailPos, newPosition)
        : Infinity;

      if (distanceFromLast > 5) {
        // Only add if moved at least 5 meters
        agent.trail.push(newPosition);

        // Keep trail length manageable
        if (agent.trail.length > MAX_TRAIL_LENGTH) {
          agent.trail.shift();
        }
      }

      agent.position = newPosition;

      // Check if trip is complete
      if (progress >= 1) {
        agentsToRespawn.push(id);
      }
    }

    // Respawn completed agents
    for (const id of agentsToRespawn) {
      this.agents.delete(id);
      this.spawnAgent(currentTime);
    }
  }

  /**
   * Serialize agent data for efficient transfer to main thread
   * Uses typed arrays for zero-copy transfer
   */
  serializeAgents(): SerializedAgentData {
    const count = this.agents.size;
    const positions = new Float32Array(count * 2);
    const bearings = new Float32Array(count);
    const colors = new Uint8Array(count * 3);
    const sizes = new Float32Array(count);

    let i = 0;
    for (const agent of this.agents.values()) {
      // Position [lon, lat]
      positions[i * 2] = agent.position.lon;
      positions[i * 2 + 1] = agent.position.lat;

      // Bearing
      bearings[i] = agent.bearing;

      // Color [r, g, b]
      colors[i * 3] = agent.color[0];
      colors[i * 3 + 1] = agent.color[1];
      colors[i * 3 + 2] = agent.color[2];

      // Size
      sizes[i] = agent.size;

      i++;
    }

    return {
      positions,
      bearings,
      colors,
      sizes,
      count,
    };
  }

  /**
   * Get trails for all agents (for visualization)
   */
  getTrails(): Array<{ color: [number, number, number]; path: Position[] }> {
    const trails: Array<{ color: [number, number, number]; path: Position[] }> = [];

    for (const agent of this.agents.values()) {
      if (agent.trail.length > 1) {
        trails.push({
          color: agent.color,
          path: agent.trail,
        });
      }
    }

    return trails;
  }

  /**
   * Get the current number of active agents
   */
  getAgentCount(): number {
    return this.agents.size;
  }

  /**
   * Clear all agents
   */
  clear(): void {
    this.agents.clear();
    this.nextAgentId = 0;
  }
}
