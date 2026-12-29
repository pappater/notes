import { useMemo, useState } from 'react';

interface RouteStop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  district: string;
  leg: 'out' | 'ret' | 'both';
  day?: string;
  highway: string;
  note: string;
  isHalt?: boolean;
  labelSide?: 'left' | 'right';
  labelDy?: number;
  hideLabel?: boolean;
}

const STOPS: RouteStop[] = [
  { id: 'melmaruvathur', name: 'Melmaruvathur', lat: 12.43, lon: 79.83, district: 'Chengalpattu, TN', leg: 'both', day: 'Start / Day 4 Halt', highway: 'GST / NH 32', note: 'Started 26 Dec · Returned soaked in rain · 270 km on Day 4.', isHalt: true, labelSide: 'left', labelDy: 4 },
  { id: 'vandalur', name: 'Vandalur', lat: 12.89, lon: 80.08, district: 'Chengalpattu, TN', leg: 'ret', day: 'Day 4', highway: 'ORR / GST', note: 'Return cut off via Chennai ORR before Redhills to Vandalur.', labelSide: 'right', labelDy: 4 },
  { id: 'redhills', name: 'Redhills', lat: 13.19, lon: 80.19, district: 'Tiruvallur, TN', leg: 'both', day: 'Day 1 / Day 4', highway: 'NH 16', note: 'Bypassed north toward Andhra border on Day 1.', labelSide: 'left', labelDy: -2 },
  { id: 'nellore', name: 'Nellore', lat: 14.44, lon: 79.99, district: 'SPSR Nellore', leg: 'both', day: 'Day 1 / Day 3 Halt / Day 4 AM', highway: 'NH 16', note: 'Day 3 halt (640 km) at DSR Paradise (closed parking, 24h offline vs 12h MMT) · Reshma Biryani · BP Speed water & towel. Day 4 AM: dropped 3 postcards, tiny house-front hotel dosa & 2 vadas, 3rd fuse swapped with spare, wrapped phones/journal in plastic bag for rainy ride home.', isHalt: true, labelSide: 'left', labelDy: 4 },
  { id: 'kavali', name: 'Kavali', lat: 14.91, lon: 79.99, district: 'SPSR Nellore', leg: 'out', day: 'Day 1', highway: 'NH 16', note: 'Bypassed north along the Nellore tank-and-paddy plains · 3 idlis & 2 vadas for ₹25.', labelSide: 'left', labelDy: 3 },
  { id: 'ongole', name: 'Ongole', lat: 15.51, lon: 80.05, district: 'Prakasam', leg: 'both', day: 'Day 1 / Day 3', highway: 'NH 16 / NH 216', note: 'Turn-off onto coastal NH 216 · BP COCO black-shirt attendant asked about tank hydration bottle. Day 3 (16:20, 502 km): low sun, pigeons on NH barricade & passed solo ML rider on RE Continental GT.', labelSide: 'left', labelDy: 4 },
  { id: 'bapatla', name: 'Bapatla', lat: 15.90, lon: 80.47, district: 'Bapatla', leg: 'out', day: 'Day 1', highway: 'NH 216', note: 'Two-lane coastal cement belt · Paddy, black gram, chillies & aqua bunds.', labelSide: 'left', labelDy: 3, hideLabel: true },
  { id: 'repalle', name: 'Repalle', lat: 16.02, lon: 80.83, district: 'Bapatla', leg: 'out', day: 'Day 1', highway: 'NH 216', note: 'Near the lower western Krishna delta crossings.', labelSide: 'right', labelDy: 10 },
  { id: 'machilipatnam', name: 'Machilipatnam', lat: 16.19, lon: 81.14, district: 'Krishna', leg: 'out', day: 'Day 1', highway: 'NH 216 / NH 65', note: 'Lunch stop: awesome chicken fry biryani at RK Family Restaurant · Missed Thatha sweets.', labelSide: 'right', labelDy: 4 },
  { id: 'bantumilli', name: 'Bantumilli', lat: 16.36, lon: 81.25, district: 'Krishna', leg: 'out', day: 'Day 1', highway: 'NH 216', note: 'Bypass through aqua ponds and canal country.', labelSide: 'right', labelDy: 2, hideLabel: true },
  { id: 'narsapur', name: 'Narsapur', lat: 16.43, lon: 81.70, district: 'West Godavari', leg: 'out', day: 'Day 1', highway: 'NH 216 / NH 165', note: 'Gateway to the Godavari delta branches & coconut groves.', labelSide: 'right', labelDy: 8 },
  { id: 'razole', name: 'Razole', lat: 16.48, lon: 81.83, district: 'Konaseema', leg: 'out', day: 'Day 1', highway: 'NH 216', note: 'Inside the green island heart of Konaseema.', hideLabel: true },
  { id: 'amalapuram', name: 'Amalapuram', lat: 16.58, lon: 82.01, district: 'Dr. B.R. Ambedkar Konaseema', leg: 'out', day: 'Day 1', highway: 'NH 216', note: 'Bypass amid coconut palms, canals & rice fields.', labelSide: 'right', labelDy: 10 },
  { id: 'yanam', name: 'Yanam', lat: 16.73, lon: 82.22, district: 'Puducherry (UT Enclave)', leg: 'out', day: 'Day 1 Halt · 720 km', highway: 'NH 216', note: 'Day 1 halt (720 km) · Crowded fuel bunks because Puducherry VAT keeps petrol ₹12–14 cheaper · Heavy mist next morning at 5 AM.', isHalt: true, labelSide: 'right', labelDy: 3 },
  { id: 'kakinada', name: 'Kakinada', lat: 16.99, lon: 82.25, district: 'Kakinada', leg: 'out', day: 'Day 2', highway: 'NH 216', note: 'Port-town bypass heading up toward Kathipudi junction.', labelSide: 'right', labelDy: 2 },
  { id: 'kathipudi', name: 'Kathipudi', lat: 17.24, lon: 82.34, district: 'Kakinada', leg: 'out', day: 'Day 2', highway: 'NH 216 → NH 16', note: 'End of NH 216, rejoining wide NH 16 northward.', hideLabel: true },
  { id: 'tuni', name: 'Tuni', lat: 17.36, lon: 82.55, district: 'Kakinada / Anakapalli border', leg: 'out', day: 'Day 2', highway: 'NH 16', note: 'First breakdown in 37,000 km (6 AM, fuse melted) · Auto anna loaded FZ upright inside auto to Sri Siri Automobiles.', labelSide: 'left', labelDy: -2 },
  { id: 'anakapalli', name: 'Anakapalli', lat: 17.69, lon: 83.00, district: 'Anakapalli', leg: 'both', day: 'Day 2 Halt · 270 km', highway: 'NH 16', note: 'Day 2 halt (270 km) at SR Hotel · Satvika pulka & egg masala · Receptionist loved Kanchipuram banana-leaf meals · Dropped Bhubaneswar plan.', isHalt: true, labelSide: 'left', labelDy: 2 },
  { id: 'bhogapuram', name: 'Bhogapuram', lat: 18.02, lon: 83.51, district: 'Vizianagaram', leg: 'both', day: 'Day 2 Turnaround', highway: 'NH 16', note: 'Second fuse blew · Locals helped reach a bike shop · Bought spare fuses & turned back south.', isHalt: true, labelSide: 'left', labelDy: -4 },
  { id: 'eluru', name: 'Eluru', lat: 16.71, lon: 81.10, district: 'Eluru', leg: 'ret', day: 'Day 3 · 11:30 AM', highway: 'NH 16', note: 'Day 3 (11:30 AM, 292 km, 92 km/hr) · FIP Radio, Kolleru freshwater belt & funeral sky crackers.', labelSide: 'left', labelDy: -4 },
  { id: 'vijayawada', name: 'Vijayawada', lat: 16.51, lon: 80.65, district: 'NTR District', leg: 'ret', day: 'Day 3', highway: 'NH 16', note: 'Crossing the massive Krishna River corridor.', labelSide: 'left', labelDy: -2 },
  { id: 'guntur', name: 'Guntur', lat: 16.31, lon: 80.44, district: 'Guntur', leg: 'ret', day: 'Day 3', highway: 'NH 16', note: 'Google Maps sent me into a quiet wrong village street looking for a post office · Scared woman pulled saree over her chain.', labelSide: 'left', labelDy: 10 },
];

