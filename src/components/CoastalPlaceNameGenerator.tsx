import { RefreshCw } from 'lucide-react';
import { useState } from 'react';

interface RootWord {
  en: string;
  te: string;
  meaning: string;
}

interface SuffixEntry {
  suffix: string;
  te: string;
  meaning: string;
  why: string;
}

const ROOTS: RootWord[] = [
  { en: 'Uppu', te: 'ఉప్పు', meaning: 'salt' },
  { en: 'Neeli', te: 'నీలి', meaning: 'blue / deep water' },
  { en: 'Pala', te: 'పాల', meaning: 'milk / pale stream' },
  { en: 'Kodi', te: 'కోడి', meaning: 'coastal tip / rooster' },
  { en: 'Thati', te: 'తాటి', meaning: 'palmyra palm' },
  { en: 'Chintha', te: 'చింత', meaning: 'tamarind tree' },
  { en: 'Vennela', te: 'వెన్నెల', meaning: 'moonlight' },
  { en: 'Matti', te: 'మట్టి', meaning: 'red earth / clay' },
  { en: 'Revu', te: 'రేవు', meaning: 'river ferry landing' },
  { en: 'Kaluva', te: 'కాలువ', meaning: 'irrigation canal' },
  { en: 'Mamidi', te: 'మామిడి', meaning: 'mango grove' },
  { en: 'Chepa', te: 'చేప', meaning: 'fish' },
  { en: 'Peda', te: 'పెద', meaning: 'big / older' },
  { en: 'Goda', te: 'గోదా', meaning: 'riverbank' },
];

const SUFFIXES: SuffixEntry[] = [
  {
    suffix: 'palem',
    te: 'పాలెం',
    meaning: 'small village or outlying hamlet',
    why: 'Usually marks a rural cluster that grew around farmers, fisherfolk, or a single community.',
  },
  {
    suffix: 'peta',
    te: 'పేట',
    meaning: 'market town or trading quarter',
    why: 'Added to commercial hubs, weekly bazaar streets, or extensions built outside an older town.',
  },
  {
    suffix: 'palli',
    te: 'పల్లి',
    meaning: 'village or resting settlement',
    why: 'From old Dravidian roots meaning a hamlet, shrine clearing, or small lived-in cluster.',
  },
  {
    suffix: 'padu',
    te: 'పాడు',
    meaning: 'old or once-abandoned ground',
    why: 'Points to a settlement that shifted after floods or drought and was later settled again.',
  },
  {
    suffix: 'gudem',
    te: 'గూడెం',
    meaning: 'secluded hamlet or cluster of huts',
    why: 'Common across delta edges, canal bends, and upland margins for tight-knit small settlements.',
  },
  {
    suffix: 'lanka',
    te: 'లంక',
    meaning: 'river island or silt bar',
    why: 'Classic Krishna and Godavari delta word for fertile land formed directly inside river forks.',
  },
  {
    suffix: 'puram',
    te: 'పురం',
    meaning: 'planned town or important center',
    why: 'Borrowed from Sanskrit; often linked to temple centers, estates, or royal foundations.',
  },
  {
    suffix: 'cherla',
    te: 'చెర్ల',
    meaning: 'beside a tank or lake',
    why: 'Comes from cheruvu (irrigation tank), marking villages anchored around stored monsoon water.',
  },
  {
    suffix: 'wada',
    te: 'వాడ',
    meaning: 'street, quarter, or locality',
    why: 'Describes a lived-in neighborhood, often formed around one craft, port road, or community.',
  },
];

export function CoastalPlaceNameGenerator() {
  const [lockedSuffix, setLockedSuffix] = useState<string>('any');
  const [rootIdx, setRootIdx] = useState(0);
  const [suffixIdx, setSuffixIdx] = useState(0);

  const generate = (nextLock?: string) => {
    const mode = nextLock ?? lockedSuffix;
    const nextRoot = Math.floor(Math.random() * ROOTS.length);
    let nextSuffix = suffixIdx;
    if (mode === 'any') {
      nextSuffix = Math.floor(Math.random() * SUFFIXES.length);
    } else {
      const found = SUFFIXES.findIndex((s) => s.suffix === mode);
      nextSuffix = found >= 0 ? found : 0;
    }
    setRootIdx(nextRoot === rootIdx ? (nextRoot + 1) % ROOTS.length : nextRoot);
    setSuffixIdx(nextSuffix);
  };

  const root = ROOTS[rootIdx];
  const suf = SUFFIXES[suffixIdx];
  const combined = `${root.en}${suf.suffix}`;

  return (
    <div className="my-8 border-2 border-[#0A0C08] bg-[#F8F6F0] p-5 sm:p-6 space-y-4 not-italic">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0A0C08]/20 pb-3">
        <span className="font-mono-code text-[11px] font-bold uppercase text-[#0A0C08]/75">
          Coastal Andhra Name Bench
        </span>
        <button
          type="button"
          onClick={() => generate()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A0C08] text-[#F8F6F0] hover:bg-[#C93322] font-mono-code text-[11px] font-bold uppercase transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Roll Name</span>
        </button>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="font-sans-ui font-black text-3xl sm:text-4xl tracking-[-0.04em] text-[#0A0C08]">
          {combined}
        </p>
        <p className="font-sans-ui text-lg font-semibold text-[#C93322]">
          {root.te}{suf.te}
        </p>
      </div>

      <p className="font-mono-code text-xs text-[#0A0C08]/80 leading-relaxed">
        <strong>{root.en}</strong> ({root.meaning}) + <strong>-{suf.suffix}</strong> ({suf.meaning}). {suf.why}
      </p>

      <div className="flex flex-wrap gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => {
            setLockedSuffix('any');
            generate('any');
          }}
          className={`px-2 py-1 font-mono-code text-[10px] font-bold uppercase border border-[#0A0C08]/40 cursor-pointer transition-colors ${
            lockedSuffix === 'any'
              ? 'bg-[#0A0C08] text-[#F8F6F0]'
              : 'bg-transparent text-[#0A0C08]/75 hover:border-[#0A0C08]'
          }`}
        >
          Any
        </button>
        {SUFFIXES.map((item) => (
          <button
            key={item.suffix}
            type="button"
            onClick={() => {
              setLockedSuffix(item.suffix);
              generate(item.suffix);
            }}
            className={`px-2 py-1 font-mono-code text-[10px] font-bold uppercase border border-[#0A0C08]/40 cursor-pointer transition-colors ${
              lockedSuffix === item.suffix
                ? 'bg-[#C93322] text-[#F8F6F0] border-[#C93322]'
                : 'bg-transparent text-[#0A0C08]/75 hover:border-[#0A0C08]'
            }`}
          >
            -{item.suffix}
          </button>
        ))}
      </div>
    </div>
  );
}
