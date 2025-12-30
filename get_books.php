<?php
require_once 'config.php';

$conn = getDBConnection();
if (!$conn) {
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

try {
    $sql = "SELECT * FROM books ORDER BY id DESC";
    $result = $conn->query($sql);
    
    $books = [];
    while ($row = $result->fetch_assoc()) {
        // Convert boolean values from database
        $row['isNew'] = (bool)$row['is_new'];
        $row['featured'] = (bool)$row['featured'];
        $row['id'] = (string)$row['id']; // Convert to string to match JSON
        $books[] = $row;
    }
    
    echo json_encode(['success' => true, 'books' => $books]);
    
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
} finally {
    $conn->close();
}
?>