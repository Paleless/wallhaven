const axios = require('axios')
const cheerio = require('cheerio')

const BASE_URL = 'https://wallhaven.cc'
const API_BASE = 'https://wallhaven.cc/api/v1'
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

function apiClient(apiKey) {
  const headers = {
    'User-Agent': USER_AGENT,
    'Accept': 'application/json'
  }
  if (apiKey) {
    headers['X-API-Key'] = apiKey
  }
  return axios.create({
    baseURL: API_BASE,
    headers,
    timeout: 15000
  })
}

function mapWallpaperFromApi(item) {
  const tags = item.tags?.map(t => ({
    id: t.id,
    text: t.name
  })) || []

  return {
    id: Number(item.id),
    width: item.dimension_x || 0,
    height: item.dimension_y || 0,
    thumb: item.thumbs?.small || item.thumbs?.large || '',
    fullImage: item.path || '',
    url: item.url || `${BASE_URL}/wallpaper/${item.id}`,
    tags,
    category: item.category || '',
    size: item.file_size ? formatBytes(item.file_size) : '',
    views: item.views || 0,
    colors: item.colors || [],
    purity: item.purity || '',
    uploader: item.uploader || '',
    createdAt: item.created_at ? new Date(item.created_at).getTime() : null,
    favorites: item.favorites || 0,
  }
}

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KiB', 'MiB', 'GiB']
  let i = 0
  let val = bytes
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024
    i++
  }
  return `${val.toFixed(1)} ${units[i]}`
}

async function getCollections(username, apiKey) {
  const client = apiClient(apiKey)
  const res = await client.get(`/collections/${encodeURIComponent(username)}`)
  return res.data?.data || []
}

async function getCollectionItems(username, collectionId, page = 1, apiKey) {
  const client = apiClient(apiKey)
  const res = await client.get(`/collections/${encodeURIComponent(username)}/${collectionId}`, {
    params: { page }
  })
  const data = res.data || {}
  return {
    wallpapers: (data.data || []).map(mapWallpaperFromApi),
    page: data.meta?.current_page || page,
    totalPages: data.meta?.last_page || 1,
    total: data.meta?.total || 0,
  }
}

async function getAllCollectionItems(username, collectionId, apiKey, onProgress) {
  const firstPage = await getCollectionItems(username, collectionId, 1, apiKey)
  const allWallpapers = [...firstPage.wallpapers]
  const totalPages = firstPage.totalPages

  if (onProgress) {
    onProgress(1, totalPages, firstPage.wallpapers.length)
  }

  for (let page = 2; page <= totalPages; page++) {
    try {
      const pageData = await getCollectionItems(username, collectionId, page, apiKey)
      allWallpapers.push(...pageData.wallpapers)
      if (onProgress) {
        onProgress(page, totalPages, pageData.wallpapers.length)
      }
      await new Promise(r => setTimeout(r, 200))
    } catch (err) {
      console.error(`Failed to fetch page ${page}:`, err.message)
    }
  }

  return allWallpapers
}

async function getWallpaperDetails(id, apiKey) {
  const client = apiClient(apiKey)
  const res = await client.get(`/w/${id}`)
  const item = res.data?.data
  if (!item) throw new Error('Wallpaper not found')
  return mapWallpaperFromApi(item)
}

async function searchWallpapers(keyword, options = {}) {
  const {
    categories = '111',
    page = 1,
    sorting = 'relevance',
    purity = '100',
    apiKey = null,
    ratios = '',
    atleast = '',
    colors = ''
  } = options

  const client = apiClient(apiKey)
  const params = {
    q: keyword,
    categories,
    purity,
    sorting,
    page,
  }
  if (ratios) params.ratios = ratios
  if (atleast) params.atleast = atleast
  if (colors) params.colors = colors

  const res = await client.get('/search', { params })
  const data = res.data || {}
  return {
    wallpapers: (data.data || []).map(mapWallpaperFromApi),
    page: data.meta?.current_page || page,
    totalPages: data.meta?.last_page || 1,
    total: data.meta?.total || 0,
  }
}

async function getUsernameFromApiKey(apiKey) {
  if (!apiKey) return null
  try {
    const client = apiClient(apiKey)
    const res = await client.get('/search', {
      params: {
        q: '',
        sorting: 'date_added',
        order: 'desc',
        page: 1
      },
      timeout: 10000
    })
    const wallpapers = res.data?.data || []
    for (const wp of wallpapers) {
      if (wp.uploader?.username) {
        return wp.uploader.username
      }
    }
    return null
  } catch (err) {
    console.error('Failed to get username from API key:', err.message)
    return null
  }
}

