import { useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTaskDetail } from '@/hooks/useTasks';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import Button from '@/components/ui/Button';
import Card, { CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import ProgressSlider from '@/components/ui/ProgressSlider';
import FileUpload from '@/components/ui/FileUpload';
import { 
  ChevronLeft, Calendar, Clock, User, CheckCircle2, XCircle, 
  FileText, Download, UploadCloud, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { DIFFICULTY_LABELS } from '@/types';

export default function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    task, submissions, loading, 
    updateProgress, submitForReview, approveTask, rejectTask 
  } = useTaskDetail(taskId);

  const [progress, setProgress] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Set initial progress
  useState(() => {
    if (task) setProgress(task.progress);
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang tải công việc...</p>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl text-text-secondary">Không tìm thấy công việc</h2>
        <Button className="mt-4" onClick={() => navigate(-1)}>Quay lại</Button>
      </div>
    );
  }

  const isAssignee = task.assigned_to === user?.id;
  // TODO: we need a way to check if current user is leader. For now, assume if not assignee and can see task, they might be leader. 
  // In a real app we'd fetch group role or leader_id. We'll simplify and allow anyone to approve/reject for demo unless we fetch leader.
  const canApprove = !isAssignee && task.status === 'pending_review';

  const handleProgressChange = async () => {
    if (progress === task.progress) return;
    setIsUpdating(true);
    try {
      await updateProgress(progress);
      toast.success('Đã cập nhật tiến độ');
    } catch (error) {
      toast.error('Lỗi khi cập nhật tiến độ');
      setProgress(task.progress);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      toast.error('Vui lòng chọn file sản phẩm');
      return;
    }
    
    setIsSubmitting(true);
    try {
      // 1. Upload file to Supabase Storage
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${task.id}_${Date.now()}.${fileExt}`;
      const filePath = `submissions/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('submissions')
        .upload(filePath, selectedFile);
        
      if (uploadError) throw uploadError;
      
      // 2. Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('submissions')
        .getPublicUrl(filePath);
        
      // 3. Save submission to DB
      await submitForReview(publicUrl, selectedFile.name, user!.id);
      
      toast.success('Nộp bài thành công!');
      setSelectedFile(null);
    } catch (error: any) {
      toast.error('Lỗi nộp bài: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (confirm('Bạn có chắc chắn muốn duyệt sản phẩm này? Task sẽ được đánh dấu hoàn thành.')) {
      try {
        await approveTask();
        toast.success('Đã duyệt task!');
      } catch {
        toast.error('Lỗi duyệt task');
      }
    }
  };

  const handleReject = async () => {
    if (confirm('Bạn muốn từ chối sản phẩm này? Task sẽ chuyển về trạng thái Đang thực hiện.')) {
      try {
        await rejectTask();
        toast.success('Đã từ chối task!');
      } catch {
        toast.error('Lỗi từ chối task');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
        <ChevronLeft className="w-4 h-4" /> Quay lại
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="md:col-span-2 space-y-6">
          <Card glass>
            <CardContent className="p-6 md:p-8">
              <div className="flex items-center gap-3 mb-4">
                <Badge status={task.status} />
                <span className="text-sm font-medium text-warning bg-warning/10 px-2.5 py-1 rounded-full">
                  Độ khó: {DIFFICULTY_LABELS[task.difficulty]}
                </span>
              </div>
              
              <h1 className="text-2xl sm:text-3xl font-bold text-text-primary mb-4">
                {task.task_name}
              </h1>
              
              {task.description && (
                <div className="prose prose-invert max-w-none">
                  <p className="whitespace-pre-wrap text-text-secondary leading-relaxed">
                    {task.description}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Progress & Submission Section */}
          <Card>
            <CardContent className="p-6 md:p-8 space-y-8">
              {/* Progress Slider */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Tiến độ công việc</h3>
                <ProgressSlider 
                  value={progress !== task.progress ? progress : task.progress} 
                  onChange={setProgress}
                  disabled={!isAssignee || task.status === 'done' || task.status === 'pending_review'}
                />
                
                {isAssignee && progress !== task.progress && (
                  <div className="mt-4 flex justify-end">
                    <Button 
                      size="sm" 
                      onClick={handleProgressChange} 
                      isLoading={isUpdating}
                    >
                      Lưu tiến độ
                    </Button>
                  </div>
                )}
              </div>

              {/* Submission Area */}
              {isAssignee && (progress === 100 || task.progress === 100) && task.status !== 'done' && task.status !== 'pending_review' && (
                <div className="border-t border-border pt-8 animate-slide-up">
                  <h3 className="text-lg font-semibold mb-2">Nộp sản phẩm</h3>
                  <p className="text-sm text-text-secondary mb-4">
                    Tiến độ đạt 100%. Vui lòng đính kèm file kết quả (Slide, tài liệu, mã nguồn...) để Trưởng nhóm duyệt.
                  </p>
                  
                  <FileUpload onFileSelect={setSelectedFile} />
                  
                  <div className="mt-4 flex justify-end">
                    <Button 
                      onClick={handleSubmit} 
                      disabled={!selectedFile}
                      isLoading={isSubmitting}
                      leftIcon={<UploadCloud className="w-4 h-4" />}
                    >
                      Nộp bài & Yêu cầu duyệt
                    </Button>
                  </div>
                </div>
              )}

              {/* Leader Approval Area */}
              {canApprove && (
                <div className="border-t border-warning/30 bg-warning/5 p-6 rounded-xl animate-fade-in mt-6">
                  <h3 className="text-lg font-semibold text-warning mb-2">Chờ duyệt</h3>
                  <p className="text-sm text-text-secondary mb-6">
                    Thành viên đã nộp bài. Vui lòng kiểm tra file đính kèm bên dưới và quyết định.
                  </p>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={handleReject} leftIcon={<XCircle className="w-4 h-4" />}>
                      Từ chối (Làm lại)
                    </Button>
                    <Button className="flex-1 bg-success hover:bg-success/90" onClick={handleApprove} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                      Duyệt (Hoàn thành)
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submissions History */}
          {submissions.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">Lịch sử nộp bài</h3>
                <div className="space-y-4">
                  {submissions.map((sub) => (
                    <div key={sub.id} className="flex items-start justify-between p-4 bg-bg-secondary rounded-xl border border-border">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-accent-primary/10 rounded-lg text-accent-primary mt-0.5">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-medium text-text-primary">{sub.file_name || 'File đính kèm'}</p>
                          <p className="text-xs text-text-muted mt-1">
                            Nộp bởi {sub.user?.name} • {format(new Date(sub.submitted_at), 'dd/MM/yyyy HH:mm', { locale: vi })}
                          </p>
                        </div>
                      </div>
                      <a 
                        href={sub.file_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 text-text-secondary hover:text-accent-primary hover:bg-accent-primary/10 rounded-lg transition-colors"
                      >
                        <Download className="w-5 h-5" />
                      </a>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-6">
              <div>
                <h4 className="text-sm font-medium text-text-secondary mb-3 uppercase tracking-wider">Người thực hiện</h4>
                {task.assignee ? (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center font-bold text-white shadow-lg">
                      {task.assignee.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-text-primary">{task.assignee.name}</p>
                      <p className="text-xs text-text-muted">{task.assignee.email}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-text-muted italic">
                    <User className="w-4 h-4" /> Chưa phân công
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-6">
                <h4 className="text-sm font-medium text-text-secondary mb-3 uppercase tracking-wider">Thời gian</h4>
                <div className="space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-text-muted">
                      <Calendar className="w-4 h-4" /> Hạn chót
                    </span>
                    <span className={task.deadline && new Date(task.deadline) < new Date() && task.status !== 'done' ? 'text-danger font-medium' : 'text-text-primary'}>
                      {task.deadline ? format(new Date(task.deadline), 'dd/MM/yyyy', { locale: vi }) : 'Không có'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-text-muted">
                      <Clock className="w-4 h-4" /> Thời lượng ước lượng
                    </span>
                    <span className="text-text-primary font-medium">
                      {task.estimated_hours ? `${task.estimated_hours}h` : '--'}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
