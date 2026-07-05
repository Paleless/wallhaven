import { useState, useEffect } from 'react'
import { api } from '../api'

export default function SettingsModal({ onClose }) {
  const [apiKey, setApiKey] = useState('')
  const [hasApiKey, setHasApiKey] = useState(false)
  const [username, setUsername] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const settings = await api.getSettings()
        setUsername(settings.username || '')
        setHasApiKey(settings.hasApiKey || false)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!apiKey.trim()) return
    setSaving(true)
    setMessage('')
    try {
      const verify = await api.verifyApiKey(apiKey.trim())
      await api.updateSettings({
        apiKey: apiKey.trim(),
        username: verify.username,
      })
      setMessage('保存成功！')
      setTimeout(() => onClose(), 800)
    } catch (err) {
      setMessage('保存失败：' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleClearApiKey = async () => {
    if (!confirm('确定要清除 API Key 吗？')) return
    try {
      await api.updateSettings({ apiKey: '', username: '' })
      setApiKey('')
      setHasApiKey(false)
      setUsername('')
      setMessage('API Key 已清除')
    } catch (err) {
      setMessage('操作失败：' + err.message)
    }
  }

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  if (loading) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-xl max-w-md w-full p-6 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">⚙️ API 设置</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-lg transition text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {username && (
            <div className="bg-slate-900 rounded-lg p-3">
              <div className="text-xs text-slate-400">当前用户</div>
              <div className="text-white font-medium">{username}</div>
            </div>
          )}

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

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              用户名 <span className="text-slate-500 text-xs">（保存时自动填充）</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="你的用户名..."
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
            />
          </div>

          {message && (
            <div className={`text-sm p-3 rounded-lg ${
              message.includes('成功') ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'
            }`}>
              {message}
            </div>
          )}

          <div className="flex gap-3 pt-2">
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
                disabled={saving || !apiKey.trim()}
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
