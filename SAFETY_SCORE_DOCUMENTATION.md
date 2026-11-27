# Safety Score Calculation API Documentation

## Overview
The enhanced safety score calculation now uses multiple real-time data sources to provide a comprehensive risk assessment for travelers. The system combines weather conditions, criminal history, accident rates, and official travel advisories into a single composite safety score.

## Endpoint
**POST** `/api/safety/score`

### Authentication
Required: JWT token via `Authorization: Bearer <token>`

### Request Body
```json
{
  "location": "string - Location name (e.g., 'New Delhi')",
  "lat": "number - Latitude of the location (required)",
  "lng": "number - Longitude of the location (required)",
  "countryCode": "string - ISO country code (optional, defaults to 'IN')"
}
```

### Response Format
```json
{
  "success": true,
  "data": {
    "location": "New Delhi",
    "latitude": 28.7041,
    "longitude": 77.1025,
    "score": 72,
    "riskLevel": "moderate",
    "scoreBreakdown": {
      "travelAdvisory": 70,
      "weather": 85,
      "crimeRate": 65,
      "accidentRate": 75
    },
    "factors": [
      {
        "name": "Travel Advisory",
        "value": "Exercise Increased Caution",
        "score": 70
      },
      {
        "name": "Weather Condition",
        "value": "clear",
        "temperature": 298.15,
        "score": 95
      },
      {
        "name": "Crime Rate",
        "value": "Based on country averages",
        "score": 65,
        "source": "Heuristic"
      },
      {
        "name": "Accident Rate",
        "value": "3 incidents nearby",
        "score": 75,
        "source": "OpenStreetMap"
      }
    ]
  }
}
```

## Data Sources & Calculation Formula

### 1. **Weather Data** (10% weight)
- **Source**: OpenWeatherMap API
- **Impact on Safety**:
  - Clear/Sunny: 95 points (very safe)
  - Mist/Fog: 70 points (reduced visibility)
  - Rain/Snow: 60 points (hazardous conditions)
  - Thunderstorm/Tornado: 40 points (severe danger)

### 2. **Crime Rate** (30% weight)
- **Source**: World Bank API (homicide rates per 100k population)
- **Fallback**: Country-based heuristics
- **Calculation**: Lower crime rates = higher safety scores
- **Impact**: 0-100 scale, normalized from crime statistics

### 3. **Accident Rate** (20% weight)
- **Source**: OpenStreetMap Overpass API (incident hotspots)
- **Fallback**: Country-based heuristics
- **Calculation**: More nearby incidents = lower safety score
- **Formula**: Score = max(40, 100 - (accidentCount × 5))

### 4. **Travel Advisory** (40% weight)
- **Source**: Travel-Advisory.info API
- **Calculation**: Government advisory level (0-5) converted to safety score
- **Formula**: (5 - advisory_score) × 20

### Composite Safety Score Formula
```
Composite Score = (Travel Advisory × 0.40) + 
                  (Crime Rate × 0.30) + 
                  (Accident Rate × 0.20) + 
                  (Weather × 0.10)
```

### Risk Levels
- **Low Risk**: Score ≥ 75
- **Moderate Risk**: 50 ≤ Score < 75
- **High Risk**: Score < 50

## Setup Instructions

### 1. Get OpenWeatherMap API Key
1. Visit [https://openweathermap.org/api](https://openweathermap.org/api)
2. Click "Sign Up" and create an account
3. Go to API keys section
4. Copy your API key
5. Add to `.env` file:
   ```
   OPENWEATHER_API_KEY=your_api_key_here
   ```

### 2. Other APIs (No Setup Required)
- **World Bank API**: Free, no registration needed
- **OpenStreetMap Overpass API**: Free, no registration needed
- **Travel-Advisory.info**: Free, no registration needed

### 3. Environment Variables
Update your `.env` file:
```bash
# Weather Data
OPENWEATHER_API_KEY=your_openweather_api_key_here

# Optional: Country Code (defaults to 'IN')
DEFAULT_COUNTRY_CODE=IN
```

## Example Usage

### Using cURL
```bash
curl -X POST http://localhost:5001/api/safety/score \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt_token>" \
  -d '{
    "location": "New Delhi",
    "lat": 28.7041,
    "lng": 77.1025,
    "countryCode": "IN"
  }'
```

### Using JavaScript/Fetch
```javascript
const response = await fetch('/api/safety/score', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    location: 'New Delhi',
    lat: 28.7041,
    lng: 77.1025,
    countryCode: 'IN'
  })
});

const data = await response.json();
console.log(data.data.score);  // 72
console.log(data.data.riskLevel);  // 'moderate'
```

## Error Handling
- If any single data source fails, the system falls back to heuristics
- No single API failure will crash the endpoint
- All scores are calculated even if some sources are unavailable
- Errors are logged for debugging

## Performance Notes
- **Typical Response Time**: 2-5 seconds (includes multiple API calls)
- **Timeout Settings**: 5 seconds per API call
- **Caching**: Consider implementing client-side caching for repeated requests
- **Rate Limiting**: Free tier APIs have rate limits; implement caching in production

## Future Enhancements
1. Add traffic congestion data from Google Maps
2. Integrate local police department incident data
3. Add natural disaster and weather warnings
4. Implement machine learning model for better prediction
5. Add historical data trends
6. Integrate with insurance data for accident rates

## Troubleshooting

### Weather API Returns "Demo" Data
- **Issue**: OPENWEATHER_API_KEY is not set or is "demo"
- **Solution**: Get a real API key from OpenWeatherMap and update `.env`

### Scores Always Show Heuristic Values
- **Issue**: Real-time APIs are timing out
- **Solution**: Check internet connection and API availability

### High Error Rates
- **Issue**: Rate limiting from APIs
- **Solution**: Implement caching and reduce request frequency
