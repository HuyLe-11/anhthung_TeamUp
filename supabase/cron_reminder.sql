-- ============================================================================
-- TeamUp - Cron Reminder & Trigger tự động
-- File này chứa:
--   1. Function nhắc nhở khi tiến độ bị đóng băng > 3 ngày
--   2. Trigger tự động cập nhật last_progress_update khi thay đổi progress
-- Chạy file này trong Supabase SQL Editor SAU KHI đã chạy schema.sql
-- ============================================================================


-- ============================================================================
-- 1. TRIGGER: Tự động cập nhật last_progress_update khi progress thay đổi
-- ============================================================================

-- Hàm trigger - chạy mỗi khi cột progress trong bảng tasks bị thay đổi
CREATE OR REPLACE FUNCTION fn_update_last_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- Chỉ cập nhật timestamp khi giá trị progress thực sự thay đổi
  IF NEW.progress IS DISTINCT FROM OLD.progress THEN
    NEW.last_progress_update := NOW();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION fn_update_last_progress()
  IS 'Trigger function: tự động ghi nhận thời điểm cập nhật tiến độ gần nhất';

-- Gắn trigger vào bảng tasks
DROP TRIGGER IF EXISTS trg_update_last_progress ON tasks;
CREATE TRIGGER trg_update_last_progress
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION fn_update_last_progress();


-- ============================================================================
-- 2. FUNCTION: Gửi thông báo nhắc nhở khi tiến độ đóng băng > 3 ngày
-- ============================================================================

-- Hàm này tìm tất cả task đang in_progress mà đã > 3 ngày không cập nhật,
-- sau đó tạo thông báo cảnh báo cho người được giao task đó.
CREATE OR REPLACE FUNCTION fn_remind_stale_tasks()
RETURNS void AS $$
DECLARE
  stale_task RECORD;
BEGIN
  -- Duyệt qua tất cả task bị "đóng băng" (in_progress + > 3 ngày không cập nhật)
  FOR stale_task IN
    SELECT
      t.id         AS task_id,
      t.task_name,
      t.assigned_to,
      t.group_id
    FROM tasks t
    WHERE t.status = 'in_progress'
      AND t.assigned_to IS NOT NULL
      AND t.last_progress_update < NOW() - INTERVAL '3 days'
  LOOP
    -- Tạo thông báo cảnh báo cho người được giao
    INSERT INTO notifications (user_id, group_id, title, message, type)
    VALUES (
      stale_task.assigned_to,
      stale_task.group_id,
      'Cảnh báo tiến độ',
      'Tiến độ công việc "' || stale_task.task_name || '" của bạn đang bị đóng băng 3 ngày qua. Vui lòng cập nhật!',
      'warning'
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION fn_remind_stale_tasks()
  IS 'Gửi thông báo nhắc nhở cho task bị đóng băng > 3 ngày. Nên chạy hàng ngày qua pg_cron.';


-- ============================================================================
-- 3. CÀI ĐẶT PG_CRON - Chạy nhắc nhở tự động mỗi ngày
-- ============================================================================

-- ⚠️  pg_cron cần được bật trong Supabase Dashboard:
--     Database → Extensions → tìm "pg_cron" → Enable
--
-- Sau khi bật pg_cron, chạy lệnh sau để lên lịch nhắc nhở hàng ngày lúc 8:00 sáng (UTC+7 = 1:00 UTC):
--
--   SELECT cron.schedule(
--     'remind-stale-tasks',           -- Tên job
--     '0 1 * * *',                    -- Chạy lúc 01:00 UTC (= 08:00 VN) mỗi ngày
--     $$ SELECT fn_remind_stale_tasks(); $$
--   );
--
-- Để xem danh sách job đã lên lịch:
--   SELECT * FROM cron.job;
--
-- Để huỷ job:
--   SELECT cron.unschedule('remind-stale-tasks');
--


-- ============================================================================
-- HOÀN TẤT! Trigger và function nhắc nhở đã sẵn sàng.
-- Nhớ bật pg_cron extension và chạy lệnh schedule ở trên để kích hoạt.
-- ============================================================================
