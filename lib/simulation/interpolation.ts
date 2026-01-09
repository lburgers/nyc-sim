// Route interpolation utilities

import type { Position, RouteGeometry } from '@/types/agent';
import { interpolatePosition, calculateBearing, calculateDistance } from '@/lib/utils/geo';

/**
 * Get the position along a route at a given progress (0-1)
 * Phase 2: Follows multi-point routes
 */
export function interpolateRoutePosition(
  route: RouteGeometry,
  progress: number
): Position {
  const clampedProgress = Math.max(0, Math.min(1, progress));

  if (route.coordinates.length < 2) {
    return route.coordinates[0] || { lon: 0, lat: 0 };
  }

  // For straight-line routes (2 points), use simple interpolation
  if (route.coordinates.length === 2) {
    const start = route.coordinates[0];
    const end = route.coordinates[1];
    return interpolatePosition(start, end, clampedProgress);
  }

  // For multi-point routes, calculate segment distances
  const segments: number[] = [];
  let totalDistance = 0;

  for (let i = 0; i < route.coordinates.length - 1; i++) {
    const segmentDist = calculateDistance(route.coordinates[i], route.coordinates[i + 1]);
    segments.push(segmentDist);
    totalDistance += segmentDist;
  }

  // Find which segment we're on
  const targetDistance = clampedProgress * totalDistance;
  let accumulatedDistance = 0;

  for (let i = 0; i < segments.length; i++) {
    const segmentDistance = segments[i];

    if (accumulatedDistance + segmentDistance >= targetDistance) {
      // We're on this segment
      const segmentProgress =
        (targetDistance - accumulatedDistance) / segmentDistance;

      return interpolatePosition(
        route.coordinates[i],
        route.coordinates[i + 1],
        segmentProgress
      );
    }

    accumulatedDistance += segmentDistance;
  }

  // Edge case: return last point
  return route.coordinates[route.coordinates.length - 1];
}

/**
 * Get the bearing along a route at a given progress (0-1)
 * Phase 2: Calculate bearing based on current segment
 */
export function interpolateRouteBearing(
  route: RouteGeometry,
  progress: number
): number {
  const clampedProgress = Math.max(0, Math.min(1, progress));

  if (route.coordinates.length < 2) {
    return 0;
  }

  // For straight-line routes
  if (route.coordinates.length === 2) {
    return calculateBearing(route.coordinates[0], route.coordinates[1]);
  }

  // Find which segment we're on
  const segments: number[] = [];
  let totalDistance = 0;

  for (let i = 0; i < route.coordinates.length - 1; i++) {
    const segmentDist = calculateDistance(route.coordinates[i], route.coordinates[i + 1]);
    segments.push(segmentDist);
    totalDistance += segmentDist;
  }

  const targetDistance = clampedProgress * totalDistance;
  let accumulatedDistance = 0;

  for (let i = 0; i < segments.length; i++) {
    const segmentDistance = segments[i];

    if (accumulatedDistance + segmentDistance >= targetDistance) {
      // Calculate bearing for this segment
      return calculateBearing(route.coordinates[i], route.coordinates[i + 1]);
    }

    accumulatedDistance += segmentDistance;
  }

  // Edge case: return bearing of last segment
  const lastIdx = route.coordinates.length - 1;
  return calculateBearing(route.coordinates[lastIdx - 1], route.coordinates[lastIdx]);
}

/**
 * Create a simple straight-line route between two positions
 * Used as fallback when real routes aren't available
 */
export function createStraightLineRoute(
  origin: Position,
  destination: Position,
  distance: number
): RouteGeometry {
  return {
    coordinates: [origin, destination],
    totalDistance: distance,
  };
}
