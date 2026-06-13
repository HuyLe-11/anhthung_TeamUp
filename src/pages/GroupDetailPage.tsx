import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useGroupDetail, useGroupMembers } from '@/hooks/useGroups';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Card, { CardContent } from '@/components/ui/Card';
import TaskList from '@/components/tasks/TaskList';
import { 
  Users, 
  Settings, 
  Copy, 
  Check, 
  ChevronLeft, 
  Star,
  ShieldAlert,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

export default function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { group, loading: groupLoading, togglePeerReview } = useGroupDetail(groupId);
  const { members, loading: membersLoading } = useGroupMembers(groupId);
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'tasks' | 'members' | 'settings'>('tasks');
  const [copied, setCopied] = useState(false);

  const isLeader = group?.leader_id === user?.id;

  if (groupLoading || membersLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang tải thông tin nhóm...</p>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl text-text-secondary">Không tìm thấy nhóm</h2>
        <Button className="mt-4" onClick={() => window.history.back()}>Quay lại</Button>
      </div>
    );
  }

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(group.invite_code);
    setCopied(true);
    toast.success('Đã copy mã mời!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleReview = async () => {
    try {
      await togglePeerReview(!group.peer_review_open);
      toast.success(group.peer_review_open ? 'Đã đóng cổng đánh giá' : 'Đã mở cổng đánh giá');
    } catch (error) {
      toast.error('Có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Back */}
      <Link to="/groups" className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
        <ChevronLeft className="w-4 h-4" />
        Quay lại danh sách nhóm
      </Link>

      {/* Group Header Info */}
      <div className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">{group.group_name}</h1>
            {isLeader && (
              <span className="px-2.5 py-1 rounded-full bg-accent-primary/10 text-accent-primary text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
                <Star className="w-3 h-3" /> Leader
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-text-secondary">
            {group.class_name && (
              <p>Lớp: <span className="font-medium text-text-primary">{group.class_name}</span></p>
            )}
            <p className="flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              {members.length} thành viên
            </p>
            <p>Tạo ngày {format(new Date(group.created_at), 'dd/MM/yyyy', { locale: vi })}</p>
          </div>
        </div>
        
        {/* Quick Actions */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {isLeader && (
            <Button
              variant="outline"
              leftIcon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              onClick={handleCopyInvite}
              className="flex-1 md:flex-none"
            >
              Mã mời: <span className="font-mono ml-1 text-accent-primary">{group.invite_code}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto hide-scrollbar">
        {(['tasks', 'members', 'settings'] as const).map((tab) => {
          if (tab === 'settings' && !isLeader) return null;
          
          const labels = {
            tasks: 'Công việc (Tasks)',
            members: 'Thành viên',
            settings: 'Cài đặt nhóm'
          };
          
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3.5 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
                activeTab === tab 
                  ? 'border-accent-primary text-accent-primary' 
                  : 'border-transparent text-text-secondary hover:text-text-primary hover:border-border-light'
              }`}
            >
              {labels[tab]}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === 'tasks' && (
          <TaskList groupId={group.id} isLeader={isLeader} />
        )}

        {activeTab === 'members' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
            {members.map((member) => (
              <Card key={member.id} className="p-4 flex items-center gap-4 bg-bg-primary/50">
                <div className="w-12 h-12 rounded-full bg-bg-tertiary flex items-center justify-center text-lg font-bold text-text-secondary shrink-0">
                  {member.user?.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-text-primary truncate">{member.user?.name}</p>
                  <p className="text-xs text-text-muted truncate">{member.user?.email}</p>
                </div>
                {member.role === 'leader' && (
                  <Star className="w-5 h-5 text-warning shrink-0" fill="currentColor" />
                )}
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'settings' && isLeader && (
          <div className="space-y-6 animate-fade-in">
            <Card>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Mã mời tham gia</h3>
                  <p className="text-sm text-text-secondary mb-4">
                    Gửi mã này cho các thành viên khác để họ có thể tự động tham gia nhóm.
                  </p>
                  <div className="flex items-center gap-3">
                    <code className="px-4 py-2 bg-bg-primary rounded-xl text-lg font-mono text-accent-primary border border-border">
                      {group.invite_code}
                    </code>
                    <Button variant="outline" onClick={handleCopyInvite}>
                      {copied ? 'Đã copy' : 'Copy mã'}
                    </Button>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    Đánh giá ngang hàng (Peer Review)
                  </h3>
                  <p className="text-sm text-text-secondary mb-4">
                    Mở cổng đánh giá để các thành viên có thể chấm điểm thái độ làm việc của nhau. Chỉ nên mở vào cuối kỳ.
                  </p>
                  <Button 
                    variant={group.peer_review_open ? "danger" : "primary"}
                    onClick={handleToggleReview}
                  >
                    {group.peer_review_open ? 'Đóng cổng đánh giá' : 'Mở cổng đánh giá'}
                  </Button>
                </div>

                <div className="border-t border-danger/20 pt-6">
                  <h3 className="text-lg font-semibold text-danger mb-2 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5" /> Danger Zone
                  </h3>
                  <p className="text-sm text-text-secondary mb-4">
                    Xóa nhóm sẽ xóa toàn bộ dữ liệu liên quan bao gồm tasks, submissions và reviews. Hành động này không thể hoàn tác.
                  </p>
                  <Button variant="danger">
                    Xóa nhóm
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
