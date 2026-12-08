import { afterEach, describe, expect, it } from 'vitest'
import {
  BANNER_WIDTHS,
  buildHeroSources,
  buildScaledSources,
  buildScaledSourcesFromUrl,
  CARD_HORIZONTAL_WIDTHS,
  CARD_VERTICAL_WIDTHS,
  CLOUDINARY_QUALITY_DEFAULT,
  CLOUDINARY_QUALITY_HOMEPAGE,
  parseCloudinaryUrl
} from './cloudinary'

const SAMPLE_PROJECT_URL =
  'https://res.cloudinary.com/r66ff/image/upload/v1796708542/hama/project2-1_yb2uf4.jpg'

describe('parseCloudinaryUrl', () => {
  it('parses a raw delivery URL with version and extension', () => {
    expect(parseCloudinaryUrl(SAMPLE_PROJECT_URL)).toEqual({
      cloudName: 'r66ff',
      version: '1796708542',
      publicId: 'hama/project2-1_yb2uf4'
    })
  })

  it('strips an existing signature and transform segment', () => {
    const signed =
      'https://res.cloudinary.com/r66ff/image/upload/s--abc12345--/f_jpg,q_auto,c_limit,w_800/v1796708542/hama/project2-1_yb2uf4.jpg'
    expect(parseCloudinaryUrl(signed)).toEqual({
      cloudName: 'r66ff',
      version: '1796708542',
      publicId: 'hama/project2-1_yb2uf4'
    })
  })

  it('returns null for non-Cloudinary URLs', () => {
    expect(parseCloudinaryUrl('/img/thumbnail.jpg')).toBeNull()
    expect(parseCloudinaryUrl('https://example.com/photo.jpg')).toBeNull()
    expect(parseCloudinaryUrl('not-a-url')).toBeNull()
  })
})

describe('buildScaledSources', () => {
  afterEach(() => {
    delete process.env.CLOUDINARY_API_SECRET
  })

  it('embeds q_auto:best for homepage quality', () => {
    const sources = buildScaledSources(
      'hama/project2-1_yb2uf4',
      '1796708542',
      [800],
      CLOUDINARY_QUALITY_HOMEPAGE,
      800
    )
    expect(sources.fallbackUrl).toContain('q_auto:best')
    expect(sources.webpSrcSet).toContain('f_webp,q_auto:best,c_limit,w_800')
    expect(sources.jpgSrcSet).toContain('f_jpg,q_auto:best,c_limit,w_800')
  })

  it('embeds q_auto for default quality', () => {
    const sources = buildScaledSources(
      'hama/project2-1_yb2uf4',
      '1796708542',
      BANNER_WIDTHS,
      CLOUDINARY_QUALITY_DEFAULT,
      1280
    )
    expect(sources.fallbackUrl).toContain('q_auto,c_limit,w_1280')
    expect(sources.fallbackUrl).not.toContain('q_auto:best')
  })

  it('offers full source widths for retina card srcsets', () => {
    expect(CARD_VERTICAL_WIDTHS).toContain(1252)
    expect(CARD_HORIZONTAL_WIDTHS).toContain(3584)
  })

  it('includes a signature when CLOUDINARY_API_SECRET is set', () => {
    process.env.CLOUDINARY_API_SECRET = 'test-secret-value'
    const sources = buildScaledSources(
      'hama/project2-1_yb2uf4',
      '1796708542',
      [800],
      CLOUDINARY_QUALITY_DEFAULT,
      800
    )
    expect(sources.fallbackUrl).toMatch(/\/s--[A-Za-z0-9_-]{8}--\//)
  })
})

describe('buildHeroSources', () => {
  it('uses homepage quality', () => {
    const sources = buildHeroSources()
    expect(sources.fallbackUrl).toContain('q_auto:best')
    expect(sources.webpSrcSet).toContain('q_auto:best')
  })
})

describe('buildScaledSourcesFromUrl', () => {
  it('builds sources from a project delivery URL', () => {
    const sources = buildScaledSourcesFromUrl(
      SAMPLE_PROJECT_URL,
      [560, 800],
      CLOUDINARY_QUALITY_HOMEPAGE,
      800
    )
    expect(sources).not.toBeNull()
    expect(sources?.fallbackUrl).toContain('hama/project2-1_yb2uf4')
    expect(sources?.fallbackUrl).toContain('q_auto:best')
  })

  it('returns null for passthrough URLs', () => {
    expect(
      buildScaledSourcesFromUrl('/img/local.jpg', [400], CLOUDINARY_QUALITY_DEFAULT)
    ).toBeNull()
  })
})
