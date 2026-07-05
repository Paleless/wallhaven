const API_BASE = '/api'

async function request(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`)
  }
  return data
}

export const api = {
  getFavorites: () => request('/favorites'),
  getFavorite: (id) => request(`/favorites/${id}`),
  addFavorite: (wallpaper) => request('/favorites', {
    method: 'POST',
    body: JSON.stringify(wallpaper),
  }),
  addFavoritesBatch: (wallpapers) => request('/favorites/batch', {
    method: 'POST',
    body: JSON.stringify({ wallpapers }),
  }),
  removeFavorite: (id) => request(`/favorites/${id}`, {
    method: 'DELETE',
  }),
  removeFavoritesBatch: (ids) => request('/favorites/batch', {
    method: 'DELETE',
    body: JSON.stringify({ ids }),
  }),
  updateTags: (id, add, remove) => request(`/favorites/${id}/tags`, {
    method: 'PATCH',
    body: JSON.stringify({ add, remove }),
  }),

  getTags: () => request('/tags'),
  getStats: () => request('/stats'),
  getRandom: () => request('/random'),

  checkUser: (username) => request('/import/check', {
    method: 'POST',
    body: JSON.stringify({ username }),
  }),
  startImport: (username, fetchDetails = false) => request('/import/start', {
    method: 'POST',
    body: JSON.stringify({ username, fetchDetails }),
  }),
  getImportStatus: (jobId) => request(`/import/status/${jobId}`),

  getWallpaperDetails: (id) => request(`/wallpaper/${id}`),

  exportData: () => {
    window.open(`${API_BASE}/export`, '_blank')
  },
  importJson: (data) => request('/import/json', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
}
