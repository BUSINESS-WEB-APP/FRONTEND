import { useEffect, useState } from 'react';
import { Star, Trash2, MessageSquare, Eye } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import { ADMIN_ALERTS_REFRESH_EVENT } from '../../utils/adminAlerts';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';

const REVIEWS_URL = '/reviews';

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState(
    () => getCachedSnapshot(REVIEWS_URL)?.reviews || []
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(REVIEWS_URL));
  const [replyingId, setReplyingId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewReview, setPreviewReview] = useState(null);

  const load = async (force = false) => {
    try {
      const data = await cachedGet(REVIEWS_URL, { ttlMs: 30000, force });
      setReviews(data.reviews || []);
    } catch {
      showToast('Failed to load reviews', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Reviews Management | REDVEIN Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleApprove = async (rev) => {
    await api.put(`/reviews/${rev._id}`, { isApproved: !rev.isApproved });
    invalidateApiCache('/reviews');
    invalidateApiCache('/admin/dashboard');
    window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
    await load(true);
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
    invalidateApiCache('/reviews');
    invalidateApiCache('/admin/dashboard');
    window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
    await load(true);
    showToast('Reply saved');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/reviews/${deleteTarget._id}`);
      invalidateApiCache('/reviews');
      invalidateApiCache('/admin/dashboard');
      window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
      await load(true);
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
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Moderation</p>
        <h1 className="font-display text-lg sm:text-xl font-bold uppercase text-[#0E0E0E]">
          Customer Reviews
        </h1>
      </div>

      <div className="space-y-3">
        {loading && reviews.length === 0 ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-white border border-black/10 p-5 space-y-3 animate-pulse">
              <div className="h-4 w-52 bg-black/10 rounded" />
              <div className="h-10 w-full bg-black/5 rounded" />
            </div>
          ))
        ) : reviews.length === 0 ? (
          <div className="bg-white border border-black/10 p-8 text-center text-xs text-[#52525B]">
            No customer reviews submitted yet.
          </div>
        ) : (
          reviews.map((r) => (
          <div key={r._id} className="bg-white border border-black/10 p-4 sm:p-5 text-xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-bold uppercase text-[#0E0E0E]">{r.userName}</span>{' '}
                <span className="text-[#52525B]">on</span>{' '}
                <span className="underline text-[#0E0E0E] break-words">{r.product?.name || 'Product'}</span>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="flex items-center gap-1 font-bold text-[#0E0E0E]">
                  <Star className="w-3.5 h-3.5 fill-[#0E0E0E]" /> {r.rating}/5
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={r.isApproved}
                    onChange={() => toggleApprove(r)}
                    className="w-4 h-4 accent-[#0E0E0E]"
                  />
                  <span>Approved</span>
                </label>
              </div>
            </div>
            {r.title && <p className="font-bold text-sm text-[#0E0E0E]">{r.title}</p>}
            <p className="text-[#3A3A3A] leading-relaxed">{r.comment}</p>
            {r.images?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {r.images.map((imgUrl, idx) => (
                  <a
                    key={`${r._id}-img-${idx}`}
                    href={resolveImageUrl(imgUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open full image"
                    className="w-16 h-16 border border-black/15 overflow-hidden bg-white hover:border-[#0E0E0E] transition-colors"
                  >
                    <img
                      src={resolveImageUrl(imgUrl)}
                      alt={`Review photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </a>
                ))}
              </div>
            )}
            {r.adminReply && (
              <p className="bg-[#FAFAFA] p-3 border-l-2 border-[#0E0E0E] text-[#3A3A3A]">
                <strong className="text-[#0E0E0E]">Reply:</strong> {r.adminReply}
              </p>
            )}

            {replyingId === r._id && (
              <form onSubmit={(e) => submitReply(e, r._id)} className="bg-[#FAFAFA] text-[#0E0E0E] border border-black/15 rounded-xl p-3 flex flex-col sm:flex-row gap-2">
                <input
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Write official store response..."
                  className="flex-1 min-h-[38px] rounded-xl bg-white border border-black/15 px-3 py-2 min-w-0 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[38px] rounded-full bg-[#0E0E0E] text-white px-4 py-1.5 text-[11px] font-semibold uppercase hover:bg-[#3A3A3A] cursor-pointer"
                  >
                    Save Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyingId(null)}
                    className="min-h-[38px] rounded-full border border-black/20 bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase text-[#0E0E0E] hover:border-[#0E0E0E] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPreviewReview(r)}
                className="min-h-[36px] border border-black/20 px-3 py-1.5 font-semibold flex items-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                type="button"
                onClick={() => openReply(r)}
                className="min-h-[36px] border border-black/20 px-3 py-1.5 font-semibold flex items-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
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
        ))
        )}
      </div>

      {previewReview && (
        <WebsitePreviewModal
          open={Boolean(previewReview)}
          onClose={() => setPreviewReview(null)}
          title={`Product Review Preview — ${previewReview.product?.name || 'Product'}`}
          subtitle="How this customer review & official reply appear on the storefront product page"
          urlPath={
            previewReview.product?.slug ? `/product/${previewReview.product.slug}` : '/shop'
          }
        >
          <div className="p-6 sm:p-10 max-w-2xl mx-auto space-y-4">
            {!previewReview.isApproved && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold">
                Note: This review is not Approved yet and is hidden on the storefront.
              </div>
            )}
            <div className="bg-white border border-black/15 p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase text-[#0E0E0E]">
                    {previewReview.userName}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                    Verified Buyer
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= previewReview.rating
                          ? 'fill-[#0E0E0E] text-[#0E0E0E]'
                          : 'text-neutral-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {previewReview.title && (
                <h4 className="font-display font-bold text-sm uppercase text-[#0E0E0E]">
                  {previewReview.title}
                </h4>
              )}
              <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                {previewReview.comment}
              </p>
              {previewReview.images?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {previewReview.images.map((imgUrl, idx) => (
                    <a
                      key={`prev-${idx}`}
                      href={resolveImageUrl(imgUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-20 h-20 border border-black/15 overflow-hidden bg-white"
                    >
                      <img
                        src={resolveImageUrl(imgUrl)}
                        alt={`Review preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}
              {previewReview.adminReply && (
                <div className="bg-[#FAFAFA] border-l-2 border-[#0E0E0E] p-3.5 text-xs text-neutral-800">
                  <p className="font-bold uppercase text-[10px] tracking-wider text-[#0E0E0E] mb-1">
                    REDVEIN Official Response
                  </p>
                  <p>{previewReview.adminReply}</p>
                </div>
              )}
            </div>
          </div>
        </WebsitePreviewModal>
      )}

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
