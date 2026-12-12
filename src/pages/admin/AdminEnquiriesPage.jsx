import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api, { setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminEnquiriesPage() {
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    const { data } = await api.get('/enquiries');
    const list = data.enquiries || [];
    setEnquiries(list);
    const map = {};
    list.forEach((e) => {
      map[e._id] = e.adminNotes || '';
    });
    setNotesMap(map);
  };

  useEffect(() => {
    setPageSEO('Contact Enquiries | RAWFORM® Admin');
    load();
  }, []);

  const updateEnquiry = async (id, patch) => {
    await api.put(`/enquiries/${id}`, patch);
    await load();
    showToast('Enquiry updated');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/enquiries/${deleteTarget._id}`);
      await load();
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
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Inbox</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
          Contact Enquiries
        </h1>
      </div>

      <div className="space-y-4">
        {enquiries.map((enq) => (
          <div key={enq._id} className="bg-white border border-black/10 p-4 sm:p-5 text-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/10 pb-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm uppercase text-[#171717]">{enq.subject}</span>
                  {enq.source === 'chatbot' && (
                    <span className="bg-[#171717] text-[#C6B69A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                      Chatbot
                    </span>
                  )}
                </div>
                <p className="text-[#777777] break-words mt-0.5">
                  From: {enq.name} ({enq.email}) {enq.phone && `• ${enq.phone}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={enq.status}
                  onChange={(e) => updateEnquiry(enq._id, { status: e.target.value })}
                  className="min-h-[38px] border border-black/20 px-2.5 py-1.5 bg-[#F5F5F0] text-[#171717] font-semibold uppercase"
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
            <p className="text-[#333333] leading-relaxed">{enq.message}</p>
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
                className="min-h-[38px] bg-[#171717] text-white px-4 py-2 font-semibold uppercase hover:bg-[#333333] transition-colors cursor-pointer shrink-0"
              >
                Save Note
              </button>
            </div>
          </div>
        ))}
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
