import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { useGroups } from '@/hooks/useGroups';
import toast from 'react-hot-toast';
import { KeyRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface JoinGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function JoinGroupModal({ isOpen, onClose }: JoinGroupModalProps) {
  const [inviteCode, setInviteCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { joinGroup } = useGroups();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      toast.error('Vui lòng nhập mã mời');
      return;
    }

    setIsSubmitting(true);
    try {
      const group = await joinGroup(inviteCode);
      toast.success('Tham gia nhóm thành công!');
      onClose();
      setInviteCode('');
      if (group) {
        navigate(`/groups/${group.id}`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Mã mời không hợp lệ');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tham Gia Nhóm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="inviteCode" className="block text-sm font-medium text-text-secondary mb-1.5">
            Mã mời <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input
              id="inviteCode"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-bg-primary border border-border rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:border-accent-primary focus:ring-1 focus:ring-accent-primary transition-all font-mono tracking-wider"
              placeholder="Nhập mã 8 ký tự"
              required
            />
          </div>
          <p className="mt-2 text-xs text-text-muted">
            Hỏi trưởng nhóm để lấy mã mời tham gia nhóm.
          </p>
        </div>

        <div className="pt-4 flex items-center justify-end gap-3 border-t border-border mt-6">
          <Button type="button" variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Tham gia
          </Button>
        </div>
      </form>
    </Modal>
  );
}
