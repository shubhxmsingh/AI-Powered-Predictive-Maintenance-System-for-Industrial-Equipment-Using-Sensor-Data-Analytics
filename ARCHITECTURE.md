# System Architecture

## AI-Powered Predictive Maintenance System

### Architecture Overview

The system follows a modern three-tier architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────────┐
│                          Presentation Layer                       │
│                         (Frontend Dashboard)                      │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │   HTML5    │  │   CSS3     │  │ JavaScript │  │ Chart.js  │ │
│  │  Dashboard │  │   Styles   │  │  ES6+      │  │   Viz     │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ REST API (HTTP/JSON)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Application Layer                          │
│                        (Backend Services)                         │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                  Flask REST API Server                      │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │ │
│  │  │   Routes     │  │ Middleware   │  │   CORS       │    │ │
│  │  │   Handlers   │  │ Request Val. │  │   Support    │    │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘    │ │
│  └────────────────────────────────────────────────────────────┘ │
│                              │                                   │
│  ┌───────────────────────────┴────────────────────────────────┐ │
│  │                  Business Logic Layer                       │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │ │
│  │  │   Data       │  │   Anomaly    │  │  Predictive  │    │ │
│  │  │  Processor   │  │   Detector   │  │    Model     │    │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘    │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                           Data Layer                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │  In-Memory │  │  Trained   │  │  Training  │  │ Historical│ │
│  │   Buffer   │  │   Models   │  │   Data     │  │   Logs    │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Component Details

### 1. Presentation Layer (Frontend)

#### Dashboard Interface
- **Technology**: HTML5, CSS3, JavaScript ES6+
- **Visualization**: Chart.js for real-time charts
- **Styling**: Custom CSS with modern design patterns
- **State Management**: Client-side JavaScript classes

#### Key Features:
- Real-time equipment monitoring
- Interactive charts and graphs
- Alert management interface
- Equipment detail views
- Analytics dashboard

#### File Structure:
```
frontend/
├── index.html              # Main dashboard page
├── css/
│   └── style.css          # Complete styling
└── js/
    ├── config.js          # Configuration settings
    ├── api.js             # API communication
    ├── charts.js          # Chart management
    ├── dashboard.js       # Dashboard controller
    └── main.js            # Application bootstrap
```

---

### 2. Application Layer (Backend)

#### Flask REST API Server
- **Framework**: Flask 2.3+
- **Extensions**: Flask-CORS for cross-origin requests
- **Architecture**: RESTful API design
- **Data Format**: JSON

#### Core Modules:

##### A. Data Processor (`data_processor.py`)
**Purpose**: Process and enrich sensor data

**Responsibilities**:
- Sensor data validation
- Feature engineering (rolling statistics, rate of change)
- Trend analysis
- Data aggregation by equipment
- Drift detection

**Key Methods**:
```python
process_sensor_reading(reading)      # Process single reading
calculate_trends(data)               # Calculate trends
detect_drift(current, baseline)      # Detect data drift
generate_summary_statistics(data)    # Generate statistics
```

##### B. Anomaly Detector (`anomaly_detector.py`)
**Purpose**: Real-time anomaly detection

**Detection Methods**:
1. **Range-Based Detection**: Checks against predefined thresholds
2. **Statistical Detection**: Z-score analysis for deviations
3. **ML-Based Detection**: Isolation Forest algorithm

**Responsibilities**:
- Multi-method anomaly detection
- Severity classification (low, warning, critical)
- Anomaly score calculation
- Alert generation

**Key Methods**:
```python
detect_anomaly(sensor_data)          # Main detection method
_detect_range_anomalies(data)        # Range checking
_detect_statistical_anomalies(data)  # Statistical analysis
_detect_ml_anomalies(data)           # ML-based detection
```

##### C. Predictive Model (`predictive_model.py`)
**Purpose**: Failure prediction and health assessment

**ML Algorithms**:
- Random Forest Classifier (default)
- Gradient Boosting Classifier (training)
- Support for custom models

**Responsibilities**:
- Failure probability prediction
- Health score calculation
- Remaining Useful Life (RUL) estimation
- Maintenance recommendation generation
- Model training and persistence

**Key Methods**:
```python
predict_failure(sensor_data)              # Predict failure
train(training_data)                      # Train model
get_maintenance_recommendations(pred)     # Generate recommendations
```

##### D. Sensor Simulator (`sensor_simulator.py`)
**Purpose**: Simulate IoT sensor data for testing

**Features**:
- Multiple equipment simulation
- Normal operation patterns
- Failure condition simulation
- Degradation over time
- Continuous and batch modes

---

### 3. Data Layer

#### In-Memory Buffer
- **Type**: Python list with size limit
- **Purpose**: Store recent sensor readings
- **Size**: Configurable (default: 1000 readings)
- **Access**: Fast O(1) operations

#### Model Storage
- **Format**: Pickle files (Joblib)
- **Location**: `backend/models/`
- **Contents**: Trained ML models and scalers
- **Persistence**: Automatic save/load

#### Training Data
- **Format**: CSV files
- **Location**: `data/`
- **Schema**: 
  - Features: temperature, vibration, pressure, rpm, rolling statistics
  - Target: failure (0=normal, 1=failure)

---

## Data Flow

### 1. Sensor Data Ingestion

```
IoT Device / Simulator
        ↓
    POST /api/sensor-data
        ↓
    Flask Route Handler
        ↓
    Data Validation
        ↓
    Data Processor (Feature Engineering)
        ↓
    Store in Buffer
        ↓
    Anomaly Detector
        ↓
    Predictive Model (if anomaly)
        ↓
    Response (JSON)
```

