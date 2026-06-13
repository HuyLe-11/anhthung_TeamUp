import { useState } from 'react';
import { useTasks } from '@/hooks/useTasks';
import TaskCard from './TaskCard';
import CreateTaskModal from './CreateTaskModal';
import Button from '@/components/ui/Button';
import { Plus, ListTodo, Loader2 } from 'lucide-react';

interface TaskListProps {
  groupId: string;
  isLeader: boolean;
}

export default function TaskList({ groupId, isLeader }: TaskListProps) {
  const { tasks, loading } = useTasks(groupId);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang tải danh sách công việc...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <ListTodo className="w-5 h-5 text-accent-primary" />
          Tất cả công việc
        </h2>
        {isLeader && (
          <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
            Thêm công việc
          </Button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-16 bg-bg-secondary rounded-2xl border border-border border-dashed">
          <div className="w-16 h-16 bg-bg-tertiary rounded-full flex items-center justify-center mx-auto mb-4">
            <ListTodo className="w-8 h-8 text-text-muted" />
          </div>
          <h3 className="text-lg font-medium text-text-primary mb-1">Chưa có công việc nào</h3>
          <p className="text-sm text-text-secondary mb-6">
            {isLeader ? 'Bắt đầu bằng cách tạo công việc đầu tiên cho nhóm.' : 'Nhóm của bạn hiện chưa có công việc nào.'}
          </p>
          {isLeader && (
            <Button onClick={() => setIsModalOpen(true)}>Tạo công việc</Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.map(task => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      )}

      <CreateTaskModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        groupId={groupId} 
      />
    </div>
  );
}
