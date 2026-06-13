import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Notification } from '@/types';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    setNotifications((data as Notification[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (notificationId: string) => {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
    );
  };

  const markAllAsRead = async () => {
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const sendNotification = async (params: {
    user_id: string;
    title: string;
    message: string;
    group_id?: string;
    type?: 'info' | 'warning' | 'success' | 'error';
  }) => {
    const { error } = await supabase.from('notifications').insert({
      user_id: params.user_id,
      title: params.title,
      message: params.message,
      group_id: params.group_id || null,
      type: params.type || 'info',
    });
    if (error) throw error;
  };

  const sendBulkNotifications = async (
    userIds: string[],
    title: string,
    message: string,
    groupId?: string,
    type?: 'info' | 'warning' | 'success' | 'error'
  ) => {
    const notifications = userIds.map((uid) => ({
      user_id: uid,
      title,
      message,
      group_id: groupId || null,
      type: type || 'info',
    }));
    const { error } = await supabase.from('notifications').insert(notifications);
    if (error) throw error;
  };

  return {
    notifications,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    sendNotification,
    sendBulkNotifications,
  };
}
