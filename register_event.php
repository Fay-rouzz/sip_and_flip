<?php
require_once 'config.php';

$conn = getDBConnection();
if (!$conn) {
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

try {
    // Get POST data
    $event_id = $_POST['event_id'] ?? 0;
    $name = $_POST['name'] ?? '';
    $email = $_POST['email'] ?? '';
    $phone = $_POST['phone'] ?? '';
    $guests = $_POST['guests'] ?? 1;
    $comments = $_POST['comments'] ?? '';
    
    // Validate required fields
    if (empty($event_id) || empty($name) || empty($email)) {
        echo json_encode(['error' => 'Required fields are missing']);
        exit;
    }
    
    // Check if event exists and has available seats
    $checkStmt = $conn->prepare("SELECT total_seats, registered_seats FROM events WHERE id = ?");
    $checkStmt->bind_param("i", $event_id);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();
    
    if ($checkResult->num_rows === 0) {
        echo json_encode(['error' => 'Event not found']);
        exit;
    }
    
    $event = $checkResult->fetch_assoc();
    $availableSeats = $event['total_seats'] - $event['registered_seats'];
    
    if ($availableSeats <= 0) {
        echo json_encode(['error' => 'No seats available']);
        exit;
    }
    
    // Insert registration
    $stmt = $conn->prepare("INSERT INTO event_registrations (event_id, name, email, phone, guests, comments) 
                           VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("isssis", $event_id, $name, $email, $phone, $guests, $comments);
    
    if ($stmt->execute()) {
        // Update registered seats count
        $updateStmt = $conn->prepare("UPDATE events SET registered_seats = registered_seats + 1 WHERE id = ?");
        $updateStmt->bind_param("i", $event_id);
        $updateStmt->execute();
        $updateStmt->close();
        
        echo json_encode(['success' => true, 'message' => 'Registration successful']);
    } else {
        echo json_encode(['error' => 'Failed to register']);
    }
    
    $stmt->close();
    $checkStmt->close();
    
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
} finally {
    $conn->close();
}
?>