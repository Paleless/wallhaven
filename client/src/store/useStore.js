import { create } from 'zustand'
import { api } from '../api'

export const useStore = create((set, get) => ({
  favorites: [],
  tags: [],
  stats: null,
  loading: false,
  error: null,

  selectedIds: new Set(),
  filters: {
    search: '',
    tags: [],
    category: '',
    sortBy: 'addedAt',
    sortOrder: 'desc',
  },

  setFilters: (filters) => set((state) => ({
    filters: { ...state.filters, ...filters },
  })),

  toggleSelect: (id) => set((state) => {
    const newSet = new Set(state.selectedIds)
    if (newSet.has(id)) {
      newSet.delete(id)
    } else {
      newSet.add(id)
    }
    return { selectedIds: newSet }
  }),

  selectAll: () => set((state) => {
    const filtered = getFilteredFavorites(state.favorites, state.filters)
    return { selectedIds: new Set(filtered.map(f => f.id)) }
  }),

  clearSelection: () => set({ selectedIds: new Set() }),

  fetchFavorites: async () => {
    set({ loading: true, error: null })
    try {
      const data = await api.getFavorites()
      set({ favorites: data, loading: false })
    } catch (err) {
      set({ error: err.message, loading: false })
    }
  },

  fetchTags: async () => {
    try {
      const data = await api.getTags()
      set({ tags: data })
    } catch (err) {
      console.error('Failed to fetch tags:', err)
    }
  },

  fetchStats: async () => {
    try {
      const data = await api.getStats()
      set({ stats: data })
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    }
  },

  removeFavorite: async (id) => {
    try {
      await api.removeFavorite(id)
      set((state) => ({
        favorites: state.favorites.filter(f => f.id !== id),
        selectedIds: (() => {
          const s = new Set(state.selectedIds)
          s.delete(id)
          return s
        })(),
      }))
    } catch (err) {
      console.error('Failed to remove:', err)
      throw err
    }
  },

  removeBatch: async (ids) => {
    try {
      await api.removeFavoritesBatch(ids)
      const idSet = new Set(ids)
      set((state) => ({
        favorites: state.favorites.filter(f => !idSet.has(f.id)),
        selectedIds: new Set(),
      }))
    } catch (err) {
      console.error('Failed to remove batch:', err)
      throw err
    }
  },

  addCustomTag: async (id, tag) => {
    try {
      const updated = await api.updateTags(id, [tag], null)
      set((state) => ({
        favorites: state.favorites.map(f => f.id === id ? updated : f),
      }))
    } catch (err) {
      console.error('Failed to add tag:', err)
    }
  },

  removeCustomTag: async (id, tag) => {
    try {
      const updated = await api.updateTags(id, null, [tag])
      set((state) => ({
        favorites: state.favorites.map(f => f.id === id ? updated : f),
      }))
    } catch (err) {
      console.error('Failed to remove tag:', err)
    }
  },

  refreshAll: async () => {
    await Promise.all([
      get().fetchFavorites(),
      get().fetchTags(),
      get().fetchStats(),
    ])
  },
}))

function getFilteredFavorites(favorites, filters) {
  let result = [...favorites]

  if (filters.search) {
    const q = filters.search.toLowerCase()
    result = result.filter(f => {
      if (f.tags?.some(t => (t.name || t.text || t).toLowerCase().includes(q))) return true
      if (f.customTags?.some(t => t.toLowerCase().includes(q))) return true
      if (String(f.id).includes(q)) return true
      return false
    })
  }

  if (filters.tags?.length > 0) {
    result = result.filter(f => {
      const allTags = [
        ...(f.tags?.map(t => t.name || t.text || t) || []),
        ...(f.customTags || []),
      ]
      return filters.tags.every(tag => allTags.includes(tag))
    })
  }

  if (filters.category) {
    result = result.filter(f => f.category === filters.category)
  }

  if (filters.sortBy) {
    result.sort((a, b) => {
      let va = a[filters.sortBy]
      let vb = b[filters.sortBy]
      if (filters.sortBy === 'addedAt') {
        va = a.addedAt || 0
        vb = b.addedAt || 0
      }
      if (va < vb) return filters.sortOrder === 'asc' ? -1 : 1
      if (va > vb) return filters.sortOrder === 'asc' ? 1 : -1
      return 0
    })
  }

  return result
}

export const useFilteredFavorites = () => {
  const { favorites, filters } = useStore()
  return getFilteredFavorites(favorites, filters)
}
