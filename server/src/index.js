const express = require('express')
const cors = require('cors')
const path = require('path')
const store = require('./store')
const crawler = require('./crawler')

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '10mb' }))

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.get('/api/favorites', (req, res) => {
  const favorites = store.getFavorites()
  res.json(favorites)
})

app.get('/api/favorites/:id', (req, res) => {
  const favorites = store.getFavorites()
  const fav = favorites.find(f => f.id === Number(req.params.id))
  if (!fav) {
    return res.status(404).json({ error: 'Not found' })
  }
  res.json(fav)
})

app.post('/api/favorites', (req, res) => {
  const wallpaper = req.body
  if (!wallpaper || !wallpaper.id) {
    return res.status(400).json({ error: 'Invalid wallpaper data' })
  }
  const result = store.addFavorite(wallpaper)
  res.status(result.added ? 201 : 200).json(result)
})

app.post('/api/favorites/batch', (req, res) => {
  const { wallpapers } = req.body
  if (!Array.isArray(wallpapers)) {
    return res.status(400).json({ error: 'wallpapers must be an array' })
  }
  const result = store.addFavoritesBatch(wallpapers)
  res.json(result)
})

app.delete('/api/favorites/:id', (req, res) => {
  const result = store.removeFavorite(req.params.id)
  res.json(result)
})

app.delete('/api/favorites/batch', (req, res) => {
  const { ids } = req.body
  if (!Array.isArray(ids)) {
    return res.status(400).json({ error: 'ids must be an array' })
  }
  const result = store.removeFavoritesBatch(ids)
  res.json(result)
})

app.patch('/api/favorites/:id/tags', (req, res) => {
  const { add, remove } = req.body
  let fav = store.getFavorites().find(f => f.id === Number(req.params.id))
  if (!fav) {
    return res.status(404).json({ error: 'Not found' })
  }
  if (add) {
    for (const tag of add) {
      fav = store.addCustomTag(req.params.id, tag)
    }
  }
  if (remove) {
    for (const tag of remove) {
      fav = store.removeCustomTag(req.params.id, tag)
    }
  }
  res.json(fav)
})

