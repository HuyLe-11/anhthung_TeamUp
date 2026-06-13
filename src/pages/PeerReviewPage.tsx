import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useGroupDetail, useGroupMembers } from '@/hooks/useGroups';
import Card, { CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { Star, ChevronLeft, ShieldAlert, CheckCircle2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PeerReviewPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const { group, loading: groupLoading } = useGroupDetail(groupId);
  const { members, loading: membersLoading } = useGroupMembers(groupId);
  
  const [reviews, setReviews] = useState<Record<string, { score: number; comment: string }>>({});
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState<Record<string, boolean>>({});
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Fetch already submitted reviews
  useEffect(() => {
    const fetchExistingReviews = async () => {
      if (!user || !groupId) return;
      const { data } = await supabase
        .from('peer_reviews')
        .select('reviewee_id, score, comment')
        .eq('group_id', groupId)
        .eq('reviewer_id', user.id);

      if (data) {
        const existingReviews: Record<string, { score: number; comment: string }> = {};
        const submittedState: Record<string, boolean> = {};
        data.forEach(r => {
          existingReviews[r.reviewee_id] = { score: r.score, comment: r.comment || '' };
          submittedState[r.reviewee_id] = true;
        });
        setReviews(existingReviews);
        setSubmitted(submittedState);
      }
      setLoadingInitial(false);
    };
    fetchExistingReviews();
  }, [user, groupId]);

  const handleScoreChange = (revieweeId: string, score: number) => {
    setReviews(prev => ({
      ...prev,
      [revieweeId]: { ...prev[revieweeId], score }
    }));
  };

  const handleCommentChange = (revieweeId: string, comment: string) => {
    setReviews(prev => ({
      ...prev,
      [revieweeId]: { ...prev[revieweeId], comment }
    }));
  };

  const handleSubmitReview = async (revieweeId: string) => {
    if (!user || !groupId) return;
    const review = reviews[revieweeId];
    if (!review || !review.score) {
      toast.error('Vui lòng chọn điểm đánh giá!');
      return;
    }

    setIsSubmitting(prev => ({ ...prev, [revieweeId]: true }));
    try {
      const { error } = await supabase.from('peer_reviews').insert({
        group_id: groupId,
        reviewer_id: user.id,
        reviewee_id: revieweeId,
        score: review.score,
        comment: review.comment || null
      });
      if (error) throw error;
      
      setSubmitted(prev => ({ ...prev, [revieweeId]: true }));
      toast.success('Gửi đánh giá thành công!');
    } catch (error: any) {
      toast.error('Lỗi gửi đánh giá: ' + error.message);
    } finally {
      setIsSubmitting(prev => ({ ...prev, [revieweeId]: false }));
    }
  };

  if (groupLoading || membersLoading || loadingInitial) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent-primary" />
        <p>Đang tải dữ liệu...</p>
      </div>
    );
  }

  if (!group?.peer_review_open) {
    return (
      <div className="max-w-2xl mx-auto mt-10">
        <Card glass>
          <CardContent className="p-8 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mb-4">
              <ShieldAlert className="w-8 h-8 text-warning" />
            </div>
            <h2 className="text-xl font-bold mb-2">Cổng đánh giá đã đóng</h2>
            <p className="text-text-secondary mb-6">
              Trưởng nhóm chưa mở cổng đánh giá hoặc đã đóng lại. Vui lòng liên hệ trưởng nhóm.
            </p>
            <Button onClick={() => window.history.back()}>Quay lại</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const otherMembers = members.filter(m => m.user_id !== user?.id);

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/groups/${groupId}`} className="p-2 bg-bg-secondary rounded-lg hover:bg-bg-hover transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Đánh giá ngang hàng</h1>
          <p className="text-sm text-text-secondary">Nhóm: {group.group_name}</p>
        </div>
      </div>

      <div className="bg-bg-secondary border border-border rounded-xl p-4 flex gap-4 text-sm text-text-secondary mb-6">
        <ShieldAlert className="w-5 h-5 text-accent-primary shrink-0" />
        <p>
          Đánh giá của bạn là <strong className="text-text-primary">hoàn toàn ẩn danh</strong> đối với thành viên khác. 
          Chỉ có trưởng nhóm mới xem được điểm tổng hợp cuối cùng. Hãy đánh giá công tâm nhất.
        </p>
      </div>

      {otherMembers.length === 0 ? (
        <Card glass>
          <CardContent className="p-8 text-center text-text-muted">
            Nhóm không có thành viên nào khác để đánh giá.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {otherMembers.map(member => {
            const isDone = submitted[member.user_id];
            const currentScore = reviews[member.user_id]?.score || 0;
            const currentComment = reviews[member.user_id]?.comment || '';

            return (
              <Card key={member.user_id} glass className={isDone ? 'opacity-80' : ''}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex justify-between items-center">
                    <span className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center text-sm font-bold text-white">
                        {member.user?.name.charAt(0)}
                      </div>
                      {member.user?.name}
                    </span>
                    {isDone && <span className="text-success text-sm flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Đã gửi</span>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-text-secondary mb-2">Thái độ hợp tác (1-5 sao)</label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            disabled={isDone}
                            onClick={() => handleScoreChange(member.user_id, star)}
                            className="focus:outline-none transition-transform hover:scale-110 disabled:hover:scale-100"
                          >
                            <Star 
                              className={`w-8 h-8 ${star <= currentScore ? 'fill-warning text-warning' : 'text-border-light'}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-text-secondary mb-2">Nhận xét thêm (tùy chọn)</label>
                      <textarea
                        disabled={isDone}
                        value={currentComment}
                        onChange={(e) => handleCommentChange(member.user_id, e.target.value)}
                        placeholder="Thành viên này làm việc thế nào?"
                        className="w-full px-4 py-3 bg-bg-primary border border-border rounded-xl focus:border-accent-primary focus:ring-1 focus:ring-accent-primary disabled:opacity-50"
                        rows={3}
                      />
                    </div>
                    {!isDone && (
                      <div className="flex justify-end pt-2">
                        <Button 
                          onClick={() => handleSubmitReview(member.user_id)}
                          isLoading={isSubmitting[member.user_id]}
                        >
                          Gửi đánh giá
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
