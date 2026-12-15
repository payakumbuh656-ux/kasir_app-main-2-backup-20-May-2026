import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface SalesPoint {
  day: string;
  sales: number;
  trx: number;
}

const rupiah = (value: number) => `Rp ${Math.round(value).toLocaleString("id-ID")}`;

function shortRupiah(value: number) {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return `${value}`;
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

      <div className="mt-5 h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="#eef0f4" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 12 }} dy={6} />
            <YAxis
              yAxisId="sales"
              tickLine={false}
              axisLine={false}
              width={48}
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickFormatter={shortRupiah}
            />
            <YAxis yAxisId="trx" orientation="right" hide allowDecimals={false} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f1f5f9" }} />
            <Bar yAxisId="sales" dataKey="sales" name="Omzet" radius={[6, 6, 0, 0]} maxBarSize={44}>
              {data.map((_, index) => (
                <Cell key={index} fill={index === lastIndex ? "#4f46e5" : "#c7d2fe"} />
              ))}
            </Bar>
            <Line
              yAxisId="trx"
              type="monotone"
              dataKey="trx"
              name="Transaksi"
              stroke="#0f172a"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={{ r: 2.5, fill: "#0f172a" }}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex items-center gap-5 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Omzet hari ini
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-200" /> Hari sebelumnya
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-[1.5px] border-dashed border-slate-900" /> Transaksi
        </span>
      </div>
    </div>
  );
}
