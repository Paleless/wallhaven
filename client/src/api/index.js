const CORS_PROXIES = [
  'https://corsproxy.io/?',
  'https://api.allorigins.win/raw?url=',
]

const WALLHAVEN_BASE = 'https://wallhaven.cc/api/v1'

let currentProxyIndex = 0

function getProxyUrl(url) {
  const proxy = CORS_PROXIES[currentProxyIndex]
  return proxy + encodeURIComponent(url)
}

function rotateProxy() {
  currentProxyIndex = (currentProxyIndex + 1) % CORS_PROXIES.length
}

async function wallhavenRequest(path, options = {}) {
  const url = `${WALLHAVEN_BASE}${path}`
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  for (let i = 0; i < CORS_PROXIES.length; i++) {
    try {
      const proxyUrl = getProxyUrl(url)
      const res = await fetch(proxyUrl, {
        ...options,
        headers,
      })
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }
      const data = await res.json()
      return data
    } catch (err) {
      if (i < CORS_PROXIES.length - 1) {
        rotateProxy()
        continue
      }
      throw err
    }
  }
}

const STORAGE_KEYS = {
  FAVORITES: 'wh_favorites',
  SETTINGS: 'wh_settings',
  META: 'wh_meta',
}

function readFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITES)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeFavorites(favorites) {
  localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favorites))
}

function readSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    return raw ? JSON.parse(raw) : { username: '', apiKey: '' }
  } catch {
    return { username: '', apiKey: '' }
  }
}

function writeSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
}

function readMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.META)
    return raw ? JSON.parse(raw) : { lastImport: null, wallhavenUser: '' }
  } catch {
    return { lastImport: null, wallhavenUser: '' }
  }
}

