"""
Data Processing Module
Handles sensor data preprocessing, feature engineering, and trend analysis
"""

import numpy as np
import pandas as pd
from datetime import datetime
from collections import defaultdict


class DataProcessor:
    """Process and analyze sensor data"""
    
    def __init__(self):
        self.historical_buffer = defaultdict(list)
        self.window_size = 10  # Number of readings for rolling calculations
    
    def process_sensor_reading(self, reading):
        """
        Process a single sensor reading
        Add derived features and standardize format
        """
        processed = reading.copy()
        
        # Ensure all required fields exist
        equipment_id = processed.get('equipment_id', 'UNKNOWN')
        
        # Add to historical buffer
        self.historical_buffer[equipment_id].append(reading)
        
        # Keep only recent readings
        if len(self.historical_buffer[equipment_id]) > 100:
            self.historical_buffer[equipment_id].pop(0)
        
        # Calculate rolling statistics
        recent_readings = self.historical_buffer[equipment_id][-self.window_size:]
        
        if len(recent_readings) > 1:
            # Temperature statistics
            temps = [r.get('temperature', 0) for r in recent_readings]
            processed['temperature_rolling_mean'] = np.mean(temps)
            processed['temperature_rolling_std'] = np.std(temps)
            processed['temperature_std'] = np.std(temps)
            
            # Vibration statistics
            vibs = [r.get('vibration', 0) for r in recent_readings]
            processed['vibration_rolling_mean'] = np.mean(vibs)
            processed['vibration_rolling_std'] = np.std(vibs)
            processed['vibration_std'] = np.std(vibs)
            
            # Pressure statistics
            pressures = [r.get('pressure', 0) for r in recent_readings]
            processed['pressure_rolling_mean'] = np.mean(pressures)
            
            # RPM statistics
            rpms = [r.get('rpm', 0) for r in recent_readings]
            processed['rpm_rolling_mean'] = np.mean(rpms)
        else:
            # First reading - use current values
            processed['temperature_rolling_mean'] = processed.get('temperature', 0)
            processed['temperature_rolling_std'] = 0
            processed['temperature_std'] = 0
            processed['vibration_rolling_mean'] = processed.get('vibration', 0)
            processed['vibration_rolling_std'] = 0
            processed['vibration_std'] = 0
            processed['pressure_rolling_mean'] = processed.get('pressure', 0)
            processed['rpm_rolling_mean'] = processed.get('rpm', 0)
        
        # Calculate rate of change
        if len(recent_readings) > 1:
            prev_reading = recent_readings[-2]
            processed['temperature_change_rate'] = (
                processed['temperature'] - prev_reading.get('temperature', 0)
            )
            processed['vibration_change_rate'] = (
                processed['vibration'] - prev_reading.get('vibration', 0)
            )
        else:
            processed['temperature_change_rate'] = 0
            processed['vibration_change_rate'] = 0
        
        # Add processing timestamp
        processed['processed_at'] = datetime.now().isoformat()
        
        return processed
    
    def calculate_trends(self, data):
        """
        Calculate trends from historical data
        Returns trend analysis for visualization
        """
        if not data:
            return {
                'temperature_trend': [],
                'vibration_trend': [],
                'pressure_trend': [],
                'rpm_trend': [],
                'summary': {}
            }
        
        # Convert to DataFrame for easier processing
        df = pd.DataFrame(data)
        
        # Ensure timestamp is datetime
        if 'timestamp' in df.columns:
            df['timestamp'] = pd.to_datetime(df['timestamp'])
            df = df.sort_values('timestamp')
        
        trends = {
            'temperature_trend': [],
            'vibration_trend': [],
            'pressure_trend': [],
            'rpm_trend': [],
            'summary': {}
        }
        
        # Extract trends for each metric
        metrics = ['temperature', 'vibration', 'pressure', 'rpm']
        
        for metric in metrics:
            if metric in df.columns:
                values = df[metric].tolist()
                timestamps = df['timestamp'].astype(str).tolist() if 'timestamp' in df.columns else list(range(len(values)))
                
                trends[f'{metric}_trend'] = [
                    {'timestamp': str(t), 'value': float(v)}
                    for t, v in zip(timestamps, values)
                ]
                
                # Calculate summary statistics
                trends['summary'][metric] = {
                    'mean': float(np.mean(values)),
                    'std': float(np.std(values)),
                    'min': float(np.min(values)),
                    'max': float(np.max(values)),
                    'current': float(values[-1]) if values else 0,
                    'trend_direction': self._calculate_trend_direction(values)
                }
        
        return trends
    
    def _calculate_trend_direction(self, values):
        """Calculate trend direction (increasing, decreasing, stable)"""
        if len(values) < 2:
            return 'stable'
        
        # Use linear regression slope
        x = np.arange(len(values))
        y = np.array(values)
        
        # Calculate slope
        slope = np.polyfit(x, y, 1)[0]
        
        # Threshold for determining trend
        threshold = 0.01
        
        if slope > threshold:
            return 'increasing'
        elif slope < -threshold:
            return 'decreasing'
        else:
            return 'stable'
    
    def aggregate_by_equipment(self, data):
        """Aggregate data by equipment ID"""
        equipment_data = defaultdict(list)
        
        for reading in data:
            eq_id = reading.get('equipment_id', 'UNKNOWN')
            equipment_data[eq_id].append(reading)
        
        return dict(equipment_data)
    
    def detect_drift(self, current_reading, baseline):
        """
        Detect data drift from baseline
        Useful for identifying gradual degradation
        """
        drift_metrics = {}
        
        metrics = ['temperature', 'vibration', 'pressure', 'rpm']
        
        for metric in metrics:
            if metric in current_reading and metric in baseline:
                current_value = current_reading[metric]
                baseline_value = baseline[metric]
                
                # Calculate percentage drift
                if baseline_value != 0:
                    drift_percent = ((current_value - baseline_value) / baseline_value) * 100
                else:
                    drift_percent = 0
                
                drift_metrics[metric] = {
                    'current': current_value,
                    'baseline': baseline_value,
                    'drift_percent': round(drift_percent, 2),
                    'is_significant': abs(drift_percent) > 10  # 10% threshold
                }
        
        return drift_metrics
    
    def generate_summary_statistics(self, data):
        """Generate comprehensive summary statistics for equipment"""
        if not data:
            return {}
        
        df = pd.DataFrame(data)
        
        summary = {
            'total_readings': len(df),
            'time_span': None,
            'metrics': {}
        }
        
        # Calculate time span
        if 'timestamp' in df.columns:
            df['timestamp'] = pd.to_datetime(df['timestamp'])
            time_span = (df['timestamp'].max() - df['timestamp'].min()).total_seconds() / 3600  # hours
            summary['time_span_hours'] = round(time_span, 2)
        
        # Calculate statistics for each metric
        metrics = ['temperature', 'vibration', 'pressure', 'rpm']
        
        for metric in metrics:
            if metric in df.columns:
                summary['metrics'][metric] = {
                    'mean': float(df[metric].mean()),
                    'median': float(df[metric].median()),
                    'std': float(df[metric].std()),
                    'min': float(df[metric].min()),
                    'max': float(df[metric].max()),
                    'q25': float(df[metric].quantile(0.25)),
                    'q75': float(df[metric].quantile(0.75))
                }
        
        return summary
