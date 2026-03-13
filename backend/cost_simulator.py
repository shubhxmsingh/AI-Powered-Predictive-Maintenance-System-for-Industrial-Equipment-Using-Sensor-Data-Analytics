"""
Downtime Cost Simulator - Industry 4.0 Economic Decision Support
Calculates financial impact of maintenance decisions
"""

import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import json


class CostSimulator:
    """
    Simulates financial impact of maintenance strategies
    Supports cost-benefit analysis for maintenance decisions
    """
    
    def __init__(self, plant_config: Optional[Dict] = None):
        # Default cost parameters (customizable per plant)
        self.config = plant_config or {
            'production_rate_per_hour': 1000,  # units/hour
            'revenue_per_unit': 50,  # currency
            'downtime_cost_per_hour': 50000,  # currency/hour
            'preventive_maintenance_cost': 5000,  # currency
            'corrective_maintenance_cost': 25000,  # currency
            'emergency_repair_cost': 50000,  # currency
            'labor_cost_per_hour': 150,  # currency/hour
            'spare_parts_cost_multiplier': 1.5,
            'lost_opportunity_multiplier': 2.0,
            'quality_degradation_cost': 10000,  # currency per incident
            'safety_incident_cost': 100000,  # currency per incident
            'currency': 'USD'
        }
        
        self.simulation_history = []
    
    def calculate_downtime_cost(self, downtime_hours: float, severity: str = "planned") -> Dict:
        """Calculate total cost of downtime"""
        base_cost = self.config['downtime_cost_per_hour'] * downtime_hours
        
        # Production loss
        lost_production = self.config['production_rate_per_hour'] * downtime_hours
        lost_revenue = lost_production * self.config['revenue_per_unit']
        
        # Severity multipliers
        severity_multipliers = {
            'planned': 1.0,
            'unplanned': 1.5,
            'emergency': 2.5,
            'catastrophic': 5.0
        }
        multiplier = severity_multipliers.get(severity, 1.0)
        
        # Total impact
        total_cost = (base_cost + lost_revenue) * multiplier
        
        return {
            'downtime_hours': round(downtime_hours, 2),
            'severity': severity,
            'base_downtime_cost': round(base_cost, 2),
            'lost_production_units': round(lost_production, 2),
            'lost_revenue': round(lost_revenue, 2),
            'severity_multiplier': multiplier,
            'total_downtime_cost': round(total_cost, 2),
            'currency': self.config['currency']
        }
    
    def calculate_maintenance_cost(self, maintenance_type: str, duration_hours: float = 4) -> Dict:
        """Calculate cost of different maintenance strategies"""
        base_costs = {
            'preventive': self.config['preventive_maintenance_cost'],
            'corrective': self.config['corrective_maintenance_cost'],
            'emergency': self.config['emergency_repair_cost']
        }
        
        base_cost = base_costs.get(maintenance_type, self.config['preventive_maintenance_cost'])
        labor_cost = self.config['labor_cost_per_hour'] * duration_hours
        parts_cost = base_cost * (self.config['spare_parts_cost_multiplier'] - 1)
        
        # Downtime during maintenance
        downtime_severity = 'planned' if maintenance_type == 'preventive' else 'unplanned'
        downtime_cost = self.calculate_downtime_cost(duration_hours, downtime_severity)
        
        total_cost = base_cost + labor_cost + parts_cost + downtime_cost['total_downtime_cost']
        
        return {
            'maintenance_type': maintenance_type,
            'base_cost': round(base_cost, 2),
            'labor_cost': round(labor_cost, 2),
            'parts_cost': round(parts_cost, 2),
            'downtime_cost': round(downtime_cost['total_downtime_cost'], 2),
            'total_maintenance_cost': round(total_cost, 2),
            'duration_hours': duration_hours,
            'currency': self.config['currency']
        }
    
    def simulate_failure_cost(self, failure_probability: float, rul_hours: Optional[float] = None) -> Dict:
        """Simulate cost of equipment failure"""
        if rul_hours is None or rul_hours <= 0:
            estimated_downtime = np.random.uniform(24, 72)  # Emergency case
        else:
            # Downtime inversely related to RUL
            estimated_downtime = max(4, min(48, 24 * (1 / max(rul_hours, 1))))
        
        # Emergency repair costs
        repair_cost = self.calculate_maintenance_cost('emergency', estimated_downtime)
        
        # Additional costs for failures
        quality_issues = failure_probability * self.config['quality_degradation_cost']
        safety_risk = (failure_probability ** 2) * self.config['safety_incident_cost']
        
        # Opportunity cost (lost contracts, reputation)
        opportunity_cost = repair_cost['total_maintenance_cost'] * self.config['lost_opportunity_multiplier']
        
        total_failure_cost = (
            repair_cost['total_maintenance_cost'] + 
            quality_issues + 
            safety_risk + 
            opportunity_cost
        )
        
        return {
            'failure_probability': round(failure_probability, 3),
            'rul_hours': round(rul_hours, 2) if rul_hours else None,
            'estimated_downtime_hours': round(estimated_downtime, 2),
            'repair_cost': round(repair_cost['total_maintenance_cost'], 2),
            'quality_degradation_cost': round(quality_issues, 2),
            'safety_risk_cost': round(safety_risk, 2),
            'opportunity_cost': round(opportunity_cost, 2),
            'total_failure_cost': round(total_failure_cost, 2),
            'currency': self.config['currency']
        }
    
    def compare_strategies(self, failure_probability: float, rul_hours: Optional[float] = None) -> Dict:
        """Compare cost-benefit of different maintenance strategies"""
        
        # Strategy 1: Do nothing (wait for failure)
        failure_cost = self.simulate_failure_cost(failure_probability, rul_hours)
        expected_failure_cost = failure_cost['total_failure_cost'] * failure_probability
        
        # Strategy 2: Preventive maintenance now
        preventive_cost = self.calculate_maintenance_cost('preventive', duration_hours=4)
        
        # Strategy 3: Schedule corrective maintenance
        corrective_cost = self.calculate_maintenance_cost('corrective', duration_hours=8)
        
        # Calculate expected values
        strategies = {
            'do_nothing': {
                'strategy': 'Do Nothing - Wait for Failure',
                'immediate_cost': 0,
                'expected_cost': round(expected_failure_cost, 2),
                'risk_level': 'high' if failure_probability > 0.7 else 'medium' if failure_probability > 0.4 else 'low',
                'recommendation_score': 0
            },
            'preventive_maintenance': {
                'strategy': 'Preventive Maintenance Now',
                'immediate_cost': round(preventive_cost['total_maintenance_cost'], 2),
                'expected_cost': round(preventive_cost['total_maintenance_cost'], 2),
                'risk_level': 'low',
                'recommendation_score': 0
            },
            'scheduled_maintenance': {
                'strategy': 'Schedule Corrective Maintenance',
                'immediate_cost': 0,
                'expected_cost': round(corrective_cost['total_maintenance_cost'] + expected_failure_cost * 0.3, 2),
                'risk_level': 'medium',
                'recommendation_score': 0
            }
        }
        
        # Calculate recommendation scores (lower cost = higher score)
        costs = [s['expected_cost'] for s in strategies.values()]
        max_cost = max(costs)
        
        for strategy in strategies.values():
            strategy['recommendation_score'] = round(100 * (1 - strategy['expected_cost'] / max_cost), 2)
        
        # Determine optimal strategy
        optimal = min(strategies.items(), key=lambda x: x[1]['expected_cost'])
        
        return {
            'strategies': strategies,
            'optimal_strategy': optimal[0],
            'cost_savings': round(
                strategies['do_nothing']['expected_cost'] - optimal[1]['expected_cost'], 
                2
            ),
            'recommendation': self._generate_recommendation(
                failure_probability, 
                rul_hours, 
                optimal[0]
            ),
            'currency': self.config['currency'],
            'timestamp': datetime.now().isoformat()
        }
    
    def _generate_recommendation(self, failure_prob: float, rul_hours: Optional[float], strategy: str) -> str:
        """Generate human-readable recommendation"""
        if strategy == 'preventive_maintenance':
            if failure_prob > 0.8:
                return f"URGENT: Failure probability is {failure_prob:.1%}. Immediate preventive maintenance recommended to avoid costly failure."
            elif failure_prob > 0.5:
                return f"High risk detected ({failure_prob:.1%}). Schedule preventive maintenance within 24 hours."
            else:
                return f"Moderate risk ({failure_prob:.1%}). Preventive maintenance recommended during next maintenance window."
        
        elif strategy == 'scheduled_maintenance':
            rul_text = f" RUL: {rul_hours:.1f} hours." if rul_hours else ""
            return f"Schedule corrective maintenance within 48-72 hours.{rul_text} Risk is manageable with proper planning."
        
        else:  # do_nothing
            return f"Risk is low ({failure_prob:.1%}). Continue monitoring. No immediate action required."
    
    def calculate_roi(self, investment_cost: float, annual_savings: float, years: int = 5) -> Dict:
        """Calculate ROI for predictive maintenance system"""
        total_savings = annual_savings * years
        net_benefit = total_savings - investment_cost
        roi_percentage = (net_benefit / investment_cost) * 100 if investment_cost > 0 else 0
        payback_period = investment_cost / annual_savings if annual_savings > 0 else float('inf')
        
        return {
            'investment_cost': round(investment_cost, 2),
            'annual_savings': round(annual_savings, 2),
            'analysis_period_years': years,
            'total_savings': round(total_savings, 2),
            'net_benefit': round(net_benefit, 2),
            'roi_percentage': round(roi_percentage, 2),
            'payback_period_years': round(payback_period, 2),
            'currency': self.config['currency']
        }


