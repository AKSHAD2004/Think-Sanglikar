import { useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { RotateCcw, Trash2 } from 'lucide-react';
import { db, storage } from '../../lib/firebase';
import { Article, CategoryItem, MediaItem } from '../../types';
import { ConfirmDialog } from './ConfirmDialog';

interface TrashManagerProps {
  articles: Article[];
  categories: CategoryItem[];
  media: MediaItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function TrashManager({
  articles,
  categories,
  media,
  onRefresh,
  onNotify,
}: TrashManagerProps) {
  const [permTarget, setPermTarget] = useState<{
    type: 'article' | 'category' | 'media';
    id: string;
    label: string;
    filePath?: string;
  } | null>(null);

  const deletedArticles = articles.filter((a) => Boolean(a.deletedAt));
  const deletedCategories = categories.filter((c) => Boolean(c.deletedAt));
  const deletedMedia = media.filter((m) => Boolean(m.deletedAt));

  const handleRestore = async (type: 'article' | 'category' | 'media', id: string) => {
    if (!db) return;
    const col =
      type === 'article' ? 'articles' : type === 'category' ? 'categories' : 'media_library';
    try {
      await updateDoc(doc(db, col, id), { deletedAt: null });
      onNotify('यशस्वीरित्या पुनर्संचयित केले (Restored).');
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message);
    }
  };

  const handlePermanentDelete = async () => {
    if (!permTarget || !db) return;
    const col =
      permTarget.type === 'article'
        ? 'articles'
        : permTarget.type === 'category'
          ? 'categories'
          : 'media_library';

    try {
      if (permTarget.type === 'media' && permTarget.filePath && storage) {
        await deleteObject(ref(storage, permTarget.filePath)).catch(() => {});
      }
      await deleteDoc(doc(db, col, permTarget.id));
      onNotify('कायमचे हटवले (Permanently deleted).');
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message);
    }
    setPermTarget(null);
  };

  const isEmpty =
    deletedArticles.length === 0 &&
    deletedCategories.length === 0 &&
    deletedMedia.length === 0;

  return (
    <div className="flex flex-col gap-5">
      {isEmpty ? (
        <div className="bg-surface border border-outline rounded-md p-8 text-center text-sm text-on-surface-muted">
          कचरापेटी रिकामी आहे (Trash is empty).
        </div>
      ) : (
        <>
          {deletedArticles.length > 0 && (
            <div className="bg-surface border border-outline rounded-md p-4">
              <h3 className="font-headline text-sm font-bold mb-3">
                हटवलेले लेख (Deleted Articles)
              </h3>
              <div className="divide-y divide-outline">
                {deletedArticles.map((a) => (
                  <div key={a.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-sm font-semibold truncate">{a.title}</span>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRestore('article', a.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-outline-strong rounded text-xs font-semibold hover:border-primary"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> पुनर्संचयित करा
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPermTarget({
                            type: 'article',
                            id: a.id,
                            label: a.title,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-on-primary rounded text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> कायमचे हटवा
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {deletedCategories.length > 0 && (
            <div className="bg-surface border border-outline rounded-md p-4">
              <h3 className="font-headline text-sm font-bold mb-3">
                हटवलेल्या श्रेणी (Deleted Categories)
              </h3>
              <div className="divide-y divide-outline">
                {deletedCategories.map((c) => (
                  <div key={c.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-sm font-semibold">{c.name}</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleRestore('category', c.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-outline-strong rounded text-xs font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> पुनर्संचयित करा
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPermTarget({ type: 'category', id: c.id, label: c.name })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-on-primary rounded text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> कायमचे हटवा
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {deletedMedia.length > 0 && (
            <div className="bg-surface border border-outline rounded-md p-4">
              <h3 className="font-headline text-sm font-bold mb-3">
                हटवलेल्या प्रतिमा (Deleted Media)
              </h3>
              <div className="divide-y divide-outline">
                {deletedMedia.map((m) => (
                  <div key={m.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-sm font-semibold truncate">
                      {m.altText || m.filePath}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleRestore('media', m.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-outline-strong rounded text-xs font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> पुनर्संचयित करा
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPermTarget({
                            type: 'media',
                            id: m.id,
                            label: m.altText || m.filePath,
                            filePath: m.filePath,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-on-primary rounded text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> कायमचे हटवा
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(permTarget)}
        title="कायमचे हटवायचे का? (Permanent Delete)"
        message={`“${permTarget?.label ?? ''}” हे कायमचे हटवले जाईल आणि परत आणता येणार नाही.`}
        confirmLabel="होय, कायमचे हटवा"
        onConfirm={handlePermanentDelete}
        onCancel={() => setPermTarget(null)}
      />
    </div>
  );
}
