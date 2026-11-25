<?php

session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['studentID'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Sign in as a student to manage notifications.']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode(['error' => 'Use POST to delete a notification.']);
    exit;
}

$notificationID = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);
if (!$notificationID || $notificationID < 1) {
    http_response_code(400);
    echo json_encode(['error' => 'A valid notification ID is required.']);
    exit;
}

require_once __DIR__ . '/dbconn.php';

try {
    $studentID = (string) $_SESSION['studentID'];
    $statement = $config->conn->prepare(
        'DELETE FROM notification WHERE notificationID = ? AND studentID = ?'
    );
    $statement->bind_param('is', $notificationID, $studentID);
    $statement->execute();
    $deleted = $statement->affected_rows;
    $statement->close();

    if ($deleted === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Notification was not found.']);
        exit;
    }

    echo json_encode(['success' => true]);
} catch (mysqli_sql_exception $exception) {
    error_log($exception->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Unable to delete notification.']);
} finally {
    $config->conn->close();
}
