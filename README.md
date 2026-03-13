# AI-Powered Predictive Maintenance System

## 🏭 Industrial Equipment Monitoring Using Sensor Data Analytics

A comprehensive, industry-grade predictive maintenance system that leverages IoT sensor data and machine learning to predict equipment failures before they occur, reducing downtime and optimizing maintenance schedules.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Installation](#installation)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Contributing](#contributing)

---

## 🎯 Overview

Traditional maintenance strategies (reactive or periodic) fail to accurately predict failures and optimize asset lifecycles. This system addresses these challenges by:

- **Real-time Monitoring**: Continuously monitors equipment health using IoT sensor data
- **Predictive Analytics**: Uses machine learning to predict failures before they occur
- **Decision Support**: Provides actionable maintenance recommendations
- **Scalable Architecture**: Designed for industrial-scale deployments

---

## ✨ Features

### Backend Features
- ✅ **ML-Based Failure Prediction**: Random Forest and Gradient Boosting models
- ✅ **Anomaly Detection**: Multi-method approach (statistical, range-based, ML-based)
- ✅ **Real-time Data Processing**: Processes sensor streams with feature engineering
- ✅ **RESTful API**: Complete API for data ingestion and predictions
- ✅ **Sensor Simulator**: Built-in IoT sensor data simulator for testing
- ✅ **Model Training**: Support for retraining with historical data

### Frontend Features
- ✅ **Interactive Dashboard**: Real-time equipment monitoring interface
- ✅ **Live Charts**: Temperature, vibration, and multi-sensor visualizations
- ✅ **Equipment Management**: Detailed view of individual equipment status
- ✅ **Alert System**: Real-time alerts for anomalies and critical conditions
- ✅ **Analytics**: Advanced analytics with trend analysis
- ✅ **Maintenance Planning**: Automated maintenance recommendations

---

## 🛠️ Technology Stack

### Backend
- **Python 3.8+**: Core programming language
- **Flask**: Web framework for RESTful API
- **scikit-learn**: Machine learning algorithms
- **NumPy & Pandas**: Data processing and analysis
- **Joblib**: Model persistence

### Frontend
- **HTML5/CSS3**: Modern web interface
- **JavaScript (ES6+)**: Client-side logic
- **Chart.js**: Real-time data visualization
- **Font Awesome**: Icons and graphics

### Optional Integration
- **PHP**: Backend integration examples (see `docs/php-integration.md`)

---

## 🏗️ Architecture

```
┌─────────────────┐
│  IoT Sensors    │
│  (Equipment)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Data Simulator  │
│ (sensor_simulator.py)
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│           Backend API (Flask)            │
│  ┌─────────────────────────────────┐   │
│  │  Data Processor                  │   │
│  │  - Feature Engineering           │   │
│  │  - Preprocessing                 │   │
│  └──────────────┬──────────────────┘   │
│                 │                        │
│  ┌──────────────▼──────────────────┐   │
│  │  Anomaly Detector                │   │
│  │  - Statistical Analysis          │   │
│  │  - Isolation Forest              │   │
│  └──────────────┬──────────────────┘   │
│                 │                        │
│  ┌──────────────▼──────────────────┐   │
│  │  Predictive Model                │   │
│  │  - Random Forest                 │   │
│  │  - Gradient Boosting             │   │
│  └──────────────┬──────────────────┘   │
│                 │                        │
│                 ▼                        │
│       REST API Endpoints                 │
└─────────────┬───────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│        Frontend Dashboard (Web)          │
│  ┌─────────────────────────────────┐   │
│  │  Equipment Status Grid           │   │
│  │  Real-time Charts                │   │
│  │  Alert Management                │   │
│  │  Maintenance Recommendations     │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

---

## 📥 Installation

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- Modern web browser (Chrome, Firefox, Edge)
- Git (optional, for cloning)

### Step 1: Clone or Download the Project

```bash
git clone <repository-url>
cd Project
```

### Step 2: Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

Or install individually:
```bash
pip install Flask Flask-CORS scikit-learn numpy pandas joblib requests
```

### Step 3: Verify Installation

```bash
python -c "import flask, sklearn, numpy, pandas; print('✓ All dependencies installed')"
```

---

## 🚀 Usage

### Starting the Backend Server

```bash
cd backend
python app.py
```

The API server will start on `http://localhost:5000`

### Running the Sensor Simulator

In a **new terminal**, start the sensor simulator:

```bash
cd backend
python sensor_simulator.py continuous
```

Options:
- `continuous`: Run continuously with 3-second intervals
- `batch <count>`: Send batch of readings (e.g., `batch 10`)

### Opening the Dashboard

1. Open `frontend/index.html` in your web browser
2. Or use a local web server:

```bash
cd frontend
python -m http.server 8000
```

Then navigate to `http://localhost:8000`

### Running BPP Streamlit Analysis App

In a **new terminal**, run:

```bash
cd backend
streamlit run bpp_streamlit_analysis.py
```

Then open the URL shown by Streamlit (typically `http://localhost:8501`)

---

## 📡 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Endpoints

#### 1. Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-03-01T10:30:00",
  "service": "Predictive Maintenance API"
}
```

#### 2. Send Sensor Data
```http
POST /sensor-data
Content-Type: application/json

{
  "equipment_id": "PUMP_001",
  "temperature": 75.5,
  "vibration": 0.6,
  "pressure": 102.3,
  "rpm": 1520
}
```

**Response:**
```json
{
  "status": "success",
  "anomaly": {
    "is_anomaly": false,
    "anomaly_score": 0.1,
    "severity": "low"
  },
  "prediction": null
}
```

#### 3. Get Equipment Status
```http
GET /equipment/status
GET /equipment/status?equipment_id=PUMP_001
```

**Response:**
```json
{
  "equipment": [
    {
      "equipment_id": "PUMP_001",
      "status": "healthy",
      "health_score": 85.5,
      "latest_reading": {...}
    }
  ],
  "total_count": 4
}
```

#### 4. Predict Maintenance
```http
POST /predict
Content-Type: application/json

