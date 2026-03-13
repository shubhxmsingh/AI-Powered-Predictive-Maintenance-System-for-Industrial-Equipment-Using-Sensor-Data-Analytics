/**
 * Cost Dashboard Module
 * Financial impact analysis and maintenance cost simulation
 */

class CostDashboard {
    constructor(api) {
        this.api = api;
        this.selectedEquipment = null;
        this.costData = null;
        this.updateInterval = null;
    }

    /**
     * Initialize cost dashboard
     */
    async init() {
        this.setupEventListeners();
        await this.loadInitialData();
        this.startAutoUpdate();
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Equipment selection
        const equipmentSelect = document.getElementById('costEquipmentSelect');
        if (equipmentSelect) {
            equipmentSelect.addEventListener('change', (e) => {
                this.selectedEquipment = e.target.value;
                this.loadEquipmentCostAnalysis(this.selectedEquipment);
            });
        }

        // Downtime calculator
        const calculateBtn = document.getElementById('calculateDowntimeBtn');
        if (calculateBtn) {
            calculateBtn.addEventListener('click', () => {
                this.calculateDowntimeCost();
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshCostBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                if (this.selectedEquipment) {
                    this.loadEquipmentCostAnalysis(this.selectedEquipment);
                }
            });
        }
    }

    /**
     * Load initial dashboard data
     */
    async loadInitialData() {
        // Load default equipment (first one)
        const equipments = ['EQUIP-001', 'EQUIP-002', 'EQUIP-003', 'EQUIP-004'];
        this.selectedEquipment = equipments[0];
        
        // Populate equipment selector
        const select = document.getElementById('costEquipmentSelect');
        if (select) {
            select.innerHTML = equipments.map(eq => 
                `<option value="${eq}">${eq}</option>`
            ).join('');
        }

        await this.loadEquipmentCostAnalysis(this.selectedEquipment);
    }

    /**
     * Load cost analysis for specific equipment
     */
    async loadEquipmentCostAnalysis(equipmentId) {
        if (!equipmentId) return;

        const result = await this.api.simulateCost(equipmentId);
        
        if (result.success) {
            this.costData = result.data.cost_analysis;
            this.renderCostComparison(this.costData);
            this.renderRecommendation(this.costData);
            this.updateFinancialKPIs(this.costData);
        } else {
            this.showError('Failed to load cost analysis');
        }
    }

    /**
     * Render cost comparison between strategies
     */
    renderCostComparison(costData) {
        const container = document.getElementById('costComparisonCards');
        if (!container) return;

        const strategies = costData.strategies;
        const currency = costData.currency || 'USD';

        container.innerHTML = Object.entries(strategies).map(([key, strategy]) => `
            <div class="cost-strategy-card ${key === costData.optimal_strategy ? 'optimal' : ''}">
                ${key === costData.optimal_strategy ? '<div class="optimal-badge"><i class="fas fa-star"></i> Recommended</div>' : ''}
                <div class="strategy-header">
                    <h4>${strategy.strategy}</h4>
                    <span class="risk-badge ${strategy.risk_level}">${strategy.risk_level}</span>
                </div>
                <div class="strategy-costs">
                    <div class="cost-item">
                        <span class="cost-label">Immediate Cost</span>
                        <span class="cost-value">$${this.formatNumber(strategy.immediate_cost)}</span>
                    </div>
                    <div class="cost-item primary">
                        <span class="cost-label">Expected Cost</span>
                        <span class="cost-value">$${this.formatNumber(strategy.expected_cost)}</span>
                    </div>
                    <div class="cost-item">
                        <span class="cost-label">Risk Level</span>
                        <span class="cost-value">${strategy.risk_level}</span>
                    </div>
                </div>
                <div class="strategy-score">
                    <div class="score-bar">
                        <div class="score-fill" style="width: ${strategy.recommendation_score}%"></div>
                    </div>
                    <span class="score-label">Recommendation Score: ${strategy.recommendation_score}%</span>
                </div>
            </div>
        `).join('');

        // Update comparison chart
        this.updateCostComparisonChart(strategies);
    }

