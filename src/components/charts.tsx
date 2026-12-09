import { num } from "@/lib/format";

type Point = { label: string; value: number };

/** Barras animadas (crecen al cargar, con escalonado). SVG renderizado en el servidor. */
export function BarChart({ data, color = "#ff1f2d", height = 190, format = num }: { data: Point[]; color?: string; height?: number; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 600, H = height, pad = 16, bw = (W - pad * 2) / data.length;
  const gid = `bg-${color.replace("#", "")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H + 26}`} className="w-full overflow-visible" role="img">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor={color} stopOpacity=".15" /></linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={pad} x2={W - pad} y1={H - (H - 24) * g} y2={H - (H - 24) * g} stroke="rgba(255,255,255,.05)" strokeDasharray="3 5" />)}
      {data.map((d, i) => {
        const h = ((H - 24) * d.value) / max;
        const x = pad + i * bw + bw * 0.2;
        const last = i === data.length - 1;
        return (
          <g key={i}>
            <title>{`${d.label}: ${format(d.value)}`}</title>
            <rect className="chart-bar" style={{ ["--i" as string]: i }} x={x} y={H - h} width={bw * 0.6} height={Math.max(h, d.value > 0 ? 3 : 0)} rx="5" fill={last ? color : `url(#${gid})`} opacity={last ? 1 : 0.75} />
            {d.value > 0 && <text className="chart-fade" x={x + bw * 0.3} y={H - h - 7} textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill={last ? "#fff" : "rgba(255,255,255,.55)"}>{format(d.value)}</text>}
            <text x={x + bw * 0.3} y={H + 18} textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="rgba(255,255,255,.35)">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Líneas que se dibujan al cargar. */
export function LineChart({ labels, series, height = 200 }: { labels: string[]; series: { name: string; color: string; values: number[] }[]; height?: number }) {
  const W = 600, H = height, pad = 22;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const x = (i: number) => pad + (i * (W - pad * 2)) / Math.max(1, labels.length - 1);
  const y = (v: number) => H - 10 - ((H - 30) * v) / max;
  return (
    <div>
      <div className="mb-3 flex gap-4 font-mono text-[.65rem] uppercase tracking-wider text-mute">
        {series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }} />{s.name}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full overflow-visible" role="img">
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={pad} x2={W - pad} y1={y(max * g)} y2={y(max * g)} stroke="rgba(255,255,255,.05)" strokeDasharray="3 5" />)}
        {series.map((s, si) => {
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" L");
          return (
            <g key={s.name}>
              <path className="chart-fade" d={`M${pts} L${x(s.values.length - 1)},${H - 10} L${x(0)},${H - 10} Z`} fill={s.color} opacity=".07" />
              <path className="chart-line" pathLength={1} d={`M${pts}`} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${s.color}88)`, animationDelay: `${0.2 + si * 0.25}s` }} />
              {s.values.map((v, i) => <circle key={i} className="chart-fade" cx={x(i)} cy={y(v)} r={i === s.values.length - 1 ? 4.5 : 3} fill={i === s.values.length - 1 ? s.color : "#050506"} stroke={s.color} strokeWidth="2"><title>{`${s.name} · ${labels[i]}: ${num(v)}`}</title></circle>)}
            </g>
          );
        })}
        {labels.map((l, i) => <text key={i} x={x(i)} y={H + 14} textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="rgba(255,255,255,.35)">{l}</text>)}
      </svg>
    </div>
  );
}

/** Dona de distribución. */
export function Donut({ parts, size = 150, center }: { parts: { label: string; value: number; color: string }[]; size?: number; center?: React.ReactNode }) {
  const total = Math.max(1, parts.reduce((a, p) => a + p.value, 0));
  const r = 40, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="11" />
        {parts.map((p, i) => {
          const len = (p.value / total) * c;
          const el = <circle key={i} className="chart-fade" cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="11" strokeDasharray={`${Math.max(0, len - 1.2)} ${c}`} strokeDashoffset={-acc} style={{ animationDelay: `${0.3 + i * 0.12}s` }}><title>{`${p.label}: ${p.value}`}</title></circle>;
          acc += len;
          return p.value > 0 ? el : null;
        })}
      </svg>
      <div className="relative text-center">{center}</div>
    </div>
  );
}
