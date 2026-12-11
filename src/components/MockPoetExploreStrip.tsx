import { ArrowUpRight } from 'lucide-react';
import { MOCKPOET_FEATURE_LINKS, MOCKPOET_HOME_URL } from '../lib/mockpoetLinks.ts';

interface MockPoetExploreStripProps {
  compact?: boolean;
}

export function MockPoetExploreStrip({ compact = false }: MockPoetExploreStripProps) {
  return (
    <div
      className={`w-full border-t border-[#FFFFFF]/20 ${
        compact ? 'pt-4 mt-4' : 'pt-6 mt-6'
      } flex flex-wrap items-center justify-between gap-4`}
    >
      <div className="space-y-0.5 shrink-0">
        <a
          href={MOCKPOET_HOME_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono-code text-xs font-bold uppercase text-[#F21B0D] hover:text-[#FFFFFF] transition-colors whitespace-nowrap"
        >
          <span>Explore MockPoet · All Features</span>
          <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.3]" />
        </a>
        <p className="font-sans-ui text-xs text-[#FFFFFF]/65">
          Novels, daily email digest, bitmaps, word search crossword &amp; poetry streams
        </p>
      </div>

      <nav aria-label="MockPoet features" className="flex flex-wrap items-center gap-2">
        {MOCKPOET_FEATURE_LINKS.map((feat) => (
          <a
            key={feat.url}
            href={feat.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#FFFFFF]/30 bg-[#FFFFFF]/5 text-[#FFFFFF] hover:bg-[#F21B0D] hover:text-[#0A0C08] hover:border-[#F21B0D] font-mono-code text-[11px] font-bold uppercase transition-colors whitespace-nowrap"
          >
            <span>{feat.label}</span>
            <ArrowUpRight className="w-3 h-3 stroke-[2.2]" />
          </a>
        ))}
      </nav>
    </div>
  );
}
