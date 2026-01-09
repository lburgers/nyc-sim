# NYC Agents Simulation

A beautiful ambient visualization of procedurally generated agents (pedestrians, bikes, cabs, cars, buses) moving across NYC following real street routes.

Inspired by [bikemap.nyc](https://bikemap.nyc/).

## Tech Stack

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **deck.gl** - GPU-accelerated WebGL visualization
- **Mapbox GL JS** - Interactive base map (direct integration, not react-map-gl)
- **DuckDB-WASM** - In-browser SQL database for Parquet data (Phase 2+)
- **OSRM** - Routing engine for real street routes (Phase 2+)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Mapbox account and API token (free tier works fine)

### Setup

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Mapbox token:**

   Create a `.env.local` file and add your Mapbox token:
   ```bash
   NEXT_PUBLIC_MAPBOX_TOKEN=your_mapbox_token_here
   ```

   Get your token from: https://account.mapbox.com/access-tokens/

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**

   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Status

Currently in **Phase 0: Project Setup** ✅

- [x] Next.js + TypeScript setup
- [x] deck.gl + Mapbox integration
- [x] Basic MapView component
- [x] 1000 static test points

### Upcoming Phases

- **Phase 1:** Simple moving agents (straight-line paths)
- **Phase 2:** Real NYC street routes via OSRM
- **Phase 3:** Multi-agent types (pedestrians, bikes, cabs, cars, buses)
- **Phase 4:** Realistic density patterns and scaling to 5K agents
- **Phase 5:** Visual polish and ambient design
- **Phase 6:** Performance optimization for 10K-20K agents
- **Phase 7:** Production deployment

## Development

### Project Structure

```
nyc-agents/
├── app/                  # Next.js App Router pages
├── components/           # React components
│   └── Map/             # Map visualization components
├── public/data/         # Static data files (routes, configs)
├── scripts/             # Pre-computation scripts
└── src/                 # Source code (to be added)
    ├── workers/         # Web Workers for simulation
    ├── lib/             # Core libraries
    └── types/           # TypeScript types
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run generate:sample-points` - Generate origin-destination pairs (Phase 2+)
- `npm run generate:routes` - Query OSRM for routes (Phase 2+)
- `npm run generate:parquet` - Convert routes to Parquet format (Phase 2+)

## Architecture

The application uses a three-layer architecture:

1. **Presentation Layer:** Next.js + Mapbox + deck.gl (GPU rendering)
2. **Simulation Layer:** Web Workers (agent state management, route loading)
3. **Data Layer:** Pre-computed routes (Parquet) + configs (JSON/GeoJSON)

See [`docs/architecture.md`](docs/architecture.md) for detailed design decisions (coming soon).

## Performance Targets

- 60 FPS at 5K agents (ideal)
- 30 FPS at 10K agents (acceptable)
- 20 FPS at 20K agents (degraded but usable)

## Contributing

This is a personal project, but suggestions and improvements are welcome!

## License

MIT
