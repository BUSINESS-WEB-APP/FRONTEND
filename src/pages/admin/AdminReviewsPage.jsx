import { useEffect, useState } from 'react';
import { Star, Trash2, MessageSquare } from 'lucide-react';
import api, { setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [replyingId, setReplyingId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    const { data } = await api.get('/reviews');
    setReviews(data.reviews || []);
  };

  useEffect(() => {
    setPageSEO('Reviews Management | RAWFORM® Admin');
    load();
  }, []);

  const toggleApprove = async (rev) => {
    await api.put(`/reviews/${rev._id}`, { isApproved: !rev.isApproved });
    await load();
    showToast('Review visibility updated');
  };

  const openReply = (rev) => {
    setReplyingId(rev._id);
    setReplyDraft(rev.adminReply || '');
  };

  const submitReply = async (e, revId) => {
    e.preventDefault();
    await api.put(`/reviews/${revId}`, { adminReply: replyDraft });
    setReplyingId(null);
    await load();
    showToast('Reply saved');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/reviews/${deleteTarget._id}`);
      await load();
      setDeleteTarget(null);
      showToast('Review deleted', 'info');
    } catch {
      showToast('Failed to delete review', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Moderation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
          Customer Reviews
        </h1>
      </div>

      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r._id} className="bg-white border border-black/10 p-4 sm:p-5 text-xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-bold uppercase text-[#171717]">{r.userName}</span>{' '}
                <span className="text-[#777777]">on</span>{' '}
                <span className="underline text-[#171717] break-words">{r.product?.name || 'Product'}</span>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="flex items-center gap-1 font-bold text-[#171717]">
                  <Star className="w-3.5 h-3.5 fill-[#171717]" /> {r.rating}/5
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={r.isApproved}
                    onChange={() => toggleApprove(r)}
                    className="w-4 h-4 accent-[#171717]"
                  />
                  <span>Approved</span>
                </label>
              </div>
            </div>
            {r.title && <p className="font-bold text-sm text-[#171717]">{r.title}</p>}
            <p className="text-[#333333] leading-relaxed">{r.comment}</p>
            {r.adminReply && (
              <p className="bg-[#F5F5F0] p-3 border-l-2 border-[#171717] text-[#333333]">
                <strong className="text-[#171717]">Reply:</strong> {r.adminReply}
              </p>
            )}

            {replyingId === r._id && (
              <form onSubmit={(e) => submitReply(e, r._id)} className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Write official store response..."
                  className="flex-1 min-h-[38px] border border-black/20 px-3 py-2 min-w-0"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[38px] bg-[#171717] text-white px-4 py-1.5 font-semibold uppercase cursor-pointer"
                  >
                    Save Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyingId(null)}
                    className="min-h-[38px] border border-black/20 px-3 py-1.5 font-semibold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openReply(r)}
                className="min-h-[36px] border border-black/20 px-3 py-1.5 font-semibold flex items-center gap-1.5 hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Reply
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(r)}
                aria-label="Delete review"
                className="min-h-[36px] min-w-[36px] border border-red-200 bg-red-50 flex items-center justify-center text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer Review"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove the review by "${deleteTarget.userName}"?`
            : ''
        }
        confirmLabel="Delete Review"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
