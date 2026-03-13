/**
 * Risk Heatmap Visualization Module
 * Plant-wide spatial risk visualization
 */

class RiskHeatmapVisualization {
    constructor(api) {
        this.api = api;
        this.heatmapData = null;
        this.updateInterval = null;
        this.selectedZone = null;
    }

    /**
     * Initialize risk heatmap
     */
    async init() {
        this.setupEventListeners();
        await this.loadRiskHeatmap();
        this.startAutoUpdate();
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Threshold slider
        const thresholdSlider = document.getElementById('riskThreshold');
        if (thresholdSlider) {
            thresholdSlider.addEventListener('input', (e) => {
                document.getElementById('thresholdValue').textContent = e.target.value;
                this.updateHotspots(parseFloat(e.target.value));
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshHeatmapBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.loadRiskHeatmap());
        }

        // View toggle
        const viewToggles = document.querySelectorAll('.heatmap-view-toggle');
        viewToggles.forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                viewToggles.forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                this.switchView(e.target.dataset.view);
            });
        });
    }

    /**
     * Load risk heatmap data
     */
    async loadRiskHeatmap() {
        const result = await this.api.getPlantRiskHeatmap();
        
        if (result.success) {
            this.heatmapData = result.data.heatmap;
            this.updatePlantSummary(this.heatmapData.plant_summary);
            this.renderHeatmapGrid(this.heatmapData);
            this.renderZoneDetails(this.heatmapData.zone_details);
            this.renderHotspots(this.heatmapData.hotspot_zones);
            this.renderRiskPropagation(this.heatmapData.risk_propagation);
        } else {
            this.showError('Failed to load risk heatmap');
        }
    }

    /**
     * Update plant risk summary
     */
    updatePlantSummary(summary) {
        document.getElementById('plantRiskScore').textContent = (summary.plant_risk_score * 100).toFixed(1);
        document.getElementById('plantRiskLevel').textContent = summary.plant_risk_level;
        document.getElementById('plantRiskLevel').className = `risk-level-badge ${summary.plant_risk_level}`;
        
        document.getElementById('totalZones').textContent = summary.total_zones;
        document.getElementById('criticalZones').textContent = summary.critical_zones;
        document.getElementById('highRiskZones').textContent = summary.high_risk_zones;
        document.getElementById('mediumRiskZones').textContent = summary.medium_risk_zones;
        document.getElementById('lowRiskZones').textContent = summary.low_risk_zones;

        // Update risk distribution chart
        this.updateRiskDistributionChart(summary);
    }

    /**
     * Render heatmap grid visualization
     */
    renderHeatmapGrid(heatmapData) {
        const canvas = document.getElementById('heatmapCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;

        ctx.clearRect(0, 0, width, height);

        const matrix = heatmapData.heatmap_matrix;
        if (!matrix || matrix.length === 0) return;

        const rows = matrix.length;
        const cols = matrix[0].length;
        const cellWidth = width / cols;
        const cellHeight = height / rows;

        // Draw grid cells
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const risk = matrix[i][j];
                const color = this.getRiskColor(risk, heatmapData.color_scheme);
                
                ctx.fillStyle = color;
                ctx.fillRect(j * cellWidth, i * cellHeight, cellWidth, cellHeight);
                
                // Draw cell border
                ctx.strokeStyle = '#0f1419';
                ctx.lineWidth = 2;
                ctx.strokeRect(j * cellWidth, i * cellHeight, cellWidth, cellHeight);

                // Draw risk value
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 16px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(
                    (risk * 100).toFixed(0) + '%',
                    j * cellWidth + cellWidth / 2,
                    i * cellHeight + cellHeight / 2
                );

                // Find zone name for this position
                const zoneName = this.getZoneNameByPosition(i, j, heatmapData.zone_details);
                if (zoneName) {
                    ctx.font = '12px Arial';
                    ctx.fillText(
                        zoneName,
                        j * cellWidth + cellWidth / 2,
                        i * cellHeight + cellHeight / 2 + 20
                    );
                }
            }
        }
    }

    /**
     * Render zone details table
     */
    renderZoneDetails(zoneDetails) {
        const container = document.getElementById('zoneDetailsTable');
        if (!container) return;

        const zones = Object.values(zoneDetails);
        
        container.innerHTML = `
            <table class="risk-table">
                <thead>
                    <tr>
                        <th>Zone</th>
                        <th>Risk Score</th>
                        <th>Risk Level</th>
                        <th>Equipment</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${zones.map(zone => `
                        <tr class="zone-row" onclick="riskHeatmap.selectZone('${zone.zone_name}')">
                            <td>
                                <strong>${zone.zone_name}</strong>
                                <br><small>Area: ${zone.area_sqm} m²</small>
                            </td>
                            <td>
                                <div class="risk-score-cell">
                                    <span class="risk-score-value">${(zone.risk_score * 100).toFixed(1)}%</span>
                                    <div class="risk-score-bar">
                                        <div class="risk-score-fill" style="width: ${zone.risk_score * 100}%; background: ${zone.color}"></div>
                                    </div>
                                </div>
                            </td>
                            <td>
                                <span class="risk-badge ${zone.risk_level}">${zone.risk_level}</span>
                            </td>
                            <td>
                                <span class="equipment-count">${zone.equipment_count} units</span>
                                <br><small>Avg: ${(zone.avg_equipment_risk * 100).toFixed(0)}% | Max: ${(zone.max_equipment_risk * 100).toFixed(0)}%</small>
                            </td>
                            <td>
                                <button class="btn-small btn-info" onclick="riskHeatmap.viewZoneDetails('${zone.zone_name}')">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    /**
     * Render hotspot zones
     */
    renderHotspots(hotspots) {
        const container = document.getElementById('hotspotsAlert');
        if (!container) return;

        if (!hotspots || hotspots.length === 0) {
            container.innerHTML = '<div class="no-hotspots"><i class="fas fa-check-circle"></i> No high-risk hotspots detected</div>';
            return;
        }

        container.innerHTML = `
            <div class="hotspots-header">
                <i class="fas fa-fire"></i>
                <h4>High-Risk Hotspots (${hotspots.length})</h4>
            </div>
            <div class="hotspots-list">
                ${hotspots.map(hotspot => `
                    <div class="hotspot-card ${hotspot.risk_level}">
                        <div class="hotspot-header">
                            <strong>${hotspot.zone_name}</strong>
                            <span class="risk-badge ${hotspot.risk_level}">${(hotspot.risk_score * 100).toFixed(0)}%</span>
                        </div>
                        <div class="hotspot-body">
                            <p class="hotspot-info">
                                <i class="fas fa-cogs"></i>
                                ${hotspot.equipment_count} equipment units at risk
                            </p>
                            <p class="hotspot-recommendation">
                                <i class="fas fa-lightbulb"></i>
                                ${hotspot.recommended_action}
                            </p>
                        </div>
                        <div class="hotspot-equipment">
                            <small>Equipment: ${hotspot.equipment_list.join(', ')}</small>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Render risk propagation analysis
     */
    renderRiskPropagation(propagation) {
        const container = document.getElementById('riskPropagation');
        if (!container || !propagation) return;

        const zones = Object.values(propagation);
        
        container.innerHTML = `
            <h4>Risk Propagation Analysis</h4>
            <div class="propagation-grid">
                ${zones.map(zone => `
                    <div class="propagation-card">
                        <h5>${zone.zone_name}</h5>
                        <div class="propagation-metrics">
                            <div class="prop-metric">
                                <span class="prop-label">Direct Risk</span>
                                <span class="prop-value">${(zone.direct_risk * 100).toFixed(1)}%</span>
                            </div>
                            <div class="prop-metric">
                                <span class="prop-label">Adjacent Avg</span>
                                <span class="prop-value">${(zone.adjacent_avg_risk * 100).toFixed(1)}%</span>
                            </div>
                            <div class="prop-metric">
                                <span class="prop-label">Propagation</span>
                                <span class="prop-value ${zone.propagation_risk > zone.direct_risk ? 'risk-increasing' : ''}">
                                    ${(zone.propagation_risk * 100).toFixed(1)}%
                                </span>
                            </div>
                        </div>
                        <div class="adjacent-count">
                            <small><i class="fas fa-sitemap"></i> ${zone.adjacent_zone_count} adjacent zones</small>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Update hotspots based on threshold
     */
    async updateHotspots(threshold) {
        const result = await this.api.getRiskHotspots(threshold);
        
        if (result.success) {
            this.renderHotspots(result.data.hotspots);
        }
    }

    /**
     * Update risk distribution chart
     */
    updateRiskDistributionChart(summary) {
        const ctx = document.getElementById('riskDistributionChart');
        if (!ctx) return;

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Critical', 'High', 'Medium', 'Low'],
                datasets: [{
                    label: 'Number of Zones',
                    data: [
                        summary.critical_zones,
                        summary.high_risk_zones,
                        summary.medium_risk_zones,
                        summary.low_risk_zones
                    ],
                    backgroundColor: ['#F44336', '#FF9800', '#FFC107', '#4CAF50']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: {
                        display: true,
                        text: 'Risk Distribution',
                        color: '#ffffff'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { color: '#ffffff' },
                        grid: { color: 'rgba(255,255,255,0.1)' }
                    },
                    x: {
                        ticks: { color: '#ffffff' },
                        grid: { color: 'rgba(255,255,255,0.1)' }
                    }
                }
            }
        });
    }

    /**
     * Get risk color based on value
     */
    getRiskColor(risk, colorScheme) {
        if (risk >= 0.8) return colorScheme.critical || '#F44336';
        if (risk >= 0.6) return colorScheme.high || '#FF9800';
        if (risk >= 0.3) return colorScheme.medium || '#FFC107';
        return colorScheme.low || '#4CAF50';
    }

    /**
     * Get zone name by grid position
     */
    getZoneNameByPosition(row, col, zoneDetails) {
        for (const zone of Object.values(zoneDetails)) {
            const [zoneRow, zoneCol] = zone.grid_position;
            if (zoneRow === row && zoneCol === col) {
                return zone.zone_name.split(' ')[0]; // Return short name
            }
        }
        return '';
    }

    /**
     * Switch visualization view
     */
    switchView(view) {
        const gridView = document.getElementById('heatmapGridView');
        const tableView = document.getElementById('heatmapTableView');
        
        if (view === 'grid') {
            gridView.style.display = 'block';
            tableView.style.display = 'none';
        } else {
            gridView.style.display = 'none';
            tableView.style.display = 'block';
        }
    }

    /**
     * Select specific zone
     */
    selectZone(zoneName) {
        this.selectedZone = zoneName;
        console.log('Selected zone:', zoneName);
        // Implement zone detail modal/panel
    }

    /**
     * View zone details
     */
    viewZoneDetails(zoneName) {
        this.selectZone(zoneName);
        // Implement detailed view
    }

    /**
     * Start auto-update
     */
    startAutoUpdate() {
        this.updateInterval = setInterval(() => {
            this.loadRiskHeatmap();
        }, 60000); // Update every minute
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
    }
}

// Initialize on page load
let riskHeatmap;
document.addEventListener('DOMContentLoaded', () => {
    if (typeof Industry40API !== 'undefined') {
        const api = new Industry40API('http://localhost:5000');
        riskHeatmap = new RiskHeatmapVisualization(api);
    }
});
