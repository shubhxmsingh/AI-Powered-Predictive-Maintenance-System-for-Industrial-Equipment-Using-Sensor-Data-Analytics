/**
 * Configuration Settings
 * Centralized configuration for the dashboard
 */

const CONFIG = {
    // API Configuration
    API_BASE_URL: 'http://127.0.0.1:5000/api',
    
    // Endpoints
    ENDPOINTS: {
        HEALTH: '/health',
        SENSOR_DATA: '/sensor-data',
        PREDICT: '/predict',
        EQUIPMENT_STATUS: '/equipment/status',
        TRENDS: '/analytics/trends',
        ALERTS: '/alerts',
        TRAIN: '/train'
    },
    
    // Refresh Intervals (milliseconds)
    REFRESH_INTERVALS: {
        EQUIPMENT_STATUS: 30000,  // 30 seconds
        ALERTS: 30000,            // 30 seconds
        CHARTS: 30000             // 30 seconds
    },
    
    // Chart Configuration
    CHART_CONFIG: {
        MAX_DATA_POINTS: 50,
        ANIMATION_DURATION: 0,
        COLORS: {
            temperature: '#ef4444',
            vibration: '#3b82f6',
            pressure: '#10b981',
            rpm: '#f59e0b'
        }
    },
    
    // Status Thresholds
    THRESHOLDS: {
        HEALTH_SCORE: {
            HEALTHY: 70,
            CAUTION: 50,
            WARNING: 30
        },
        FAILURE_PROBABILITY: {
            CRITICAL: 0.8,
            WARNING: 0.6,
            CAUTION: 0.4
        }
    },
    
    // Default Equipment IDs
    DEFAULT_EQUIPMENT: [
        'PUMP_001',
        'MOTOR_001',
        'COMPRESSOR_001',
        'TURBINE_001'
    ],
    
    // Notification Settings
    NOTIFICATIONS: {
        ENABLED: true,
        SOUND: false,
        CRITICAL_ONLY: false
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
