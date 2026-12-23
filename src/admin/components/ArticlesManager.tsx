import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { sanitizeHtml, stripHtml } from '../../lib/sanitize';
import { Article, ArticleStatus, CategoryItem, MediaItem } from '../../types';
import { ArticleReader } from '../../components/ArticleReader';
import { ConfirmDialog } from './ConfirmDialog';
import { MediaManager } from './MediaManager';
import { RichTextEditor } from './RichTextEditor';

interface ArticlesManagerProps {
  articles: Article[];
  categories: CategoryItem[];
  media: MediaItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface ArticleFormState {
  dbId?: string;
  slug: string;
  title: string;
  excerpt: string;
  bodyHtml: string;
  categorySlug: string;
  author: string;
  publishedDate: string;
  readTimeMinutes: number;
  imageUrl: string;
  imageAlt: string;
  location: string;
  mapLink: string;
  keywordsText: string;
  highlightsText: string;
  isPopular: boolean;
  isTrending: boolean;
  status: ArticleStatus;
  isVisible: boolean;
  sortOrder: number;
}

function makeEmptyForm(categories: CategoryItem[], nextOrder: number): ArticleFormState {
  const defaultCat = categories[0]?.name ?? 'सांगलीतील बातम्या';
  const today = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).toUpperCase();
  return {
    slug: `post-${Date.now()}`,
    title: '',
    excerpt: '',
    bodyHtml: '<p></p>',
    categorySlug: defaultCat,
    author: 'ADMIN',
    publishedDate: today,
    readTimeMinutes: 3,
    imageUrl: '',
    imageAlt: '',
    location: '',
    mapLink: '',
    keywordsText: '',
    highlightsText: '',
    isPopular: false,
    isTrending: false,
    status: 'published',
    isVisible: true,
    sortOrder: nextOrder,
  };
}

