/**
 * Dashboard Controller
 * Manages dashboard state and UI updates
 */

class Dashboard {
    constructor() {
        this.currentSection = 'overview';
        this.refreshIntervals = {};
        this.equipmentData = {};
        this.alertsData = [];
        this.isBackendOnline = false;
        this.lastNotificationTime = {};
        this.lastAlertTimestamp = null;
        this.shownAlertIds = new Set();
    }

    /**
     * Initialize dashboard
     */
    async initialize() {
        console.log('Initializing dashboard...');
        
        // Setup navigation
        this.setupNavigation();
        
        // Initialize charts
        chartManager.initializeCharts();
        
        // Check API health
        await this.checkAPIHealth();
        
        // Load initial data
        await this.loadDashboardData();
        
        // Setup auto-refresh
        this.setupAutoRefresh();
        
        // Start alert polling for notifications
        this.startAlertPolling();
        
        // Setup event listeners
        this.setupEventListeners();
        
        console.log('Dashboard initialized successfully');
    }

    /**
     * Check API health status
     */
    async checkAPIHealth() {
        const result = await apiService.checkHealth();
        
        const statusElement = document.getElementById('systemStatus');
        const wasOnline = this.isBackendOnline;
        
        if (result.success) {
            this.isBackendOnline = true;
            statusElement.innerHTML = '<i class="fas fa-circle status-online"></i> Online';
            if (!wasOnline) {
                this.showNotification('System connected', 'success');
                // Restart auto-refresh if it was stopped
                this.setupAutoRefresh();
            }
        } else {
            this.isBackendOnline = false;
            statusElement.innerHTML = '<i class="fas fa-circle" style="color: #ef4444;"></i> Offline';
            if (wasOnline) {
                this.showNotification('Backend server offline. Please start the backend.', 'error');
                // Stop auto-refresh to prevent continuous errors
                this.stopAutoRefresh();
            }
            // Show offline message in equipment grid
            this.updateEquipmentGrid([]);
        }
    }

