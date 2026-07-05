import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { api } from '../api'

export default function DetailModal({ id, onClose }) {
  const { favorites, addCustomTag, removeCustomTag } = useStore()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [newTag, setNewTag] = useState('')

  const localFav = favorites.find(f => f.id === id)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        if (localFav?.fullImage || localFav?.path) {
          setDetail(localFav)
        } else {
          const settings = await api.getSettings()
          const data = await api.getWallpaperDetails(id, settings.apiKey || null)
          setDetail(data)
        }
      } catch (err) {
        console.error(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [id])

  const handleAddTag = async (e) => {
    e.preventDefault()
    if (!newTag.trim()) return
    await addCustomTag(id, newTag.trim())
    setNewTag('')
    const updated = useStore.getState().favorites.find(f => f.id === id)
    if (updated) setDetail(updated)
  }

  const handleRemoveTag = async (tag) => {
    await removeCustomTag(id, tag)
    const updated = useStore.getState().favorites.find(f => f.id === id)
    if (updated) setDetail(updated)
  }

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const allTags = [
    ...(detail?.tags?.map(t => t.name || t.text || t) || []),
    ...(detail?.customTags || []),
  ]

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-xl max-w-4xl w-full max-h-[95vh] overflow-hidden flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-white">#{id}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-lg transition text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center py-20">
            <div className="text-slate-400">加载中...</div>
          </div>
        ) : detail ? (
          <div className="flex-1 overflow-y-auto">
            <div className="bg-slate-900 flex items-center justify-center">
              {detail.fullImage && (
                <img
                  src={detail.fullImage}
                  alt=""
                  className="max-w-full max-h-[60vh] object-contain"
                />
              )}
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap gap-4 text-sm">
                {detail.category && (
                  <div>
                    <span className="text-slate-400">分类</span>
                    <div className="text-white font-medium">{detail.category}</div>
                  </div>
                )}
                {detail.width && detail.height && (
                  <div>
                    <span className="text-slate-400">分辨率</span>
                    <div className="text-white font-medium">{detail.width} × {detail.height}</div>
                  </div>
                )}
                {detail.size && (
                  <div>
                    <span className="text-slate-400">大小</span>
                    <div className="text-white font-medium">{detail.size}</div>
                  </div>
                )}
                {detail.views !== undefined && (
                  <div>
                    <span className="text-slate-400">浏览量</span>
                    <div className="text-white font-medium">{detail.views.toLocaleString()}</div>
                  </div>
                )}
              </div>

              {detail.colors?.length > 0 && (
                <div>
                  <span className="text-slate-400 text-sm">主色调</span>
                  <div className="flex gap-2 mt-2">
                    {detail.colors.map((color, i) => (
                      <div
                        key={i}
                        className="w-8 h-8 rounded-lg border border-slate-600"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 text-sm">标签 ({allTags.length})</span>
                </div>

                <form onSubmit={handleAddTag} className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="添加自定义标签..."
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm transition"
                  >
                    添加
                  </button>
                </form>

                <div className="flex flex-wrap gap-1.5">
                  {detail.tags?.map(tag => (
                    <span
                      key={tag.id || tag.name || tag}
                      className="px-2 py-1 bg-slate-700 text-slate-300 rounded-full text-xs"
                    >
                      {tag.name || tag.text || tag}
                    </span>
                  ))}
                  {detail.customTags?.map(tag => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-primary-600/30 text-primary-300 rounded-full text-xs flex items-center gap-1"
                    >
                      {tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="hover:text-white"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <a
                  href={`https://wallhaven.cc/wallpaper/${id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm text-center transition"
                >
                  🔗 在 Wallhaven 查看
                </a>
                {detail.fullImage && (
                  <a
                    href={detail.fullImage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm text-center transition"
                  >
                    ⬇️ 下载原图
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