{
  "equipment_id": "PUMP_001"
}
```

#### 5. Get Analytics Trends
```http
GET /analytics/trends?hours=24
GET /analytics/trends?equipment_id=PUMP_001&hours=48
```

#### 6. Get Alerts
```http
GET /alerts
```

#### 7. Train Model
```http
POST /train
Content-Type: application/json

{
  "data_path": "../data/training_data.csv"
}
```

---

## 📁 Project Structure

```
Project/
│
├── backend/                      # Backend Python application
│   ├── app.py                    # Main Flask application
│   ├── predictive_model.py       # ML model for failure prediction
│   ├── anomaly_detector.py       # Anomaly detection module
│   ├── data_processor.py         # Data processing utilities
│   ├── sensor_simulator.py       # IoT sensor simulator
│   ├── requirements.txt          # Python dependencies
│   └── models/                   # Trained model storage
│       └── (generated)
│
├── frontend/                     # Frontend web application
│   ├── index.html                # Main dashboard HTML
│   ├── css/
│   │   └── style.css             # Dashboard styles
│   └── js/
│       ├── config.js             # Configuration settings
│       ├── api.js                # API communication
│       ├── charts.js             # Chart management
│       ├── dashboard.js          # Dashboard controller
│       └── main.js               # Application entry point
│
├── data/                         # Data storage (created at runtime)
│   └── training_data.csv         # Historical training data
│
├── docs/                         # Documentation
│   ├── API.md                    # Detailed API documentation
│   ├── ARCHITECTURE.md           # System architecture
│   └── php-integration.md        # PHP integration guide
│
└── README.md                     # This file
```

---

## ⚙️ Configuration

### Backend Configuration

Edit `CONFIG` variables in `backend/app.py`:

```python
MAX_BUFFER_SIZE = 1000  # Maximum sensor readings to keep in memory
```

### Frontend Configuration

Edit `frontend/js/config.js`:

```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:5000/api',
    REFRESH_INTERVALS: {
        EQUIPMENT_STATUS: 5000,  // 5 seconds
        ALERTS: 10000,           // 10 seconds
        CHARTS: 3000            // 3 seconds
    }
};
```

---

## 🔧 Customization

### Adding New Equipment

1. Update `CONFIG.DEFAULT_EQUIPMENT` in `frontend/js/config.js`
2. Add equipment ID to sensor simulator in `backend/sensor_simulator.py`

### Modifying Thresholds

Edit `normal_ranges` in `backend/anomaly_detector.py`:

```python
self.normal_ranges = {
    'temperature': {'min': 50, 'max': 85, 'optimal': 70},
    'vibration': {'min': 0.2, 'max': 1.0, 'optimal': 0.5},
    # Add more...
}
```

### Custom ML Model

Replace the model in `backend/predictive_model.py`:

```python
self.model = YourCustomModel()
```

---

## 🧪 Testing

### Manual Testing

1. Start backend: `python backend/app.py`
2. Start simulator: `python backend/sensor_simulator.py continuous`
3. Open dashboard and verify:
   - Equipment cards update
   - Charts display data
   - Alerts appear when anomalies detected

### API Testing

Use curl or Postman:

```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Send test sensor data
curl -X POST http://localhost:5000/api/sensor-data \
  -H "Content-Type: application/json" \
  -d '{"equipment_id":"TEST_001","temperature":80,"vibration":0.7,"pressure":100,"rpm":1500}'
```

---

## 📊 Sample Data

Sample training data format (`data/training_data.csv`):

```csv
temperature,vibration,pressure,rpm,temperature_rolling_mean,vibration_rolling_mean,temperature_std,vibration_std,failure
70.5,0.5,100.2,1500,70.3,0.48,2.1,0.05,0
95.2,1.8,85.3,1750,94.8,1.75,5.3,0.15,1
```

---

## 🚨 Troubleshooting

### Backend won't start
- Check Python version: `python --version` (must be 3.8+)
- Install dependencies: `pip install -r backend/requirements.txt`
- Check port 5000 is not in use

### Dashboard shows "Offline"
- Verify backend is running
- Check `CONFIG.API_BASE_URL` in `frontend/js/config.js`
- Check browser console for errors (F12)

### No data in charts
- Ensure sensor simulator is running
- Check API is receiving data: `curl http://localhost:5000/api/equipment/status`
- Refresh dashboard (Ctrl+F5)

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Submit a pull request

---

## 📄 License

This project is provided for educational and commercial use.

---

## 👥 Authors

- **Development Team** - Initial work and implementation

---

## 🙏 Acknowledgments

- Industrial IoT community for best practices
- scikit-learn for ML algorithms
- Flask community for web framework
- Chart.js for visualization library

---

## 📞 Support

For questions and support:
- Check documentation in `/docs`
- Review API documentation
- Check troubleshooting section

---

## 🗺️ Roadmap

Future enhancements:
- [ ] LSTM model for time-series prediction
- [ ] Multi-tenant support
- [ ] Mobile application
- [ ] Advanced reporting
- [ ] Cloud deployment guide
- [ ] Docker containerization
- [ ] Database integration (PostgreSQL/MongoDB)
- [ ] Email/SMS alert notifications
- [ ] Historical data export

---

**Version:** 1.0.0  
**Last Updated:** March 2026  
**Status:** Production Ready ✅
