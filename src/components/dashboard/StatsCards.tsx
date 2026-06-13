import { FolderKanban, ListTodo, CheckCircle2, Bell } from 'lucide-react';
import Card, { CardContent } from '@/components/ui/Card';

interface StatsCardsProps {
  stats: {
    totalGroups: number;
    totalTasks: number;
    completedTasks: number;
    unreadNotifications: number;
  };
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const completionRate = stats.totalTasks > 0 
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100) 
    : 0;

  const cards = [
    {
      title: 'Nhóm tham gia',
      value: stats.totalGroups,
      icon: FolderKanban,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Tổng công việc',
      value: stats.totalTasks,
      icon: ListTodo,
      color: 'text-accent-primary',
      bgColor: 'bg-accent-primary/10',
    },
    {
      title: 'Tỷ lệ hoàn thành',
      value: `${completionRate}%`,
      icon: CheckCircle2,
      color: 'text-success',
      bgColor: 'bg-success/10',
      subtitle: `${stats.completedTasks} / ${stats.totalTasks} task`,
    },
    {
      title: 'Thông báo mới',
      value: stats.unreadNotifications,
      icon: Bell,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      isAlert: stats.unreadNotifications > 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <Card 
          key={index} 
          glass 
          className={`animate-slide-up stagger-${index + 1} hover:-translate-y-1 transition-transform duration-300`}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text-secondary mb-1">{card.title}</p>
                <div className="flex items-baseline gap-2">
                  <h3 className={`text-2xl font-bold text-text-primary`}>
                    {card.value}
                  </h3>
                  {card.subtitle && (
                    <span className="text-xs text-text-muted">{card.subtitle}</span>
                  )}
                </div>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.bgColor} relative`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
                {card.isAlert && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-danger rounded-full animate-ping" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
