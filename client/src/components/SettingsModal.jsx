import { useState, useEffect } from 'react'
import { api } from '../api'
import { useStore } from '../store/useStore'

export default function SettingsModal({ onClose }) {
  const { refreshAll } = useStore()
  const [username, setUsername] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [hasApiKey, setHasApiKey] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.getSettings().then(s => {
      setUsername(s.username || '')
      setHasApiKey(s.hasApiKey)
      if (s.apiKey) setApiKey(s.apiKey)
    })
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!apiKey.trim() || !username.trim()) return
    setSaving(true)
    setMessage('')
    try {
      const result = await api.verifyApiKey(username.trim(), apiKey.trim())
      if (!result.valid) {
        throw new Error(result.error || '验证失败')
      }
      await api.updateSettings({
        apiKey: apiKey.trim(),
        username: username.trim(),
      })
      setHasApiKey(true)
      setMessage('保存成功！')
      setTimeout(() => onClose(), 800)
    } catch (err) {
      setMessage('保存失败：' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleClearApiKey = () => {
    setApiKey('')
    setHasApiKey(false)
    api.updateSettings({ apiKey: '' })
  }

  const handleClearAll = () => {
    if (confirm('确定要清除所有收藏数据吗？此操作不可恢复！')) {
      localStorage.removeItem('wh_favorites')
      localStorage.removeItem('wh_meta')
      refreshAll()
      setMessage('数据已清除')
    }
  }

  const handleExport = () => {
    api.exportData()
  }

  const handleImportFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        await api.importJson(data)
        setMessage('导入成功！')
        refreshAll()
        setTimeout(() => onClose(), 1000)
      } catch (err) {
        setMessage('导入失败：' + err.message)
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-lg font-bold text-white">设置</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-5">
          <div>
            <label className="block text-sm text-slate-300 mb-2">
              用户名
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="你的 Wallhaven 用户名..."
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              API Key
              {hasApiKey && <span className="ml-2 text-green-400 text-xs">（已保存）</span>}
            </label>
            {hasApiKey && !apiKey ? (
              <div className="flex gap-2">
                <div className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-slate-400 font-mono text-sm">
                  ••••••••••••••••
                </div>
                <button
                  type="button"
                  onClick={handleClearApiKey}
                  className="px-4 py-2.5 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded-lg text-sm transition"
                >
                  清除
                </button>
              </div>
            ) : (
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="输入你的 API Key..."
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 font-mono text-sm"
              />
            )}
            <p className="text-xs text-slate-500 mt-2">
              在 wallhaven.cc → Settings → API Key 中获取
            </p>
          </div>

          <div className="pt-4 border-t border-slate-700">
            <h3 className="text-sm font-medium text-slate-300 mb-3">数据管理</h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleExport}
                className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition"
              >
                📤 导出 JSON 备份
              </button>
              <label className="block w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm text-center cursor-pointer transition">
                📥 导入 JSON 备份
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleClearAll}
                className="w-full py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-sm transition"
              >
                🗑️ 清除所有数据
              </button>
            </div>
          </div>

          {message && (
            <div className={`text-sm p-3 rounded-lg ${
              message.includes('成功') ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'
            }`}>
              {message}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition"
            >
              取消
            </button>
            {(!hasApiKey || apiKey) && (
              <button
                type="submit"
                disabled={saving || !apiKey.trim() || !username.trim()}
                className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-lg font-medium transition"
              >
                {saving ? '验证中...' : '保存'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
