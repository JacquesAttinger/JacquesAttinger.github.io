# jacquesattinger.github.io

My website. It is plain HTML, CSS and JavaScript in `site/`, with no build step.

The buttons ε, 1 and 1/ε show a short, medium or long version of the page.
In `site/index.html`, `data-in` says which versions contain a piece of text.

- See it: `npm start`, then open http://localhost:4400
- Test it: `npm install && npm test` (needs Google Chrome)
- Lint it: `npm run lint` (the pre-commit hook runs this)
- Publish it: merge to `main`. GitHub Actions uploads `site/` to GitHub Pages.
