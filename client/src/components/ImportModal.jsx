import { useState, useEffect } from 'react'
import { api } from '../api'
import { useStore } from '../store/useStore'

export default function ImportModal({ onClose }) {
  const { refreshAll } = useStore()
  const [step, setStep] = useState('form')
  const [username, setUsername] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [useApi, setUseApi] = useState(true)
  const [checking, setChecking] = useState(false)
  const [collections, setCollections] = useState([])
  const [selectedCollection, setSelectedCollection] = useState(null)
  const [error, setError] = useState('')
  const [jobId, setJobId] = useState(null)
  const [jobStatus, setJobStatus] = useState(null)

  const handleCheck = async (e) => {
    e.preventDefault()
    if (!username.trim()) return
    setChecking(true)
    setError('')
    setCollections([])

    try {
      if (useApi && apiKey.trim()) {
        const result = await api.checkCollections(username.trim(), apiKey.trim())
        setCollections(result.collections || [])
        if (result.collections?.length > 0) {
          setSelectedCollection(result.collections[0])
        }
        setStep('select')
      } else {
        await api.checkUser(username.trim())
        setStep('confirm')
      }
    } catch (err) {
      setError(err.message || '用户不存在或无法访问')
    } finally {
      setChecking(false)
    }
  }

  const handleStartImport = async () => {
    try {
      const params = {
        username: username.trim(),
        method: useApi && apiKey.trim() ? 'api' : 'crawl',
        apiKey: apiKey.trim() || undefined,
      }
      if (selectedCollection) {
        params.collectionId = selectedCollection.id
      }
      const result = await api.startImport(params)
      setJobId(result.jobId)
      setStep('importing')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    if (step !== 'importing' || !jobId) return
    const interval = setInterval(async () => {
      try {
        const status = await api.getImportStatus(jobId)
        setJobStatus(status)
        if (status.status === 'completed' || status.status === 'failed') {
          clearInterval(interval)
          if (status.status === 'completed') {
            await refreshAll()
            if (apiKey.trim()) {
              await api.updateSettings({ apiKey: apiKey.trim(), username: username.trim() })
            }
          }
        }
      } catch (err) {
        console.error(err)
      }
    }, 1500)
    return () => clearInterval(interval)
  }, [step, jobId])

  const handleKey = (e) => {
    if (e.key === 'Escape') onClose()
  }

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await api.getSettings()
        if (settings.username) setUsername(settings.username)
        if (settings.hasApiKey) {
          setUseApi(true)
        }
      } catch (err) {
        console.error(err)
      }
    }
    loadSettings()
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  const progress = jobStatus?.totalPages
    ? Math.round((jobStatus.currentPage / jobStatus.totalPages) * 100)
    : 0

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-xl max-w-md w-full p-6 animate-slide-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">导入 Wallhaven 收藏</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-lg transition text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {step === 'form' && (
          <form onSubmit={handleCheck} className="space-y-4">
            <div>
              <label className="block text-sm text-slate-300 mb-2">
                Wallhaven 用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="输入用户名..."
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                autoFocus
              />
            </div>

            <label className="flex items-start gap-3 p-3 bg-slate-900 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={useApi}
                onChange={(e) => setUseApi(e.target.checked)}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="text-sm text-white font-medium">使用官方 API（推荐）</div>
                <div className="text-xs text-slate-400 mt-1">
                  更稳定、更快、数据更完整，需要 API Key
                </div>
              </div>
            </label>

            {useApi && (
              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="输入你的 API Key..."
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                />
                <p className="text-xs text-slate-500 mt-2">
                  在 wallhaven.cc 设置页面可找到 API Key
                </p>
              </div>
            )}

            {error && (
              <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={checking || !username.trim()}
              className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
            >
              {checking ? '检查中...' : '下一步'}
            </button>
          </form>
        )}

        {step === 'select' && collections.length > 0 && (
          <div className="space-y-4">
            <div className="text-sm text-slate-400">
              用户 <span className="text-white font-medium">{username}</span> 的收藏夹：
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {collections.map(col => (
                <button
                  key={col.id}
                  onClick={() => setSelectedCollection(col)}
                  className={`w-full p-3 rounded-lg text-left transition ${
                    selectedCollection?.id === col.id
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                  }`}
                >
                  <div className="font-medium">{col.label || col.name}</div>
                  <div className={`text-xs ${selectedCollection?.id === col.id ? 'text-primary-100' : 'text-slate-400'}`}>
                    {col.count || 0} 张壁纸
                  </div>
                </button>
              ))}
            </div>

            {error && (
              <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => { setStep('form'); setSelectedCollection(null) }}
                className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition"
              >
                返回
              </button>
              <button
                onClick={handleStartImport}
                disabled={!selectedCollection}
                className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
              >
                开始导入
              </button>
            </div>
          </div>
        )}

        {step === 'confirm' && (
          <div className="space-y-4">
            <div className="bg-slate-900 rounded-lg p-4">
              <div className="text-white font-medium mb-2">
                用户: {username}
              </div>
              <div className="text-sm text-slate-400">
                将使用爬虫方式导入（无 API Key）
              </div>
            </div>

            <div className="text-sm text-yellow-400/90 bg-yellow-900/20 p-3 rounded-lg">
              ⚠️ 爬虫方式可能不稳定，数据也不够完整。建议使用 API Key 方式。
            </div>

            {error && (
              <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStep('form')}
                className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition"
              >
                返回
              </button>
              <button
                onClick={handleStartImport}
                className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition"
              >
                开始导入
              </button>
            </div>
          </div>
        )}

        {step === 'importing' && jobStatus && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-4xl mb-3">
                {jobStatus.status === 'completed' ? '✅' : jobStatus.status === 'failed' ? '❌' : '⏳'}
              </div>
              <div className="text-white font-medium">
                {jobStatus.status === 'running' && '正在导入...'}
                {jobStatus.status === 'completed' && '导入完成！'}
                {jobStatus.status === 'failed' && '导入失败'}
              </div>
            </div>

            {jobStatus.status === 'running' && (
              <>
                <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-primary-500 h-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="text-sm text-slate-400 text-center">
                  {jobStatus.totalPages > 0 && `第 ${jobStatus.currentPage} / ${jobStatus.totalPages} 页`}
                  {jobStatus.imported > 0 && ` · 已处理 ${jobStatus.imported} 张`}
                </div>
              </>
            )}

            {jobStatus.status === 'completed' && (
              <div className="bg-green-900/30 rounded-lg p-4 text-center">
                <div className="text-green-400">
                  成功导入 {jobStatus.imported} 张
                  {jobStatus.skipped > 0 && `，跳过 ${jobStatus.skipped} 张已存在`}
                </div>
              </div>
            )}

            {jobStatus.status === 'failed' && (
              <div className="bg-red-900/30 rounded-lg p-4 text-center text-red-400">
                {jobStatus.error}
              </div>
            )}

            {(jobStatus.status === 'completed' || jobStatus.status === 'failed') && (
              <button
                onClick={onClose}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition"
              >
                完成
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
