// node --test tests/page.test.mjs     (needs Chrome, and Playwright from npm install)
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const URL_ = new URL('../site/index.html', import.meta.url).href
const ALL = ['short', 'medium', 'long']
const PAPERS = ['Mishra_Attinger_2026', '10.1016/j.proci.2024.105650', '10.1021/acsami.4c12730']

let browser
before(async () => { browser = await chromium.launch({ channel: 'chrome' }) })
after(() => browser.close())

async function open(t, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
  const page = await context.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()))
  await page.addInitScript(() => {
    window.seen = new Set()
    const look = () => { const m = document.querySelector('main'); if (m) seen.add(m.innerText.trim()); requestAnimationFrame(look) }
    look()
  })
  await page.goto(URL_ + (t ? '?v=' + t : ''))
  return page
}
const length = (page) => page.evaluate(() => document.documentElement.dataset.v)
const main = (page) => page.evaluate(() => document.querySelector('main').innerText)
const pick = (page, t) => page.click(`.choices button[value="${t}"]`)
const landed = (page) => page.waitForFunction(() => !document.getAnimations().length && !document.querySelector('.flow, .ghosts'))
const spot = (page) => page.evaluate(() => { const b = document.querySelector('#control').getBoundingClientRect(); return [b.x, b.y, b.width, b.height] })
const close = (page) => { assert.deepEqual(page.errors, []); return page.context().close() }

for (const t of ALL) {
  test(`${t}: the prose is clean`, async () => {
    const page = await open(t)
    assert.doesNotMatch(await main(page), /[^\S\n]{2}| [.,:]|\.\.|[a-z][.,:][A-Z]|—/)
    await close(page)
  })
  test(`${t}: opens with no flash of another version`, async () => {
    const page = await open(t)
    await page.waitForTimeout(300)
    /* While the page loads, an early frame may hold only its beginning. */
    const text = (await main(page)).trim()
    for (const frame of await page.evaluate(() => [...seen])) assert.ok(text.startsWith(frame), frame)
    assert.equal(await length(page), t)
    assert.equal(await page.getAttribute(`.choices button[value="${t}"]`, 'aria-pressed'), 'true')
    assert.equal(await page.locator('[aria-pressed="true"]').count(), 1)
    await close(page)
  })
  test(`${t}: has an email link, and the papers except in short`, async () => {
    const page = await open(t)
    const links = await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => a.getClientRects().length).map((a) => a.href))
    assert.ok(links.some((l) => l.startsWith('mailto:')))
    for (const p of PAPERS) assert.equal(links.some((l) => l.includes(p)), t !== 'short', p)
    await close(page)
  })
}

test('the long bio is the one Jacques asked for', async () => {
  const page = await open('long')
  const bio = (await page.locator('#bio').innerText()).replace(/\s+/g, ' ').trim()
  assert.equal(bio, 'Hi, I’m Jacques. I study math and computer science at the University of Chicago. My interests include AI inference, math, physics, and AI for science. So far I’ve worked on AI-native trucking software at Hemut, reinforcement learning for quantum materials growth in the Yang Lab at UChicago, self-driving microscopy for materials science at Argonne National Laboratory, low-carbon fuel kinetics at Princeton, and tunable molecules for green manufacturing at Iowa State. Next summer I’ll be an agent engineer intern at Sierra. Away from work I like soccer, cycling, geography, neuroscience, hiking, basketball, reading, and collecting pens.')
  await close(page)
})

test('medium lists only the places, long adds the roles', async () => {
  const list = (page) => page.evaluate(() => [...document.querySelectorAll('#experience + div li')].map((li) => li.innerText.trim()))
  const page = await open('medium')
  assert.deepEqual(await list(page), ['Sierra', 'Hemut (YC X25)', 'UChicago Physics', 'Argonne National Laboratory', 'Princeton, Mechanical & Aerospace Engineering', 'Iowa State, Poly Cy Lab'])
  await pick(page, 'long'); await landed(page)
  assert.equal((await list(page))[1], 'Hemut (YC X25). Machine Learning Engineer.')
  await close(page)
})

test('each version is longer than the one before', async () => {
  const sizes = []
  for (const t of ALL) { const page = await open(t); sizes.push((await main(page)).split(/\s+/).length); await close(page) }
  console.log(sizes.join(' / '), 'words')
  assert.ok(sizes[0] * 1.5 < sizes[1] && sizes[1] * 1.3 < sizes[2])
})

test('nothing is left of the seconds, the joke or the feed', async () => {
  const page = await open('')
  assert.equal(await page.locator('#control').innerText().then((t) => t.replace(/\s+/g, ' ')), 'Pick one: ε short 1 medium 1/ε long')
  assert.doesNotMatch(await page.content(), /How much have you got|just let me scroll|5 s\b|feed\.js/)
  await close(page)
})

test('an unknown value and no value show medium', async () => {
  for (const t of ['', 'tiny']) { const page = await open(t); assert.equal(await length(page), 'medium'); await close(page) }
})

test('without JavaScript: the full page, no control, no short pieces', async () => {
  const js = await open('long')
  const full = (await main(js))
  await close(js)
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  await page.goto(URL_ + '?v=short')
  assert.equal((await page.locator('main').innerText()).trim(), full.trim())
  assert.equal(await page.locator('button').count(), 0)
  await context.close()
})

for (const [width, height] of [[1440, 900], [1280, 720], [768, 1024], [390, 844], [320, 568]]) {
  test(`${width} px: the control never moves, scrolled or not, and nothing overflows`, async () => {
    const page = await open('long', { viewport: { width, height } })
    for (const scroll of [0, 90]) {
      await pick(page, 'long'); await landed(page)
      await page.evaluate((y) => scrollTo(0, y), scroll)
      const home = await spot(page)
      for (const t of ['short', 'medium', 'short', 'long', 'medium', 'short', 'long', 'short', 'short']) {
        await pick(page, t)
        assert.deepEqual(await spot(page), home, t)
        await page.waitForTimeout(150)
        assert.deepEqual(await spot(page), home, t + ' on the way')
        await landed(page)
        assert.deepEqual(await spot(page), home, t + ' landed')
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
    await close(page)
  })
}

test('fast changes of mind end in a clean page', async () => {
  const page = await open('')
  const wanted = await main(page)
  for (const t of ['short', 'long', 'short', 'long', 'short', 'medium', 'long', 'medium']) { await pick(page, t); await page.waitForTimeout(90) }
  await landed(page)
  assert.equal(await main(page), wanted)
  await close(page)
})

test('reduced motion: nothing slides', async () => {
  const page = await open('', { reducedMotion: 'reduce' })
  await pick(page, 'long')
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
  assert.equal(await length(page), 'long')
  await close(page)
})

test('a chosen version survives a reload, and the default leaves the address clean', async () => {
  const page = await open('')
  await pick(page, 'short')
  await page.reload()
  assert.equal(await length(page), 'short')
  await pick(page, 'medium')
  assert.equal(new URL(page.url()).search, '')
  await close(page)
})
