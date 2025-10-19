# API Documentation

## Overview

The Bicing Barcelona application uses two main APIs:
1. **Bicing Stations API** - Official Barcelona API for real-time station data
2. **Forecast API** - Custom ML-powered predictions API

---

## Bicing Stations API

### Endpoint
```
GET /api/stations
```

This is a Next.js API route that proxies requests to the official Bicing API.

### Official Bicing API
```
GET https://www.bicing.barcelona/es/get-stations
```

### Response Format

```typescript
interface BicingStation {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  streetName: string;
  streetNumber: string;
  slots: number;
  bikes: number;
  type_bicing: number;
  electrical_bikes: number;
  mechanical_bikes: number;
  status: number;
  disponibilidad: number;
  icon: string;
  transition_start: string;
  transition_end: string;
  obcn: string;
}

interface BicingApiResponse {
  url_icon: string;
  url_icon2: string;
  url_icon3: string;
  url_icon4: string;
  url_icon5: string;
  estacions_icon: string;
  parametros_filtro: any[];
  stations: BicingStation[];
}
```

### Response Example

```json
{
  "stations": [
    {
      "id": "1",
      "type": "BIKE",
      "latitude": 41.3851,
      "longitude": 2.1734,
      "streetName": "Gran Via",
      "streetNumber": "760",
      "slots": 43,
      "bikes": 5,
      "type_bicing": 1,
      "electrical_bikes": 2,
      "mechanical_bikes": 3,
      "status": 1,
      "disponibilidad": 60,
      "icon": "green",
      "transition_start": "",
      "transition_end": "",
      "obcn": "OB-001"
    }
  ]
}
```

### Transformed Station Interface

The app transforms the raw API data into a cleaner format:

```typescript
interface Station {
  id: number;
  name: string;
  bikes: number;
  electricalBikes: number;
  mechanicalBikes: number;
  docks: number;
  prediction: "high" | "medium" | "low";
  lat: number;
  lng: number;
  status: number;
  type: string;
}
```

### Prediction Logic

Availability predictions are calculated client-side:

```typescript
if (disponibilidad >= 60) {
  prediction = "high";    // Green badge
} else if (disponibilidad >= 30) {
  prediction = "medium";  // Orange badge
} else {
  prediction = "low";     // Red badge
}
```

### Caching

```typescript
Cache-Control: public, s-maxage=60, stale-while-revalidate=120
```

- Fresh data for 60 seconds
- Stale data served for up to 120 seconds while revalidating

---

## Forecast API

### Endpoint
```
GET /api/forecast
```

This is a Next.js API route that proxies requests to your local Python forecasting API.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `station_id` | number | Yes | - | The ID of the station |
| `horizon_minutes` | number | No | 60 | Prediction timeframe in minutes |

### Request Example

```bash
GET /api/forecast?station_id=1&horizon_minutes=60
```

### Response Format

```typescript
interface ForecastDataPoint {
  eta: string;              // ISO 8601 timestamp
  bikes_available: number;
  docks_available: number;
}

interface StationForecast {
  station_id: number;
  horizon_minutes: number;
  forecast: ForecastDataPoint[];
  issued_at: string;        // ISO 8601 timestamp
}
```

### Response Example

```json
{
  "station_id": 1,
  "horizon_minutes": 60,
  "forecast": [
    {
      "eta": "2025-10-16T08:11:12Z",
      "bikes_available": 5,
      "docks_available": 38
    },
    {
      "eta": "2025-10-16T08:19:12Z",
      "bikes_available": 4,
      "docks_available": 39
    },
    {
      "eta": "2025-10-16T08:31:12Z",
      "bikes_available": 3,
      "docks_available": 40
    },
    {
      "eta": "2025-10-16T08:55:12Z",
      "bikes_available": 2,
      "docks_available": 41
    }
  ],
  "issued_at": "2025-10-16T08:09:25.713516Z"
}
```

### Error Responses

