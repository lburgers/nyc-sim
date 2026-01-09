'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DeckGL } from '@deck.gl/react';
import type { MapViewState } from '@deck.gl/core';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
mapboxgl.accessToken = MAPBOX_TOKEN;

// NYC bounding box center
const INITIAL_VIEW_STATE: MapViewState = {
  longitude: -73.985,
  latitude: 40.758,
  zoom: 12,
  pitch: 0,
  bearing: 0,
};

interface MapViewProps {
  layers?: any[];
}

export default function MapView({ layers = [] }: MapViewProps) {
  const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
  const [mapLoaded, setMapLoaded] = useState(false);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<any>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Initialize Mapbox map
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [INITIAL_VIEW_STATE.longitude, INITIAL_VIEW_STATE.latitude],
      zoom: INITIAL_VIEW_STATE.zoom,
      pitch: INITIAL_VIEW_STATE.pitch,
      bearing: INITIAL_VIEW_STATE.bearing,
      interactive: false, // Let deck.gl handle interactions
    });

    // Wait for map to load before rendering deck.gl
    map.on('load', () => {
      console.log('[MapView] Mapbox loaded');
      // Small delay to ensure WebGL context is fully initialized
      setTimeout(() => {
        setMapLoaded(true);
      }, 100);
    });

    map.on('error', (e) => {
      console.error('[MapView] Mapbox error:', e);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
  }, []);

  // Sync Mapbox map with deck.gl view state
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;

    mapRef.current.jumpTo({
      center: [viewState.longitude, viewState.latitude],
      zoom: viewState.zoom,
      bearing: viewState.bearing,
      pitch: viewState.pitch,
    });
  }, [viewState, mapLoaded]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={mapContainerRef} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      {mapLoaded && (
        <DeckGL
          ref={deckRef}
          viewState={viewState}
          onViewStateChange={({ viewState }) => setViewState(viewState as MapViewState)}
          controller={true}
          layers={layers}
          style={{ position: 'absolute' }}
          glOptions={{
            preserveDrawingBuffer: true,
          }}
          onWebGLInitialized={(gl) => {
            console.log('[MapView] DeckGL WebGL initialized');
          }}
          onError={(error) => {
            console.error('[MapView] DeckGL error:', error);
          }}
        />
      )}
      {!mapLoaded && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: 'white',
            fontSize: '14px',
          }}
        >
          Loading map...
        </div>
      )}
    </div>
  );
}