class PlantEconomicsTracker:
    """Track plant-wide economics and KPIs"""
    
    def __init__(self):
        self.total_downtime_hours = 0.0
        self.total_maintenance_cost = 0.0
        self.prevented_failures = 0
        self.total_cost_savings = 0.0
        self.events = []
    
    def record_event(self, event_type: str, cost: float, details: Dict) -> None:
        """Record economic event"""
        self.events.append({
            'timestamp': datetime.now().isoformat(),
            'event_type': event_type,
            'cost': cost,
            'details': details
        })
        
        if event_type == 'downtime':
            self.total_downtime_hours += details.get('hours', 0)
        elif event_type == 'maintenance':
            self.total_maintenance_cost += cost
        elif event_type == 'prevented_failure':
            self.prevented_failures += 1
            self.total_cost_savings += cost
    
    def get_economic_summary(self) -> Dict:
        """Get economic performance summary"""
        return {
            'total_downtime_hours': round(self.total_downtime_hours, 2),
            'total_maintenance_cost': round(self.total_maintenance_cost, 2),
            'prevented_failures': self.prevented_failures,
            'total_cost_savings': round(self.total_cost_savings, 2),
            'total_events': len(self.events),
            'net_economic_impact': round(self.total_cost_savings - self.total_maintenance_cost, 2)
        }