const OUTBOUND_IDS = [
  'melmaruvathur', 'redhills', 'nellore', 'kavali', 'ongole', 'bapatla', 'repalle',
  'machilipatnam', 'bantumilli', 'narsapur', 'razole', 'amalapuram', 'yanam',
  'kakinada', 'kathipudi', 'tuni', 'anakapalli', 'bhogapuram',
];

const RETURN_IDS = [
  'bhogapuram', 'anakapalli', 'tuni', 'kathipudi', 'eluru', 'vijayawada',
  'guntur', 'ongole', 'nellore', 'redhills', 'vandalur', 'melmaruvathur',
];

const COASTLINE_COORDS: [number, number][] = [
  [12.10, 79.95], [12.60, 80.20], [13.05, 80.29], [13.45, 80.32],
  [14.00, 80.18], [14.48, 80.19], [15.05, 80.06], [15.55, 80.20],
  [15.88, 80.58], [15.96, 81.14], [16.18, 81.20], [16.32, 81.68],
  [16.58, 82.22], [16.95, 82.32], [17.28, 82.64], [17.55, 83.14],
  [17.78, 83.39], [18.15, 83.75],
];

const KRISHNA_RIVER: [number, number][] = [
  [16.72, 79.85], [16.56, 80.22], [16.51, 80.62], [16.22, 80.86], [15.96, 81.08],
];

