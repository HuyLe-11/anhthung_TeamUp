import { useNotifications } from '@/hooks/useNotifications';
import Card, { CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { Bell, Check, Info, AlertTriangle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

export default function NotificationsPage() {
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang tải thông báo...</p>
      </div>
    );
  }

  const getIconForType = (type: string) => {
    switch (type) {
      case 'warning': return <AlertTriangle className="w-5 h-5 text-warning" />;
      case 'success': return <CheckCircle2 className="w-5 h-5 text-success" />;
      case 'error': return <XCircle className="w-5 h-5 text-danger" />;
      default: return <Info className="w-5 h-5 text-accent-primary" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <Bell className="w-6 h-6" /> Thông báo
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Bạn có <span className="font-bold text-text-primary">{unreadCount}</span> thông báo chưa đọc.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" leftIcon={<Check className="w-4 h-4" />} onClick={markAllAsRead}>
            Đánh dấu tất cả đã đọc
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card glass>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 bg-bg-secondary rounded-full flex items-center justify-center mb-4">
              <Bell className="w-8 h-8 text-text-muted" />
            </div>
            <p className="text-text-secondary">Bạn chưa có thông báo nào.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((noti) => (
            <div 
              key={noti.id} 
              className={`p-4 rounded-xl border transition-all ${
                noti.is_read 
                  ? 'bg-bg-primary/50 border-border opacity-75' 
                  : 'bg-bg-secondary border-accent-primary/50 shadow-lg shadow-accent-primary/5'
              } flex gap-4`}
              onClick={() => !noti.is_read && markAsRead(noti.id)}
            >
              <div className="shrink-0 mt-1">
                {getIconForType(noti.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className={`font-semibold ${noti.is_read ? 'text-text-secondary' : 'text-text-primary'}`}>
                    {noti.title}
                  </h4>
                  <span className="text-xs text-text-muted whitespace-nowrap">
                    {format(new Date(noti.created_at), 'HH:mm dd/MM', { locale: vi })}
                  </span>
                </div>
                <p className={`text-sm ${noti.is_read ? 'text-text-muted' : 'text-text-secondary'}`}>
                  {noti.message}
                </p>
              </div>
              {!noti.is_read && (
                <div className="shrink-0 flex items-center">
                  <div className="w-2.5 h-2.5 bg-accent-primary rounded-full"></div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
