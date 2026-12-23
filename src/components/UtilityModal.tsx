import { FormEvent, useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Mail, MapPin, Trash2, X } from 'lucide-react';
import { ActiveModal, Article, SiteSettings } from '../types';
import { submitContactMessage } from '../lib/contentStore';
import { ArticleImage } from './ArticleImage';

interface UtilityModalProps {
  modal: ActiveModal;
  site: SiteSettings;
  onClose: () => void;
  bookmarkedArticles: Article[];
  onOpenArticle: (article: Article) => void;
  onRemoveBookmark: (articleId: string) => void;
}

export function UtilityModal({
  modal,
  site,
  onClose,
  bookmarkedArticles,
  onOpenArticle,
  onRemoveBookmark,
}: UtilityModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [modal, onClose]);

  useEffect(() => {
    setSubmitted(false);
  }, [modal]);

  if (!modal) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    await submitContactMessage({ name, email, message });
    setSubmitting(false);
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[85vh] bg-surface border border-outline rounded-sm shadow-lg flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline flex items-center justify-between bg-surface-ground">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            {modal === 'contact' && 'संपर्क साधा | Contact ThinkSanglikar'}
            {modal === 'privacy' && 'गोपनीयता धोरण | Privacy Policy'}
            {modal === 'bookmarks' && 'जतन केलेले लेख (Saved Articles)'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-surface-muted hover:text-primary hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {modal === 'contact' && (
            <div className="flex flex-col gap-5">
              <p className="font-body text-[15px] text-on-surface-variant leading-relaxed">
                {site.contactIntro}
              </p>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-on-surface-variant pb-2 border-b border-outline">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                  {site.contactLocation}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-primary" aria-hidden="true" />
                  {site.contactEmail}
                </span>
              </div>

              {submitted ? (
                <div className="py-6 text-center flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-10 h-10 text-primary" aria-hidden="true" />
                  <h3 className="font-headline text-lg font-bold text-on-surface">
                    धन्यवाद! तुमचा संदेश प्राप्त झाला आहे.
                  </h3>
                  <p className="font-body text-sm text-on-surface-muted">
                    आमची संपादकीय टीम लवकरच तुमच्याशी संपर्क साधेल.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-3 px-5 py-2 bg-primary text-on-primary font-label text-xs font-semibold rounded-sm hover:bg-primary-hover transition-colors"
                  >
                    बंद करा
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      तुमचे नाव (Name)
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="उदा. राजेश पाटील"
                      className="px-3.5 py-2 bg-surface border border-outline-strong rounded-sm text-[15px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      ई-मेल (Email)
                    </span>
                    <input
                      type="email"
                      required
                      maxLength={200}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="px-3.5 py-2 bg-surface border border-outline-strong rounded-sm text-[15px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      संदेश / माहिती (Message)
                    </span>
                    <textarea
                      required
                      rows={4}
                      maxLength={3000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="तुमचा संदेश किंवा लेख कल्पना येथे लिहा..."
                      className="px-3.5 py-2 bg-surface border border-outline-strong rounded-sm text-[15px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-y"
                    />
                  </label>
                  <div className="flex justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 border border-outline-strong bg-surface text-on-surface font-label text-xs font-semibold rounded-sm hover:bg-surface-ground transition-colors"
                    >
                      रद्द करा
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 bg-primary text-on-primary font-label text-xs font-semibold rounded-sm hover:bg-primary-hover transition-colors disabled:opacity-60"
                    >
                      {submitting ? 'पाठवत आहे...' : 'संदेश पाठवा'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {modal === 'privacy' && (
            <div className="space-y-4 font-body text-[15px] leading-relaxed text-on-surface-variant">
              {site.privacySections.map((sec, idx) => (
                <div key={idx}>
                  <h3 className="font-headline text-base font-bold text-on-surface mb-1">
                    {sec.title}
                  </h3>
                  <p>{sec.body}</p>
                </div>
              ))}
            </div>
          )}

          {modal === 'bookmarks' && (
            <div>
              {bookmarkedArticles.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-2 text-on-surface-muted">
                  <Bookmark className="w-8 h-8 text-outline-strong" aria-hidden="true" />
                  <p className="font-title text-base font-semibold text-on-surface">
                    अजून कोणतेही लेख जतन केलेले नाहीत
                  </p>
                  <p className="text-sm">
                    कोणताही लेख उघडून ‘जतन करा’ बटणावर क्लिक करा.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col divide-y divide-outline">
                  {bookmarkedArticles.map((art) => (
                    <div key={art.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          onOpenArticle(art);
                          onClose();
                        }}
                        className="flex items-start gap-3.5 flex-1 text-left group"
                      >
                        <ArticleImage
                          src={art.imageUrl}
                          alt={art.imageAlt}
                          compact
                          className="w-16 h-16 shrink-0 rounded-sm object-cover bg-surface-trending"
                        />
                        <div className="min-w-0">
                          <span className="font-label text-[11px] font-semibold text-primary">
                            {art.category}
                          </span>
                          <h3 className="font-title text-[15px] font-semibold text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                            {art.title}
                          </h3>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(art.id)}
                        aria-label={`Remove ${art.title} from saved`}
                        className="p-2 text-on-surface-muted hover:text-primary transition-colors rounded-sm shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
