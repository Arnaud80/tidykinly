# Invitations and illustration settings prototype

Status: approved design archive; application integration is version 0.10.0. This standalone prototype does not change the application, send email, create accounts or save settings. Fictional recipient data uses the reserved `.test` domain. The signup preview demonstrates the requested prefilled address; secure token resolution remains implementation work.

Serve the repository with `python3 -m http.server 5173 --bind 127.0.0.1` and open `/maquettes/settings-invitations/`. Both languages, responsive cards, keyboard focus and explicit selection are available. The custom-generation block is intentionally schematic; existing production permissions, disclosure and quotas must be preserved during implementation.

## Asset generation

Generated with the built-in image_gen tool, using `public/maquettes/archives/illustrations/warm.png` as a style reference. Assets are saved beside this prototype approved after the v2 interior revision.

- `assets/house-modern.png`: square tactile miniature 3D cutaway dollhouse, two geometric storeys, flat roofs, large windows, light plaster and natural wood, four furnished rooms, sage green and cream, small lush garden, warm lighting, cream background, no people or text.
- `assets/house-contemporary.png`: same miniature cutaway style, compact simple contemporary two-storey home, low pitched slate roof, cream rendered walls, restrained wood and everyday furniture, four readable furnished rooms, small garden, no people or text.

## Implementation impact

Remove shared-code creation and redemption from UI and server/SQL entry points, including existing valid codes. Preserve email invitation listing, revocation, single use, seven-day expiry, recipient confirmation, rate limits and household isolation. Update onboarding, landing, legal storage wording, FR/EN, RPC tests and browser journeys. Resolve invitation email safely from a valid token without putting recipient email into the URL or trusting it for authorization. Keep acceptance explicit after account confirmation and retain form nodes during updates.

Use theme assets for dashboard and settings consistently; preserve custom applied illustrations and owner-only changes. Move custom-home settings immediately after the renamed built-in theme section. Update technical and functional tests, documentation and PRD. Complete the branch/PR workflow and local preproduction validation after visual approval; do not promote or change hosted services without release approval.

## Interior revision (v2)

The owner rejected the similar furnishing of the initial proposals. Current prototype references `assets/house-modern-v2.png` and `assets/house-contemporary-v2.png`; original assets remain archived. Modern interiors use an angular sectional, kitchen island, floating bed and glass shower. Contemporary interiors swap room positions and use a storage bed/desk, compact blue living room, L-shaped kitchen and shower/laundry. Warm-home art is unchanged. Dashboard room controls must match theme-specific room locations during later integration. No application code has been changed. Exact built-in image_gen edit prompts are recorded in `image-prompts-v2.md`.

The original prototype signup text predates the subsequent automatic-confirmation requirement. The live application and shared invitation email are the source of truth for current account behavior.
