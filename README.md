# Bicing Barcelona 🚴‍♂️

A modern web application for real-time bike availability tracking and AI-powered predictions for Barcelona's Bicing bike-sharing system.

![Next.js](https://img.shields.io/badge/Next.js-15.2-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.1-38bdf8?logo=tailwind-css)

## ✨ Features

- 🗺️ **Interactive Map**: Real-time visualization of all Bicing stations across Barcelona using Leaflet
- 🤖 **AI Predictions**: Machine learning-powered forecasts for bike availability
- 📍 **Geolocation**: Find nearest stations based on your current location
- 📊 **Live Data**: Real-time updates of bike and dock availability
- 🎨 **Modern UI**: Beautiful, responsive design with dark mode support
- ⚡ **Performance Optimized**: Dynamic marker rendering based on zoom level
- 🔄 **Auto-refresh**: Automatic data updates to keep information current

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Python 3.8+ (for the forecasting API)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ElizabethCF01/bicing-bcn-forecast-front.git
   cd bicing-barcelona
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   ```
   http://localhost:3000
   ```

### Setting up the Forecasting API

The app integrates with a local Python API for bike availability predictions.

1. **Start your forecasting API**
   ```bash
   # Make sure your API is running on http://localhost:8000
   python your_api.py
   ```

2. **Configure the API URL (optional)**

   Create a `.env.local` file:
   ```env
   FORECAST_API_URL=http://localhost:8000
   ```

## 📁 Project Structure

```
bicing-barcelona/
├── app/
│   ├── api/
│   │   ├── forecast/        # Forecast API proxy
│   │   │   └── route.ts
│   │   └── stations/        # Bicing stations API
│   │       └── route.ts
│   ├── globals.css          # Global styles and theme
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Home page
├── components/
│   ├── ui/                  # Reusable UI components
│   │   ├── badge.tsx
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   └── ...
│   ├── features.tsx         # Features section
│   ├── footer.tsx           # Footer component
│   ├── hero.tsx             # Hero section
│   ├── map-section.tsx      # Map and station list
│   ├── react-leaflet-map.tsx # Leaflet map component
│   └── station-forecast.tsx # Forecast visualization
├── hooks/
│   ├── use-bicing-stations.ts    # Fetch Bicing data
│   ├── use-geolocation.ts        # User location
│   └── use-station-forecast.ts   # Forecast data
├── lib/
│   ├── distance.ts          # Distance calculations
│   └── utils.ts             # Utility functions
└── public/                  # Static assets
```

## 🎨 Color Theme

The app uses a warm, inviting color palette inspired by Barcelona's Bicing bikes:

- **Primary**: Terracotta/Orange `oklch(0.62 0.15 35)` - Main actions
- **Secondary**: Burgundy Red `oklch(0.45 0.18 15)` - Secondary actions
- **Accent**: Fresh Green `oklch(0.68 0.15 145)` - Highlights and availability indicators

### Availability Badges

- 🟢 **High** (≥60%): Green - Good availability
- 🟠 **Medium** (30-59%): Orange - Moderate availability
- 🔴 **Low** (<30%): Red - Limited availability

## 🛠️ Technologies

### Frontend
- **Next.js 15.2** - React framework with App Router
- **React 19** - UI library
- **TypeScript 5** - Type safety
- **Tailwind CSS 4.1** - Utility-first CSS
- **Leaflet** - Interactive maps
- **Radix UI** - Accessible component primitives
- **Lucide React** - Icon library

### Styling
- **OKLch Color Space** - Perceptually uniform colors
- **CSS Variables** - Dynamic theming
- **next-themes** - Dark mode support

### Data & State
- **Axios** - HTTP client
- **React Hooks** - State management
- **SWR Pattern** - Data fetching with auto-refresh

## 📡 API Integration

### Bicing Stations API

The app fetches real-time data from Barcelona's official Bicing API:

**Endpoint**: `https://www.bicing.barcelona/es/get-stations`

**Response includes**:
- Station locations (latitude/longitude)
- Available bikes (electric & mechanical)
- Available docks
- Station status
- Real-time availability percentage

### Forecast API

Custom forecasting API for bike availability predictions:

**Endpoint**: `/api/forecast?station_id={id}&horizon_minutes={minutes}`

**Parameters**:
- `station_id` (required): Station ID
- `horizon_minutes` (optional, default: 60): Prediction timeframe

**Response**:
```json
{
  "station_id": 1,
  "horizon_minutes": 60,
  "forecast": [
    {
      "eta": "2025-10-16T08:11:12Z",
      "bikes_available": 5,
      "docks_available": 38
    }
  ],
  "issued_at": "2025-10-16T08:09:25.713516Z"
}
```

## 🗺️ Map Features

### Dynamic Marker Rendering

The map intelligently manages markers based on zoom level:

- **Zoom 16+**: Shows up to 500 stations (highly detailed)
- **Zoom 14-15**: Shows up to 200 stations
- **Zoom 12-13**: Shows up to 100 stations
- **Zoom <12**: Shows up to 50 stations

This ensures smooth performance while maintaining usability.

### User Location

When geolocation is enabled:

- Blue pulsing marker shows your location
- Map auto-centers on your position
- Stations are sorted by distance
- Distance is displayed for each station (e.g., "350 m", "1.2 km")

### Station Markers

Color-coded markers indicate availability:

- 🟢 **Green**: High availability (≥60%)
- 🟠 **Orange**: Medium availability (30-59%)
- 🔴 **Red**: Low availability (<30%)

## 🎯 Key Components

### MapSection
Main component integrating the map and station list.

**Features**:
- Interactive Leaflet map
- Station selection
- Geolocation integration
- Nearby stations list with distances
- Real-time updates indicator

### StationForecast
Displays AI-powered predictions for selected station.

**Shows**:
- Hourly predictions for next 60 minutes
- Bikes available at each timestamp
- Availability level badges
- Forecast issue time

### ReactLeafletMap
Optimized Leaflet map wrapper.

**Optimizations**:
- Dynamic marker loading
- Zoom-based visibility
- Efficient marker updates
- User location marker with pulse animation

## 🔧 Configuration

### Environment Variables

Create a `.env.local` file:

```env
# Forecast API URL (default: http://localhost:8000)
FORECAST_API_URL=http://localhost:8000

# Optional: Vercel Analytics
NEXT_PUBLIC_VERCEL_ANALYTICS=true
```

### Theme Customization

Edit `app/globals.css` to customize colors:

```css
:root {
  --primary: oklch(0.62 0.15 35);     /* Your primary color */
  --secondary: oklch(0.45 0.18 15);   /* Your secondary color */
  --accent: oklch(0.68 0.15 145);     /* Your accent color */
}
```

## 📱 Responsive Design

The app is fully responsive across all devices:

- **Mobile**: Optimized touch interactions, stacked layout
- **Tablet**: 2-column grid, improved map size
- **Desktop**: 3-column layout with full-width map

## 🚀 Deployment

### Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git push origin main
   ```

2. **Deploy to Vercel**
   ```bash
   npx vercel
   ```

3. **Set Environment Variables** in Vercel dashboard

### Build for Production

```bash
npm run build
npm start
```

The app will be available at `http://localhost:3000`

## 🧪 Development

### Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

### Type Checking

```bash
npx tsc --noEmit
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Barcelona City Council for providing the Bicing API
- The Next.js and React teams
- Leaflet.js for the mapping library
- Radix UI for accessible components
- All contributors and users

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ for Barcelona's cycling community
