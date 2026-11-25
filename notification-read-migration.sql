USE borrowing_system;

ALTER TABLE notification
    ADD COLUMN isRead TINYINT(1) NOT NULL DEFAULT 0;
