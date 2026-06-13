import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGroups } from '@/hooks/useGroups';
import Button from '@/components/ui/Button';
import Card, { CardContent, CardFooter } from '@/components/ui/Card';
import CreateGroupModal from '@/components/groups/CreateGroupModal';
import JoinGroupModal from '@/components/groups/JoinGroupModal';
import { Users, Plus, KeyRound, ArrowRight, FolderKanban, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

export default function GroupsPage() {
  const { groups, loading } = useGroups();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Danh sách nhóm</h1>
          <p className="text-sm text-text-secondary mt-1">Quản lý và theo dõi các nhóm bạn đang tham gia.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <Button 
            variant="outline" 
            leftIcon={<KeyRound className="w-4 h-4" />}
            onClick={() => setIsJoinModalOpen(true)}
            className="flex-1 sm:flex-none"
          >
            Tham gia
          </Button>
          <Button 
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreateModalOpen(true)}
            className="flex-1 sm:flex-none"
          >
            Tạo nhóm mới
          </Button>
        </div>
      </div>

      {/* Group List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-text-muted">
          <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
          <p>Đang tải danh sách nhóm...</p>
        </div>
      ) : groups.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-accent-primary/10 flex items-center justify-center mb-6">
            <Users className="w-10 h-10 text-accent-primary" />
          </div>
          <h2 className="text-xl font-semibold mb-2">Bạn chưa tham gia nhóm nào</h2>
          <p className="text-text-secondary max-w-md mb-8">
            Hãy tạo một nhóm mới để bắt đầu quản lý dự án, hoặc sử dụng mã mời để tham gia vào một nhóm đã có.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button onClick={() => setIsCreateModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
              Tạo nhóm mới
            </Button>
            <Button variant="secondary" onClick={() => setIsJoinModalOpen(true)} leftIcon={<KeyRound className="w-4 h-4" />}>
              Nhập mã mời
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((group, index) => (
            <Card 
              key={group.id} 
              glass 
              className={`hover:border-accent-primary/50 transition-colors animate-slide-up stagger-${(index % 6) + 1}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center shrink-0">
                    <FolderKanban className="w-6 h-6 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-text-primary truncate mb-1" title={group.group_name}>
                  {group.group_name}
                </h3>
                {group.class_name && (
                  <p className="text-sm text-text-secondary truncate mb-4">
                    Lớp: <span className="font-medium text-text-primary">{group.class_name}</span>
                  </p>
                )}
                <div className="flex flex-col gap-2 mt-4 text-xs text-text-muted">
                  <div className="flex items-center justify-between">
                    <span>Trưởng nhóm:</span>
                    <span className="font-medium text-text-primary truncate max-w-[150px]">
                      {group.leader?.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Ngày tạo:</span>
                    <span>{format(new Date(group.created_at), 'dd/MM/yyyy', { locale: vi })}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-4 bg-bg-primary/50">
                <Button 
                  variant="ghost" 
                  className="w-full justify-between"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => navigate(`/groups/${group.id}`)}
                >
                  Vào nhóm
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Modals */}
      <CreateGroupModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
      <JoinGroupModal isOpen={isJoinModalOpen} onClose={() => setIsJoinModalOpen(false)} />
    </div>
  );
}
