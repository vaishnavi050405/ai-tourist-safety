from flask import Flask, request, jsonify
from flask_cors import CORS
import random

app = Flask(__name__)
CORS(app)

@app.route('/predict', methods=['POST'])
def predict_safety():
    """
    Mock ML Prediction Endpoint for Tourist Safety
    Input expected JSON: 
    {
        "lat": float,
        "lng": float,
        "weather_condition": str,
        "crowd_density": str
    }
    """
    data = request.json
    if not data or 'lat' not in data or 'lng' not in data:
        return jsonify({"error": "Latitude and Longitude are required"}), 400
    
    # Mocking a Scikit-Learn Model prediction based on heuristics
    # In a fully realized system, we would load `model = joblib.load('safety_model.pkl')`
    
    weather = data.get('weather_condition', 'Clear')
    crowd = data.get('crowd_density', 'Low')
    
    # Base heuristic safety score out of 100
    base_score = 90
    
    if weather == 'Rain':
        base_score -= 15
    elif weather == 'Storm':
        base_score -= 30
        
    if crowd == 'High':
        base_score -= 20
    elif crowd == 'Medium':
        base_score -= 10
        
    # Introduce some realistic variations
    final_score = base_score + random.randint(-5, 5)
    
    # Ensure bounds
    final_score = max(0, min(100, final_score))
    
    risk_level = 'Low'
    if final_score < 50:
        risk_level = 'High'
    elif final_score < 75:
        risk_level = 'Moderate'
        
    return jsonify({
        "safety_score": final_score,
        "risk_level": risk_level,
        "recommendation": "Avoid travel during storms." if risk_level == 'High' else "Safe for travel."
    })

if __name__ == '__main__':
    app.run(port=5001, debug=True)
