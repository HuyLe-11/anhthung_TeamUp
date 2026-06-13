import { Link } from 'react-router-dom';
import type { Task } from '@/types';
import Card, { CardContent, CardFooter } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { Calendar, Clock, User as UserIcon, BarChart } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

interface TaskCardProps {
  task: Task;
}

export default function TaskCard({ task }: TaskCardProps) {
  const isOverdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== 'done';

  return (
    <Card glass className="hover:border-accent-primary/50 transition-all hover:shadow-lg hover:shadow-accent-primary/5 group h-full flex flex-col">
      <CardContent className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-3">
          <Badge status={task.status} size="sm" />
          {task.difficulty && (
            <span className="flex items-center gap-1 text-xs font-medium text-warning bg-warning/10 px-2 py-0.5 rounded-full">
              <BarChart className="w-3 h-3" />
              Độ khó: {task.difficulty}
            </span>
          )}
        </div>

        <h3 className="text-lg font-semibold text-text-primary mb-2 line-clamp-2 group-hover:text-accent-primary transition-colors">
          {task.task_name}
        </h3>
        
        {task.description && (
          <p className="text-sm text-text-secondary line-clamp-2 mb-4 flex-1">
            {task.description}
          </p>
        )}

        <div className="space-y-2 mt-auto pt-4 border-t border-border/50">
          {task.assignee ? (
            <div className="flex items-center gap-2 text-sm text-text-secondary">
              <div className="w-6 h-6 rounded-full bg-bg-tertiary flex items-center justify-center text-xs font-medium text-text-primary">
                {task.assignee.name.charAt(0).toUpperCase()}
              </div>
              <span className="truncate">{task.assignee.name}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-text-muted italic">
              <UserIcon className="w-4 h-4" />
              Chưa phân công
            </div>
          )}

          {task.deadline && (
            <div className={`flex items-center gap-2 text-sm ${isOverdue ? 'text-danger font-medium' : 'text-text-secondary'}`}>
              <Calendar className="w-4 h-4" />
              <span>{format(new Date(task.deadline), 'dd/MM/yyyy HH:mm', { locale: vi })}</span>
              {isOverdue && <span className="text-xs bg-danger/10 px-1.5 py-0.5 rounded text-danger ml-1">Trễ hạn</span>}
            </div>
          )}

          {task.estimated_hours && (
            <div className="flex items-center gap-2 text-sm text-text-secondary">
              <Clock className="w-4 h-4" />
              <span>{task.estimated_hours} giờ</span>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="p-4 bg-bg-primary/50 flex flex-col gap-3 border-t border-border">
        <div className="w-full">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-text-secondary font-medium">Tiến độ</span>
            <span className={task.progress >= 100 ? 'text-success font-bold' : 'text-accent-primary font-bold'}>
              {task.progress}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-bg-secondary rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                task.progress >= 100 ? 'bg-success' : 
                task.progress >= 50 ? 'bg-accent-primary' : 'bg-warning'
              }`}
              style={{ width: `${task.progress}%` }}
            />
          </div>
        </div>
        
        <Link 
          to={`/tasks/${task.id}`}
          className="w-full py-2 text-sm font-medium text-center text-text-primary bg-bg-tertiary hover:bg-border rounded-lg transition-colors"
        >
          Chi tiết công việc
        </Link>
      </CardFooter>
    </Card>
  );
}
