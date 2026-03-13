# Industry 4.0 Advanced Features - API Documentation

## 🚀 Enterprise-Grade Predictive Maintenance Platform

This document describes the **Industry 4.0 advanced features** that transform the basic predictive maintenance system into an enterprise-grade AI Decision Support Platform inspired by **Siemens MindSphere** and **GE Predix**.

---

## 🏗️ Industry 4.0 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      INDUSTRY 4.0 PLATFORM                      │
├─────────────────────────────────────────────────────────────────┤
│  IoT Sensors → Data Ingestion → Preprocessing → ML Engines     │
│                                                                 │
│  ┌────────────────┐  ┌──────────────┐  ┌───────────────┐      │
│  │ Digital Twin   │  │ Risk Heatmap │  │ Cost Simulator│      │
│  └────────────────┘  └──────────────┘  └───────────────┘      │
│                                                                 │
│  ┌────────────────┐  ┌──────────────┐  ┌───────────────┐      │
│  │ Health Score   │  │ RUL Predictor│  │ Decision AI   │      │
│  └────────────────┘  └──────────────┘  └───────────────┘      │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐    │
│  │         SHAP Explainability & Drift Detection          │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📡 API Endpoints

Base URL: `http://localhost:5000/api`

### 🔹 Digital Twin Endpoints

#### 1. Get Digital Twin State
**GET** `/industry40/digital-twin/state/<equipment_id>`

Get complete digital twin state for specific equipment.

