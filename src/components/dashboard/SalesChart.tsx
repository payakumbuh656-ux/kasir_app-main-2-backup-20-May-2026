import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface SalesPoint {
  day: string;
  sales: number;
  trx: number;
}

const rupiah = (value: number) => `Rp ${Math.round(value).toLocaleString("id-ID")}`;

function shortRupiah(value: number) {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}M`;
  if (value >= 1_000_000) return `${Math.round(value / 1_000_000)}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return `${value}`;
}

function DayTick({ x, y, payload, data }: any) {
  const point = (data as SalesPoint[])[payload.index];
  return (
    <g transform={`translate(${x},${y})`}>
      <text dy={14} textAnchor="middle" className="chart-tick-main" fill="#334155" fontSize={12} fontWeight={600}>
        {payload.value}
      </text>
      <text dy={30} textAnchor="middle" className="chart-tick-sub" fill="#94a3b8" fontSize={11}>
        {point ? `${point.trx} trx` : ""}
      </text>
    </g>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as SalesPoint;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="mt-1 tabular text-sm font-bold text-slate-900">{rupiah(point.sales)}</div>
      <div className="text-xs text-slate-500">{point.trx} transaksi</div>
    </div>
  );
}

export default function SalesChart({ data }: { data: SalesPoint[] }) {
  const total = data.reduce((sum, point) => sum + point.sales, 0);
  const trx = data.reduce((sum, point) => sum + point.trx, 0);
  const best = data.reduce((top, point) => (point.sales > top.sales ? point : top), data[0]);
  const lastIndex = data.length - 1;

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Penjualan 7 Hari Terakhir</h2>
          <p className="text-sm text-slate-500">Omzet harian dan jumlah transaksi.</p>
        </div>

        <div className="flex gap-6">
          <div>
            <div className="text-xs text-slate-500">Total omzet</div>
            <div className="tabular text-lg font-extrabold text-slate-900">{rupiah(total)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Transaksi</div>
            <div className="tabular text-lg font-extrabold text-slate-900">{trx}</div>
          </div>
          {best && best.sales > 0 && (
            <div className="hidden sm:block">
              <div className="text-xs text-slate-500">Hari terbaik</div>
              <div className="text-lg font-extrabold text-slate-900">{best.day}</div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke="#eef0f4" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} height={40} interval={0} tick={<DayTick data={data} />} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              tickCount={4}
              allowDecimals={false}
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickFormatter={shortRupiah}
            />
            <Tooltip content={<ChartTooltip />} cursor={false} />
            <Bar dataKey="sales" name="Omzet" radius={[8, 8, 8, 8]} maxBarSize={48} background={{ fill: "#eef0f6", radius: 8 } as any}>
              {data.map((_, index) => (
                <Cell key={index} fill={index === lastIndex ? "#4f46e5" : "#a5b4fc"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex items-center gap-5 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Omzet hari ini
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-300" /> Hari sebelumnya
        </span>
      </div>
    </div>
  );
}
