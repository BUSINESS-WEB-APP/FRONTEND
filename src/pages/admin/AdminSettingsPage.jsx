import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api, { setPageSEO } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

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

  useEffect(() => {
    setPageSEO('Admin Settings | RAWFORM® Admin');
    if (user) setProfile((p) => ({ ...p, name: user.name || '', phone: user.phone || '' }));
    if (settings) setStoreForm(settings);
  }, [user, settings]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profile);
      await refreshUser();
      setProfile((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      showToast('Admin profile updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleSaveStore = async (e) => {
    e.preventDefault();
    try {
      await api.put('/settings', {
        storeName: storeForm.storeName,
        tagline: storeForm.tagline,
        shippingConfig: storeForm.shippingConfig,
        paymentConfig: storeForm.paymentConfig,
        contactInfo: storeForm.contactInfo,
        seoDefaults: storeForm.seoDefaults,
      });
      await refreshStore();
      showToast('Store settings saved & synced');
    } catch {
      showToast('Failed to save store settings', 'error');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 text-xs">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Configuration</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
          Admin Profile &amp; Store Settings
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <form onSubmit={handleSaveProfile} className="lg:col-span-5 bg-white border border-black/10 p-4 sm:p-6 space-y-4 h-fit">
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717]">
            Admin Profile
          </h2>
          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">Admin Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>
          <div className="pt-3 border-t border-black/10 space-y-2.5">
            <p className="font-bold uppercase text-[#171717]">Update Password</p>
            <input
              type="password"
              placeholder="Current Password"
              value={profile.currentPassword}
              onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
            <input
              type="password"
              placeholder="New Password"
              value={profile.newPassword}
              onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto min-h-[42px] bg-[#171717] text-white px-5 py-3 font-semibold uppercase tracking-wider hover:bg-[#333333] transition-colors cursor-pointer"
          >
            Update Admin Profile
          </button>
        </form>

        {storeForm && (
          <form onSubmit={handleSaveStore} className="lg:col-span-7 bg-white border border-black/10 p-4 sm:p-6 space-y-4">
            <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717]">
              Store, Shipping &amp; Payment Settings
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">Brand / Store Name</label>
                <input
                  value={storeForm.storeName || ''}
                  onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">Support Email</label>
                <input
                  value={storeForm.contactInfo?.email || ''}
                  onChange={(e) =>
                    setStoreForm({
                      ...storeForm,
                      contactInfo: { ...storeForm.contactInfo, email: e.target.value },
                    })
                  }
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">
                  Free Shipping Threshold (₹)
                </label>
                <input
                  type="number"
                  value={storeForm.shippingConfig?.freeShippingThreshold ?? 1999}
                  onChange={(e) =>
                    setStoreForm({
                      ...storeForm,
                      shippingConfig: {
                        ...storeForm.shippingConfig,
                        freeShippingThreshold: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">
                  Standard Shipping Fee (₹)
                </label>
                <input
                  type="number"
                  value={storeForm.shippingConfig?.standardShippingFee ?? 99}
                  onChange={(e) =>
                    setStoreForm({
                      ...storeForm,
                      shippingConfig: {
                        ...storeForm.shippingConfig,
                        standardShippingFee: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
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
                  className="w-4 h-4 accent-[#171717]"
                />
                <span className="font-semibold uppercase text-[#333333]">Enable Razorpay Online Payments</span>
              </label>
              <span className="bg-[#F5F5F0] border border-[#C6B69A] px-3 py-1.5 font-semibold uppercase text-[11px] text-[#171717]">
                Cash on Delivery: Disabled Storewide
              </span>
            </div>

            <div>
              <label className="block font-semibold uppercase mb-1 text-[#333333]">Studio Address</label>
              <input
                value={storeForm.contactInfo?.address || ''}
                onChange={(e) =>
                  setStoreForm({
                    ...storeForm,
                    contactInfo: { ...storeForm.contactInfo, address: e.target.value },
                  })
                }
                className="w-full min-h-[40px] border border-black/20 px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-black/10">
              {[
                ['instagram', 'Instagram URL'],
                ['facebook', 'Facebook URL'],
                ['youtube', 'YouTube URL'],
                ['whatsapp', 'WhatsApp URL (e.g. https://wa.me/919820044120)'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block font-semibold uppercase mb-1 text-[#333333]">{label}</label>
                  <input
                    value={storeForm.contactInfo?.[key] || ''}
                    onChange={(e) =>
                      setStoreForm({
                        ...storeForm,
                        contactInfo: { ...storeForm.contactInfo, [key]: e.target.value },
                      })
                    }
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[42px] bg-[#171717] text-white px-6 py-3 font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#333333] transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#C6B69A]" /> Save Store Configuration
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
