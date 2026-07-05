import { useState, useMemo } from 'react'
import { useStore, useFilteredFavorites } from '../store/useStore'

export default function Sidebar() {
  const { tags, filters, setFilters, stats } = useStore()
  const [expanded, setExpanded] = useState({ tags: true, category: true, sort: true })
  const filtered = useFilteredFavorites()

  const categories = useMemo(() => {
    if (!stats?.categories) return []
    return stats.categories
  }, [stats])

  const sortOptions = [
    { value: 'addedAt', label: '收藏时间' },
    { value: 'width', label: '宽度' },
    { value: 'height', label: '高度' },
    { value: 'views', label: '浏览量' },
  ]

  const toggleTag = (tagName) => {
    const current = filters.tags || []
    const newTags = current.includes(tagName)
      ? current.filter(t => t !== tagName)
      : [...current, tagName]
    setFilters({ tags: newTags })
  }

  const clearTags = () => setFilters({ tags: [] })

  const Section = ({ title, count, isExpanded, onToggle, children }) => (
    <div className="border-b border-slate-700 pb-4">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-2 text-sm font-semibold text-slate-200"
      >
        <span>{title} {count !== undefined && <span className="text-slate-500">({count})</span>}</span>
        <span className="text-slate-500">{isExpanded ? '−' : '+'}</span>
      </button>
      {isExpanded && children}
    </div>
  )

  return (
    <aside className="hidden sm:block w-64 shrink-0 h-[calc(100vh-3.5rem)] sticky top-14 overflow-y-auto border-r border-slate-700 bg-slate-800/50 p-4">
      <div className="mb-4">
        <input
          type="text"
          placeholder="🔍 搜索标签、ID..."
          value={filters.search}
          onChange={(e) => setFilters({ search: e.target.value })}
          className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
        />
      </div>

      <div className="text-xs text-slate-400 mb-4">
        显示 {filtered.length} / {stats?.total || 0} 张
      </div>

      <Section
        title="🏷️ 标签"
        count={filters.tags?.length || 0}
        isExpanded={expanded.tags}
        onToggle={() => setExpanded(e => ({ ...e, tags: !e.tags }))}
      >
        {filters.tags?.length > 0 && (
          <button
            onClick={clearTags}
            className="text-xs text-primary-400 hover:text-primary-300 mb-2"
          >
            清除全部
          </button>
        )}
        <div className="flex flex-wrap gap-1.5 max-h-64 overflow-y-auto tag-scroll">
          {tags.slice(0, 50).map(tag => (
            <button
              key={tag.name}
              onClick={() => toggleTag(tag.name)}
              className={`px-2 py-1 text-xs rounded-full transition ${
                filters.tags?.includes(tag.name)
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
              title={`${tag.count} 张`}
            >
              {tag.name}
              <span className="ml-1 opacity-60">{tag.count}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="📂 分类"
        isExpanded={expanded.category}
        onToggle={() => setExpanded(e => ({ ...e, category: !e.category }))}
      >
        <div className="space-y-1">
          <button
            onClick={() => setFilters({ category: '' })}
            className={`w-full text-left px-3 py-1.5 rounded text-sm transition ${
              !filters.category
                ? 'bg-primary-600 text-white'
                : 'text-slate-300 hover:bg-slate-700'
            }`}
          >
            全部分类
          </button>
          {categories.map(cat => (
            <button
              key={cat.name}
              onClick={() => setFilters({ category: cat.name })}
              className={`w-full text-left px-3 py-1.5 rounded text-sm transition flex justify-between items-center ${
                filters.category === cat.name
                  ? 'bg-primary-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs opacity-60">{cat.count}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="📶 排序"
        isExpanded={expanded.sort}
        onToggle={() => setExpanded(e => ({ ...e, sort: !e.sort }))}
      >
        <div className="space-y-1">
          {sortOptions.map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilters({ sortBy: opt.value })}
              className={`w-full text-left px-3 py-1.5 rounded text-sm transition ${
                filters.sortBy === opt.value
                  ? 'bg-primary-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <div className="flex gap-1 mt-2">
            <button
              onClick={() => setFilters({ sortOrder: 'desc' })}
              className={`flex-1 px-2 py-1 rounded text-xs transition ${
                filters.sortOrder === 'desc'
                  ? 'bg-slate-600 text-white'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              ↓ 降序
            </button>
            <button
              onClick={() => setFilters({ sortOrder: 'asc' })}
              className={`flex-1 px-2 py-1 rounded text-xs transition ${
                filters.sortOrder === 'asc'
                  ? 'bg-slate-600 text-white'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              ↑ 升序
            </button>
          </div>
        </div>
      </Section>
    </aside>
  )
}
