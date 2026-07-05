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
  const [showCrawlOption, setShowCrawlOption] = useState(false)
  const [crawlUsername, setCrawlUsername] = useState('')
  const [jobId, setJobId] = useState(null)
  const [jobStatus, setJobStatus] = useState(null)

  const handleVerify = async (e) => {
    e.preventDefault()
    if (!apiKey.trim()) return
    setVerifying(true)
    setError('')
    try {
      const result = await api.verifyApiKey(apiKey.trim())
      setUserInfo({ username: result.username })
      if (!username.trim()) {
        setUsername(result.username)
      }
      setCollections(result.collections || [])
      if (result.collections?.length > 0) {
        setSelectedCollection(result.collections[0])
      }
      setStep('select')
    } catch (err) {
      setError(err.message || 'API Key 验证失败')
    } finally {
      setVerifying(false)
    }
  }

  const handleCrawlCheck = async (e) => {
    e.preventDefault()
    if (!crawlUsername.trim()) return
    setVerifying(true)
    setError('')
    try {
      await api.checkUser(crawlUsername.trim())
      setUserInfo({ username: crawlUsername.trim() })
      setStep('confirmCrawl')
    } catch (err) {
      setError('用户不存在或无法访问收藏页')
    } finally {
      setVerifying(false)
    }
  }

  const handleStartImport = async () => {
    try {
      const params = {
        method: 'api',
        apiKey: apiKey.trim(),
        username: userInfo.username,
        collectionId: selectedCollection?.id,
      }
      const result = await api.startImport(params)
      setJobId(result.jobId)
      setStep('importing')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleStartCrawlImport = async () => {
    try {
      const result = await api.startImport({
        method: 'crawl',
        username: userInfo.username,
      })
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
              await api.updateSettings({
                apiKey: apiKey.trim(),
                username: userInfo?.username || '',
              })
            }
          }
        }
      } catch (err) {
        console.error(err)
      }
    }, 1500)
    return () => clearInterval(interval)
  }, [step, jobId])

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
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
          <div className="space-y-4">
            <form onSubmit={handleVerify} className="space-y-4">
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
                  autoFocus
                />
                <p className="text-xs text-slate-500 mt-2">
                  在 wallhaven.cc → Settings → API Key 中获取
                </p>
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  用户名 <span className="text-slate-500 text-xs">（可选，验证后自动填充）</span>
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="你的用户名..."
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                />
              </div>

              {error && (
                <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={verifying || !apiKey.trim()}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
              >
                {verifying ? '验证中...' : '验证并获取收藏夹'}
              </button>
            </form>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-700"></div>
              </div>
              <div className="relative flex justify-center">
                <button
                  onClick={() => setShowCrawlOption(!showCrawlOption)}
                  className="px-3 text-xs text-slate-500 bg-slate-800 hover:text-slate-400"
                >
                  {showCrawlOption ? '收起' : '没有 API Key？用爬虫方式'}
                </button>
              </div>
            </div>

            {showCrawlOption && (
              <form onSubmit={handleCrawlCheck} className="space-y-4 pt-2">
                <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-3">
                  <p className="text-xs text-yellow-400">
                    ⚠️ 爬虫方式不稳定，数据不完整，建议使用 API Key
                  </p>
                </div>
                <div>
                  <label className="block text-sm text-slate-300 mb-2">
                    Wallhaven 用户名
                  </label>
                  <input
                    type="text"
                    value={crawlUsername}
                    onChange={(e) => setCrawlUsername(e.target.value)}
                    placeholder="输入用户名..."
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifying || !crawlUsername.trim()}
                  className="w-full py-2.5 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
                >
                  {verifying ? '检查中...' : '检查用户'}
                </button>
              </form>
            )}
          </div>
        )}

        {step === 'select' && collections.length > 0 && (
          <div className="space-y-4">
            <div className="bg-slate-900 rounded-lg p-4">
              <div className="text-sm text-slate-400">
                用户
              </div>
              <div className="text-white font-medium text-lg">
                {userInfo?.username}
              </div>
              <div className="text-sm text-slate-500 mt-1">
                共 {collections.length} 个收藏夹
              </div>
            </div>

            <div className="text-sm text-slate-300">选择要导入的收藏夹：</div>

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
                onClick={() => {
                  setStep('form')
                  setSelectedCollection(null)
                  setUserInfo(null)
                }}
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

        {step === 'confirmCrawl' && (
          <div className="space-y-4">
            <div className="bg-slate-900 rounded-lg p-4">
              <div className="text-white font-medium mb-2">
                用户: {userInfo?.username}
              </div>
              <div className="text-sm text-slate-400">
                将使用爬虫方式导入公开收藏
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
                onClick={() => {
                  setStep('form')
                  setUserInfo(null)
                }}
                className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition"
              >
                返回
              </button>
              <button
                onClick={handleStartCrawlImport}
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
