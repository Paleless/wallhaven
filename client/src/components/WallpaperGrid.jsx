import { useState } from 'react'
import { useStore, useFilteredFavorites } from '../store/useStore'
import WallpaperCard from './WallpaperCard'
import MobileFilterBar from './MobileFilterBar'

export default function WallpaperGrid({ onOpenDetail }) {
  const filtered = useFilteredFavorites()
  const { loading, selectedIds } = useStore()
  const [showFilter, setShowFilter] = useState(false)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">⏳</div>
          <p className="text-slate-400">加载中...</p>
        </div>
      </div>
    )
  }

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-6xl mb-4">📭</div>
      <p className="text-slate-300 text-lg mb-2">还没有收藏的壁纸</p>
      <p className="text-slate-500 text-sm">点击右上角"导入"按钮开始吧</p>
    </div>
    )
  }

  return (
    <div>
      <MobileFilterBar show={showFilter} onToggle={() => setShowFilter(s => !s)} />

      <div className="mb-3 sm:mb-4 text-sm text-slate-400">
        共 {filtered.length} 张
        {selectedIds.size > 0 && ` · 已选 ${selectedIds.size} 张`}
      </div>

      <div className="masonry-grid">
        {filtered.map(wp => (
          <div key={wp.id} className="masonry-item">
            <WallpaperCard wallpaper={wp} onOpenDetail={onOpenDetail} />
          </div>
        ))}
      </div>
    </div>
  )
}
