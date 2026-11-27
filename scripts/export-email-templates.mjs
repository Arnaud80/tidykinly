import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { notificationEmail } from '../server/email-templates.mjs';

const localConfigPath = new URL('../supabase/config.toml', import.meta.url);
const productionConfigPath = new URL('../infrastructure/production/supabase/config.toml', import.meta.url);
let localConfig = await readFile(localConfigPath, 'utf8');
let productionConfig = await readFile(productionConfigPath, 'utf8');
function configureTemplate(config, kind, subject) {
  const block = `[auth.email.template.${kind}]\nsubject = ${JSON.stringify(subject)}\ncontent_path = "./supabase/templates/${kind}.html"`;
  const section = new RegExp(`\\[auth\\.email\\.template\\.${kind}\\]\nsubject = [^\n]*\ncontent_path = [^\n]*`);
  return section.test(config) ? config.replace(section, block) : `${config}\n${block}\n`;
}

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
  const subject = `{{ if eq .Data.language "en" }}Tidykinly — ${variants.en.subject}{{ else }}Tidykinly — ${variants.fr.subject}{{ end }}`;
  localConfig = configureTemplate(localConfig, kind, subject);
  if (['confirmation', 'recovery'].includes(kind)) productionConfig = configureTemplate(productionConfig, kind, subject);
  await writeFile(new URL(`${kind}.html`, destination), `{{ if eq .Data.language "en" }}${variants.en.html}{{ else }}${variants.fr.html}{{ end }}\n`);
  if (['confirmation', 'recovery'].includes(kind)) await writeFile(new URL(`${kind}.html`, production), `{{ if eq .Data.language "en" }}${variants.en.html}{{ else }}${variants.fr.html}{{ end }}\n`);
}
await writeFile(localConfigPath, localConfig.trimEnd() + '\n');
await writeFile(productionConfigPath, productionConfig.trimEnd() + '\n');