const GODAVARI_RIVER: [number, number][] = [
  [17.15, 81.25], [16.96, 81.75], [16.78, 81.82], [16.65, 82.10], [16.50, 82.18],
];

const GODAVARI_WEST_BRANCH: [number, number][] = [
  [16.96, 81.75], [16.72, 81.78], [16.43, 81.72], [16.32, 81.68],
];

const W = 680;
const H = 760;
const PAD_X = 56;
const PAD_Y = 42;
const LAT_MIN = 12.15;
const LAT_MAX = 18.20;
const LON_MIN = 79.55;
const LON_MAX = 83.85;

function project(lat: number, lon: number): [number, number] {
  const x = PAD_X + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (W - PAD_X * 2);
  const y = H - PAD_Y - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * (H - PAD_Y * 2);
  return [x, y];
}

function toPath(coords: [number, number][]): string {
  return coords
    .map(([lat, lon], i) => {
      const [x, y] = project(lat, lon);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function CoastalRouteMap() {
  const [selectedId, setSelectedId] = useState<string>('yanam');
  const [legFilter, setLegFilter] = useState<'all' | 'out' | 'ret'>('all');

  const stopMap = useMemo(() => new Map(STOPS.map((s) => [s.id, s])), []);
  const selected = stopMap.get(selectedId) || STOPS[0];

  const outPath = useMemo(
    () =>
      toPath(
        OUTBOUND_IDS.map((id) => {
          const s = stopMap.get(id)!;
          return [s.lat, s.lon] as [number, number];
        })
      ),
    [stopMap]
  );

  const retPath = useMemo(
    () =>
      toPath(
        RETURN_IDS.map((id) => {
          const s = stopMap.get(id)!;
          return [s.lat, s.lon] as [number, number];
        })
      ),
    [stopMap]
  );

  const coastPath = useMemo(() => toPath(COASTLINE_COORDS), []);
  const seaPolygon = useMemo(() => {
    const line = COASTLINE_COORDS.map(([lat, lon]) => {
      const [x, y] = project(lat, lon);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' L');
    return `M${line} L${W},${PAD_Y} L${W},${H} L${project(12.10, 79.95)[0].toFixed(1)},${H} Z`;
  }, []);

  const visibleStops = STOPS.filter((s) => {
    if (legFilter === 'all') return true;
    return s.leg === legFilter || s.leg === 'both';
  });

  return (
    <figure className="my-8 border-2 border-[#0A0C08] bg-[#F8F6F0] text-[#0A0C08] overflow-hidden not-italic">
      <div className="px-4 py-3 border-b border-[#0A0C08]/25 flex flex-wrap items-center justify-between gap-3 font-mono-code text-[11px] font-bold">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-5 h-[2.5px] bg-[#0A0C08]" />
            <span>OUTBOUND · NH 216</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-5 border-t-2 border-dashed border-[#C93322]" />
            <span className="text-[#C93322]">RETURN · NH 16</span>
          </span>
        </div>

        <div className="inline-flex border border-[#0A0C08]/60">
          {([
            { id: 'all', label: 'All' },
            { id: 'out', label: 'NH 216' },
            { id: 'ret', label: 'NH 16' },
          ] as const).map((tab, idx) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLegFilter(tab.id)}
              className={`px-2.5 py-1 uppercase cursor-pointer transition-colors ${
                idx > 0 ? 'border-l border-[#0A0C08]/40' : ''
              } ${
                legFilter === tab.id
                  ? 'bg-[#0A0C08] text-[#F8F6F0]'
                  : 'text-[#0A0C08]/75 hover:bg-[#0A0C08]/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-2 sm:p-4 bg-[#F8F6F0]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto max-h-[680px] block select-none"
          role="img"
          aria-label="Hand-drawn coastal route map of the 4-day 1,900 km motorcycle ride from Melmaruvathur to Bhogapuram via NH 216 and back via NH 16"
        >
          <defs>
            <pattern id="seaHatch" width="22" height="10" patternUnits="userSpaceOnUse">
              <path d="M2 5 Q6 3 10 5 T18 5" fill="none" stroke="#0A0C08" strokeOpacity="0.14" strokeWidth="0.9" />
            </pattern>
          </defs>

          {/* Subtle Bay of Bengal hatched wash */}
          <path d={seaPolygon} fill="url(#seaHatch)" />
          <path d={coastPath} fill="none" stroke="#0A0C08" strokeWidth="1.2" strokeOpacity="0.45" />

          {/* Rivers */}
          <path d={toPath(KRISHNA_RIVER)} fill="none" stroke="#0D4682" strokeWidth="2.4" strokeOpacity="0.45" strokeLinecap="round" />
          <path d={toPath(GODAVARI_RIVER)} fill="none" stroke="#0D4682" strokeWidth="2.8" strokeOpacity="0.45" strokeLinecap="round" />
          <path d={toPath(GODAVARI_WEST_BRANCH)} fill="none" stroke="#0D4682" strokeWidth="1.8" strokeOpacity="0.4" strokeLinecap="round" />

          <text x={project(16.76, 79.88)[0]} y={project(16.76, 79.88)[1] - 6} className="fill-[#0D4682]/80 font-mono-code text-[10px] italic">
            Krishna River
          </text>
          <text x={project(17.16, 81.20)[0] - 8} y={project(17.16, 81.20)[1] - 6} className="fill-[#0D4682]/80 font-mono-code text-[10px] italic">
            Godavari River
          </text>
          <text x={515} y={510} className="fill-[#0A0C08]/40 font-mono-code text-[11px] tracking-[0.22em] uppercase">
            Bay of Bengal
          </text>

          {/* Outbound NH 216 */}
          <path
            d={outPath}
            fill="none"
            stroke="#0A0C08"
            strokeWidth={legFilter === 'ret' ? 1.2 : 2.6}
            strokeOpacity={legFilter === 'ret' ? 0.22 : 0.92}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Return NH 16 */}
          <path
            d={retPath}
            fill="none"
            stroke="#C93322"
            strokeWidth={legFilter === 'out' ? 1.2 : 2.4}
            strokeOpacity={legFilter === 'out' ? 0.2 : 0.92}
            strokeDasharray="6 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Minimal Compass Rose */}
          <g transform="translate(86, 84)">
            <line x1="0" y1="18" x2="0" y2="-18" stroke="#0A0C08" strokeWidth="1.2" />
            <line x1="-10" y1="0" x2="10" y2="0" stroke="#0A0C08" strokeWidth="1" strokeOpacity="0.6" />
            <polygon points="0,-22 -4,-12 4,-12" fill="#0A0C08" />
            <text x="0" y="-28" textAnchor="middle" className="fill-[#0A0C08] font-mono-code text-[10px] font-bold">N</text>
          </g>

          {/* Trip Totals Annotation */}
          <g transform="translate(52, 148)">
            <text className="fill-[#0A0C08] font-mono-code text-[10px] font-bold uppercase">
              26 – 29 Dec · ~1,900 km
            </text>
            <text y="15" className="fill-[#0A0C08]/65 font-mono-code text-[9.5px]">
              D1 720 km · Yanam
            </text>
            <text y="29" className="fill-[#0A0C08]/65 font-mono-code text-[9.5px]">
              D2 270 km · Anakapalli
            </text>
            <text y="43" className="fill-[#0A0C08]/65 font-mono-code text-[9.5px]">
              D3 640 km · Nellore
            </text>
            <text y="57" className="fill-[#0A0C08]/65 font-mono-code text-[9.5px]">
              D4 270 km · Melmaruvathur
            </text>
          </g>

          {/* Interactive Stop Dots & Labels */}
          {visibleStops.map((stop) => {
            const [cx, cy] = project(stop.lat, stop.lon);
            const isSelected = stop.id === selectedId;
            const side = stop.labelSide || 'right';
            const tx = side === 'left' ? cx - 9 : cx + 9;
            const ty = cy + (stop.labelDy ?? 3);

            return (
              <g
                key={stop.id}
                onClick={() => setSelectedId(stop.id)}
                onMouseEnter={() => setSelectedId(stop.id)}
                className="cursor-pointer"
              >
                {stop.isHalt && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 10 : 7.5}
                    fill="none"
                    stroke="#C93322"
                    strokeWidth="1.4"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 5 : stop.isHalt ? 4 : 3.1}
                  fill={stop.leg === 'ret' ? '#C93322' : '#0A0C08'}
                  stroke="#F8F6F0"
                  strokeWidth="1.2"
                />
                {(!stop.hideLabel || isSelected) && (
                  <text
                    x={tx}
                    y={ty}
                    textAnchor={side === 'left' ? 'end' : 'start'}
                    className={`font-mono-code text-[10px] ${
                      isSelected
                        ? 'fill-[#C93322] font-bold'
                        : stop.isHalt
                          ? 'fill-[#0A0C08] font-bold'
                          : 'fill-[#0A0C08]/78'
                    }`}
                  >
                    {stop.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Selected Stop Readout */}
      <figcaption className="px-4 py-3 border-t border-[#0A0C08]/25 bg-[#FFFFFF]/70 flex flex-wrap items-baseline justify-between gap-2 font-mono-code text-xs">
        <div className="space-y-0.5">
          <p className="font-bold text-[#0A0C08]">
            {selected.name}
            <span className="text-[#0A0C08]/55 font-normal"> · {selected.district}</span>
          </p>
          <p className="font-sans-ui text-xs text-[#0A0C08]/80">{selected.note}</p>
        </div>
        <span className="text-[11px] font-bold uppercase text-[#C93322] shrink-0">
          {selected.highway}{selected.day ? ` · ${selected.day}` : ''}
        </span>
      </figcaption>
    </figure>
  );
}
