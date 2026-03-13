/**
 * API Communication Module
 * Handles all API requests to the backend
 */

class APIService {
    constructor(baseURL) {
        this.baseURL = baseURL;
        this.cache = new Map();
        this.cacheTimeout = 5000; // 5 seconds
    }

    /**
     * Generic fetch wrapper with error handling
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return { success: true, data };
        } catch (error) {
            console.error('API request failed:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Check API health
     */
    async checkHealth() {
        return await this.request(CONFIG.ENDPOINTS.HEALTH);
    }

    /**
     * Get equipment status
     */
    async getEquipmentStatus(equipmentId = null) {
        const cacheKey = `equipment_status_${equipmentId || 'all'}`;
        
        // Check cache
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return { success: true, data: cached.data };
            }
        }

        const params = equipmentId ? `?equipment_id=${equipmentId}` : '';
        const result = await this.request(`${CONFIG.ENDPOINTS.EQUIPMENT_STATUS}${params}`);
        
        // Cache result
        if (result.success) {
            this.cache.set(cacheKey, {
                data: result.data,
                timestamp: Date.now()
            });
        }
        
        return result;
    }

    /**
     * Get analytics trends
     */
    async getTrends(equipmentId = null, hours = 24) {
        let params = `?hours=${hours}`;
        if (equipmentId) {
            params += `&equipment_id=${equipmentId}`;
        }
        
        return await this.request(`${CONFIG.ENDPOINTS.TRENDS}${params}`);
    }

    /**
     * Get alerts
     */
    async getAlerts() {
        return await this.request(CONFIG.ENDPOINTS.ALERTS);
    }

    /**
     * Predict maintenance
     */
    async predictMaintenance(equipmentId) {
        return await this.request(CONFIG.ENDPOINTS.PREDICT, {
            method: 'POST',
            body: JSON.stringify({ equipment_id: equipmentId })
        });
    }

    /**
     * Send sensor data
     */
    async sendSensorData(sensorData) {
        return await this.request(CONFIG.ENDPOINTS.SENSOR_DATA, {
            method: 'POST',
            body: JSON.stringify(sensorData)
        });
    }

    /**
     * Train model
     */
    async trainModel(dataPath) {
        return await this.request(CONFIG.ENDPOINTS.TRAIN, {
            method: 'POST',
            body: JSON.stringify({ data_path: dataPath })
        });
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }
}

// Initialize API service
const apiService = new APIService(CONFIG.API_BASE_URL);
