"""
Digital Twin Module - Industry 4.0 Virtual Equipment Representation
Inspired by Siemens MindSphere and GE Predix Platform
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import json


class DigitalTwin:
    """
    Digital Twin represents a virtual replica of physical equipment
    with real-time synchronization, simulation, and predictive capabilities
    """
    
    def __init__(self, equipment_id: str, equipment_type: str):
        self.equipment_id = equipment_id
        self.equipment_type = equipment_type
        self.creation_time = datetime.now()
        self.last_sync_time = None
        
        # Physical state mirrors
        self.sensor_state = {}
        self.operational_state = "idle"
        self.health_index = 100.0
        self.degradation_rate = 0.0
        
        # Simulation parameters
        self.baseline_metrics = {}
        self.operating_hours = 0.0
        self.maintenance_history = []
        
        # Predictive state
        self.predicted_failure_time = None
        self.rul_hours = None
        self.anomaly_score = 0.0
        
        # Digital twin metadata
        self.model_version = "1.0"
        self.confidence_level = 1.0
        
    def sync_with_physical(self, sensor_data: Dict) -> None:
        """Synchronize digital twin with physical asset"""
        self.sensor_state = sensor_data.copy()
        self.last_sync_time = datetime.now()
        
        # Update operating hours
        if 'rpm' in sensor_data and sensor_data['rpm'] > 0:
            self.operational_state = "running"
            self.operating_hours += 1/60  # Assuming 1-minute intervals
        else:
            self.operational_state = "idle"
        
        # Calculate real-time health index
        self._update_health_index()
        
    def _update_health_index(self) -> None:
        """Calculate health index based on sensor deviations"""
        if not self.sensor_state or not self.baseline_metrics:
            return
        
        deviations = []
        for key, baseline in self.baseline_metrics.items():
            if key in self.sensor_state:
                current = self.sensor_state[key]
                deviation = abs(current - baseline) / baseline if baseline != 0 else 0
                deviations.append(min(deviation, 1.0))
        
        if deviations:
            avg_deviation = np.mean(deviations)
            self.health_index = max(0, 100 - (avg_deviation * 100))
            self.degradation_rate = avg_deviation
    
    def set_baseline(self, baseline_data: Dict) -> None:
        """Set baseline operating parameters"""
        self.baseline_metrics = baseline_data.copy()
    
    def simulate_future_state(self, hours_ahead: float = 24) -> Dict:
        """Simulate future equipment state"""
        if not self.sensor_state:
            return {}
        
        # Predict degradation progression
        future_health = self.health_index - (self.degradation_rate * hours_ahead)
        future_health = max(0, min(100, future_health))
        
        # Simulate sensor drift
        future_sensors = {}
        for key, value in self.sensor_state.items():
            if isinstance(value, (int, float)):
                # Add simulated drift
                drift_factor = 1 + (self.degradation_rate * hours_ahead * 0.1)
                future_sensors[key] = value * drift_factor
        
        return {
            'equipment_id': self.equipment_id,
            'simulation_time': (datetime.now() + timedelta(hours=hours_ahead)).isoformat(),
            'predicted_health': round(future_health, 2),
            'predicted_sensors': future_sensors,
            'confidence': round(self.confidence_level, 2)
        }
    
    def update_predictive_state(self, prediction_results: Dict) -> None:
        """Update twin with ML prediction results"""
        if 'failure_probability' in prediction_results:
            prob = prediction_results['failure_probability']
            if prob > 0.8:
                self.operational_state = "critical"
            elif prob > 0.5:
                self.operational_state = "warning"
        
        if 'rul_hours' in prediction_results:
            self.rul_hours = prediction_results['rul_hours']
            if self.rul_hours:
                self.predicted_failure_time = datetime.now() + timedelta(hours=self.rul_hours)
        
        if 'anomaly_score' in prediction_results:
            self.anomaly_score = prediction_results['anomaly_score']
    
    def get_state_snapshot(self) -> Dict:
        """Get complete digital twin state"""
        return {
            'equipment_id': self.equipment_id,
            'equipment_type': self.equipment_type,
            'operational_state': self.operational_state,
            'health_index': round(self.health_index, 2),
            'degradation_rate': round(self.degradation_rate, 4),
            'operating_hours': round(self.operating_hours, 2),
            'sensor_state': self.sensor_state,
            'rul_hours': round(self.rul_hours, 2) if self.rul_hours else None,
            'predicted_failure_time': self.predicted_failure_time.isoformat() if self.predicted_failure_time else None,
            'anomaly_score': round(self.anomaly_score, 3),
            'last_sync': self.last_sync_time.isoformat() if self.last_sync_time else None,
            'confidence_level': round(self.confidence_level, 2)
        }
    
    def record_maintenance(self, maintenance_type: str, notes: str = "") -> None:
        """Record maintenance action"""
        self.maintenance_history.append({
            'timestamp': datetime.now().isoformat(),
            'type': maintenance_type,
            'notes': notes,
            'health_before': self.health_index
        })
        
        # Reset health metrics after maintenance
        if maintenance_type in ['major_overhaul', 'replacement']:
            self.health_index = 100.0
            self.degradation_rate = 0.0
            self.operating_hours = 0.0
        elif maintenance_type in ['preventive', 'corrective']:
            self.health_index = min(100, self.health_index + 20)
            self.degradation_rate *= 0.5


class DigitalTwinManager:
    """Manages multiple digital twins for plant-wide monitoring"""
    
    def __init__(self):
        self.twins: Dict[str, DigitalTwin] = {}
        self.plant_id = "PLANT_001"
        
    def create_twin(self, equipment_id: str, equipment_type: str) -> DigitalTwin:
        """Create new digital twin"""
        twin = DigitalTwin(equipment_id, equipment_type)
        self.twins[equipment_id] = twin
        return twin
    
    def get_twin(self, equipment_id: str) -> Optional[DigitalTwin]:
        """Get digital twin by ID"""
        return self.twins.get(equipment_id)
    
    def sync_all(self, sensor_batch: List[Dict]) -> None:
        """Sync multiple twins with sensor batch"""
        for data in sensor_batch:
            equipment_id = data.get('equipment_id')
            if equipment_id in self.twins:
                self.twins[equipment_id].sync_with_physical(data)
    
    def get_plant_overview(self) -> Dict:
        """Get plant-wide digital twin overview"""
        total_twins = len(self.twins)
        if total_twins == 0:
            return {}
        
        health_scores = [t.health_index for t in self.twins.values()]
        operational_states = [t.operational_state for t in self.twins.values()]
        
        critical_count = sum(1 for s in operational_states if s == "critical")
        warning_count = sum(1 for s in operational_states if s == "warning")
        running_count = sum(1 for s in operational_states if s == "running")
        
        return {
            'plant_id': self.plant_id,
            'total_equipment': total_twins,
            'avg_health_index': round(np.mean(health_scores), 2),
            'min_health_index': round(np.min(health_scores), 2),
            'critical_units': critical_count,
            'warning_units': warning_count,
            'running_units': running_count,
            'idle_units': total_twins - critical_count - warning_count - running_count,
            'timestamp': datetime.now().isoformat()
        }
    
    def get_all_twins_state(self) -> List[Dict]:
        """Get state of all digital twins"""
        return [twin.get_state_snapshot() for twin in self.twins.values()]
    
    def simulate_plant_future(self, hours_ahead: float = 24) -> Dict:
        """Simulate future state of entire plant"""
        simulations = []
        for twin in self.twins.values():
            sim = twin.simulate_future_state(hours_ahead)
            simulations.append(sim)
        
        if not simulations:
            return {}
        
        predicted_health_scores = [s['predicted_health'] for s in simulations]
        
        return {
            'plant_id': self.plant_id,
            'simulation_horizon_hours': hours_ahead,
            'individual_simulations': simulations,
            'predicted_avg_health': round(np.mean(predicted_health_scores), 2),
            'predicted_critical_units': sum(1 for h in predicted_health_scores if h < 30),
            'timestamp': datetime.now().isoformat()
        }
