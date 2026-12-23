import { ActiveModal, SiteSettings } from '../types';
import { FacebookIcon, InstagramIcon, YouTubeIcon } from './SocialIcons';

interface FooterProps {
  site: SiteSettings;
  onGoHome: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onSocialClick: (network: string, url?: string) => void;
}

export function Footer({ site, onGoHome, onOpenModal, onSocialClick }: FooterProps) {
  const visibleSocials = site.socialLinks.filter((s) => s.isVisible);
  const visibleMenu = site.menuItems.filter((m) => m.isVisible);

  const renderSocialIcon = (network: string) => {
    const lower = network.toLowerCase();
    if (lower.includes('facebook')) return <FacebookIcon className="w-4 h-4 fill-current" />;
    if (lower.includes('instagram')) return <InstagramIcon className="w-4 h-4 fill-current" />;
    return <YouTubeIcon className="w-4 h-4 fill-current" />;
  };

  return (
    <footer className="w-full bg-surface-footer border-t border-outline py-8">
      <div className="max-w-[1180px] mx-auto px-5 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Social Links */}
        <div className="flex items-center gap-2 justify-center md:justify-start">
          {visibleSocials.map((soc) => (
            <button
              key={soc.id}
              type="button"
              onClick={() => onSocialClick(soc.network, soc.url)}
              aria-label={soc.network}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-on-surface text-surface hover:bg-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {renderSocialIcon(soc.network)}
            </button>
          ))}
        </div>

        {/* Center Links */}
        <div className="flex flex-col items-center gap-1 text-center">
          <button
            type="button"
            onClick={onGoHome}
            className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
          >
            {site.topTagline}
          </button>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {visibleMenu.map((item) => {
              if (item.action === 'url' && item.url) {
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
                  >
                    {item.label}
                  </a>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.action === 'contact') onOpenModal('contact');
                    else if (item.action === 'privacy') onOpenModal('privacy');
                    else onGoHome();
                  }}
                  className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
                >
                  {item.label}
                </button>
              );
            })}
            <a
              href="/admin"
              className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
            >
              ADMIN LOGIN
            </a>
          </div>
        </div>

        {/* Copyright */}
        <div className="text-center md:text-right">
          <p className="font-body text-[13px] text-on-surface-variant">
            {site.footerCopyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
