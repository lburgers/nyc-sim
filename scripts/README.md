# Route Generation Scripts

These scripts pre-compute real NYC street routes using OSRM.

## Quick Start

1. **Start OSRM server** (first time takes ~5-10 minutes to download and process NYC OSM data):
   ```bash
   docker-compose up -d
   ```

2. **Wait for OSRM to be ready**:
   ```bash
   docker logs -f osrm-nyc
   ```
   Wait until you see: `[info] running and waiting for requests`

3. **Generate origin-destination pairs**:
   ```bash
   npm run generate:sample-points
   ```

4. **Query OSRM and generate routes**:
   ```bash
   npm run generate:routes
   ```

This will create `public/data/routes.json` with 100 pre-computed routes.

## Files

- `sample-points.ts` - Generates random origin-destination pairs in NYC
- `generate-routes.ts` - Queries OSRM for routes and saves to JSON
- `origin-destination-pairs.json` - Generated O-D pairs (gitignored)
- `routes-raw.json` - Full route data (gitignored)
- `../public/data/routes.json` - Lightweight routes for production use

## Stopping OSRM

```bash
docker-compose down
```

## Troubleshooting

**OSRM connection refused:**
- Make sure Docker is running
- Wait for OSRM to finish processing (check logs: `docker logs osrm-nyc`)

**No routes generated:**
- Check OSRM is responding: `curl http://localhost:5000/route/v1/foot/-73.985,40.758;-73.975,40.768`
