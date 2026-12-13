# CarIs RD — Verifiable Vehicle History

A vehicle history platform for the Dominican used-car market. Every vehicle gets a
chronological, source-attributed record of maintenance, inspections, insurance
policies, claims, incidents and ownership changes — so a buyer can review a car's
past before negotiating its price.

Built as a single self-contained ASP.NET Core 8 process: REST API, domain rules and
SPA served from one application, with no external infrastructure required to run it.

> The product interface and the domain documentation are written in Spanish, the
> language of its target market.

---

## The problem

Used-car pricing in the Dominican Republic runs on information asymmetry. The seller
knows whether the odometer was rolled back, whether the car was in a collision, and
whether it has been serviced. The buyer knows the asking price. Maintenance records
live in paper folders at individual workshops, claims live inside insurers, and none
of it is accessible at the moment a price is being agreed.

The consequence is a market that discounts every vehicle for risk it cannot measure,
penalising the owners who actually maintained their cars.

## The solution

CarIs RD turns those scattered records into a single timeline per vehicle, keyed by
plate and VIN, where each entry carries its **provider**, **date**, **mileage**,
**cost** and a **verification flag**.

Two ideas drive the design:

- **Provenance over assertion.** An event is never just a claim — it records who
  reported it and whether the evidence was verified. Unverified entries are visible
  but visually distinct, so the record stays honest instead of merely looking
  complete.
- **The timeline must be defensible.** Business rules reject the edits that would
  make a history untrustworthy: odometer rollbacks, future-dated events, duplicate
  plates and duplicate VINs.

## Key features

| Capability | Behaviour |
|---|---|
| Vehicle registry | Plate, VIN, make, model, year, colour, mileage and owner — plate and VIN normalised to uppercase and enforced unique |
| Search | Partial, case-insensitive match across plate, VIN, make and model |
| Vehicle file | Detail view with a reverse-chronological event timeline |
| Event log | Seven event types: registration, maintenance, inspection, insurance, claim, incident, ownership |
| Integrity rules | Odometer can never decrease; events cannot be dated in the future; VIN must be exactly 17 characters |
| Operations dashboard | Fleet totals, verified count, incident/claim count and the five most recent events across all vehicles |
| REST API | Six endpoints plus a health check, with RFC 7807 Problem Details for validation errors |

## Architecture

The solution separates four concerns, each in its own folder:

```
Domain/           Entities, enums, validation and the DomainException type
Infrastructure/   VehicleStore — persistence and concurrency
Program.cs        Composition root and HTTP endpoint surface
wwwroot/          Single-page client
```

**Domain rules live in the domain layer.** `CreateVehicleRequest.Validate()` and
`CreateVehicleEventRequest.Validate()` return a `Dictionary<string, string[]>` that
maps directly onto `Results.ValidationProblem`, so field-level validation is
expressed once and surfaces identically over HTTP. Rules that need to see existing
data — duplicate plate, duplicate VIN, odometer rollback — raise `DomainException`
from inside the persistence transaction and become HTTP 409. That keeps the
distinction between *malformed input* (400) and *a well-formed request that
conflicts with current state* (409).

**Writes are serialised and atomic.** `VehicleStore` is registered as a singleton and
guards all access with a `SemaphoreSlim`. `MutateAsync` takes a delegate, applies it
to freshly-loaded data, serialises to a temporary file, then `File.Move(..., overwrite: true)`
into place. A rule violation throws before the write, so a rejected operation leaves
the data file untouched and the store is never observed half-applied.

**Enums cross the wire as names, not integers.**
`JsonStringEnumConverter(allowIntegerValues: false)` is configured on both the HTTP
pipeline and the store, so `"Maintenance"` is the only accepted form. Payloads and
the persisted file stay readable, and a renumbered enum cannot silently reinterpret
stored history.

**The client has no build step.** The SPA is plain JavaScript against `fetch` — no
bundler, no `node_modules`, no transpilation. `app.js` renders through template
literals with a deliberate `escapeHtml` helper applied to every user-supplied string.
`MapFallbackToFile("index.html")` lets client-side view switching coexist with the
API routes.

### Deliberately out of scope

There is no authentication and no relational database. This is an MVP whose point is
the domain model and its integrity rules. `REQUIREMENTS.md` records both the current
boundary and the intended path: PostgreSQL with EF Core, verified provider
identities, document evidence and an immutable audit trail.

