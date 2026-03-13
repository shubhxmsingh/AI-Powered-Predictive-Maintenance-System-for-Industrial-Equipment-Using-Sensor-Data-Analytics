/**
 * Chart Management Module
 * Handles all Chart.js visualizations
 */

class ChartManager {
    constructor() {
        this.charts = {};
        this.chartData = {
            temperature: [],
            vibration: [],
            pressure: [],
            rpm: []
        };
    }

    /**
     * Initialize all charts
     */
    initializeCharts() {
        this.initTemperatureChart();
        this.initVibrationChart();
        this.initCorrelationChart();
        this.initProbabilityChart();
    }

    /**
     * Temperature Trend Chart
     */
    initTemperatureChart() {
        const ctx = document.getElementById('tempChart');
        if (!ctx) return;

        this.charts.temperature = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['00:00', '00:01', '00:02'],
                datasets: [{
                    label: 'Temperature',
                    data: [0, 0, 0],
                    borderColor: '#3b82f6'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    y: {
                        min: 0,
                        max: 150,
                        title: {
                            display: true,
                            text: 'Temperature (°C)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Time'
                        }
                    }
                }
            }
        });
    }

    /**
     * Vibration Trend Chart
     */
    initVibrationChart() {
        const ctx = document.getElementById('vibrationChart');
        if (!ctx) return;

        this.charts.vibration = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['00:00', '00:01', '00:02'],
                datasets: [{
                    label: 'Vibration',
                    data: [0, 0, 0],
                    borderColor: '#3b82f6'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        min: 0,
                        max: 50,
                        title: {
                            display: true,
                            text: 'Vibration (mm/s)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Time'
                        }
                    }
                }
            }
        });
    }

    /**
     * Correlation Analysis Chart
     */
    initCorrelationChart() {
        const ctx = document.getElementById('correlationChart');
        if (!ctx) return;

        this.charts.correlation = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Temperature vs Vibration',
                    data: [],
                    backgroundColor: 'rgba(59, 130, 246, 0.5)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true
                    }
                },
                scales: {
                    y: {
                        title: {
                            display: true,
                            text: 'Vibration (mm/s)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Temperature (°C)'
                        }
                    }
                }
            }
        });
    }

    /**
     * Failure Probability Distribution Chart
     */
    initProbabilityChart() {
        const ctx = document.getElementById('probabilityChart');
        if (!ctx) return;

        this.charts.probability = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Healthy', 'Caution', 'Warning', 'Critical'],
                datasets: [{
                    data: [0, 0, 0, 0],
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(59, 130, 246, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(239, 68, 68, 0.8)'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    /**
     * Update temperature chart with new data
     * DISABLED - Charts remain static
     */
    updateTemperatureChart(trends) {
        // Chart update disabled to keep graphs static
        return;
    }

    /**
     * Update vibration chart with new data
     * DISABLED - Charts remain static
     */
    updateVibrationChart(trends) {
        // Chart update disabled to keep graphs static
        return;
    }

    /**
     * Update correlation chart
     */
    updateCorrelationChart(data) {
        if (!this.charts.correlation) return;

        const scatterData = data.map(item => ({
            x: item.temperature,
            y: item.vibration
        }));

        this.charts.correlation.data.datasets[0].data = scatterData;
        this.charts.correlation.update();
    }

    /**
     * Update probability distribution chart
     */
    updateProbabilityChart(equipmentList) {
        if (!this.charts.probability || !equipmentList) return;

        const counts = {
            healthy: 0,
            caution: 0,
            warning: 0,
            critical: 0
        };

        equipmentList.forEach(equipment => {
            const status = equipment.status?.toLowerCase() || 'healthy';
            if (counts.hasOwnProperty(status)) {
                counts[status]++;
            }
        });

        this.charts.probability.data.datasets[0].data = [
            counts.healthy,
            counts.caution,
            counts.warning,
            counts.critical
        ];
        
        this.charts.probability.update();
    }

    /**
     * Group trend data by equipment
     */
    groupByEquipment(trendData) {
        const grouped = {};
        
        if (!Array.isArray(trendData)) return grouped;

        trendData.forEach(item => {
            const equipmentId = item.equipment_id || 'Unknown';
            if (!grouped[equipmentId]) {
                grouped[equipmentId] = [];
            }
            grouped[equipmentId].push(item);
        });

        return grouped;
    }

    /**
     * Get color for equipment
     */
    getColorForEquipment(equipmentId, alpha = 1) {
        const colors = [
            `rgba(239, 68, 68, ${alpha})`,   // red
            `rgba(59, 130, 246, ${alpha})`,  // blue
            `rgba(16, 185, 129, ${alpha})`,  // green
            `rgba(245, 158, 11, ${alpha})`   // orange
        ];

        const index = CONFIG.DEFAULT_EQUIPMENT.indexOf(equipmentId);
        return colors[index >= 0 ? index : 0];
    }

    /**
     * Format timestamp for display
     */
    formatTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    /**
     * Destroy all charts
     */
    destroyAll() {
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
        this.charts = {};
    }
}

// Initialize chart manager
const chartManager = new ChartManager();
