<?php
require_once 'config.php';

$conn = getDBConnection();
if (!$conn) {
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

try {
    // Get upcoming events (future dates)
    $upcomingSql = "SELECT * FROM events WHERE event_date >= CURDATE() ORDER BY event_date LIMIT 3";
    $upcomingResult = $conn->query($upcomingSql);
    
    $upcomingEvents = [];
    while ($row = $upcomingResult->fetch_assoc()) {
        $row['date'] = $row['event_date'];
        $row['time'] = $row['event_time'];
        $row['seats'] = (int)$row['total_seats'];
        $row['registered'] = (int)$row['registered_seats'];
        $row['id'] = (string)$row['id'];
        unset($row['event_date'], $row['event_time']);
        $upcomingEvents[] = $row;
    }
    
    // Get all events
    $allSql = "SELECT * FROM events ORDER BY event_date";
    $allResult = $conn->query($allSql);
    
    $allEvents = [];
    while ($row = $allResult->fetch_assoc()) {
        $row['date'] = $row['event_date'];
        $row['time'] = $row['event_time'];
        $row['seats'] = (int)$row['total_seats'];
        $row['registered'] = (int)$row['registered_seats'];
        $row['id'] = (string)$row['id'];
        unset($row['event_date'], $row['event_time']);
        $allEvents[] = $row;
    }
    
    // Get past events
    $pastSql = "SELECT id, title, event_date as date, description, category FROM events 
                WHERE event_date < CURDATE() ORDER BY event_date DESC";
    $pastResult = $conn->query($pastSql);
    
    $pastEvents = [];
    while ($row = $pastResult->fetch_assoc()) {
        $row['id'] = 'p' . $row['id']; // Add 'p' prefix for past events
        $row['icon'] = getEventIcon($row['category']);
        $pastEvents[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'upcoming' => $upcomingEvents,
        'all' => $allEvents,
        'past' => $pastEvents
    ]);
    
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
} finally {
    $conn->close();
}

function getEventIcon($category) {
    switch ($category) {
        case 'book-club': return 'users';
        case 'reading': return 'microphone';
        case 'workshop': return 'pen-nib';
        default: return 'calendar';
    }
}
?>