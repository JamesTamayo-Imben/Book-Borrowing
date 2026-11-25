<?php

session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['studentID'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Sign in as a student to update notifications.']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode(['error' => 'Use POST to update notification read status.']);
    exit;
}

require_once __DIR__ . '/dbconn.php';

try {
    $studentID = (string) $_SESSION['studentID'];
    if (isset($_POST['all']) && $_POST['all'] === '1') {
        $statement = $config->conn->prepare(
            'UPDATE notification SET isRead = 1 WHERE studentID = ? AND isRead = 0'
        );
        $statement->bind_param('s', $studentID);
    } else {
        $notificationID = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);
        if (!$notificationID || $notificationID < 1) {
            http_response_code(400);
            echo json_encode(['error' => 'A valid notification ID is required.']);
            exit;
        }

        $statement = $config->conn->prepare(
            'UPDATE notification SET isRead = 1
             WHERE notificationID = ? AND studentID = ? AND isRead = 0'
        );
        $statement->bind_param('is', $notificationID, $studentID);
    }

    $statement->execute();
    $updated = $statement->affected_rows;
    $statement->close();
    echo json_encode(['success' => true, 'updated' => $updated]);
} catch (mysqli_sql_exception $exception) {
    error_log($exception->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Unable to update notification read status.']);
} finally {
    $config->conn->close();
}
