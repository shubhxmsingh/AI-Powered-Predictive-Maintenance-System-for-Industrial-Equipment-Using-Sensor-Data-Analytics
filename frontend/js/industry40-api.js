/**
 * Industry 4.0 API Service
 * Handles communication with advanced Industry 4.0 endpoints
 */

class Industry40API {
    constructor(baseURL) {
        this.baseURL = baseURL;
    }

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
            console.error('Industry 4.0 API request failed:', error);
            return { success: false, error: error.message };
        }
    }

    // ============================================================================
    // DIGITAL TWIN ENDPOINTS
    // ============================================================================

    /**
     * Get digital twin state for specific equipment
     */
    async getDigitalTwinState(equipmentId) {
        return await this.request(`/api/industry40/digital-twin/state/${equipmentId}`);
    }

    /**
     * Sync digital twin with physical asset
     */
    async syncDigitalTwin(equipmentId, sensorData) {
        return await this.request('/api/industry40/digital-twin/sync', {
            method: 'POST',
            body: JSON.stringify({
                equipment_id: equipmentId,
                ...sensorData
            })
        });
    }

    /**
     * Simulate future state of equipment
     */
    async simulateDigitalTwin(equipmentId, hoursAhead = 24) {
        return await this.request(`/api/industry40/digital-twin/simulate/${equipmentId}?hours=${hoursAhead}`);
    }

    /**
     * Get plant-wide digital twin overview
     */
    async getPlantOverview() {
        return await this.request('/api/industry40/digital-twin/plant-overview');
    }

    // ============================================================================
    // RISK HEATMAP ENDPOINTS
    // ============================================================================

    /**
     * Get plant-wide risk heatmap
     */
    async getPlantRiskHeatmap() {
        return await this.request('/api/industry40/risk-heatmap/plant');
    }

    /**
     * Get high-risk hotspot zones
     */
    async getRiskHotspots(threshold = 0.6) {
        return await this.request(`/api/industry40/risk-heatmap/hotspots?threshold=${threshold}`);
    }

    // ============================================================================
    // COST SIMULATION ENDPOINTS
    // ============================================================================

    /**
     * Simulate maintenance strategy costs
     */
    async simulateCost(equipmentId) {
        return await this.request('/api/industry40/cost/simulate', {
            method: 'POST',
            body: JSON.stringify({ equipment_id: equipmentId })
        });
    }

    /**
     * Calculate downtime cost
     */
    async calculateDowntimeCost(downtimeHours, severity = 'unplanned') {
        return await this.request('/api/industry40/cost/downtime', {
            method: 'POST',
            body: JSON.stringify({
                downtime_hours: downtimeHours,
                severity: severity
            })
        });
    }

    // ============================================================================
    // HEALTH & RUL ENDPOINTS
    // ============================================================================

    /**
     * Get comprehensive health score
     */
    async getHealthScore(equipmentId) {
        return await this.request(`/api/industry40/health-score/${equipmentId}`);
    }

    /**
     * Get remaining useful life prediction
     */
    async getRUL(equipmentId) {
        return await this.request(`/api/industry40/rul/${equipmentId}`);
    }

    /**
     * Get list of critical equipment
     */
    async getCriticalEquipment(thresholdHours = 24) {
        return await this.request(`/api/industry40/critical-equipment?threshold=${thresholdHours}`);
    }

    // ============================================================================
    // DECISION SUPPORT
    // ============================================================================

    /**
     * Get comprehensive decision support analysis
     */
    async getDecisionSupport(equipmentId) {
        return await this.request(`/api/industry40/decision-support/${equipmentId}`);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Industry40API;
}
