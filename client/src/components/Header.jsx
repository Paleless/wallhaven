import { useState } from 'react'
import { useStore } from '../store/useStore'
import { api } from '../api'

export default function Header({ activeTab, onTabChange, onImport, onSettings, onToggleSidebar }) {
  const { stats, selectedIds, removeBatch, clearSelection } = useStore()
  const [showMenu, setShowMenu] = useState(false)

  const handleExport = () => {
    api.exportData()
    setShowMenu(false)
  }

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`确定要删除选中的 ${selectedIds.size} 张壁纸吗？`)) return
    await removeBatch(Array.from(selectedIds))
  }

  const tabs = [
    { key: 'gallery', label: '图库', icon: '🖼️' },
    { key: 'stats', label: '统计', icon: '📊' },
  ]

  return (
    <header className="sticky top-0 z-40 bg-slate-800/95 backdrop-blur border-b border-slate-700">
      <div className="flex items-center justify-between px-3 sm:px-6 h-14">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-2 hover:bg-slate-700 rounded-lg transition sm:hidden"
          >
            <span className="text-xl">☰</span>
          </button>
          <h1 className="text-lg sm:text-xl font-bold text-white">
            🖼️ Wallhaven 收藏
          </h1>
          {stats && (
            <span className="hidden sm:inline text-sm text-slate-400">
              共 {stats.total} 张
            </span>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-1">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => onTabChange(tab.key)}
              className={`px-4 py-2 rounded-lg transition text-sm font-medium ${
                activeTab === tab.key
                  ? 'bg-primary-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-sm text-slate-400">
                已选 {selectedIds.size} 张
              </span>
              <button
                onClick={clearSelection}
                className="px-3 py-1.5 text-sm text-slate-400 hover:text-white transition"
              >
                取消
              </button>
              <button
                onClick={handleBatchDelete}
                className="px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                删除
              </button>
            </div>
          )}

          <button
            onClick={onImport}
            className="px-3 sm:px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition text-sm font-medium"
          >
            <span className="sm:hidden">⬇️</span>
            <span className="hidden sm:inline">⬇️ 导入</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 hover:bg-slate-700 rounded-lg transition"
            >
              <span className="text-xl">⚙️</span>
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden animate-fade-in">
                <button
                  onClick={handleExport}
                  className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-700 transition"
                >
                  📤 导出 JSON
                </button>
                <button
                  onClick={() => {
                    const input = document.createElement('input')
                    input.type = 'file'
                    input.accept = '.json'
                    input.onchange = async (e) => {
                      const file = e.target.files[0]
                      if (!file) return
                      const text = await file.text()
                      const data = JSON.parse(text)
                      await api.importJson(data)
                      useStore.getState().refreshAll()
                      setShowMenu(false)
                    }
                    input.click()
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-700 transition"
                >
                  📥 导入 JSON
                </button>
                <button
                  onClick={() => { setShowMenu(false); onSettings() }}
                  className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-700 transition border-t border-slate-700"
                >
                  ⚙️ API 设置
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex sm:hidden border-t border-slate-700">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex-1 py-2.5 text-sm font-medium transition ${
              activeTab === tab.key
                ? 'text-primary-400 border-b-2 border-primary-500'
                : 'text-slate-400'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>
    </header>
  )
}