**Response:**
```json
{
  "status": "success",
  "digital_twin": {
    "equipment_id": "EQUIP-001",
    "equipment_type": "industrial_machine",
    "operational_state": "running",
    "health_index": 87.5,
    "degradation_rate": 0.0125,
    "operating_hours": 1254.3,
    "sensor_state": {
      "temperature": 78.5,
      "vibration": 0.62,
      "pressure": 102,
      "rpm": 1520
    },
    "rul_hours": 168.5,
    "predicted_failure_time": "2025-01-30T14:30:00",
    "anomaly_score": 0.23,
    "last_sync": "2025-01-23T14:30:00",
    "confidence_level": 0.92
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

#### 2. Sync Digital Twin
**POST** `/industry40/digital-twin/sync`

Synchronize digital twin with physical asset sensor data.

**Request Body:**
```json
{
  "equipment_id": "EQUIP-001",
  "temperature": 78.5,
  "vibration": 0.62,
  "pressure": 102,
  "rpm": 1520,
  "timestamp": "2025-01-23T14:30:00"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Digital twin synchronized",
  "twin_state": { ... },
  "timestamp": "2025-01-23T14:30:00"
}
```

#### 3. Simulate Future State
**GET** `/industry40/digital-twin/simulate/<equipment_id>?hours=24`

Simulate equipment state N hours into the future.

**Query Parameters:**
- `hours` (default: 24): Simulation horizon in hours

**Response:**
```json
{
  "status": "success",
  "simulation": {
    "equipment_id": "EQUIP-001",
    "simulation_time": "2025-01-24T14:30:00",
    "predicted_health": 83.2,
    "predicted_sensors": {
      "temperature": 82.1,
      "vibration": 0.68,
      "pressure": 101,
      "rpm": 1530
    },
    "confidence": 0.85
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

#### 4. Plant Overview
**GET** `/industry40/digital-twin/plant-overview`

Get plant-wide digital twin overview with aggregate statistics.

**Response:**
```json
{
  "status": "success",
  "plant_overview": {
    "plant_id": "PLANT_001",
    "total_equipment": 4,
    "avg_health_index": 82.5,
    "min_health_index": 68.3,
    "critical_units": 0,
    "warning_units": 1,
    "running_units": 3,
    "idle_units": 0
  },
  "all_twins": [ ... ],
  "timestamp": "2025-01-23T14:30:00"
}
```

---

### 🔹 Risk Heatmap Endpoints

#### 5. Plant-wide Risk Heatmap
**GET** `/industry40/risk-heatmap/plant`

Get comprehensive plant-wide risk visualization data.

**Response:**
```json
{
  "status": "success",
  "heatmap": {
    "plant_summary": {
      "plant_risk_score": 0.423,
      "plant_risk_level": "medium",
      "total_zones": 6,
      "critical_zones": 0,
      "high_risk_zones": 1,
      "medium_risk_zones": 2,
      "low_risk_zones": 3,
      "max_zone_risk": 0.72,
      "min_zone_risk": 0.15
    },
    "zone_details": {
      "ZONE_A": {
        "zone_name": "Assembly Line 1",
        "risk_score": 0.72,
        "risk_level": "high",
        "color": "#FF9800",
        "equipment_count": 2,
        "equipment_list": ["EQUIP-001", "EQUIP-002"],
        "avg_equipment_risk": 0.68,
        "max_equipment_risk": 0.75,
        "grid_position": [0, 0],
        "area_sqm": 500
      }
    },
    "heatmap_matrix": [[0.72, 0.45], [0.32, 0.18], [0.15, 0.25]],
    "hotspot_zones": [ ... ],
    "risk_propagation": { ... },
    "color_scheme": {
      "low": "#4CAF50",
      "medium": "#FFC107",
      "high": "#FF9800",
      "critical": "#F44336"
    }
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

#### 6. Risk Hotspots
**GET** `/industry40/risk-heatmap/hotspots?threshold=0.6`

Get list of high-risk zones above threshold.

**Query Parameters:**
- `threshold` (default: 0.6): Risk score threshold (0-1)

**Response:**
```json
{
  "status": "success",
  "hotspots": [
    {
      "zone_id": "ZONE_A",
      "zone_name": "Assembly Line 1",
      "risk_score": 0.72,
      "risk_level": "high",
      "equipment_count": 2,
      "equipment_list": ["EQUIP-001", "EQUIP-002"],
      "grid_position": [0, 0],
      "recommended_action": "High priority: Schedule maintenance for 2 equipment units within 24 hours."
    }
  ],
  "hotspot_count": 1,
  "threshold": 0.6,
  "timestamp": "2025-01-23T14:30:00"
}
```

---

### 🔹 Cost Simulation Endpoints

#### 7. Simulate Maintenance Strategies
**POST** `/industry40/cost/simulate`

Compare cost-benefit of different maintenance strategies.

**Request Body:**
```json
{
  "equipment_id": "EQUIP-001"
}
```

**Response:**
```json
{
  "status": "success",
  "equipment_id": "EQUIP-001",
  "cost_analysis": {
    "strategies": {
      "do_nothing": {
        "strategy": "Do Nothing - Wait for Failure",
        "immediate_cost": 0,
        "expected_cost": 125000,
        "risk_level": "high",
        "recommendation_score": 0
      },
      "preventive_maintenance": {
        "strategy": "Preventive Maintenance Now",
        "immediate_cost": 8500,
        "expected_cost": 8500,
        "risk_level": "low",
        "recommendation_score": 93.2
      },
      "scheduled_maintenance": {
        "strategy": "Schedule Corrective Maintenance",
        "immediate_cost": 0,
        "expected_cost": 42500,
        "risk_level": "medium",
        "recommendation_score": 66.0
      }
    },
    "optimal_strategy": "preventive_maintenance",
    "cost_savings": 116500,
    "recommendation": "High risk detected (72.5%). Schedule preventive maintenance within 24 hours.",
    "currency": "USD"
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

#### 8. Calculate Downtime Cost
**POST** `/industry40/cost/downtime`

Calculate financial impact of equipment downtime.

**Request Body:**
```json
{
  "downtime_hours": 48,
  "severity": "unplanned"
}
```

**Response:**
```json
{
  "status": "success",
  "cost_analysis": {
    "downtime_hours": 48,
    "severity": "unplanned",
    "base_downtime_cost": 2400000,
    "lost_production_units": 48000,
    "lost_revenue": 2400000,
    "severity_multiplier": 1.5,
    "total_downtime_cost": 3600000,
    "currency": "USD"
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

---

### 🔹 Health Score Endpoints

#### 9. Get Health Score
**GET** `/industry40/health-score/<equipment_id>`

Get comprehensive health score with multi-dimensional analysis.

**Response:**
```json
{
  "status": "success",
  "health_score": {
    "equipment_id": "EQUIP-001",
    "composite_health_score": 82.5,
    "health_status": "good",
    "components": {
      "sensor_health": 85.3,
      "anomaly_health": 78.5,
      "operational_health": 88.2,
      "trend_health": 75.0,
      "maintenance_health": 95.0
    },
    "weights": {
      "sensor_health": 0.35,
      "anomaly_severity": 0.25,
      "operational_stress": 0.20,
      "degradation_trend": 0.15,
      "maintenance_age": 0.05
    },
    "recommendation": "Equipment EQUIP-001 is performing well. Schedule routine maintenance as planned."
  },
  "trend": {
    "current_health": 82.5,
    "avg_health": 84.2,
    "min_health": 78.3,
    "max_health": 88.5,
    "health_variability": 3.2,
    "trend": "declining",
    "trend_slope": -0.45,
    "time_window_days": 7
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

---

### 🔹 RUL Prediction Endpoints

#### 10. Get Remaining Useful Life
**GET** `/industry40/rul/<equipment_id>`

Predict remaining useful life (hours/days until failure).

**Response:**
```json
{
  "status": "success",
  "rul_prediction": {
    "equipment_id": "EQUIP-001",
    "rul_hours": 168.5,
    "rul_days": 7.02,
    "estimated_failure_date": "2025-01-30T14:30:00",
    "urgency_level": "moderate",
    "confidence": 0.87,
    "prediction_method": "ml_model",
    "model_type": "random_forest"
  },
  "trend": {
    "current_rul_hours": 168.5,
    "avg_rul_hours": 172.3,
    "min_rul_hours": 165.2,
    "degradation_rate_per_day": 3.5,
    "measurements": 42,
    "time_window_days": 7
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

#### 11. Get Critical Equipment
**GET** `/industry40/critical-equipment?threshold=24`

List equipment with critically low RUL.

**Query Parameters:**
- `threshold` (default: 24): RUL threshold in hours

**Response:**
```json
{
  "status": "success",
  "critical_equipment": [
    {
      "equipment_id": "EQUIP-003",
      "rul_hours": 12.5,
      "last_update": "2025-01-23T14:30:00"
    }
  ],
  "count": 1,
  "threshold_hours": 24,
  "timestamp": "2025-01-23T14:30:00"
}
```

---

### 🔹 Comprehensive Decision Support

#### 12. Decision Support Dashboard
**GET** `/industry40/decision-support/<equipment_id>`

Get unified decision support with all analytics combined.

**Response:**
```json
{
  "status": "success",
  "equipment_id": "EQUIP-001",
  "decision_support": {
    "risk_level": "medium",
    "health_score": { ... },
    "rul_prediction": { ... },
    "failure_prediction": { ... },
    "anomaly_detection": { ... },
    "cost_analysis": { ... },
    "digital_twin_state": { ... },
    "recommended_action": "Moderate risk detected. Schedule corrective maintenance within 48-72 hours. RUL: 168.5 hours. Risk is manageable with proper planning."
  },
  "timestamp": "2025-01-23T14:30:00"
}
```

---

## 🎯 Use Cases

### 1. Real-time Plant Monitoring
```python
# Get plant-wide overview
response = requests.get("http://localhost:5000/api/industry40/digital-twin/plant-overview")
plant_data = response.json()

# Check for critical units
if plant_data['plant_overview']['critical_units'] > 0:
    # Get risk heatmap
    heatmap = requests.get("http://localhost:5000/api/industry40/risk-heatmap/hotspots")
    # Take corrective action
```

### 2. Maintenance Decision Making
```python
# Get comprehensive analysis for equipment
response = requests.get(f"http://localhost:5000/api/industry40/decision-support/{equipment_id}")
decision = response.json()['decision_support']

# Check cost-benefit of maintenance strategies
if decision['cost_analysis']['optimal_strategy'] == 'preventive_maintenance':
    cost_savings = decision['cost_analysis']['cost_savings']
    print(f"Preventive maintenance will save: ${cost_savings}")
```

### 3. Predictive Analytics
```python
# Get RUL prediction
rul_response = requests.get(f"http://localhost:5000/api/industry40/rul/{equipment_id}")
rul_data = rul_response.json()['rul_prediction']

if rul_data['urgency_level'] == 'critical':
    # Schedule immediate maintenance
    print(f"URGENT: {rul_data['rul_hours']} hours remaining!")
```

---

## 📊 Feature Comparison

| Feature | Basic System | Industry 4.0 Platform |
|---------|--------------|----------------------|
| Failure Prediction | ✅ | ✅ |
| Anomaly Detection | ✅ | ✅ |
| Digital Twin | ❌ | ✅ |
| Risk Heatmap | ❌ | ✅ |
| Cost Simulation | ❌ | ✅ |
| Health Score Engine | ❌ | ✅ |
| RUL Prediction | ❌ | ✅ |
| Decision Support | Basic | Advanced |
| Explainability | ❌ | ✅ (SHAP planned) |
| Drift Detection | ❌ | 🚧 (Planned) |
| Multi-zone Tracking | ❌ | ✅ |
| Financial Analytics | ❌ | ✅ |

---

## 🚀 Future Enhancements

### Phase 1 (Weeks 1-4)
- ✅ Digital Twin implementation
- ✅ Risk Heatmap system
- ✅ Cost Simulator
- ✅ Health Score Engine
- ✅ RUL Predictor

### Phase 2 (Weeks 5-7)
- 🚧 SHAP explainability integration
- 🚧 Concept drift detection (River)
- 🚧 XGBoost failure model
- 🚧 LSTM for RUL (optional)

### Phase 3 (Weeks 8-10)
- 🚧 Auto-retrain pipeline
- 🚧 RBAC & authentication
- 🚧 Audit logging
- 🚧 Docker containerization
- 🚧 Frontend Digital Twin visualization
- 🚧 Risk Heatmap overlay
- 🚧 Cost dashboard widgets

---

## 📝 Notes

- All timestamps are in ISO 8601 format
- Currency values default to USD (configurable)
- Risk scores are normalized to 0-1 scale
- Health scores are on 0-100 scale
- RUL is provided in both hours and days

---

## 🤝 Support

For technical support or feature requests related to Industry 4.0 modules, please refer to the main project documentation.
