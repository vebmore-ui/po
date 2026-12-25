export default async function run(page) {
  await page.setViewportSize({ width: 1440, height: 850 })
  await page.waitForTimeout(2600)

  // Scroll to the About panel: hero budget (1.6vh) + a little into the about stage.
  const hero = await page.evaluate(() => window.innerHeight * 1.6)
  await page.evaluate((y) => window.scrollTo(0, y), hero)
  await page.waitForTimeout(2200)

  const state = await page.evaluate(() => {
    const root = document.querySelector('.ab-root')
    const quoteOpen = document.querySelector('.ab-quote-open')
    const cs = quoteOpen ? getComputedStyle(quoteOpen) : null
    return {
      cls: root ? root.className : null,
      quoteTransform: cs ? cs.transform : null,
      labelText: document.querySelector('.ab-label-text')
        ? getComputedStyle(document.querySelector('.ab-label-text')).opacity
        : null,
      rightOpacity: document.querySelector('.ab-right')
        ? getComputedStyle(document.querySelector('.ab-right')).opacity
        : null,
    }
  })
  await page.screenshot({ path: 'qa-about-open.png' })

  // Scroll up out of the section and confirm it winds back.
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(1500)
  const afterUp = await page.evaluate(() => {
    const root = document.querySelector('.ab-root')
    return root ? root.className : null
  })

  // Back down: it must replay.
  await page.evaluate((y) => window.scrollTo(0, y), hero)
  await page.waitForTimeout(200)
  const mid = await page.evaluate(() => document.querySelector('.ab-root').className)
  await page.screenshot({ path: 'qa-about-mid.png' })
  await page.waitForTimeout(2400)
  await page.screenshot({ path: 'qa-about-replay.png' })

  return { state, afterUp, mid }
}
