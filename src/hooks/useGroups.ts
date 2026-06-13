import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Group, GroupMember } from '@/types';

export function useGroups() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGroups = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Get groups where user is a member
    const { data: memberships } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', user.id);

    if (memberships && memberships.length > 0) {
      const groupIds = memberships.map((m) => m.group_id);
      const { data } = await supabase
        .from('groups')
        .select('*, leader:users!groups_leader_id_fkey(*)')
        .in('id', groupIds)
        .order('created_at', { ascending: false });
      setGroups((data as Group[]) || []);
    } else {
      setGroups([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const createGroup = async (groupName: string, className?: string) => {
    if (!user) return null;
    const { data, error } = await supabase
      .from('groups')
      .insert({
        group_name: groupName,
        class_name: className || null,
        leader_id: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    // Also add leader as a group member
    await supabase.from('group_members').insert({
      group_id: data.id,
      user_id: user.id,
      role: 'leader',
    });

    await fetchGroups();
    return data;
  };

  const joinGroup = async (inviteCode: string) => {
    if (!user) return null;

    // Find group by invite code
    const { data: group, error: findError } = await supabase
      .from('groups')
      .select('*')
      .eq('invite_code', inviteCode.trim())
      .single();

    if (findError || !group) throw new Error('Mã mời không hợp lệ');

    // Check if already a member
    const { data: existing } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', group.id)
      .eq('user_id', user.id)
      .single();

    if (existing) throw new Error('Bạn đã là thành viên của nhóm này');

    // Join group
    const { error } = await supabase.from('group_members').insert({
      group_id: group.id,
      user_id: user.id,
      role: 'member',
    });

    if (error) throw error;

    await fetchGroups();
    return group;
  };

  return { groups, loading, fetchGroups, createGroup, joinGroup };
}

export function useGroupMembers(groupId: string | undefined) {
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMembers = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    const { data } = await supabase
      .from('group_members')
      .select('*, user:users(*)')
      .eq('group_id', groupId)
      .order('role', { ascending: true });

    setMembers((data as GroupMember[]) || []);
    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  return { members, loading, fetchMembers };
}

export function useGroupDetail(groupId: string | undefined) {
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;
    const fetch = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('groups')
        .select('*, leader:users!groups_leader_id_fkey(*)')
        .eq('id', groupId)
        .single();
      setGroup(data as Group | null);
      setLoading(false);
    };
    fetch();
  }, [groupId]);

  const togglePeerReview = async (open: boolean) => {
    if (!groupId) return;
    await supabase.from('groups').update({ peer_review_open: open }).eq('id', groupId);
    setGroup((prev) => prev ? { ...prev, peer_review_open: open } : prev);
  };

  return { group, loading, togglePeerReview };
}
