# Tidykinly instructions

- Read the [PRD](PRD.md) before scoping, designing, or implementing a product change.
- Update `PRD.md` throughout iterations. Record confirmed requirements and tradeoffs, update affected scenarios, and log changes in the decision journal. Keep pending proposals under open decisions.
- Obtain PRD approval before creating the three mockups. Wait for the selection and approval of a mockup before implementation.
- Respect the PRD's V1 and V2 scope. Design for V2 extensions. Restrict commercial features and content to adults.
- Design a responsive French-English web experience that can support additional languages.
- Write the codebase, developer documentation (including README.md), and code comments in English. Keep user-facing copy localized in French and English. Product specifications and historical design mockups may retain their original language.
- Use Supabase for data and authentication, GitHub for source code and CI/CD, and Vercel for hosting. Cover each feature with technical and functional tests.
- Use `dev` for local Docker/Supabase preproduction and deploy only `main` to Vercel production. Delete feature branches after their changes reach production. Display the SemVer version and **Préprod** badge in preproduction.
- Integrate security from the design stage. Enforce permissions and household isolation on the server. Include available component and dependency updates with each feature, and provide a daily GitHub Action for vulnerability alerts.
- When user testing is needed, start or reuse the local development server, verify that it responds, and give the user its URL. Keep it running for their testing session.
