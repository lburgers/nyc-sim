// Geographic utility functions

import type { Position } from '@/types/agent';

/**
 * Calculate the Haversine distance between two points in meters
 */
export function calculateDistance(pos1: Position, pos2: Position): number {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (pos1.lat * Math.PI) / 180;
  const φ2 = (pos2.lat * Math.PI) / 180;
  const Δφ = ((pos2.lat - pos1.lat) * Math.PI) / 180;
  const Δλ = ((pos2.lon - pos1.lon) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Calculate the bearing from pos1 to pos2 in degrees (0-360, 0 = north)
 */
export function calculateBearing(pos1: Position, pos2: Position): number {
  const φ1 = (pos1.lat * Math.PI) / 180;
  const φ2 = (pos2.lat * Math.PI) / 180;
  const Δλ = ((pos2.lon - pos1.lon) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  const θ = Math.atan2(y, x);
  const bearing = ((θ * 180) / Math.PI + 360) % 360;

  return bearing;
}

/**
 * Interpolate between two positions along a straight line
 * @param pos1 Start position
 * @param pos2 End position
 * @param progress Value between 0 and 1
 * @returns Interpolated position
 */
export function interpolatePosition(
  pos1: Position,
  pos2: Position,
  progress: number
): Position {
  const clampedProgress = Math.max(0, Math.min(1, progress));

  return {
    lon: pos1.lon + (pos2.lon - pos1.lon) * clampedProgress,
    lat: pos1.lat + (pos2.lat - pos1.lat) * clampedProgress,
  };
}

/**
 * Generate a random position within NYC bounds
 */
export function randomNYCPosition(): Position {
  const minLon = -74.05;
  const maxLon = -73.75;
  const minLat = 40.63;
  const maxLat = 40.85;

  return {
    lon: minLon + Math.random() * (maxLon - minLon),
    lat: minLat + Math.random() * (maxLat - minLat),
  };
}

/**
 * Check if a position is within NYC bounds
 */
export function isInNYCBounds(pos: Position): boolean {
  const minLon = -74.05;
  const maxLon = -73.75;
  const minLat = 40.63;
  const maxLat = 40.85;

  return (
    pos.lon >= minLon && pos.lon <= maxLon && pos.lat >= minLat && pos.lat <= maxLat
  );
}
