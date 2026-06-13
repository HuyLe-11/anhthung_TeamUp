import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { calculateContributions } from '@/utils/contribution';
import { exportReport } from '@/utils/exportReport';
import Card, { CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { FileSpreadsheet, Download, ShieldAlert, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Task, Submission, GroupMember } from '@/types';

export default function ReportPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [groupInfo, setGroupInfo] = useState<any>(null);
  const [reportData, setReportData] = useState<any>(null);

  useEffect(() => {
    const fetchReportData = async () => {
      if (!groupId || !user) return;
      setLoading(true);

      try {
        // 1. Fetch group to check leader
        const { data: group } = await supabase
          .from('groups')
          .select('*')
          .eq('id', groupId)
          .single();

        if (!group) throw new Error('Không tìm thấy nhóm');
        
        if (group.leader_id !== user.id) {
          toast.error('Chỉ trưởng nhóm mới có quyền xuất báo cáo');
          navigate(`/groups/${groupId}`);
          return;
        }
        
        setGroupInfo(group);

        // 2. Fetch all required data in parallel
        const [
          { data: members },
          { data: tasks },
          { data: submissions },
          { data: reviews }
        ] = await Promise.all([
          supabase.from('group_members').select('*, user:users(*)').eq('group_id', groupId),
          supabase.from('tasks').select('*').eq('group_id', groupId),
          supabase.from('submissions').select('*, task:tasks(*)').in('task_id', (await supabase.from('tasks').select('id').eq('group_id', groupId)).data?.map(t => t.id) || []),
          supabase.from('peer_reviews').select('*, reviewer:users!peer_reviews_reviewer_id_fkey(*), reviewee:users!peer_reviews_reviewee_id_fkey(*)').eq('group_id', groupId)
        ]);

        // Process data
        const contributions = calculateContributions((tasks as Task[]) || [], (members as GroupMember[]) || []);
        
        // Process submissions
        const processedSubs = (submissions || []).map(s => ({
          ...s,
          task_name: s.task?.task_name,
          deadline: s.task?.deadline
        }));

        // Process peer reviews
        const reviewSummaries: Record<string, { total: number, count: number, name: string }> = {};
        members?.forEach(m => {
          reviewSummaries[m.user_id] = { total: 0, count: 0, name: m.user.name };
        });
        
        reviews?.forEach(r => {
          if (reviewSummaries[r.reviewee_id]) {
            reviewSummaries[r.reviewee_id].total += r.score;
            reviewSummaries[r.reviewee_id].count += 1;
          }
        });

        const peerReviewData = Object.values(reviewSummaries).map(r => ({
          name: r.name,
          avg_score: r.count > 0 ? r.total / r.count : 0,
          review_count: r.count
        }));

        setReportData({
          groupName: group.group_name,
          contributions,
          tasks: tasks || [],
          submissions: processedSubs,
          peerReviews: peerReviewData
        });

      } catch (error: any) {
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, [groupId, user, navigate]);

  const handleExport = () => {
    if (!reportData) return;
    setIsExporting(true);
    try {
      exportReport(reportData);
      toast.success('Đã xuất file báo cáo!');
    } catch (error) {
      toast.error('Lỗi khi xuất file');
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang chuẩn bị báo cáo...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 bg-accent-primary/10 rounded-xl flex items-center justify-center">
          <FileSpreadsheet className="w-6 h-6 text-accent-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Báo cáo tổng kết</h1>
          <p className="text-sm text-text-secondary">Nhóm: {groupInfo?.group_name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card glass>
          <CardHeader>
            <CardTitle>Tổng quan dữ liệu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-border">
              <span className="text-text-secondary">Thành viên:</span>
              <span className="font-bold">{reportData?.contributions.length}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border">
              <span className="text-text-secondary">Tổng số Tasks:</span>
              <span className="font-bold">{reportData?.tasks.length}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border">
              <span className="text-text-secondary">File đã nộp:</span>
              <span className="font-bold">{reportData?.submissions.length}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-text-secondary">Lượt đánh giá (Peer Review):</span>
              <span className="font-bold">{reportData?.peerReviews.reduce((sum: number, r: any) => sum + r.review_count, 0)}</span>
            </div>
          </CardContent>
        </Card>

        <Card glass className="border-accent-primary/30">
          <CardContent className="p-8 flex flex-col items-center justify-center text-center h-full">
            <ShieldAlert className="w-12 h-12 text-accent-primary mb-4" />
            <h3 className="font-semibold mb-2">Xuất báo cáo Excel</h3>
            <p className="text-sm text-text-secondary mb-6">
              File Excel bao gồm: tỷ lệ đóng góp chi tiết, lịch sử nộp bài (log-work) và điểm đánh giá thái độ.
            </p>
            <Button 
              size="lg" 
              leftIcon={<Download className="w-5 h-5" />} 
              onClick={handleExport}
              isLoading={isExporting}
            >
              Tải xuống Excel
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
