// The words a published Form or Newsletter writes, in the page's language (ours: <html lang>, from Page Settings' Language):
// the line under a field (form-errors.js), the (required) mark, the sending label, the default Thank you! and the email
// hint. A language not in the table, or none, reads English. Words the owner wrote are never changed. wordsFor is
// written into the page as text (FORM_ERRORS_SCRIPT), so it keeps its table inside itself.
export function wordsFor(lang) {
  // required, email, min, max, step, invalid, a field with no name, the mark, sending, thanks, the hint, a Date's
  // earliest, latest and weekday (form-date-range.js), and a web address (a Website field). {n} is the field's name,
  // {v} the bound, step, address or day.
  const T = {
    en: ['{n} is required.', '{n} must be an email, like name@example.com.', '{n} must be {v} or more.', '{n} must be {v} or less.', '{n} must be a whole step of {v}.', '{n} is not valid.', 'This field', '(required)', 'Submitting', 'Thank you!', 'Did you mean {v}?', 'Pick a date on or after {v}', 'Pick a date on or before {v}', 'Pick a weekday', '{n} must be a web address, like https://example.com.'],
    es: ['{n} es obligatorio.', '{n} debe ser un correo electrónico, como nombre@ejemplo.com.', '{n} debe ser {v} o más.', '{n} debe ser {v} o menos.', '{n} debe ser un múltiplo de {v}.', '{n} no es válido.', 'Este campo', '(obligatorio)', 'Enviando', '¡Gracias!', '¿Quisiste decir {v}?', 'Elige una fecha a partir del {v}', 'Elige una fecha hasta el {v}', 'Elige un día entre semana', '{n} debe ser una dirección web, como https://ejemplo.com.'],
    fr: ['{n} est obligatoire.', '{n} doit être une adresse e-mail, comme nom@exemple.com.', '{n} doit être au moins {v}.', '{n} doit être au plus {v}.', '{n} doit être un multiple de {v}.', '{n} n’est pas valide.', 'Ce champ', '(obligatoire)', 'Envoi en cours', 'Merci !', 'Vouliez-vous dire {v} ?', 'Choisissez une date à partir du {v}', 'Choisissez une date jusqu’au {v}', 'Choisissez un jour de semaine', '{n} doit être une adresse web, comme https://exemple.com.'],
    de: ['{n} ist erforderlich.', '{n} muss eine E-Mail-Adresse sein, wie name@beispiel.de.', '{n} muss mindestens {v} sein.', '{n} darf höchstens {v} sein.', '{n} muss ein Vielfaches von {v} sein.', '{n} ist ungültig.', 'Dieses Feld', '(erforderlich)', 'Wird gesendet', 'Danke!', 'Meinten Sie {v}?', 'Wählen Sie ein Datum ab dem {v}', 'Wählen Sie ein Datum bis zum {v}', 'Wählen Sie einen Werktag', '{n} muss eine Webadresse sein, wie https://beispiel.de.'],
    pt: ['{n} é obrigatório.', '{n} deve ser um e-mail, como nome@exemplo.com.', '{n} deve ser {v} ou mais.', '{n} deve ser {v} ou menos.', '{n} deve ser um múltiplo de {v}.', '{n} não é válido.', 'Este campo', '(obrigatório)', 'Enviando', 'Obrigado!', 'Você quis dizer {v}?', 'Escolha uma data a partir de {v}', 'Escolha uma data até {v}', 'Escolha um dia útil', '{n} deve ser um endereço web, como https://exemplo.com.'],
    it: ['{n} è obbligatorio.', '{n} deve essere un indirizzo email, come nome@esempio.com.', '{n} deve essere {v} o più.', '{n} deve essere {v} o meno.', '{n} deve essere un multiplo di {v}.', '{n} non è valido.', 'Questo campo', '(obbligatorio)', 'Invio in corso', 'Grazie!', 'Forse intendevi {v}?', 'Scegli una data dal {v} in poi', 'Scegli una data entro il {v}', 'Scegli un giorno feriale', '{n} deve essere un indirizzo web, come https://esempio.com.'],
    nl: ['{n} is verplicht.', '{n} moet een e-mailadres zijn, zoals naam@voorbeeld.nl.', '{n} moet {v} of meer zijn.', '{n} moet {v} of minder zijn.', '{n} moet een veelvoud van {v} zijn.', '{n} is niet geldig.', 'Dit veld', '(verplicht)', 'Bezig met verzenden', 'Bedankt!', 'Bedoelde je {v}?', 'Kies een datum op of na {v}', 'Kies een datum op of voor {v}', 'Kies een weekdag', '{n} moet een webadres zijn, zoals https://voorbeeld.nl.'],
    sv: ['{n} är obligatoriskt.', '{n} måste vara en e-postadress, som namn@exempel.se.', '{n} måste vara {v} eller mer.', '{n} måste vara {v} eller mindre.', '{n} måste vara en multipel av {v}.', '{n} är inte giltigt.', 'Det här fältet', '(obligatoriskt)', 'Skickar', 'Tack!', 'Menade du {v}?', 'Välj ett datum från och med {v}', 'Välj ett datum till och med {v}', 'Välj en vardag', '{n} måste vara en webbadress, som https://exempel.se.'],
    nb: ['{n} er påkrevd.', '{n} må være en e-postadresse, som navn@eksempel.no.', '{n} må være {v} eller mer.', '{n} må være {v} eller mindre.', '{n} må være et multiplum av {v}.', '{n} er ikke gyldig.', 'Dette feltet', '(påkrevd)', 'Sender', 'Takk!', 'Mente du {v}?', 'Velg en dato fra og med {v}', 'Velg en dato til og med {v}', 'Velg en ukedag', '{n} må være en nettadresse, som https://eksempel.no.'],
    da: ['{n} er påkrævet.', '{n} skal være en e-mailadresse, som navn@eksempel.dk.', '{n} skal være {v} eller mere.', '{n} skal være {v} eller mindre.', '{n} skal være et multiplum af {v}.', '{n} er ikke gyldig.', 'Dette felt', '(påkrævet)', 'Sender', 'Tak!', 'Mente du {v}?', 'Vælg en dato fra og med {v}', 'Vælg en dato til og med {v}', 'Vælg en hverdag', '{n} skal være en webadresse, som https://eksempel.dk.'],
    fi: ['{n} on pakollinen.', '{n} on oltava sähköpostiosoite, kuten nimi@esimerkki.fi.', '{n} on oltava vähintään {v}.', '{n} saa olla enintään {v}.', '{n} on oltava luvun {v} monikerta.', '{n} ei ole kelvollinen.', 'Tämä kenttä', '(pakollinen)', 'Lähetetään', 'Kiitos!', 'Tarkoititko {v}?', 'Valitse päivä {v} tai myöhemmin', 'Valitse päivä {v} tai aiemmin', 'Valitse arkipäivä', '{n} on oltava verkko-osoite, kuten https://esimerkki.fi.'],
    pl: ['{n} jest wymagane.', '{n} musi być adresem e-mail, np. imie@przyklad.pl.', '{n} musi wynosić co najmniej {v}.', '{n} może wynosić co najwyżej {v}.', '{n} musi być wielokrotnością {v}.', '{n} jest nieprawidłowe.', 'To pole', '(wymagane)', 'Wysyłanie', 'Dziękujemy!', 'Czy chodziło o {v}?', 'Wybierz datę od {v}', 'Wybierz datę do {v}', 'Wybierz dzień roboczy', '{n} musi być adresem strony, np. https://przyklad.pl.'],
  };
  // Norwegian in any of its tags reads Bokmål.
  const ALIAS = { no: 'nb', nn: 'nb' };
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0];
  const t = T[ALIAS[base] || base] || T.en;
  const fill = (s, n, v) => s.replace('{n}', () => n).replace('{v}', () => v);
  return {
    required: (n) => fill(t[0], n), email: (n) => fill(t[1], n), min: (n, v) => fill(t[2], n, v), max: (n, v) => fill(t[3], n, v),
    step: (n, v) => fill(t[4], n, v), invalid: (n) => fill(t[5], n), field: t[6], req: t[7], sending: t[8], thanks: t[9],
    // The hint around its address, as [before, after]: the address is a button between them (email-hint.js).
    mean: t[10].split('{v}'),
    after: (v) => fill(t[11], '', v), before: (v) => fill(t[12], '', v), weekday: t[13], url: (n) => fill(t[14], n),
    // A day as '3 Dec 2026', in the page's language; English reads day first.
    day: (iso) => { try { return new Date(`${iso}T00:00:00Z`).toLocaleDateString(base === 'en' || !T[ALIAS[base] || base] ? 'en-GB' : lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch { return iso; } },
  };
}