    /**
     * Load all dashboard data
     */
    async loadDashboardData() {
        // Don't try to load data if backend is offline
        if (!this.isBackendOnline) {
            console.log('Backend offline - skipping data load');
            return;
        }
        
        this.showLoading(true);
        
        try {
            // Load equipment status
            await this.loadEquipmentStatus();
            
            // Load alerts
            await this.loadAlerts();
            
            // Load trends - DISABLED TO KEEP CHARTS STATIC
            // await this.loadTrends();
            
            // Update last update time
            this.updateLastUpdateTime();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showNotification('Error loading data', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Load equipment status
     */
    async loadEquipmentStatus() {
        if (!this.isBackendOnline) return;
        
        const result = await apiService.getEquipmentStatus();
        
        if (result.success && result.data.equipment) {
            this.equipmentData = result.data.equipment;
            this.updateEquipmentGrid(result.data.equipment);
            this.updateKPICards(result.data.equipment);
            this.populateEquipmentSelector(result.data.equipment);
            chartManager.updateProbabilityChart(result.data.equipment);
        } else if (!result.success) {
            this.isBackendOnline = false;
            this.stopAutoRefresh();
        }
    }

    /**
     * Load alerts
     */
    async loadAlerts() {
        if (!this.isBackendOnline) return;
        
        const result = await apiService.getAlerts();
        
        if (result.success && result.data.alerts) {
            this.alertsData = result.data.alerts;
            this.updateAlertsList(result.data.alerts);
            this.updateAlertsBadge(result.data.alerts.length);
        } else if (!result.success) {
            this.isBackendOnline = false;
            this.stopAutoRefresh();
        }
    }

    /**
     * Load trends data
     */
    async loadTrends() {
        if (!this.isBackendOnline) return;
        
        const result = await apiService.getTrends(null, 24);
        
        if (result.success && result.data.trends) {
            chartManager.updateTemperatureChart(result.data.trends);
            chartManager.updateVibrationChart(result.data.trends);
        } else if (!result.success) {
            this.isBackendOnline = false;
            this.stopAutoRefresh();
        }
    }

    /**
     * Update equipment grid
     */
    updateEquipmentGrid(equipmentList) {
        const grid = document.getElementById('equipmentGrid');
        if (!grid) return;

        grid.innerHTML = '';

        if (!equipmentList || equipmentList.length === 0) {
            // Show offline message
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <i class="fas fa-server" style="font-size: 4rem; color: rgba(255, 107, 53, 0.3); margin-bottom: 1rem;"></i>
                    <h3 style="color: var(--dark-text); margin-bottom: 0.5rem;">No Equipment Data Available</h3>
                    <p style="color: var(--dark-text-secondary);">
                        ${this.isBackendOnline ? 'Waiting for equipment data...' : 'Please start the backend server to view equipment status'}
                    </p>
                    ${!this.isBackendOnline ? '<p style="color: var(--dark-text-secondary); margin-top: 1rem; font-size: 0.9rem;">Run: <code style="background: rgba(255,107,53,0.1); padding: 0.25rem 0.5rem; border-radius: 4px;">python backend/app.py</code></p>' : ''}
                </div>
            `;
            return;
        }

        equipmentList.forEach(equipment => {
            const card = this.createEquipmentCard(equipment);
            grid.appendChild(card);
        });
    }

    /**
     * Create equipment card element
     */
    createEquipmentCard(equipment) {
        const card = document.createElement('div');
        card.className = `equipment-card ${equipment.status}`;
        card.onclick = () => this.showEquipmentDetails(equipment.equipment_id);

        const healthScore = equipment.health_score || 0;
        const latest = equipment.latest_reading || {};

        card.innerHTML = `
            <div class="equipment-header">
                <h4 class="equipment-name">${equipment.equipment_id}</h4>
                <span class="status-badge ${equipment.status}">${equipment.status}</span>
            </div>
            <div class="equipment-metrics">
                <div class="metric-row">
                    <span class="metric-label">Temperature</span>
                    <span class="metric-value">${latest.temperature?.toFixed(1) || '--'}°C</span>
                </div>
                <div class="metric-row">
                    <span class="metric-label">Vibration</span>
                    <span class="metric-value">${latest.vibration?.toFixed(2) || '--'} mm/s</span>
                </div>
                <div class="metric-row">
                    <span class="metric-label">Pressure</span>
                    <span class="metric-value">${latest.pressure?.toFixed(1) || '--'} psi</span>
                </div>
                <div class="metric-row">
                    <span class="metric-label">RPM</span>
                    <span class="metric-value">${latest.rpm?.toFixed(0) || '--'}</span>
                </div>
            </div>
            <div class="health-score-bar">
                <div class="health-score-label">
                    <span>Health Score</span>
                    <span><strong>${healthScore.toFixed(1)}%</strong></span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${healthScore}%"></div>
                </div>
            </div>
        `;

        return card;
    }

    /**
     * Update KPI cards
     */
    updateKPICards(equipmentList) {
        const counts = {
            healthy: 0,
            caution: 0,
            warning: 0,
            critical: 0
        };

        let totalHealthScore = 0;

        equipmentList.forEach(equipment => {
            const status = equipment.status?.toLowerCase() || 'healthy';
            if (counts.hasOwnProperty(status)) {
                counts[status]++;
            }
            totalHealthScore += equipment.health_score || 0;
        });

        const avgHealthScore = equipmentList.length > 0 
            ? (totalHealthScore / equipmentList.length).toFixed(1)
            : 0;

        // Update KPI values
        this.updateElement('healthyCount', counts.healthy);
        this.updateElement('warningCount', counts.warning + counts.caution);
        this.updateElement('criticalCount', counts.critical);
        this.updateElement('avgHealthScore', avgHealthScore + '%');
    }

    /**
     * Update alerts list
     */
    updateAlertsList(alerts) {
        const alertsList = document.getElementById('alertsList');
        if (!alertsList) return;

        if (alerts.length === 0) {
            alertsList.innerHTML = '<p style="text-align: center; color: #6b7280; padding: 2rem;">No alerts at this time</p>';
            return;
        }

        alertsList.innerHTML = '';

        alerts.forEach(alert => {
            const alertItem = this.createAlertItem(alert);
            alertsList.appendChild(alertItem);
        });
    }

    /**
     * Create alert item element
     */
    createAlertItem(alert) {
        const item = document.createElement('div');
        item.className = `alert-item ${alert.severity}`;

        const timeAgo = this.getTimeAgo(alert.timestamp);

        item.innerHTML = `
            <div class="alert-icon ${alert.severity}">
                <i class="fas ${alert.severity === 'critical' ? 'fa-exclamation-circle' : 'fa-exclamation-triangle'}"></i>
            </div>
            <div class="alert-content">
                <div class="alert-header">
                    <span class="alert-title">${alert.equipment_id} - ${alert.alert_type}</span>
                    <span class="alert-time">${timeAgo}</span>
                </div>
                <p class="alert-message">${alert.message}</p>
            </div>
        `;

        return item;
    }

    /**
     * Update alerts badge
     */
    updateAlertsBadge(count) {
        const badge = document.getElementById('alertBadge');
        if (badge) {
            badge.textContent = count;
        }
    }

    /**
     * Show equipment details
     */
    async showEquipmentDetails(equipmentId) {
        // Navigate to equipment section
        this.navigateToSection('equipment');
        
        // Select equipment in dropdown
        const selector = document.getElementById('equipmentSelect');
        if (selector) {
            selector.value = equipmentId;
            await this.loadEquipmentDetails(equipmentId);
        }
    }

    /**
     * Load equipment details
     */
    async loadEquipmentDetails(equipmentId) {
        if (!equipmentId) {
            document.getElementById('equipmentDetailPanel').style.display = 'none';
            return;
        }

        this.showLoading(true);

        try {
            const result = await apiService.getEquipmentStatus(equipmentId);
            
            if (result.success) {
                this.displayEquipmentDetails(result.data);
            }
        } catch (error) {
            console.error('Error loading equipment details:', error);
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Display equipment details
     */
    displayEquipmentDetails(data) {
        const panel = document.getElementById('equipmentDetailPanel');
        if (!panel) return;

        panel.style.display = 'block';

        // Update header
        document.getElementById('equipmentName').textContent = data.equipment_id;
        const statusBadge = document.getElementById('equipmentStatusBadge');
        statusBadge.textContent = data.status;
        statusBadge.className = `status-badge ${data.status}`;

        // Update current readings
        const readingsGrid = document.getElementById('currentReadings');
        const latest = data.latest_reading || {};
        
        readingsGrid.innerHTML = `
            <div class="reading-item">
                <div class="reading-label">Temperature</div>
                <div class="reading-value">${latest.temperature?.toFixed(1) || '--'}°C</div>
            </div>
            <div class="reading-item">
                <div class="reading-label">Vibration</div>
                <div class="reading-value">${latest.vibration?.toFixed(2) || '--'}</div>
            </div>
            <div class="reading-item">
                <div class="reading-label">Pressure</div>
                <div class="reading-value">${latest.pressure?.toFixed(1) || '--'}</div>
            </div>
            <div class="reading-item">
                <div class="reading-label">RPM</div>
                <div class="reading-value">${latest.rpm?.toFixed(0) || '--'}</div>
            </div>
        `;

        // Update health meter
        const healthScore = data.health_score || 0;
        document.getElementById('healthMeterFill').style.width = healthScore + '%';
        document.getElementById('healthMeterValue').textContent = healthScore.toFixed(1) + '%';

        // Update prediction panel
        if (data.prediction) {
            this.displayPrediction(data.prediction);
        }
    }

    /**
     * Display prediction analysis
     */
    displayPrediction(prediction) {
        const panel = document.getElementById('predictionPanel');
        if (!panel) return;

        panel.innerHTML = `
            <div class="metric-row">
                <span class="metric-label">Failure Probability</span>
                <span class="metric-value">${(prediction.failure_probability * 100).toFixed(1)}%</span>
            </div>
            <div class="metric-row">
                <span class="metric-label">Remaining Useful Life</span>
                <span class="metric-value">${prediction.remaining_useful_life_days} days</span>
            </div>
            <div class="metric-row">
                <span class="metric-label">Next Maintenance</span>
                <span class="metric-value">${prediction.next_maintenance_date}</span>
            </div>
            <div class="metric-row">
                <span class="metric-label">Confidence</span>
                <span class="metric-value">${(prediction.confidence * 100).toFixed(0)}%</span>
            </div>
        `;
    }

    /**
     * Populate equipment selector
     */
    populateEquipmentSelector(equipmentList) {
        const selector = document.getElementById('equipmentSelect');
        if (!selector) return;

        selector.innerHTML = '<option value="">-- Select Equipment --</option>';
        
        equipmentList.forEach(equipment => {
            const option = document.createElement('option');
            option.value = equipment.equipment_id;
            option.textContent = equipment.equipment_id;
            selector.appendChild(option);
        });
    }

    /**
     * Setup navigation
     */
    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const href = item.getAttribute('href') || '';

                // Only handle in-page section navigation (#section)
                if (href.startsWith('#')) {
                    e.preventDefault();
                    const sectionId = href.substring(1);
                    this.navigateToSection(sectionId);
                }
            });
        });
    }

    /**
     * Navigate to section
     */
    navigateToSection(sectionId) {
        // Update nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('href') === `#${sectionId}`) {
                item.classList.add('active');
            }
        });

        // Update content sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        this.currentSection = sectionId;
    }

    /**
     * Setup auto-refresh
     */
    setupAutoRefresh() {
        // Clear existing intervals first
        this.stopAutoRefresh();
        
        // Only set up refresh if backend is online
        if (!this.isBackendOnline) {
            console.log('Auto-refresh not started - backend is offline');
            return;
        }
        
        // Refresh equipment status
        this.refreshIntervals.equipment = setInterval(() => {
            if (this.currentSection === 'overview' && this.isBackendOnline) {
                this.loadEquipmentStatus();
            }
        }, CONFIG.REFRESH_INTERVALS.EQUIPMENT_STATUS);

        // Refresh alerts
        this.refreshIntervals.alerts = setInterval(() => {
            if (this.isBackendOnline) {
                this.loadAlerts();
            }
        }, CONFIG.REFRESH_INTERVALS.ALERTS);

        // Charts are now static - no continuous refresh
        // Removed chart refresh interval to keep graphs in static form
        
        console.log('Auto-refresh started (charts are static)');
    }
    
    /**
     * Stop auto-refresh
     */
    stopAutoRefresh() {
        Object.keys(this.refreshIntervals).forEach(key => {
            if (this.refreshIntervals[key]) {
                clearInterval(this.refreshIntervals[key]);
                this.refreshIntervals[key] = null;
            }
        });
        console.log('Auto-refresh stopped');
    }

    /**
     * Start alert polling for real-time notifications
     */
    startAlertPolling() {
        // Initial poll
        this.pollAlerts();
        
        // Set up polling interval
        this.refreshIntervals.alertNotifications = setInterval(() => {
            if (this.isBackendOnline) {
                this.pollAlerts();
            }
        }, 5000); // Poll every 5 seconds
        
        console.log('Alert polling started');
    }

    /**
     * Poll alerts endpoint and show notifications for new alerts
     */
    async pollAlerts() {
        if (!this.isBackendOnline) return;
        
        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}/alerts`);
            if (!response.ok) return;
            
            const data = await response.json();
            if (!data.alerts || data.alerts.length === 0) return;
            
            // Filter for new alerts
            const newAlerts = data.alerts.filter(alert => {
                const alertId = `${alert.equipment_id}_${alert.timestamp}`;
                
                // Skip if we've already shown this alert
                if (this.shownAlertIds.has(alertId)) return false;
                
                // Skip if timestamp is older than our last tracked timestamp
                if (this.lastAlertTimestamp && new Date(alert.timestamp) <= new Date(this.lastAlertTimestamp)) {
                    return false;
                }
                
                return true;
            });
            
            // Show notifications for new alerts
            newAlerts.forEach(alert => {
                this.showAlertPopup(alert);
                const alertId = `${alert.equipment_id}_${alert.timestamp}`;
                this.shownAlertIds.add(alertId);
                
                // Update last timestamp
                const alertTime = new Date(alert.timestamp);
                if (!this.lastAlertTimestamp || alertTime > new Date(this.lastAlertTimestamp)) {
                    this.lastAlertTimestamp = alert.timestamp;
                }
            });
            
        } catch (error) {
            console.error('Alert polling error:', error);
        }
    }

    /**
     * Show alert popup notification
     */
    showAlertPopup(alert) {
        // Create popup element
        const popup = document.createElement('div');
        popup.className = 'alert-notification';
        
        // Set background color based on severity
        const bgColor = alert.severity === 'critical' ? '#ef4444' : '#f59e0b';
        popup.style.background = bgColor;
        
        // Create popup content
        const icon = alert.severity === 'critical' 
            ? '<i class="fas fa-exclamation-circle"></i>' 
            : '<i class="fas fa-exclamation-triangle"></i>';
        
        popup.innerHTML = `
            <div class="alert-notification-icon">${icon}</div>
            <div class="alert-notification-content">
                <div class="alert-notification-title">${alert.equipment_id}</div>
                <div class="alert-notification-message">${alert.message}</div>
            </div>
            <button class="alert-notification-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // Add to body
        document.body.appendChild(popup);
        
        // Trigger fade-in animation
        setTimeout(() => popup.classList.add('show'), 10);
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            popup.classList.remove('show');
            setTimeout(() => popup.remove(), 300);
        }, 4000);
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Equipment selector change
        const selector = document.getElementById('equipmentSelect');
        if (selector) {
            selector.addEventListener('change', (e) => {
                this.loadEquipmentDetails(e.target.value);
            });
        }

        // Alert filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                const filter = e.target.getAttribute('data-filter');
                this.filterAlerts(filter);
            });
        });
    }

    /**
     * Filter alerts
     */
    filterAlerts(filter) {
        let filteredAlerts = this.alertsData;
        
        if (filter !== 'all') {
            filteredAlerts = this.alertsData.filter(alert => 
                alert.severity === filter
            );
        }
        
        this.updateAlertsList(filteredAlerts);
    }

    /**
     * Utility functions
     */
    updateElement(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }

    updateLastUpdateTime() {
        const element = document.getElementById('lastUpdate');
        if (element) {
            const now = new Date();
            element.textContent = now.toLocaleTimeString();
        }
    }

    getTimeAgo(timestamp) {
        const now = new Date();
        const past = new Date(timestamp);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    }

    showLoading(show) {
        // Don't show loading overlay if backend is offline
        if (show && !this.isBackendOnline) {
            return;
        }
        
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.toggle('active', show);
        }
    }

    showNotification(message, type = 'info') {
        // Prevent notification spam - only show same notification once every 30 seconds
        const notificationKey = `${type}_${message}`;
        const now = Date.now();
        
        if (this.lastNotificationTime[notificationKey]) {
            const timeSinceLastNotification = now - this.lastNotificationTime[notificationKey];
            if (timeSinceLastNotification < 30000) {
                // Skip duplicate notification
                return;
            }
        }
        
        this.lastNotificationTime[notificationKey] = now;
        console.log(`[${type.toUpperCase()}] ${message}`);
        // Could implement toast notifications here
    }

    /**
     * Cleanup
     */
    destroy() {
        // Stop auto-refresh
        this.stopAutoRefresh();
        
        // Clear alert tracking
        this.shownAlertIds.clear();
        
        // Destroy charts
        chartManager.destroyAll();
        
        console.log('Dashboard destroyed');
    }
}

// Global functions (called from HTML)
function refreshEquipmentStatus() {
    if (window.dashboard) {
        window.dashboard.loadEquipmentStatus();
    }
}

function loadEquipmentDetails() {
    const selector = document.getElementById('equipmentSelect');
    if (selector && window.dashboard) {
        window.dashboard.loadEquipmentDetails(selector.value);
    }
}

function loadAnalytics() {
    const timeRange = document.getElementById('analyticsTimeRange')?.value || 24;
    if (window.dashboard) {
        window.dashboard.loadTrends(null, timeRange);
    }
}
