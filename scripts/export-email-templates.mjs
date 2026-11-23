import { mkdir, writeFile } from 'node:fs/promises';
import { notificationEmail } from '../server/email-templates.mjs';

// Generate Supabase Go templates from the same layout used for invitations.
const destination = new URL('../supabase/templates/', import.meta.url);
const production = new URL('../infrastructure/production/supabase/templates/', import.meta.url);
await mkdir(production, { recursive: true });
await mkdir(destination, { recursive: true });
for (const kind of ['confirmation', 'recovery', 'email_change']) {
  const variants = {};
  for (const language of ['fr', 'en']) {
    variants[language] = notificationEmail({ kind, language, origin: 'https://email-origin.invalid', actionUrl: 'https://email-action.invalid/' });
    variants[language].html = variants[language].html.replaceAll('https://email-origin.invalid/', '{{ .SiteURL }}/').replaceAll('https://email-action.invalid/', '{{ .ConfirmationURL }}');
  }
  await writeFile(new URL(`${kind}.html`, destination), `{{ if eq .Data.language "en" }}${variants.en.html}{{ else }}${variants.fr.html}{{ end }}\n`);
  if (kind === 'confirmation') await writeFile(new URL('confirmation.html', production), `{{ if eq .Data.language "en" }}${variants.en.html}{{ else }}${variants.fr.html}{{ end }}\n`);
}
