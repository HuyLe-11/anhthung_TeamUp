export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  created_at: string;
}

export interface Group {
  id: string;
  group_name: string;
  class_name?: string;
  leader_id: string;
  invite_code: string;
  peer_review_open: boolean;
  created_at: string;
  leader?: User;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'leader' | 'member';
  joined_at: string;
  user?: User;
}

export type TaskStatus = 'todo' | 'in_progress' | 'pending_review' | 'done';

export interface Task {
  id: string;
  group_id: string;
  assigned_to?: string;
  task_name: string;
  description?: string;
  deadline?: string;
  difficulty: number;
  estimated_hours?: number;
  progress: number;
  status: TaskStatus;
  last_progress_update: string;
  created_at: string;
  assignee?: User;
}

export interface Submission {
  id: string;
  task_id: string;
  user_id: string;
  file_url: string;
  file_name?: string;
  submitted_at: string;
  user?: User;
}

export interface PeerReview {
  id: string;
  group_id: string;
  reviewer_id: string;
  reviewee_id: string;
  score: number;
  comment?: string;
  created_at: string;
  reviewer?: User;
  reviewee?: User;
}

export type NotificationType = 'info' | 'warning' | 'success' | 'error';

export interface Notification {
  id: string;
  user_id: string;
  group_id?: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

export interface ContributionData {
  user_id: string;
  name: string;
  avg_progress: number;
  percentage: number;
  tasks_count: number;
  tasks_done: number;
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Chưa bắt đầu',
  in_progress: 'Đang thực hiện',
  pending_review: 'Chờ duyệt',
  done: 'Hoàn thành',
};

export const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  todo: 'bg-gray-500',
  in_progress: 'bg-blue-500',
  pending_review: 'bg-amber-500',
  done: 'bg-green-500',
};

export const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Rất dễ',
  2: 'Dễ',
  3: 'Trung bình',
  4: 'Khó',
  5: 'Rất khó',
};