app.get('/api/tags', (req, res) => {
  const favorites = store.getFavorites()
  const tagMap = new Map()

  for (const fav of favorites) {
    if (fav.tags && Array.isArray(fav.tags)) {
      for (const tag of fav.tags) {
        const key = tag.text || tag
        tagMap.set(key, (tagMap.get(key) || 0) + 1)
      }
    }
    if (fav.customTags && Array.isArray(fav.customTags)) {
      for (const tag of fav.customTags) {
        tagMap.set(tag, (tagMap.get(tag) || 0) + 1)
      }
    }
  }

  const tags = Array.from(tagMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  res.json(tags)
})

app.get('/api/stats', (req, res) => {
  const favorites = store.getFavorites()
  const meta = store.getMeta()

  const categoryMap = new Map()
  const resolutionMap = new Map()
  const ratioMap = new Map()
  let totalViews = 0
  let totalSize = 0

  for (const fav of favorites) {
    if (fav.category) {
      categoryMap.set(fav.category, (categoryMap.get(fav.category) || 0) + 1)
    }
    if (fav.width && fav.height) {
      const key = `${fav.width}x${fav.height}`
      resolutionMap.set(key, (resolutionMap.get(key) || 0) + 1)

      const gcd = (a, b) => b === 0 ? a : gcd(b, a % b)
      const g = gcd(fav.width, fav.height)
      const ratio = `${fav.width / g}:${fav.height / g}`
      ratioMap.set(ratio, (ratioMap.get(ratio) || 0) + 1)
    }
    if (fav.views) totalViews += fav.views
    if (fav.size) {
      const sizeLower = fav.size.toLowerCase()
      let bytes = 0
      if (sizeLower.includes('mib') || sizeLower.includes('mb')) {
        bytes = parseFloat(sizeLower) * 1024 * 1024
      } else if (sizeLower.includes('kib') || sizeLower.includes('kb')) {
        bytes = parseFloat(sizeLower) * 1024
      } else if (sizeLower.includes('gib') || sizeLower.includes('gb')) {
        bytes = parseFloat(sizeLower) * 1024 * 1024 * 1024
      }
      totalSize += bytes
    }
  }

  const categories = Array.from(categoryMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  const resolutions = Array.from(resolutionMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const ratios = Array.from(ratioMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  res.json({
    total: favorites.length,
    categories,
    resolutions,
    ratios,
    totalViews,
    totalSize,
    meta
  })
})

app.get('/api/random', (req, res) => {
  const favorites = store.getFavorites()
  if (favorites.length === 0) {
    return res.status(404).json({ error: 'No favorites' })
  }
  const random = favorites[Math.floor(Math.random() * favorites.length)]
  res.json(random)
})

app.post('/api/import/check', async (req, res) => {
  const { username } = req.body
  if (!username) {
    return res.status(400).json({ error: 'username is required' })
  }
  try {
    const firstPage = await crawler.crawlUserFavorites(username, 1)
    res.json({
      username,
      exists: true,
      totalPages: firstPage.totalPages,
      countOnFirstPage: firstPage.wallpapers.length,
      sample: firstPage.wallpapers.slice(0, 3)
    })
  } catch (err) {
    res.status(404).json({
      username,
      exists: false,
      error: err.message
    })
  }
})

const importJobs = new Map()

app.post('/api/import/start', async (req, res) => {
  const { username, collectionId, method = 'api', apiKey } = req.body
  if (!username) {
    return res.status(400).json({ error: 'username is required' })
  }

  const jobId = Date.now().toString()
  const job = {
    id: jobId,
    username,
    method,
    status: 'running',
    total: 0,
    imported: 0,
    currentPage: 0,
    totalPages: 0,
    error: null,
    createdAt: Date.now()
  }
  importJobs.set(jobId, job)

  res.json({ jobId })

  ;(async () => {
    try {
      let allWallpapers = []
      const settings = store.readSettings()
      const key = apiKey || settings.apiKey || null

      const onProgress = (page, totalPages, count) => {
        job.currentPage = page
        job.totalPages = totalPages
        job.imported = allWallpapers.length
      }

      if (method === 'api' && key && collectionId) {
        allWallpapers = await crawler.getAllCollectionItems(
          username,
          collectionId,
          key,
          onProgress
        )
      } else {
        allWallpapers = await crawler.crawlAllUserFavorites(username, onProgress)
      }

      job.total = allWallpapers.length
      job.imported = allWallpapers.length

      const result = store.addFavoritesBatch(allWallpapers)
      store.updateMeta({
        lastImport: Date.now(),
        wallhavenUser: username
      })

      const newSettings = store.readSettings()
      if (!newSettings.username) {
        newSettings.username = username
        store.writeSettings(newSettings)
      }

      job.status = 'completed'
      job.imported = result.addedCount
      job.skipped = result.skippedCount
    } catch (err) {
      job.status = 'failed'
      job.error = err.message
    }
  })()
})

app.get('/api/import/status/:jobId', (req, res) => {
  const job = importJobs.get(req.params.jobId)
  if (!job) {
    return res.status(404).json({ error: 'Job not found' })
  }
  res.json(job)
})

app.post('/api/auth/verify', async (req, res) => {
  const { apiKey } = req.body
  if (!apiKey) {
    return res.status(400).json({ error: 'apiKey is required' })
  }
  try {
    const username = await crawler.getUsernameFromApiKey(apiKey)
    if (!username) {
      return res.status(400).json({ error: '无法从 API Key 获取用户名，请确保 Key 有效' })
    }
    const collections = await crawler.getCollections(username, apiKey)
    res.json({
      valid: true,
      username,
      collections,
      total: collections.reduce((sum, c) => sum + (c.count || 0), 0)
    })
  } catch (err) {
    res.status(err.response?.status || 401).json({
      valid: false,
      error: err.message || 'API Key 无效'
    })
  }
})

app.get('/api/settings', (req, res) => {
  const settings = store.readSettings()
  res.json({
    username: settings.username || '',
    hasApiKey: !!settings.apiKey
  })
})

app.put('/api/settings', (req, res) => {
  const { apiKey, username } = req.body
  const current = store.readSettings()
  const updated = {
    apiKey: apiKey !== undefined ? apiKey : current.apiKey,
    username: username !== undefined ? username : current.username,
  }
  store.writeSettings(updated)
  res.json({
    username: updated.username,
    hasApiKey: !!updated.apiKey
  })
})

app.post('/api/collections/check', async (req, res) => {
  const { username, apiKey } = req.body
  if (!username) {
    return res.status(400).json({ error: 'username is required' })
  }
  try {
    const collections = await crawler.getCollections(username, apiKey)
    res.json({
      username,
      exists: true,
      collections,
      total: collections.reduce((sum, c) => sum + (c.count || 0), 0)
    })
  } catch (err) {
    res.status(err.response?.status || 404).json({
      username,
      exists: false,
      error: err.message
    })
  }
})

app.get('/api/wallpaper/:id', async (req, res) => {
  try {
    const settings = store.readSettings()
    const details = await crawler.getWallpaperDetails(req.params.id, settings.apiKey || null)
    res.json(details)
  } catch (err) {
    try {
      const details = await crawler.crawlWallpaperDetails(req.params.id)
      res.json(details)
    } catch (err2) {
      res.status(500).json({ error: err.message })
    }
  }
})

app.get('/api/export', (req, res) => {
  const data = store.readData()
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Content-Disposition', `attachment; filename="wallhaven-favorites-${Date.now()}.json"`)
  res.send(JSON.stringify(data, null, 2))
})

app.post('/api/import/json', (req, res) => {
  const data = req.body
  if (!data || !Array.isArray(data.favorites)) {
    return res.status(400).json({ error: 'Invalid import data' })
  }
  const result = store.addFavoritesBatch(data.favorites)
  if (data.meta) {
    store.updateMeta(data.meta)
  }
  res.json(result)
})

const clientDist = path.join(__dirname, '../../client/dist')
app.use(express.static(clientDist))
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next()
  res.sendFile(path.join(clientDist, 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
