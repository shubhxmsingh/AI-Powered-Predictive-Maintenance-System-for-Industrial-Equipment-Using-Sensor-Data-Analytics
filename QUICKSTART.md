# Quick Start Guide

## 🚀 Get Started in 5 Minutes

This guide will help you get the Predictive Maintenance System up and running quickly.

---

## Prerequisites Check

Before starting, ensure you have:
- ✅ Python 3.8 or higher installed
- ✅ pip package manager
- ✅ Modern web browser (Chrome, Firefox, Edge)
- ✅ Command line / Terminal access

**Check Python version:**
```bash
python --version
```

---

## Step 1: Install Dependencies (2 minutes)

Open terminal/command prompt and navigate to the project folder:

```bash
cd Project\backend
pip install Flask Flask-CORS scikit-learn numpy pandas joblib requests
```

**Wait for installation to complete...**

---

## Step 2: Start Backend Server (30 seconds)

In the same terminal:

```bash
python app.py
```

You should see:
```
AI-Powered Predictive Maintenance System - Backend API
Starting server on http://localhost:5000
```

✅ **Keep this terminal open!**

---

## Step 3: Start Sensor Simulator (30 seconds)

Open a **NEW terminal** window:

```bash
cd Project\backend
python sensor_simulator.py continuous
```

You should see sensor readings being generated:
```
[1] ✓ PUMP_001: T=70.5°C, V=0.52mm/s, P=100.1psi, RPM=1500
[2] ✓ MOTOR_001: T=68.3°C, V=0.48mm/s, P=99.8psi, RPM=1495
```

✅ **Keep this terminal open too!**

---

## Step 4: Open Dashboard (30 seconds)

**Option A: Direct File Open**
1. Navigate to `Project\frontend\`
2. Double-click `index.html`
3. Dashboard opens in your browser

**Option B: Local Web Server (Recommended)**

Open a **third terminal**:
```bash
cd Project\frontend
python -m http.server 8000
```

Then open browser to: `http://localhost:8000`

---

## ✨ You're Done!

You should now see:
- ✅ Dashboard showing "System Status: Online"
- ✅ Equipment cards with real-time data
- ✅ Live charts updating every few seconds
- ✅ Health scores and status indicators

---

## What You Should See

### Dashboard Overview
- **4 Equipment Cards**: PUMP_001, MOTOR_001, COMPRESSOR_001, TURBINE_001
- **KPI Cards**: Healthy Equipment count, Warnings, Critical alerts
- **Live Charts**: Temperature and Vibration trends
- **Status Indicators**: Green (Healthy), Yellow (Warning), Red (Critical)

### Expected Behavior
- Equipment cards update every 5 seconds
- Charts show rolling data (last 50 points)
- Occasional anomaly alerts (simulated)
- Health scores fluctuate between 60-95%

---

## Common Issues & Solutions

### ❌ "Backend shows Offline"
**Solution:** Ensure backend server is running
```bash
# In terminal, run:
python backend/app.py
```

### ❌ "No data in charts"
**Solution:** Start the sensor simulator
```bash
# In new terminal, run:
python backend/sensor_simulator.py continuous
```

### ❌ "Module not found" error
**Solution:** Install dependencies
```bash
pip install Flask Flask-CORS scikit-learn numpy pandas joblib requests
```

### ❌ "Port 5000 already in use"
**Solution:** Stop other applications using port 5000, or edit `app.py`:
```python
app.run(debug=True, host='0.0.0.0', port=5001)
```
Then update `frontend/js/config.js`:
```javascript
API_BASE_URL: 'http://localhost:5001/api'
```

---

## Navigation Guide

### Dashboard Sections

1. **Overview** (Default)
   - Equipment status grid
   - KPI summary cards
   - Real-time charts

2. **Equipment**
   - Select individual equipment
   - View detailed readings
   - See prediction analysis

3. **Analytics**
   - Historical trends
   - Correlation analysis
   - Maintenance schedule

4. **Alerts**
   - Real-time alert list
   - Filter by severity
   - Alert history

5. **Maintenance**
   - Maintenance recommendations
   - Scheduled tasks
   - Priority actions

---

## Testing the System

### Generate Anomaly Alert

The simulator automatically generates anomalies (10% chance per reading). 

To manually test:

1. Stop the simulator (Ctrl+C)
2. Send test data with high values:

```bash
curl -X POST http://localhost:5000/api/sensor-data \
  -H "Content-Type: application/json" \
  -d "{\"equipment_id\":\"PUMP_001\",\"temperature\":95,\"vibration\":1.8,\"pressure\":85,\"rpm\":1750}"
```

3. Check dashboard for red alert

---

## Next Steps

### 1. Explore Equipment Details
- Click on any equipment card
- View detailed sensor readings
- Check maintenance predictions

### 2. Monitor Alerts
- Navigate to "Alerts" section
- Filter by severity
- Review historical alerts

### 3. Review Analytics
- Navigate to "Analytics" section
- Select time range
- Generate analysis reports

### 4. Customize Configuration
- Edit `frontend/js/config.js` for refresh rates
- Edit `backend/anomaly_detector.py` for thresholds
- Add new equipment IDs

---

## Stopping the System

To stop all components:

1. **Stop Simulator**: Press `Ctrl+C` in simulator terminal
2. **Stop Backend**: Press `Ctrl+C` in backend terminal
3. **Close Dashboard**: Close browser tab

---

## Troubleshooting Commands

### Check if backend is running:
```bash
curl http://localhost:5000/api/health
```

### Check equipment status:
```bash
curl http://localhost:5000/api/equipment/status
```

### View sensor simulator output:
```bash
python backend/sensor_simulator.py batch 5
```

---

## Performance Tips

### For Best Performance:
- ✅ Use Chrome or Firefox (recommended browsers)
- ✅ Keep only one dashboard tab open
- ✅ Close unused applications
- ✅ Use local web server instead of file:// protocol

### System Requirements:
- **RAM**: 2GB minimum, 4GB recommended
- **CPU**: Any modern processor
- **Disk**: 100MB free space

---

## Getting Help

1. **Check README.md** for detailed documentation
2. **Review API Documentation** in docs/ folder
3. **Check browser console** (F12) for JavaScript errors
4. **Check backend terminal** for Python errors

---

## Success Checklist

Before proceeding, confirm:
- ✅ Backend shows "Starting server on http://localhost:5000"
- ✅ Simulator shows sensor readings being sent
- ✅ Dashboard shows "System Status: Online"
- ✅ Equipment cards display data
- ✅ Charts are updating
- ✅ No error messages in browser console

---

## What's Next?

Now that your system is running:

1. **Explore Features**: Try all dashboard sections
2. **Customize**: Adjust settings in config files
3. **Integrate**: Use PHP examples for your backend
4. **Deploy**: Follow deployment guide in docs/
5. **Extend**: Add new features and equipment

---

**Congratulations! Your AI-Powered Predictive Maintenance System is running! 🎉**

For advanced configuration, see README.md
For API details, see docs/API.md
For PHP integration, see frontend/api-integration.php
