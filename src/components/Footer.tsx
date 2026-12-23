import { ActiveModal } from '../types';
import { FacebookIcon, InstagramIcon, YouTubeIcon } from './SocialIcons';

interface FooterProps {
  onGoHome: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onSocialClick: (network: string) => void;
}

export function Footer({ onGoHome, onOpenModal, onSocialClick }: FooterProps) {
  return (
    <footer className="w-full bg-surface-footer border-t border-outline py-8">
      <div className="max-w-[1180px] mx-auto px-5 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Social Links */}
        <div className="flex items-center gap-2 justify-center md:justify-start">
          <button
            type="button"
            onClick={() => onSocialClick('Facebook')}
            aria-label="Facebook"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-on-surface text-surface hover:bg-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <FacebookIcon className="w-4 h-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => onSocialClick('Instagram')}
            aria-label="Instagram"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-on-surface text-surface hover:bg-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <InstagramIcon className="w-4 h-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => onSocialClick('YouTube')}
            aria-label="YouTube"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-on-surface text-surface hover:bg-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <YouTubeIcon className="w-4 h-4 fill-current" />
          </button>
        </div>

        {/* Center Links */}
        <div className="flex flex-col items-center gap-1 text-center">
          <button
            type="button"
            onClick={onGoHome}
            className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
          >
            SANGLI MAHARASHTRA MARATHI CULTURE, TEMPLES
          </button>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenModal('contact')}
              className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
            >
              CONTACT
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('privacy')}
              className="font-label text-xs font-semibold uppercase text-on-surface hover:text-primary transition-colors"
            >
              PRIVACY POLICY
            </button>
          </div>
        </div>

        {/* Copyright */}
        <div className="text-center md:text-right">
          <p className="font-body text-[13px] text-on-surface-variant">
            Copyright © 2026 - Think Sanglikar
          </p>
        </div>
      </div>
    </footer>
  );
}
