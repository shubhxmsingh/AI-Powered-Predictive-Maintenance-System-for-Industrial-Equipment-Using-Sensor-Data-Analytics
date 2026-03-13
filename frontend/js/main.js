/**
 * Main Application Entry Point
 * Initializes and starts the dashboard application
 */

// Global dashboard instance
let dashboard = null;

/**
 * Initialize application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Predictive Maintenance Dashboard - Starting...');
    console.log('Version: 1.0.0');
    console.log('API Base URL:', CONFIG.API_BASE_URL);
    
    try {
        // Create dashboard instance
        dashboard = new Dashboard();
        
        // Make dashboard globally accessible
        window.dashboard = dashboard;
        
        // Initialize dashboard
        await dashboard.initialize();
        
        // Setup global error handler
        window.addEventListener('error', handleGlobalError);
        
        // Setup beforeunload handler
        window.addEventListener('beforeunload', cleanup);
        
        console.log('Dashboard loaded successfully!');
        
    } catch (error) {
        console.error('Failed to initialize dashboard:', error);
        showErrorScreen(error.message);
    }
});

/**
 * Handle global errors
 */
function handleGlobalError(event) {
    console.error('Global error:', event.error);
    
    // Display user-friendly error message
    const errorMessage = event.error?.message || 'An unexpected error occurred';
    
    // Could show error notification here
    console.error('ERROR:', errorMessage);
}

/**
 * Cleanup before page unload
 */
function cleanup() {
    if (dashboard) {
        dashboard.destroy();
    }
}

/**
 * Show error screen
 */
function showErrorScreen(message) {
    const body = document.body;
    body.innerHTML = `
        <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            background: #f9fafb;
            font-family: system-ui, -apple-system, sans-serif;
        ">
            <div style="
                background: white;
                padding: 3rem;
                border-radius: 12px;
                box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                max-width: 500px;
                text-align: center;
            ">
                <i class="fas fa-exclamation-triangle" style="
                    font-size: 4rem;
                    color: #ef4444;
                    margin-bottom: 1rem;
                "></i>
                <h1 style="
                    color: #1f2937;
                    margin-bottom: 1rem;
                    font-size: 1.5rem;
                ">Failed to Load Dashboard</h1>
                <p style="
                    color: #6b7280;
                    margin-bottom: 2rem;
                ">${message}</p>
                <button onclick="location.reload()" style="
                    background: #2563eb;
                    color: white;
                    border: none;
                    padding: 0.75rem 1.5rem;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 1rem;
                ">Reload Page</button>
            </div>
        </div>
    `;
}

/**
 * Utility: Check if backend is running
 */
async function checkBackendConnection() {
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/health`, {
            method: 'GET',
            timeout: 5000
        });
        return response.ok;
    } catch (error) {
        return false;
    }
}

/**
 * Utility: Format number with commas
 */
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Utility: Format bytes to human readable
 */
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Utility: Debounce function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Utility: Throttle function
 */
function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Export utilities
window.utils = {
    formatNumber,
    formatBytes,
    debounce,
    throttle,
    checkBackendConnection
};

console.log('Main.js loaded');
