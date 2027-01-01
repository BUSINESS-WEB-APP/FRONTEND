import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import { ADMIN_ALERTS_REFRESH_EVENT } from '../../utils/adminAlerts';

const ENQUIRIES_URL = '/enquiries';

function buildNotesMap(list) {
  const map = {};
  (list || []).forEach((e) => {
    map[e._id] = e.adminNotes || '';
  });
  return map;
}

export default function AdminEnquiriesPage() {
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState(
    () => getCachedSnapshot(ENQUIRIES_URL)?.enquiries || []
  );
  const [notesMap, setNotesMap] = useState(() =>
    buildNotesMap(getCachedSnapshot(ENQUIRIES_URL)?.enquiries)
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(ENQUIRIES_URL));
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async (force = false) => {
    try {
      const data = await cachedGet(ENQUIRIES_URL, { ttlMs: 30000, force });
      const list = data.enquiries || [];
      setEnquiries(list);
      setNotesMap(buildNotesMap(list));
    } catch {
      showToast('Failed to load enquiries', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Contact Enquiries | REDVEIN Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateEnquiry = async (id, patch) => {
    await api.put(`/enquiries/${id}`, patch);
    invalidateApiCache('/enquiries');
    invalidateApiCache('/admin/dashboard');
    window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
    await load(true);
    showToast('Enquiry updated');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/enquiries/${deleteTarget._id}`);
      invalidateApiCache('/enquiries');
      invalidateApiCache('/admin/dashboard');
      window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
      await load(true);
      setDeleteTarget(null);
      showToast('Enquiry deleted', 'info');
    } catch {
      showToast('Failed to delete enquiry', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Inbox</p>
        <h1 className="font-display text-lg sm:text-xl font-bold uppercase text-[#0E0E0E]">
          Contact Enquiries
        </h1>
      </div>

      <div className="space-y-4">
        {loading && enquiries.length === 0 ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-white border border-black/10 p-5 space-y-3 animate-pulse">
              <div className="h-4 w-48 bg-black/10 rounded" />
              <div className="h-3 w-72 bg-black/10 rounded" />
              <div className="h-12 w-full bg-black/5 rounded" />
            </div>
          ))
        ) : enquiries.length === 0 ? (
          <div className="bg-white border border-black/10 p-8 text-center text-xs text-[#52525B]">
            No enquiries received yet.
          </div>
        ) : (
          enquiries.map((enq) => (
          <div key={enq._id} className="bg-white border border-black/10 p-4 sm:p-5 text-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/10 pb-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm uppercase text-[#0E0E0E]">{enq.subject}</span>
                  {enq.source === 'chatbot' && (
                    <span className="bg-[#8B0E18] text-[#FAFAFA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                      Chatbot
                    </span>
                  )}
                </div>
                <p className="text-[#52525B] break-words mt-0.5">
                  From: {enq.name} ({enq.email}) {enq.phone && `• ${enq.phone}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={enq.status}
                  onChange={(e) => updateEnquiry(enq._id, { status: e.target.value })}
                  className="min-h-[38px] border border-black/20 px-2.5 py-1.5 bg-[#FAFAFA] text-[#0E0E0E] font-semibold uppercase"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(enq)}
                  aria-label="Delete enquiry"
                  className="min-h-[38px] min-w-[38px] border border-red-200 bg-red-50 flex items-center justify-center text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-[#3A3A3A] leading-relaxed">{enq.message}</p>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                value={notesMap[enq._id] ?? ''}
                onChange={(e) => setNotesMap({ ...notesMap, [enq._id]: e.target.value })}
                placeholder="Internal admin note..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    updateEnquiry(enq._id, { adminNotes: notesMap[enq._id] ?? '' });
                  }
                }}
                className="flex-1 min-h-[38px] border border-black/20 px-3 py-2 min-w-0"
              />
              <button
                type="button"
                onClick={() => updateEnquiry(enq._id, { adminNotes: notesMap[enq._id] ?? '' })}
                className="min-h-[38px] bg-[#0E0E0E] text-white px-4 py-2 font-semibold uppercase hover:bg-[#3A3A3A] transition-colors cursor-pointer shrink-0"
              >
                Save Note
              </button>
            </div>
          </div>
        ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove the enquiry "${deleteTarget.subject}" from ${deleteTarget.name}?`
            : ''
        }
        confirmLabel="Delete Enquiry"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
