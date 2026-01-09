// Sample random origin-destination pairs in NYC for route generation

import * as fs from 'fs';
import * as path from 'path';

interface Point {
  lat: number;
  lon: number;
}

interface OriginDestinationPair {
  origin: Point;
  destination: Point;
  id: number;
}

// NYC bounding box
const NYC_BOUNDS = {
  minLon: -74.05,
  maxLon: -73.75,
  minLat: 40.63,
  maxLat: 40.85,
};

function randomPoint(): Point {
  return {
    lon: NYC_BOUNDS.minLon + Math.random() * (NYC_BOUNDS.maxLon - NYC_BOUNDS.minLon),
    lat: NYC_BOUNDS.minLat + Math.random() * (NYC_BOUNDS.maxLat - NYC_BOUNDS.minLat),
  };
}

function generatePairs(count: number): OriginDestinationPair[] {
  const pairs: OriginDestinationPair[] = [];

  for (let i = 0; i < count; i++) {
    pairs.push({
      id: i,
      origin: randomPoint(),
      destination: randomPoint(),
    });
  }

  return pairs;
}

// Generate 500 origin-destination pairs for better distribution
const pairs = generatePairs(500);

// Save to file
const outputPath = path.join(__dirname, 'origin-destination-pairs.json');
fs.writeFileSync(outputPath, JSON.stringify(pairs, null, 2));

console.log(`Generated ${pairs.length} origin-destination pairs`);
console.log(`Saved to: ${outputPath}`);
