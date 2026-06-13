import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Task, Submission } from '@/types';

export function useTasks(groupId: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    const { data } = await supabase
      .from('tasks')
      .select('*, assignee:users!tasks_assigned_to_fkey(*)')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    setTasks((data as Task[]) || []);
    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const createTask = async (task: {
    group_id: string;
    task_name: string;
    description?: string;
    assigned_to?: string;
    deadline?: string;
    difficulty?: number;
    estimated_hours?: number;
  }) => {
    const { error } = await supabase.from('tasks').insert(task);
    if (error) throw error;
    await fetchTasks();
  };

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    const { error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', taskId);
    if (error) throw error;
    await fetchTasks();
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase.from('tasks').delete().eq('id', taskId);
    if (error) throw error;
    await fetchTasks();
  };

  return { tasks, loading, fetchTasks, createTask, updateTask, deleteTask };
}

export function useTaskDetail(taskId: string | undefined) {
  const [task, setTask] = useState<Task | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTask = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);

    const { data: taskData } = await supabase
      .from('tasks')
      .select('*, assignee:users!tasks_assigned_to_fkey(*)')
      .eq('id', taskId)
      .single();

    setTask(taskData as Task | null);

    const { data: subData } = await supabase
      .from('submissions')
      .select('*, user:users(*)')
      .eq('task_id', taskId)
      .order('submitted_at', { ascending: false });

    setSubmissions((subData as Submission[]) || []);
    setLoading(false);
  }, [taskId]);

  useEffect(() => {
    fetchTask();
  }, [fetchTask]);

  const updateProgress = async (progress: number) => {
    if (!taskId) return;
    const updates: Partial<Task> = {
      progress,
      last_progress_update: new Date().toISOString(),
    };
    if (progress > 0 && task?.status === 'todo') {
      updates.status = 'in_progress';
    }
    const { error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', taskId);
    if (error) throw error;
    await fetchTask();
  };

  const submitForReview = async (fileUrl: string, fileName: string, userId: string) => {
    if (!taskId) return;
    // Insert submission
    await supabase.from('submissions').insert({
      task_id: taskId,
      user_id: userId,
      file_url: fileUrl,
      file_name: fileName,
    });
    // Update task status
    await supabase
      .from('tasks')
      .update({ status: 'pending_review', progress: 100 })
      .eq('id', taskId);
    await fetchTask();
  };

  const approveTask = async () => {
    if (!taskId) return;
    await supabase
      .from('tasks')
      .update({ status: 'done', progress: 100 })
      .eq('id', taskId);
    await fetchTask();
  };

  const rejectTask = async () => {
    if (!taskId) return;
    await supabase
      .from('tasks')
      .update({ status: 'in_progress' })
      .eq('id', taskId);
    await fetchTask();
  };

  return {
    task,
    submissions,
    loading,
    fetchTask,
    updateProgress,
    submitForReview,
    approveTask,
    rejectTask,
  };
}
