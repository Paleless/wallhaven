import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { api } from '../api'

export default function StatsPanel() {
  const { stats, tags, loading } = useStore()
  const [randomWallpaper, setRandomWallpaper] = useState(null)
  const [loadingRandom, setLoadingRandom] = useState(false)

  const formatSize = (bytes) => {
    if (!bytes) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB']
    let i = 0
    while (bytes >= 1024 && i < units.length - 1) {
      bytes /= 1024
      i++
    }
    return `${bytes.toFixed(1)} ${units[i]}`
  }

  const handleRandom = async () => {
    setLoadingRandom(true)
    try {
      const wp = await api.getRandom()
      setRandomWallpaper(wp)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingRandom(false)
    }
  }

  useEffect(() => {
    handleRandom()
  }, [])

  const maxCategory = stats?.categories?.[0]

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <StatCard icon="🖼️" label="收藏总数" value={stats?.total || 0} />
        <StatCard icon="👁️" label="总浏览量" value={stats?.totalViews?.toLocaleString() || 0} />
        <StatCard icon="💾" label="总大小" value={formatSize(stats?.totalSize || 0)} />
        <StatCard icon="🏷️" label="标签数" value={tags?.length || 0} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-slate-800 rounded-xl p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white mb-4">📂 分类分布</h3>
          {stats?.categories?.length > 0 ? (
            <div className="space-y-3">
              {stats.categories.map(cat => (
                <div key={cat.name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-300">{cat.name}</span>
                    <span className="text-slate-400">{cat.count} 张</span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div
                      className="bg-primary-500 h-full rounded-full transition-all"
                      style={{ width: `${(cat.count / stats.total) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-slate-500 text-sm">暂无数据</div>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white mb-4">📐 分辨率 Top 10</h3>
          {stats?.topResolutions?.length > 0 ? (
            <div className="space-y-2">
              {stats.topResolutions.map(res => (
                <div key={res.name} className="flex justify-between items-center text-sm">
                  <span className="text-slate-300">{res.name}</span>
                  <span className="text-slate-400">{res.count} 张</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-slate-500 text-sm">暂无数据</div>
          )}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl p-4 sm:p-6">
        <h3 className="text-lg font-semibold text-white mb-4">🏷️ 热门标签 Top 20</h3>
        {tags?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.slice(0, 20).map(tag => (
              <span
                key={tag.name}
                className="px-3 py-1.5 bg-slate-700 text-slate-300 rounded-full text-sm"
                style={{
                  fontSize: `${Math.min(16, 12 + tag.count * 0.1)}px`,
                }}
              >
                {tag.name}
                <span className="ml-1 text-slate-500 text-xs">{tag.count}</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="text-slate-500 text-sm">暂无标签</div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">🎲 随机一张</h3>
          <button
            onClick={handleRandom}
            disabled={loadingRandom}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-lg text-sm transition"
          >
            {loadingRandom ? '抽取中...' : '换一张'}
          </button>
        </div>
        {randomWallpaper ? (
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="sm:w-48 shrink-0">
              {randomWallpaper.fullImage || randomWallpaper.thumb ? (
                <img
                  src={randomWallpaper.fullImage || randomWallpaper.thumb}
                  alt=""
                  className="w-full rounded-lg"
                />
              ) : (
                <div className="w-full aspect-video bg-slate-700 rounded-lg flex items-center justify-center">
                  暂无图片
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2 text-sm">
              <div className="text-white font-medium">#{randomWallpaper.id}</div>
              {randomWallpaper.category && (
                <div className="text-slate-400">分类: {randomWallpaper.category}</div>
              )}
              {randomWallpaper.width && randomWallpaper.height && (
                <div className="text-slate-400">
                  分辨率: {randomWallpaper.width} × {randomWallpaper.height}
                </div>
              )}
              {randomWallpaper.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-2">
                  {randomWallpaper.tags.slice(0, 8).map(tag => (
                    <span key={tag.id || tag.name || tag.text || tag} className="px-2 py-0.5 bg-slate-700 text-slate-400 rounded text-xs">
                      {tag.name || tag.text || tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-slate-500 text-sm">暂无收藏</div>
        )}
      </div>

      {stats?.meta?.lastImport && (
        <div className="text-center text-sm text-slate-500">
          上次导入: {new Date(stats.meta.lastImport).toLocaleString()}
          {stats.meta.wallhavenUser && ` · 用户: ${stats.meta.wallhavenUser}`}
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-slate-800 rounded-xl p-4 text-center">
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-xl sm:text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
    </div>
  )
}
