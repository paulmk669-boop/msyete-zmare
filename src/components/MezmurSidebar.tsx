import { useState } from 'react';
import { Search, Star, CheckCircle2, Plus, Trash2, BookOpen } from 'lucide-react';
import type { Mezmur, MezmurCategory } from '../data/mezmurs';
import type { MasteryStatus, ProgressMap } from '../utils/rehearsalLogic';
import { computeMasteryStats } from '../utils/rehearsalLogic';

export interface CustomPlaylist {
  id: string;
  name: string;
  mezmurIds: string[];
}

interface MezmurSidebarProps {
  mezmurs: Mezmur[];
  allMezmurs: Mezmur[];
  selectedId: string;
  onSelectMezmur: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categoryFilter: MezmurCategory | 'ሁሉም';
  onCategoryChange: (cat: MezmurCategory | 'ሁሉም') => void;
  onlyFavorites: boolean;
  onToggleFavorites: () => void;
  statusFilter: MasteryStatus | 'all';
  onStatusFilterChange: (st: MasteryStatus | 'all') => void;
  progressMap: ProgressMap;
  playlists: CustomPlaylist[];
  activePlaylistId: string | null;
  onSelectPlaylist: (id: string | null) => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (id: string) => void;
}

const CATEGORIES: (MezmurCategory | 'ሁሉም')[] = [
  'ሁሉም',
  'ልደት',
  'ምስጋና',
  'እመቤታችን',
  'ግዕዝ',
  'መግቢያ',
];

export function MezmurSidebar({
  mezmurs,
  allMezmurs,
  selectedId,
  onSelectMezmur,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  onlyFavorites,
  onToggleFavorites,
  statusFilter,
  onStatusFilterChange,
  progressMap,
  playlists,
  activePlaylistId,
  onSelectPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
}: MezmurSidebarProps) {
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showPlaylistCreator, setShowPlaylistCreator] = useState(false);

  const stats = computeMasteryStats(allMezmurs, progressMap);

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
    setShowPlaylistCreator(false);
  };

  return (
    <aside
      aria-label="የመዝሙራት ማውጫ"
      className="flex flex-col h-full border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]/55"
    >
      {/* Institutional & Progress Summary */}
      <div className="p-3.5 sm:p-4 border-b border-[var(--border-hairline)] space-y-3">
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>የጥናት ሂደት</span>
          <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
            {stats.mastered + stats.memorized}/{stats.total} · {stats.completionPercent}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
          <div
            className="h-full bg-[#0F4A2B] dark:bg-[#D4A843] transition-all duration-300"
            style={{ width: `${stats.completionPercent}%` }}
          />
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <label htmlFor="mezmur-search-input" className="sr-only">
            መዝሙር ወይም ገጽ ፈልግ
          </label>
          <input
            id="mezmur-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="በርዕስ፣ በግጥም ወይም በቁጥር ፈልግ..."
            className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        {/* Category Segmented Controls */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-2 py-1.5 min-h-[34px] text-[11px] rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-[#5B0E1E] text-[#FBF5E8] font-medium'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Quick Filter Row */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={onToggleFavorites}
            aria-pressed={onlyFavorites}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              onlyFavorites
                ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)]/15 text-[var(--text-primary)] font-medium'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current text-[var(--accent-gold)]' : ''}`} aria-hidden="true" />
            <span>ተወዳጆች ({stats.favorites})</span>
          </button>

          <label htmlFor="status-filter-select" className="sr-only">
            የጥናት ደረጃ ማጣሪያ
          </label>
          <select
            id="status-filter-select"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as MasteryStatus | 'all')}
            className="px-2 py-1.5 min-h-[36px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--accent-gold)]"
          >
            <option value="all">ሁሉም ደረጃ</option>
            <option value="unstarted">ያልተጀመሩ</option>
            <option value="practicing">በልምምድ ላይ</option>
            <option value="memorized">በቃል የተያዙ</option>
            <option value="mastered">የተጠናቀቁ</option>
          </select>
        </div>

        {/* Custom Playlists Switcher */}
        <div className="pt-1 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>የልምምድ ዝርዝሮች</span>
            <button
              type="button"
              onClick={() => setShowPlaylistCreator((v) => !v)}
              className="inline-flex items-center gap-1 text-[var(--accent-burgundy)] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>አዲስ ዝርዝር</span>
            </button>
          </div>

          {showPlaylistCreator && (
            <form onSubmit={handleCreatePlaylist} className="flex gap-1.5">
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="የዝርዝር ስም..."
                className="flex-1 px-2.5 py-1 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 text-xs rounded bg-[#0F4A2B] text-white font-medium cursor-pointer"
              >
                ፍጠር
              </button>
            </form>
          )}

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectPlaylist(null)}
              className={`px-2 py-1 text-xs rounded border cursor-pointer whitespace-nowrap ${
                activePlaylistId === null
                  ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              ሁሉም (33)
            </button>
            {playlists.map((pl) => (
              <div key={pl.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onSelectPlaylist(pl.id)}
                  className={`px-2 py-1 text-xs rounded border cursor-pointer whitespace-nowrap ${
                    activePlaylistId === pl.id
                      ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {pl.name} ({pl.mezmurIds.length})
                </button>
                {pl.id !== 'tahsas-28' && (
                  <button
                    type="button"
                    aria-label={`Delete playlist ${pl.name}`}
                    onClick={() => onDeletePlaylist(pl.id)}
                    className="ml-0.5 p-1 text-[var(--text-secondary)] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mezmur List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)] pb-16 lg:pb-0">
        {mezmurs.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            <BookOpen className="w-6 h-6 mx-auto text-[var(--text-secondary)]" aria-hidden="true" />
            <p className="text-sm font-medium text-[var(--text-primary)]">ምንም መዝሙር አልተገኘም</p>
            <p className="text-xs text-[var(--text-secondary)]">
              የፍለጋ ቃሉን ወይም ማጣሪያውን አስተካክለው እንደገና ይሞክሩ።
            </p>
          </div>
        ) : (
          mezmurs.map((m) => {
            const isSelected = m.id === selectedId;
            const prog = progressMap[m.id];
            const status = prog?.status ?? 'unstarted';
            const isDone = status === 'mastered' || status === 'memorized';

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMezmur(m.id)}
                className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--bg-elevated)] border-r-2 border-r-[#C49332]'
                    : 'hover:bg-[var(--bg-elevated)]/60'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-numeral shrink-0 mt-0.5 border ${
                    isSelected
                      ? 'bg-[#5B0E1E] text-[#F6D57A] border-[#C49332]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                  }`}
                >
                  {m.number === 0 ? '★' : m.number}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm truncate ${
                        isSelected
                          ? 'font-semibold text-[var(--accent-burgundy)]'
                          : 'font-medium text-[var(--text-primary)]'
                      }`}
                    >
                      {m.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {prog?.favorite && (
                        <Star className="w-3.5 h-3.5 fill-current text-[#C49332]" aria-label="ተወዳጅ" />
                      )}
                      {isDone && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#124D2E] dark:text-emerald-400" aria-label="የተጠና" />
                      )}
                    </div>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <span>{m.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">ገጽ {m.page}</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.kignit}</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
