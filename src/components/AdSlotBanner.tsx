import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import {
  selectHighestPriorityAdForSlot,
  type AdBannerRecord,
  type AdSlot,
} from '../lib/analyticsHelpers';
import { recordAdClick, recordAdImpression } from '../lib/firebase';

interface AdSlotBannerProps {
  ads: AdBannerRecord[];
  slot: AdSlot;
  sponsoredLabel: string;
}

export function AdSlotBanner({ ads, slot, sponsoredLabel }: AdSlotBannerProps) {
  const ad = selectHighestPriorityAdForSlot(ads, slot);
  const [mediaFailed, setMediaFailed] = useState(false);
  const trackedImpressionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMediaFailed(false);
  }, [ad?.id, ad?.mediaUrl]);

  useEffect(() => {
    if (!ad) return;
    if (trackedImpressionsRef.current.has(ad.id)) return;
    trackedImpressionsRef.current.add(ad.id);
    recordAdImpression(ad.id).catch(() => {
      // Ignore silent telemetry errors for unauthenticated or offline viewers
    });
  }, [ad]);

  // Strictly render NOTHING when no active ad exists for this slot
  if (!ad) {
    return null;
  }

  const handleAdClick = () => {
    recordAdClick(ad).catch(() => {
      // Non-blocking telemetry
    });
  };

  const content = (
    <div className="group relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors hover:border-indigo-300 dark:hover:border-indigo-700">
      <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 lg:col-span-4 relative bg-slate-100 dark:bg-slate-800 min-h-[120px] max-h-[180px] overflow-hidden">
          {ad.mediaType === 'video' && !mediaFailed ? (
            <video
              src={ad.mediaUrl}
              autoPlay
              muted
              loop
              playsInline
              onError={() => setMediaFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : !mediaFailed ? (
            <img
              src={ad.mediaUrl}
              alt={ad.title}
              referrerPolicy="no-referrer"
              onError={() => setMediaFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[120px] flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400 p-4">
              <Megaphone className="w-6 h-6" />
              <span className="text-xs font-medium text-center">{ad.title}</span>
            </div>
          )}
        </div>

        <div className="md:col-span-7 lg:col-span-8 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>{sponsoredLabel}</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {ad.title}
            </h3>
            {ad.subtitle && (
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                {ad.subtitle}
              </p>
            )}
          </div>

          {ad.targetUrl && (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 group-hover:bg-indigo-700 transition-colors self-start sm:self-center">
              <span>{ad.ctaLabel || 'Learn More'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>
    </div>
  );

  if (ad.targetUrl) {
    return (
      <section aria-label={sponsoredLabel} className="my-4">
        <a
          href={ad.targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleAdClick}
          className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-xl"
        >
          {content}
        </a>
      </section>
    );
  }

  return (
    <section aria-label={sponsoredLabel} className="my-4" onClick={handleAdClick}>
      {content}
    </section>
  );
}
