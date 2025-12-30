<?php
/**
 * receive.php - Newsletter subscription handler
 * Handles AJAX requests from the newsletter subscription form
 */

// Enable error reporting for debugging (remove in production)
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Database configuration
$host = 'localhost';
$dbname = 'sipflip_db';
$username = 'root';
$password = '';

// Set response headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Get the email from POST request
    $email = isset($_POST['newsletterEmail']) ? trim($_POST['newsletterEmail']) : '';
    
    // Validate email
    if (empty($email)) {
        echo json_encode([
            'success' => false,
            'message' => 'Email address is required'
        ]);
        exit;
    }
    
    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode([
            'success' => false,
            'message' => 'Please enter a valid email address'
        ]);
        exit;
    }
    
    // Create database connection
    $conn = new mysqli($host, $username, $password, $dbname);
    
    // Check connection
    if ($conn->connect_error) {
        throw new Exception("Database connection failed: " . $conn->connect_error);
    }
    
    // Check if email already exists
    $check_sql = "SELECT id FROM newsletter_subscribers WHERE email = ?";
    $check_stmt = $conn->prepare($check_sql);
    $check_stmt->bind_param("s", $email);
    $check_stmt->execute();
    $check_stmt->store_result();
    
    if ($check_stmt->num_rows > 0) {
        // Email already subscribed
        echo json_encode([
            'success' => true,
            'message' => "You're already subscribed to our newsletter!"
        ]);
    } else {
        // Insert new subscriber
        $insert_sql = "INSERT INTO newsletter_subscribers (email, subscribed_at) VALUES (?, NOW())";
        $insert_stmt = $conn->prepare($insert_sql);
        $insert_stmt->bind_param("s", $email);
        
        if ($insert_stmt->execute()) {
            echo json_encode([
                'success' => true,
                'message' => 'Thank you for subscribing to our newsletter!'
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'Subscription failed. Please try again later.'
            ]);
        }
        
        $insert_stmt->close();
    }
    
    $check_stmt->close();
    $conn->close();
    
} catch (Exception $e) {
    // Log error for debugging
    error_log("Newsletter subscription error: " . $e->getMessage());
    
    echo json_encode([
        'success' => false,
        'message' => 'An error occurred. Please try again later.'
    ]);
}
?>