## Technology stack

- **.NET 8** / ASP.NET Core Minimal APIs
- **System.Text.Json** with explicitly configured converters
- **Vanilla JavaScript** — no frontend framework or build tooling
- **Docker** — multi-stage build onto `mcr.microsoft.com/dotnet/aspnet:8.0`
- **GitHub Actions** — restore and Release build on every push and pull request

## Getting started

Requires the [.NET 8 SDK](https://dotnet.microsoft.com/download) or newer.

```bash
dotnet restore
dotnet run
```

Then open <http://localhost:5000>. On first start the application seeds three
demonstration vehicles and writes them to `App_Data/caris.json`.

### Docker

```bash
docker build -t caris-rd .
docker run -p 8080:8080 -v "$(pwd)/App_Data:/app/App_Data" caris-rd
```

The image listens on `8080`. Mount `/app/App_Data` to keep data across restarts.

### Dashboard design

The running application uses **Registro confiable**. The [design system](DESIGN.md)
documents its tokens, components, responsive layout and accessibility behavior.
Open the dashboard proposals locally to compare their layouts with sample data.

- [Registro confiable](docs/proposals/dashboard-registro-confiable.html)
- [Centro operativo](docs/proposals/dashboard-centro-operativo.html)
- [Expediente editorial](docs/proposals/dashboard-expediente-editorial.html)

The [original dashboard screenshot](docs/screenshots/dashboard.png) and the
[original static UI preview](docs/ui-preview.html) document the earlier interface.

## Configuration

No secrets, API keys or connection strings are required, so the project ships no
`.env` file. The two settings that exist are the standard ASP.NET Core ones:

| Setting | Default | Notes |
|---|---|---|
| `ASPNETCORE_URLS` | `http://localhost:5000`, `http://+:8080` in Docker | Bind address |
| `ASPNETCORE_ENVIRONMENT` | `Development` via `launchSettings.json` | Standard environment switch |

The data file path is derived from `ContentRootPath` and is not configurable in this
version. `App_Data/` is git-ignored — demo data is generated on first run rather
than committed.

## Testing

This repository contains no test project. The acceptance criteria in
`REQUIREMENTS.md` are automated in a separate BDD framework:

**→ [QualityFlow-CarIsRD](https://github.com/AndresCuello001/QualityFlow-CarIsRD)** — Reqnroll, NUnit, Playwright and RestSharp, covering the
API health check, vehicle search, and the UI flow of opening a vehicle file and
reading its timeline. That repository vendors a copy of this application as its test
target, so the suite runs from a single clone.

The `ci` workflow here verifies that the project restores and builds in Release
configuration on every push and pull request.

## Project structure

```
CarIsRD/
├── Domain/
│   └── Models.cs              Vehicle, VehicleEvent, EventType, request records + validation
├── Infrastructure/
│   └── VehicleStore.cs        Serialised JSON persistence, atomic writes, demo seed
├── wwwroot/
│   ├── index.html             Application shell — dashboard, search, vehicle file
│   ├── app.js                 API client, rendering and form handling
│   ├── styles.css             Responsive layout from 320px
│   └── assets/fonts/          Locally hosted Archivo font and license
├── docs/
│   ├── proposals/             Dashboard design proposals
│   ├── screenshots/           Original application captures
│   └── ui-preview.html        Original static preview with fixture data
├── Program.cs                 Service registration and endpoint definitions
├── Dockerfile                 Multi-stage SDK → ASP.NET runtime build
├── DESIGN.md                  Design system (Spanish)
├── REQUIREMENTS.md            Product vision, business rules, acceptance criteria (Spanish)
└── DEPLOYMENT.md              Container, persistence and custom-domain notes (Spanish)
```

### API surface

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Liveness probe for containers and CI |
| `GET` | `/api/dashboard` | Aggregate metrics and recent activity |
| `GET` | `/api/vehicles?query=` | List and search vehicle files |
| `GET` | `/api/vehicles/{id}` | Full vehicle file with timeline |
| `POST` | `/api/vehicles` | Register a vehicle |
| `POST` | `/api/vehicles/{id}/events` | Append an event to a vehicle's history |

---

## License

[MIT](LICENSE)
