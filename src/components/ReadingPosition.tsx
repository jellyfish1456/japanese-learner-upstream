/** 📍 上次讀到: jump back to the lesson opened last (top of a numbered list). */
export function ContinueCard({ title, n, total, onClick }: { title: string; n: number; total: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full mb-3 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-300 dark:border-orange-700 px-4 py-3 flex items-center gap-3 text-left tap-active"
    >
      <span className="text-2xl">📍</span>
      <span className="flex-1 min-w-0">
        <span className="block text-xs text-orange-600 dark:text-orange-400">上次讀到（第 {n} 個，共 {total} 個）</span>
        <span className="block font-bold text-gray-900 dark:text-gray-50 flex gap-1.5">
          <span className="truncate">{title}</span>
          <span className="flex-shrink-0 text-orange-500 tabular-nums">{n}</span>
        </span>
      </span>
      <span className="text-sm font-bold text-orange-600 dark:text-orange-400">繼續 ›</span>
    </button>
  );
}

/** Previous / next lesson, each with its number. */
export function PrevNext({ prev, next, onGo }: { prev?: { id: string; title: string; n: number }; next?: { id: string; title: string; n: number }; onGo: (id: string) => void }) {
  const cls = "py-3 px-3 rounded-xl text-sm font-bold tap-active truncate";
  return (
    <div className="mt-6 grid grid-cols-2 gap-2">
      {prev ? (
        <button onClick={() => onGo(prev.id)} className={`${cls} bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200`}>
          ← {prev.title} {prev.n}
        </button>
      ) : (
        <span />
      )}
      {next && (
        <button onClick={() => onGo(next.id)} className={`${cls} bg-blue-500 text-white`}>
          {next.title} {next.n} →
        </button>
      )}
    </div>
  );
}
