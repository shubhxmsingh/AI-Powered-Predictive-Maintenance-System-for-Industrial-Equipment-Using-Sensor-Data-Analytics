/**
 * Digital Twin Visualization Module
 * Handles 2D/3D visualization of equipment digital twins
 */

class DigitalTwinVisualization {
    constructor(api) {
        this.api = api;
        this.selectedEquipment = null;
        this.updateInterval = null;
        this.simulationData = null;
    }

    /**
     * Initialize digital twin dashboard
     */
    async init() {
        this.setupEventListeners();
        await this.loadPlantOverview();
        this.startAutoUpdate();
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Equipment selection
        const equipmentSelects = document.querySelectorAll('.twin-equipment-select');
        equipmentSelects.forEach(select => {
            select.addEventListener('change', (e) => {
                this.selectedEquipment = e.target.value;
                this.loadEquipmentTwin(this.selectedEquipment);
            });
        });

        // Simulation controls
        const simulateBtn = document.getElementById('simulateFutureBtn');
        if (simulateBtn) {
            simulateBtn.addEventListener('click', () => {
                const hours = document.getElementById('simulationHours').value || 24;
                this.simulateFutureState(this.selectedEquipment, hours);
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshTwinBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadPlantOverview();
                if (this.selectedEquipment) {
                    this.loadEquipmentTwin(this.selectedEquipment);
                }
            });
        }
    }

    /**
     * Load plant-wide overview
     */
    async loadPlantOverview() {
        const result = await this.api.getPlantOverview();
        
        if (result.success) {
            const overview = result.data.plant_overview;
            const twins = result.data.all_twins;
            
            this.updateOverviewCards(overview);
            this.renderTwinsList(twins);
            this.updatePlantHealthChart(overview);
        } else {
            this.showError('Failed to load plant overview');
        }
    }

    /**
     * Update overview KPI cards
     */
    updateOverviewCards(overview) {
        document.getElementById('totalEquipmentCount').textContent = overview.total_equipment || 0;
        document.getElementById('avgHealthIndex').textContent = overview.avg_health_index?.toFixed(1) || 'N/A';
        document.getElementById('criticalUnits').textContent = overview.critical_units || 0;
        document.getElementById('warningUnits').textContent = overview.warning_units || 0;
        document.getElementById('runningUnits').textContent = overview.running_units || 0;
        
        // Update health indicator
        const avgHealth = overview.avg_health_index || 0;
        const healthIndicator = document.getElementById('plantHealthIndicator');
        if (healthIndicator) {
            healthIndicator.className = 'health-indicator ' + this.getHealthClass(avgHealth);
        }
    }

