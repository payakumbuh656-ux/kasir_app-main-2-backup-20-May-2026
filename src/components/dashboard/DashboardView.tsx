import type { User } from "firebase/auth";
import { BarChart3, CalendarDays, DollarSign, TrendingUp } from "lucide-react";
import type { Product } from "../../types/product";
import CashDashboard from "./CashDashboard";
import SalesChart, { type SalesPoint } from "./SalesChart";

/** Laporan page. Display only: every value comes from App, nothing is written here. */
export interface DashboardViewProps {
  ownerPeriod: string;
  setOwnerPeriod: (period: string) => void;
  todaySales: number;
  monthSales: number;
  /** "Tahun Ini" total from monthly summaries; null while loading. */
  yearSales?: number | null;
  transactions: any[];
  salesGrowth: number;
  totalTransactions: number;
  transactionGrowth: number;
  totalProfit: number;
  profitGrowth: number;
  products: Product[];
  averageTransaction: number;
  lowStockProducts: Product[];
  user: User | null;
  darkMode: boolean;
  showToast: (message: string) => void;
  salesChartData: SalesPoint[];
  topProducts: (Product & { sold: number })[];
}

export default function DashboardView({
  ownerPeriod,
  setOwnerPeriod,
  todaySales,
  monthSales,
  transactions,
  yearSales,
  salesGrowth,
  totalTransactions,
  transactionGrowth,
  totalProfit,
  profitGrowth,
  products,
  averageTransaction,
  lowStockProducts,
  user,
  darkMode,
  showToast,
  salesChartData,
  topProducts,
}: DashboardViewProps) {
  return (
    <div className="p-4 md:p-6 xl:p-8 overflow-y-auto flex-1">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarDays size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Periode laporan</p>
            <p className="font-bold text-slate-900">
              {ownerPeriod === "today"
                ? new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
                : ownerPeriod === "month"
                  ? new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })
                  : `Tahun ${new Date().getFullYear()}`}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {[
            { value: "today", label: "Hari Ini" },
            { value: "month", label: "Bulan Ini" },
            { value: "year", label: "Tahun Ini" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setOwnerPeriod(option.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                ownerPeriod === option.value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center flex-shrink-0">
              <DollarSign size={18} className="text-white" />
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {ownerPeriod === "today"
                  ? "Penjualan Hari Ini"
                  : ownerPeriod === "month"
                    ? "Penjualan Bulan Ini"
                    : "Penjualan Tahun Ini"}
              </p>

              <h2 className="tabular text-[22px] leading-none font-extrabold text-slate-900 mt-1.5 whitespace-nowrap">
                Rp{" "}
                {ownerPeriod === "year" && yearSales === null
                  ? "…"
                  : (ownerPeriod === "today"
                      ? todaySales
                      : ownerPeriod === "month"
                        ? monthSales
                        : (yearSales ?? transactions.reduce((a, b) => a + b.total, 0))
                    ).toLocaleString("id-ID")}
              </h2>

              <div className="flex items-center gap-2 mt-2.5">
                {salesGrowth > 0 ? (
                  <>
                    <span className="text-green-500 font-bold text-sm">▲ {salesGrowth.toFixed(1)}%</span>
                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                ) : salesGrowth < 0 ? (
                  <>
                    <span className="text-red-500 font-bold text-sm">▼ {Math.abs(salesGrowth).toFixed(1)}%</span>
                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                ) : (
                  <>
                    <span className="text-slate-400 font-bold text-sm">0%</span>
                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <div
          className={`rounded-3xl border p-4 border transition-all duration-300 ${
            darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-5">
            <div className="w-10 h-10 rounded-xl bg-green-600 flex items-center justify-center flex-shrink-0">
              <BarChart3 size={18} className="text-white" />
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Transaksi</p>

              <h2 className="text-[22px] leading-none font-black text-indigo-600 mt-1">{totalTransactions}</h2>

              <div className="flex items-center gap-2 mt-3">
                {transactionGrowth > 0 ? (
                  <>
                    <span className="text-green-500 font-bold text-sm">▲ {transactionGrowth.toFixed(1)}%</span>

                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                ) : transactionGrowth < 0 ? (
                  <>
                    <span className="text-red-500 font-bold text-sm">
                      ▼ {Math.abs(transactionGrowth).toFixed(1)}%
                    </span>

                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                ) : (
                  <>
                    <span className="text-slate-400 font-bold text-sm">0%</span>

                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Total Keuntungan */}
        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center flex-shrink-0">
              <TrendingUp size={18} className="text-white" />
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Keuntungan</p>

              <h2 className="text-[22px] leading-none font-black text-green-600 mt-1 whitespace-nowrap">
                Rp {totalProfit.toLocaleString("id-ID")}
              </h2>

              <div className="flex items-center gap-2 mt-3">
                {profitGrowth > 0 ? (
                  <>
                    <span className="text-green-500 font-bold text-sm">▲ {profitGrowth.toFixed(1)}%</span>

                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                ) : profitGrowth < 0 ? (
                  <>
                    <span className="text-red-500 font-bold text-sm">▼ {Math.abs(profitGrowth).toFixed(1)}%</span>

                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                ) : (
                  <>
                    <span className="text-slate-400 font-bold text-sm">0%</span>

                    <span className="text-slate-400 text-sm">dari kemarin</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jumlah Produk</p>

          <h2 className="tabular text-[22px] font-extrabold text-slate-900 mt-1.5">{products.length}</h2>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Rata-rata Transaksi</p>

          <h2 className="tabular text-[22px] font-extrabold text-slate-900 mt-1.5">
            Rp {Math.round(averageTransaction).toLocaleString("id-ID")}
          </h2>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stok Menipis</p>

          <h2 className={`tabular text-[22px] font-extrabold mt-1.5 ${lowStockProducts.length > 0 ? "text-red-600" : "text-slate-900"}`}>
            {lowStockProducts.length} <span className="text-sm font-semibold text-slate-500">barang</span>
          </h2>
        </div>
      </div>

      {user && (
        <CashDashboard
          key={user.uid}
          userId={user.uid}
          period={ownerPeriod === "month" ? "month" : ownerPeriod === "year" ? "year" : "today"}
          darkMode={darkMode}
          transactions={transactions as any}
          onNotify={showToast}
        />
      )}

      <SalesChart data={salesChartData} />

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6">
          <h2 className="text-base font-bold text-slate-900 mb-3">Produk Terlaris</h2>

          <div className="divide-y divide-slate-100">
            {topProducts.filter((product) => product.sold > 0).slice(0, 5).map((product, index) => (
              <div key={index} className="flex justify-between items-center gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-3 text-sm font-semibold text-slate-800 truncate" title={product.name}>
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-xs font-bold text-slate-500">{index + 1}</span>
                    <span className="truncate">{product.name}</span>
                  </p>
                </div>

                <span className="shrink-0 text-sm font-bold text-slate-900">{product.sold} terjual</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6">
          <h2 className="text-base font-bold text-slate-900 mb-3">Stok Menipis</h2>

          <div className="divide-y divide-slate-100">
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-slate-500">Semua stok aman.</p>
            ) : (
              lowStockProducts.slice(0, 5).map((product) => (
                <div
                  key={product.id}
                  className="flex justify-between items-center gap-3 py-2.5"
                >
                  <span className="truncate text-sm font-semibold text-slate-800" title={product.name}>
                    {product.name}
                  </span>

                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${product.stock <= 0 ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"}`}>{product.stock <= 0 ? "Habis" : `${product.stock} tersisa`}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
