# API Documentation

## Predictive Maintenance System - REST API Reference

**Base URL:** `http://localhost:5000/api`

**Version:** 1.0.0

---

## Table of Contents

- [Authentication](#authentication)
- [Response Format](#response-format)
- [Error Handling](#error-handling)
- [Endpoints](#endpoints)
  - [Health Check](#health-check)
  - [Sensor Data](#sensor-data)
  - [Equipment Status](#equipment-status)
  - [Predictions](#predictions)
  - [Analytics](#analytics)
  - [Alerts](#alerts)
  - [Training](#training)
- [Models](#models)
- [Examples](#examples)

---

## Authentication

**Current Version:** No authentication required (development)

**Production:** JWT tokens recommended

---

## Response Format

### Success Response
```json
{
  "status": "success",
  "data": { ... },
  "timestamp": "2026-03-01T10:30:00.000Z"
}
```

### Error Response
```json
{
  "error": "Error message",
  "status": "error",
  "timestamp": "2026-03-01T10:30:00.000Z"
}
```

---

## Error Handling

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request - Invalid parameters |
| 404 | Not Found - Resource doesn't exist |
| 500 | Internal Server Error |

---

## Endpoints

### Health Check

Check API server status and availability.

**Endpoint:** `GET /health`

**Parameters:** None

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-03-01T10:30:00.123Z",
  "service": "Predictive Maintenance API"
}
```

**Example:**
```bash
curl http://localhost:5000/api/health
```

---

### Sensor Data

#### Submit Sensor Reading

Submit real-time sensor data from equipment.

**Endpoint:** `POST /sensor-data`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "equipment_id": "PUMP_001",
  "temperature": 75.5,
  "vibration": 0.6,
  "pressure": 102.3,
  "rpm": 1520,
  "timestamp": "2026-03-01T10:30:00.000Z"
}
```

**Required Fields:**
- `equipment_id` (string): Unique equipment identifier
- `temperature` (number): Temperature in Celsius
- `vibration` (number): Vibration in mm/s
- `pressure` (number): Pressure in psi
- `rpm` (number): Revolutions per minute

**Optional Fields:**
- `timestamp` (string): ISO 8601 timestamp (auto-generated if not provided)

**Response:**
```json
{
  "status": "success",
  "anomaly": {
    "is_anomaly": false,
    "anomaly_score": 0.15,
    "severity": "low",
    "anomaly_type": "none",
    "message": "All sensors operating within normal parameters",
    "details": [],
    "timestamp": "2026-03-01T10:30:00.123Z"
  },
  "prediction": null,
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**With Anomaly:**
```json
{
  "status": "success",
  "anomaly": {
    "is_anomaly": true,
    "anomaly_score": 0.85,
    "severity": "critical",
    "anomaly_type": "out_of_range",
    "message": "Anomaly detected in temperature, vibration: out_of_range",
    "details": [
      {
        "type": "out_of_range",
        "sensor": "temperature",
        "value": 95.2,
        "expected_range": "50-85",
        "deviation": 10.2,
        "direction": "above"
      }
    ],
    "timestamp": "2026-03-01T10:30:00.123Z"
  },
  "prediction": {
    "failure_probability": 0.8523,
    "health_score": 14.77,
    "status": "critical",
    "remaining_useful_life_days": 3,
    "next_maintenance_date": "2026-03-04",
    "confidence": 0.92
  },
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**Example:**
```bash
curl -X POST http://localhost:5000/api/sensor-data \
  -H "Content-Type: application/json" \
  -d '{
    "equipment_id": "PUMP_001",
    "temperature": 75.5,
    "vibration": 0.6,
    "pressure": 102.3,
    "rpm": 1520
  }'
```

---

### Equipment Status

#### Get All Equipment Status

Retrieve status of all monitored equipment.

**Endpoint:** `GET /equipment/status`

**Parameters:** None

**Response:**
```json
{
  "equipment": [
    {
      "equipment_id": "PUMP_001",
      "status": "healthy",
      "health_score": 85.5,
      "latest_reading": {
        "temperature": 70.5,
        "vibration": 0.52,
        "pressure": 100.1,
        "rpm": 1500,
        "timestamp": "2026-03-01T10:30:00.000Z"
      },
      "timestamp": "2026-03-01T10:30:00.123Z"
    }
  ],
  "total_count": 4,
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**Example:**
```bash
curl http://localhost:5000/api/equipment/status
```

#### Get Specific Equipment Status

Retrieve status of a single equipment.

**Endpoint:** `GET /equipment/status?equipment_id={id}`

**Parameters:**
- `equipment_id` (required): Equipment identifier

**Response:**
```json
{
  "equipment_id": "PUMP_001",
  "status": "healthy",
  "health_score": 85.5,
  "latest_reading": {
    "temperature": 70.5,
    "vibration": 0.52,
    "pressure": 100.1,
    "rpm": 1500,
    "timestamp": "2026-03-01T10:30:00.000Z"
  },
  "prediction": {
    "failure_probability": 0.1477,
    "health_score": 85.23,
    "status": "healthy",
    "remaining_useful_life_days": 120,
    "next_maintenance_date": "2026-06-29",
    "confidence": 0.89
  }
}
```

**Example:**
```bash
curl http://localhost:5000/api/equipment/status?equipment_id=PUMP_001
```

---

### Predictions

#### Predict Maintenance Needs

Get maintenance prediction for specific equipment.

**Endpoint:** `POST /predict`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "equipment_id": "PUMP_001"
}
```

**Response:**
```json
{
  "equipment_id": "PUMP_001",
  "prediction": {
    "failure_probability": 0.3542,
    "health_score": 64.58,
    "status": "caution",
    "remaining_useful_life_days": 45,
    "next_maintenance_date": "2026-04-15",
    "confidence": 0.87
  },
  "recommendations": [
    {
      "priority": "MEDIUM",
      "action": "Routine inspection",
      "description": "Perform standard inspection during next scheduled maintenance window.",
      "estimated_downtime": "1-2 hours"
    }
  ],
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**Status Levels:**
- `healthy`: Normal operation (failure_probability < 0.4)
- `caution`: Minor concerns (0.4 ≤ failure_probability < 0.6)
- `warning`: Attention needed (0.6 ≤ failure_probability < 0.8)
- `critical`: Immediate action required (failure_probability ≥ 0.8)

**Example:**
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"equipment_id": "PUMP_001"}'
```

---

### Analytics

#### Get Trend Analysis

Retrieve historical trends and analytics.

**Endpoint:** `GET /analytics/trends`

**Parameters:**
- `equipment_id` (optional): Filter by equipment
- `hours` (optional): Time window in hours (default: 24)

**Response:**
```json
{
  "trends": {
    "temperature_trend": [
      {
        "timestamp": "2026-03-01T09:00:00.000Z",
        "value": 70.5
      }
    ],
    "vibration_trend": [...],
    "pressure_trend": [...],
    "rpm_trend": [...],
    "summary": {
      "temperature": {
        "mean": 70.8,
        "std": 2.3,
        "min": 67.5,
        "max": 75.2,
        "current": 71.2,
        "trend_direction": "stable"
      }
    }
  },
  "data_points": 150,
  "period_hours": 24,
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**Trend Directions:**
- `increasing`: Upward trend
- `decreasing`: Downward trend
- `stable`: No significant change

**Examples:**
```bash
# All equipment, last 24 hours
curl http://localhost:5000/api/analytics/trends

# Specific equipment, last 48 hours
curl http://localhost:5000/api/analytics/trends?equipment_id=PUMP_001&hours=48
```

---

### Alerts

#### Get Active Alerts

Retrieve current alerts and warnings.

**Endpoint:** `GET /alerts`

**Parameters:** None

**Response:**
```json
{
  "alerts": [
    {
      "equipment_id": "PUMP_001",
      "alert_type": "out_of_range",
      "severity": "critical",
      "message": "Temperature exceeds maximum threshold",
      "timestamp": "2026-03-01T10:25:00.000Z",
      "failure_probability": 0.85
    }
  ],
  "total_count": 5,
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**Severity Levels:**
- `critical`: Immediate attention required
- `warning`: Action recommended soon
- `info`: Informational only

**Example:**
```bash
curl http://localhost:5000/api/alerts
```

---

### Training

#### Train/Retrain Model

Train the predictive model with historical data.

**Endpoint:** `POST /train`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "data_path": "../data/training_data.csv"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Model trained successfully",
  "metrics": {
    "accuracy": 0.95,
    "precision": 0.93,
    "recall": 0.92,
    "f1_score": 0.93
  },
  "timestamp": "2026-03-01T10:30:00.123Z"
}
```

**Training Data Format (CSV):**
```csv
temperature,vibration,pressure,rpm,temperature_rolling_mean,vibration_rolling_mean,temperature_std,vibration_std,failure
70.5,0.5,100.2,1500,70.3,0.48,2.1,0.05,0
95.2,1.8,85.3,1750,94.8,1.75,5.3,0.15,1
```

**Example:**
```bash
curl -X POST http://localhost:5000/api/train \
  -H "Content-Type: application/json" \
  -d '{"data_path": "../data/training_data.csv"}'
```

---

## Models

### Sensor Reading Model

```json
{
  "equipment_id": "string",
  "temperature": "number (°C)",
  "vibration": "number (mm/s)",
  "pressure": "number (psi)",
  "rpm": "number",
  "timestamp": "string (ISO 8601)"
}
```

### Prediction Model

```json
{
  "failure_probability": "number (0-1)",
  "health_score": "number (0-100)",
  "status": "string (healthy|caution|warning|critical)",
  "remaining_useful_life_days": "number",
  "next_maintenance_date": "string (YYYY-MM-DD)",
  "confidence": "number (0-1)"
}
```

### Anomaly Model

```json
{
  "is_anomaly": "boolean",
  "anomaly_score": "number (0-1)",
  "severity": "string (low|warning|critical)",
  "anomaly_type": "string",
  "message": "string",
  "details": "array",
  "timestamp": "string (ISO 8601)"
}
```

---

## Examples

### Python Example

```python
import requests
import json

API_URL = "http://localhost:5000/api"

# Send sensor data
data = {
    "equipment_id": "PUMP_001",
    "temperature": 75.5,
    "vibration": 0.6,
    "pressure": 102.3,
    "rpm": 1520
}

response = requests.post(f"{API_URL}/sensor-data", json=data)
result = response.json()
print(json.dumps(result, indent=2))

# Get equipment status
response = requests.get(f"{API_URL}/equipment/status")
equipment = response.json()
print(f"Total equipment: {equipment['total_count']}")
```

### JavaScript Example

```javascript
const API_URL = 'http://localhost:5000/api';

// Send sensor data
async function sendSensorData(data) {
  const response = await fetch(`${API_URL}/sensor-data`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return await response.json();
}

// Get equipment status
async function getEquipmentStatus() {
  const response = await fetch(`${API_URL}/equipment/status`);
  return await response.json();
}

// Usage
const data = {
  equipment_id: 'PUMP_001',
  temperature: 75.5,
  vibration: 0.6,
  pressure: 102.3,
  rpm: 1520
};

sendSensorData(data).then(result => {
  console.log('Result:', result);
});
```

### PHP Example

```php
<?php
$api_url = "http://localhost:5000/api";

// Send sensor data
$data = [
    'equipment_id' => 'PUMP_001',
    'temperature' => 75.5,
    'vibration' => 0.6,
    'pressure' => 102.3,
    'rpm' => 1520
];

$ch = curl_init("$api_url/sensor-data");
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

$response = curl_exec($ch);
curl_close($ch);

$result = json_decode($response, true);
print_r($result);
?>
```

---

## Rate Limiting

**Current:** No rate limiting

**Recommended for Production:**
- 100 requests per minute per IP
- 1000 requests per hour per API key

---

## Webhooks (Future)

**Coming Soon:** Webhook support for real-time alerts

```json
{
  "url": "https://your-server.com/webhook",
  "events": ["critical_alert", "prediction_update"],
  "secret": "your_webhook_secret"
}
```

---

## Support

For issues or questions:
- Check README.md
- Review examples above
- Contact support team

---

**Last Updated:** March 2026  
**API Version:** 1.0.0
