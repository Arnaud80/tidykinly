# Public home proposals

The project owner approved the acquisition brief on November 22, 2026. These are three independent static mockups for review. Selecting and approving a proposal is required before implementing the new application landing page.

| Proposal | Direction | Desktop preview | Mobile preview |
| --- | --- | --- | --- |
| Maison ensemble | Warm, illustration-led household introduction | `01-maison-ensemble-desktop.png` | `01-maison-ensemble-mobile.png` |
| Chaque geste compte | Editorial emphasis on recognizing contributions | `02-chaque-geste-desktop.png` | `02-chaque-geste-mobile.png` |
| Le premier pas | Centered hero and guided account/household journey | `03-premier-pas-desktop.png` | `03-premier-pas-mobile.png` |

Open `/maquettes/public-home/index.html` on the local Vite server. Each HTML page has a French/English switch and adapts to the viewport. Account and invitation buttons only show a local preview notice; no backend is called. Legal links point to the existing public legal pages. No selection is persisted.

These proposals reuse `/maquettes/archives/illustrations/warm.png` as a generic concept illustration. They contain no household records, member names, scores, invented testimonials, invented usage statistics, or advertising for the proposed custom-generation feature. No image-generation API or paid service was called to create them. The application still displays its neutral account-access screen pending approval.

`mockups.js` contains localized copy and the three compositions; `mockups.css` contains shared and variant-specific styles. HTML/CSS is the source of truth. `comparison.png` is the rendered gallery. To regenerate all six French screenshots and verify both languages:

```sh
node scripts/render-public-mockups.mjs
```

The script expects the development server on `http://127.0.0.1:5173`. It renders desktop at 1440 px and mobile at 390 px, checks both languages for horizontal overflow and JavaScript errors, and preserves the old dashboard mockups outside this directory.
