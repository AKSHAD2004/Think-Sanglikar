import { useState } from 'react';
import { Image as ImageIcon, Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ContactMessage, MediaItem, SiteSettings } from '../../types';
import { MediaManager } from './MediaManager';

interface SiteSettingsManagerProps {
  site: SiteSettings;
  media: MediaItem[];
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function SiteSettingsManager({
  site,
  media,
  messages,
  onRefresh,
  onNotify,
}: SiteSettingsManagerProps) {
  const [form, setForm] = useState<SiteSettings>(site);
  const [saving, setSaving] = useState(false);
  const [pickerField, setPickerField] = useState<'logo' | 'favicon' | 'seo' | null>(null);

  const handleSave = async () => {
    if (!supabase) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('site_settings').upsert(
        {
          id: 1,
          site_title: form.siteTitle.trim(),
          logo_text_top: form.logoTextTop.trim(),
          logo_text_bottom: form.logoTextBottom.trim(),
          logo_image_url: form.logoImageUrl.trim(),
          favicon_url: form.faviconUrl.trim(),
          top_tagline: form.topTagline.trim(),
          menu_items: form.menuItems,
          social_links: form.socialLinks,
          contact_location: form.contactLocation.trim(),
          contact_email: form.contactEmail.trim(),
          contact_intro: form.contactIntro.trim(),
          privacy_sections: form.privacySections,
          footer_copyright: form.footerCopyright.trim(),
          theme_colors: form.themeColors,
          seo_title: form.seoTitle.trim(),
          seo_description: form.seoDescription.trim(),
          seo_image_url: form.seoImageUrl.trim(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (error) throw error;
      onNotify('संकेतस्थळ सेटिंग्ज जतन केल्या (Site settings saved).');
      await onRefresh();
    } catch (err) {
      onNotify(`त्रुटी: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'जतन होत आहे...' : 'सर्व सेटिंग्ज जतन करा (Save All)'}</span>
        </button>
      </div>

      {/* Brand & SEO */}
      <section className="bg-surface border border-outline rounded-md p-5 flex flex-col gap-4">
        <h3 className="font-headline text-base font-bold border-b border-outline pb-2">
          ब्रँड, लोगो आणि SEO (Brand, Logo & SEO)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">संकेतस्थळ शीर्षक (Site Title)</span>
            <input
              type="text"
              value={form.siteTitle}
              onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">वरची टॅगलाइन (Top Bar Tagline)</span>
            <input
              type="text"
              value={form.topTagline}
              onChange={(e) => setForm({ ...form, topTagline: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">लोगो मजकूर वर (Logo Top Text)</span>
            <input
              type="text"
              value={form.logoTextTop}
              onChange={(e) => setForm({ ...form, logoTextTop: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">लोगो मजकूर खाली (Logo Bottom Text)</span>
            <input
              type="text"
              value={form.logoTextBottom}
              onChange={(e) => setForm({ ...form, logoTextBottom: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold">लोगो प्रतिमा URL (ऐच्छिक / Optional Logo Image)</span>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.logoImageUrl}
                onChange={(e) => setForm({ ...form, logoImageUrl: e.target.value })}
                className="flex-1 px-3 py-2 border border-outline-strong rounded text-sm"
              />
              <button
                type="button"
                onClick={() => setPickerField('logo')}
                className="px-3 py-2 border border-outline-strong rounded text-xs"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold">फेविकॉन URL (Favicon URL)</span>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.faviconUrl}
                onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })}
                className="flex-1 px-3 py-2 border border-outline-strong rounded text-sm"
              />
              <button
                type="button"
                onClick={() => setPickerField('favicon')}
                className="px-3 py-2 border border-outline-strong rounded text-xs"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">SEO शीर्षक (SEO Title)</span>
            <input
              type="text"
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold">शेअर प्रतिमा URL (OG Share Image)</span>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.seoImageUrl}
                onChange={(e) => setForm({ ...form, seoImageUrl: e.target.value })}
                className="flex-1 px-3 py-2 border border-outline-strong rounded text-sm"
              />
              <button
                type="button"
                onClick={() => setPickerField('seo')}
                className="px-3 py-2 border border-outline-strong rounded text-xs"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-xs font-semibold">SEO वर्णन (SEO Description)</span>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
        </div>
      </section>

      {/* Theme Colors */}
      <section className="bg-surface border border-outline rounded-md p-5 flex flex-col gap-4">
        <h3 className="font-headline text-base font-bold border-b border-outline pb-2">
          थीम रंग (Theme Colours)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(
            [
              ['primary', 'मुख्य रंग (Primary)'],
              ['primaryHover', 'मुख्य होव्हर (Primary Hover)'],
              ['amber', 'पिवळा/अंबर (Amber)'],
              ['amberDeep', 'गडद अंबर (Amber Text)'],
              ['surface', 'कार्ड पार्श्वभूमी (Surface)'],
              ['surfaceGround', 'पृष्ठ पार्श्वभूमी (Background)'],
              ['onSurface', 'मजकूर रंग (Text)'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex flex-col gap-1">
              <span className="text-xs font-semibold">{label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.themeColors[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      themeColors: { ...form.themeColors, [key]: e.target.value },
                    })
                  }
                  className="w-9 h-9 rounded border border-outline-strong cursor-pointer"
                />
                <span className="text-xs font-mono text-on-surface-muted">
                  {form.themeColors[key]}
                </span>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Social Links & Menu */}
      <section className="bg-surface border border-outline rounded-md p-5 flex flex-col gap-4">
        <h3 className="font-headline text-base font-bold border-b border-outline pb-2">
          सोशल मीडिया आणि मेनू (Social Links & Menu)
        </h3>
        <div className="space-y-3">
          {form.socialLinks.map((soc, idx) => (
            <div key={soc.id} className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 sm:p-0 border sm:border-0 border-outline rounded">
              <input
                type="text"
                value={soc.network}
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...soc, network: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
                className="w-full sm:w-32 px-3 py-1.5 border border-outline-strong rounded text-sm"
              />
              <input
                type="url"
                value={soc.url}
                placeholder="https://..."
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...soc, url: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
                className="w-full sm:flex-1 px-3 py-1.5 border border-outline-strong rounded text-sm"
              />
              <label className="inline-flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={soc.isVisible}
                  onChange={(e) => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...soc, isVisible: e.target.checked };
                    setForm({ ...form, socialLinks: next });
                  }}
                />
                दाखवा
              </label>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-outline space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold">वरचा / फूटर मेनू (Utility Menu)</span>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  menuItems: [
                    ...form.menuItems,
                    {
                      id: `menu-${Date.now()}`,
                      label: 'नवीन लिंक',
                      action: 'url',
                      url: 'https://',
                      isVisible: true,
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
            >
              <Plus className="w-3.5 h-3.5" /> जोडा
            </button>
          </div>
          {form.menuItems.map((m, idx) => (
            <div key={m.id} className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 p-2.5 sm:p-0 border sm:border-0 border-outline rounded">
              <input
                type="text"
                value={m.label}
                onChange={(e) => {
                  const next = [...form.menuItems];
                  next[idx] = { ...m, label: e.target.value };
                  setForm({ ...form, menuItems: next });
                }}
                className="w-full sm:w-40 px-2.5 py-1.5 border border-outline-strong rounded text-sm"
              />
              <select
                value={m.action}
                onChange={(e) => {
                  const next = [...form.menuItems];
                  next[idx] = {
                    ...m,
                    action: e.target.value as 'home' | 'contact' | 'privacy' | 'url',
                  };
                  setForm({ ...form, menuItems: next });
                }}
                className="w-full sm:w-auto px-2.5 py-1.5 border border-outline-strong rounded text-sm bg-surface"
              >
                <option value="contact">Contact Modal</option>
                <option value="privacy">Privacy Modal</option>
                <option value="home">Home</option>
                <option value="url">External URL</option>
              </select>
              {m.action === 'url' && (
                <input
                  type="url"
                  value={m.url ?? ''}
                  onChange={(e) => {
                    const next = [...form.menuItems];
                    next[idx] = { ...m, url: e.target.value };
                    setForm({ ...form, menuItems: next });
                  }}
                  className="w-full sm:flex-1 px-2.5 py-1.5 border border-outline-strong rounded text-sm"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    menuItems: form.menuItems.filter((_, i) => i !== idx),
                  })
                }
                className="p-1.5 text-on-surface-muted hover:text-primary"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Contact & Footer */}
      <section className="bg-surface border border-outline rounded-md p-5 flex flex-col gap-4">
        <h3 className="font-headline text-base font-bold border-b border-outline pb-2">
          संपर्क आणि फूटर (Contact & Footer)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">पत्ता (Location)</span>
            <input
              type="text"
              value={form.contactLocation}
              onChange={(e) => setForm({ ...form, contactLocation: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">ई-मेल (Contact Email)</span>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-xs font-semibold">संपर्क परिचय (Contact Intro)</span>
            <textarea
              rows={2}
              value={form.contactIntro}
              onChange={(e) => setForm({ ...form, contactIntro: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-xs font-semibold">फूटर कॉपीराइट (Footer Copyright)</span>
            <input
              type="text"
              value={form.footerCopyright}
              onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
        </div>
      </section>

      {/* Contact Messages Inbox */}
      <section className="bg-surface border border-outline rounded-md p-5 flex flex-col gap-3">
        <h3 className="font-headline text-base font-bold border-b border-outline pb-2">
          प्राप्त संदेश (Contact Messages: {messages.length})
        </h3>
        {messages.length === 0 ? (
          <p className="text-sm text-on-surface-muted">अजून कोणतेही संदेश नाहीत.</p>
        ) : (
          <div className="divide-y divide-outline">
            {messages.map((msg) => (
              <div key={msg.id} className="py-3 text-sm">
                <div className="flex justify-between gap-2 font-semibold">
                  <span>
                    {msg.name} ({msg.email})
                  </span>
                  <span className="text-xs text-on-surface-muted">
                    {new Date(msg.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-on-surface-variant mt-1">{msg.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {pickerField && (
        <div className="fixed inset-0 z-[60] bg-on-surface/60 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] bg-surface border border-outline rounded-md overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-outline flex justify-between items-center bg-surface-ground">
              <h3 className="font-headline text-sm font-bold">प्रतिमा निवडा (Choose Image)</h3>
              <button
                type="button"
                onClick={() => setPickerField(null)}
                className="p-1 text-on-surface-muted hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto">
              <MediaManager
                media={media}
                onRefresh={onRefresh}
                onNotify={onNotify}
                onSelectUrl={(url) => {
                  if (pickerField === 'logo') setForm({ ...form, logoImageUrl: url });
                  if (pickerField === 'favicon') setForm({ ...form, faviconUrl: url });
                  if (pickerField === 'seo') setForm({ ...form, seoImageUrl: url });
                  setPickerField(null);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
