'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ScatterplotLayer, PathLayer } from '@deck.gl/layers';
import TimeControls from '@/components/Controls/TimeControls';
import type { SerializedAgentData } from '@/types/agent';

// Dynamically import MapView to avoid SSR issues with Mapbox
const MapView = dynamic(() => import('@/components/Map/MapView'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full h-full bg-black">
      <p className="text-white">Loading map...</p>
    </div>
  ),
});

interface AgentPoint {
  position: [number, number];
  color: [number, number, number];
  size: number;
  trail?: [number, number][];
}

export default function Home() {
  const [agentPoints, setAgentPoints] = useState<AgentPoint[]>([]);
  const [trails, setTrails] = useState<any[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 10 | 100>(10); // Start at 10x by default
  const [fps, setFps] = useState(0);
  const [agentCount, setAgentCount] = useState(0);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    // Initialize simulation worker
    const worker = new Worker(new URL('../workers/simulation.worker.ts', import.meta.url));
    workerRef.current = worker;

    console.log('[NYC Agents] Initializing simulation worker...');

    // Handle messages from worker
    worker.onmessage = (event) => {
      const { type, data } = event.data;

      switch (type) {
        case 'ready':
          console.log('[NYC Agents] Worker ready with', data.agentCount, 'agents');
          setAgentCount(data.agentCount);
          break;

        case 'positions':
          handlePositionsUpdate(data);
          break;

        case 'stats':
          setFps(data.fps);
          setAgentCount(data.agentCount);
          break;

        case 'started':
          setIsPlaying(true);
          break;

        case 'stopped':
          setIsPlaying(false);
          break;

        case 'speedChanged':
          setSpeed(data.speed);
          break;

        default:
          break;
      }
    };

    worker.onerror = (error) => {
      console.error('[NYC Agents] Worker error:', error);
      console.error('[NYC Agents] Error details:', {
        message: error.message,
        filename: error.filename,
        lineno: error.lineno,
        colno: error.colno,
      });
    };

    // Initialize worker with 1000 agents
    worker.postMessage({ type: 'init', data: { agentCount: 1000 } });

    // Set default speed to 10x after initialization
    setTimeout(() => {
      worker.postMessage({ type: 'setSpeed', data: { speed: 10 } });
    }, 100);

    // Cleanup
    return () => {
      worker.terminate();
    };
  }, []);

  const handlePositionsUpdate = (data: any) => {
    const points: AgentPoint[] = [];

    for (let i = 0; i < data.count; i++) {
      points.push({
        position: [data.positions[i * 2], data.positions[i * 2 + 1]],
        color: [data.colors[i * 3], data.colors[i * 3 + 1], data.colors[i * 3 + 2]],
        size: data.sizes[i],
      });
    }

    setAgentPoints(points);

    // Update trails
    if (data.trails) {
      setTrails(data.trails);
    }
  };

  const handleTogglePlay = () => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'toggle' });
    }
  };

  const handleSpeedChange = (newSpeed: 1 | 10 | 100) => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'setSpeed', data: { speed: newSpeed } });
    }
  };

  const layers = useMemo(
    () => [
      // Trails layer (rendered first, below agents)
      new PathLayer({
        id: 'trails',
        data: trails,
        getPath: (d: any) => d.path.map((p: any) => [p.lon, p.lat]),
        getColor: (d: any) => [...d.color, 60], // Semi-transparent
        getWidth: 1.5,
        widthUnits: 'pixels',
        widthMinPixels: 1,
        widthMaxPixels: 3,
        capRounded: true,
        jointRounded: true,
        opacity: 0.6,
      }),
      // Agents layer (rendered on top)
      new ScatterplotLayer({
        id: 'agents',
        data: agentPoints,
        getPosition: (d: AgentPoint) => d.position,
        getFillColor: (d: AgentPoint) => d.color,
        getRadius: (d: AgentPoint) => d.size,
        radiusUnits: 'pixels',
        radiusMinPixels: 1.5,
        radiusMaxPixels: 8,
        pickable: true,
        opacity: 0.9,
      }),
    ],
    [agentPoints, trails]
  );

  return (
    <main id="map-container" className="relative w-screen h-screen">
      <MapView layers={layers} />

      {/* Info panel */}
      <div className="absolute top-4 left-4 z-10 bg-black/80 text-white p-4 rounded backdrop-blur-sm">
        <h1 className="text-2xl font-bold mb-2">NYC Agents Simulation</h1>
        <div className="text-sm space-y-1">
          <p>Phase 1: Simple Moving Agents</p>
          <p>Agents: {agentCount.toLocaleString()}</p>
          <p
            className={
              fps >= 25 ? 'text-green-400' : fps >= 15 ? 'text-yellow-400' : 'text-red-400'
            }
          >
            Simulation FPS: {fps}
          </p>
          <p className="text-xs text-gray-400 mt-2">
            {isPlaying ? '▶ Running' : '⏸ Paused'} @ {speed}x speed
          </p>
        </div>
      </div>

      {/* Time controls */}
      <div className="absolute bottom-4 left-4 z-10">
        <TimeControls
          isPlaying={isPlaying}
          speed={speed}
          onTogglePlay={handleTogglePlay}
          onSpeedChange={handleSpeedChange}
        />
      </div>
    </main>
  );
}