async function crawlUserFavorites(username, page = 1) {
  const url = `${BASE_URL}/user/${username}/favorites?page=${page}`
  const res = await axios.get(url, {
    headers: { 'User-Agent': USER_AGENT },
    timeout: 15000
  })
  const $ = cheerio.load(res.data, { decodeEntities: false })

  const result = {
    page,
    totalPages: 1,
    wallpapers: []
  }

  const lastPageLink = $('.pagination li').last().find('a').text()
  if (lastPageLink && !isNaN(lastPageLink)) {
    result.totalPages = parseInt(lastPageLink, 10)
  } else if ($('.pagination li').length > 0) {
    result.totalPages = $('.pagination li').length - 2
  }

  $('.thumb-listing-page ul li figure').each(function () {
    const $fig = $(this)
    const $thumb = $fig.find('img.lazyload')
    const $link = $fig.find('a.preview')

    const thumbSrc = $thumb.attr('data-src') || $thumb.attr('src') || ''
    const href = $link.attr('href') || ''
    const idMatch = href.match(/wallpaper\/(\w+)/)
    const id = idMatch ? idMatch[1] : ''

    if (!id) return

    const $res = $fig.find('.wall-res')
    const resText = $res.text() || ''
    const match = resText.match(/(\d+)\s*[x×]\s*(\d+)/i)
    const width = match ? parseInt(match[1], 10) : 0
    const height = match ? parseInt(match[2], 10) : 0

    result.wallpapers.push({
      id,
      width,
      height,
      thumb: thumbSrc.startsWith('//') ? 'https:' + thumbSrc : thumbSrc,
      url: href.startsWith('http') ? href : BASE_URL + href
    })
  })

  return result
}

async function crawlAllUserFavorites(username, onProgress) {
  const firstPage = await crawlUserFavorites(username, 1)
  const allWallpapers = [...firstPage.wallpapers]
  const totalPages = firstPage.totalPages

  if (onProgress) {
    onProgress(1, totalPages, firstPage.wallpapers.length)
  }

  for (let page = 2; page <= totalPages; page++) {
    try {
      const pageData = await crawlUserFavorites(username, page)
      allWallpapers.push(...pageData.wallpapers)
      if (onProgress) {
        onProgress(page, totalPages, pageData.wallpapers.length)
      }
      await new Promise(r => setTimeout(r, 300))
    } catch (err) {
      console.error(`Failed to crawl page ${page}:`, err.message)
    }
  }

  return allWallpapers
}

async function crawlWallpaperDetails(id) {
  const url = `${BASE_URL}/wallpaper/${id}`
  const res = await axios.get(url, {
    headers: { 'User-Agent': USER_AGENT },
    timeout: 15000
  })
  const $ = cheerio.load(res.data, { decodeEntities: false })

  const tags = []
  $('#tags .tag').each(function () {
    const $tag = $(this)
    tags.push({
      id: parseInt($tag.attr('data-tag-id') || '0', 10),
      text: $tag.find('.tagname').text().trim()
    })
  })

  const $dl = $('#wallpaper-purity-form').next()
  const dds = $dl.find('dd')
  const category = dds.eq(1).text().trim()
  const size = dds.eq(2).text().trim()
  const viewsText = dds.eq(3).text().trim()
  const views = parseInt(viewsText.replace(/[^\d]/g, ''), 10) || 0

  const $resolution = $('.showcase-resolution')
  const resText = $resolution.text() || ''
  const match = resText.match(/(\d+)\s*[x×]\s*(\d+)/i)
  const width = match ? parseInt(match[1], 10) : 0
  const height = match ? parseInt(match[2], 10) : 0

  const colors = []
  $('.color').each(function () {
    const bg = $(this).css('background-color')
    if (bg) colors.push(bg)
  })

  const $img = $('#wallpaper')
  let fullImage = $img.attr('src') || ''
  if (fullImage.startsWith('//')) {
    fullImage = 'https:' + fullImage
  }

  return {
    id,
    fullImage,
    tags,
    category,
    size,
    views,
    width,
    height,
    colors,
    url
  }
}

module.exports = {
  getCollections,
  getCollectionItems,
  getAllCollectionItems,
  getWallpaperDetails,
  searchWallpapers,
  getUsernameFromApiKey,
  crawlUserFavorites,
  crawlAllUserFavorites,
  crawlWallpaperDetails,
  mapWallpaperFromApi,
}
