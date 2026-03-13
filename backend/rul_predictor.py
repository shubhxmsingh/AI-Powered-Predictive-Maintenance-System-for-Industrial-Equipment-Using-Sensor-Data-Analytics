"""
Remaining Useful Life (RUL) Predictor - Industry 4.0 Failure Prediction
Estimates remaining operational hours before equipment failure
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
import pickle
import json


class RULPredictor:
    """
    Remaining Useful Life Prediction Engine
    Estimates hours/cycles until equipment failure
    """
    
    def __init__(self, model_type: str = 'random_forest'):
        self.model_type = model_type
        self.model = None
        self.scaler = StandardScaler()
        self.is_trained = False
        
        # Initialize model
        if model_type == 'random_forest':
            self.model = RandomForestRegressor(
                n_estimators=100,
                max_depth=15,
                min_samples_split=10,
                random_state=42
            )
        elif model_type == 'gradient_boosting':
            self.model = GradientBoostingRegressor(
                n_estimators=100,
                max_depth=7,
                learning_rate=0.1,
                random_state=42
            )
        
        # Operating limits for safety
        self.critical_rul_threshold = 24  # hours
        self.warning_rul_threshold = 72   # hours
        
        # Feature importance tracking
        self.feature_importance = {}
    
    def prepare_features(self, sensor_data: Dict, historical_window: Optional[List[Dict]] = None) -> np.ndarray:
        """Prepare feature vector for RUL prediction"""
        features = []
        
        # Current sensor readings
        features.append(sensor_data.get('temperature', 0))
        features.append(sensor_data.get('vibration', 0))
        features.append(sensor_data.get('pressure', 0))
        features.append(sensor_data.get('rpm', 0))
        
        # Derived features
        if historical_window and len(historical_window) >= 3:
            # Calculate rolling statistics
            temps = [d.get('temperature', 0) for d in historical_window[-10:]]
            vibs = [d.get('vibration', 0) for d in historical_window[-10:]]
            
            features.append(np.mean(temps))  # Avg temperature
            features.append(np.std(temps))   # Temperature variability
            features.append(np.max(temps))   # Peak temperature
            features.append(np.mean(vibs))   # Avg vibration
            features.append(np.std(vibs))    # Vibration variability
            features.append(np.max(vibs))    # Peak vibration
            
            # Trend features
            if len(temps) >= 2:
                temp_trend = temps[-1] - temps[0]
                vib_trend = vibs[-1] - vibs[0]
            else:
                temp_trend = 0
                vib_trend = 0
            
            features.append(temp_trend)
            features.append(vib_trend)
        else:
            # No historical data - use zeros for derived features
            features.extend([0] * 8)
        
        # Additional operational features
        features.append(sensor_data.get('operating_hours', 0))
        features.append(sensor_data.get('days_since_maintenance', 30))
        
        return np.array(features).reshape(1, -1)
    
    def train(self, X: np.ndarray, y: np.ndarray) -> Dict:
        """Train RUL prediction model"""
        if X.shape[0] < 10:
            return {'success': False, 'message': 'Insufficient training data'}
        
        # Normalize features
        X_scaled = self.scaler.fit_transform(X)
        
        # Train model
        self.model.fit(X_scaled, y)
        self.is_trained = True
        
        # Calculate feature importance (if available)
        if hasattr(self.model, 'feature_importances_'):
            feature_names = [
                'temperature', 'vibration', 'pressure', 'rpm',
                'avg_temperature', 'temp_variability', 'peak_temperature',
                'avg_vibration', 'vib_variability', 'peak_vibration',
                'temp_trend', 'vib_trend', 'operating_hours', 'days_since_maintenance'
            ]
            
            self.feature_importance = dict(zip(
                feature_names,
                self.model.feature_importances_
            ))
        
        # Calculate training metrics
        train_predictions = self.model.predict(X_scaled)
        mae = np.mean(np.abs(train_predictions - y))
        rmse = np.sqrt(np.mean((train_predictions - y) ** 2))
        
        return {
            'success': True,
            'samples_trained': X.shape[0],
            'mae': round(mae, 2),
            'rmse': round(rmse, 2),
            'feature_importance': {k: round(v, 4) for k, v in self.feature_importance.items()}
        }
    
    def predict_rul(self, sensor_data: Dict, historical_window: Optional[List[Dict]] = None) -> Dict:
        """Predict remaining useful life"""
        if not self.is_trained:
            # Fallback to heuristic-based RUL if model not trained
            return self._heuristic_rul_prediction(sensor_data)
        
        # Prepare features
        features = self.prepare_features(sensor_data, historical_window)
        features_scaled = self.scaler.transform(features)
        
        # Predict RUL
        rul_hours = self.model.predict(features_scaled)[0]
        rul_hours = max(0, rul_hours)  # Ensure non-negative
        
        # Calculate confidence interval (if ensemble model)
        confidence = self._calculate_prediction_confidence(features_scaled)
        
        # Classify urgency
        urgency_level = self._classify_urgency(rul_hours)
        
        # Estimate failure date
        if rul_hours > 0:
            estimated_failure_date = datetime.now() + timedelta(hours=rul_hours)
        else:
            estimated_failure_date = datetime.now()
        
        return {
            'equipment_id': sensor_data.get('equipment_id', 'unknown'),
            'rul_hours': round(rul_hours, 2),
            'rul_days': round(rul_hours / 24, 2),
            'estimated_failure_date': estimated_failure_date.isoformat(),
            'urgency_level': urgency_level,
            'confidence': round(confidence, 2),
            'prediction_method': 'ml_model',
            'model_type': self.model_type,
            'timestamp': datetime.now().isoformat()
        }
    
    def _calculate_prediction_confidence(self, features: np.ndarray) -> float:
        """Calculate prediction confidence based on model certainty"""
        if self.model_type == 'random_forest' and hasattr(self.model, 'estimators_'):
            # Use prediction variance across trees
            predictions = [tree.predict(features)[0] for tree in self.model.estimators_]
            prediction_std = np.std(predictions)
            
            # Lower std = higher confidence
            # Normalize to 0-1 scale
            confidence = 1 / (1 + prediction_std / 10)
            return min(1.0, max(0.0, confidence))
        else:
            # Default confidence
            return 0.75
    
    def _classify_urgency(self, rul_hours: float) -> str:
        """Classify urgency based on RUL"""
        if rul_hours <= self.critical_rul_threshold:
            return 'critical'
        elif rul_hours <= self.warning_rul_threshold:
            return 'warning'
        elif rul_hours <= 168:  # 1 week
            return 'moderate'
        else:
            return 'low'
    
    def _heuristic_rul_prediction(self, sensor_data: Dict) -> Dict:
        """Fallback heuristic-based RUL when ML model not available"""
        # Simple rule-based RUL estimation
        temp = sensor_data.get('temperature', 0)
        vibration = sensor_data.get('vibration', 0)
        pressure = sensor_data.get('pressure', 0)
        
        # Base RUL assumptions
        base_rul = 720  # 30 days in hours
        
        # Degrade RUL based on sensor values
        if temp > 95:
            base_rul *= 0.1  # Critical temperature
        elif temp > 85:
            base_rul *= 0.3
        elif temp > 75:
            base_rul *= 0.6
        
        if vibration > 1.5:
            base_rul *= 0.2  # Critical vibration
        elif vibration > 1.0:
            base_rul *= 0.4
        elif vibration > 0.7:
            base_rul *= 0.7
        
        if pressure < 80 or pressure > 120:
            base_rul *= 0.5  # Abnormal pressure
        
        rul_hours = max(1, base_rul)
        urgency_level = self._classify_urgency(rul_hours)
        
        estimated_failure_date = datetime.now() + timedelta(hours=rul_hours)
        
        return {
            'equipment_id': sensor_data.get('equipment_id', 'unknown'),
            'rul_hours': round(rul_hours, 2),
            'rul_days': round(rul_hours / 24, 2),
            'estimated_failure_date': estimated_failure_date.isoformat(),
            'urgency_level': urgency_level,
            'confidence': 0.5,  # Lower confidence for heuristic
            'prediction_method': 'heuristic',
            'timestamp': datetime.now().isoformat()
        }
    
    def batch_predict_rul(self, equipment_data_batch: List[Dict]) -> List[Dict]:
        """Predict RUL for multiple equipment units"""
        results = []
        
        for equipment_data in equipment_data_batch:
            sensor_data = equipment_data.get('sensor_data', {})
            historical_window = equipment_data.get('historical_window')
            
            rul_result = self.predict_rul(sensor_data, historical_window)
            results.append(rul_result)
        
        return results
    
    def save_model(self, filepath: str) -> bool:
        """Save trained model to file"""
        try:
            model_data = {
                'model': self.model,
                'scaler': self.scaler,
                'model_type': self.model_type,
                'is_trained': self.is_trained,
                'feature_importance': self.feature_importance
            }
            
            with open(filepath, 'wb') as f:
                pickle.dump(model_data, f)
            
            return True
        except Exception as e:
            print(f"Error saving model: {e}")
            return False
    
    def load_model(self, filepath: str) -> bool:
        """Load trained model from file"""
        try:
            with open(filepath, 'rb') as f:
                model_data = pickle.load(f)
            
            self.model = model_data['model']
            self.scaler = model_data['scaler']
            self.model_type = model_data['model_type']
            self.is_trained = model_data['is_trained']
            self.feature_importance = model_data.get('feature_importance', {})
            
            return True
        except Exception as e:
            print(f"Error loading model: {e}")
            return False


class RULAnalyzer:
    """Analyze RUL trends and generate insights"""
    
    def __init__(self):
        self.rul_history = {}
    
    def record_rul_prediction(self, equipment_id: str, rul_hours: float, timestamp: Optional[datetime] = None) -> None:
        """Record historical RUL prediction"""
        if equipment_id not in self.rul_history:
            self.rul_history[equipment_id] = []
        
        self.rul_history[equipment_id].append({
            'timestamp': (timestamp or datetime.now()).isoformat(),
            'rul_hours': rul_hours
        })
    
    def get_rul_trend(self, equipment_id: str, days: int = 7) -> Dict:
        """Analyze RUL trend over time"""
        if equipment_id not in self.rul_history:
            return {}
        
        history = self.rul_history[equipment_id]
        if not history:
            return {}
        
        # Filter recent data
        cutoff_time = datetime.now() - timedelta(days=days)
        recent_data = [
            entry for entry in history
            if datetime.fromisoformat(entry['timestamp']) >= cutoff_time
        ]
        
        if not recent_data:
            return {}
        
        rul_values = [entry['rul_hours'] for entry in recent_data]
        
        # Calculate statistics
        current_rul = rul_values[-1]
        avg_rul = np.mean(rul_values)
        min_rul = np.min(rul_values)
        
        # Calculate degradation rate
        if len(rul_values) >= 2:
            # Linear regression to find degradation rate
            x = np.arange(len(rul_values))
            coefficients = np.polyfit(x, rul_values, 1)
            degradation_rate = abs(coefficients[0])  # Hours per measurement
        else:
            degradation_rate = 0
        
        return {
            'equipment_id': equipment_id,
            'current_rul_hours': round(current_rul, 2),
            'avg_rul_hours': round(avg_rul, 2),
            'min_rul_hours': round(min_rul, 2),
            'degradation_rate_per_day': round(degradation_rate * (24 / days), 2),
            'measurements': len(recent_data),
            'time_window_days': days
        }
    
    def identify_critical_equipment(self, threshold_hours: float = 24) -> List[Dict]:
        """Identify equipment with critically low RUL"""
        critical_equipment = []
        
        for equipment_id, history in self.rul_history.items():
            if history:
                latest_rul = history[-1]['rul_hours']
                if latest_rul <= threshold_hours:
                    critical_equipment.append({
                        'equipment_id': equipment_id,
                        'rul_hours': round(latest_rul, 2),
                        'last_update': history[-1]['timestamp']
                    })
        
        # Sort by RUL (lowest first)
        critical_equipment.sort(key=lambda x: x['rul_hours'])
        
        return critical_equipment
