import { ChevronLeft, ChevronsRight } from "lucide-react"

export default function Pagination({ page, totalPages, onPageChange }) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <div className="flex items-center justify-center gap-2 mt-10 lg:mt-14">
      <button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="w-10 h-10 rounded border border-darkgray/20 flex items-center justify-center text-darkgray hover:bg-primary hover:text-white hover:border-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      >
        <ChevronLeft size={16} />
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`w-10 h-10 rounded text-[13px] font-poppins font-medium flex items-center justify-center transition-colors ${
            p === page
              ? "bg-primary text-white border-primary"
              : "border border-darkgray/20 text-darkgray hover:bg-primary hover:text-white hover:border-primary"
          }`}
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="w-10 h-10 rounded border border-darkgray/20 flex items-center justify-center text-darkgray hover:bg-primary hover:text-white hover:border-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      >
        <ChevronsRight size={16} />
      </button>
    </div>
  )
}