export function ArticlesManager({
  articles,
  categories,
  media,
  onRefresh,
  onNotify,
}: ArticlesManagerProps) {
  const [filterCat, setFilterCat] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ArticleFormState | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [saving, setSaving] = useState(false);

  const activeArticles = useMemo(
    () => articles.filter((a) => !a.deletedAt).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [articles]
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => !c.deletedAt),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeArticles.filter((a) => {
      if (filterCat !== 'all' && a.category !== filterCat) return false;
      if (filterStatus !== 'all' && (a.status ?? 'published') !== filterStatus) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        (a.location ?? '').toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [activeArticles, filterCat, filterStatus, search]);

  const startEdit = (a: Article) => {
    setEditing({
      dbId: a.slug && a.id !== a.slug ? a.id : undefined,
      slug: a.slug || a.id,
      title: a.title,
      excerpt: a.excerpt,
      bodyHtml: a.bodyHtml || a.body.map((p) => `<p>${p}</p>`).join(''),
      categorySlug: a.category,
      author: a.author,
      publishedDate: a.date,
      readTimeMinutes: a.readTimeMinutes,
      imageUrl: a.imageUrl,
      imageAlt: a.imageAlt,
      location: a.location ?? '',
      mapLink: a.mapLink ?? '',
      keywordsText: a.keywords.join(', '),
      highlightsText: (a.highlights ?? []).join('\n'),
      isPopular: Boolean(a.isPopular),
      isTrending: Boolean(a.isTrending),
      status: a.status ?? 'published',
      isVisible: a.isVisible !== false,
      sortOrder: a.sortOrder ?? 0,
    });
  };

  const handleSave = async () => {
    if (!editing || !supabase) return;
    if (!editing.title.trim()) {
      onNotify('कृपया शीर्षक (Title) भरा.');
      return;
    }
    setSaving(true);
    try {
      const cleanBody = sanitizeHtml(editing.bodyHtml);
      const excerpt =
        editing.excerpt.trim() || stripHtml(cleanBody).slice(0, 140) + '…';
      const keywords = editing.keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const highlights = editing.highlightsText
        .split('\n')
        .map((h) => h.trim())
        .filter(Boolean);

      const payload = {
        slug: editing.slug.trim() || `post-${Date.now()}`,
        title: editing.title.trim(),
        excerpt,
        body_html: cleanBody,
        category_slug: editing.categorySlug,
        author: editing.author.trim() || 'ADMIN',
        published_date: editing.publishedDate.trim(),
        read_time_minutes: Math.max(1, Number(editing.readTimeMinutes) || 3),
        image_url: editing.imageUrl.trim(),
        image_alt: editing.imageAlt.trim() || editing.title.trim(),
        location: editing.location.trim(),
        map_link: editing.mapLink.trim(),
        keywords,
        highlights,
        is_popular: editing.isPopular,
        is_trending: editing.isTrending,
        status: editing.status,
        is_visible: editing.isVisible,
        sort_order: editing.sortOrder,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('articles')
        .upsert(payload, { onConflict: 'slug' });

      if (error) throw error;
      onNotify('लेख यशस्वीरित्या जतन केला (Saved).');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(`त्रुटी: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (a: Article) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('articles')
      .update({ is_visible: !(a.isVisible !== false), updated_at: new Date().toISOString() })
      .eq('slug', a.slug || a.id);
    if (error) onNotify(error.message);
    else {
      onNotify(a.isVisible !== false ? 'लेख लपवला (Hidden).' : 'लेख दृश्यमान केला (Visible).');
      await onRefresh();
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (!supabase) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= filtered.length) return;
    const a = filtered[index];
    const b = filtered[targetIdx];
    const orderA = a.sortOrder ?? index;
    const orderB = b.sortOrder ?? targetIdx;

    await Promise.all([
      supabase.from('articles').update({ sort_order: orderB }).eq('slug', a.slug || a.id),
      supabase.from('articles').update({ sort_order: orderA }).eq('slug', b.slug || b.id),
    ]);
    await onRefresh();
  };

  const handleSoftDelete = async () => {
    if (!deleteTarget || !supabase) return;
    const { error } = await supabase
      .from('articles')
      .update({ deleted_at: new Date().toISOString() })
      .eq('slug', deleteTarget.slug || deleteTarget.id);
    if (error) onNotify(error.message);
    else {
      onNotify('लेख कचरापेटीत हलवला (Moved to Trash).');
      await onRefresh();
    }
    setDeleteTarget(null);
  };

  const previewArticle: Article | null = editing
    ? {
        id: editing.slug,
        title: editing.title || 'नमुना शीर्षक',
        excerpt: editing.excerpt,
        category: editing.categorySlug,
        author: editing.author,
        date: editing.publishedDate,
        readTimeMinutes: editing.readTimeMinutes,
        imageUrl: editing.imageUrl,
        imageAlt: editing.imageAlt || editing.title,
        location: editing.location || undefined,
        mapLink: editing.mapLink || undefined,
        keywords: [],
        body: [],
        bodyHtml: editing.bodyHtml,
        highlights: editing.highlightsText
          .split('\n')
          .map((h) => h.trim())
          .filter(Boolean),
      }
    : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="bg-surface border border-outline rounded-md p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="लेख शोधा (Search)..."
            className="w-full sm:w-auto sm:min-w-[200px] px-3 py-2 border border-outline-strong rounded text-sm bg-surface"
          />
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 border border-outline-strong rounded text-sm bg-surface"
          >
            <option value="all">सर्व श्रेणी (All Categories)</option>
            {activeCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'published' | 'draft')}
            className="w-full sm:w-auto px-3 py-2 border border-outline-strong rounded text-sm bg-surface"
          >
            <option value="all">सर्व स्थिती (All Status)</option>
            <option value="published">प्रकाशित (Published)</option>
            <option value="draft">मसुदा (Draft)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setEditing(makeEmptyForm(activeCategories, activeArticles.length + 1))}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover"
        >
          <Plus className="w-4 h-4" />
          <span>नवीन लेख जोडा (Add Article)</span>
        </button>
      </div>

      {/* List */}
      <div className="bg-surface border border-outline rounded-md divide-y divide-outline">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-on-surface-muted">
            कोणतेही लेख सापडले नाहीत (No articles found).
          </div>
        ) : (
          filtered.map((art, idx) => (
            <div
              key={art.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 justify-between"
            >
              <div className="flex items-start gap-3 min-w-0">
                {art.imageUrl && (
                  <img
                    src={art.imageUrl}
                    alt={art.imageAlt}
                    className="w-16 h-12 object-cover rounded border border-outline shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 bg-amber text-amber-deep text-[11px] font-semibold rounded">
                      {art.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                        art.status === 'draft'
                          ? 'bg-surface-trending text-on-surface-variant'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {art.status === 'draft' ? 'मसुदा (Draft)' : 'प्रकाशित (Published)'}
                    </span>
                    {art.isVisible === false && (
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[11px] font-semibold rounded">
                        लपवलेले (Hidden)
                      </span>
                    )}
                  </div>
                  <h3 className="font-title text-sm font-bold text-on-surface truncate">
                    {art.title}
                  </h3>
                  <p className="text-xs text-on-surface-muted">
                    {art.date} {art.location ? `· ${art.location}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleReorder(idx, -1)}
                  disabled={idx === 0}
                  title="वर न्या (Move Up)"
                  className="p-1.5 border border-outline rounded hover:border-primary disabled:opacity-30"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(idx, 1)}
                  disabled={idx === filtered.length - 1}
                  title="खाली न्या (Move Down)"
                  className="p-1.5 border border-outline rounded hover:border-primary disabled:opacity-30"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleVisibility(art)}
                  title={art.isVisible !== false ? 'लपवा (Hide)' : 'दाखवा (Show)'}
                  className="p-1.5 border border-outline rounded hover:border-primary"
                >
                  {art.isVisible !== false ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-rose-600" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(art)}
                  title="संपादित करा (Edit)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-outline-strong rounded text-xs font-semibold hover:border-primary hover:text-primary"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>संपादन</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(art)}
                  title="हटवा (Delete)"
                  className="p-1.5 border border-outline rounded text-on-surface-muted hover:text-primary hover:border-primary"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-0 sm:p-6">
          <div className="w-full h-full sm:h-auto sm:max-w-4xl sm:max-h-[92vh] bg-surface border-0 sm:border sm:border-outline sm:rounded-md shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-outline bg-surface-ground flex items-center justify-between">
              <h2 className="font-headline text-base font-bold text-on-surface">
                लेख संपादक (Article Editor)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-outline-strong rounded text-xs font-semibold hover:border-primary hover:text-primary"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>पूर्वावलोकन (Preview)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="p-1.5 text-on-surface-muted hover:text-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs font-semibold">शीर्षक (Title) *</span>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">श्रेणी (Category)</span>
                  <select
                    value={editing.categorySlug}
                    onChange={(e) => setEditing({ ...editing, categorySlug: e.target.value })}
                    className="px-3 py-2 border border-outline-strong rounded text-sm bg-surface"
                  >
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">स्थिती (Status)</span>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as ArticleStatus })
                    }
                    className="px-3 py-2 border border-outline-strong rounded text-sm bg-surface"
                  >
                    <option value="published">प्रकाशित (Published)</option>
                    <option value="draft">मसुदा (Draft)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">दिनांक (Date)</span>
                  <input
                    type="text"
                    value={editing.publishedDate}
                    onChange={(e) => setEditing({ ...editing, publishedDate: e.target.value })}
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">लेखक (Author)</span>
                  <input
                    type="text"
                    value={editing.author}
                    onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">ठिकाण (Location)</span>
                  <input
                    type="text"
                    value={editing.location}
                    onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                    placeholder="उदा. सांगली शहर"
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">नकाशा लिंक (Google Maps Link)</span>
                  <input
                    type="url"
                    value={editing.mapLink}
                    onChange={(e) => setEditing({ ...editing, mapLink: e.target.value })}
                    placeholder="https://maps.google.com/..."
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold">सारांश (Excerpt)</span>
                <textarea
                  rows={2}
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  className="px-3 py-2 border border-outline-strong rounded text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold">मुख्य मजकूर (Rich Text Body)</span>
                <RichTextEditor
                  value={editing.bodyHtml}
                  onChange={(html) => setEditing({ ...editing, bodyHtml: html })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">प्रतिमा URL (Image URL)</span>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={editing.imageUrl}
                      onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                      className="flex-1 px-3 py-2 border border-outline-strong rounded text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMediaPicker(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 border border-outline-strong rounded text-xs font-semibold hover:border-primary hover:text-primary shrink-0"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>निवडा</span>
                    </button>
                  </div>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">प्रतिमेचे वर्णन (Image Alt)</span>
                  <input
                    type="text"
                    value={editing.imageAlt}
                    onChange={(e) => setEditing({ ...editing, imageAlt: e.target.value })}
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">कीवर्ड्स (Keywords, comma separated)</span>
                  <input
                    type="text"
                    value={editing.keywordsText}
                    onChange={(e) => setEditing({ ...editing, keywordsText: e.target.value })}
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">वाचन वेळ (मिनिटे / Read Time)</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={editing.readTimeMinutes}
                    onChange={(e) =>
                      setEditing({ ...editing, readTimeMinutes: Number(e.target.value) || 3 })
                    }
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">
                  ठळक वैशिष्ट्ये (Highlights — प्रत्येक ओळीवर एक)
                </span>
                <textarea
                  rows={3}
                  value={editing.highlightsText}
                  onChange={(e) => setEditing({ ...editing, highlightsText: e.target.value })}
                  className="px-3 py-2 border border-outline-strong rounded text-sm"
                />
              </label>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={editing.isPopular}
                    onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })}
                  />
                  लोकप्रिय लेख (Most Popular)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={editing.isTrending}
                    onChange={(e) => setEditing({ ...editing, isTrending: e.target.checked })}
                  />
                  ट्रेंडिंग (Trending Now)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={editing.isVisible}
                    onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                  />
                  संकेतस्थळावर दाखवा (Visible)
                </label>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-outline bg-surface-ground flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 border border-outline-strong rounded text-xs font-semibold hover:bg-surface"
              >
                रद्द करा (Cancel)
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-5 py-2 bg-primary text-on-primary rounded text-xs font-semibold hover:bg-primary-hover disabled:opacity-60"
              >
                {saving ? 'जतन होत आहे...' : 'जतन करा (Save)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && previewArticle && (
        <div className="fixed inset-0 z-[60] bg-on-surface/60 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-surface-ground rounded-md p-4">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-primary">
                पूर्वावलोकन (Live Preview)
              </span>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="px-3 py-1 bg-surface border border-outline-strong rounded text-xs font-semibold"
              >
                बंद करा (Close)
              </button>
            </div>
            <ArticleReader
              article={previewArticle}
              relatedArticles={[]}
              isBookmarked={false}
              onToggleBookmark={() => {}}
              onBack={() => setShowPreview(false)}
              onSelectCategory={() => {}}
              onOpenArticle={() => {}}
            />
          </div>
        </div>
      )}

      {/* Media Picker Modal */}
      {showMediaPicker && editing && (
        <div className="fixed inset-0 z-[60] bg-on-surface/60 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] bg-surface border border-outline rounded-md overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-outline flex justify-between items-center bg-surface-ground">
              <h3 className="font-headline text-sm font-bold">
                प्रतिमा निवडा (Choose Image)
              </h3>
              <button
                type="button"
                onClick={() => setShowMediaPicker(false)}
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
                onSelectUrl={(url, alt) => {
                  setEditing({
                    ...editing,
                    imageUrl: url,
                    imageAlt: editing.imageAlt || alt,
                  });
                  setShowMediaPicker(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="तुम्हाला खात्री आहे का? (Are you sure?)"
        message={`“${deleteTarget?.title ?? ''}” हा लेख कचरापेटीत हलवला जाईल.`}
        onConfirm={handleSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
