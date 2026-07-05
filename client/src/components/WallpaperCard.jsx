import { useState } from 'react'
import { useStore } from '../store/useStore'

export default function WallpaperCard({ wallpaper, onOpenDetail }) {
  const { selectedIds, toggleSelect, removeFavorite } = useStore()
  const [loaded, setLoaded] = useState(false)
  const [showActions, setShowActions] = useState(false)

  const isSelected = selectedIds.has(wallpaper.id)
  const ratio = wallpaper.width && wallpaper.height
    ? (wallpaper.height / wallpaper.width)
    : 1

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!confirm('确定要删除这张壁纸吗？')) return
    await removeFavorite(wallpaper.id)
  }

  const handleCardClick = () => {
    toggleSelect(wallpaper.id)
  }

  const handleDoubleClick = (e) => {
    e.stopPropagation()
    if (onOpenDetail) onOpenDetail(wallpaper.id)
  }

  return (
    <div
      className={`relative group cursor-pointer rounded-lg overflow-hidden transition-all duration-200 ${
        isSelected ? 'ring-2 ring-primary-500' : ''
      }`}
      onClick={handleCardClick}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div
        className="w-full bg-slate-800 relative"
        style={{ paddingBottom: `${ratio * 100}%` }}
      >
        {wallpaper.thumb && (
          <img
            src={wallpaper.thumb}
            alt=""
            loading="lazy"
            onLoad={() => setLoaded(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        {isSelected && (
          <div className="absolute top-2 left-2 w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center text-white text-sm">
            ✓
          </div>
        )}

        {showActions && (
          <div className="absolute top-2 right-2 flex gap-1 animate-fade-in">
            <button
              onClick={(e) => {
                e.stopPropagation()
                if (onOpenDetail) onOpenDetail(wallpaper.id)
              }}
              className="p-1.5 bg-slate-800/90 hover:bg-slate-700 text-white rounded text-sm"
              title="查看详情"
            >
              🔍
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 bg-red-600/90 hover:bg-red-600 text-white rounded text-sm"
              title="删除"
            >
              🗑️
            </button>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-2 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex justify-between items-center">
            <span className="truncate">#{wallpaper.id}</span>
            <span>{wallpaper.width}×{wallpaper.height}</span>
          </div>
          {wallpaper.tags && wallpaper.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {wallpaper.tags.slice(0, 3).map(tag => (
                <span key={tag.id || tag.name || tag.text || tag} className="px-1.5 py-0.5 bg-white/20 rounded text-[10px]">
                  {tag.name || tag.text || tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
