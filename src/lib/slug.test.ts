import { describe, expect, it } from 'vitest'
import { slugifyProjectTitle } from './slug'

describe('slugifyProjectTitle', () => {
  it('slugifies and drops the brand suffix', () => {
    expect(
      slugifyProjectTitle(
        'Longboard Surfboard Inlay Digital Balinese Art Painting | Taksu Boards'
      )
    ).toBe('longboard-surfboard-inlay-digital-balinese-art-painting')

    expect(slugifyProjectTitle('Why Taksu? | Taksu Boards')).toBe('why-taksu')

    expect(
      slugifyProjectTitle(
        'Physics of Noseriding, Episode 4: The Coandă Effect | Taksu Boards'
      )
    ).toBe('physics-of-noseriding-episode-4-the-coanda-effect')
  })
})
