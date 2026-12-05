import { Check, Copy, Download, Film } from 'lucide-react';
import { useState } from 'react';
import blankManCharImg from '../assets/images/blank_man_character_1796226175397.jpg';
import blankManTinImg from '../assets/images/blank_man_tin_prop_1796226175797.jpg';
import ep01PandalImg from '../assets/images/ep01_pandal_house_1796228826649.jpg';
import ep02CorridorImg from '../assets/images/ep02_mint_corridor_1796228828471.jpg';
import ep03SomaImg from '../assets/images/ep03_somasundaram_1796228827962.jpg';
import type { FlowProductionPack } from '../types/blog.ts';

const EPISODE_ANCHOR_ASSETS: Record<
  number,
  { src: string; filename: string; tag: string; title: string }
> = {
  1: {
    src: ep01PandalImg,
    filename: 'blank-man-ep01-pandal-house.jpg',
    tag: 'Ingredient 03 · @PandalHouse',
    title: 'Blue-White Funeral Pandal Street (Ep. 01)',
  },
  2: {
    src: ep02CorridorImg,
    filename: 'blank-man-ep02-mint-corridor.jpg',
    tag: 'Ingredient 03 · @MintCorridor',
    title: 'Mint-Green Hospital Outpatient Corridor (Ep. 02)',
  },
  3: {
    src: ep03SomaImg,
    filename: 'blank-man-ep03-somasundaram.jpg',
    tag: 'Ingredient 03 · @Somasundaram',
    title: 'Document Writer Somasundaram (Ep. 03)',
  },
};

interface FlowProductionPackSectionProps {
  pack: FlowProductionPack;
  episode?: number;
}

const CHARACTER_SHEET_PROMPT =
  '35mm realistic Indian art-house cinema character reference portrait against a plain solid matte warm-grey studio wall with zero background clutter. A 35-year-old Tamil man from South India standing front-facing from waist up, natural slightly tired honest dark eyes, short neat black hair with subtle strands of grey near the temples, two-day light stubble, neutral unguarded expression neither smiling nor frowning. Wearing an ordinary slightly rumpled faded olive-grey cotton half-sleeve button shirt with a collar, dark charcoal cotton trousers, and an old simple silver-steel strap wristwatch on his left wrist. Soft flat natural overcast window light, authentic skin texture with subtle pores, muted realistic Kodak Vision3 250D film aesthetic, zero AI gloss.';

const PROP_SHEET_PROMPT =
  '35mm realistic Indian art-house cinema prop reference photograph on a plain solid matte warm-grey tabletop and background with zero clutter. Placed neatly side by side: an old worn faded khaki cotton cloth shoulder bag (thuni pai) and a slightly dented rusted rectangular vintage Indian biscuit tin box with its lid resting slightly ajar, revealing yellowed 1990s folded paper scraps, a pale blue faded hospital paper slip, and a dried smear of dark violet ink along one paper corner. Soft flat natural light, authentic weathered metal and coarse cotton textures, muted Kodak Vision3 film colors, zero glossy rendering.';

