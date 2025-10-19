# Component Documentation

## Overview

This document describes the main components used in the Bicing Barcelona application.

---

## Table of Contents

- [Page Components](#page-components)
- [Map Components](#map-components)
- [UI Components](#ui-components)
- [Hooks](#hooks)
- [Utilities](#utilities)

---

## Page Components

### Hero

**Location**: `components/hero.tsx`

Landing page hero section with 3D bike model.

**Features**:
- Animated gradient text
- Call-to-action button
- 3D bike model visualization
- Responsive design

**Usage**:
```tsx
import { Hero } from "@/components/hero";

<Hero />
```

---

### Features

**Location**: `components/features.tsx`

Displays key application features in a grid layout.

**Features**:
- AI Predictions
- Real-time updates
- All stations coverage
- Trend analysis

**Usage**:
```tsx
import { Features } from "@/components/features";

<Features />
```

---

### MapSection

**Location**: `components/map-section.tsx`

Main component integrating map, station list, and forecast.

**Props**:
None (uses hooks internally)

**State**:
- `selectedStation`: Currently selected station
- `userLocation`: User's geolocation
- `nearbyStations`: Computed nearby stations

**Features**:
- Interactive map
- Station list with search
- Geolocation integration
- Real-time updates indicator
- Forecast display for selected station

**Usage**:
```tsx
import { MapSection } from "@/components/map-section";

<MapSection />
```

**Key Functionality**:

```tsx
// Calculate nearby stations
const nearbyStations = useMemo(() => {
  if (!userLocation) {
    return stations.slice(0, 15);
  }

  const stationsWithDistance = stations.map((station) => ({
    ...station,
    distance: calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      station.lat,
      station.lng
    ),
  }));

  return stationsWithDistance
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 15);
}, [stations, userLocation]);
```

---

## Map Components

### ReactLeafletMap

**Location**: `components/react-leaflet-map.tsx`

Optimized Leaflet map component with dynamic marker rendering.

**Props**:
```typescript
interface ReactLeafletMapProps {
  stations: Station[];
  onStationClick?: (station: Station) => void;
  className?: string;
  userLocation?: Coordinates | null;
}
```

**Features**:
- Dynamic marker loading based on zoom
- User location marker with pulse animation
- Custom station markers (color-coded by availability)
- Popup on marker click
- Zoom and pan controls
- Performance optimizations

**Marker Colors**:
- 🟢 Green: High availability (≥60%)
- 🟠 Orange: Medium availability (30-59%)
- 🔴 Red: Low availability (<30%)

**Usage**:
```tsx
import { ReactLeafletMap } from "@/components/react-leaflet-map";

<ReactLeafletMap
  stations={stations}
  onStationClick={(station) => setSelectedStation(station)}
  userLocation={userLocation}
/>
```

**Performance**:

Dynamically limits markers based on zoom level:

```typescript
const getMaxMarkersByZoom = (zoom: number) => {
  if (zoom >= 16) return 500;
  if (zoom >= 14) return 200;
  if (zoom >= 12) return 100;
  return 50;
};
```

**User Location Marker**:

```typescript
// Blue pulsing marker with animation
const userIcon = L.divIcon({
  html: `
    <div style="position: relative; width: 40px; height: 40px;">
      <div style="/* Pulse animation */"></div>
      <div style="/* Inner dot */"></div>
    </div>
  `,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});
```

---

### StationForecast

**Location**: `components/station-forecast.tsx`

Displays AI-powered predictions for a selected station.

**Props**:
```typescript
interface StationForecastProps {
  stationId: number | null;
  stationName?: string;
  horizonMinutes?: number;
}
```

**Features**:
- Hourly predictions
- Availability level badges
- Loading and error states
- Formatted timestamps
- Forecast issue time

**Usage**:
```tsx
import { StationForecast } from "@/components/station-forecast";

<StationForecast
  stationId={selectedStation?.id}
  stationName={selectedStation?.name}
  horizonMinutes={60}
/>
```

**Availability Calculation**:

```typescript
const getAvailabilityLevel = (bikes: number, docks: number) => {
  const total = bikes + docks;
  if (total === 0) return "unavailable";
  const percentage = (bikes / total) * 100;
  if (percentage >= 60) return "high";
  if (percentage >= 30) return "medium";
  return "low";
};
```

---

## UI Components

### Card

**Location**: `components/ui/card.tsx`

Container component with variants.

**Usage**:
```tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

<Card>
  <CardHeader>
    <CardTitle>Station Details</CardTitle>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

---

### Badge

**Location**: `components/ui/badge.tsx`

Status indicator with color variants.

**Variants**:
- `default`: Primary color
- `secondary`: Secondary color
- `success`: Green (high availability)
- `warning`: Orange (medium availability)
- `destructive`: Red (low availability)
- `outline`: Border only

**Usage**:
```tsx
import { Badge } from "@/components/ui/badge";

<Badge variant="success">High</Badge>
<Badge variant="warning">Medium</Badge>
<Badge variant="destructive">Low</Badge>
```

---

### Button

**Location**: `components/ui/button.tsx`

Interactive button component.

**Variants**:
- `default`: Primary button
- `secondary`: Secondary button
- `ghost`: Transparent button
- `outline`: Outlined button
- `link`: Link-style button

**Sizes**:
- `sm`: Small
- `default`: Medium
- `lg`: Large
- `icon`: Square icon button

**Usage**:
```tsx
import { Button } from "@/components/ui/button";

<Button variant="default" size="sm">
  Click me
</Button>
```

---

### Alert

**Location**: `components/ui/alert.tsx`

Alert/notification component.

**Variants**:
- `default`: Info alert
- `destructive`: Error alert

**Usage**:
```tsx
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

<Alert variant="destructive">
  <AlertCircle className="h-4 w-4" />
  <AlertTitle>Error</AlertTitle>
  <AlertDescription>
    Something went wrong.
  </AlertDescription>
</Alert>
```

---

## Hooks

### useBicingStations

**Location**: `hooks/use-bicing-stations.ts`

Fetches and manages Bicing station data.

**Returns**:
```typescript
{
  stations: Station[];
  loading: boolean;
  error: string | null;
  isRefreshing: boolean;
}
```

**Features**:
- Auto-refresh every 30 seconds
- Data transformation
- Error handling
- Loading states

**Usage**:
```tsx
import { useBicingStations } from "@/hooks/use-bicing-stations";

function MyComponent() {
  const { stations, loading, error } = useBicingStations();

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return <div>{stations.length} stations</div>;
}
```

---

### useStationForecast

**Location**: `hooks/use-station-forecast.ts`

Fetches forecast data for a specific station.

**Parameters**:
```typescript
{
  stationId: number | null;
  horizonMinutes?: number;
  enabled?: boolean;
}
```

**Returns**:
```typescript
{
  forecast: StationForecast | null;
  loading: boolean;
  error: string | null;
}
```

**Usage**:
```tsx
import { useStationForecast } from "@/hooks/use-station-forecast";

function MyComponent({ stationId }: { stationId: number }) {
  const { forecast, loading, error } = useStationForecast({
    stationId,
    horizonMinutes: 60,
    enabled: !!stationId,
  });

  if (!forecast) return null;
  return <div>{forecast.forecast.length} predictions</div>;
}
```

---

### useGeolocation

**Location**: `hooks/use-geolocation.ts`

Manages user's geolocation.

**Returns**:
```typescript
{
  coordinates: Coordinates | null;
  loading: boolean;
  error: string | null;
  requestLocation: () => void;
}
```

**Features**:
- Browser geolocation API
- Permission handling
- Error states
- Manual trigger

**Usage**:
```tsx
import { useGeolocation } from "@/hooks/use-geolocation";

function MyComponent() {
  const {
    coordinates,
    loading,
    error,
    requestLocation
  } = useGeolocation();

  return (
    <button onClick={requestLocation} disabled={loading}>
      {loading ? 'Getting location...' : 'Get my location'}
    </button>
  );
}
```

---

## Utilities

### Distance Calculations

**Location**: `lib/distance.ts`

Utility functions for calculating distances between coordinates.

**Functions**:

#### calculateDistance

Calculates distance using Haversine formula.

```typescript
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number
```

**Returns**: Distance in kilometers

**Example**:
```typescript
import { calculateDistance } from "@/lib/distance";

const distance = calculateDistance(
  41.3851, 2.1734,  // Barcelona
  41.3879, 2.1699   // Nearby location
);
// Returns: 0.42 (km)
```

#### formatDistance

Formats distance for display.

```typescript
function formatDistance(km: number): string
```

**Returns**: Formatted string (e.g., "350 m" or "1.2 km")

**Example**:
```typescript
import { formatDistance } from "@/lib/distance";

formatDistance(0.35);  // "350 m"
formatDistance(1.234); // "1.2 km"
```

---

### Class Name Utilities

**Location**: `lib/utils.ts`

Utility for merging Tailwind classes.

**Function**:

```typescript
function cn(...inputs: ClassValue[]): string
```

**Usage**:
```typescript
import { cn } from "@/lib/utils";

<div className={cn(
  "base-class",
  isActive && "active-class",
  className
)} />
```

---

## Component Patterns

### Lazy Loading

Map component is lazy-loaded to improve initial page load:

```tsx
const ReactLeafletMap = dynamic(
  () => import("@/components/react-leaflet-map").then((mod) => ({
    default: mod.ReactLeafletMap,
  })),
  {
    ssr: false,
    loading: () => <LoadingSpinner />
  }
);
```

### Error Boundaries

Always handle loading and error states:

```tsx
function MyComponent() {
  const { data, loading, error } = useData();

  if (loading) return <Loader />;
  if (error) return <ErrorAlert message={error} />;
  if (!data) return <EmptyState />;

  return <DataDisplay data={data} />;
}
```

### Memoization

Use `useMemo` for expensive calculations:

```tsx
const nearbyStations = useMemo(() => {
  return stations
    .map(station => ({
      ...station,
      distance: calculateDistance(userLat, userLng, station.lat, station.lng)
    }))
    .sort((a, b) => a.distance - b.distance);
}, [stations, userLat, userLng]);
```

---

## Styling

All components use Tailwind CSS with custom theme:

```tsx
<Card className="p-4 bg-card border-border">
  <Badge variant="success" className="text-xs">
    High
  </Badge>
</Card>
```

### Common Patterns

- **Responsive grids**: `grid md:grid-cols-2 lg:grid-cols-3`
- **Spacing**: `space-y-4`, `gap-6`
- **Colors**: `bg-primary`, `text-accent`, `border-border`
- **Transitions**: `transition-all`, `hover:shadow-lg`

---

## Accessibility

All components follow accessibility best practices:

- Semantic HTML elements
- ARIA labels where needed
- Keyboard navigation support
- Focus indicators
- Color contrast compliance
