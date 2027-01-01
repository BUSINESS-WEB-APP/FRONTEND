import { useEffect, useState } from 'react';
import { Save, Eye, Mail, MapPin, ShieldCheck, X, FileSpreadsheet, RefreshCw, ExternalLink, AlertCircle, CheckCircle2 } from 'lucide-react';
import api, { invalidateApiCache, setPageSEO, validateExternalUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';

export default function AdminSettingsPage() {
  const { user, refreshUser } = useAuth();
  const { settings, refreshStore } = useStore();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    name: '',
    phone: '',
    currentPassword: '',
    newPassword: '',
  });
  const [storeForm, setStoreForm] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingStore, setSavingStore] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sheetsStatus, setSheetsStatus] = useState(null);
  const [sheetsLoading, setSheetsLoading] = useState(true);
  const [sheetsBusy, setSheetsBusy] = useState(false);

  const loadSheetsStatus = async (verify = false) => {
    setSheetsLoading(true);
    try {
      const { data } = await api.get(`/admin/google-sheets/status${verify ? '?verify=true' : ''}`);
      setSheetsStatus(data);
      if (verify) {
        if (data.status === 'connected') {
          showToast('Google Sheets connection verified');
        } else {
          showToast(data.lastError || 'Google Sheets needs configuration', 'error');
        }
      }
    } catch {
      setSheetsStatus(null);
    } finally {
      setSheetsLoading(false);
    }
  };

  const handleSyncSheetsNow = async () => {
    if (sheetsBusy) return;
    setSheetsBusy(true);
    try {
      const { data } = await api.post('/admin/google-sheets/sync');
      setSheetsStatus(data);
      if (data.syncResult?.synced) {
        showToast('All REDVEIN sections synced to Google Sheets');
      } else {
        showToast(data.lastError || 'Google Sheets sync failed', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Google Sheets sync failed', 'error');
    } finally {
      setSheetsBusy(false);
    }
  };

  useEffect(() => {
    setPageSEO('Admin Settings | REDVEIN Admin');
    loadSheetsStatus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      setProfile((p) => ({
        ...p,
        name: p.name || user.name || '',
        phone: p.phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (settings) {
      setStoreForm((prev) => prev || settings);
    }
  }, [settings]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', profile);
      await refreshUser();
      setProfile((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      showToast('Admin profile updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update admin profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveStore = async (e) => {
    e.preventDefault();
    if (!storeForm || savingStore) return;
    setSavingStore(true);

    const threshold = Number(storeForm.shippingConfig?.freeShippingThreshold);
    const shippingFee = Number(storeForm.shippingConfig?.standardShippingFee);
    const contact = storeForm.contactInfo || {};
    const normalizedSocials = {};
    for (const [key, label] of [
      ['instagram', 'Instagram URL'],
      ['facebook', 'Facebook URL'],
      ['youtube', 'YouTube URL'],
      ['whatsapp', 'WhatsApp URL'],
    ]) {
      const check = validateExternalUrl(contact[key]);
      if (!check.valid) {
        setSavingStore(false);
        showToast(
          `Invalid ${label}. Clear the field and paste a clean link starting with https://`,
          'error'
        );
        return;
      }
      normalizedSocials[key] = check.url;
    }

    const payload = {
      storeName: (storeForm.storeName || '').trim() || 'REDVEIN',
      tagline: (storeForm.tagline || '').trim(),
      shippingConfig: {
        ...(storeForm.shippingConfig || {}),
        freeShippingThreshold: Number.isFinite(threshold) && threshold >= 0 ? threshold : 1999,
        standardShippingFee: Number.isFinite(shippingFee) && shippingFee >= 0 ? shippingFee : 99,
      },
      paymentConfig: {
        ...(storeForm.paymentConfig || {}),
        razorpayEnabled: storeForm.paymentConfig?.razorpayEnabled !== false,
      },
      contactInfo: {
        ...contact,
        email: (contact.email || '').trim(),
        address: (contact.address || '').trim(),
        ...normalizedSocials,
      },
      seoDefaults: storeForm.seoDefaults,
    };

    const submitWithRetry = async () => {
      try {
        return await api.put('/settings', payload);
      } catch (err) {
        const status = err?.response?.status;
        if (!status || status >= 502) {
          await new Promise((r) => setTimeout(r, 1500));
          return api.put('/settings', payload);
        }
        throw err;
      }
    };

    try {
      const { data } = await submitWithRetry();
      if (data?.settings) {
        setStoreForm(data.settings);
      }
      invalidateApiCache('/settings');
      invalidateApiCache('/storefront/bootstrap');
      await refreshStore();
      showToast('Store settings saved & synced');
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.response?.status === 401
          ? 'Session expired — please sign in again'
          : 'Failed to save store settings. Please try again.');
      showToast(msg, 'error');
    } finally {
      setSavingStore(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Configuration</p>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#0E0E0E] mt-0.5">
            Admin Profile &amp; Store Settings
          </h1>
        </div>
        {storeForm && (
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="w-full sm:w-auto min-h-[40px] border border-[#0E0E0E] bg-white text-[#0E0E0E] px-4 py-2 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <Eye className="w-4 h-4" /> Website Preview
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <form onSubmit={handleSaveProfile} className="lg:col-span-5 bg-white text-[#0E0E0E] border border-black/15 rounded-2xl p-4 sm:p-6 space-y-4 h-fit">
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#0E0E0E]">
            Admin Profile
          </h2>
          <div>
            <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Admin Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
          <div className="pt-3 border-t border-black/10 space-y-2.5">
            <p className="font-bold uppercase text-[#0E0E0E]">Update Password</p>
            <input
              type="password"
              placeholder="Current Password"
              value={profile.currentPassword}
              onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
            <input
              type="password"
              placeholder="New Password"
              value={profile.newPassword}
              onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full sm:w-auto min-h-[38px] rounded-full bg-[#0E0E0E] text-white px-6 py-2 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {savingProfile ? 'Updating Profile...' : 'Update Admin Profile'}
          </button>
        </form>

        {storeForm && (
          <form onSubmit={handleSaveStore} className="lg:col-span-7 bg-white text-[#0E0E0E] border border-black/15 rounded-2xl p-4 sm:p-6 space-y-4">
            <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#0E0E0E]">
              Store &amp; Payment Settings
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Brand / Store Name</label>
                <input
                  value={storeForm.storeName || ''}
                  onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                  className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Support Email</label>
                <input
                  value={storeForm.contactInfo?.email || ''}
                  onChange={(e) =>
                    setStoreForm({
                      ...storeForm,
                      contactInfo: { ...storeForm.contactInfo, email: e.target.value },
                    })
                  }
                  className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/10">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeForm.paymentConfig?.razorpayEnabled !== false}
                  onChange={(e) =>
                    setStoreForm({
                      ...storeForm,
                      paymentConfig: { ...storeForm.paymentConfig, razorpayEnabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-[#0E0E0E]"
                />
                <span className="font-semibold uppercase text-[#3A3A3A]">Enable Razorpay Online Payments</span>
              </label>
              <span className="rounded-full bg-[#FAFAFA] border border-[#8B0E18]/30 px-3 py-1 font-semibold uppercase text-[10px] text-[#8B0E18]">
                Cash on Delivery: Disabled Storewide
              </span>
            </div>

            <div>
              <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Studio Address</label>
              <input
                value={storeForm.contactInfo?.address || ''}
                onChange={(e) =>
                  setStoreForm({
                    ...storeForm,
                    contactInfo: { ...storeForm.contactInfo, address: e.target.value },
                  })
                }
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-black/10">
              {[
                ['instagram', 'Instagram URL', 'https://www.instagram.com/yourhandle'],
                ['facebook', 'Facebook URL', 'https://facebook.com/yourpage'],
                ['youtube', 'YouTube URL', 'https://youtube.com/@yourchannel'],
                ['whatsapp', 'WhatsApp URL', 'https://wa.me/919677493165'],
              ].map(([key, label, placeholder]) => (
                <div key={key} className="flex flex-col justify-end">
                  <label className="block font-semibold uppercase mb-1.5 text-[#3A3A3A] whitespace-nowrap">
                    {label}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={placeholder}
                      value={storeForm.contactInfo?.[key] || ''}
                      onChange={(e) =>
                        setStoreForm({
                          ...storeForm,
                          contactInfo: { ...storeForm.contactInfo, [key]: e.target.value },
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 pr-8 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                    />
                    {storeForm.contactInfo?.[key] && (
                      <button
                        type="button"
                        onClick={() =>
                          setStoreForm({
                            ...storeForm,
                            contactInfo: { ...storeForm.contactInfo, [key]: '' },
                          })
                        }
                        aria-label={`Clear ${label}`}
                        title="Clear URL"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#0E0E0E] p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={savingStore}
              className="w-full sm:w-auto min-h-[38px] rounded-full bg-[#0E0E0E] text-white px-6 py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#3A3A3A] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#E04B56]" />{' '}
              {savingStore ? 'Saving Settings...' : 'Save Store Configuration'}
            </button>
          </form>
        )}
      </div>

      {/* Google Sheets Synchronization Panel */}
      <div className="bg-white border border-black/10 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/10 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base uppercase text-[#0E0E0E]">
                Google Sheets Live Synchronization
              </h2>
              <p className="text-[11px] text-[#52525B]">
                Background mirroring from MongoDB to your existing REDVEIN Google Spreadsheet
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                sheetsStatus?.status === 'connected'
                  ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                  : sheetsStatus?.status === 'error'
                  ? 'bg-red-50 text-[#8B0E18] border-[#8B0E18]/40'
                  : 'bg-[#FAFAFA] text-[#52525B] border-black/15'
              }`}
            >
              {sheetsStatus?.status === 'connected' ? (
                <CheckCircle2 className="w-3 h-3 text-[#E04B56]" />
              ) : (
                <AlertCircle className="w-3 h-3 text-[#8B0E18]" />
              )}
              {sheetsLoading && !sheetsStatus
                ? 'Checking...'
                : sheetsStatus?.status === 'connected'
                ? 'Connected'
                : sheetsStatus?.status === 'error'
                ? 'Sync Error'
                : 'Credentials Needed'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="bg-[#FAFAFA] border border-black/10 rounded-xl p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
              Target Spreadsheet ID
            </p>
            <p className="font-mono text-[11px] font-semibold text-[#0E0E0E] mt-1 break-all">
              {sheetsStatus?.spreadsheetId || '1Qdkm6oUBogbfyH2eaXWGmtcIr0TFTKdWIi3kCCwXHQ0'}
            </p>
          </div>
          <div className="bg-[#FAFAFA] border border-black/10 rounded-xl p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
              Last Successful Sync
            </p>
            <p className="font-semibold text-[#0E0E0E] mt-1">
              {sheetsStatus?.lastSyncAt
                ? new Date(sheetsStatus.lastSyncAt).toLocaleString('en-IN')
                : 'Not synced yet'}
            </p>
          </div>
          <div className="bg-[#FAFAFA] border border-black/10 rounded-xl p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
              Server Auth Account
            </p>
            <p className="text-[11px] font-semibold text-[#0E0E0E] mt-1 break-all">
              {sheetsStatus?.serviceAccountEmail || 'Not configured in server env'}
            </p>
          </div>
        </div>

        {sheetsStatus?.lastError && (
          <div className="bg-red-50 border border-[#8B0E18]/30 rounded-xl p-3.5 text-xs text-[#8B0E18]">
            <p className="font-bold uppercase text-[10px] tracking-wider">Latest Sync Notice / Error</p>
            <p className="mt-1">{sheetsStatus.lastError}</p>
            {!sheetsStatus.configured && (
              <p className="mt-1.5 text-[11px] text-[#3A3A3A]">
                Set <code className="font-mono bg-white px-1 py-0.5 border border-black/10">GOOGLE_SERVICE_ACCOUNT_JSON</code>{' '}
                (or <code className="font-mono bg-white px-1 py-0.5 border border-black/10">GOOGLE_SERVICE_ACCOUNT_EMAIL</code> +{' '}
                <code className="font-mono bg-white px-1 py-0.5 border border-black/10">GOOGLE_PRIVATE_KEY</code>) in your backend
                environment variables, and share the Google Sheet as <strong>Editor</strong> with that service account email.
              </p>
            )}
          </div>
        )}

        {sheetsStatus?.tabCounts && Object.keys(sheetsStatus.tabCounts).length > 0 && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#52525B] mb-2">
              Synchronized Tabs &amp; Row Counts
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(sheetsStatus.tabCounts).map(([tab, count]) => (
                <span
                  key={tab}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFAFA] border border-black/10 px-3 py-1 text-[11px] font-semibold text-[#0E0E0E]"
                >
                  <span>{tab}</span>
                  <span className="rounded-full bg-[#0E0E0E] text-white px-1.5 py-0.5 text-[10px] leading-none">
                    {count}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleSyncSheetsNow}
            disabled={sheetsBusy}
            className="min-h-[38px] rounded-full bg-[#0E0E0E] text-white px-5 py-2 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#8B0E18] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${sheetsBusy ? 'animate-spin' : ''}`} />
            {sheetsBusy ? 'Syncing All Tabs...' : 'Sync All Data Now'}
          </button>
          <button
            type="button"
            onClick={() => loadSheetsStatus(true)}
            disabled={sheetsLoading}
            className="min-h-[38px] rounded-full border border-black/20 bg-white text-[#0E0E0E] px-5 py-2 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:border-[#0E0E0E] transition-colors cursor-pointer"
          >
            Test Connection
          </button>
          <a
            href={
              sheetsStatus?.spreadsheetUrl ||
              'https://docs.google.com/spreadsheets/d/1Qdkm6oUBogbfyH2eaXWGmtcIr0TFTKdWIi3kCCwXHQ0/edit?gid=1106791542'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] rounded-full border border-black/20 bg-white text-[#0E0E0E] px-5 py-2 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#FAFAFA] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open Spreadsheet
          </a>
        </div>
      </div>

      {previewOpen && storeForm && (
        <WebsitePreviewModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={`Storefront Settings Preview — ${storeForm.storeName || 'REDVEIN'}`}
          subtitle="How store name, payment policy, and studio contacts appear live"
          urlPath="/contact"
        >
          <div className="p-5 sm:p-10 max-w-3xl mx-auto space-y-6">
            <div className="bg-white border border-black/15 p-5 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0E0E0E] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold uppercase text-[#0E0E0E]">Payment Checkout Preview</p>
                <p className="text-xs text-neutral-600 mt-1">
                  Razorpay Prepaid Online:{' '}
                  <strong>
                    {storeForm.paymentConfig?.razorpayEnabled !== false ? 'Enabled' : 'Disabled'}
                  </strong>{' '}
                  • COD: Disabled
                </p>
              </div>
            </div>

            <div className="bg-[#0E0E0E] text-white p-6 sm:p-8 space-y-4">
              <p className="font-display text-xl font-extrabold uppercase">
                {storeForm.storeName || 'REDVEIN'} — Footer &amp; Studio Desk
              </p>
              <div className="space-y-2 text-xs text-white/80">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#E04B56] shrink-0 mt-0.5" />
                  <span>{storeForm.contactInfo?.address || 'Studio address not set'}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#E04B56] shrink-0" />
                  <span>{storeForm.contactInfo?.email || 'redvein.co@gmail.com'}</span>
                </p>
              </div>
              <div className="pt-3 border-t border-white/15 flex flex-wrap gap-2 text-[11px] uppercase font-semibold">
                {['instagram', 'facebook', 'youtube', 'whatsapp']
                  .filter((net) => storeForm.contactInfo?.[net])
                  .map((net) => (
                    <span
                      key={net}
                      className="border border-white/25 px-3 py-1 text-white/90"
                    >
                      {net}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </WebsitePreviewModal>
      )}
    </div>
  );
}
