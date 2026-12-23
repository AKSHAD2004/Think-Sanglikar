import { ChangeEvent, useState } from 'react';
import { Check, Image as ImageIcon, RefreshCw, Trash2, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { MediaItem } from '../../types';
import { ConfirmDialog } from './ConfirmDialog';

interface MediaManagerProps {
  media: MediaItem[];
  onRefresh: () => Promise<void>;
  onSelectUrl?: (url: string, alt: string) => void;
  onNotify: (msg: string) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
const MAX_RAW_SIZE = 12 * 1024 * 1024; // 12MB before compression
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024; // 5MB after compression

async function compressImageFile(file: File): Promise<{ blob: Blob; mimeType: string; ext: string }> {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return { blob: file, mimeType: file.type, ext: file.type.includes('svg') ? 'svg' : 'gif' };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: file, mimeType: file.type, ext: 'jpg' });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve({ blob: file, mimeType: file.type, ext: 'jpg' });
            return;
          }
          resolve({ blob, mimeType: 'image/webp', ext: 'webp' });
        },
        'image/webp',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid image file'));
    };
    img.src = objectUrl;
  });
}

export function MediaManager({ media, onRefresh, onSelectUrl, onNotify }: MediaManagerProps) {
  const [uploading, setUploading] = useState(false);
  const [altInput, setAltInput] = useState('');
  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [editingAltValue, setEditingAltValue] = useState('');
  const [replaceTarget, setReplaceTarget] = useState<MediaItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);

  const activeMedia = media.filter((m) => !m.deletedAt);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>, existing?: MediaItem) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !supabase) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      onNotify('फक्त JPG, PNG, WebP, GIF किंवा SVG प्रतिमा परवानगी आहे.');
      return;
    }
    if (file.size > MAX_RAW_SIZE) {
      onNotify('फाइल खूप मोठी आहे (कमाल 12MB).');
      return;
    }

    setUploading(true);
    try {
      const { blob, mimeType, ext } = await compressImageFile(file);
      if (blob.size > MAX_UPLOAD_SIZE) {
        onNotify('कॉम्प्रेशननंतरही फाइल 5MB पेक्षा मोठी आहे.');
        return;
      }

      const filePath = existing
        ? existing.filePath
        : `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('media')
        .upload(filePath, blob, { contentType: mimeType, upsert: true });

      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from('media').getPublicUrl(filePath);
      const cacheBustedUrl = existing
        ? `${urlData.publicUrl}?t=${Date.now()}`
        : urlData.publicUrl;

      if (existing) {
        const { error: dbErr } = await supabase
          .from('media_library')
          .update({
            public_url: cacheBustedUrl,
            size_bytes: blob.size,
            mime_type: mimeType,
          })
          .eq('id', existing.id);
        if (dbErr) throw dbErr;
        onNotify('प्रतिमा यशस्वीरित्या बदलली (Image replaced).');
      } else {
        const { error: dbErr } = await supabase.from('media_library').insert({
          file_path: filePath,
          public_url: cacheBustedUrl,
          alt_text: altInput.trim() || file.name.replace(/\.[^.]+$/, ''),
          size_bytes: blob.size,
          mime_type: mimeType,
        });
        if (dbErr) throw dbErr;
        setAltInput('');
        onNotify('प्रतिमा कॉम्प्रेस करून अपलोड झाली.');
      }
      await onRefresh();
    } catch (err) {
      onNotify(`अपलोड अयशस्वी: ${(err as Error).message}`);
    } finally {
      setUploading(false);
      setReplaceTarget(null);
    }
  };

  const handleSaveAlt = async (item: MediaItem) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('media_library')
      .update({ alt_text: editingAltValue.trim() })
      .eq('id', item.id);
    if (error) {
      onNotify(error.message);
      return;
    }
    setEditingAltId(null);
    onNotify('Alt मजकूर जतन केला.');
    await onRefresh();
  };

  const handleSoftDelete = async () => {
    if (!deleteTarget || !supabase) return;
    const { error } = await supabase
      .from('media_library')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', deleteTarget.id);
    if (error) {
      onNotify(error.message);
    } else {
      onNotify('प्रतिमा कचरापेटीत हलवली (Moved to Trash).');
      await onRefresh();
    }
    setDeleteTarget(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface border border-outline rounded-md p-4 flex flex-col sm:flex-row sm:items-end gap-3 justify-between">
        <div className="flex-1 flex flex-col gap-1">
          <label className="text-xs font-semibold text-on-surface">
            प्रतिमेचे वर्णन / Alt Text (Image description)
          </label>
          <input
            type="text"
            value={altInput}
            onChange={(e) => setAltInput(e.target.value)}
            placeholder="उदा. सांगली गणपती मंदिर"
            className="px-3 py-2 border border-outline-strong rounded text-sm bg-surface"
          />
        </div>
        <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary text-xs font-semibold rounded cursor-pointer hover:bg-primary-hover shrink-0">
          <Upload className="w-4 h-4" />
          <span>{uploading ? 'अपलोड होत आहे...' : 'नवीन प्रतिमा अपलोड करा (Upload)'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => handleUpload(e)}
            className="hidden"
          />
        </label>
      </div>

      {activeMedia.length === 0 ? (
        <div className="bg-surface border border-outline rounded-md p-8 text-center text-sm text-on-surface-muted">
          <ImageIcon className="w-8 h-8 mx-auto mb-2 text-outline-strong" />
          अजून कोणतीही प्रतिमा नाही (No media uploaded yet).
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeMedia.map((item) => (
            <div
              key={item.id}
              className="bg-surface border border-outline rounded-md overflow-hidden flex flex-col"
            >
              <div className="aspect-video bg-surface-ground overflow-hidden border-b border-outline">
                <img
                  src={item.publicUrl}
                  alt={item.altText}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3 flex flex-col gap-2 flex-1">
                {editingAltId === item.id ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={editingAltValue}
                      onChange={(e) => setEditingAltValue(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs border border-outline-strong rounded"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveAlt(item)}
                      className="px-2 py-1 bg-primary text-on-primary text-xs rounded"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAltId(item.id);
                      setEditingAltValue(item.altText);
                    }}
                    className="text-left text-xs font-semibold text-on-surface hover:text-primary truncate"
                    title="Alt मजकूर संपादित करण्यासाठी क्लिक करा"
                  >
                    {item.altText || '(Alt मजकूर नाही)'}
                  </button>
                )}

                <span className="text-[11px] text-on-surface-muted">
                  {(item.sizeBytes / 1024).toFixed(1)} KB · {item.mimeType}
                </span>

                <div className="flex flex-wrap items-center gap-2 pt-1 mt-auto">
                  {onSelectUrl && (
                    <button
                      type="button"
                      onClick={() => onSelectUrl(item.publicUrl, item.altText)}
                      className="px-2.5 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover"
                    >
                      निवडा (Select)
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-outline-strong text-xs font-semibold rounded cursor-pointer hover:border-primary hover:text-primary">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>बदला (Replace)</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={(e) => {
                        setReplaceTarget(item);
                        void handleUpload(e, item);
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 text-on-surface-muted hover:text-primary ml-auto"
                    title="हटवा (Delete)"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {replaceTarget && uploading && (
        <div className="text-xs text-primary font-semibold">
          प्रतिमा बदलत आहे...
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="तुम्हाला खात्री आहे का? (Are you sure?)"
        message="ही प्रतिमा कचरापेटीत हलवली जाईल. तुम्ही ती नंतर पुनर्संचयित (Restore) करू शकता."
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