    /**
     * Render cost recommendation
     */
    renderRecommendation(costData) {
        const container = document.getElementById('costRecommendation');
        if (!container) return;

        const savings = costData.cost_savings || 0;
        const strategy = costData.optimal_strategy;

        container.innerHTML = `
            <div class="recommendation-card ${savings > 0 ? 'positive' : ''}">
                <div class="recommendation-icon">
                    <i class="fas fa-lightbulb"></i>
                </div>
                <div class="recommendation-content">
                    <h4>Cost-Optimized Recommendation</h4>
                    <p class="recommendation-text">${costData.recommendation}</p>
                    <div class="recommendation-savings">
                        <div class="savings-amount">
                            <span class="savings-label">Potential Savings</span>
                            <span class="savings-value ${savings > 0 ? 'positive' : ''}">
                                $${this.formatNumber(Math.abs(savings))}
                            </span>
                        </div>
                        <div class="savings-comparison">
                            <small>Compared to "Do Nothing" strategy</small>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Update financial KPIs
     */
    updateFinancialKPIs(costData) {
        const strategies = costData.strategies;
        
        // Calculate totals
        const totalPotentialCost = strategies.do_nothing.expected_cost;
        const recommendedCost = strategies[costData.optimal_strategy].expected_cost;
        const savingsPercent = ((totalPotentialCost - recommendedCost) / totalPotentialCost * 100).toFixed(1);

        document.getElementById('totalPotentialCost').textContent = '$' + this.formatNumber(totalPotentialCost);
        document.getElementById('recommendedActionCost').textContent = '$' + this.formatNumber(recommendedCost);
        document.getElementById('costSavingsPercent').textContent = savingsPercent + '%';
        document.getElementById('optimalStrategy').textContent = this.formatStrategyName(costData.optimal_strategy);

        // Update ROI indicator
        const roiIndicator = document.getElementById('roiIndicator');
        if (roiIndicator) {
            roiIndicator.className = 'roi-indicator ' + (savingsPercent > 50 ? 'excellent' : savingsPercent > 25 ? 'good' : 'moderate');
        }
    }

    /**
     * Calculate downtime cost
     */
    async calculateDowntimeCost() {
        const hoursInput = document.getElementById('downtimeHours');
        const severitySelect = document.getElementById('downtimeSeverity');
        
        if (!hoursInput || !severitySelect) return;

        const hours = parseFloat(hoursInput.value) || 24;
        const severity = severitySelect.value;

        const result = await this.api.calculateDowntimeCost(hours, severity);
        
        if (result.success) {
            this.renderDowntimeCalculation(result.data.cost_analysis);
        } else {
            this.showError('Failed to calculate downtime cost');
        }
    }

    /**
     * Render downtime calculation results
     */
    renderDowntimeCalculation(costAnalysis) {
        const container = document.getElementById('downtimeResults');
        if (!container) return;

        container.innerHTML = `
            <div class="downtime-results-card">
                <h4><i class="fas fa-calculator"></i> Downtime Cost Analysis</h4>
                <div class="downtime-metrics">
                    <div class="downtime-metric">
                        <span class="metric-label">Downtime Duration</span>
                        <span class="metric-value">${costAnalysis.downtime_hours} hours</span>
                    </div>
                    <div class="downtime-metric">
                        <span class="metric-label">Severity</span>
                        <span class="metric-value severity-${costAnalysis.severity}">${costAnalysis.severity}</span>
                    </div>
                    <div class="downtime-metric">
                        <span class="metric-label">Severity Multiplier</span>
                        <span class="metric-value">${costAnalysis.severity_multiplier}x</span>
                    </div>
                </div>
                <div class="downtime-breakdown">
                    <h5>Cost Breakdown</h5>
                    <div class="cost-breakdown-grid">
                        <div class="breakdown-item">
                            <span class="breakdown-label">Base Downtime Cost</span>
                            <span class="breakdown-value">$${this.formatNumber(costAnalysis.base_downtime_cost)}</span>
                        </div>
                        <div class="breakdown-item">
                            <span class="breakdown-label">Lost Production</span>
                            <span class="breakdown-value">${this.formatNumber(costAnalysis.lost_production_units)} units</span>
                        </div>
                        <div class="breakdown-item">
                            <span class="breakdown-label">Lost Revenue</span>
                            <span class="breakdown-value">$${this.formatNumber(costAnalysis.lost_revenue)}</span>
                        </div>
                        <div class="breakdown-item total">
                            <span class="breakdown-label"><strong>Total Downtime Cost</strong></span>
                            <span class="breakdown-value"><strong>$${this.formatNumber(costAnalysis.total_downtime_cost)}</strong></span>
                        </div>
                    </div>
                </div>
                <div class="downtime-impact">
                    <div class="impact-warning">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>This downtime would cost approximately <strong>$${this.formatNumber(costAnalysis.total_downtime_cost / costAnalysis.downtime_hours)}/hour</strong></p>
                    </div>
                </div>
            </div>
        `;
        
        container.style.display = 'block';
    }

    /**
     * Update cost comparison chart
     */
    updateCostComparisonChart(strategies) {
        const ctx = document.getElementById('costComparisonChart');
        if (!ctx) return;

        const labels = [];
        const immediateCosts = [];
        const expectedCosts = [];

        Object.entries(strategies).forEach(([key, strategy]) => {
            labels.push(this.formatStrategyName(key));
            immediateCosts.push(strategy.immediate_cost);
            expectedCosts.push(strategy.expected_cost);
        });

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Immediate Cost',
                        data: immediateCosts,
                        backgroundColor: 'rgba(255, 107, 53, 0.7)',
                        borderColor: 'rgba(255, 107, 53, 1)',
                        borderWidth: 1
                    },
                    {
                        label: 'Expected Cost',
                        data: expectedCosts,
                        backgroundColor: 'rgba(78, 205, 196, 0.7)',
                        borderColor: 'rgba(78, 205, 196, 1)',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { color: '#ffffff' }
                    },
                    title: {
                        display: true,
                        text: 'Maintenance Strategy Cost Comparison',
                        color: '#ffffff',
                        font: { size: 16 }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#ffffff',
                            callback: (value) => '$' + this.formatNumber(value)
                        },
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
     * Format strategy name
     */
    formatStrategyName(key) {
        const names = {
            'do_nothing': 'Do Nothing',
            'preventive_maintenance': 'Preventive',
            'scheduled_maintenance': 'Scheduled'
        };
        return names[key] || key;
    }

    /**
     * Format number with commas
     */
    formatNumber(num) {
        return Math.round(num).toLocaleString('en-US');
    }

    /**
     * Start auto-update
     */
    startAutoUpdate() {
        this.updateInterval = setInterval(() => {
            if (this.selectedEquipment) {
                this.loadEquipmentCostAnalysis(this.selectedEquipment);
            }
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
let costDashboard;
document.addEventListener('DOMContentLoaded', () => {
    if (typeof Industry40API !== 'undefined') {
        const api = new Industry40API('http://localhost:5000');
        costDashboard = new CostDashboard(api);
    }
});
