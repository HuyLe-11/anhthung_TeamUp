import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { useTasks } from '@/hooks/useTasks';
import { useGroupMembers } from '@/hooks/useGroups';
import toast from 'react-hot-toast';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
}

export default function CreateTaskModal({ isOpen, onClose, groupId }: CreateTaskModalProps) {
  const { createTask } = useTasks(groupId);
  const { members } = useGroupMembers(groupId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    task_name: '',
    description: '',
    assigned_to: '',
    deadline: '',
    difficulty: 3,
    estimated_hours: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.task_name.trim()) {
      toast.error('Vui lòng nhập tên công việc');
      return;
    }

    setIsSubmitting(true);
    try {
      await createTask({
        group_id: groupId,
        task_name: formData.task_name.trim(),
        description: formData.description.trim() || undefined,
        assigned_to: formData.assigned_to || undefined,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString() : undefined,
        difficulty: Number(formData.difficulty),
        estimated_hours: formData.estimated_hours ? Number(formData.estimated_hours) : undefined,
      });
      toast.success('Tạo công việc thành công!');
      onClose();
      // Reset form
      setFormData({
        task_name: '',
        description: '',
        assigned_to: '',
        deadline: '',
        difficulty: 3,
        estimated_hours: '',
      });
    } catch (error: any) {
      toast.error('Có lỗi xảy ra: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tạo Công Việc Mới">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            Tên công việc <span className="text-danger">*</span>
          </label>
          <input
            name="task_name"
            value={formData.task_name}
            onChange={handleChange}
            type="text"
            className="w-full px-4 py-2 bg-bg-primary border border-border rounded-xl focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            required
            placeholder="VD: Thiết kế UI/UX"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            Người thực hiện
          </label>
          <select
            name="assigned_to"
            value={formData.assigned_to}
            onChange={handleChange}
            className="w-full px-4 py-2 bg-bg-primary border border-border rounded-xl focus:border-accent-primary focus:ring-1 focus:ring-accent-primary appearance-none"
          >
            <option value="">-- Chọn thành viên --</option>
            {members.map(m => (
              <option key={m.user_id} value={m.user_id}>{m.user?.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            Mô tả công việc
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            className="w-full px-4 py-2 bg-bg-primary border border-border rounded-xl focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
            placeholder="Chi tiết công việc cần làm..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">
              Hạn chót
            </label>
            <input
              name="deadline"
              value={formData.deadline}
              onChange={handleChange}
              type="datetime-local"
              className="w-full px-4 py-2 bg-bg-primary border border-border rounded-xl focus:border-accent-primary focus:ring-1 focus:ring-accent-primary [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">
              Giờ ước lượng (h)
            </label>
            <input
              name="estimated_hours"
              value={formData.estimated_hours}
              onChange={handleChange}
              type="number"
              min="0.5"
              step="0.5"
              className="w-full px-4 py-2 bg-bg-primary border border-border rounded-xl focus:border-accent-primary focus:ring-1 focus:ring-accent-primary"
              placeholder="VD: 5.5"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5 flex justify-between">
            <span>Độ khó (1: Dễ - 5: Khó)</span>
            <span className="font-bold text-accent-primary">{formData.difficulty}</span>
          </label>
          <input
            name="difficulty"
            value={formData.difficulty}
            onChange={handleChange}
            type="range"
            min="1"
            max="5"
            className="w-full accent-accent-primary"
          />
        </div>

        <div className="pt-4 flex items-center justify-end gap-3 border-t border-border mt-6">
          <Button type="button" variant="ghost" onClick={onClose}>Hủy</Button>
          <Button type="submit" isLoading={isSubmitting}>Tạo task</Button>
        </div>
      </form>
    </Modal>
  );
}