    /**
     * Render list of digital twins
     */
    renderTwinsList(twins) {
        const container = document.getElementById('twinsList');
        if (!container) return;

        container.innerHTML = twins.map(twin => `
            <div class="twin-card" data-equipment="${twin.equipment_id}" onclick="digitalTwin.selectTwin('${twin.equipment_id}')">
                <div class="twin-card-header">
                    <h4>${twin.equipment_id}</h4>
                    <span class="twin-status ${this.getStatusClass(twin.operational_state)}">
                        ${twin.operational_state}
                    </span>
                </div>
                <div class="twin-card-body">
                    <div class="twin-metric">
                        <span class="metric-label">Health Index</span>
                        <div class="metric-value-wrapper">
                            <span class="metric-value">${twin.health_index?.toFixed(1) || 'N/A'}</span>
                            <div class="health-bar">
                                <div class="health-bar-fill ${this.getHealthClass(twin.health_index)}" 
                                     style="width: ${twin.health_index || 0}%"></div>
                            </div>
                        </div>
                    </div>
                    <div class="twin-metric">
                        <span class="metric-label">Degradation Rate</span>
                        <span class="metric-value">${(twin.degradation_rate * 100)?.toFixed(2) || 0}%</span>
                    </div>
                    <div class="twin-metric">
                        <span class="metric-label">Operating Hours</span>
                        <span class="metric-value">${twin.operating_hours?.toFixed(1) || 0} h</span>
                    </div>
                    <div class="twin-metric">
                        <span class="metric-label">RUL</span>
                        <span class="metric-value ${twin.rul_hours && twin.rul_hours < 24 ? 'critical-text' : ''}">
                            ${twin.rul_hours?.toFixed(0) || 'N/A'} hours
                        </span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    /**
     * Load specific equipment digital twin
     */
    async loadEquipmentTwin(equipmentId) {
        this.selectedEquipment = equipmentId;
        
        const result = await this.api.getDigitalTwinState(equipmentId);
        
        if (result.success) {
            const twin = result.data.digital_twin;
            this.renderTwinDetails(twin);
            this.renderSensorState(twin.sensor_state);
            this.renderTwinVisualization(twin);
        } else {
            this.showError('Failed to load digital twin');
        }
    }

    /**
     * Render detailed twin information
     */
    renderTwinDetails(twin) {
        const container = document.getElementById('twinDetails');
        if (!container) return;

        container.innerHTML = `
            <div class="twin-details-header">
                <h3>${twin.equipment_id}</h3>
                <span class="twin-status-badge ${this.getStatusClass(twin.operational_state)}">
                    ${twin.operational_state}
                </span>
            </div>
            
            <div class="twin-details-grid">
                <div class="detail-card">
                    <div class="detail-icon health">
                        <i class="fas fa-heart-pulse"></i>
                    </div>
                    <div class="detail-content">
                        <span class="detail-label">Health Index</span>
                        <span class="detail-value">${twin.health_index?.toFixed(1) || 'N/A'}</span>
                        <div class="detail-bar">
                            <div class="detail-bar-fill ${this.getHealthClass(twin.health_index)}" 
                                 style="width: ${twin.health_index || 0}%"></div>
                        </div>
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-icon warning">
                        <i class="fas fa-chart-line-down"></i>
                    </div>
                    <div class="detail-content">
                        <span class="detail-label">Degradation Rate</span>
                        <span class="detail-value">${(twin.degradation_rate * 100)?.toFixed(3) || 0}%</span>
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-icon info">
                        <i class="fas fa-clock"></i>
                    </div>
                    <div class="detail-content">
                        <span class="detail-label">Operating Hours</span>
                        <span class="detail-value">${twin.operating_hours?.toFixed(1) || 0} h</span>
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-icon ${twin.rul_hours && twin.rul_hours < 24 ? 'critical' : 'success'}">
                        <i class="fas fa-hourglass-half"></i>
                    </div>
                    <div class="detail-content">
                        <span class="detail-label">Remaining Useful Life</span>
                        <span class="detail-value">${twin.rul_hours?.toFixed(0) || 'N/A'} hours</span>
                        ${twin.predicted_failure_time ? 
                            `<span class="detail-subtext">Expected: ${new Date(twin.predicted_failure_time).toLocaleString()}</span>` 
                            : ''}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-icon warning">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <div class="detail-content">
                        <span class="detail-label">Anomaly Score</span>
                        <span class="detail-value">${(twin.anomaly_score * 100)?.toFixed(1) || 0}%</span>
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-icon success">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div class="detail-content">
                        <span class="detail-label">Confidence Level</span>
                        <span class="detail-value">${(twin.confidence_level * 100)?.toFixed(0) || 0}%</span>
                    </div>
                </div>
            </div>

            <div class="twin-timestamp">
                <i class="fas fa-sync-alt"></i>
                Last sync: ${twin.last_sync ? new Date(twin.last_sync).toLocaleString() : 'Never'}
            </div>
        `;
    }

    /**
     * Render sensor state visualization
     */
    renderSensorState(sensorState) {
        const container = document.getElementById('sensorStateViz');
        if (!container || !sensorState) return;

        container.innerHTML = `
            <div class="sensor-grid">
                <div class="sensor-card temperature">
                    <div class="sensor-icon">
                        <i class="fas fa-temperature-high"></i>
                    </div>
                    <div class="sensor-info">
                        <span class="sensor-label">Temperature</span>
                        <span class="sensor-value">${sensorState.temperature?.toFixed(1) || 'N/A'}°C</span>
                    </div>
                </div>

                <div class="sensor-card vibration">
                    <div class="sensor-icon">
                        <i class="fas fa-wave-square"></i>
                    </div>
                    <div class="sensor-info">
                        <span class="sensor-label">Vibration</span>
                        <span class="sensor-value">${sensorState.vibration?.toFixed(2) || 'N/A'} mm/s</span>
                    </div>
                </div>

                <div class="sensor-card pressure">
                    <div class="sensor-icon">
                        <i class="fas fa-gauge-high"></i>
                    </div>
                    <div class="sensor-info">
                        <span class="sensor-label">Pressure</span>
                        <span class="sensor-value">${sensorState.pressure?.toFixed(0) || 'N/A'} PSI</span>
                    </div>
                </div>

                <div class="sensor-card rpm">
                    <div class="sensor-icon">
                        <i class="fas fa-rotate"></i>
                    </div>
                    <div class="sensor-info">
                        <span class="sensor-label">RPM</span>
                        <span class="sensor-value">${sensorState.rpm?.toFixed(0) || 'N/A'}</span>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Render 2D digital twin visualization
     */
    renderTwinVisualization(twin) {
        const canvas = document.getElementById('twinCanvas2D');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Draw equipment representation
        this.draw2DEquipment(ctx, width, height, twin);
    }

    /**
     * Draw 2D equipment representation
     */
    draw2DEquipment(ctx, width, height, twin) {
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 3;

        // Health color
        const healthColor = this.getHealthColorRGB(twin.health_index);

        // Draw outer ring (health indicator)
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = healthColor;
        ctx.lineWidth = 20;
        ctx.stroke();

        // Draw equipment body
        ctx.fillStyle = '#1a1f2e';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius - 15, 0, 2 * Math.PI);
        ctx.fill();

        // Draw equipment icon
        ctx.fillStyle = '#ffffff';
        ctx.font = `${radius / 2}px Font Awesome 6 Free`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('\uf013', centerX, centerY); // Gear icon

        // Draw sensor indicators
        const sensors = [
            { label: 'T', value: twin.sensor_state?.temperature, angle: 0, color: '#ff6b35' },
            { label: 'V', value: twin.sensor_state?.vibration, angle: Math.PI / 2, color: '#f7931e' },
            { label: 'P', value: twin.sensor_state?.pressure, angle: Math.PI, color: '#4ecdc4' },
            { label: 'R', value: twin.sensor_state?.rpm, angle: 3 * Math.PI / 2, color: '#95e1d3' }
        ];

        sensors.forEach(sensor => {
            const x = centerX + Math.cos(sensor.angle) * (radius + 40);
            const y = centerY + Math.sin(sensor.angle) * (radius + 40);

            // Draw sensor node
            ctx.beginPath();
            ctx.arc(x, y, 15, 0, 2 * Math.PI);
            ctx.fillStyle = sensor.color;
            ctx.fill();

            // Draw sensor label
            ctx.fillStyle = '#ffffff';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(sensor.label, x, y + 30);
        });

        // Draw center text
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Arial';
        ctx.fillText(twin.equipment_id, centerX, centerY + radius + 30);
        ctx.fillText(`Health: ${twin.health_index?.toFixed(0) || 'N/A'}%`, centerX, centerY + radius + 50);
    }

    /**
     * Simulate future state
     */
    async simulateFutureState(equipmentId, hoursAhead) {
        if (!equipmentId) {
            this.showError('Please select equipment first');
            return;
        }

        const result = await this.api.simulateDigitalTwin(equipmentId, hoursAhead);
        
        if (result.success) {
            this.simulationData = result.data.simulation;
            this.renderSimulationResults(this.simulationData);
        } else {
            this.showError('Failed to run simulation');
        }
    }

    /**
     * Render simulation results
     */
    renderSimulationResults(simulation) {
        const container = document.getElementById('simulationResults');
        if (!container) return;

        container.innerHTML = `
            <div class="simulation-header">
                <h4><i class="fas fa-forward"></i> Future State Prediction</h4>
                <span class="simulation-time">${simulation.simulation_time ? new Date(simulation.simulation_time).toLocaleString() : 'N/A'}</span>
            </div>
            <div class="simulation-metrics">
                <div class="sim-metric">
                    <span class="sim-label">Predicted Health</span>
                    <span class="sim-value ${this.getHealthClass(simulation.predicted_health)}">
                        ${simulation.predicted_health?.toFixed(1) || 'N/A'}%
                    </span>
                </div>
                <div class="sim-metric">
                    <span class="sim-label">Confidence</span>
                    <span class="sim-value">${(simulation.confidence * 100)?.toFixed(0) || 'N/A'}%</span>
                </div>
            </div>
            ${simulation.predicted_sensors ? `
                <div class="sim-sensors">
                    <h5>Predicted Sensor Values</h5>
                    <div class="sim-sensor-grid">
                        <div class="sim-sensor">
                            <span>Temperature:</span>
                            <span>${simulation.predicted_sensors.temperature?.toFixed(1) || 'N/A'}°C</span>
                        </div>
                        <div class="sim-sensor">
                            <span>Vibration:</span>
                            <span>${simulation.predicted_sensors.vibration?.toFixed(2) || 'N/A'} mm/s</span>
                        </div>
                        <div class="sim-sensor">
                            <span>Pressure:</span>
                            <span>${simulation.predicted_sensors.pressure?.toFixed(0) || 'N/A'} PSI</span>
                        </div>
                        <div class="sim-sensor">
                            <span>RPM:</span>
                            <span>${simulation.predicted_sensors.rpm?.toFixed(0) || 'N/A'}</span>
                        </div>
                    </div>
                </div>
            ` : ''}
        `;
        
        container.style.display = 'block';
    }

    /**
     * Helper: Get status class
     */
    getStatusClass(status) {
        const statusMap = {
            'running': 'status-success',
            'idle': 'status-info',
            'warning': 'status-warning',
            'critical': 'status-critical'
        };
        return statusMap[status] || 'status-info';
    }

    /**
     * Helper: Get health class
     */
    getHealthClass(health) {
        if (health >= 90) return 'health-excellent';
        if (health >= 75) return 'health-good';
        if (health >= 60) return 'health-fair';
        if (health >= 40) return 'health-poor';
        return 'health-critical';
    }

    /**
     * Helper: Get health color for visualization
     */
    getHealthColorRGB(health) {
        if (health >= 90) return '#4CAF50';
        if (health >= 75) return '#8BC34A';
        if (health >= 60) return '#FFC107';
        if (health >= 40) return '#FF9800';
        return '#F44336';
    }

    /**
     * Update plant health chart
     */
    updatePlantHealthChart(overview) {
        const ctx = document.getElementById('plantHealthChart');
        if (!ctx) return;

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Running', 'Warning', 'Critical', 'Idle'],
                datasets: [{
                    data: [
                        overview.running_units || 0,
                        overview.warning_units || 0,
                        overview.critical_units || 0,
                        overview.idle_units || 0
                    ],
                    backgroundColor: ['#4CAF50', '#FFC107', '#F44336', '#9E9E9E']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#ffffff' }
                    }
                }
            }
        });
    }

    /**
     * Start auto-update
     */
    startAutoUpdate() {
        this.updateInterval = setInterval(() => {
            this.loadPlantOverview();
            if (this.selectedEquipment) {
                this.loadEquipmentTwin(this.selectedEquipment);
            }
        }, 30000); // Update every 30 seconds
    }

    /**
     * Stop auto-update
     */
    stopAutoUpdate() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    /**
     * Show error message
     */
    showError(message) {
        console.error(message);
        // Implement toast/notification system
    }

    /**
     * Select specific twin from list
     */
    selectTwin(equipmentId) {
        const select = document.querySelector('.twin-equipment-select');
        if (select) {
            select.value = equipmentId;
        }
        this.loadEquipmentTwin(equipmentId);
    }
}

// Initialize on page load
let digitalTwin;
document.addEventListener('DOMContentLoaded', () => {
    if (typeof Industry40API !== 'undefined') {
        const api = new Industry40API('http://localhost:5000');
        digitalTwin = new DigitalTwinVisualization(api);
    }
});
