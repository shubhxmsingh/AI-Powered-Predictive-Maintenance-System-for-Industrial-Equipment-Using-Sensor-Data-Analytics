"""
Health Score Engine - Industry 4.0 Equipment Health Assessment
Calculates comprehensive health scores for predictive maintenance
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from sklearn.preprocessing import MinMaxScaler
import json


class HealthScoreEngine:
    """
    Multi-dimensional health score calculation
    Combines sensor data, anomaly detection, and operational patterns
    """
    
    def __init__(self):
        self.baseline_profiles = {}
        self.weight_config = {
            'sensor_health': 0.35,      # Sensor deviation from normal
            'anomaly_severity': 0.25,    # Anomaly detection score
            'operational_stress': 0.20,  # Operating conditions stress
            'degradation_trend': 0.15,   # Historical degradation pattern
            'maintenance_age': 0.05      # Time since last maintenance
        }
        
        self.health_thresholds = {
            'excellent': (90, 100),
            'good': (75, 90),
            'fair': (60, 75),
            'poor': (40, 60),
            'critical': (0, 40)
        }
    
    def set_baseline_profile(self, equipment_id: str, baseline_data: Dict) -> None:
        """Set baseline operating profile for equipment"""
        self.baseline_profiles[equipment_id] = {
            'temperature': baseline_data.get('temperature', 75),
            'vibration': baseline_data.get('vibration', 0.5),
            'pressure': baseline_data.get('pressure', 100),
            'rpm': baseline_data.get('rpm', 1500),
            'created_at': datetime.now().isoformat()
        }
    
    def calculate_sensor_health(self, current_data: Dict, equipment_id: str) -> float:
        """Calculate health score based on sensor deviations"""
        if equipment_id not in self.baseline_profiles:
            # No baseline - assume moderate health
            return 75.0
        
        baseline = self.baseline_profiles[equipment_id]
        deviations = []
        
        sensor_tolerance = {
            'temperature': 0.15,  # 15% tolerance
            'vibration': 0.25,    # 25% tolerance
            'pressure': 0.10,     # 10% tolerance
            'rpm': 0.20          # 20% tolerance
        }
        
        for sensor, baseline_value in baseline.items():
            if sensor in current_data and sensor != 'created_at':
                current_value = current_data[sensor]
                
                if baseline_value == 0:
                    continue
                
                # Calculate percentage deviation
                deviation = abs(current_value - baseline_value) / baseline_value
                tolerance = sensor_tolerance.get(sensor, 0.15)
                
                # Normalize deviation by tolerance
                normalized_deviation = min(deviation / tolerance, 2.0)  # Cap at 2x tolerance
                deviations.append(normalized_deviation)
        
        if not deviations:
            return 75.0
        
        # Average deviation to health score (0 deviation = 100 health)
        avg_deviation = np.mean(deviations)
        sensor_health = max(0, 100 - (avg_deviation * 50))
        
        return round(sensor_health, 2)
    
    def calculate_anomaly_health(self, anomaly_score: float, anomaly_severity: str) -> float:
        """Convert anomaly detection results to health score"""
        severity_impact = {
            'low': 10,
            'medium': 30,
            'high': 50,
            'critical': 80
        }
        
        impact = severity_impact.get(anomaly_severity, 20)
        
        # Combine anomaly score and severity
        anomaly_health = 100 - (anomaly_score * 100 * 0.5) - (impact * 0.5)
        
        return max(0, round(anomaly_health, 2))
    
    def calculate_operational_stress(self, current_data: Dict, historical_data: Optional[List[Dict]] = None) -> float:
        """Calculate stress score based on operating conditions"""
        stress_score = 0
        
        # High temperature stress
        temp = current_data.get('temperature', 0)
        if temp > 90:
            stress_score += 30
        elif temp > 80:
            stress_score += 15
        elif temp > 70:
            stress_score += 5
        
        # High vibration stress
        vibration = current_data.get('vibration', 0)
        if vibration > 1.0:
            stress_score += 25
        elif vibration > 0.7:
            stress_score += 12
        elif vibration > 0.5:
            stress_score += 5
        
        # Pressure deviations
        pressure = current_data.get('pressure', 100)
        if pressure < 80 or pressure > 120:
            stress_score += 20
        elif pressure < 90 or pressure > 110:
            stress_score += 10
        
        # RPM stress (very high or very low)
        rpm = current_data.get('rpm', 0)
        if rpm > 2000 or rpm < 500:
            stress_score += 15
        elif rpm > 1800 or rpm < 800:
            stress_score += 8
        
        # Historical stress (if available)
        if historical_data and len(historical_data) > 10:
            recent_temps = [d.get('temperature', 0) for d in historical_data[-10:]]
            temp_variability = np.std(recent_temps)
            if temp_variability > 10:
                stress_score += 10
        
        stress_health = max(0, 100 - stress_score)
        return round(stress_health, 2)
    
    def calculate_degradation_trend(self, historical_health_scores: List[float]) -> float:
        """Analyze degradation trend from historical health scores"""
        if not historical_health_scores or len(historical_health_scores) < 3:
            return 80.0  # Neutral score if no history
        
        # Calculate trend slope
        x = np.arange(len(historical_health_scores))
        y = np.array(historical_health_scores)
        
        # Linear regression slope
        if len(x) > 1:
            coefficients = np.polyfit(x, y, 1)
            slope = coefficients[0]
        else:
            slope = 0
        
        # Negative slope = degrading, positive = improving
        if slope < -1:  # Rapidly degrading
            trend_health = 40
        elif slope < -0.5:  # Degrading
            trend_health = 60
        elif slope < 0:  # Slowly degrading
            trend_health = 75
        elif slope < 0.5:  # Stable or slight improvement
            trend_health = 90
        else:  # Improving
            trend_health = 95
        
        return round(trend_health, 2)
    
    def calculate_maintenance_age_factor(self, days_since_maintenance: int) -> float:
        """Calculate health impact based on time since last maintenance"""
        # Assume maintenance interval of 90 days optimal
        if days_since_maintenance < 30:
            return 100.0  # Recently maintained
        elif days_since_maintenance < 60:
            return 95.0
        elif days_since_maintenance < 90:
            return 85.0
        elif days_since_maintenance < 120:
            return 70.0
        elif days_since_maintenance < 180:
            return 50.0
        else:
            return 30.0  # Long overdue
    
    def calculate_comprehensive_health_score(
        self,
        equipment_id: str,
        current_data: Dict,
        anomaly_score: float = 0.0,
        anomaly_severity: str = 'low',
        historical_data: Optional[List[Dict]] = None,
        historical_health_scores: Optional[List[float]] = None,
        days_since_maintenance: int = 30
    ) -> Dict:
        """Calculate comprehensive health score with all factors"""
        
        # Calculate individual components
        sensor_health = self.calculate_sensor_health(current_data, equipment_id)
        anomaly_health = self.calculate_anomaly_health(anomaly_score, anomaly_severity)
        operational_health = self.calculate_operational_stress(current_data, historical_data)
        trend_health = self.calculate_degradation_trend(historical_health_scores or [])
        maintenance_health = self.calculate_maintenance_age_factor(days_since_maintenance)
        
        # Weighted composite score
        composite_score = (
            sensor_health * self.weight_config['sensor_health'] +
            anomaly_health * self.weight_config['anomaly_severity'] +
            operational_health * self.weight_config['operational_stress'] +
            trend_health * self.weight_config['degradation_trend'] +
            maintenance_health * self.weight_config['maintenance_age']
        )
        
        composite_score = round(composite_score, 2)
        
        # Classify health status
        health_status = self._classify_health_status(composite_score)
        
        return {
            'equipment_id': equipment_id,
            'composite_health_score': composite_score,
            'health_status': health_status,
            'components': {
                'sensor_health': sensor_health,
                'anomaly_health': anomaly_health,
                'operational_health': operational_health,
                'trend_health': trend_health,
                'maintenance_health': maintenance_health
            },
            'weights': self.weight_config,
            'recommendation': self._generate_health_recommendation(composite_score, equipment_id),
            'timestamp': datetime.now().isoformat()
        }
    
    def _classify_health_status(self, score: float) -> str:
        """Classify health score into status category"""
        for status, (low, high) in self.health_thresholds.items():
            if low <= score < high:
                return status
        return 'excellent' if score >= 90 else 'critical'
    
    def _generate_health_recommendation(self, score: float, equipment_id: str) -> str:
        """Generate actionable recommendation based on health score"""
        status = self._classify_health_status(score)
        
        recommendations = {
            'excellent': f"Equipment {equipment_id} is in excellent condition. Continue regular monitoring.",
            'good': f"Equipment {equipment_id} is performing well. Schedule routine maintenance as planned.",
            'fair': f"Equipment {equipment_id} shows moderate wear. Consider scheduling preventive maintenance within 2 weeks.",
            'poor': f"Equipment {equipment_id} health is declining. Schedule maintenance within 48 hours to prevent failure.",
            'critical': f"URGENT: Equipment {equipment_id} is in critical condition. Immediate maintenance or shutdown recommended."
        }
        
        return recommendations.get(status, f"Monitor equipment {equipment_id} closely.")
    
    def batch_calculate_health_scores(self, equipment_data_batch: List[Dict]) -> List[Dict]:
        """Calculate health scores for multiple equipment units"""
        results = []
        
        for equipment_data in equipment_data_batch:
            equipment_id = equipment_data.get('equipment_id')
            current_data = equipment_data.get('current_data', {})
            
            health_result = self.calculate_comprehensive_health_score(
                equipment_id=equipment_id,
                current_data=current_data,
                anomaly_score=equipment_data.get('anomaly_score', 0.0),
                anomaly_severity=equipment_data.get('anomaly_severity', 'low'),
                historical_data=equipment_data.get('historical_data'),
                historical_health_scores=equipment_data.get('historical_health_scores'),
                days_since_maintenance=equipment_data.get('days_since_maintenance', 30)
            )
            
            results.append(health_result)
        
        return results


class HealthTrendAnalyzer:
    """Analyze health score trends over time"""
    
    def __init__(self):
        self.health_history = {}
    
    def record_health_score(self, equipment_id: str, health_score: float, timestamp: Optional[datetime] = None) -> None:
        """Record historical health score"""
        if equipment_id not in self.health_history:
            self.health_history[equipment_id] = []
        
        self.health_history[equipment_id].append({
            'timestamp': (timestamp or datetime.now()).isoformat(),
            'health_score': health_score
        })
    
    def get_health_trend(self, equipment_id: str, days: int = 7) -> Dict:
        """Get health trend analysis"""
        if equipment_id not in self.health_history:
            return {}
        
        history = self.health_history[equipment_id]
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
        
        health_scores = [entry['health_score'] for entry in recent_data]
        
        # Calculate statistics
        current_health = health_scores[-1]
        avg_health = np.mean(health_scores)
        min_health = np.min(health_scores)
        max_health = np.max(health_scores)
        
        # Calculate trend
        if len(health_scores) >= 2:
            x = np.arange(len(health_scores))
            coefficients = np.polyfit(x, health_scores, 1)
            trend_slope = coefficients[0]
            
            if trend_slope < -1:
                trend = 'rapidly_declining'
            elif trend_slope < -0.3:
                trend = 'declining'
            elif trend_slope < 0.3:
                trend = 'stable'
            elif trend_slope < 1:
                trend = 'improving'
            else:
                trend = 'rapidly_improving'
        else:
            trend_slope = 0
            trend = 'stable'
        
        return {
            'equipment_id': equipment_id,
            'data_points': len(recent_data),
            'current_health': round(current_health, 2),
            'avg_health': round(avg_health, 2),
            'min_health': round(min_health, 2),
            'max_health': round(max_health, 2),
            'health_variability': round(np.std(health_scores), 2),
            'trend': trend,
            'trend_slope': round(trend_slope, 4),
            'time_window_days': days
        }
