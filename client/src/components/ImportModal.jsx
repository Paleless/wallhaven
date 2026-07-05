import { useState, useEffect } from 'react'
import { api } from '../api'
import { useStore } from '../store/useStore'

export default function ImportModal({ onClose }) {
  const { refreshAll } = useStore()
  const [step, setStep] = useState('form')
  const [apiKey, setApiKey] = useState('')
  const [username, setUsername] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [userInfo, setUserInfo] = useState(null)
  const [collections, setCollections] = useState([])
  const [selectedCollection, setSelectedCollection] = useState(null)
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)
  const [importProgress, setImportProgress] = useState({ page: 0, totalPages: 0, imported: 0, total: 0 })

  useEffect(() => {
    api.getSettings().then(s => {
      if (s.username) setUsername(s.username)
      if (s.apiKey) setApiKey(s.apiKey)
    })
  }, [])

  const handleVerify = async (e) => {
    e.preventDefault()
    if (!apiKey.trim() || !username.trim()) return
    setVerifying(true)
    setError('')
    try {
      const result = await api.verifyApiKey(username.trim(), apiKey.trim())
      if (!result.valid) {
        throw new Error(result.error || '验证失败')
      }
      setUserInfo({ username: result.username })
      setCollections(result.collections || [])
      if (result.collections?.length > 0) {
        setSelectedCollection(result.collections[0])
      }
      await api.updateSettings({ username: username.trim(), apiKey: apiKey.trim() })
      setStep('select')
    } catch (err) {
      setError(err.message || '验证失败，请检查 API Key 和用户名')
    } finally {
      setVerifying(false)
    }
  }

  const handleImport = async () => {
    if (!selectedCollection) return
    setImporting(true)
    setImportProgress({ page: 0, totalPages: 0, imported: 0, total: 0 })

    try {
      const onProgress = (page, totalPages, count) => {
        setImportProgress({ page, totalPages, imported: count, total: totalPages * 24 })
      }

      const wallpapers = await api.getAllCollectionItems(
        username,
        selectedCollection.id,
        apiKey,
        onProgress
      )

      setImportProgress(prev => ({ ...prev, imported: wallpapers.length, total: wallpapers.length }))

      const result = await api.addFavoritesBatch(wallpapers)

      setImportProgress(prev => ({
        ...prev,
        added: result.addedCount,
        skipped: result.skippedCount,
        done: true,
      }))

      await refreshAll()

      setTimeout(() => {
        onClose()
      }, 1500)
    } catch (err) {
      setError(err.message || '导入失败')
      setImporting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-lg font-bold text-white">导入收藏</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-5">
          {step === 'form' && (
            <div className="space-y-4">
              <form onSubmit={handleVerify} className="space-y-4">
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
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-300 mb-2">
                    API Key
                  </label>
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="输入你的 Wallhaven API Key..."
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 font-mono text-sm"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    在 wallhaven.cc → Settings → API Key 中获取
                  </p>
                </div>

                {error && (
                  <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={verifying || !apiKey.trim() || !username.trim()}
                  className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
                >
                  {verifying ? '验证中...' : '验证并获取收藏夹'}
                </button>
              </form>
            </div>
          )}

          {step === 'select' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg">
                <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold">
                  {userInfo?.username?.[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="text-white font-medium">{userInfo?.username}</div>
                  <div className="text-slate-400 text-sm">
                    {collections.length} 个收藏夹
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">选择收藏夹</label>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {collections.map(col => (
                    <button
                      key={col.id}
                      onClick={() => setSelectedCollection(col)}
                      className={`w-full p-3 rounded-lg text-left transition ${
                        selectedCollection?.id === col.id
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-900/50 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{col.label}</span>
                        <span className={`text-sm ${
                          selectedCollection?.id === col.id ? 'text-primary-100' : 'text-slate-500'
                        }`}>
                          {col.count} 张
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">
                  {error}
                </div>
              )}

              {importing ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm text-slate-300">
                    <span>导入中...</span>
                    <span>
                      {importProgress.page} / {importProgress.totalPages} 页
                      {importProgress.done && ' ✓'}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-500 transition-all duration-300"
                      style={{
                        width: importProgress.totalPages
                          ? `${(importProgress.page / importProgress.totalPages) * 100}%`
                          : '0%'
                      }}
                    />
                  </div>
                  {importProgress.done && (
                    <div className="text-sm text-green-400">
                      导入完成！新增 {importProgress.added} 张，跳过 {importProgress.skipped} 张
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => setStep('form')}
                    className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition"
                  >
                    返回
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={!selectedCollection}
                    className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
                  >
                    开始导入
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
