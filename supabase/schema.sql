-- ============================================================================
-- TeamUp - Database Schema
-- Tạo bảng dữ liệu và chính sách bảo mật (RLS) cho ứng dụng TeamUp
-- Chạy file này trong Supabase SQL Editor để khởi tạo database
-- ============================================================================

-- Bật UUID extension (Supabase thường bật sẵn, nhưng để chắc chắn)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. BẢNG USERS - Thông tin người dùng, liên kết với Supabase Auth
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  email      TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE users IS 'Bảng người dùng - liên kết 1:1 với auth.users của Supabase';

-- ============================================================================
-- 2. BẢNG GROUPS - Nhóm dự án / nhóm học tập
-- ============================================================================
CREATE TABLE IF NOT EXISTS groups (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name       TEXT NOT NULL,
  class_name       TEXT,                                                    -- Tên lớp / môn học
  leader_id        UUID NOT NULL REFERENCES users(id),
  invite_code      TEXT UNIQUE DEFAULT substr(md5(random()::text), 1, 8),   -- Mã mời 8 ký tự
  peer_review_open BOOLEAN DEFAULT FALSE,                                   -- Mở/đóng đánh giá chéo
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE groups IS 'Nhóm dự án - mỗi nhóm có 1 trưởng nhóm và mã mời riêng';

-- ============================================================================
-- 3. BẢNG GROUP_MEMBERS - Thành viên trong nhóm
-- ============================================================================
CREATE TABLE IF NOT EXISTS group_members (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id  UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role      TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(group_id, user_id)  -- Mỗi user chỉ tham gia 1 nhóm 1 lần
);

COMMENT ON TABLE group_members IS 'Bảng thành viên nhóm - lưu vai trò leader/member';

-- ============================================================================
-- 4. BẢNG TASKS - Công việc / nhiệm vụ trong nhóm
-- ============================================================================
CREATE TABLE IF NOT EXISTS tasks (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id             UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  assigned_to          UUID REFERENCES users(id),                                           -- Người được giao (có thể NULL nếu chưa giao)
  task_name            TEXT NOT NULL,
  description          TEXT,
  deadline             TIMESTAMPTZ,
  difficulty           INTEGER DEFAULT 3 CHECK (difficulty BETWEEN 1 AND 5),                -- Độ khó: 1 (dễ) → 5 (khó)
  estimated_hours      NUMERIC(5,1),                                                        -- Số giờ ước tính
  progress             INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),                -- Tiến độ: 0% → 100%
  status               TEXT DEFAULT 'todo' CHECK (status IN ('todo','in_progress','pending_review','done')),
  last_progress_update TIMESTAMPTZ DEFAULT NOW(),                                           -- Lần cập nhật tiến độ gần nhất
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE tasks IS 'Công việc trong nhóm - theo dõi tiến độ và trạng thái';

-- ============================================================================
-- 5. BẢNG SUBMISSIONS - Bài nộp / file đính kèm cho công việc
-- ============================================================================
CREATE TABLE IF NOT EXISTS submissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id      UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES users(id),
  file_url     TEXT NOT NULL,
  file_name    TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE submissions IS 'Bài nộp - lưu file đính kèm cho mỗi công việc';

-- ============================================================================
-- 6. BẢNG PEER_REVIEWS - Đánh giá chéo giữa các thành viên
-- ============================================================================
CREATE TABLE IF NOT EXISTS peer_reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES users(id),    -- Người đánh giá
  reviewee_id UUID NOT NULL REFERENCES users(id),    -- Người được đánh giá
  score       INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),  -- Điểm: 1 → 5
  comment     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(group_id, reviewer_id, reviewee_id)  -- Mỗi cặp reviewer-reviewee chỉ đánh giá 1 lần/nhóm
);

COMMENT ON TABLE peer_reviews IS 'Đánh giá chéo - thành viên đánh giá lẫn nhau trong nhóm';