### 2. Dashboard Data Flow

```
Browser Request
        ↓
    GET /api/equipment/status
        ↓
    Flask Route Handler
        ↓
    Retrieve from Buffer
        ↓
    Run Predictions
        ↓
    Aggregate Results
        ↓
    Response (JSON)
        ↓
    JavaScript Processing
        ↓
    Update Charts & UI
```

---

## API Architecture

### REST API Design

**Base URL**: `http://localhost:5000/api`

**Endpoints**:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Health check |
| `/sensor-data` | POST | Receive sensor data |
| `/equipment/status` | GET | Get equipment status |
| `/predict` | POST | Predict maintenance |
| `/analytics/trends` | GET | Get trend analysis |
| `/alerts` | GET | Get active alerts |
| `/train` | POST | Train ML model |

**Response Format**:
```json
{
  "status": "success",
  "data": { ... },
  "timestamp": "2026-03-01T10:30:00"
}
```

---

## Machine Learning Architecture

### Model Pipeline

```
Raw Sensor Data
      ↓
Feature Extraction
      ↓
Preprocessing (StandardScaler)
      ↓
ML Model (Random Forest)
      ↓
Prediction Output
      ↓
Post-processing
      ↓
Final Results
```

### Feature Engineering

**Raw Features**:
- Temperature (°C)
- Vibration (mm/s)
- Pressure (psi)
- RPM

**Engineered Features**:
- Rolling mean (temperature, vibration)
- Rolling standard deviation
- Rate of change
- Trend direction

### Model Training

```python
# Training Pipeline
1. Load historical data
2. Extract features
3. Split train/test (80/20)
4. Scale features (StandardScaler)
5. Train model (Gradient Boosting)
6. Evaluate on test set
7. Save model and scaler
```

**Metrics**:
- Accuracy
- Precision
- Recall
- F1-Score

---

## Security Considerations

### Current Implementation
- CORS enabled for cross-origin requests
- Input validation on all endpoints
- Error handling and logging

### Production Recommendations
1. **Authentication**: Implement JWT tokens
2. **HTTPS**: Use SSL/TLS encryption
3. **Rate Limiting**: Prevent API abuse
4. **Input Sanitization**: Prevent injection attacks
5. **API Keys**: Require authentication for endpoints

---

## Scalability Considerations

### Current Limitations
- In-memory data storage (not persistent)
- Single-server deployment
- Limited to ~1000 recent readings

### Scalability Improvements

#### Horizontal Scaling
```
                Load Balancer
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
    Backend 1    Backend 2    Backend 3
        │            │            │
        └────────────┼────────────┘
                     ▼
              Database Cluster
```

#### Database Integration
- **Time-Series DB**: InfluxDB, TimescaleDB
- **NoSQL**: MongoDB for flexible schema
- **SQL**: PostgreSQL for relational data

#### Caching Layer
- **Redis**: For real-time data caching
- **Memcached**: For session management

#### Message Queue
- **RabbitMQ**: For async processing
- **Kafka**: For event streaming

---

## Deployment Architecture

### Development Setup
```
Localhost:
├── Backend (port 5000)
├── Simulator (terminal)
└── Frontend (file:// or port 8000)
```

### Production Setup
```
┌─────────────────────────────────────┐
│          Load Balancer              │
└─────────────────────────────────────┘
              │
    ┌─────────┴─────────┐
    ▼                   ▼
┌─────────┐       ┌─────────┐
│ Web     │       │ API     │
│ Server  │       │ Servers │
│ (Nginx) │       │ (Gunicorn)
└─────────┘       └─────────┘
    │                   │
    └─────────┬─────────┘
              ▼
    ┌─────────────────┐
    │    Database     │
    │  (PostgreSQL)   │
    └─────────────────┘
```

---

## Performance Metrics

### Target Performance
- **API Response Time**: < 100ms (95th percentile)
- **Dashboard Load Time**: < 2 seconds
- **Chart Update Rate**: 3 seconds
- **Concurrent Users**: 50+
- **Data Throughput**: 1000 readings/minute

### Monitoring Points
1. API endpoint latency
2. Model prediction time
3. Memory usage
4. CPU utilization
5. Network bandwidth

---

## Technology Choices - Rationale

### Why Flask?
- Lightweight and fast
- Easy to learn and deploy
- Excellent for RESTful APIs
- Strong ecosystem

### Why scikit-learn?
- Industry-standard ML library
- Pre-built algorithms
- Easy model persistence
- Good documentation

### Why Chart.js?
- Lightweight (< 200KB)
- Real-time updates
- Responsive design
- Easy customization

### Why No Database (initially)?
- Faster development
- Simpler deployment
- Sufficient for POC
- Easy to add later

---

## Future Enhancements

### Planned Improvements
1. **Deep Learning**: LSTM for time-series
2. **AutoML**: Automated model selection
3. **Cloud Deployment**: AWS/Azure integration
4. **Mobile App**: React Native app
5. **Advanced Analytics**: Predictive maintenance scheduling
6. **Multi-tenancy**: Support multiple clients
7. **Real-time Streaming**: WebSocket support

---

## Conclusion

This architecture provides:
- ✅ **Modularity**: Easy to extend and maintain
- ✅ **Scalability**: Can be scaled horizontally
- ✅ **Reliability**: Error handling and validation
- ✅ **Performance**: Fast response times
- ✅ **Maintainability**: Clear separation of concerns

The system is production-ready for small to medium deployments and can be enhanced for enterprise-scale operations.
