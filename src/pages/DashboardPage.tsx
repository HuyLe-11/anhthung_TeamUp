import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useGroups } from '@/hooks/useGroups';
import { supabase } from '@/lib/supabase';
import StatsCards from '@/components/dashboard/StatsCards';
import ContributionChart from '@/components/dashboard/ContributionChart';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Calendar, Clock, Loader2, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { calculateContributions } from '@/utils/contribution';
import type { Task, ContributionData } from '@/types';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const { user } = useAuth();
  const { groups, loading: groupsLoading } = useGroups();
  
  const [stats, setStats] = useState({
    totalGroups: 0,
    totalTasks: 0,
    completedTasks: 0,
    unreadNotifications: 0,
  });
  
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);
  const [contributionData, setContributionData] = useState<ContributionData[]>([]);
  const [loading, setLoading] = useState(true);

  // Default to first group for contribution chart if they have groups
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  useEffect(() => {
    if (groups.length > 0 && !selectedGroupId) {
      setSelectedGroupId(groups[0].id);
    }
    setStats(prev => ({ ...prev, totalGroups: groups.length }));
  }, [groups, selectedGroupId]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;
      setLoading(true);

      try {
        // 1. Fetch user's tasks summary across all groups
        const { data: userTasks } = await supabase
          .from('tasks')
          .select('*')
          .eq('assigned_to', user.id);

        if (userTasks) {
          const upcoming = userTasks
            .filter(t => t.status !== 'done' && t.deadline)
            .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
            .slice(0, 5);
          
          setUpcomingTasks(upcoming as Task[]);
          setStats(prev => ({
            ...prev,
            totalTasks: userTasks.length,
            completedTasks: userTasks.filter(t => t.status === 'done').length,
          }));
        }

        // 2. Fetch unread notifications
        const { count } = await supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false);
          
        if (count !== null) {
          setStats(prev => ({ ...prev, unreadNotifications: count }));
        }

        // 3. Fetch data for contribution chart (if a group is selected)
        if (selectedGroupId) {
          // Get all tasks for this group
          const { data: groupTasks } = await supabase
            .from('tasks')
            .select('*')
            .eq('group_id', selectedGroupId);
            
          // Get all members for this group
          const { data: groupMembers } = await supabase
            .from('group_members')
            .select('*, user:users(*)')
            .eq('group_id', selectedGroupId);
            
          if (groupTasks && groupMembers) {
            const chartData = calculateContributions(groupTasks as Task[], groupMembers as any[]);
            setContributionData(chartData);
          }
        }
      } catch (error) {
        console.error('Lỗi khi tải dữ liệu dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user && !groupsLoading) {
      fetchDashboardData();
    }
  }, [user, groupsLoading, selectedGroupId]);

  if (loading || groupsLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang tải tổng quan...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
          Chào mừng trở lại, <span className="gradient-text">{user?.name}</span> 👋
        </h1>
        <p className="text-text-secondary mt-2">Dưới đây là tổng quan về tiến độ các dự án của bạn.</p>
      </div>

      <StatsCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Left Col - Charts */}
        <div className="lg:col-span-2 space-y-6">
          <Card glass className="h-[450px] flex flex-col">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <CardTitle>Biểu đồ đóng góp</CardTitle>
              {groups.length > 0 && (
                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="px-3 py-1.5 bg-bg-primary border border-border rounded-lg text-sm focus:outline-none focus:border-accent-primary"
                >
                  {groups.map(g => (
                    <option key={g.id} value={g.id}>{g.group_name}</option>
                  ))}
                </select>
              )}
            </CardHeader>
            <div className="flex-1 p-4">
              {groups.length === 0 ? (
                <div className="h-full flex items-center justify-center text-text-muted">
                  Bạn cần tham gia nhóm để xem biểu đồ đóng góp.
                </div>
              ) : (
                <ContributionChart data={contributionData} />
              )}
            </div>
          </Card>
        </div>

        {/* Right Col - Upcoming Deadlines */}
        <div className="space-y-6">
          <Card glass className="h-[450px] flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-warning" />
                Deadline sắp tới
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {upcomingTasks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-text-muted">
                  <div className="w-12 h-12 rounded-full bg-bg-tertiary flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-6 h-6 text-success" />
                  </div>
                  <p>Tuyệt vời! Bạn không có task nào sắp tới hạn.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingTasks.map(task => {
                    const isOverdue = task.deadline && new Date(task.deadline) < new Date();
                    
                    return (
                      <Link 
                        key={task.id} 
                        to={`/tasks/${task.id}`}
                        className={`block p-4 rounded-xl border transition-colors ${
                          isOverdue 
                            ? 'bg-danger/5 border-danger/20 hover:bg-danger/10' 
                            : 'bg-bg-primary border-border hover:border-accent-primary/50'
                        }`}
                      >
                        <h4 className="font-medium text-text-primary mb-2 line-clamp-1">{task.task_name}</h4>
                        <div className="flex flex-col gap-1.5 text-xs text-text-secondary">
                          <div className={`flex items-center gap-1.5 ${isOverdue ? 'text-danger font-medium' : ''}`}>
                            <Clock className="w-3.5 h-3.5" />
                            {task.deadline ? format(new Date(task.deadline), 'dd/MM/yyyy HH:mm', { locale: vi }) : ''}
                            {isOverdue && ' (Trễ)'}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1 bg-bg-secondary rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-accent-primary rounded-full"
                                style={{ width: `${task.progress}%` }}
                              />
                            </div>
                            <span className="font-medium">{task.progress}%</span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
