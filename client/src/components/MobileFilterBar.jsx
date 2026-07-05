import { useState } from 'react'
import { useStore } from '../store/useStore'

export default function MobileFilterBar({ show, onToggle }) {
  const { tags, filters, setFilters, stats } = useStore()
  const [activePanel, setActivePanel] = useState(null)

  const toggleTag = (tagName) => {
    const current = filters.tags || []
    const newTags = current.includes(tagName)
      ? current.filter(t => t !== tagName)
      : [...current, tagName]
    setFilters({ tags: newTags })
  }

  const Panel = ({ title, children }) => (
    <div className="border-t border-slate-700 p-3">
      <div className="text-sm font-medium text-slate-300 mb-2">{title}</div>
      {children}
    </div>
  )

  return (
    <div className="sm:hidden">
      <div className="flex gap-2 mb-3 overflow-x-auto tag-scroll pb-1">
        <button
          onClick={onToggle}
          className="shrink-0 px-3 py-1.5 bg-slate-800 border border-slate-600 rounded-full text-sm text-slate-300"
        >
          🔍 筛选 {filters.tags?.length > 0 && `(${filters.tags.length})`}
        </button>
        <input
          type="text"
          placeholder="搜索..."
          value={filters.search}
          onChange={(e) => setFilters({ search: e.target.value })}
          className="shrink-0 px-3 py-1.5 bg-slate-800 border border-slate-600 rounded-full text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 w-32"
        />
      </div>

      {show && (
        <div className="bg-slate-800 rounded-lg border border-slate-700 mb-4 animate-slide-up">
          <div className="flex border-b border-slate-700">
            <button
              onClick={() => setActivePanel(activePanel === 'tags' ? null : 'tags')}
              className={`flex-1 py-2 text-sm ${activePanel === 'tags' ? 'text-primary-400 border-b-2 border-primary-500' : 'text-slate-400'}`}
            >
              标签
            </button>
            <button
              onClick={() => setActivePanel(activePanel === 'category' ? null : 'category')}
              className={`flex-1 py-2 text-sm ${activePanel === 'category' ? 'text-primary-400 border-b-2 border-primary-500' : 'text-slate-400'}`}
            >
              分类
            </button>
            <button
              onClick={() => setActivePanel(activePanel === 'sort' ? null : 'sort')}
              className={`flex-1 py-2 text-sm ${activePanel === 'sort' ? 'text-primary-400 border-b-2 border-primary-500' : 'text-slate-400'}`}
            >
              排序
            </button>
          </div>

          {activePanel === 'tags' && (
            <Panel title="标签筛选">
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                {tags.slice(0, 30).map(tag => (
                  <button
                    key={tag.name}
                    onClick={() => toggleTag(tag.name)}
                    className={`px-2 py-1 text-xs rounded-full transition ${
                      filters.tags?.includes(tag.name)
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {tag.name} ({tag.count})
                  </button>
                ))}
              </div>
            </Panel>
          )}

          {activePanel === 'category' && (
            <Panel title="分类筛选">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilters({ category: '' })}
                  className={`px-3 py-1.5 rounded text-sm ${
                    !filters.category ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  全部
                </button>
                {stats?.categories?.map(cat => (
                  <button
                    key={cat.name}
                    onClick={() => setFilters({ category: cat.name })}
                    className={`px-3 py-1.5 rounded text-sm ${
                      filters.category === cat.name ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {cat.name} ({cat.count})
                  </button>
                ))}
              </div>
            </Panel>
          )}

          {activePanel === 'sort' && (
            <Panel title="排序方式">
              <div className="flex flex-wrap gap-2">
                {['addedAt', 'width', 'height', 'views'].map(sort => (
                  <button
                    key={sort}
                    onClick={() => setFilters({ sortBy: sort })}
                    className={`px-3 py-1.5 rounded text-sm ${
                      filters.sortBy === sort ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {sort === 'addedAt' ? '收藏时间' : sort === 'views' ? '浏览量' : sort === 'width' ? '宽度' : '高度'}
                  </button>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}
    </div>
  )
}
