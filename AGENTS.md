# Tidykinly instructions

- For every interface change, including small fixes, read and apply the [Tidykinly UX/UI skill](.cursor/skills/tidykinly-ux-ui/SKILL.md) before editing. Complete its relevant interaction, accessibility, responsive and localization checks before handing the interface back for user testing.

- Read the [PRD](PRD.md) before scoping, designing, or implementing a product change.
- Update `PRD.md` throughout iterations. Record confirmed requirements and tradeoffs, update affected scenarios, and log changes in the decision journal. Keep pending proposals under open decisions.
- The three-mockup requirement applied only to the original website design. Propose one visual prototype by default; create multiple alternatives only when explicitly requested. Wait for prototype approval before implementing its design.
- Respect the PRD's V1 and V2 scope. Design for V2 extensions. Restrict commercial features and content to adults.
- Design a responsive French-English web experience that can support additional languages.
- Write the codebase, developer documentation (including README.md), and code comments in English. Keep user-facing copy localized in French and English. Product specifications and historical design mockups may retain their original language.
- Use Supabase for data and authentication, GitHub for source code and CI/CD, and Vercel for hosting. Cover each feature with technical and functional tests.
- Use `dev` for local Docker/Supabase preproduction and deploy only `main` to Vercel production. Delete feature branches after their changes reach production. Display the SemVer version and **Préprod** badge in preproduction.
- Integrate security from the design stage. Enforce permissions and household isolation on the server. Include available component and dependency updates with each feature, and provide a daily GitHub Action for vulnerability alerts.
- When user testing is needed, start or reuse the local development server, verify that it responds, and give the user its URL. Keep it running for their testing session.

- Read [the visual identity](docs/design-system.md) before any visual change. Apply confirmed changes to every affected component, state, page, breakpoint, locale and email surface in the same iteration; update shared styles/templates and the impact map instead of adding one-off exceptions. Keep historical mockups identified as archives. All buttons are shadow-free and keyboard focus uses the shared green token.
- For every requested change, identify all affected behaviors, entry points, shared components, localized copy, tests and documentation. Apply the change consistently across them in the same iteration; report any intentional exclusion or pending rollout explicitly.
