// Query OSRM for routes between origin-destination pairs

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

interface Route {
  id: number;
  origin: Point;
  destination: Point;
  coordinates: Point[];
  distance: number; // meters
  duration: number; // seconds
}

// Use public demo server if local is not available
const OSRM_URL = process.env.OSRM_URL || 'http://router.project-osrm.org';

async function queryRoute(origin: Point, destination: Point): Promise<any> {
  const url = `${OSRM_URL}/route/v1/foot/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`OSRM request failed: ${response.statusText}`);
  }

  return response.json();
}

async function generateRoutes() {
  // Read origin-destination pairs
  const pairsPath = path.join(__dirname, 'origin-destination-pairs.json');
  if (!fs.existsSync(pairsPath)) {
    console.error('Error: origin-destination-pairs.json not found');
    console.error('Run: npm run generate:sample-points first');
    process.exit(1);
  }

  const pairs: OriginDestinationPair[] = JSON.parse(fs.readFileSync(pairsPath, 'utf-8'));
  console.log(`Loaded ${pairs.length} origin-destination pairs`);

  const routes: Route[] = [];
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    process.stdout.write(`\rProcessing route ${i + 1}/${pairs.length}...`);

    try {
      const result = await queryRoute(pair.origin, pair.destination);

      if (result.code === 'Ok' && result.routes && result.routes.length > 0) {
        const osrmRoute = result.routes[0];

        // Convert coordinates from [lon, lat] to {lat, lon}
        const coordinates: Point[] = osrmRoute.geometry.coordinates.map(
          (coord: number[]) => ({
            lon: coord[0],
            lat: coord[1],
          })
        );

        routes.push({
          id: pair.id,
          origin: pair.origin,
          destination: pair.destination,
          coordinates,
          distance: osrmRoute.distance,
          duration: osrmRoute.duration,
        });

        successCount++;
      } else {
        console.error(`\nFailed to get route for pair ${pair.id}: ${result.code}`);
        failCount++;
      }
    } catch (error) {
      console.error(`\nError querying route for pair ${pair.id}:`, error);
      failCount++;
    }

    // Small delay to avoid overwhelming OSRM
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  console.log(`\n\nGenerated ${successCount} routes successfully`);
  console.log(`Failed: ${failCount}`);

  // Save routes
  const outputPath = path.join(__dirname, 'routes-raw.json');
  fs.writeFileSync(outputPath, JSON.stringify(routes, null, 2));
  console.log(`Saved to: ${outputPath}`);

  // Also save a lightweight version for production
  const lightweightRoutes = routes.map((route) => ({
    id: route.id,
    origin: route.origin,
    destination: route.destination,
    coordinates: route.coordinates,
    distance: route.distance,
    duration: route.duration,
  }));

  const publicPath = path.join(__dirname, '../public/data/routes.json');
  fs.mkdirSync(path.dirname(publicPath), { recursive: true });
  fs.writeFileSync(publicPath, JSON.stringify(lightweightRoutes));
  console.log(`Saved lightweight version to: ${publicPath}`);
}

generateRoutes().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
