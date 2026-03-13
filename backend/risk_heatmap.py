"""
Risk Heatmap Module - Industry 4.0 Plant-wide Risk Visualization
Provides spatial risk mapping across facility zones
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Optional
import json


class RiskHeatmapGenerator:
    """
    Generates plant-wide risk heatmaps for spatial risk visualization
    Inspired by Siemens MindSphere Plant Performance Insights
    """
    
    def __init__(self, plant_layout: Optional[Dict] = None):
        # Default plant layout (customizable)
        self.plant_layout = plant_layout or {
            'zones': [
                {'zone_id': 'ZONE_A', 'name': 'Assembly Line 1', 'grid_position': (0, 0), 'area_sqm': 500},
                {'zone_id': 'ZONE_B', 'name': 'Assembly Line 2', 'grid_position': (0, 1), 'area_sqm': 500},
                {'zone_id': 'ZONE_C', 'name': 'Quality Control', 'grid_position': (1, 0), 'area_sqm': 300},
                {'zone_id': 'ZONE_D', 'name': 'Packaging Station', 'grid_position': (1, 1), 'area_sqm': 300},
                {'zone_id': 'ZONE_E', 'name': 'Warehouse', 'grid_position': (2, 0), 'area_sqm': 1000},
                {'zone_id': 'ZONE_F', 'name': 'Maintenance Bay', 'grid_position': (2, 1), 'area_sqm': 400}
            ],
            'equipment_zones': {}  # Maps equipment_id to zone_id
        }
        
        self.risk_thresholds = {
            'low': (0, 0.3),
            'medium': (0.3, 0.6),
            'high': (0.6, 0.8),
            'critical': (0.8, 1.0)
        }
        
        self.color_scheme = {
            'low': '#4CAF50',      # Green
            'medium': '#FFC107',   # Yellow
            'high': '#FF9800',     # Orange
            'critical': '#F44336'  # Red
        }
    
    def assign_equipment_to_zone(self, equipment_id: str, zone_id: str) -> None:
        """Assign equipment to a physical zone"""
        self.plant_layout['equipment_zones'][equipment_id] = zone_id
    
    def calculate_zone_risk(self, equipment_risks: Dict[str, float]) -> Dict:
        """Calculate aggregated risk for each zone"""
        zone_risks = {}
        
        for zone in self.plant_layout['zones']:
            zone_id = zone['zone_id']
            
            # Find all equipment in this zone
            zone_equipment = [
                eq_id for eq_id, z_id in self.plant_layout['equipment_zones'].items()
                if z_id == zone_id
            ]
            
            if not zone_equipment:
                zone_risks[zone_id] = {
                    'zone_name': zone['name'],
                    'risk_score': 0.0,
                    'risk_level': 'low',
                    'equipment_count': 0,
                    'grid_position': zone['grid_position'],
                    'area_sqm': zone['area_sqm']
                }
                continue
            
            # Calculate zone risk (weighted average)
            risk_scores = [equipment_risks.get(eq_id, 0.0) for eq_id in zone_equipment]
            avg_risk = np.mean(risk_scores)
            max_risk = np.max(risk_scores)
            
            # Zone risk is weighted between average and max (critical equipment)
            zone_risk = (avg_risk * 0.6) + (max_risk * 0.4)
            
            zone_risks[zone_id] = {
                'zone_name': zone['name'],
                'risk_score': round(zone_risk, 3),
                'risk_level': self._classify_risk(zone_risk),
                'color': self.color_scheme[self._classify_risk(zone_risk)],
                'equipment_count': len(zone_equipment),
                'equipment_list': zone_equipment,
                'avg_equipment_risk': round(avg_risk, 3),
                'max_equipment_risk': round(max_risk, 3),
                'grid_position': zone['grid_position'],
                'area_sqm': zone['area_sqm']
            }
        
        return zone_risks
    
    def _classify_risk(self, risk_score: float) -> str:
        """Classify risk score into level"""
        for level, (low, high) in self.risk_thresholds.items():
            if low <= risk_score < high:
                return level
        return 'critical' if risk_score >= 0.8 else 'low'
    
    def generate_heatmap_matrix(self, zone_risks: Dict) -> np.ndarray:
        """Generate 2D risk matrix for heatmap visualization"""
        # Determine grid size
        positions = [zone['grid_position'] for zone in self.plant_layout['zones']]
        max_row = max(pos[0] for pos in positions) + 1
        max_col = max(pos[1] for pos in positions) + 1
        
        # Initialize matrix with zeros
        heatmap = np.zeros((max_row, max_col))
        
        # Fill matrix with risk scores
        for zone in self.plant_layout['zones']:
            zone_id = zone['zone_id']
            row, col = zone['grid_position']
            risk_data = zone_risks.get(zone_id, {})
            heatmap[row, col] = risk_data.get('risk_score', 0.0)
        
        return heatmap
    
    def get_plant_risk_summary(self, zone_risks: Dict) -> Dict:
        """Get plant-wide risk summary"""
        if not zone_risks:
            return {}
        
        risk_scores = [z['risk_score'] for z in zone_risks.values()]
        risk_levels = [z['risk_level'] for z in zone_risks.values()]
        
        # Count zones by risk level
        level_counts = {
            'critical': sum(1 for level in risk_levels if level == 'critical'),
            'high': sum(1 for level in risk_levels if level == 'high'),
            'medium': sum(1 for level in risk_levels if level == 'medium'),
            'low': sum(1 for level in risk_levels if level == 'low')
        }
        
        # Overall plant risk score
        plant_risk_score = np.mean(risk_scores)
        
        return {
            'plant_risk_score': round(plant_risk_score, 3),
            'plant_risk_level': self._classify_risk(plant_risk_score),
            'total_zones': len(zone_risks),
            'critical_zones': level_counts['critical'],
            'high_risk_zones': level_counts['high'],
            'medium_risk_zones': level_counts['medium'],
            'low_risk_zones': level_counts['low'],
            'max_zone_risk': round(max(risk_scores), 3) if risk_scores else 0,
            'min_zone_risk': round(min(risk_scores), 3) if risk_scores else 0,
            'timestamp': datetime.now().isoformat()
        }
    
    def get_hotspot_zones(self, zone_risks: Dict, threshold: float = 0.6) -> List[Dict]:
        """Identify high-risk hotspot zones"""
        hotspots = []
        
        for zone_id, risk_data in zone_risks.items():
            if risk_data['risk_score'] >= threshold:
                hotspots.append({
                    'zone_id': zone_id,
                    'zone_name': risk_data['zone_name'],
                    'risk_score': risk_data['risk_score'],
                    'risk_level': risk_data['risk_level'],
                    'equipment_count': risk_data['equipment_count'],
                    'equipment_list': risk_data['equipment_list'],
                    'grid_position': risk_data['grid_position'],
                    'recommended_action': self._generate_zone_recommendation(risk_data)
                })
        
        # Sort by risk score descending
        hotspots.sort(key=lambda x: x['risk_score'], reverse=True)
        
        return hotspots
    
    def _generate_zone_recommendation(self, risk_data: Dict) -> str:
        """Generate recommendation for high-risk zone"""
        level = risk_data['risk_level']
        equipment_count = risk_data['equipment_count']
        
        if level == 'critical':
            return f"URGENT: Immediate inspection required. {equipment_count} equipment units at critical risk. Consider production shutdown for maintenance."
        elif level == 'high':
            return f"High priority: Schedule maintenance for {equipment_count} equipment units within 24 hours."
        elif level == 'medium':
            return f"Monitor closely: {equipment_count} equipment units showing elevated risk. Plan preventive maintenance."
        else:
            return "Normal operation. Maintain regular monitoring schedule."
    
    def calculate_risk_propagation(self, zone_risks: Dict) -> Dict:
        """Calculate risk propagation between adjacent zones"""
        propagation_map = {}
        
        for zone in self.plant_layout['zones']:
            zone_id = zone['zone_id']
            pos = zone['grid_position']
            risk_score = zone_risks.get(zone_id, {}).get('risk_score', 0)
            
            # Find adjacent zones (4-directional)
            adjacent_positions = [
                (pos[0] - 1, pos[1]),  # Up
                (pos[0] + 1, pos[1]),  # Down
                (pos[0], pos[1] - 1),  # Left
                (pos[0], pos[1] + 1)   # Right
            ]
            
            adjacent_risks = []
            for adj_pos in adjacent_positions:
                for adj_zone in self.plant_layout['zones']:
                    if adj_zone['grid_position'] == adj_pos:
                        adj_zone_id = adj_zone['zone_id']
                        adj_risk = zone_risks.get(adj_zone_id, {}).get('risk_score', 0)
                        adjacent_risks.append(adj_risk)
            
            # Calculate propagation influence
            if adjacent_risks:
                avg_adjacent_risk = np.mean(adjacent_risks)
                propagation_factor = (risk_score + avg_adjacent_risk) / 2
            else:
                propagation_factor = risk_score
            
            propagation_map[zone_id] = {
                'zone_name': zone['name'],
                'direct_risk': round(risk_score, 3),
                'adjacent_avg_risk': round(avg_adjacent_risk, 3) if adjacent_risks else 0,
                'propagation_risk': round(propagation_factor, 3),
                'adjacent_zone_count': len(adjacent_risks)
            }
        
        return propagation_map
    
    def export_for_visualization(self, zone_risks: Dict) -> Dict:
        """Export data in format suitable for frontend visualization"""
        heatmap_matrix = self.generate_heatmap_matrix(zone_risks)
        plant_summary = self.get_plant_risk_summary(zone_risks)
        hotspots = self.get_hotspot_zones(zone_risks)
        propagation = self.calculate_risk_propagation(zone_risks)
        
        return {
            'plant_summary': plant_summary,
            'zone_details': zone_risks,
            'heatmap_matrix': heatmap_matrix.tolist(),
            'hotspot_zones': hotspots,
            'risk_propagation': propagation,
            'color_scheme': self.color_scheme,
            'plant_layout': self.plant_layout,
            'timestamp': datetime.now().isoformat()
        }


class ZonePerformanceTracker:
    """Track performance metrics per zone"""
    
    def __init__(self):
        self.zone_history = {}
    
    def record_zone_risk(self, zone_id: str, risk_score: float, timestamp: Optional[datetime] = None) -> None:
        """Record historical risk data for zone"""
        if zone_id not in self.zone_history:
            self.zone_history[zone_id] = []
        
        self.zone_history[zone_id].append({
            'timestamp': (timestamp or datetime.now()).isoformat(),
            'risk_score': risk_score
        })
    
    def get_zone_trend(self, zone_id: str, hours: int = 24) -> Dict:
        """Get risk trend for specific zone"""
        if zone_id not in self.zone_history:
            return {}
        
        history = self.zone_history[zone_id]
        if not history:
            return {}
        
        # Filter recent data
        cutoff_time = datetime.now() - timedelta(hours=hours)
        recent_data = [
            entry for entry in history
            if datetime.fromisoformat(entry['timestamp']) >= cutoff_time
        ]
        
        if not recent_data:
            return {}
        
        risk_scores = [entry['risk_score'] for entry in recent_data]
        
        # Calculate trend
        if len(risk_scores) >= 2:
            trend_slope = (risk_scores[-1] - risk_scores[0]) / len(risk_scores)
            trend_direction = 'increasing' if trend_slope > 0.01 else 'decreasing' if trend_slope < -0.01 else 'stable'
        else:
            trend_slope = 0
            trend_direction = 'stable'
        
        return {
            'zone_id': zone_id,
            'data_points': len(recent_data),
            'current_risk': round(risk_scores[-1], 3),
            'avg_risk': round(np.mean(risk_scores), 3),
            'max_risk': round(np.max(risk_scores), 3),
            'min_risk': round(np.min(risk_scores), 3),
            'trend_direction': trend_direction,
            'trend_slope': round(trend_slope, 4),
            'time_window_hours': hours
        }
