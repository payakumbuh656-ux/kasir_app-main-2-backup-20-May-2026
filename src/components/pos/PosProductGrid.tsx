import { memo } from "react";
import { Package } from "lucide-react";
import type { Product } from "../../types/product";
import { truncateText } from "../../lib/truncateText";

interface Props {
  products: Product[];
  isEmpty: boolean;
  hasMore: boolean;
  sentinelRef: (node: HTMLElement | null) => void;
  onAdd: (product: Product) => void;
}

const ProductCard = memo(function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  const unit = (product.unit ?? "PCS").toUpperCase();
  return (
    <div
      onClick={() => onAdd(product)}
      className={`group rounded-2xl border border-slate-200 bg-white p-4 cursor-pointer select-none transition hover:border-indigo-400 hover:shadow-md active:scale-[0.98] ${
        product.stock <= 0 ? "opacity-60" : ""
      }`}
    >
      <div className="flex justify-between items-start gap-2 mb-2">
        <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{product.barcode}</span>
        <span
          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
            product.stock < 10 ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"
          }`}
        >
          {product.stock} {unit}
        </span>
      </div>
      <h3
        className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors uppercase line-clamp-2 leading-5 min-h-10"
        title={product.name}
      >
        {truncateText(product.name, 48)}
      </h3>
      <p className="tabular text-lg font-extrabold text-slate-900 mt-2">Rp {product.price.toLocaleString("id-ID")}</p>
    </div>
  );
});

/** Product grid of the cashier screen. Re-renders only when the product list changes, not on cart edits. */
function PosProductGrid({ products, isEmpty, hasMore, sentinelRef, onAdd }: Props) {
  return (
    <>
      {isEmpty && (
        <div className="mt-10 flex flex-col items-center text-center text-slate-400">
          <Package size={40} className="mb-2" />
          <p className="font-semibold text-slate-500">Barang tidak ditemukan</p>
          <p className="text-xs mt-1">Coba kata kunci atau kategori lain.</p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3 md:gap-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={onAdd} />
        ))}
      </div>

      {hasMore && (
        <div ref={sentinelRef} className="py-6 text-center text-sm text-slate-400">
          Memuat barang lainnya…
        </div>
      )}
    </>
  );
}

export default memo(PosProductGrid);
