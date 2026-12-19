import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  SCREEN_FADE_IN_MS,
  SCREEN_FADE_OUT_MS,
  ScreenFade,
} from './ScreenFade.tsx'

describe('ScreenFade', () => {
  it('enseña la pantalla tal cual, sin velo, mientras no cambia', () => {
    const markup = renderToStaticMarkup(
      <ScreenFade screenKey="home">
        <p>La casa</p>
      </ScreenFade>,
    )

    expect(markup).toContain('<p>La casa</p>')
    expect(markup).not.toContain('animate-screen-fade')
  })

  it('el fundido es corto: medio segundo para irse y algo más para aparecer', () => {
    expect(SCREEN_FADE_OUT_MS).toBe(500)
    expect(SCREEN_FADE_IN_MS).toBe(700)
  })
})