-- ============================================================================
-- 7. BẢNG NOTIFICATIONS - Thông báo cho người dùng
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id   UUID REFERENCES groups(id),
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  type       TEXT DEFAULT 'info' CHECK (type IN ('info','warning','success','error')),
  is_read    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE notifications IS 'Thông báo - gửi cảnh báo tiến độ, nhắc nhở, v.v.';

-- ============================================================================
-- INDEX - Tối ưu truy vấn thường dùng
-- ============================================================================

-- Tìm thành viên theo nhóm
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id  ON group_members(user_id);

-- Tìm công việc theo nhóm và người được giao
CREATE INDEX IF NOT EXISTS idx_tasks_group_id    ON tasks(group_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);

-- Tìm bài nộp theo công việc
CREATE INDEX IF NOT EXISTS idx_submissions_task_id ON submissions(task_id);

-- Tìm đánh giá theo nhóm
CREATE INDEX IF NOT EXISTS idx_peer_reviews_group_id ON peer_reviews(group_id);

-- Tìm thông báo chưa đọc theo user
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread  ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Tìm nhóm theo mã mời
CREATE INDEX IF NOT EXISTS idx_groups_invite_code ON groups(invite_code);


-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - Chính sách bảo mật hàng
-- ============================================================================

-- ---------- USERS ----------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_select" ON users;
CREATE POLICY "users_select" ON users
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "users_insert" ON users;
CREATE POLICY "users_insert" ON users
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "users_update" ON users;
CREATE POLICY "users_update" ON users
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);


-- ---------- GROUPS ----------
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "groups_select" ON groups;
CREATE POLICY "groups_select" ON groups
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "groups_insert" ON groups;
CREATE POLICY "groups_insert" ON groups
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = leader_id);

DROP POLICY IF EXISTS "groups_update" ON groups;
CREATE POLICY "groups_update" ON groups
  FOR UPDATE TO authenticated
  USING (auth.uid() = leader_id)
  WITH CHECK (auth.uid() = leader_id);


-- ---------- GROUP_MEMBERS ----------
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "group_members_select" ON group_members;
CREATE POLICY "group_members_select" ON group_members
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "group_members_insert" ON group_members;
CREATE POLICY "group_members_insert" ON group_members
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "group_members_delete" ON group_members;
CREATE POLICY "group_members_delete" ON group_members
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);


-- ---------- TASKS ----------
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tasks_select" ON tasks;
CREATE POLICY "tasks_select" ON tasks
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "tasks_insert" ON tasks;
CREATE POLICY "tasks_insert" ON tasks
  FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "tasks_update" ON tasks;
CREATE POLICY "tasks_update" ON tasks
  FOR UPDATE TO authenticated
  USING (true);

DROP POLICY IF EXISTS "tasks_delete" ON tasks;
CREATE POLICY "tasks_delete" ON tasks
  FOR DELETE TO authenticated
  USING (true);


-- ---------- SUBMISSIONS ----------
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "submissions_select" ON submissions;
CREATE POLICY "submissions_select" ON submissions
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "submissions_insert" ON submissions;
CREATE POLICY "submissions_insert" ON submissions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);


-- ---------- PEER_REVIEWS ----------
ALTER TABLE peer_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "peer_reviews_select" ON peer_reviews;
CREATE POLICY "peer_reviews_select" ON peer_reviews
  FOR SELECT TO authenticated
  USING (
    auth.uid() = reviewee_id
    OR EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = peer_reviews.group_id
        AND groups.leader_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "peer_reviews_insert" ON peer_reviews;
CREATE POLICY "peer_reviews_insert" ON peer_reviews
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = reviewer_id);


-- ---------- NOTIFICATIONS ----------
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select" ON notifications;
CREATE POLICY "notifications_select" ON notifications
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update" ON notifications;
CREATE POLICY "notifications_update" ON notifications
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert" ON notifications;
CREATE POLICY "notifications_insert" ON notifications
  FOR INSERT TO authenticated
  WITH CHECK (true);


-- ============================================================================
-- HOÀN TẤT! Schema đã sẵn sàng sử dụng.
-- Tiếp theo: chạy file cron_reminder.sql để cài đặt nhắc nhở tự động.
-- ============================================================================
