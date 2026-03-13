"""
Anomaly Detection Module
Implements real-time anomaly detection using statistical methods and isolation forest
"""

import numpy as np
from sklearn.ensemble import IsolationForest
from datetime import datetime


class AnomalyDetector:
    """Real-time anomaly detection for sensor data"""
    
    def __init__(self):
        # Define normal operating ranges
        self.normal_ranges = {
            'temperature': {'min': 50, 'max': 85, 'optimal': 70},
            'vibration': {'min': 0.2, 'max': 1.0, 'optimal': 0.5},
            'pressure': {'min': 90, 'max': 110, 'optimal': 100},
            'rpm': {'min': 1200, 'max': 1800, 'optimal': 1500}
        }
        
        # Threshold multipliers for anomaly detection
        self.thresholds = {
            'temperature': 1.5,
            'vibration': 2.0,
            'pressure': 1.3,
            'rpm': 1.4
        }
        
        # Initialize Isolation Forest model
        self.isolation_forest = IsolationForest(
            contamination=0.1,
            random_state=42
        )
        
        # Fit with default normal data
        self._initialize_model()
    
    def _initialize_model(self):
        """Initialize isolation forest with synthetic normal data"""
        normal_data = []
        n_samples = 100
        
        for _ in range(n_samples):
            sample = [
                np.random.normal(70, 5),    # temperature
                np.random.normal(0.5, 0.1), # vibration
                np.random.normal(100, 3),   # pressure
                np.random.normal(1500, 50)  # rpm
            ]
            normal_data.append(sample)
        
        self.isolation_forest.fit(normal_data)
    
    def detect_anomaly(self, sensor_data):
        """
        Detect anomalies in sensor data using multiple methods
        Returns detailed anomaly information
        """
        anomalies = []
        anomaly_scores = {}
        
        # Method 1: Range-based detection
        range_anomalies = self._detect_range_anomalies(sensor_data)
        if range_anomalies:
            anomalies.extend(range_anomalies)
        
        # Method 2: Statistical detection (z-score approach)
        statistical_anomalies = self._detect_statistical_anomalies(sensor_data)
        if statistical_anomalies:
            anomalies.extend(statistical_anomalies)
        
        # Method 3: Isolation Forest detection
        ml_anomaly = self._detect_ml_anomalies(sensor_data)
        if ml_anomaly:
            anomalies.append(ml_anomaly)
        
        # Combine results
        is_anomaly = len(anomalies) > 0
        
        # Calculate overall anomaly score (0-1 scale)
        if is_anomaly:
            anomaly_score = min(len(anomalies) * 0.3, 1.0)
        else:
            anomaly_score = 0.0
        
        # Determine severity
        if anomaly_score > 0.7:
            severity = 'critical'
        elif anomaly_score > 0.4:
            severity = 'warning'
        else:
            severity = 'low'
        
        # Generate message
        if is_anomaly:
            anomaly_types = [a['type'] for a in anomalies]
            affected_sensors = list(set([a.get('sensor', 'unknown') for a in anomalies]))
            message = f"Anomaly detected in {', '.join(affected_sensors)}: {', '.join(set(anomaly_types))}"
        else:
            message = "All sensors operating within normal parameters"
        
        return {
            'is_anomaly': is_anomaly,
            'anomaly_score': round(anomaly_score, 3),
            'severity': severity,
            'anomaly_type': anomalies[0]['type'] if anomalies else 'none',
            'message': message,
            'details': anomalies,
            'timestamp': datetime.now().isoformat()
        }
    
    def _detect_range_anomalies(self, sensor_data):
        """Detect anomalies based on predefined operating ranges"""
        anomalies = []
        
        for sensor, ranges in self.normal_ranges.items():
            if sensor in sensor_data:
                value = sensor_data[sensor]
                
                if value < ranges['min']:
                    anomalies.append({
                        'type': 'out_of_range',
                        'sensor': sensor,
                        'value': value,
                        'expected_range': f"{ranges['min']}-{ranges['max']}",
                        'deviation': ranges['min'] - value,
                        'direction': 'below'
                    })
                elif value > ranges['max']:
                    anomalies.append({
                        'type': 'out_of_range',
                        'sensor': sensor,
                        'value': value,
                        'expected_range': f"{ranges['min']}-{ranges['max']}",
                        'deviation': value - ranges['max'],
                        'direction': 'above'
                    })
        
        return anomalies
    
    def _detect_statistical_anomalies(self, sensor_data):
        """Detect anomalies using statistical methods"""
        anomalies = []
        
        for sensor, ranges in self.normal_ranges.items():
            if sensor in sensor_data:
                value = sensor_data[sensor]
                optimal = ranges['optimal']
                
                # Calculate how many standard deviations away from optimal
                std_dev = (ranges['max'] - ranges['min']) / 6  # Approximate std dev
                z_score = abs(value - optimal) / std_dev
                
                # Threshold for anomaly (typically 3 for z-score)
                if z_score > 2.5:
                    anomalies.append({
                        'type': 'statistical_deviation',
                        'sensor': sensor,
                        'value': value,
                        'z_score': round(z_score, 2),
                        'optimal_value': optimal
                    })
        
        return anomalies
    
    def _detect_ml_anomalies(self, sensor_data):
        """Detect anomalies using Isolation Forest model"""
        try:
            # Prepare feature vector
            features = [
                sensor_data.get('temperature', 70),
                sensor_data.get('vibration', 0.5),
                sensor_data.get('pressure', 100),
                sensor_data.get('rpm', 1500)
            ]
            
            # Predict (-1 for anomaly, 1 for normal)
            prediction = self.isolation_forest.predict([features])[0]
            
            if prediction == -1:
                # Calculate anomaly score
                score = self.isolation_forest.score_samples([features])[0]
                
                return {
                    'type': 'pattern_anomaly',
                    'sensor': 'combined_sensors',
                    'ml_score': round(float(score), 3),
                    'description': 'Unusual pattern detected across multiple sensors'
                }
        
        except Exception as e:
            print(f"ML anomaly detection error: {e}")
        
        return None
    
    def update_normal_ranges(self, new_ranges):
        """Update normal operating ranges based on historical data"""
        for sensor, ranges in new_ranges.items():
            if sensor in self.normal_ranges:
                self.normal_ranges[sensor].update(ranges)
    
    def calibrate(self, historical_data):
        """Calibrate detector using historical normal operation data"""
        try:
            # Extract features from historical data
            features = []
            for data in historical_data:
                feature_vector = [
                    data.get('temperature', 70),
                    data.get('vibration', 0.5),
                    data.get('pressure', 100),
                    data.get('rpm', 1500)
                ]
                features.append(feature_vector)
            
            # Retrain Isolation Forest
            if len(features) > 10:
                self.isolation_forest.fit(features)
                return True
        
        except Exception as e:
            print(f"Calibration error: {e}")
        
        return False
