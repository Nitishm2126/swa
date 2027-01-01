-- Add optional check-out timestamp and computed working duration (minutes)
-- to staff_attendance_records while preserving all historical rows intact.
ALTER TABLE staff_attendance_records ADD COLUMN checked_out_at TEXT;
ALTER TABLE staff_attendance_records ADD COLUMN work_minutes INTEGER;
