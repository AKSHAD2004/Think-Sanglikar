import { useState } from 'react';
import { Image as ImageIcon, Save, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { IntroSettings, MediaItem } from '../../types';
import { MediaManager } from './MediaManager';

interface IntroManagerProps {
  intro: IntroSettings;
  media: MediaItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function IntroManager({ intro, media, onRefresh, onNotify }: IntroManagerProps) {
  const [form, setForm] = useState<IntroSettings>(intro);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'logo' | number | null>(null);

  const handleSave = async () => {
    if (!supabase) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('intro_settings').upsert(
        {
          id: 1,
          is_enabled: form.isEnabled,
          greeting_prefix: form.greetingPrefix.trim(),
          logo_url: form.logoUrl.trim(),
          tagline: form.tagline.trim(),
          instagram_url: form.instagramUrl.trim(),
          instagram_label: form.instagramLabel.trim(),
          enter_label: form.enterLabel.trim(),
          replay_label: form.replayLabel.trim(),
          auto_close_ms: Math.max(1000, Number(form.autoCloseMs) || 6000),
          tiles: form.tiles,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (error) throw error;
      onNotify('प्रस्तावना स्क्रीन जतन केली (Intro settings saved).');
      await onRefresh();
    } catch (err) {
      onNotify(`त्रुटी: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface border border-outline rounded-md p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
          <label className="inline-flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={form.isEnabled}
              onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })}
            />
            प्रस्तावना स्क्रीन चालू ठेवा (Enable Intro Screen)
          </label>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'जतन होत आहे...' : 'जतन करा (Save)'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">स्वागत मजकूर (Greeting Suffix)</span>
            <input
              type="text"
              value={form.greetingPrefix}
              onChange={(e) => setForm({ ...form, greetingPrefix: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">टॅगलाइन (Tagline)</span>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold">लोगो प्रतिमा (Logo URL)</span>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                className="flex-1 px-3 py-2 border border-outline-strong rounded text-sm"
              />
              <button
                type="button"
                onClick={() => setPickerTarget('logo')}
                className="px-3 py-2 border border-outline-strong rounded text-xs font-semibold hover:border-primary"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">स्वयं-बंद वेळ (Auto-close Seconds)</span>
            <input
              type="number"
              min={1}
              max={60}
              value={Math.round(form.autoCloseMs / 1000)}
              onChange={(e) =>
                setForm({ ...form, autoCloseMs: (Number(e.target.value) || 6) * 1000 })
              }
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">इन्स्टाग्राम लिंक (Instagram URL)</span>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">इन्स्टाग्राम बटण (Instagram Label)</span>
            <input
              type="text"
              value={form.instagramLabel}
              onChange={(e) => setForm({ ...form, instagramLabel: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">प्रवेश बटण (Enter Label)</span>
            <input
              type="text"
              value={form.enterLabel}
              onChange={(e) => setForm({ ...form, enterLabel: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">पुन्हा पाहा बटण (Replay Label)</span>
            <input
              type="text"
              value={form.replayLabel}
              onChange={(e) => setForm({ ...form, replayLabel: e.target.value })}
              className="px-3 py-2 border border-outline-strong rounded text-sm"
            />
          </label>
        </div>
      </div>

      {/* 6 Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {form.tiles.map((tile, idx) => (
          <div key={tile.id || idx} className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h3 className="text-xs font-bold text-primary">
              फोटो #{idx + 1} (Tile {idx + 1})
            </h3>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">मजकूर / कॅप्शन (Caption)</span>
              <input
                type="text"
                value={tile.caption}
                onChange={(e) => {
                  const next = [...form.tiles];
                  next[idx] = { ...tile, caption: e.target.value, alt: e.target.value };
                  setForm({ ...form, tiles: next });
                }}
                className="px-3 py-1.5 border border-outline-strong rounded text-sm"
              />
            </label>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold">प्रतिमा URL (Image URL)</span>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={tile.imageUrl}
                  onChange={(e) => {
                    const next = [...form.tiles];
                    next[idx] = { ...tile, imageUrl: e.target.value };
                    setForm({ ...form, tiles: next });
                  }}
                  className="flex-1 px-3 py-1.5 border border-outline-strong rounded text-sm"
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget(idx)}
                  className="px-3 py-1.5 border border-outline-strong rounded text-xs font-semibold hover:border-primary"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {pickerTarget !== null && (
        <div className="fixed inset-0 z-[60] bg-on-surface/60 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] bg-surface border border-outline rounded-md overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-outline flex justify-between items-center bg-surface-ground">
              <h3 className="font-headline text-sm font-bold">प्रतिमा निवडा (Choose Image)</h3>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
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
                  if (pickerTarget === 'logo') {
                    setForm({ ...form, logoUrl: url });
                  } else if (typeof pickerTarget === 'number') {
                    const next = [...form.tiles];
                    next[pickerTarget] = { ...next[pickerTarget], imageUrl: url };
                    setForm({ ...form, tiles: next });
                  }
                  setPickerTarget(null);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
