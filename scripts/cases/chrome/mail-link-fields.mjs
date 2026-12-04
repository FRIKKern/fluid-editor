// scripts/cases/chrome/mail-link-fields.mjs: a pasted email link keeps its fields on reopening. Field names are
// case-blind (Subject, CC), an inherited name such as constructor is no field, and ?to= adds to the address.
import { parseMail, mailHref } from '../../../app/src/link-kinds.js';

export default function mailLinkFields({ errors }) {
  const caps = parseMail('mailto:a@b.com?Subject=Hi&CC=c@d.com');
  if (caps.subject !== 'Hi' || caps.cc !== 'c@d.com') errors.push(`mail fields: capitalised Subject and CC read as subject ${JSON.stringify(caps.subject)}, cc ${JSON.stringify(caps.cc)}`);
  const ctor = parseMail('mailto:a@b.com?constructor=x');
  if (Object.hasOwn(ctor, 'constructor')) errors.push('mail fields: ?constructor=x became an own field');
  const to = parseMail('mailto:a@b.com?to=c@d.com');
  if (to.to !== 'a@b.com,c@d.com') errors.push(`mail fields: ?to=c@d.com gave to ${JSON.stringify(to.to)}, not both addresses`);
  const alone = parseMail('mailto:?to=c@d.com');
  if (alone.to !== 'c@d.com') errors.push(`mail fields: mailto:?to=c@d.com gave to ${JSON.stringify(alone.to)}`);
  const again = parseMail(mailHref(parseMail('mailto:a@b.com?Subject=Hi&CC=c@d.com')));
  if (again.to !== 'a@b.com' || again.subject !== 'Hi' || again.cc !== 'c@d.com') errors.push(`mail fields: mailHref(parseMail(h)) lost a field: ${JSON.stringify(again)}`);
}
