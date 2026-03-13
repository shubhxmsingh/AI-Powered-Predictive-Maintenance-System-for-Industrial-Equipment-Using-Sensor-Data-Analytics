/**
 * BPP Analysis Module
 * Handles file uploads, analysis requests, and results visualization
 */

class BPPAnalysis {
    constructor() {
        this.api = null;
        this.currentFile = null;
        this.analysisResults = null;
        this.filesProcessed = 0;
    }

    init() {
        this.api = new Industry40API('http://localhost:5000');
        this.setupEventListeners();
        this.loadFilesProcessed();
    }

    setupEventListeners() {
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');
        const analyzeBtn = document.getElementById('analyzeBtn');

        // Click to select file
        uploadZone.addEventListener('click', () => fileInput.click());

        // Drag and drop
        uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadZone.style.borderColor = '#8B5CF6';
            uploadZone.style.backgroundColor = 'rgba(139, 92, 246, 0.1)';
        });

        uploadZone.addEventListener('dragleave', () => {
            uploadZone.style.borderColor = 'rgba(255, 255, 255, 0.2)';
            uploadZone.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
        });

        uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadZone.style.borderColor = 'rgba(255, 255, 255, 0.2)';
            uploadZone.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileSelection(files[0]);
            }
        });

        // File input change
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSelection(e.target.files[0]);
            }
        });

        // Analyze button
        if (analyzeBtn) {
            analyzeBtn.addEventListener('click', () => this.analyzeFile());
        }

        // Export buttons
        document.getElementById('exportCSVBtn')?.addEventListener('click', () => this.exportResults('csv'));
        document.getElementById('exportPDFBtn')?.addEventListener('click', () => this.exportResults('pdf'));
        document.getElementById('exportJSONBtn')?.addEventListener('click', () => this.exportResults('json'));
    }

    handleFileSelection(file) {
        // Validate file type
        if (!file.name.endsWith('.csv')) {
            this.showError('Please select a CSV file');
            return;
        }

        this.currentFile = file;
        this.showFileInfo(file);
        document.getElementById('analyzeBtn').style.display = 'block';
        this.showSuccess(`File "${file.name}" selected. Click "Analyze Data" to process.`);
    }

    showFileInfo(file) {
        const fileInfoCard = document.getElementById('fileInfo');
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileSize').textContent = this.formatFileSize(file.size);
        fileInfoCard.style.display = 'block';

        // Read file to get row/column count
        const reader = new FileReader();
        reader.onload = (e) => {
            const lines = e.target.result.split('\n');
            const rowCount = Math.max(0, lines.length - 2); // Exclude header and last empty line
            const colCount = lines[0] ? lines[0].split(',').length : 0;
            
            document.getElementById('rowCount').textContent = rowCount.toLocaleString();
            document.getElementById('colCount').textContent = colCount;
        };
        reader.readAsText(file);
    }

    async analyzeFile() {
        if (!this.currentFile) {
            this.showError('No file selected');
            return;
        }

        this.showLoading(true);
        const formData = new FormData();
        formData.append('file', this.currentFile);
        formData.append('cleanTimestamps', document.getElementById('cleanTimestamps').checked);
        formData.append('applyFlowCleaning', document.getElementById('applyFlowCleaning').checked);

        try {
            const response = await fetch('http://localhost:5000/api/bpp-analyze', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            const results = await response.json();
            this.analysisResults = results;
            this.filesProcessed++;
            this.displayResults(results);
            this.showSuccess('Analysis completed successfully!');
            document.getElementById('analysisStatus').textContent = 'Completed';
            document.getElementById('filesProcessed').textContent = this.filesProcessed;
        } catch (error) {
            console.error('Analysis error:', error);
            this.showError(`Analysis failed: ${error.message}`);
            document.getElementById('analysisStatus').textContent = 'Error';
        } finally {
            this.showLoading(false);
        }
    }

    displayResults(results) {
        const resultsDiv = document.getElementById('analysisResults');
        resultsDiv.style.display = 'block';

        // Summary metrics
        this.updateSummaryMetrics(results);

        // Temperature analysis
        this.displayTemperatureAnalysis(results);

        // Feature importance
        this.displayFeatureImportance(results);

        // Correlation heatmap
        this.displayCorrelationHeatmap(results);

        // Anomalies
        this.displayAnomalies(results);

        // Predictions
        this.displayPredictions(results);

        // Scroll to results
        resultsDiv.scrollIntoView({ behavior: 'smooth' });
    }

    updateSummaryMetrics(results) {
        const summary = results.summary || {};

        // Data quality
        const quality = (summary.data_quality || 0) * 100;
        document.getElementById('dataQuality').textContent = quality.toFixed(1) + '%';
        document.getElementById('qualityBar').style.width = quality + '%';

        // Missing values
        document.getElementById('missingValues').textContent = 
            summary.missing_values || 0;

        // Anomalies
        document.getElementById('anomalyCount').textContent = 
            summary.anomalies_detected || 0;

        // Model accuracy
        const accuracy = (summary.model_accuracy || 0) * 100;
        document.getElementById('modelAccuracy').textContent = 
            accuracy.toFixed(2) + '%';
    }

    displayTemperatureAnalysis(results) {
        const tempData = results.temperature_analysis || {};

        // Update metrics
        document.getElementById('meanTemp').textContent = 
            this.formatNumber(tempData.mean, 2) + '°C';
        document.getElementById('stdTemp').textContent = 
            this.formatNumber(tempData.std, 2) + '°C';
        document.getElementById('targetRange').textContent = 
            tempData.target_range ? `${tempData.target_range[0]}-${tempData.target_range[1]}°C` : '-';
        document.getElementById('outOfRange').textContent = 
            tempData.out_of_range_count || 0;

        // Distribution chart
        if (tempData.distribution && tempData.distribution.bins) {
            const trace = {
                x: tempData.distribution.bins,
                y: tempData.distribution.counts,
                type: 'bar',
                marker: { color: '#8B5CF6' }
            };
            const layout = {
                title: 'Temperature Distribution',
                xaxis: { title: 'Temperature (°C)' },
                yaxis: { title: 'Frequency' },
                plot_bgcolor: 'rgba(0,0,0,0.2)',
                paper_bgcolor: 'rgba(0,0,0,0)',
                font: { color: 'rgba(255,255,255,0.8)' }
            };
            Plotly.newPlot('tempDistribution', [trace], layout, { responsive: true });
        }

        // Accuracy chart
        if (tempData.prediction_accuracy) {
            const trace1 = {
                y: tempData.prediction_accuracy.actual,
                name: 'Actual',
                type: 'scatter',
                mode: 'lines'
            };
            const trace2 = {
                y: tempData.prediction_accuracy.predicted,
                name: 'Predicted',
                type: 'scatter',
                mode: 'lines'
            };
            const layout = {
                title: 'Actual vs Predicted Temperature',
                xaxis: { title: 'Samples' },
                yaxis: { title: 'Temperature (°C)' },
                plot_bgcolor: 'rgba(0,0,0,0.2)',
                paper_bgcolor: 'rgba(0,0,0,0)',
                font: { color: 'rgba(255,255,255,0.8)' }
            };
            Plotly.newPlot('accuracyChart', [trace1, trace2], layout, { responsive: true });
        }
    }

    displayFeatureImportance(results) {
        const importance = results.feature_importance || [];
        
        if (importance.length === 0) return;

        // Get top 10 features
        const top10 = importance.slice(0, 10);
        const features = top10.map(f => f.feature);
        const scores = top10.map(f => f.importance);

        const trace = {
            x: scores,
            y: features,
            type: 'bar',
            orientation: 'h',
            marker: { color: scores.map((s, i) => `rgba(139, 92, 246, ${0.4 + (i / 10)})`) }
        };

        const layout = {
            title: 'Feature Importance (Top 10)',
            xaxis: { title: 'Importance Score' },
            margin: { l: 200 },
            plot_bgcolor: 'rgba(0,0,0,0.2)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            font: { color: 'rgba(255,255,255,0.8)' }
        };

        Plotly.newPlot('featureImportance', [trace], layout, { responsive: true });
    }

    displayCorrelationHeatmap(results) {
        const correlation = results.correlation_matrix;
        if (!correlation) return;

        const features = Object.keys(correlation);
        const zValues = features.map(f => 
            features.map(feature => correlation[f][feature] || 0)
        );

        const trace = {
            z: zValues,
            x: features,
            y: features,
            type: 'heatmap',
            colorscale: 'Viridis'
        };

        const layout = {
            title: 'Feature Correlation Matrix',
            xaxis: { side: 'bottom' },
            plot_bgcolor: 'rgba(0,0,0,0.2)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            font: { color: 'rgba(255,255,255,0.8)' }
        };

        Plotly.newPlot('correlationHeatmap', [trace], layout, { responsive: true });
    }

    displayAnomalies(results) {
        const anomalies = results.anomalies || [];
        const list = document.getElementById('anomaliesList');
        list.innerHTML = '';

        if (anomalies.length === 0) {
            list.innerHTML = '<p class="no-data">No anomalies detected</p>';
            return;
        }

        anomalies.slice(0, 20).forEach(anomaly => {
            const card = document.createElement('div');
            card.className = 'anomaly-card';
            card.innerHTML = `
                <div class="anomaly-header">
                    <span class="anomaly-severity ${anomaly.severity}">
                        <i class="fas fa-exclamation-triangle"></i> ${anomaly.severity.toUpperCase()}
                    </span>
                    <span class="anomaly-index">Row ${anomaly.index}</span>
                </div>
                <div class="anomaly-details">
                    <p><strong>Feature:</strong> ${anomaly.feature}</p>
                    <p><strong>Value:</strong> ${this.formatNumber(anomaly.value, 2)}</p>
                    <p><strong>Expected:</strong> ${this.formatNumber(anomaly.expected, 2)}</p>
                    <p><strong>Deviation:</strong> ${this.formatNumber(anomaly.deviation, 2)}%</p>
                </div>
            `;
            list.appendChild(card);
        });

        if (anomalies.length > 20) {
            const moreCard = document.createElement('div');
            moreCard.className = 'anomaly-card more-card';
            moreCard.innerHTML = `<p>... and ${anomalies.length - 20} more anomalies</p>`;
            list.appendChild(moreCard);
        }
    }

    displayPredictions(results) {
        const predictions = results.predictions || [];
        const grid = document.getElementById('predictions');
        grid.innerHTML = '';

        if (predictions.length === 0) return;

        predictions.slice(0, 6).forEach((pred, idx) => {
            const card = document.createElement('div');
            card.className = 'prediction-card';
            card.innerHTML = `
                <h4><i class="fas fa-cube"></i> Equipment ${idx + 1}</h4>
                <div class="pred-metrics">
                    <div class="pred-metric">
                        <span>Temperature</span>
                        <span>${this.formatNumber(pred.temperature, 1)}°C</span>
                    </div>
                    <div class="pred-metric">
                        <span>Confidence</span>
                        <span>${(pred.confidence * 100).toFixed(0)}%</span>
                    </div>
                    <div class="pred-metric">
                        <span>Status</span>
                        <span class="${pred.status}">${pred.status}</span>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    exportResults(format) {
        if (!this.analysisResults) {
            this.showError('No analysis results to export');
            return;
        }

        if (format === 'csv') {
            this.exportAsCSV();
        } else if (format === 'json') {
            this.exportAsJSON();
        } else if (format === 'pdf') {
            this.showError('PDF export coming soon');
        }
    }

    exportAsCSV() {
        const results = this.analysisResults;
        let csv = 'BPP Analysis Results\n\n';
        
        // Summary
        csv += 'Summary Metrics\n';
        const summary = results.summary || {};
        csv += `Data Quality,${summary.data_quality}\n`;
        csv += `Missing Values,${summary.missing_values}\n`;
        csv += `Anomalies Detected,${summary.anomalies_detected}\n`;
        csv += `Model Accuracy,${summary.model_accuracy}\n\n`;

        // Temperature analysis
        csv += 'Temperature Analysis\n';
        const temp = results.temperature_analysis || {};
        csv += `Mean,${temp.mean}\n`;
        csv += `Std Dev,${temp.std}\n`;
        csv += `Out of Range Count,${temp.out_of_range_count}\n\n`;

        // Feature importance
        csv += 'Feature,Importance\n';
        (results.feature_importance || []).forEach(f => {
            csv += `${f.feature},${f.importance}\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv' });
        this.downloadFile(blob, `bpp-analysis-${Date.now()}.csv`);
    }

    exportAsJSON() {
        const json = JSON.stringify(this.analysisResults, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        this.downloadFile(blob, `bpp-analysis-${Date.now()}.json`);
    }

    downloadFile(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    showLoading(show) {
        const loading = document.getElementById('loadingState');
        if (show) {
            loading.style.display = 'block';
            document.getElementById('analysisResults').style.display = 'none';
        } else {
            loading.style.display = 'none';
        }
    }

    showError(message) {
        const errorDiv = document.getElementById('uploadError');
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        const successDiv = document.getElementById('uploadSuccess');
        successDiv.style.display = 'none';
        
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }

    showSuccess(message) {
        const successDiv = document.getElementById('uploadSuccess');
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        const errorDiv = document.getElementById('uploadError');
        errorDiv.style.display = 'none';
        
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 5000);
    }

    loadFilesProcessed() {
        // Try to load from localStorage if available
        const stored = localStorage.getItem('bppFilesProcessed');
        if (stored) {
            this.filesProcessed = parseInt(stored);
            document.getElementById('filesProcessed').textContent = this.filesProcessed;
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    formatNumber(num, decimals = 2) {
        if (isNaN(num)) return '-';
        return parseFloat(num).toFixed(decimals);
    }
}
