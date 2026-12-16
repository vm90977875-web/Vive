import { useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Pause,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  computeCtrPercent,
  type AdBannerRecord,
  type AdMediaType,
  type AdSlot,
} from '../../lib/analyticsHelpers';
import {
  createAdBanner,
  deleteAdBanner,
  toggleAdActiveState,
  updateAdBanner,
  type AdBannerInput,
} from '../../lib/firebase';

interface AdManagerPanelProps {
  ads: AdBannerRecord[];
  loading: boolean;
}

const EMPTY_FORM: AdBannerInput = {
  title: '',
  subtitle: '',
  slot: 'top_banner',
  mediaType: 'image',
  mediaUrl: '',
  targetUrl: '',
  ctaLabel: 'Explore Now',
  active: true,
  priority: 10,
};

export function AdManagerPanel({ ads, loading }: AdManagerPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [form, setForm] = useState<AdBannerInput>(EMPTY_FORM);
  const [saving, setSaving] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (ad: AdBannerRecord) => {
    setEditingId(ad.id);
    setForm({
      title: ad.title,
      subtitle: ad.subtitle ?? '',
      slot: ad.slot,
      mediaType: ad.mediaType,
      mediaUrl: ad.mediaUrl,
      targetUrl: ad.targetUrl ?? '',
      ctaLabel: ad.ctaLabel ?? '',
      active: ad.active,
      priority: ad.priority,
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('Ad title is required.');
      return;
    }
    if (!form.mediaUrl.trim().startsWith('https://')) {
      setFormError('Media URL must be a valid HTTPS link (https://...).');
      return;
    }
    if (form.targetUrl && !form.targetUrl.trim().startsWith('https://')) {
      setFormError('Target Click URL must start with https:// or be left blank.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateAdBanner(editingId, form);
      } else {
        await createAdBanner(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save ad.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad: AdBannerRecord) => {
    await toggleAdActiveState(ad.id, !ad.active);
  };

  const handleDelete = async (adId: string) => {
    await deleteAdBanner(adId);
    setConfirmDeleteId(null);
  };

  const slotLabel = (slot: AdSlot) => {
    if (slot === 'top_banner') return 'Top Banner';
    if (slot === 'mid_banner') return 'Mid Banner';
    return 'Bottom Banner';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            Ad Slot Placements
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Highest-priority active ad per slot renders live on the Student Web App &amp; Android App.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Ad Placement</span>
        </button>
      </div>

      {/* Create / Edit Modal Drawer */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'Edit Ad Placement' : 'Create Ad Placement'}
            </h4>
            <button
              type="button"
              aria-label="Close ad form"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="ad-title"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Title *
                </label>
                <input
                  id="ad-title"
                  type="text"
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="UPSC 2027 Test Series Scholarship"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="ad-subtitle"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Subtitle (optional)
                </label>
                <input
                  id="ad-subtitle"
                  type="text"
                  maxLength={240}
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Save 40% on mock papers and evaluation feedback"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="ad-slot"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Slot *
                </label>
                <select
                  id="ad-slot"
                  value={form.slot}
                  onChange={(e) => setForm({ ...form, slot: e.target.value as AdSlot })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="top_banner">top_banner</option>
                  <option value="mid_banner">mid_banner</option>
                  <option value="bottom_banner">bottom_banner</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ad-mediatype"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Media Type *
                </label>
                <select
                  id="ad-mediatype"
                  value={form.mediaType}
                  onChange={(e) =>
                    setForm({ ...form, mediaType: e.target.value as AdMediaType })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="image">Image (HTTPS Photo)</option>
                  <option value="video">Video (HTTPS MP4/WebM)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="ad-mediaurl"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Media URL (HTTPS) *
                </label>
                <input
                  id="ad-mediaurl"
                  type="url"
                  required
                  value={form.mediaUrl}
                  onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                  placeholder="https://cdn.example.com/banner.jpg"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="ad-targeturl"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Target Click URL (optional)
                </label>
                <input
                  id="ad-targeturl"
                  type="url"
                  value={form.targetUrl}
                  onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                  placeholder="https://example.com/offer"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="ad-cta"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  CTA Button Label
                </label>
                <input
                  id="ad-cta"
                  type="text"
                  maxLength={50}
                  value={form.ctaLabel}
                  onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                  placeholder="Explore Now"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="ad-priority"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Priority (Higher wins slot)
                </label>
                <input
                  id="ad-priority"
                  type="number"
                  min={0}
                  max={1000}
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: Number(e.target.value) || 0 })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>Active immediately</span>
                </label>
              </div>
            </div>

            {/* Live Media Preview */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Live Creative Preview ({slotLabel(form.slot)})
              </div>
              <div className="h-44 rounded-lg overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                {form.mediaUrl.startsWith('https://') ? (
                  form.mediaType === 'video' ? (
                    <video
                      src={form.mediaUrl}
                      controls
                      muted
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={form.mediaUrl}
                      alt={form.title || 'Ad creative preview'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <span className="text-xs text-slate-400">
                    Enter an HTTPS media URL to preview
                  </span>
                )}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {form.title || 'Banner Title'}
                </div>
                {form.subtitle && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                    {form.subtitle}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Ad'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Ads Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : ads.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No ad placements configured yet. Student Web App keeps all ad slots clean and hidden.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Ad</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Campaign</th>
                  <th className="py-3 px-4 font-medium">Slot / Media</th>
                  <th className="py-3 px-4 font-medium text-right">Priority</th>
                  <th className="py-3 px-4 font-medium text-right">Impressions</th>
                  <th className="py-3 px-4 font-medium text-right">Clicks</th>
                  <th className="py-3 px-4 font-medium text-right">CTR</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ads.map((ad) => {
                  const ctr = computeCtrPercent(ad.clicks, ad.impressions);
                  return (
                    <tr
                      key={ad.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-4 max-w-[240px]">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {ad.title}
                        </div>
                        {ad.targetUrl && (
                          <a
                            href={ad.targetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline truncate max-w-full"
                          >
                            <span className="truncate">{ad.targetUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          {ad.mediaType === 'video' ? (
                            <Video className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span>{slotLabel(ad.slot)}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {ad.priority}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {ad.impressions.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {ad.clicks.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {ctr}%
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            ad.active
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {ad.active ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={ad.active ? `Pause ${ad.title}` : `Activate ${ad.title}`}
                            onClick={() => handleToggleActive(ad)}
                            className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                          >
                            {ad.active ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${ad.title}`}
                            onClick={() => openEdit(ad)}
                            className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === ad.id ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(ad.id)}
                              className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${ad.title}`}
                              onClick={() => setConfirmDeleteId(ad.id)}
                              className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
