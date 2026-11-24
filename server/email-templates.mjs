// Shared transactional layout. Plain HTML avoids adding a second rendering stack.
export const emailKinds = ['confirmation', 'invitation', 'reminder', 'summary', 'recovery', 'email_change', 'security_alert'];
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy = {
 fr: {
  confirmation: ['Confirmez votre adresse e-mail', 'BIENVENUE', 'Votre maison commence ici.', 'Encore une étape avant de partager les petits gestes du quotidien.', 'Confirmez votre adresse pour créer ou rejoindre votre foyer.', 'Confirmer mon adresse', 'Si vous n’avez pas créé de compte, vous pouvez ignorer cet e-mail.'],
  invitation: ['Votre invitation à rejoindre un foyer', 'INVITATION', 'Une place vous attend.', 'Vous êtes invité à rejoindre votre foyer sur Tidykinly.', 'Un espace pour entretenir la maison ensemble et reconnaître les efforts de chacun.', 'Consulter l’invitation', 'Invitation valable 7 jours, utilisable une seule fois. En créant votre compte depuis ce lien, l’adresse invitée est confirmée sans second e-mail si vous la conservez. Si vous la modifiez, une confirmation sera nécessaire. Connectez-vous si vous avez déjà un compte. Rejoindre le foyer nécessite votre acceptation. Si vous ne l’attendiez pas, ignorez cet e-mail.'],
  reminder: ['Des tâches attendent votre foyer', 'AU FIL DES JOURS', 'Un petit geste, à votre rythme.', 'Quelques tâches sont arrivées à échéance. Choisissez celle qui vous convient.', 'Chacun peut participer à son rythme.', 'Voir les tâches', 'Vous recevez ce rappel selon vos préférences e-mail.'],
  summary: ['Votre semaine avec Tidykinly', 'VOTRE SEMAINE', 'Chaque geste a compté.', 'Voici les contributions de votre foyer cette semaine. Merci à chacun !', 'Les points provisoires peuvent évoluer.', 'Voir le bilan', 'Ce bilan est un instantané au moment de l’envoi.'],
  recovery: ['Réinitialisez votre mot de passe', 'VOTRE COMPTE', 'Un nouveau départ, en sécurité.', 'Une réinitialisation du mot de passe a été demandée pour votre compte.', 'Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe.', 'Choisir un nouveau mot de passe', 'Si cette demande ne vient pas de vous, ignorez cet e-mail.'],
  email_change: ['Confirmez votre nouvelle adresse', 'VOTRE COMPTE', 'Gardons le contact.', 'Vous avez demandé à changer l’adresse e-mail de votre compte.', 'Confirmez ce changement pour continuer à recevoir les messages de votre compte.', 'Confirmer le changement', 'Si vous n’êtes pas à l’origine de cette demande, contactez l’assistance.'],
  security_alert: ['Une action de sécurité est requise', 'ADMINISTRATION', 'Une vérification est nécessaire.', 'Une dépendance du dépôt Tidykinly nécessite votre attention.', 'Consultez le rapport GitHub pour examiner la dépendance et le correctif disponible.', 'Consulter l’alerte', 'Notification réservée à l’administrateur.'],
 },
 en: {
  confirmation: ['Confirm your email address', 'WELCOME', 'Your home starts here.', 'One more step before sharing the small gestures of everyday life.', 'Confirm your email address to create or join your household.', 'Confirm my email', 'If you did not create an account, you can ignore this email.'],
  invitation: ['Your household invitation', 'INVITATION', 'There’s a place for you.', 'You are invited to join your household on Tidykinly.', 'A space to care for your home together and recognise everyone’s efforts.', 'Review invitation', 'Valid for 7 days. Can be used once. When you create your account from this link, keeping the invited address confirms it without another email. Changing it requires email confirmation. Sign in if you already have an account. Joining requires your acceptance. If unexpected, ignore this email.'],
  reminder: ['Tasks are due in your household', 'EVERYDAY CARE', 'One small gesture, at your pace.', 'A few tasks are due. Choose one that works for you.', 'Everyone can contribute at their own pace.', 'View tasks', 'You receive this reminder according to your email preferences.'],
  summary: ['Your week with Tidykinly', 'YOUR WEEK', 'Every gesture mattered.', 'Here are this week’s household contributions. Thank you, everyone!', 'Provisional points may change.', 'View summary', 'This summary is a snapshot at the time of sending.'],
  recovery: ['Reset your password', 'YOUR ACCOUNT', 'A fresh start, securely.', 'A password reset was requested for your account.', 'Use the button below to choose a new password.', 'Choose a new password', 'If you did not request this, ignore this email.'],
  email_change: ['Confirm your new email address', 'YOUR ACCOUNT', 'Let’s stay in touch.', 'You requested an email address change for your account.', 'Confirm this change to keep receiving your account messages.', 'Confirm email change', 'If you did not request this, contact support.'],
  security_alert: ['A security action is required', 'ADMINISTRATION', 'A review is needed.', 'A dependency in the Tidykinly repository needs your attention.', 'Review the GitHub report for the affected dependency and available fix.', 'Review alert', 'Administrator notification only.'],
 },
};
function safeUrl(value) {
 const url = new URL(value);
 if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname))) throw new Error('invalid_email_url');
 if (url.username || url.password) throw new Error('invalid_email_url');
 if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('invalid_email_url');
 return url.href;
}
export function notificationEmail({ kind, language = 'fr', origin, actionUrl, householdName, recipientEmail, details = [], preferencesUrl }) {
 if (!emailKinds.includes(kind)) throw new Error('invalid_email_kind');
 const lang = language === 'en' ? 'en' : 'fr';
 const en = lang === 'en';
 const [subject,tag,title,intro,description,action,note] = copy[lang][kind];
 const home = safeUrl(origin);
 const link = safeUrl(actionUrl || home);
 const privacy = safeUrl(new URL('/#privacy',home).href);
 const settings = preferencesUrl ? safeUrl(preferencesUrl) : null;
 if (['reminder','summary'].includes(kind) && !settings) throw new Error('missing_email_preferences_url');
 const lead = kind === 'invitation' && householdName ? (en ? `You are invited to join ${householdName} on Tidykinly.` : `Vous êtes invité à rejoindre ${householdName} sur Tidykinly.`) : intro;
 const rows = [...(recipientEmail ? [(en ? 'Recipient: ' : 'Destinataire : ') + recipientEmail] : []), ...details].slice(0,20).map(String);
 const footer = en ? 'Automated message — please do not reply.' : 'Message automatique — ne pas répondre.';
 const signature = en ? 'See you at home,\nThe Tidykinly team' : 'À bientôt à la maison,\nL’équipe Tidykinly';
 const preferencesLabel = en ? 'Manage preferences' : 'Gérer mes préférences';
 const privacyLabel = en ? 'Privacy and personal data' : 'Confidentialité et données personnelles';
 const text = [title,lead,description,...rows,`${action}: ${link}`,note,signature,footer,`${privacyLabel}: ${privacy}`,...(settings ? [`${preferencesLabel}: ${settings}`] : [])].join('\n\n');
 const html = `<!doctype html><html lang="${lang}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head><body style="margin:0;background:#f7f3eb;color:#183c29;font-family:Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(lead)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffaf3;border-radius:14px"><tr><td style="padding:28px 24px;border-bottom:1px solid #e9e8da;font:bold 28px Georgia,serif"><span aria-hidden="true" style="color:#df8c49;font:normal 42px/0.7 Georgia,serif;vertical-align:baseline">⌃</span><span style="color:#183c29;font:bold 32px/1.2 Arial,sans-serif;letter-spacing:-2px">tidykinly</span></td></tr><tr><td style="padding:28px 24px"><span style="background:#edf0df;color:#405b37;font-size:11px;font-weight:bold;letter-spacing:1px;padding:6px 10px">${escape(tag)}</span><h1 style="font:normal 32px/1.2 Georgia,serif;margin:24px 0 18px">${escape(title)}</h1><p style="font-size:16px;line-height:1.7;color:#53624e">${escape(lead)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:18px;background:#f1f0df;border-left:3px solid #d99a59;font-size:15px;line-height:1.7">${escape(description)}${rows.map(row=>`<p style="margin:12px 0 0">${escape(row)}</p>`).join('')}</td></tr></table><div style="height:24px;line-height:24px">&nbsp;</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#1d572f" style="border-radius:9px"><a href="${escape(link)}" style="display:block;padding:16px 18px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px">${escape(action)}</a></td></tr></table><p style="font-size:12px;line-height:1.7;color:#66705e">${escape(note)}</p><p style="font-size:12px;line-height:1.7;color:#66705e">${en?'Button not working? Use your link:':'Le bouton ne fonctionne pas ? Retrouvez votre lien :'}<br><a href="${escape(link)}" style="color:#285d36;word-break:break-all">${escape(link)}</a></p><p style="font:italic 18px/1.5 Georgia,serif">${escape(signature).replaceAll('\n','<br>')}</p></td></tr></table><p style="max-width:600px;font-size:11px;line-height:1.8;color:#66705e">${escape(footer)}<br><a href="${escape(privacy)}" style="color:#53624e">${privacyLabel}</a>${settings?` · <a href="${escape(settings)}" style="color:#53624e">${preferencesLabel}</a>`:''}</p></td></tr></table></body></html>`;
 return { subject, html, text };
}
