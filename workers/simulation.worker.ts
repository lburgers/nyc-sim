// Simulation Web Worker
// Manages agent states, updates positions, and handles lifecycle

import { TimeSystem } from '@/lib/simulation/TimeSystem';
import { AgentManager } from '@/lib/simulation/AgentManager';
import type { SimulationWorkerMessage } from '@/types/worker-messages';
import type { TimeSpeed } from '@/lib/simulation/TimeSystem';

// Worker state
let timeSystem: TimeSystem;
let agentManager: AgentManager;
let animationFrameId: number | null = null;
let frameCount = 0;
let lastFpsUpdate = 0;
let currentFps = 0;

// Target 30 FPS for simulation updates
const TARGET_FPS = 30;
const FRAME_TIME = 1000 / TARGET_FPS;
let lastFrameTime = 0;

// Message handler
self.onmessage = (event: MessageEvent<SimulationWorkerMessage>) => {
  const { type, data } = event.data;

  switch (type) {
    case 'init':
      handleInit(data);
      break;

    case 'start':
      handleStart();
      break;

    case 'stop':
      handleStop();
      break;

    case 'toggle':
      handleToggle();
      break;

    case 'setSpeed':
      handleSetSpeed(data.speed);
      break;

    default:
      console.warn('[SimulationWorker] Unknown message type:', type);
  }
};

async function handleInit(data: any) {
  const agentCount = data?.agentCount || 1000;

  timeSystem = new TimeSystem();
  agentManager = new AgentManager(agentCount);

  // Try to load pre-computed routes
  try {
    console.log('[SimulationWorker] Fetching pre-computed routes...');
    const response = await fetch('/data/routes.json');

    if (response.ok) {
      const routes = await response.json();
      agentManager.loadRoutes(routes);
      console.log('[SimulationWorker] Loaded', routes.length, 'pre-computed routes');
    } else {
      console.log('[SimulationWorker] No pre-computed routes found, using straight-line routes');
    }
  } catch (error) {
    console.log('[SimulationWorker] Failed to load routes, using straight-line routes:', error);
  }

  // Initialize agents at time 0
  agentManager.initializeAgents(0);

  console.log('[SimulationWorker] Initialized with', agentCount, 'agents');
  postMessage({ type: 'ready', data: { agentCount } });
}

function handleStart() {
  if (!timeSystem || !agentManager) {
    console.error('[SimulationWorker] Not initialized');
    return;
  }

  timeSystem.start();
  console.log('[SimulationWorker] Started');
  startSimulation();

  postMessage({ type: 'started' });
}

function handleStop() {
  if (!timeSystem) return;

  timeSystem.pause();
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  console.log('[SimulationWorker] Stopped');

  postMessage({ type: 'stopped' });
}

function handleToggle() {
  if (!timeSystem) return;

  if (timeSystem.isPausedState()) {
    handleStart();
  } else {
    handleStop();
  }
}

function handleSetSpeed(speed: TimeSpeed) {
  if (!timeSystem) return;

  timeSystem.setSpeed(speed);
  postMessage({ type: 'speedChanged', data: { speed } });
}

function startSimulation() {
  lastFrameTime = performance.now();
  lastFpsUpdate = performance.now();

  const loop = (currentRealTime: number) => {
    if (timeSystem.isPausedState()) return;

    // Throttle to target FPS
    const realElapsed = currentRealTime - lastFrameTime;
    if (realElapsed < FRAME_TIME) {
      animationFrameId = requestAnimationFrame(loop);
      return;
    }

    lastFrameTime = currentRealTime - (realElapsed % FRAME_TIME);

    // Update virtual time
    const virtualTime = timeSystem.update();

    // Update agents
    agentManager.updateAgents(virtualTime);

    // Serialize and send agent data to main thread
    const agentData = agentManager.serializeAgents();

    // Also send trail data (separate from typed arrays)
    const trails = agentManager.getTrails();

    postMessage(
      {
        type: 'positions',
        data: { ...agentData, trails },
      },
      // Transfer ownership for zero-copy
      [
        agentData.positions.buffer,
        agentData.bearings.buffer,
        agentData.colors.buffer,
        agentData.sizes.buffer,
      ]
    );

    // Calculate FPS
    frameCount++;
    if (currentRealTime - lastFpsUpdate >= 1000) {
      currentFps = Math.round((frameCount * 1000) / (currentRealTime - lastFpsUpdate));
      frameCount = 0;
      lastFpsUpdate = currentRealTime;

      // Send stats
      postMessage({
        type: 'stats',
        data: {
          fps: currentFps,
          agentCount: agentManager.getAgentCount(),
          virtualTime: virtualTime,
          speed: timeSystem.getSpeed(),
        },
      });
    }

    // Schedule next frame
    animationFrameId = requestAnimationFrame(loop);
  };

  animationFrameId = requestAnimationFrame(loop);
}

// Export empty object to make this a module
export {};
