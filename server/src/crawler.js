const axios = require('axios')
const cheerio = require('cheerio')

const BASE_URL = 'https://wallhaven.cc'
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

async function fetchHTML(url) {
  const res = await axios.get(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept-Language': 'en-US,en;q=0.9'
    },
    timeout: 15000
  })
  return cheerio.load(res.data, { decodeEntities: false })
}

function parseResolution(text) {
  const match = text.match(/(\d+)\s*[x×]\s*(\d+)/i)
  if (match) {
    return [parseInt(match[1], 10), parseInt(match[2], 10)]
  }
  return [0, 0]
}

async function crawlUserFavorites(username, page = 1) {
  const url = `${BASE_URL}/user/${username}/favorites?page=${page}`
  const $ = await fetchHTML(url)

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
    const idMatch = href.match(/wallpaper\/(\d+)/)
    const id = idMatch ? parseInt(idMatch[1], 10) : 0

    if (!id) return

    const $res = $fig.find('.wall-res')
    const resolution = $res.length ? parseResolution($res.text()) : [0, 0]

    result.wallpapers.push({
      id,
      width: resolution[0],
      height: resolution[1],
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

async function getWallpaperDetails(id) {
  const url = `${BASE_URL}/wallpaper/${id}`
  const $ = await fetchHTML(url)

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
  const resolution = $resolution.length ? parseResolution($resolution.text()) : [0, 0]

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
    id: Number(id),
    fullImage,
    tags,
    category,
    size,
    views,
    width: resolution[0],
    height: resolution[1],
    colors,
    url
  }
}

async function searchWallpapers(keyword, options = {}) {
  const {
    categories = [true, true, true],
    page = 1,
    sorting = 'relevance',
    purity = [true, false, false]
  } = options

  const catStr = categories.map(Number).join('')
  const purityStr = purity.map(Number).join('')
  const q = encodeURIComponent(keyword)

  const url = `${BASE_URL}/search?q=${q}&categories=${catStr}&purity=${purityStr}&sorting=${sorting}&page=${page}`
  const $ = await fetchHTML(url)

  const result = {
    page,
    totalPages: 1,
    wallpapers: []
  }

  const lastPageLink = $('.pagination li').last().find('a').text()
  if (lastPageLink && !isNaN(lastPageLink)) {
    result.totalPages = parseInt(lastPageLink, 10)
  }

  $('.thumb-listing-page ul li figure').each(function () {
    const $fig = $(this)
    const $thumb = $fig.find('img.lazyload')
    const $link = $fig.find('a.preview')

    const thumbSrc = $thumb.attr('data-src') || $thumb.attr('src') || ''
    const href = $link.attr('href') || ''
    const idMatch = href.match(/wallpaper\/(\d+)/)
    const id = idMatch ? parseInt(idMatch[1], 10) : 0

    if (!id) return

    const $res = $fig.find('.wall-res')
    const resolution = $res.length ? parseResolution($res.text()) : [0, 0]

    result.wallpapers.push({
      id,
      width: resolution[0],
      height: resolution[1],
      thumb: thumbSrc.startsWith('//') ? 'https:' + thumbSrc : thumbSrc,
      url: href.startsWith('http') ? href : BASE_URL + href
    })
  })

  return result
}

module.exports = {
  crawlUserFavorites,
  crawlAllUserFavorites,
  getWallpaperDetails,
  searchWallpapers
}
