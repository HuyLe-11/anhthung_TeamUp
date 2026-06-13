import type { Task, ContributionData, GroupMember } from '@/types';

/**
 * Tính tỷ lệ đóng góp của từng thành viên trong nhóm.
 * 
 * Thuật toán:
 * 1. Với mỗi member → lấy tất cả task được giao
 * 2. Tính trung bình cộng progress của các task đó
 * 3. Normalize thành % tổng (tổng tất cả = 100%)
 */
export function calculateContributions(
  tasks: Task[],
  members: GroupMember[]
): ContributionData[] {
  const contributions: ContributionData[] = members.map((member) => {
    const memberTasks = tasks.filter((t) => t.assigned_to === member.user_id);
    const tasksCount = memberTasks.length;
    const tasksDone = memberTasks.filter((t) => t.status === 'done').length;

    let avgProgress = 0;
    if (tasksCount > 0) {
      avgProgress = memberTasks.reduce((sum, t) => sum + t.progress, 0) / tasksCount;
    }

    return {
      user_id: member.user_id,
      name: member.user?.name || 'Unknown',
      avg_progress: Math.round(avgProgress),
      percentage: 0, // Will be calculated below
      tasks_count: tasksCount,
      tasks_done: tasksDone,
    };
  });

  // Normalize to 100%
  const totalProgress = contributions.reduce((sum, c) => sum + c.avg_progress, 0);
  if (totalProgress > 0) {
    contributions.forEach((c) => {
      c.percentage = Math.round((c.avg_progress / totalProgress) * 100);
    });
  } else if (contributions.length > 0) {
    // If no progress, distribute equally
    const equal = Math.round(100 / contributions.length);
    contributions.forEach((c) => {
      c.percentage = equal;
    });
  }

  return contributions.sort((a, b) => b.percentage - a.percentage);
}

/**
 * Lấy màu cho biểu đồ đóng góp
 */
export const CHART_COLORS = [
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f59e0b', // amber
  '#22c55e', // green
  '#3b82f6', // blue
  '#ef4444', // red
];