function writeMeta(meta) {
  localStorage.setItem(STORAGE_KEYS.META, JSON.stringify(meta))
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export const api = {
  getFavorites: () => Promise.resolve(readFavorites()),

  addFavoritesBatch: (wallpapers) => {
    const existing = readFavorites()
    const existingIds = new Set(existing.map(w => w.id))
    let addedCount = 0
    let skippedCount = 0
    const newWallpapers = []

    wallpapers.forEach(wp => {
      if (existingIds.has(wp.id)) {
        skippedCount++
      } else {
        newWallpapers.push({
          ...wp,
          addedAt: Date.now(),
          customTags: [],
        })
        addedCount++
      }
    })

    const all = [...newWallpapers, ...existing]
    writeFavorites(all)
    return Promise.resolve({ addedCount, skippedCount, total: all.length })
  },

  removeFavorite: (id) => {
    const all = readFavorites().filter(w => w.id !== id)
    writeFavorites(all)
    return Promise.resolve({ success: true })
  },

  removeFavoritesBatch: (ids) => {
    const idSet = new Set(ids)
    const all = readFavorites().filter(w => !idSet.has(w.id))
    writeFavorites(all)
    return Promise.resolve({ success: true, removed: ids.length })
  },

  updateTags: (id, add = [], remove = []) => {
    const all = readFavorites()
    const idx = all.findIndex(w => w.id === id)
    if (idx === -1) return Promise.reject(new Error('Not found'))

    const wp = all[idx]
    const tags = new Set(wp.customTags || [])
    add.forEach(t => tags.add(t))
    remove.forEach(t => tags.delete(t))
    wp.customTags = Array.from(tags)

    all[idx] = wp
    writeFavorites(all)
    return Promise.resolve(wp)
  },

  getTags: () => {
    const favorites = readFavorites()
    const tagMap = new Map()
    favorites.forEach(wp => {
      const allTags = [
        ...(wp.tags || []).map(t => t.name || t),
        ...(wp.customTags || []),
      ]
      allTags.forEach(tag => {
        tagMap.set(tag, (tagMap.get(tag) || 0) + 1)
      })
    })
    const tags = Array.from(tagMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
    return Promise.resolve(tags)
  },

  getStats: () => {
    const favorites = readFavorites()
    const total = favorites.length
    let totalViews = 0
    let totalSize = 0
    const categoryCount = {}
    const resolutionCount = {}
    const tagCount = {}

    favorites.forEach(wp => {
      totalViews += wp.views || 0
      totalSize += wp.file_size || 0
      const cat = wp.category || 'general'
      categoryCount[cat] = (categoryCount[cat] || 0) + 1
      const res = `${wp.width}x${wp.height}`
      resolutionCount[res] = (resolutionCount[res] || 0) + 1
      ;[...(wp.tags || []).map(t => t.name || t), ...(wp.customTags || [])].forEach(tag => {
        tagCount[tag] = (tagCount[tag] || 0) + 1
      })
    })

    const topResolutions = Object.entries(resolutionCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    const topTags = Object.entries(tagCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20)

    const categories = Object.entries(categoryCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    return Promise.resolve({
      total,
      totalViews,
      totalSize,
      categories,
      topResolutions,
      topTags,
    })
  },

  getRandom: () => {
    const favorites = readFavorites()
    if (favorites.length === 0) return Promise.reject(new Error('No favorites'))
    const random = favorites[Math.floor(Math.random() * favorites.length)]
    return Promise.resolve(random)
  },

  getSettings: () => {
    const s = readSettings()
    return Promise.resolve({
      username: s.username || '',
      hasApiKey: !!s.apiKey,
      apiKey: s.apiKey || '',
    })
  },

  updateSettings: (data) => {
    const current = readSettings()
    const updated = {
      apiKey: data.apiKey !== undefined ? data.apiKey : current.apiKey,
      username: data.username !== undefined ? data.username : current.username,
    }
    writeSettings(updated)
    return Promise.resolve({
      username: updated.username,
      hasApiKey: !!updated.apiKey,
    })
  },

  verifyApiKey: async (username, apiKey) => {
    try {
      const headers = {}
      if (apiKey) {
        headers['X-API-Key'] = apiKey
      }
      const result = await wallhavenRequest(`/collections/${username}`, { headers })
      return {
        valid: true,
        username,
        collections: result.data || [],
        total: (result.data || []).reduce((sum, c) => sum + (c.count || 0), 0),
      }
    } catch (err) {
      return {
        valid: false,
        error: err.message || '验证失败',
      }
    }
  },

  checkCollections: async (username, apiKey) => {
    const headers = {}
    if (apiKey) headers['X-API-Key'] = apiKey
    try {
      const result = await wallhavenRequest(`/collections/${username}`, { headers })
      return {
        username,
        exists: true,
        collections: result.data || [],
        total: (result.data || []).reduce((sum, c) => sum + (c.count || 0), 0),
      }
    } catch (err) {
      return {
        username,
        exists: false,
        error: err.message,
      }
    }
  },

  getCollectionItems: async (username, collectionId, apiKey, page = 1) => {
    const headers = {}
    if (apiKey) headers['X-API-Key'] = apiKey
    const result = await wallhavenRequest(
      `/collections/${username}/${collectionId}?page=${page}`,
      { headers }
    )
    return {
      wallpapers: result.data || [],
      totalPages: result.meta?.last_page || 1,
      currentPage: page,
    }
  },

  getAllCollectionItems: async (username, collectionId, apiKey, onProgress) => {
    const all = []
    let page = 1
    let totalPages = 1

    while (page <= totalPages) {
      const result = await api.getCollectionItems(username, collectionId, apiKey, page)
      totalPages = result.totalPages
      all.push(...result.wallpapers)
      if (onProgress) {
        onProgress(page, totalPages, all.length)
      }
      page++
      await new Promise(r => setTimeout(r, 200))
    }
    return all
  },

  getWallpaperDetails: async (id, apiKey) => {
    const headers = {}
    if (apiKey) headers['X-API-Key'] = apiKey
    const result = await wallhavenRequest(`/w/${id}`, { headers })
    const data = result.data
    return {
      id: data.id,
      url: data.url,
      path: data.path,
      fullImage: data.path,
      width: data.dimension_x,
      height: data.dimension_y,
      resolution: `${data.dimension_x}x${data.dimension_y}`,
      category: data.category,
      fileSize: data.file_size,
      views: data.views,
      favorites: data.favorites,
      purity: data.purity,
      colors: data.colors || [],
      tags: (data.tags || []).map(t => ({
        id: t.id,
        name: t.name,
        category: t.category,
      })),
      uploader: data.uploader?.username || '',
      createdAt: data.created_at,
    }
  },

  exportData: () => {
    const data = {
      favorites: readFavorites(),
      meta: readMeta(),
      settings: readSettings(),
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `wallhaven-favorites-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  },

  importJson: (data) => {
    if (!data || !Array.isArray(data.favorites)) {
      return Promise.reject(new Error('Invalid import data'))
    }
    writeFavorites(data.favorites)
    if (data.meta) writeMeta(data.meta)
    if (data.settings) writeSettings(data.settings)
    const result = {
      addedCount: data.favorites.length,
      skippedCount: 0,
      total: data.favorites.length,
    }
    return Promise.resolve(result)
  },
}
