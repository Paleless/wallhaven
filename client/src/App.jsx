import { useState, useEffect } from 'react'
import { useStore } from './store/useStore'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import WallpaperGrid from './components/WallpaperGrid'
import DetailModal from './components/DetailModal'
import ImportModal from './components/ImportModal'
import SettingsModal from './components/SettingsModal'
import StatsPanel from './components/StatsPanel'

export default function App() {
  const [activeTab, setActiveTab] = useState('gallery')
  const [detailId, setDetailId] = useState(null)
  const [showImport, setShowImport] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const { refreshAll, loading } = useStore()

  useEffect(() => {
    refreshAll()
  }, [])

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onImport={() => setShowImport(true)}
        onSettings={() => setShowSettings(true)}
        onToggleSidebar={() => setShowSidebar(s => !s)}
      />

      <div className="flex">
        {showSidebar && (
          <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
        )}

        <main className="flex-1 p-3 sm:p-6 overflow-x-hidden">
          {activeTab === 'gallery' && <WallpaperGrid onOpenDetail={setDetailId} />}
          {activeTab === 'stats' && <StatsPanel />}
        </main>
      </div>

      {detailId && (
        <DetailModal id={detailId} onClose={() => setDetailId(null)} />
      )}

      {showImport && (
        <ImportModal onClose={() => setShowImport(false)} />
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  )
}