#### 400 Bad Request
```json
{
  "error": "station_id is required"
}
```

#### 500 Internal Server Error
```json
{
  "error": "Failed to fetch forecast data",
  "details": "Connection refused"
}
```

### Caching

```typescript
Cache-Control: public, s-maxage=300, stale-while-revalidate=600
```

- Fresh data for 5 minutes
- Stale data served for up to 10 minutes while revalidating

### Python API Setup

The forecast API expects a Python server running on `http://localhost:8000`.

Example Python API endpoint:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/forecast")
async def get_forecast(station_id: int, horizon_minutes: int = 60):
    # Your ML model prediction logic here
    return {
        "station_id": station_id,
        "horizon_minutes": horizon_minutes,
        "forecast": [...],
        "issued_at": datetime.utcnow().isoformat()
    }
```

### Environment Configuration

Configure the forecast API URL:

```env
# .env.local
FORECAST_API_URL=http://localhost:8000
```

---

## React Hooks for API Consumption

### useBicingStations

Fetches and manages Bicing station data.

```typescript
import { useBicingStations } from "@/hooks/use-bicing-stations";

function MyComponent() {
  const { stations, loading, error, isRefreshing } = useBicingStations();

  // stations: Station[]
  // loading: boolean
  // error: string | null
  // isRefreshing: boolean
}
```

**Features**:
- Auto-refresh every 30 seconds
- Loading and error states
- Refresh indicator
- Data transformation

### useStationForecast

Fetches forecast data for a specific station.

```typescript
import { useStationForecast } from "@/hooks/use-station-forecast";

function MyComponent() {
  const { forecast, loading, error } = useStationForecast({
    stationId: 1,
    horizonMinutes: 60,
    enabled: true
  });

  // forecast: StationForecast | null
  // loading: boolean
  // error: string | null
}
```

**Features**:
- Conditional fetching with `enabled` flag
- Automatic refetch on parameter changes
- Loading and error states

---

## Rate Limiting

### Bicing API
The official Bicing API doesn't specify rate limits, but we recommend:
- Maximum 1 request per second
- Implement caching to reduce load

### Forecast API
Configure based on your Python API capabilities:
- Client-side caching (5 minutes)
- Request debouncing on station selection

---

## Error Handling

All API routes follow a consistent error format:

```typescript
{
  error: string;        // Human-readable error message
  details?: string;     // Technical details (optional)
}
```

### Common HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 400 | Bad Request - Invalid parameters |
| 404 | Not Found - Resource doesn't exist |
| 500 | Internal Server Error - Server/network issue |
| 502 | Bad Gateway - Upstream API failed |
| 503 | Service Unavailable - API temporarily down |

---

## Best Practices

1. **Always handle loading states** - Show spinners or skeletons
2. **Display user-friendly errors** - Don't expose technical details to users
3. **Implement retry logic** - For transient failures
4. **Use caching** - Reduce API calls and improve performance
5. **Respect rate limits** - Implement throttling if needed

---

## Testing APIs

### Test Bicing Stations API

```bash
curl http://localhost:3000/api/stations
```

### Test Forecast API

```bash
curl "http://localhost:3000/api/forecast?station_id=1&horizon_minutes=60"
```

### Test Python API Directly

```bash
curl "http://localhost:8000/forecast?station_id=1&horizon_minutes=60"
```

---

## Troubleshooting

### CORS Errors

If you see CORS errors when calling the forecast API:

1. Ensure your Python API has CORS middleware configured
2. Or use the Next.js proxy (`/api/forecast`) instead of direct calls

### 502 Bad Gateway

If the forecast API returns 502:

1. Verify Python API is running: `curl http://localhost:8000/forecast?station_id=1`
2. Check `FORECAST_API_URL` environment variable
3. Ensure no firewall blocking localhost connections

### Slow Response Times

If APIs are slow:

1. Check network connectivity
2. Verify caching is working
3. Monitor Python API performance
4. Consider implementing request debouncing
