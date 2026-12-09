import { num } from "@/lib/format";

type Point = { label: string; value: number };

/** Gráfica de barras ligera en SVG (sin librerías, se renderiza en el servidor). */
export function BarChart({ data, color = "#e3141d", height = 180, format = num }: { data: Point[]; color?: string; height?: number; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 600, H = height, pad = 22, bw = (W - pad * 2) / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" role="img">
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <line key={g} x1={pad} x2={W - pad} y1={H - (H - 20) * g} y2={H - (H - 20) * g} stroke="rgba(255,255,255,.06)" />
      ))}
      {data.map((d, i) => {
        const h = ((H - 20) * d.value) / max;
        const x = pad + i * bw + bw * 0.18;
        return (
          <g key={i}>
            <title>{`${d.label}: ${format(d.value)}`}</title>
            <rect x={x} y={H - h} width={bw * 0.64} height={Math.max(h, d.value > 0 ? 2 : 0)} rx="3" fill={color} opacity={i === data.length - 1 ? 1 : 0.55} />
            {d.value > 0 && <text x={x + bw * 0.32} y={H - h - 5} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.6)">{format(d.value)}</text>}
            <text x={x + bw * 0.32} y={H + 16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.4)">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Dos series (ej. puntos emitidos vs canjeados) como líneas. */
export function LineChart({ labels, series, height = 200 }: { labels: string[]; series: { name: string; color: string; values: number[] }[]; height?: number }) {
  const W = 600, H = height, pad = 26;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const x = (i: number) => pad + (i * (W - pad * 2)) / Math.max(1, labels.length - 1);
  const y = (v: number) => H - 10 - ((H - 30) * v) / max;
  return (
    <div>
      <div className="mb-2 flex gap-4 text-xs text-mute">
        {series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full" style={{ background: s.color }} />{s.name}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img">
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={pad} x2={W - pad} y1={y(max * g)} y2={y(max * g)} stroke="rgba(255,255,255,.06)" />)}
        {series.map((s) => (
          <g key={s.name}>
            <path d={`M${s.values.map((v, i) => `${x(i)},${y(v)}`).join(" L")} L${x(s.values.length - 1)},${H - 10} L${x(0)},${H - 10} Z`} fill={s.color} opacity=".08" />
            <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3" fill={s.color}><title>{`${s.name} · ${labels[i]}: ${num(v)}`}</title></circle>)}
          </g>
        ))}
        {labels.map((l, i) => <text key={i} x={x(i)} y={H + 12} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.4)">{l}</text>)}
      </svg>
    </div>
  );
}
