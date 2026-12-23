import { useState } from 'react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { CategoryItem } from '../../types';
import { ConfirmDialog } from './ConfirmDialog';

interface CategoriesManagerProps {
  categories: CategoryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function CategoriesManager({ categories, onRefresh, onNotify }: CategoriesManagerProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);

  const active = categories
    .filter((c) => !c.deletedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const handleAdd = async () => {
    if (!newName.trim() || !db) return;
    const name = newName.trim();
    try {
      await addDoc(collection(db, 'categories'), {
        slug: name,
        name,
        sortOrder: active.length + 1,
        isVisible: true,
        deletedAt: null,
        updatedAt: new Date().toISOString(),
      });
      setNewName('');
      onNotify('नवीन श्रेणी जोडली (Category added).');
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message);
    }
  };

  const handleRename = async (cat: CategoryItem) => {
    if (!editingName.trim() || !db) return;
    try {
      await updateDoc(doc(db, 'categories', cat.id), {
        name: editingName.trim(),
        updatedAt: new Date().toISOString(),
      });
      setEditingId(null);
      onNotify('श्रेणी अद्ययावत केली.');
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message);
    }
  };

  const handleToggle = async (cat: CategoryItem) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'categories', cat.id), {
        isVisible: !cat.isVisible,
        updatedAt: new Date().toISOString(),
      });
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message);
    }
  };

  const handleReorder = async (index: number, dir: -1 | 1) => {
    if (!db) return;
    const target = index + dir;
    if (target < 0 || target >= active.length) return;
    const a = active[index];
    const b = active[target];
    await Promise.all([
      updateDoc(doc(db, 'categories', a.id), { sortOrder: b.sortOrder }),
      updateDoc(doc(db, 'categories', b.id), { sortOrder: a.sortOrder }),
    ]);
    await onRefresh();
  };

  const handleSoftDelete = async () => {
    if (!deleteTarget || !db) return;
    try {
      await updateDoc(doc(db, 'categories', deleteTarget.id), {
        deletedAt: new Date().toISOString(),
      });
      onNotify('श्रेणी कचरापेटीत हलवली.');
      await onRefresh();
    } catch (err) {
      onNotify((err as Error).message);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface border border-outline rounded-md p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="नवीन श्रेणीचे नाव (उदा. सांगलीची मंदिरे)"
          className="flex-1 px-3 py-2 border border-outline-strong rounded text-sm"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover"
        >
          <Plus className="w-4 h-4" />
          <span>श्रेणी जोडा (Add Category)</span>
        </button>
      </div>

      <div className="bg-surface border border-outline rounded-md divide-y divide-outline">
        {active.map((cat, idx) => (
          <div key={cat.id} className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {editingId === cat.id ? (
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="px-3 py-1.5 border border-outline-strong rounded text-sm flex-1 min-w-[160px]"
                />
                <button
                  type="button"
                  onClick={() => handleRename(cat)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>जतन करा</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingId(cat.id);
                  setEditingName(cat.name);
                }}
                className="text-left font-title text-sm font-bold text-on-surface hover:text-primary break-words"
              >
                {cat.name}
                {!cat.isVisible && (
                  <span className="ml-2 px-2 py-0.5 bg-rose-100 text-rose-800 text-[11px] rounded">
                    लपवलेले
                  </span>
                )}
              </button>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleReorder(idx, -1)}
                disabled={idx === 0}
                className="p-1.5 border border-outline rounded disabled:opacity-30"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleReorder(idx, 1)}
                disabled={idx === active.length - 1}
                className="p-1.5 border border-outline rounded disabled:opacity-30"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleToggle(cat)}
                className="p-1.5 border border-outline rounded"
              >
                {cat.isVisible ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <EyeOff className="w-4 h-4 text-rose-600" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(cat)}
                className="p-1.5 border border-outline rounded text-on-surface-muted hover:text-primary"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="तुम्हाला खात्री आहे का? (Are you sure?)"
        message={`“${deleteTarget?.name ?? ''}” ही श्रेणी कचरापेटीत हलवली जाईल.`}
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