function CopyBlockButton({ text, label = 'Copy Prompt' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#0A0C08] font-mono-code text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap transition-colors ${
        copied
          ? 'bg-[#F21B0D] text-[#FFFFFF]'
          : 'bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF]'
      }`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function FlowProductionPackSection({ pack, episode }: FlowProductionPackSectionProps) {
  return (
    <div className="space-y-10">
      {/* HEADER */}
      <div className="border-2 border-[#0A0C08] bg-[#FFFFFF] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0A0C08] pb-5">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
              <Film className="w-4 h-4" />
              <span>
                Google Flow · 9:16 Art-House Reel Production Pack
                {episode ? ` · Episode ${String(episode).padStart(2, '0')}` : ''}
              </span>
            </p>
            <h2 className="font-sans-ui font-black uppercase text-2xl sm:text-3xl tracking-tight text-[#0A0C08]">
              Realistic Tamil Art-Cinema Blueprint
            </h2>
          </div>

          <div className="font-mono-code text-xs font-bold uppercase border-2 border-[#0A0C08] px-3 py-2 bg-[#0A0C08] text-[#FFFFFF] tabular-nums">
            {pack.shots.length} Clips × 8s · ~{pack.shots.length * 8}s Reel
          </div>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono-code text-xs">
          <div className="space-y-1">
            <dt className="text-[#0A0C08]/60 uppercase font-bold">Format</dt>
            <dd className="text-[#0A0C08] font-bold leading-relaxed">{pack.format}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-[#0A0C08]/60 uppercase font-bold">Ingredients Per Shot (Max 3)</dt>
            <dd className="text-[#0A0C08] font-bold leading-relaxed">{pack.ingredients}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-[#0A0C08]/60 uppercase font-bold">Post Workflow</dt>
            <dd className="text-[#0A0C08] font-bold leading-relaxed">
              Generate silent ambient clips in Flow, stitch in CapCut/Resolve, lay 8s Tamil/EN voiceover.
            </dd>
          </div>
        </dl>

        <div className="border-2 border-[#0A0C08] bg-[#F5F5F0] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-code text-[11px] font-bold uppercase text-[#0A0C08]">
              Locked Art-House Visual Style Suffix
            </span>
            <CopyBlockButton text={pack.style} label="Copy Style" />
          </div>
          <p className="font-mono-code text-xs text-[#0A0C08]/90 leading-relaxed">{pack.style}</p>
        </div>
      </div>

      {/* CHARACTER & PROP INGREDIENTS WORKFLOW */}
      <div className="border-2 border-[#0A0C08] bg-[#FFFFFF] p-6 sm:p-8 space-y-6">
        <div className="border-b-2 border-[#0A0C08] pb-4 space-y-1">
          <p className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
            Prerequisite · Create Once, Reuse Across All Episodes
          </p>
          <h3 className="font-sans-ui font-black uppercase text-xl tracking-tight text-[#0A0C08]">
            How Character Consistency Works on flow.google.com
          </h3>
          <p className="font-sans-ui text-sm text-[#0A0C08]/80 max-w-3xl leading-relaxed">
            Yes—create your protagonist and core props <strong>once</strong> as clean neutral-background images inside your Flow project (or download these two starter sheets below and upload them to Flow Assets). Then switch to <strong>Ingredients to Video (Veo, 9:16)</strong>, attach up to 3 ingredients per shot, and paste the scene prompts below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ingredient 1: Blank Man */}
          <div className="border-2 border-[#0A0C08] flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-5 border-b-2 sm:border-b-0 sm:border-r-2 border-[#0A0C08] bg-[#E8E6DF]">
                <img
                  src={blankManCharImg}
                  alt="@BlankMan 35-year-old Tamil protagonist reference portrait"
                  className="w-full h-full object-cover aspect-[3/4]"
                />
              </div>
              <div className="sm:col-span-7 p-4 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                    Ingredient 01 · @BlankMan
                  </p>
                  <p className="font-sans-ui font-bold text-base text-[#0A0C08]">
                    35-Year-Old Protagonist (Locked Wardrobe)
                  </p>
                  <p className="font-mono-code text-[11px] text-[#0A0C08]/80 leading-relaxed">
                    {CHARACTER_SHEET_PROMPT}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <a
                    href={blankManCharImg}
                    download="blank-man-character-ingredient.jpg"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] font-mono-code text-[11px] font-bold uppercase transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Image</span>
                  </a>
                  <CopyBlockButton text={CHARACTER_SHEET_PROMPT} label="Copy Image Prompt" />
                </div>
              </div>
            </div>
          </div>

          {/* Ingredient 2: Tin Box & Bag */}
          <div className="border-2 border-[#0A0C08] flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-5 border-b-2 sm:border-b-0 sm:border-r-2 border-[#0A0C08] bg-[#E8E6DF]">
                <img
                  src={blankManTinImg}
                  alt="@TinBox khaki bag and rusted biscuit tin prop sheet"
                  className="w-full h-full object-cover aspect-square sm:aspect-[3/4]"
                />
              </div>
              <div className="sm:col-span-7 p-4 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                    Ingredient 02 · @TinBox
                  </p>
                  <p className="font-sans-ui font-bold text-base text-[#0A0C08]">
                    Khaki Cloth Bag & Rusted Biscuit Tin
                  </p>
                  <p className="font-mono-code text-[11px] text-[#0A0C08]/80 leading-relaxed">
                    {PROP_SHEET_PROMPT}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <a
                    href={blankManTinImg}
                    download="blank-man-tin-prop-ingredient.jpg"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] font-mono-code text-[11px] font-bold uppercase transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Image</span>
                  </a>
                  <CopyBlockButton text={PROP_SHEET_PROMPT} label="Copy Image Prompt" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {pack.episodeAnchorPrompt && (
          <div className="border-2 border-[#0A0C08] bg-[#F5F5F0]">
            {episode && EPISODE_ANCHOR_ASSETS[episode] ? (
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-3 border-b-2 sm:border-b-0 sm:border-r-2 border-[#0A0C08] bg-[#E8E6DF]">
                  <img
                    src={EPISODE_ANCHOR_ASSETS[episode].src}
                    alt={EPISODE_ANCHOR_ASSETS[episode].title}
                    className="w-full h-full object-cover aspect-[3/4]"
                  />
                </div>
                <div className="sm:col-span-9 p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                      {EPISODE_ANCHOR_ASSETS[episode].tag} · Ready to Download & Attach
                    </span>
                    <p className="font-sans-ui font-bold text-base text-[#0A0C08]">
                      {EPISODE_ANCHOR_ASSETS[episode].title}
                    </p>
                    <p className="font-mono-code text-xs text-[#0A0C08]/85 leading-relaxed">
                      {pack.episodeAnchorPrompt}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={EPISODE_ANCHOR_ASSETS[episode].src}
                      download={EPISODE_ANCHOR_ASSETS[episode].filename}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] font-mono-code text-[11px] font-bold uppercase transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Anchor Image</span>
                    </a>
                    <CopyBlockButton text={pack.episodeAnchorPrompt} label="Copy Anchor Prompt" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                    Ingredient 03 · Episode-Specific Anchor Prompt
                  </span>
                  <CopyBlockButton text={pack.episodeAnchorPrompt} label="Copy Anchor Prompt" />
                </div>
                <p className="font-mono-code text-xs text-[#0A0C08]/90 leading-relaxed">
                  {pack.episodeAnchorPrompt}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 7-SHOT TIMELINE */}
      <div className="space-y-6">
        {pack.shots.map((shot, idx) => (
          <article key={`flow-shot-${idx}`} className="border-2 border-[#0A0C08] bg-[#FFFFFF]">
            <div className="border-b-2 border-[#0A0C08] px-5 py-3.5 bg-[#0A0C08] text-[#FFFFFF] flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-sans-ui font-black uppercase text-base sm:text-lg tracking-tight">
                {shot.title}
              </h3>
              <div className="flex flex-wrap items-center gap-3 font-mono-code text-[11px] font-bold uppercase">
                <span className="text-[#F21B0D]">Attach: {shot.ingredients}</span>
                {shot.camera && <span className="text-[#FFFFFF]/75">· {shot.camera}</span>}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Prompt */}
              <div className="border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FFFFFF]/20 pb-2.5">
                  <span className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                    Paste Into Google Flow (Ingredients to Video · 9:16 · 8s)
                  </span>
                  <CopyBlockButton text={shot.prompt} label="Copy Flow Prompt" />
                </div>
                <p className="font-mono-code text-xs sm:text-[13px] leading-relaxed text-[#FFFFFF]/95 select-all">
                  {shot.prompt}
                </p>
              </div>

              {/* Voiceover Sync */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {shot.voiceoverTa && (
                  <div className="border-2 border-[#0A0C08]/25 p-4 space-y-2 bg-[#FFFFFF]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                        Voiceover · தமிழ் (8s)
                      </span>
                      <CopyBlockButton text={shot.voiceoverTa} label="Copy TA" />
                    </div>
                    <p className="font-serif-editorial text-sm sm:text-base leading-relaxed text-[#0A0C08]">
                      {shot.voiceoverTa}
                    </p>
                  </div>
                )}

                {shot.voiceoverEn && (
                  <div className="border-2 border-[#0A0C08]/25 p-4 space-y-2 bg-[#FFFFFF]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-[11px] font-bold uppercase text-[#0A0C08]">
                        Voiceover · English (8s)
                      </span>
                      <CopyBlockButton text={shot.voiceoverEn} label="Copy EN" />
                    </div>
                    <p className="font-serif-editorial text-sm sm:text-base leading-relaxed text-[#0A0C08]">
                      {shot.voiceoverEn}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
