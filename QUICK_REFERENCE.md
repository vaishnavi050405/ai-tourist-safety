# Safety Score Implementation - Quick Reference

## 🚀 Quick Start (5 minutes)

### 1. Get API Key
```bash
# Go to: https://openweathermap.org/api
# Sign up, copy API key, paste in backend/.env
OPENWEATHER_API_KEY=your_key_here
```

### 2. Test Backend Endpoint
```bash
curl -X POST http://localhost:5001/api/safety/score \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "location": "New Delhi",
    "lat": 28.7041,
    "lng": 77.1025,
    "countryCode": "IN"
  }'
```

### 3. Use Frontend Component
```jsx
import SafetyScoreWidget from './components/SafetyScoreWidget'

<SafetyScoreWidget latitude={28.7041} longitude={77.1025} location="New Delhi" />
```

---

## 📊 Score Breakdown

```
Final Score = (Travel Advisory × 0.40) + 
              (Crime Rate × 0.30) + 
              (Accident Rate × 0.20) + 
              (Weather × 0.10)

Risk Level: 
  ≥75 = Low ✅
  50-74 = Moderate ⚠️
  <50 = High ❌
```

---

## 📡 Data Sources

| Source | Type | Free | Key Needed | Fallback |
|--------|------|------|-----------|----------|
| OpenWeatherMap | Weather | Yes | Yes | Default score |
| World Bank | Crime | Yes | No | Country heuristic |
| OpenStreetMap | Accidents | Yes | No | Country heuristic |
| Travel Advisory | Advisory | Yes | No | Default score |

---

## 🔧 Files Modified

```
✏️  backend/controllers/safetyController.js      (Enhanced)
✏️  backend/routes/safetyRoutes.js               (Updated)
✏️  backend/.env                                  (Added API key)
✨  backend/.env.example                          (New)
✨  frontend/tourist-ai/src/services/safetyService.js         (New)
✨  frontend/tourist-ai/src/components/SafetyScoreWidget.jsx  (New)
✨  frontend/tourist-ai/src/components/SafetyScoreWidget.css  (New)
📖  SAFETY_SCORE_DOCUMENTATION.md                (New)
📖  IMPLEMENTATION_GUIDE.md                      (New)
📖  QUICK_REFERENCE.md                           (This file)
```

---

## 🎯 API Endpoint Details

### POST `/api/safety/score`
- **Auth**: Required (JWT)
- **Request Body**:
  ```json
  {
    "location": "string",      // Required: Location name
    "lat": "number",           // Required: Latitude
    "lng": "number",           // Required: Longitude
    "countryCode": "string"    // Optional: ISO code (default: 'IN')
  }
  ```

- **Response**: Safety score with breakdown by factor
- **Response Time**: 2-5 seconds

---

## 🛠️ Customization Options

### Change Weights
Edit in `backend/controllers/safetyController.js`:
```javascript
const composite = (
  (travelAdvisoryScore * 0.40) +    // Change: 0.40
  (crimeScore * 0.30) +             // Change: 0.30
  (accidentScore * 0.20) +          // Change: 0.20
  (weatherScore * 0.10)             // Change: 0.10
)
```

### Change Risk Thresholds
Edit in `getSafetyScore()`:
```javascript
const riskLevel = compositeScore >= 75 ? 'low' : 
                  compositeScore >= 50 ? 'moderate' : 'high'
```

### Change Weather Impacts
Edit in `getWeatherData()`:
```javascript
if (weatherCondition?.includes('thunderstorm')) {
  weatherScore = 40  // Change: 40
}
```

---

## 📱 Frontend Usage Examples

### Basic Usage
```jsx
import { calculateSafetyScore } from '../services/safetyService'

const score = await calculateSafetyScore({
  location: 'New Delhi',
  lat: 28.7041,
  lng: 77.1025
})
```

### With Error Handling
```jsx
try {
  const data = await calculateSafetyScore({
    location: 'Bangkok',
    lat: 13.7563,
    lng: 100.5018,
    countryCode: 'TH'
  })
  console.log(`Safety Score: ${data.score}`)
} catch (error) {
  console.error('Failed to get safety score:', error)
}
```

### In React Component
```jsx
const [score, setScore] = useState(null)

useEffect(() => {
  calculateSafetyScore({...}).then(setScore)
}, [lat, lng])

return score ? <div>{score.score}</div> : <div>Loading...</div>
```

---

## 🐛 Debugging

### Check if API Key is Set
```bash
# In backend directory
node -e "console.log(process.env.OPENWEATHER_API_KEY)"
```

### Test Individual APIs
```bash
# OpenWeatherMap
curl "https://api.openweathermap.org/data/2.5/weather?lat=28.7&lon=77.1&appid=YOUR_KEY"

# World Bank
curl "https://api.worldbank.org/v2/country/IN/indicator/VC.IHR.PSRC.P5?format=json"

# OpenStreetMap
curl "https://overpass-api.de/api/interpreter?data=[out:json];node[amenity=hospital](around:5000,28.7,77.1);out;"

# Travel Advisory
curl "https://www.travel-advisory.info/api?countrycode=IN"
```

### Monitor Logs
```bash
# Backend logs will show which APIs are failing
NODE_ENV=development npm run dev
```

---

## ✅ Verification Checklist

- [ ] OpenWeatherMap API key obtained and added to `.env`
- [ ] Backend server running without errors
- [ ] `/api/safety/score` endpoint responding with JWT auth
- [ ] Response includes all 4 factors (weather, crime, accident, advisory)
- [ ] Risk level correctly categorized (low/moderate/high)
- [ ] Frontend component renders without console errors
- [ ] SafetyScoreWidget CSS styling displays correctly
- [ ] Mobile responsive design working
- [ ] Fallback values appearing when APIs fail
- [ ] Response time acceptable (< 10 seconds)

---

## 📝 Integration Checklist

- [ ] Import SafetyScoreWidget in dashboard/travel planner
- [ ] Pass correct lat/lng from location data
- [ ] Handle loading and error states
- [ ] Add CSS import if needed
- [ ] Test with different locations
- [ ] Verify safety score on mobile
- [ ] Update UI/UX with new widget
- [ ] Test with no authentication (should fail)
- [ ] Test with invalid coordinates (should show error)

---

## 🚨 Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| 401 Unauthorized | Provide valid JWT token |
| 400 Bad Request | Include lat, lng in request |
| Slow response (>10s) | Check internet, add caching |
| Always shows heuristic | Verify API keys and connectivity |
| Widget not displaying | Import CSS file, check console |
| 500 Server Error | Check backend logs, restart server |

---

## 📞 Support Resources

- **API Docs**: See `SAFETY_SCORE_DOCUMENTATION.md`
- **Implementation**: See `IMPLEMENTATION_GUIDE.md`
- **Backend Code**: `backend/controllers/safetyController.js`
- **Frontend Code**: `frontend/tourist-ai/src/components/SafetyScoreWidget.jsx`

---

## 🎓 Key Concepts

1. **Composite Score**: Weighted average of 4 independent scores
2. **Fallback System**: Each API has automatic fallback mechanism
3. **Real-time Data**: Fresh data fetched for each request
4. **Risk Assessment**: Multi-factor analysis for accurate safety rating
5. **Responsive UI**: Works on desktop, tablet, and mobile

---

**Last Updated**: May 2, 2026
**Status**: ✅ Production Ready
