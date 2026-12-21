"use client";

const BUTTON = "px-4 py-1 text-sm bg-gray-200 rounded cursor-pointer disabled:cursor-default disabled:opacity-50";

export default function Pagination({ page, totalPages, setPage }: { page: number; totalPages: number; setPage: (page: number) => void }) {
  return (
    <div className="flex justify-between items-center mt-4">
      <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} className={BUTTON}>
        Previous
      </button>
      <span className="text-sm">
        Page {page} of {totalPages}
      </span>
      <button type="button" onClick={() => setPage(page + 1)} disabled={page >= totalPages} className={BUTTON}>
        Next
      </button>
    </div>
  );
}
