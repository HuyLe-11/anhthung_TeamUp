import { utils, writeFile } from 'xlsx';
import type { Task, Submission, ContributionData } from '@/types';

interface PeerReviewSummary {
  name: string;
  avg_score: number;
  review_count: number;
}

interface ReportData {
  groupName: string;
  contributions: ContributionData[];
  tasks: Task[];
  submissions: (Submission & { task_name?: string; deadline?: string })[];
  peerReviews: PeerReviewSummary[];
}

export function exportReport(data: ReportData) {
  const wb = utils.book_new();

  // =============================================
  // Sheet 1: Contribution Summary (% Đóng góp)
  // =============================================
  const contribRows = data.contributions.map((c) => ({
    'Thành viên': c.name,
    '% Đóng góp': c.percentage,
    'Tiến độ TB (%)': c.avg_progress,
    'Số task': c.tasks_count,
    'Task hoàn thành': c.tasks_done,
  }));
  const ws1 = utils.json_to_sheet(contribRows);
  ws1['!cols'] = [
    { wch: 25 }, { wch: 12 }, { wch: 15 }, { wch: 10 }, { wch: 18 },
  ];
  utils.book_append_sheet(wb, ws1, 'Đóng góp');

  // =============================================
  // Sheet 2: Submission Log (Lịch sử nộp bài)
  // =============================================
  const subRows = data.submissions.map((s) => {
    const submittedAt = new Date(s.submitted_at);
    const deadline = s.deadline ? new Date(s.deadline) : null;
    const isLate = deadline ? submittedAt > deadline : false;

    return {
      'Task': s.task_name || '',
      'File': s.file_name || s.file_url,
      'Thời gian nộp': submittedAt.toLocaleString('vi-VN'),
      'Hạn chót': deadline ? deadline.toLocaleString('vi-VN') : 'Không có',
      'Trạng thái': isLate ? '⚠️ Trễ hạn' : '✅ Đúng hạn',
    };
  });
  const ws2 = utils.json_to_sheet(subRows);
  ws2['!cols'] = [
    { wch: 30 }, { wch: 30 }, { wch: 22 }, { wch: 22 }, { wch: 15 },
  ];
  utils.book_append_sheet(wb, ws2, 'Lịch sử nộp bài');

  // =============================================
  // Sheet 3: Peer Review Scores (Điểm đánh giá)
  // =============================================
  const reviewRows = data.peerReviews.map((r) => ({
    'Thành viên': r.name,
    'Điểm TB thái độ (1-5)': r.avg_score.toFixed(1),
    'Số lượt đánh giá': r.review_count,
  }));
  const ws3 = utils.json_to_sheet(reviewRows);
  ws3['!cols'] = [
    { wch: 25 }, { wch: 22 }, { wch: 18 },
  ];
  utils.book_append_sheet(wb, ws3, 'Đánh giá ngang hàng');

  // Export
  const fileName = `TeamUp_Report_${data.groupName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  writeFile(wb, fileName);
}
