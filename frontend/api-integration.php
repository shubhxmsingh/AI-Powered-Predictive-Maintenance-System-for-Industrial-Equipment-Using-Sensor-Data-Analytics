<?php
/**
 * PHP Integration Example for Predictive Maintenance System
 * This file demonstrates how to integrate the Python backend with PHP
 */

// Configuration
define('API_BASE_URL', 'http://localhost:5000/api');
define('API_TIMEOUT', 30);

/**
 * API Client Class
 */
class PredictiveMaintenanceAPI {
    private $baseUrl;
    private $timeout;
    
    public function __construct($baseUrl = API_BASE_URL, $timeout = API_TIMEOUT) {
        $this->baseUrl = rtrim($baseUrl, '/');
        $this->timeout = $timeout;
    }
    
    /**
     * Make HTTP request to API
     */
    private function makeRequest($endpoint, $method = 'GET', $data = null) {
        $url = $this->baseUrl . $endpoint;
        
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, $this->timeout);
        
        if ($method === 'POST') {
            curl_setopt($ch, CURLOPT_POST, true);
            if ($data) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
                curl_setopt($ch, CURLOPT_HTTPHEADER, [
                    'Content-Type: application/json',
                    'Content-Length: ' . strlen(json_encode($data))
                ]);
            }
        }
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            return [
                'success' => false,
                'error' => $error
            ];
        }
        
        $result = json_decode($response, true);
        
        return [
            'success' => ($httpCode >= 200 && $httpCode < 300),
            'data' => $result,
            'http_code' => $httpCode
        ];
    }
    
    /**
     * Check API health
     */
    public function checkHealth() {
        return $this->makeRequest('/health');
    }
    
    /**
     * Get equipment status
     */
    public function getEquipmentStatus($equipmentId = null) {
        $endpoint = '/equipment/status';
        if ($equipmentId) {
            $endpoint .= '?equipment_id=' . urlencode($equipmentId);
        }
        return $this->makeRequest($endpoint);
    }
    
    /**
     * Send sensor data
     */
    public function sendSensorData($data) {
        return $this->makeRequest('/sensor-data', 'POST', $data);
    }
    
    /**
     * Get alerts
     */
    public function getAlerts() {
        return $this->makeRequest('/alerts');
    }
    
    /**
     * Predict maintenance
     */
    public function predictMaintenance($equipmentId) {
        return $this->makeRequest('/predict', 'POST', [
            'equipment_id' => $equipmentId
        ]);
    }
    
    /**
     * Get analytics trends
     */
    public function getTrends($equipmentId = null, $hours = 24) {
        $endpoint = '/analytics/trends?hours=' . $hours;
        if ($equipmentId) {
            $endpoint .= '&equipment_id=' . urlencode($equipmentId);
        }
        return $this->makeRequest($endpoint);
    }
}

/**
 * Example Usage
 */

// Initialize API client
$api = new PredictiveMaintenanceAPI();

// Example 1: Check API health
$health = $api->checkHealth();
if ($health['success']) {
    echo "✓ API is healthy\n";
    print_r($health['data']);
} else {
    echo "✗ API is unreachable: " . $health['error'] . "\n";
}

// Example 2: Get all equipment status
$status = $api->getEquipmentStatus();
if ($status['success']) {
    echo "\n✓ Equipment Status:\n";
    foreach ($status['data']['equipment'] as $equipment) {
        echo sprintf(
            "  - %s: %s (Health: %.1f%%)\n",
            $equipment['equipment_id'],
            strtoupper($equipment['status']),
            $equipment['health_score']
        );
    }
}

// Example 3: Send sensor data
$sensorData = [
    'equipment_id' => 'PUMP_001',
    'temperature' => 75.5,
    'vibration' => 0.6,
    'pressure' => 102.3,
    'rpm' => 1520,
    'timestamp' => date('c')
];

$response = $api->sendSensorData($sensorData);
if ($response['success']) {
    echo "\n✓ Sensor data sent successfully\n";
    
    // Check for anomalies
    if ($response['data']['anomaly']['is_anomaly']) {
        echo "  ⚠ Anomaly detected: " . $response['data']['anomaly']['message'] . "\n";
    }
}

// Example 4: Get alerts
$alerts = $api->getAlerts();
if ($alerts['success']) {
    $alertCount = count($alerts['data']['alerts']);
    echo "\n✓ Active Alerts: $alertCount\n";
    
    foreach ($alerts['data']['alerts'] as $alert) {
        echo sprintf(
            "  [%s] %s: %s\n",
            strtoupper($alert['severity']),
            $alert['equipment_id'],
            $alert['message']
        );
    }
}

// Example 5: Predict maintenance
$prediction = $api->predictMaintenance('PUMP_001');
if ($prediction['success']) {
    $pred = $prediction['data']['prediction'];
    echo "\n✓ Maintenance Prediction for PUMP_001:\n";
    echo "  - Failure Probability: " . ($pred['failure_probability'] * 100) . "%\n";
    echo "  - Health Score: " . $pred['health_score'] . "%\n";
    echo "  - Status: " . strtoupper($pred['status']) . "\n";
    echo "  - Next Maintenance: " . $pred['next_maintenance_date'] . "\n";
}

// Example 6: Database Integration
/**
 * Store sensor data in MySQL database
 */
function storeSensorDataInDB($sensorData) {
    try {
        $pdo = new PDO('mysql:host=localhost;dbname=maintenance_db', 'username', 'password');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        
        $sql = "INSERT INTO sensor_readings 
                (equipment_id, temperature, vibration, pressure, rpm, timestamp) 
                VALUES (:equipment_id, :temperature, :vibration, :pressure, :rpm, :timestamp)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':equipment_id' => $sensorData['equipment_id'],
            ':temperature' => $sensorData['temperature'],
            ':vibration' => $sensorData['vibration'],
            ':pressure' => $sensorData['pressure'],
            ':rpm' => $sensorData['rpm'],
            ':timestamp' => $sensorData['timestamp']
        ]);
        
        return true;
    } catch (PDOException $e) {
        error_log("Database error: " . $e->getMessage());
        return false;
    }
}

// Example 7: Webhook for real-time alerts
/**
 * Endpoint to receive webhook notifications from the system
 */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['webhook'])) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if ($data['type'] === 'alert') {
        // Handle alert
        $severity = $data['severity'];
        $message = $data['message'];
        
        // Send email notification
        mail(
            'maintenance@company.com',
            "Equipment Alert: $severity",
            $message
        );
        
        // Log to file
        file_put_contents(
            'alerts.log',
            date('Y-m-d H:i:s') . " - $severity: $message\n",
            FILE_APPEND
        );
        
        http_response_code(200);
        echo json_encode(['status' => 'received']);
    }
}

?>
