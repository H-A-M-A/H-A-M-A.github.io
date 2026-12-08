import { describe, expect, it } from 'vitest'
import {
  getVideoEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeVideoId,
  isYouTubeShortsUrl
} from './video'

describe('getYouTubeVideoId', () => {
  it('parses youtu.be short links', () => {
    expect(getYouTubeVideoId('https://youtu.be/vIxvneXh7PY')).toBe('vIxvneXh7PY')
  })

  it('parses watch URLs', () => {
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=I6G941VPfeo')
    ).toBe('I6G941VPfeo')
  })

  it('parses Shorts URLs', () => {
    expect(
      getYouTubeVideoId('https://youtube.com/shorts/OUplT6JlGqk?feature=share')
    ).toBe('OUplT6JlGqk')
  })

  it('parses embed URLs', () => {
    expect(
      getYouTubeVideoId('https://www.youtube.com/embed/vIxvneXh7PY')
    ).toBe('vIxvneXh7PY')
  })

  it('returns null for invalid input', () => {
    expect(getYouTubeVideoId('not-a-url')).toBeNull()
    expect(getYouTubeVideoId('https://example.com/watch?v=abc')).toBeNull()
  })
})

describe('getVideoEmbedUrl', () => {
  it('builds a plain embed URL', () => {
    expect(getVideoEmbedUrl('https://youtu.be/vIxvneXh7PY')).toBe(
      'https://www.youtube.com/embed/vIxvneXh7PY'
    )
  })

  it('builds Shorts embed URLs', () => {
    expect(
      getVideoEmbedUrl('https://www.youtube.com/shorts/I6G941VPfeo')
    ).toBe('https://www.youtube.com/embed/I6G941VPfeo')
  })

  it('appends autoplay, playsinline, and rel params', () => {
    expect(
      getVideoEmbedUrl('https://www.youtube.com/watch?v=OUplT6JlGqk', {
        autoplay: true,
        rel: false
      })
    ).toBe(
      'https://www.youtube.com/embed/OUplT6JlGqk?autoplay=1&playsinline=1&rel=0'
    )
  })

  it('builds Vimeo embed URLs', () => {
    expect(getVideoEmbedUrl('https://vimeo.com/123456789')).toBe(
      'https://player.vimeo.com/video/123456789'
    )
  })

  it('returns null for unrecognized hosts', () => {
    expect(getVideoEmbedUrl('https://example.com/video')).toBeNull()
  })
})

describe('getYouTubeThumbnailUrl', () => {
  it('returns hq by default', () => {
    expect(getYouTubeThumbnailUrl('abc123')).toBe(
      'https://i.ytimg.com/vi/abc123/hqdefault.jpg'
    )
  })

  it('returns maxres when requested', () => {
    expect(getYouTubeThumbnailUrl('abc123', 'max')).toBe(
      'https://i.ytimg.com/vi/abc123/maxresdefault.jpg'
    )
  })
})

describe('isYouTubeShortsUrl', () => {
  it('detects Shorts paths', () => {
    expect(isYouTubeShortsUrl('https://youtube.com/shorts/I6G941VPfeo')).toBe(
      true
    )
    expect(isYouTubeShortsUrl('https://www.youtube.com/watch?v=abc')).toBe(
      false
    )
  })
})
