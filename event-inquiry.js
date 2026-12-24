/*
 * Book an Event: the guided inquiry form on events-parties.html (#ei-root).
 * Picking an occasion unfolds only that occasion's questions, and the side card keeps a live estimate.
 * Sends JSON to the Springs Marketing app. The estimate rules mirror lib/event-inquiry.ts there and are
 * checked against the same examples (scripts/fixtures/event-inquiry-examples.json).
 */
(() => {
  'use strict';

  const ENDPOINT = (() => {
    const prod = 'https://springs-marketing.vercel.app/api/event-inquiry';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      const override = new URLSearchParams(window.location.search).get('ei_endpoint');
      if (override) return override;
    }
    return prod;
  })();

  const PRICING = Object.freeze({
    partyPerGuest: 29,
    partyMinGuests: 10,
    fundraiserPerGuest: 29,
    fundraiserShareMinGuests: 30,
    fundraiserShare: 0.3,
    courtHour: 50,
    rentalMinCourts: 2,
    rentalMinHours: 2,
    multiDayCourtHour: 25,
    guestsPerCourtMin: 6, // fewest courts: 6 players per court
    guestsPerCourtMax: 5, // most courts: 5 players per court
    maxClubCourts: 11,
    partyHours: 2,
    introCoach: 100, // flat add-on: a coach runs an intro-to-pickleball lesson
  });

  const NOTE_FULL_CLUB = "A group this size is a full-club event. We'll plan the courts with you.";
  const NOTE_MULTI_DAY = "Multi-day buyouts run as low as $25 per court-hour. We'll send a quote.";
  const NOTE_SHARE = '30 guests unlocks the 30% share.';
  const NOTE_COACH = '+ intro to pickleball lesson with a coach: $100';

  /** Same shape and values as estimateFor() in the Marketing app. `answers` includes `occasion`. */
  function estimate(answers, guests) {
    const a = answers || {};
    const g = typeof guests === 'number' ? guests : null;
    const est = {
      package: null, total: null, qualifier: null,
      courtsMin: null, courtsMax: null, hours: null, shareBack: null, notes: [],
    };

    // Add-on lines. Only the intro lesson coach changes the total (added once the package total is known).
    switch (a.occasion) {
      case 'birthday':
        if (a.coach) est.notes.push(NOTE_COACH);
        if (a.barDrinks) est.notes.push("+ bar drinks: we'll quote this");
        break;
      case 'corporate':
        if (a.coach) est.notes.push(NOTE_COACH);
        if (a.food === 'upgraded') est.notes.push("+ upgraded food: we'll quote this");
        break;
      case 'fundraiser':
        if (a.extras) est.notes.push('+ silent auction and sponsors: yours to add, your nonprofit keeps that revenue');
        break;
      case 'rental':
        if (a.discountGroup && a.discountGroup !== 'none') est.notes.push(`+ ${a.discountGroup} discount available, we'll confirm`);
        break;
    }

    // Courts for a headcount; null when the group needs the whole club.
    const setCourts = (min, max) => {
      if (min > PRICING.maxClubCourts) {
        est.courtsMin = null;
        est.courtsMax = null;
        est.notes.push(NOTE_FULL_CLUB);
        return false;
      }
      est.courtsMin = min;
      est.courtsMax = max;
      return true;
    };
    const headcountCourts = (n) => [
      Math.max(PRICING.rentalMinCourts, Math.ceil(n / PRICING.guestsPerCourtMin)),
      Math.max(PRICING.rentalMinCourts, Math.ceil(n / PRICING.guestsPerCourtMax)),
    ];

    switch (a.occasion) {
      case 'birthday':
      case 'youth':
      case 'corporate': {
        if (a.occasion === 'corporate' && a.food === 'outside') {
          est.package = 'rental';
          est.qualifier = 'starting around';
          est.hours = PRICING.rentalMinHours;
          if (g !== null) {
            const courts = Math.max(PRICING.rentalMinCourts, Math.ceil(g / PRICING.guestsPerCourtMin));
            if (setCourts(courts, courts)) est.total = PRICING.courtHour * courts * est.hours;
          }
          break;
        }
        est.package = 'party';
        est.qualifier = 'about';
        est.hours = PRICING.partyHours;
        if (g !== null) {
          est.total = PRICING.partyPerGuest * Math.max(g, PRICING.partyMinGuests);
          setCourts(...headcountCourts(g));
        }
        break;
      }
      case 'fundraiser': {
        est.package = 'fundraiser';
        est.qualifier = 'about';
        est.hours = PRICING.partyHours;
        if (g !== null) {
          est.total = PRICING.fundraiserPerGuest * g;
          setCourts(...headcountCourts(g));
          if (g >= PRICING.fundraiserShareMinGuests) est.shareBack = Math.round(est.total * PRICING.fundraiserShare);
          else est.notes.push(NOTE_SHARE);
        }
        break;
      }
      case 'rental': {
        est.package = 'rental';
        const courts = Math.max(a.courts, PRICING.rentalMinCourts);
        const hours = Math.max(a.hoursPerDay, PRICING.rentalMinHours);
        est.courtsMin = courts;
        est.courtsMax = courts;
        est.hours = hours;
        if (a.multiDay) {
          est.notes.push(NOTE_MULTI_DAY);
        } else {
          est.qualifier = 'about';
          est.total = PRICING.courtHour * courts * hours;
        }
        break;
      }
      default:
        break;
    }
    if ((a.occasion === 'birthday' || a.occasion === 'corporate') && a.coach && est.total !== null) est.total += PRICING.introCoach;
    return est;
  }

  window.SpringsEventInquiry = { estimate, PRICING, ENDPOINT };

  const root = document.getElementById('ei-root');
  if (!root) return;

  // ---------- content ----------

  const ICONS = {
    birthday: '<path d="M4 21h16"/><path d="M5 21v-6.5A2.5 2.5 0 0 1 7.5 12h9a2.5 2.5 0 0 1 2.5 2.5V21"/><path d="M5 16.5c1.4 1 2.8 1 4.2 0s2.8-1 4.2 0 2.8 1 4.2 0"/><path d="M12 12V8.5"/><path d="M12 6c.9-.8.9-1.9 0-3-.9 1.1-.9 2.2 0 3z"/>',
    corporate: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A2.5 2.5 0 0 1 11 3h2a2.5 2.5 0 0 1 2.5 2.5V7"/><path d="M3 13h18"/>',
    fundraiser: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
    rental: '<rect x="4.5" y="3" width="15" height="18" rx="1.5"/><path d="M4.5 12h15"/><path d="M4.5 9h15M4.5 15h15"/><path d="M12 3v6M12 15v6"/>',
    youth: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.8c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9V11"/><path d="M21.5 9v5.5"/>',
    other: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  };
  const icon = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

  const OCCASIONS = [
    { id: 'birthday', label: 'Birthday &amp; Celebration', text: 'Birthday & Celebration', desc: 'Birthdays, anniversaries and family get-togethers.', legend: 'About the celebration', guests: 'How many guests?' },
    { id: 'corporate', label: 'Corporate &amp; Team Outing', text: 'Corporate & Team Outing', desc: 'Team building, client nights and office parties.', legend: 'About your team', guests: 'How many people?' },
    { id: 'fundraiser', label: 'Fundraiser', text: 'Fundraiser', desc: 'Raise money for a cause. Your nonprofit earns 30% of registrations.', legend: 'About your fundraiser', guests: 'Expected turnout' },
    { id: 'rental', label: 'Private Tournament / Court Rental', text: 'Private Tournament / Court Rental', desc: 'Courts by the hour, up to a multi-day buyout.', legend: 'Courts and timing' },
    { id: 'youth', label: 'School &amp; Youth Group', text: 'School & Youth Group', desc: 'Classes, teams, camps and clubs.', legend: 'About your group', guests: 'Headcount, kids and adults' },
    { id: 'other', label: 'Something Else', text: 'Something Else', desc: 'Have a different idea? Tell us about it.', legend: 'Tell us more', guests: 'Headcount' },
  ];
  const OCC = Object.fromEntries(OCCASIONS.map((o) => [o.id, o]));
  const PACKAGE_LABEL = { party: 'Party Package', fundraiser: 'Nonprofit Fundraiser', rental: 'Court Rental' };
  const CLUBS = {
    west: { name: 'Springs Pickleball West', short: 'West', phone: '(719) 357-5454', tel: '+17193575454', email: 'west@springspickleball.com' },
    east: { name: 'Springs Pickleball East', short: 'East', phone: '(719) 357-5199', tel: '+17193575199', email: 'east@springspickleball.com' },
  };
  const CLUB_LABEL = { west: 'West', east: 'East', either: 'Whichever fits' };
  const TIME_LABEL = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', flexible: 'Flexible' };
  const GUESTS_MSG = 'Enter a whole number of guests from 1 to 500, or pick Not sure yet.';
  const DASH = '–';

  // ---------- markup ----------

  const OPT = ' <span class="ei-opt">Optional</span>';
  const MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const CHECK = '<svg class="ei-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function field(id, wire, name, label, o = {}) {
    const common = `id="${id}" name="${name}" maxlength="${o.max || 120}" autocomplete="${o.ac || 'off'}"${o.placeholder ? ` placeholder="${o.placeholder}"` : ''}${o.hint ? ` aria-describedby="${id}-hint"` : ''}`;
    const control = o.area
      ? `<textarea ${common} rows="${o.rows || 4}"></textarea>`
      : `<input ${common} type="${o.type || 'text'}"${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}>`;
    return `<div class="ei-field${o.cls ? ` ${o.cls}` : ''}" data-ei-for="${wire}">
      <label for="${id}">${label}${o.optional ? OPT : ''}</label>${control}${o.hint ? `<p class="ei-hint" id="${id}-hint">${o.hint}</p>` : ''}
    </div>`;
  }

  function stepper(id, wire, name, label, o) {
    return `<div class="ei-field" data-ei-for="${wire}">
      <label for="${id}">${label}</label>
      <div class="ei-stepper">
        <button type="button" class="ei-step" data-ei-step="-1" data-ei-target="${id}" tabindex="-1" aria-label="${o.less}">${MINUS}</button>
        <input id="${id}" name="${name}" type="number" inputmode="${o.step % 1 ? 'decimal' : 'numeric'}" min="${o.min}" max="${o.max}" step="${o.step}"${o.value != null ? ` value="${o.value}"` : ''}${o.hint ? ` aria-describedby="${id}-hint"` : ''}>
        <button type="button" class="ei-step" data-ei-step="1" data-ei-target="${id}" tabindex="-1" aria-label="${o.more}">${PLUS}</button>
        ${o.unit ? `<span class="ei-unit" aria-hidden="true">${o.unit}</span>` : ''}
      </div>${o.hint ? `<p class="ei-hint" id="${id}-hint">${o.hint}</p>` : ''}
    </div>`;
  }

  /** A set of radio or checkbox chips. With a legend it is its own fieldset; without, the group's legend names it. */
  function chips(wire, legend, items, o = {}) {
    const type = o.type || 'radio';
    const body = items.map(([name, value, text, checked]) =>
      `<label class="ei-chip"><input type="${type}" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${type === 'checkbox' ? CHECK : ''}${text}</span></label>`).join('');
    return legend
      ? `<fieldset class="ei-q" data-ei-for="${wire}"><legend>${legend}${o.optional ? OPT : ''}</legend><div class="ei-chips">${body}</div></fieldset>`
      : `<div class="ei-q" data-ei-for="${wire}"><div class="ei-chips">${body}</div></div>`;
  }

  const legend = (n, text, sub) => `<legend class="ei-legend"><span class="ei-num" aria-hidden="true">${n}</span><span class="ei-legend-text">${text}${sub ? `<span class="ei-legend-sub">${sub}</span>` : ''}</span></legend>`;

  const QUESTIONS = {
    birthday: `
      <div class="ei-pair">
        ${field('ei-honoree', 'answers.honoree', 'honoree', 'Who are we celebrating?', { placeholder: 'Their name' })}
        ${field('ei-age', 'answers.age', 'age', 'Turning what age?', { optional: true, cls: 'ei-narrow' })}
      </div>
      <div data-ei-slot></div>
      ${chips('answers.addons', 'Add-ons', [['coach', 'yes', 'Intro to pickleball lesson with a coach (+$100)'], ['barDrinks', 'yes', 'Bar drinks for the adults']], { type: 'checkbox', optional: true })}`,
    corporate: `
      ${field('ei-company', 'answers.company', 'company', 'Company name', { ac: 'organization' })}
      <div data-ei-slot></div>
      ${chips('answers.teamBuilding', 'Team-building run by us, or just courts?', [['teamBuilding', 'run', 'Run it for us'], ['teamBuilding', 'courts', 'Just the courts']])}
      ${chips('answers.food', 'Food', [['food', 'pizza', 'Pizza package'], ['food', 'upgraded', 'Upgraded food'], ['food', 'outside', 'Outside catering']])}
      ${chips('answers.addons', 'Add-ons', [['coach', 'yes', 'Intro to pickleball lesson with a coach (+$100)']], { type: 'checkbox', optional: true })}`,
    fundraiser: `
      ${field('ei-nonprofit', 'answers.nonprofit', 'nonprofit', 'Nonprofit name', { ac: 'organization' })}
      <div data-ei-slot></div>
      ${chips('answers.format', 'Format', [['format', 'open_play', 'Open play'], ['format', 'king', 'King of the court'], ['format', 'mini_tournament', 'Mini tournament']])}
      ${chips('answers.extras', 'Silent auction or sponsors?', [['extras', 'yes', "Yes, we'll bring auction items or sponsors"]], { type: 'checkbox', optional: true })}`,
    rental: `
      <div class="ei-pair">
        ${stepper('ei-courts', 'answers.courts', 'courts', 'How many courts?', { min: 1, max: 19, step: 1, value: 2, less: 'Fewer courts', more: 'More courts' })}
        ${stepper('ei-hours', 'answers.hoursPerDay', 'hoursPerDay', 'Hours per day', { min: 1, max: 14, step: 0.5, value: 2, less: 'Fewer hours', more: 'More hours' })}
      </div>
      <p class="ei-hint ei-hint-block">Minimum booking is 2 courts for 2 hours ($200). Paddle and ball rentals are included, plus the Patio or event space for an hour longer than your courts.</p>
      ${chips('answers.multiDay', 'One day or more?', [['multiDay', 'one', 'One day', true], ['multiDay', 'multi', 'Multi-day']])}
      <fieldset class="ei-group ei-sub" data-ei-sub="days" hidden disabled>
        ${stepper('ei-days', 'answers.days', 'days', 'How many days?', { min: 2, max: 7, step: 1, value: 2, less: 'Fewer days', more: 'More days' })}
      </fieldset>
      ${chips('answers.discountGroup', 'Nonprofit or military group?', [['discountGroup', 'none', 'Neither', true], ['discountGroup', 'nonprofit', 'Nonprofit'], ['discountGroup', 'military', 'Military']])}`,
    youth: `
      <div class="ei-pair">
        ${field('ei-group', 'answers.group', 'group', 'School or team name', { ac: 'organization' })}
        ${field('ei-ages', 'answers.ages', 'ages', 'Ages', { optional: true, placeholder: 'e.g. 10 to 12', cls: 'ei-narrow' })}
      </div>
      <div data-ei-slot></div>
      ${chips('answers.experience', 'How many have played before?', [['experience', 'none', 'None yet'], ['experience', 'some', 'Some'], ['experience', 'most', 'Most']])}`,
    other: `
      ${field('ei-picturing', 'answers.picturing', 'picturing', "Tell us what you're picturing", { area: true, max: 2000, rows: 4 })}
      <div data-ei-slot></div>`,
  };

  const cardHTML = (name, value, title, desc, art) => `
    <label class="ei-card">
      <input type="radio" name="${name}" value="${value}">
      <span class="ei-card-ui">
        ${art ? `<span class="ei-card-icon">${art}</span>` : ''}
        <span class="ei-card-text"><span class="ei-card-title">${title}</span><span class="ei-card-desc">${desc}</span></span>
        <span class="ei-card-check" aria-hidden="true">${CHECK}</span>
      </span>
    </label>`;

  root.innerHTML = `
  <div class="ei-layout">
    <form class="ei-form" novalidate>
      <div class="ei-progress">
        <div class="ei-progress-track" role="progressbar" aria-label="Inquiry progress" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><span class="ei-progress-fill"></span></div>
        <span class="ei-progress-text" aria-hidden="true"></span>
      </div>

      <fieldset class="ei-lead">
        ${legend(1, 'What are you planning?')}
        <div class="ei-q" data-ei-for="occasion">
          <div class="ei-cards">
            ${OCCASIONS.map((o) => cardHTML('occasion', o.id, o.label, o.desc, icon(ICONS[o.id]))).join('')}
          </div>
        </div>
      </fieldset>

      ${OCCASIONS.map((o) => `
      <fieldset class="ei-group" data-ei-group="${o.id}" hidden disabled>
        ${legend(2, o.legend)}
        <div class="ei-group-body">${QUESTIONS[o.id]}</div>
      </fieldset>`).join('')}

      <div class="ei-park" hidden>
        <div class="ei-field ei-guests" data-ei-for="guests">
          <label for="ei-guests" id="ei-guests-label">How many guests?</label>
          <div class="ei-guests-row">
            <div class="ei-stepper">
              <button type="button" class="ei-step" data-ei-step="-1" data-ei-target="ei-guests" tabindex="-1" aria-label="Fewer guests">${MINUS}</button>
              <input id="ei-guests" name="guests" type="number" inputmode="numeric" min="1" max="500" step="1" aria-describedby="ei-guests-hint">
              <button type="button" class="ei-step" data-ei-step="1" data-ei-target="ei-guests" tabindex="-1" aria-label="More guests">${PLUS}</button>
            </div>
            <label class="ei-chip"><input type="checkbox" id="ei-guests-unsure" name="guestsUnsure"><span>${CHECK}Not sure yet</span></label>
          </div>
          <p class="ei-hint" id="ei-guests-hint">Your best guess is fine.</p>
        </div>
      </div>

      <fieldset class="ei-group" data-ei-shared="club" hidden disabled>
        ${legend(3, 'Which club?')}
        <div class="ei-group-body">
          <div class="ei-q" data-ei-for="club">
            <div class="ei-cards ei-cards-club">
              ${cardHTML('club', 'west', 'West', '780 Vondelpark Dr. Up to 60 guests.')}
              ${cardHTML('club', 'east', 'East', '2975 New Center Point. Up to 100 guests.')}
              ${cardHTML('club', 'either', 'Whichever fits', "We'll suggest the better match.")}
            </div>
          </div>
          <p class="ei-callout" data-ei-west-note role="status" hidden>West holds up to 60 guests. East holds up to 100.</p>
        </div>
      </fieldset>

      <fieldset class="ei-group" data-ei-shared="when" hidden disabled>
        ${legend(4, 'When?')}
        <div class="ei-group-body">
          ${chips('dateMode', null, [['dateMode', 'date', 'I have a date'], ['dateMode', 'flexible', 'Still working it out']])}
          <fieldset class="ei-group ei-sub" data-ei-sub="date" hidden disabled>
            <div class="ei-pair">
              <div class="ei-field ei-narrow" data-ei-for="date">
                <label for="ei-date">Date</label>
                <input id="ei-date" name="date" type="date">
              </div>
            </div>
            ${chips('timeOfDay', 'Time of day', [['timeOfDay', 'morning', 'Morning'], ['timeOfDay', 'afternoon', 'Afternoon'], ['timeOfDay', 'evening', 'Evening'], ['timeOfDay', 'flexible', 'Flexible']], { optional: true })}
          </fieldset>
          <fieldset class="ei-group ei-sub" data-ei-sub="flexible" hidden disabled>
            ${field('ei-rough', 'roughWhen', 'roughWhen', 'Roughly when?', { max: 2000, placeholder: 'A month or a season is plenty' })}
          </fieldset>
        </div>
      </fieldset>

      <fieldset class="ei-group" data-ei-shared="note" hidden disabled>
        ${legend(5, 'Anything else we should know?', 'Optional')}
        <div class="ei-group-body">
          <div class="ei-field" data-ei-for="note">
            <label for="ei-note" class="ei-sr">Anything else we should know?</label>
            <textarea id="ei-note" name="note" rows="3" maxlength="2000" placeholder="Themes, accessibility needs, timing, questions"></textarea>
          </div>
        </div>
      </fieldset>

      <fieldset class="ei-group" data-ei-shared="contact" hidden disabled>
        ${legend(6, 'How do we reach you?')}
        <div class="ei-group-body">
          ${field('ei-name', 'name', 'name', 'Your name', { ac: 'name' })}
          <div class="ei-pair ei-pair-even">
            ${field('ei-email', 'email', 'email', 'Email', { type: 'email', ac: 'email', inputmode: 'email' })}
            ${field('ei-phone', 'phone', 'phone', 'Phone', { type: 'tel', ac: 'tel', inputmode: 'tel' })}
          </div>
          ${field('ei-ref', 'referredBy', 'referredBy', 'Who referred you?', { optional: true })}
          <label class="ei-check"><input type="checkbox" id="ei-news" name="newsOptIn"><span class="ei-check-box" aria-hidden="true">${CHECK}</span><span>Email me Springs Pickleball news and offers</span></label>
        </div>
      </fieldset>

      <div class="ei-hp" aria-hidden="true">
        <label for="ei-hp-field">Leave this field empty</label>
        <input id="ei-hp-field" name="ei_hp_field" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      </div>

      <fieldset class="ei-group" data-ei-shared="send" hidden disabled>
        <div class="ei-group-body ei-send">
          <div class="ei-status" role="alert" hidden></div>
          <button type="submit" class="btn ei-submit">Send my inquiry</button>
          <p class="ei-hint">No payment needed. We'll follow up with options and pricing.</p>
        </div>
      </fieldset>
    </form>

    <aside class="ei-side" aria-label="Your event so far">
      <button type="button" class="ei-bar" aria-expanded="false" aria-controls="ei-summary">
        <span class="ei-bar-text"><span class="ei-bar-kicker" data-ei-out="kicker">Your estimate</span><span class="ei-bar-line" data-ei-out="line">Pick an event to start</span></span>
        <span class="ei-bar-toggle"><span data-ei-bar-label>Details</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </button>
      <div class="ei-summary" id="ei-summary">
        <p class="ei-side-kicker">Your event</p>
        <dl class="ei-rows">
          <div><dt>Occasion</dt><dd class="is-empty" data-ei-out="occasion">${DASH}</dd></div>
          <div><dt>Package</dt><dd class="is-empty" data-ei-out="package">${DASH}</dd></div>
          <div><dt>Guests</dt><dd class="is-empty" data-ei-out="guests">${DASH}</dd></div>
          <div><dt>Courts</dt><dd class="is-empty" data-ei-out="courts">${DASH}</dd></div>
          <div><dt>Club</dt><dd class="is-empty" data-ei-out="club">${DASH}</dd></div>
          <div><dt>Date</dt><dd class="is-empty" data-ei-out="date">${DASH}</dd></div>
        </dl>
        <div class="ei-estimate">
          <p class="ei-est-label">Estimate</p>
          <p class="ei-amount" data-ei-out="estimate">${DASH}</p>
          <p class="ei-est-sub" data-ei-out="estimateSub" hidden></p>
        </div>
        <ul class="ei-notes" data-ei-out="notes" hidden></ul>
        <p class="ei-fine">Estimate only. We'll confirm details and final pricing.</p>
      </div>
    </aside>
  </div>
  <p class="ei-sr" aria-live="polite" data-ei-live></p>`;

  // ---------- helpers ----------

  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => Array.from(el.querySelectorAll(sel));
  const form = $('.ei-form');
  const side = $('.ei-side');
  const out = (key) => $(`[data-ei-out="${key}"]`);
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = (n) => `$${n.toLocaleString('en-US')}`;
  const loadedAt = Date.now();
  let startedAt = null;
  let sending = false;

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    const b = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(b);
    else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  let submissionId = uuid();

  function todayDenver() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  $('#ei-date').min = todayDenver();

  /** Unfold or fold a group: height and opacity over 220ms, instant under reduced motion. Folded groups are disabled. */
  function setShown(el, show) {
    if (!el) return;
    const want = show ? '1' : '0';
    if ((el.dataset.eiShown || (el.hidden ? '0' : '1')) === want) return;
    el.dataset.eiShown = want;
    if ('disabled' in el) el.disabled = !show;
    clearTimeout(el._eiTimer);
    const done = () => {
      el.classList.remove('is-animating');
      el.style.height = '';
      el.style.opacity = '';
      el.hidden = !show;
    };
    if (prefersReduced()) { done(); return; }
    const from = el.hidden ? 0 : el.getBoundingClientRect().height;
    el.hidden = false;
    el.classList.add('is-animating');
    el.style.height = `${from}px`;
    el.style.opacity = from ? '1' : '0';
    void el.offsetHeight; // commit the start state
    el.style.height = show ? `${el.scrollHeight}px` : '0px';
    el.style.opacity = show ? '1' : '0';
    el._eiTimer = setTimeout(done, 240);
  }

  const isShown = (el) => !el.closest('[hidden], [data-ei-shown="0"]');

  // ---------- reading the form ----------

  function readState() {
    const pick = (name) => { const el = form.querySelector(`input[name="${name}"]:checked`); return el ? el.value : null; };
    // Birthday and corporate each have a "coach" box; only the one on screen counts.
    const on = (name) => Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).some(isShown);
    const val = (id) => document.getElementById(id).value;
    const str = (id) => val(id).trim();
    const num = (id) => { const s = val(id).trim(); return s === '' ? null : Number(s); };
    const occasion = pick('occasion');
    let answers = null;
    switch (occasion) {
      case 'birthday': answers = { occasion, honoree: str('ei-honoree'), age: str('ei-age'), coach: on('coach'), barDrinks: on('barDrinks') }; break;
      case 'corporate': answers = { occasion, company: str('ei-company'), teamBuilding: pick('teamBuilding'), food: pick('food'), coach: on('coach') }; break;
      case 'fundraiser': answers = { occasion, nonprofit: str('ei-nonprofit'), format: pick('format'), extras: on('extras') }; break;
      case 'rental': {
        const multiDay = pick('multiDay') === 'multi';
        answers = { occasion, courts: num('ei-courts'), hoursPerDay: num('ei-hours'), multiDay, days: multiDay ? num('ei-days') : null, discountGroup: pick('discountGroup') || 'none' };
        break;
      }
      case 'youth': answers = { occasion, group: str('ei-group'), ages: str('ei-ages'), experience: pick('experience') }; break;
      case 'other': answers = { occasion, picturing: str('ei-picturing') }; break;
      default: break;
    }
    const unsure = $('#ei-guests-unsure').checked;
    const guestsRaw = str('ei-guests');
    const dateMode = pick('dateMode');
    return {
      occasion, answers, unsure,
      guests: occasion === 'rental' || unsure || guestsRaw === '' ? null : Number(guestsRaw),
      club: pick('club'),
      dateMode,
      date: dateMode === 'date' ? (val('ei-date') || null) : null,
      timeOfDay: dateMode === 'date' ? pick('timeOfDay') : null,
      roughWhen: dateMode === 'flexible' ? str('ei-rough') : null,
      note: str('ei-note') || null,
      name: str('ei-name'),
      email: str('ei-email'),
      phone: str('ei-phone'),
      referredBy: str('ei-ref') || null,
      newsOptIn: $('#ei-news').checked,
      website: val('ei-hp-field'), // the honeypot; sent to the server under the key `website`
    };
  }

  function wireBody(s) {
    const answers = Object.assign({}, s.answers);
    delete answers.occasion;
    return {
      occasion: s.occasion, answers,
      guests: s.occasion === 'rental' ? null : s.guests,
      club: s.club, dateMode: s.dateMode, date: s.date, timeOfDay: s.timeOfDay, roughWhen: s.roughWhen,
      note: s.note, name: s.name, email: s.email, phone: s.phone, referredBy: s.referredBy,
      newsOptIn: s.newsOptIn, website: s.website,
      elapsedMs: Date.now() - (startedAt || loadedAt),
      submissionId,
    };
  }

  // ---------- validation (same rules and wording as parseInquiry on the server) ----------

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneOk = (raw) => { const d = String(raw).replace(/\D/g, ''); return d.length === 10 || (d.length === 11 && d[0] === '1'); };
  function realDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  }

  function validate(s) {
    const e = {};
    const text = (key, value, required, max = 120) => {
      const v = (value || '').trim();
      if (!v && required) e[key] = required;
      else if (v.length > max) e[key] = `Keep this under ${max.toLocaleString('en-US')} characters.`;
    };
    const chosen = (key, value, msg) => { if (!value) e[key] = msg; };
    const a = s.answers || {};
    if (!s.occasion) e.occasion = 'Pick what kind of event this is.';
    switch (s.occasion) {
      case 'birthday':
        text('answers.honoree', a.honoree, "Tell us who we're celebrating.");
        text('answers.age', a.age);
        break;
      case 'corporate':
        text('answers.company', a.company, 'Add your company name.');
        chosen('answers.teamBuilding', a.teamBuilding, 'Pick how you want to run it.');
        chosen('answers.food', a.food, 'Pick a food option.');
        break;
      case 'fundraiser':
        text('answers.nonprofit', a.nonprofit, "Add the organization you're raising money for.");
        chosen('answers.format', a.format, 'Pick a format.');
        break;
      case 'rental':
        if (typeof a.courts !== 'number' || !Number.isInteger(a.courts) || a.courts < 1 || a.courts > 19) e['answers.courts'] = 'Pick between 1 and 19 courts.';
        if (typeof a.hoursPerDay !== 'number' || a.hoursPerDay < 1 || a.hoursPerDay > 14 || (a.hoursPerDay * 2) % 1 !== 0) e['answers.hoursPerDay'] = 'Pick between 1 and 14 hours, in half hours.';
        if (a.multiDay && (typeof a.days !== 'number' || !Number.isInteger(a.days) || a.days < 2 || a.days > 7)) e['answers.days'] = 'Pick between 2 and 7 days.';
        break;
      case 'youth':
        text('answers.group', a.group, 'Add the name of your school or group.');
        text('answers.ages', a.ages);
        chosen('answers.experience', a.experience, 'Pick an experience level.');
        break;
      case 'other':
        text('answers.picturing', a.picturing, "Tell us what you're picturing.", 2000);
        break;
      default:
        break;
    }
    // The server reads a missing headcount as "Not sure yet"; here we ask for one or the other.
    if (s.occasion && s.occasion !== 'rental' && !s.unsure) {
      const g = s.guests;
      if (g === null || !Number.isInteger(g) || g < 1 || g > 500) e.guests = GUESTS_MSG;
    }
    chosen('club', s.club, 'Pick a club.');
    if (!s.dateMode) e.dateMode = "Pick a date or tell us you're flexible.";
    else if (s.dateMode === 'date') {
      const d = s.date || '';
      if (!d) e.date = 'Pick a date.';
      else if (!realDate(d)) e.date = "That date isn't a real date. Use the date picker.";
      else if (d < todayDenver()) e.date = 'Pick a date from today on.';
    } else text('roughWhen', s.roughWhen, "Tell us roughly when you're thinking.", 2000);
    text('note', s.note, null, 2000);
    text('referredBy', s.referredBy);
    text('name', s.name, 'Add your name.');
    if (s.name && !/\p{L}/u.test(s.name)) e.name = 'Add your name.';
    text('email', s.email, 'Add an email we can reach you at.');
    if (s.email && !e.email && !EMAIL_RE.test(s.email.toLowerCase())) e.email = "That email doesn't look right.";
    text('phone', s.phone, 'Add a phone number we can reach you at.');
    if (s.phone && !e.phone && !phoneOk(s.phone)) e.phone = "That phone number doesn't look right. Use a 10-digit US number.";
    return e;
  }

  /** Required answers on the current path, for the progress bar. */
  function requiredKeys(s) {
    const keys = ['occasion'];
    const per = {
      birthday: ['answers.honoree', 'guests'],
      corporate: ['answers.company', 'guests', 'answers.teamBuilding', 'answers.food'],
      fundraiser: ['answers.nonprofit', 'guests', 'answers.format'],
      rental: ['answers.courts', 'answers.hoursPerDay'].concat(s.answers && s.answers.multiDay ? ['answers.days'] : []),
      youth: ['answers.group', 'guests', 'answers.experience'],
      other: ['answers.picturing', 'guests'],
    };
    if (s.occasion) keys.push(...per[s.occasion]);
    keys.push('club', 'dateMode');
    if (s.dateMode === 'date') keys.push('date');
    if (s.dateMode === 'flexible') keys.push('roughWhen');
    keys.push('name', 'email', 'phone');
    return keys;
  }

  // ---------- inline errors ----------

  const wrapperFor = (key) => $$(`[data-ei-for="${key}"]`).find(isShown) || null;

  function setError(w, msg) {
    const key = w.dataset.eiFor;
    const errId = `ei-err-${key.replace(/[^a-z0-9]+/gi, '-')}`;
    let p = w.querySelector(':scope > .ei-error');
    if (msg) {
      if (!p) {
        p = document.createElement('p');
        p.className = 'ei-error';
        p.id = errId;
        p.setAttribute('role', 'alert');
        w.appendChild(p);
      }
      if (p.textContent !== msg) p.textContent = msg;
    } else if (p) {
      p.remove();
    }
    w.classList.toggle('has-error', !!msg);
    $$('input:not([type="checkbox"]), textarea', w).forEach((c) => {
      const ids = (c.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== errId);
      if (msg) ids.push(errId);
      if (ids.length) c.setAttribute('aria-describedby', ids.join(' '));
      else c.removeAttribute('aria-describedby');
      if (c.type !== 'radio') {
        if (msg) c.setAttribute('aria-invalid', 'true');
        else c.removeAttribute('aria-invalid');
      }
    });
  }

  /** Show errors on every visible field (keys = null) or only the given keys. Returns keys with no visible field. */
  function applyErrors(errors, keys) {
    const targets = keys ? keys.map(wrapperFor).filter(Boolean) : $$('[data-ei-for]').filter(isShown);
    targets.forEach((w) => setError(w, errors[w.dataset.eiFor] || ''));
    return Object.keys(errors).filter((k) => !wrapperFor(k));
  }

  function focusFirstError() {
    const w = $$('[data-ei-for].has-error').find(isShown);
    if (!w) return;
    const control = w.querySelector('input:checked') || w.querySelector('input:not([type="checkbox"]):not([tabindex="-1"]), textarea, input');
    if (control) {
      control.focus({ preventScroll: true });
      w.scrollIntoView({ block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth' });
    }
  }

  // ---------- the side card ----------

  function courtsText(est, a) {
    if (est.courtsMin === null) return est.notes.includes(NOTE_FULL_CLUB) ? 'Full club' : DASH;
    const c = est.courtsMin === est.courtsMax
      ? `${est.courtsMin} court${est.courtsMin === 1 ? '' : 's'}`
      : `${est.courtsMin} to ${est.courtsMax} courts`;
    const h = `${est.hours} hour${est.hours === 1 ? '' : 's'}`;
    if (a.occasion === 'rental' && a.multiDay) return `${c}, ${h} a day${a.days ? `, ${a.days} days` : ''}`;
    return `${c}, ${h}`;
  }

  function dateText(s) {
    if (s.dateMode === 'date' && s.date && realDate(s.date)) {
      const [y, m, d] = s.date.split('-').map(Number);
      const label = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      return s.timeOfDay ? `${label} · ${TIME_LABEL[s.timeOfDay]}` : label;
    }
    if (s.dateMode === 'flexible' && s.roughWhen) return s.roughWhen.length > 48 ? `${s.roughWhen.slice(0, 46)}…` : s.roughWhen;
    if (s.dateMode === 'flexible') return 'Still working it out';
    return DASH;
  }

  /** What the side card says, built from the same estimate the server will store. */
  function describe(s) {
    const a = s.answers;
    const d = { occasion: DASH, package: DASH, guests: DASH, courts: DASH, club: s.club ? CLUB_LABEL[s.club] : DASH, date: dateText(s), amount: null, qualifier: null, headline: DASH, sub: '', notes: [], line: 'Pick an event to start', est: null };
    if (!s.occasion) return d;
    d.occasion = OCC[s.occasion].text;
    if (s.occasion !== 'rental') d.guests = s.unsure ? 'Not sure yet' : (Number.isInteger(s.guests) && s.guests > 0 ? `${s.guests} guest${s.guests === 1 ? '' : 's'}` : DASH);

    const rentalReady = s.occasion !== 'rental' || (Number.isFinite(a.courts) && Number.isFinite(a.hoursPerDay) && a.courts > 0 && a.hoursPerDay > 0);
    const guestsOk = s.guests === null || (Number.isInteger(s.guests) && s.guests >= 1 && s.guests <= 500);
    const est = rentalReady ? estimate(a, guestsOk ? s.guests : null) : null;
    d.est = est;
    if (!est) {
      d.package = PACKAGE_LABEL.rental;
      d.headline = 'Add courts and hours';
      d.line = 'Add courts and hours';
      return d;
    }
    d.package = est.package ? PACKAGE_LABEL[est.package] : "We'll suggest one";
    d.courts = courtsText(est, a);
    d.notes = est.notes.slice();

    if (est.total !== null) {
      d.amount = est.total;
      d.qualifier = est.qualifier;
      d.headline = `${est.qualifier} ${money(est.total)}`;
      if (est.package === 'rental' && s.occasion === 'corporate') d.sub = `for ${courtsText(est, a)}`;
      if (est.shareBack !== null) d.sub = `At $${PRICING.fundraiserPerGuest} a ticket your nonprofit gets about ${money(est.shareBack)} back`;
    } else if (s.occasion === 'other') {
      d.headline = "We'll put together a quote";
    } else if (s.occasion === 'rental') {
      d.headline = 'Quote to follow';
    } else if (est.notes.includes(NOTE_FULL_CLUB)) {
      d.headline = "We'll quote a full-club event";
    } else {
      d.headline = s.unsure ? 'Add a headcount when you know it' : 'Add a headcount to see it';
    }

    if (est.package === 'party' && est.total !== null) d.notes.unshift('2 hours of courts, 3 hours of party room.');
    if (est.package === 'rental' && est.hours) d.notes.unshift(`Paddle and ball rentals included. Patio or event space for ${est.hours + 1} hours${a.occasion === 'rental' && a.multiDay ? ' a day' : ''}.`);
    if (s.occasion === 'corporate' && a.food === 'outside') d.notes.unshift('Outside catering books as a court rental.');
    if (s.occasion === 'rental' && (a.courts < PRICING.rentalMinCourts || a.hoursPerDay < PRICING.rentalMinHours)) d.notes.unshift('Priced at the 2-court, 2-hour minimum.');

    d.line = d.amount !== null ? `${d.headline} · ${d.package}` : d.headline;
    return d;
  }

  const amountEl = out('estimate');
  let shownAmount = null;
  let tween = 0;
  function paintAmount(qualifier, amount, headline) {
    cancelAnimationFrame(tween);
    const settle = (n) => {
      amountEl.innerHTML = '';
      const q = document.createElement('span');
      q.className = 'ei-amount-q';
      q.textContent = `${qualifier} `;
      const v = document.createElement('span');
      v.className = 'ei-amount-v';
      v.textContent = money(n);
      amountEl.append(q, v);
    };
    if (amount === null) {
      amountEl.textContent = headline;
      amountEl.classList.add('is-empty');
      shownAmount = null;
      return;
    }
    amountEl.classList.remove('is-empty');
    const from = shownAmount;
    shownAmount = amount;
    if (from === null || from === amount || prefersReduced()) { settle(amount); bump(); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 280);
      const eased = 1 - Math.pow(1 - k, 3);
      settle(Math.round(from + (amount - from) * eased));
      if (k < 1) tween = requestAnimationFrame(step);
    };
    tween = requestAnimationFrame(step);
    bump();
  }
  function bump() {
    if (prefersReduced()) return;
    amountEl.classList.remove('is-bump');
    void amountEl.offsetWidth;
    amountEl.classList.add('is-bump');
  }

  let liveTimer = 0;
  let lastLine = '';
  let lastPaint = '';
  function render() {
    const s = readState();
    const d = describe(s);
    ['occasion', 'package', 'guests', 'courts', 'club', 'date'].forEach((k) => {
      const el = out(k);
      if (el.textContent !== d[k]) {
        el.textContent = d[k];
        el.classList.toggle('is-empty', d[k] === DASH);
        el.classList.remove('is-fresh');
        if (d[k] !== DASH && !prefersReduced()) { void el.offsetWidth; el.classList.add('is-fresh'); }
      }
    });
    const lineEl = out('line');
    const barLine = s.occasion ? d.headline : d.line;
    if (lineEl.textContent !== barLine) lineEl.textContent = barLine;
    out('kicker').textContent = d.package !== DASH ? d.package : 'Your estimate';
    const paintKey = `${d.qualifier}|${d.amount}|${d.headline}`;
    if (paintKey !== lastPaint) { lastPaint = paintKey; paintAmount(d.qualifier, d.amount, d.headline); }
    const sub = out('estimateSub');
    sub.textContent = d.sub;
    sub.hidden = !d.sub;
    const notes = out('notes');
    const html = d.notes.map((n) => `<li>${n.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</li>`).join('');
    if (notes.innerHTML !== html) notes.innerHTML = html;
    notes.hidden = !d.notes.length;

    // West capacity note
    setShown($('[data-ei-west-note]'), s.occasion !== null && s.occasion !== 'rental' && Number.isInteger(s.guests) && s.guests > 60);

    // progress
    const errors = validate(s);
    const keys = requiredKeys(s);
    const done = keys.filter((k) => !errors[k]).length;
    const bar = $('.ei-progress-track');
    bar.setAttribute('aria-valuemax', String(keys.length));
    bar.setAttribute('aria-valuenow', String(done));
    bar.setAttribute('aria-valuetext', `${done} of ${keys.length} answered`);
    $('.ei-progress-fill').style.transform = `scaleX(${keys.length ? done / keys.length : 0})`;
    $('.ei-progress-text').textContent = s.occasion ? `${done} of ${keys.length}` : '';
    root.classList.toggle('is-complete', done === keys.length);

    // a calm announcement of the estimate for screen readers
    if (d.line !== lastLine) {
      lastLine = d.line;
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => { if (s.occasion) $('[data-ei-live]').textContent = `Estimate: ${d.line}`; }, 900);
    }
    return { s, d };
  }

  // ---------- occasion switching ----------

  const park = $('.ei-park');
  const guestsField = $('.ei-guests');
  let current = null;

  function selectOccasion(id) {
    if (!OCC[id] || id === current) return;
    if (!startedAt) startedAt = Date.now();
    const prev = current;
    current = id;
    const radio = $(`input[name="occasion"][value="${id}"]`);
    if (!radio.checked) radio.checked = true;
    if (prev) setShown($(`[data-ei-group="${prev}"]`), false);
    const group = $(`[data-ei-group="${id}"]`);
    const slot = $('[data-ei-slot]', group);
    if (slot) {
      slot.appendChild(guestsField);
      $('#ei-guests-label').textContent = OCC[id].guests;
    } else {
      park.appendChild(guestsField);
    }
    setShown(group, true);
    ['club', 'when', 'note', 'contact', 'send'].forEach((k) => setShown($(`[data-ei-shared="${k}"]`), true));
    root.classList.add('has-occasion');
    const occ = wrapperFor('occasion');
    if (occ) setError(occ, '');
    render();
  }

  // ---------- events ----------

  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'occasion') { selectOccasion(t.value); return; }
    if (t.name === 'dateMode') {
      setShown($('[data-ei-sub="date"]'), t.value === 'date');
      setShown($('[data-ei-sub="flexible"]'), t.value === 'flexible');
    }
    if (t.name === 'multiDay') setShown($('[data-ei-sub="days"]'), t.value === 'multi');
    if (t.id === 'ei-guests-unsure') {
      const g = $('#ei-guests');
      if (t.checked) { g.dataset.eiKept = g.value; g.value = ''; }
      else if (g.dataset.eiKept) g.value = g.dataset.eiKept;
      g.disabled = t.checked;
      $$('.ei-step', guestsField).forEach((b) => { b.disabled = t.checked; });
      guestsField.classList.toggle('is-unsure', t.checked);
      if (!t.checked) g.focus();
    }
    refreshFieldError(t);
    render();
  });

  form.addEventListener('input', (e) => { refreshFieldError(e.target); render(); });

  /** Once a field shows an error, keep it in step as the visitor fixes it. */
  function refreshFieldError(t) {
    const w = t.closest && t.closest('[data-ei-for]');
    if (!w || !w.classList.contains('has-error')) return;
    const errors = validate(readState());
    setError(w, errors[w.dataset.eiFor] || '');
  }

  form.addEventListener('focusout', (e) => {
    const w = e.target.closest && e.target.closest('[data-ei-for]');
    if (!w || w.dataset.eiFor === 'occasion' || w.dataset.eiFor === 'club' || w.dataset.eiFor === 'dateMode') return;
    if (e.relatedTarget && w.contains(e.relatedTarget)) return;
    if (e.target.type === 'radio' || e.target.type === 'checkbox') return;
    const errors = validate(readState());
    setError(w, errors[w.dataset.eiFor] || '');
  });

  form.addEventListener('click', (e) => {
    const b = e.target.closest('.ei-step');
    if (!b || b.disabled) return;
    const input = document.getElementById(b.dataset.eiTarget);
    const step = Number(input.step) || 1;
    const min = Number(input.min);
    const max = Number(input.max);
    const cur = input.value === '' ? null : Number(input.value);
    let next;
    if (cur === null || Number.isNaN(cur)) next = b.dataset.eiStep === '1' ? (input.id === 'ei-guests' ? 10 : min) : null;
    else next = Math.round((cur + Number(b.dataset.eiStep) * step) / step) * step;
    if (next === null) return;
    next = Math.min(max, Math.max(min, next));
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  // Side card as a bottom bar on narrow screens
  const barBtn = $('.ei-bar');
  function setOpen(open) {
    side.classList.toggle('is-open', open);
    barBtn.setAttribute('aria-expanded', String(open));
    $('[data-ei-bar-label]').textContent = open ? 'Hide' : 'Details';
  }
  barBtn.addEventListener('click', () => setOpen(!side.classList.contains('is-open')));
  side.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) { setOpen(false); barBtn.focus(); } });

  // Keep the sticky card clear of the site header and the phone "Book" bar.
  function measure() {
    const header = document.querySelector('.site-header');
    const dock = document.querySelector('.mobile-book-bar');
    root.style.setProperty('--ei-head', `${header ? header.offsetHeight : 0}px`);
    root.style.setProperty('--ei-dock', `${dock && getComputedStyle(dock).display !== 'none' ? dock.offsetHeight : 0}px`);
  }
  measure();
  window.addEventListener('resize', measure, { passive: true });

  // Package buttons: pick the matching card and bring the form into view.
  function scrollToForm() {
    const head = parseFloat(root.style.getPropertyValue('--ei-head')) || 0;
    const y = root.getBoundingClientRect().top + window.scrollY - head - 16;
    window.scrollTo({ top: y, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('[data-ei-occasion]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const id = btn.dataset.eiOccasion;
      if (form.hidden) showForm();
      selectOccasion(id);
      scrollToForm();
      const radio = $(`input[name="occasion"][value="${id}"]`);
      if (radio) radio.focus({ preventScroll: true });
    });
  });

  // ---------- sending ----------

  const status = $('.ei-status');
  const submitBtn = $('.ei-submit');

  function link(href, text) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    return a;
  }
  function clubContact(c) {
    const club = CLUBS[c];
    const frag = document.createDocumentFragment();
    frag.append(`${club.name} at `, link(`tel:${club.tel}`, club.phone), ' or ', link(`mailto:${club.email}`, club.email));
    return frag;
  }
  function showStatus(nodes) {
    status.replaceChildren(...nodes);
    status.hidden = false;
  }
  function showFailure(club) {
    const nodes = ["That didn't go through. Your answers are still here. You can try again, or reach "];
    if (club === 'west' || club === 'east') nodes.push(clubContact(club), '.');
    else nodes.push(clubContact('west'), ', or ', clubContact('east'), '.');
    showStatus(nodes);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    status.hidden = true;
    const s = readState();
    const errors = validate(s);
    applyErrors(errors, null);
    if (Object.keys(errors).length) { focusFirstError(); return; }

    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    let res = null;
    let data = null;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(wireBody(s)),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      data = await res.json().catch(() => null);
    } catch (_) {
      res = null;
    }
    sending = false;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send my inquiry';
    form.removeAttribute('aria-busy');

    if (res && res.ok && data && data.ok) { showDone(s); return; }
    if (res && res.status === 400 && data && data.errors) {
      const leftovers = applyErrors(data.errors, Object.keys(data.errors));
      if (leftovers.length) showStatus([leftovers.map((k) => data.errors[k]).join(' ')]);
      if ($$('[data-ei-for].has-error').some(isShown)) focusFirstError();
      else status.scrollIntoView({ block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth' });
      return;
    }
    if (res && res.status === 429) {
      showStatus([(data && data.message) || "That's a lot of inquiries from one place. Please call us instead."]);
      return;
    }
    showFailure(s.club);
  });

  // ---------- confirmation ----------

  let doneEl = null;
  function showDone(s) {
    const d = describe(s);
    const first = s.name.split(/\s+/)[0];
    doneEl = document.createElement('div');
    doneEl.className = 'ei-done';
    const badge = document.createElement('span');
    badge.className = 'ei-done-badge';
    badge.innerHTML = CHECK;
    const h = document.createElement('h3');
    h.tabIndex = -1;
    h.textContent = `Got it, ${first}.`;
    const p = document.createElement('p');
    p.className = 'ei-done-lead';
    p.textContent = "We'll be in touch within one business day.";
    const dl = document.createElement('dl');
    dl.className = 'ei-recap';
    const rows = [
      ['Event', d.occasion],
      ['Package', d.package],
      s.occasion === 'rental' ? null : ['Guests', d.guests],
      ['Courts', d.courts],
      ['Club', d.club],
      ['When', d.date],
      // Only a dollar amount is worth recapping; "Quote to follow" and the like are left out.
      d.amount !== null ? ['Estimate', d.sub ? `${d.headline} (${d.sub.replace(/^At /, 'at ')})` : d.headline] : null,
      ['Contact', [s.email.toLowerCase(), s.phone].join(' · ')],
    ].filter((r) => r && r[1] && r[1] !== DASH);
    rows.forEach(([k, v]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      row.append(dt, dd);
      dl.append(row);
    });
    const fine = document.createElement('p');
    fine.className = 'ei-fine';
    fine.textContent = "Estimate only. We'll confirm details and final pricing.";
    const call = document.createElement('p');
    call.className = 'ei-done-call';
    call.append('Questions before then? Call West at ', link(`tel:${CLUBS.west.tel}`, CLUBS.west.phone), ' or East at ', link(`tel:${CLUBS.east.tel}`, CLUBS.east.phone), '.');
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn ei-again';
    again.textContent = 'Send another inquiry';
    again.addEventListener('click', () => {
      showForm();
      const r = $('input[name="occasion"]:checked') || $('input[name="occasion"]');
      r.focus();
    });
    doneEl.append(badge, h, p, dl, fine, call, again);
    form.hidden = true;
    side.hidden = true;
    root.classList.add('is-done');
    form.after(doneEl);
    submissionId = uuid(); // that id is used; anything sent from here on is a new inquiry
    scrollToForm();
    h.focus({ preventScroll: true });
  }

  function showForm() {
    if (doneEl) { doneEl.remove(); doneEl = null; }
    form.hidden = false;
    side.hidden = false;
    root.classList.remove('is-done');
    status.hidden = true;
  }

  render();
})();
