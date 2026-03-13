"""
Sensor Data Simulator
Simulates real-time IoT sensor data for testing and demonstration
"""

import random
import time
import requests
import json
from datetime import datetime
import numpy as np


class SensorSimulator:
    """Simulate industrial equipment sensors"""
    
    def __init__(self, api_url='http://localhost:5000/api/sensor-data'):
        self.api_url = api_url
        self.equipment_ids = ['PUMP_001', 'MOTOR_001', 'COMPRESSOR_001', 'TURBINE_001']
        
        # Base values for normal operation
        self.base_values = {
            'temperature': 70,
            'vibration': 0.5,
            'pressure': 100,
            'rpm': 1500
        }
        
        # Degradation factors (simulates equipment wear over time)
        self.degradation = {equipment: 0.0 for equipment in self.equipment_ids}
        
        print("Sensor Simulator initialized")
        print(f"Equipment IDs: {', '.join(self.equipment_ids)}")
        print(f"API URL: {self.api_url}")
    
    def generate_sensor_reading(self, equipment_id, simulate_failure=False):
        """Generate a single sensor reading"""
        
        # Get degradation level for this equipment
        degradation = self.degradation[equipment_id]
        
        if simulate_failure:
            # Simulate failure conditions
            temperature = self.base_values['temperature'] + random.uniform(20, 40) + degradation
            vibration = self.base_values['vibration'] + random.uniform(0.8, 1.5) + (degradation * 2)
            pressure = self.base_values['pressure'] - random.uniform(10, 25)
            rpm = self.base_values['rpm'] + random.uniform(150, 350)
        else:
            # Normal operation with slight variations
            temperature = self.base_values['temperature'] + random.uniform(-5, 5) + degradation
            vibration = self.base_values['vibration'] + random.uniform(-0.1, 0.1) + (degradation * 0.5)
            pressure = self.base_values['pressure'] + random.uniform(-3, 3)
            rpm = self.base_values['rpm'] + random.uniform(-50, 50)
        
        # Add some noise
        temperature += np.random.normal(0, 1)
        vibration += np.random.normal(0, 0.05)
        pressure += np.random.normal(0, 1)
        rpm += np.random.normal(0, 10)
        
        # Create sensor reading
        reading = {
            'equipment_id': equipment_id,
            'temperature': round(temperature, 2),
            'vibration': round(max(0, vibration), 3),  # Vibration can't be negative
            'pressure': round(pressure, 2),
            'rpm': round(max(0, rpm), 1),  # RPM can't be negative
            'timestamp': datetime.now().isoformat()
        }
        
        # Gradually increase degradation (simulates wear)
        self.degradation[equipment_id] += random.uniform(0, 0.01)
        
        return reading
    
    def send_sensor_data(self, reading):
        """Send sensor data to the API"""
        try:
            response = requests.post(
                self.api_url,
                json=reading,
                timeout=5
            )
            
            if response.status_code == 200:
                result = response.json()
                return True, result
            else:
                return False, f"Error: {response.status_code}"
        
        except requests.exceptions.ConnectionError:
            return False, "Connection error - API server not running"
        except Exception as e:
            return False, str(e)
    
    def simulate_continuous(self, interval=2, duration=None):
        """
        Continuously simulate sensor data
        
        Args:
            interval: seconds between readings
            duration: total duration in seconds (None for infinite)
        """
        print("\n" + "="*60)
        print("Starting continuous sensor simulation...")
        print(f"Interval: {interval} seconds")
        print(f"Duration: {'Infinite' if duration is None else f'{duration} seconds'}")
        print("="*60 + "\n")
        
        start_time = time.time()
        reading_count = 0
        
        try:
            while True:
                # Check duration
                if duration and (time.time() - start_time) > duration:
                    break
                
                # Generate readings for all equipment
                for equipment_id in self.equipment_ids:
                    # 10% chance of simulating anomaly
                    simulate_failure = random.random() < 0.1
                    
                    # Generate reading
                    reading = self.generate_sensor_reading(equipment_id, simulate_failure)
                    
                    # Send to API
                    success, result = self.send_sensor_data(reading)
                    
                    # Print status
                    reading_count += 1
                    status_icon = "✓" if success else "✗"
                    
                    print(f"[{reading_count:4d}] {status_icon} {equipment_id}: "
                          f"T={reading['temperature']:.1f}°C, "
                          f"V={reading['vibration']:.2f}mm/s, "
                          f"P={reading['pressure']:.1f}psi, "
                          f"RPM={reading['rpm']:.0f}")
                    
                    if success and 'anomaly' in result and result['anomaly']['is_anomaly']:
                        print(f"       ⚠️  ANOMALY DETECTED: {result['anomaly']['message']}")
                    
                    if success and 'prediction' in result and result['prediction']:
                        pred = result['prediction']
                        if pred['status'] in ['critical', 'warning']:
                            print(f"       🚨 {pred['status'].upper()}: Health Score = {pred['health_score']}")
                
                # Wait before next reading
                time.sleep(interval)
        
        except KeyboardInterrupt:
            print("\n\nSimulation stopped by user")
        
        print(f"\nTotal readings sent: {reading_count}")
        print(f"Duration: {time.time() - start_time:.1f} seconds")
    
    def simulate_batch(self, count=10):
        """Simulate a batch of sensor readings"""
        print(f"\nSimulating {count} readings for each equipment...\n")
        
        results = []
        
        for i in range(count):
            for equipment_id in self.equipment_ids:
                reading = self.generate_sensor_reading(equipment_id)
                success, result = self.send_sensor_data(reading)
                
                results.append({
                    'equipment_id': equipment_id,
                    'reading': reading,
                    'success': success,
                    'result': result
                })
                
                print(f"[{i+1}/{count}] {equipment_id}: {'✓' if success else '✗'}")
            
            time.sleep(1)
        
        print(f"\nCompleted {len(results)} readings")
        return results


def main():
    """Main entry point for simulator"""
    import sys
    
    print("="*60)
    print("IoT Sensor Data Simulator")
    print("Predictive Maintenance System")
    print("="*60)
    
    # Create simulator
    simulator = SensorSimulator()
    
    # Check command line arguments
    if len(sys.argv) > 1:
        mode = sys.argv[1]
        
        if mode == 'batch':
            count = int(sys.argv[2]) if len(sys.argv) > 2 else 10
            simulator.simulate_batch(count)
        
        elif mode == 'continuous':
            interval = float(sys.argv[2]) if len(sys.argv) > 2 else 2
            duration = float(sys.argv[3]) if len(sys.argv) > 3 else None
            simulator.simulate_continuous(interval, duration)
        
        else:
            print(f"Unknown mode: {mode}")
            print("Usage: python sensor_simulator.py [batch|continuous] [options]")
    
    else:
        # Default: run continuous simulation
        print("\nNo mode specified. Running continuous simulation...")
        print("Press Ctrl+C to stop\n")
        try:
            simulator.simulate_continuous(interval=3)
        except KeyboardInterrupt:
            print("\n\nExiting...")


if __name__ == '__main__':
    main()
