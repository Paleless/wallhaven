const fs = require('fs')
const path = require('path')

const DATA_FILE = path.join(__dirname, '../data/favorites.json')
const SETTINGS_FILE = path.join(__dirname, '../data/settings.json')

function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8')
    return JSON.parse(raw)
  } catch (err) {
    return { favorites: [], meta: { lastImport: null, wallhavenUser: null } }
  }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

function readSettings() {
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8')
    return JSON.parse(raw)
  } catch (err) {
    return { apiKey: '', username: '' }
  }
}

function writeSettings(settings) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8')
}

function getFavorites() {
  const data = readData()
  return data.favorites
}

function getMeta() {
  const data = readData()
  return data.meta
}

function addFavorite(wallpaper) {
  const data = readData()
  const exists = data.favorites.find(f => f.id === wallpaper.id)
  if (exists) {
    return { added: false, wallpaper: exists }
  }
  const newFav = {
    ...wallpaper,
    addedAt: Date.now(),
    customTags: []
  }
  data.favorites.unshift(newFav)
  writeData(data)
  return { added: true, wallpaper: newFav }
}

function addFavoritesBatch(wallpapers) {
  const data = readData()
  const existingIds = new Set(data.favorites.map(f => f.id))
  const added = []
  const skipped = []

  for (const wp of wallpapers) {
    if (existingIds.has(wp.id)) {
      skipped.push(wp.id)
    } else {
      const newFav = {
        ...wp,
        addedAt: Date.now(),
        customTags: []
      }
      data.favorites.unshift(newFav)
      added.push(newFav)
      existingIds.add(wp.id)
    }
  }

  writeData(data)
  return { addedCount: added.length, skippedCount: skipped.length, added }
}

function removeFavorite(id) {
  const data = readData()
  const index = data.favorites.findIndex(f => f.id === Number(id))
  if (index === -1) {
    return { removed: false }
  }
  data.favorites.splice(index, 1)
  writeData(data)
  return { removed: true }
}

function removeFavoritesBatch(ids) {
  const data = readData()
  const idSet = new Set(ids.map(Number))
  const before = data.favorites.length
  data.favorites = data.favorites.filter(f => !idSet.has(f.id))
  const removedCount = before - data.favorites.length
  writeData(data)
  return { removedCount }
}

function updateFavorite(id, updates) {
  const data = readData()
  const index = data.favorites.findIndex(f => f.id === Number(id))
  if (index === -1) {
    return null
  }
  data.favorites[index] = { ...data.favorites[index], ...updates }
  writeData(data)
  return data.favorites[index]
}

function updateMeta(updates) {
  const data = readData()
  data.meta = { ...data.meta, ...updates }
  writeData(data)
  return data.meta
}

function addCustomTag(id, tag) {
  const data = readData()
  const fav = data.favorites.find(f => f.id === Number(id))
  if (!fav) return null
  if (!fav.customTags) fav.customTags = []
  if (!fav.customTags.includes(tag)) {
    fav.customTags.push(tag)
    writeData(data)
  }
  return fav
}

function removeCustomTag(id, tag) {
  const data = readData()
  const fav = data.favorites.find(f => f.id === Number(id))
  if (!fav || !fav.customTags) return null
  fav.customTags = fav.customTags.filter(t => t !== tag)
  writeData(data)
  return fav
}

module.exports = {
  readData,
  writeData,
  getFavorites,
  getMeta,
  addFavorite,
  addFavoritesBatch,
  removeFavorite,
  removeFavoritesBatch,
  updateFavorite,
  updateMeta,
  addCustomTag,
  removeCustomTag,
  readSettings,
  writeSettings,
}
