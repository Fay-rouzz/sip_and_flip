<?php
// Database configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'sipflip_db');
define('DB_USER', 'root');
define('DB_PASSWORD', ''); // Empty by default in XAMPP

// Create connection
function getDBConnection() {
    try {
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASSWORD, DB_NAME);
        
        // Check connection
        if ($conn->connect_error) {
            throw new Exception("Connection failed: " . $conn->connect_error);
        }
        
        return $conn;
    } catch (Exception $e) {
        // Log error for debugging
        error_log("Database connection error: " . $e->getMessage());
        return null;
    }
}

// Set headers for API responses
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
?>