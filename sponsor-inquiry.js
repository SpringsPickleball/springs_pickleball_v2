/*
 * Sponsor inquiry: the guided "build your partnership" form on /become-a-sponsor/ (#si-root).
 * The visitor picks one or more doors (court, events, series) or "Not sure yet", sets quantities, and watches
 * an estimate. Sends JSON to the Springs Marketing app (POST /api/sponsor-inquiry).
 *
 * Mirrors lib/sponsor-inquiry.ts there: the option strings, the validation wording, the price table and the
 * estimate maths (same discount rules, same rounding, same founding cutoff). The client never sends a price;
 * the server recomputes the estimate from the selections. Money is integer cents here, shown as dollars.
 */
(() => {
  'use strict';

  const root = document.getElementById('si-root');
  if (!root) return;

  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const localParam = (name) => (isLocal ? new URLSearchParams(window.location.search).get(name) : null);

  // Local testing only: ?si_endpoint=<url> points the form at a stub, ?si_now=<ISO date> moves the clock.
  const ENDPOINT = localParam('si_endpoint') || 'https://springs-marketing.vercel.app/api/sponsor-inquiry';
  const clock = () => {
    const o = localParam('si_now');
    const t = o ? Date.parse(o) : NaN;
    return Number.isFinite(t) ? new Date(t) : new Date();
  };

  // ---------- price table (cents; same numbers as PRICES in lib/sponsor-inquiry.ts) ----------

  const PRICES = {
    courts: {
      founding: { west: 30000, east: 40000, eastChampionship: 70000 },
      regular: { west: 40000, east: 50000, eastChampionship: 90000 },
    },
    events: { table: 25000, featured: 50000, gold: 100000, court_division: 250000, title: 350000 },
    exclusivity: 15000,
    series: {
      paddleUps: { supporting: 150000, title: 400000 },
      moneyball: { prize: 150000, title: 300000 },
      leagues: { one: 75000, season: 300000 },
      pcol: { division: 75000, title: 350000 },
    },
    bundleSaving: 100000,
    addons: { pass: 10000, freeIntro: 30000, paddleSet: 50000, email: 50000, livestream: 50000, screens: 25000 },
  };
  /** End of 2027-02-28 in America/Denver. Before this instant courts use founding rates. */
  const FOUNDING_UNTIL = new Date('2027-03-01T07:00:00Z');

  // ---------- option strings (exact wire values) ----------

  const INDUSTRIES = [
    'Chiropractic', 'Mortgage & Lending', 'Real Estate', 'Restaurant / Food', 'Fitness / Gym', 'Med Spa',
    'Financial Planning', 'Insurance', 'Legal', 'Home Services', 'Retail / Merchandise / Vendor',
    'Healthcare', 'Auto', 'Other',
  ];
  const GOALS = [
    'Brand awareness', 'Customer acquisition', 'Lead generation', 'Product sampling / demo',
    'Community goodwill', 'Recruiting / hiring', 'Employee perks', 'Client entertainment',
  ];
  const BUDGETS = ['Under $500 / event', '$500 - $2.5K', '$2.5K - $10K', '$10K - $20K', '$20K - $35K', 'Open - recommend'];
  const HOW_HEARD = ['Player referral', 'Member', 'Walk-in', 'Social media', 'Tournament', 'Existing partner', 'Other'];
  const STARTS = [
    { id: 'asap', label: 'As soon as possible' },
    { id: '3_months', label: 'In the next 3 months' },
    { id: 'later_2027', label: 'Later in 2027' },
    { id: 'exploring', label: 'Just exploring' },
  ];
  const CLUBS = [
    { id: 'east', label: 'East' },
    { id: 'west', label: 'West' },
    { id: 'both', label: 'Both' },
  ];
  const INTERESTS = [
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'picklefest', label: 'Picklefest' },
    { id: 'fundraisers', label: 'Fundraisers' },
    { id: 'socials', label: 'Socials' },
  ];

  const LEVELS = [
    { id: 'table', title: 'Table', bullets: ['A table at the event to meet players face to face', 'Your offer or sign-up sheet in front of the crowd'] },
    { id: 'featured', title: 'Featured', bullets: ['Everything in Table', 'Your logo on event signage and in our event posts'] },
    { id: 'gold', title: 'Gold', bullets: ['Everything in Featured', 'Your logo on the event banner and brackets', 'A mention on the event livestream'] },
    { id: 'court_division', title: 'Court or division sponsor', bullets: ['Your name on a court or division at the event', 'Your name in the tournament brackets', 'Recognition at the awards'] },
    { id: 'title', title: 'Title', bullets: ['Your name in the event title', 'Category exclusivity included', 'Top placement on banners, brackets and the livestream'], note: 'Flagship tournaments are $6,000.' },
  ];
  const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));

  const SERIES = [
    {
      key: 'paddleUps', title: 'Paddle Ups', sub: '6 months',
      bullets: ['A weekly night with 65+ players', 'Six months of weekly exposure'],
      opts: [{ v: 'supporting', label: 'Supporting' }, { v: 'title', label: 'Title' }],
    },
    {
      key: 'moneyball', title: 'Moneyball', sub: '6 months',
      bullets: ['Weekly play with our most competitive regulars', 'Prize partner puts your name on the prizes; Title puts it on the series'],
      opts: [{ v: 'prize', label: 'Prize partner' }, { v: 'title', label: 'Title' }],
    },
    {
      key: 'leagues', title: 'Leagues', sub: '',
      bullets: ['Six-week leagues with the same teams every week', 'One league, or every league in a season'],
      opts: [{ v: 'one', label: 'One 6-week league' }, { v: 'season', label: 'Every league in a season' }],
    },
    {
      key: 'pcol', title: 'PCOL', sub: 'per season',
      bullets: ['A team league: 191 players on 24 teams last season', 'Its own site, weekly standings posts and league emails'],
      opts: [{ v: 'division', label: 'Division sponsor' }, { v: 'title', label: 'Title' }],
    },
  ];

  const COURT_COPY = [
    { key: 'west', label: 'West courts', max: 8 },
    { key: 'east', label: 'East courts', max: 9 },
    { key: 'eastChampionship', label: 'East championship courts', max: 2 },
  ];

  const FOUNDING_LINE = 'Founding rate for agreements signed by February 28, 2027, while founding spots last.';
  const ESTIMATE_NOTE = "Estimate only. We'll confirm availability and send a proposal.";
  const DASH = '–';
  const SUBMIT_TEXT = 'Send my inquiry';
  const CONTACT = { email: 'nico@springspickleball.com', phone: '719-964-4748', tel: '17199644748' };

  // ---------- money and the estimate (a line-for-line port of estimate() in lib/sponsor-inquiry.ts) ----------

  const money = (cents) => {
    const c = Math.abs(cents);
    const rem = c % 100;
    return `${cents < 0 ? '-' : ''}$${Math.floor(c / 100).toLocaleString('en-US')}${rem ? `.${String(rem).padStart(2, '0')}` : ''}`;
  };
  const isFounding = () => clock().getTime() < FOUNDING_UNTIL.getTime();
  const plural = (n, one) => (n === 1 ? one : `${one}s`);
  const pct15 = (cents) => Math.round(cents * 0.15);

  function estimate(inq) {
    const founding = isFounding();
    const lines = [];
    if (!inq.doors.includes('unsure')) {
      const monthly = (label, cents) => lines.push({ label, cents, per: 'month' });
      const once = (label, cents) => lines.push({ label, cents, per: 'once' });

      const rates = founding ? PRICES.courts.founding : PRICES.courts.regular;
      const tag = founding ? ' (founding rate)' : '';
      const { west, east, eastChampionship } = inq.courts;
      if (west) monthly(`West court × ${west}${tag}`, west * rates.west);
      if (east) monthly(`East court × ${east}${tag}`, east * rates.east);
      if (eastChampionship) monthly(`East championship court × ${eastChampionship}${tag}`, eastChampionship * rates.eastChampionship);
      const totalCourts = west + east + eastChampionship;
      if (totalCourts >= 3) {
        monthly('Multi-court discount (15%)', -pct15(west * rates.west + east * rates.east + eastChampionship * rates.eastChampionship));
      } else if (east + eastChampionship >= 1 && west >= 1) {
        monthly('Court at each club (15% off West)', -pct15(west * rates.west));
      }

      if (inq.events) {
        const { level, count, exclusivity } = inq.events;
        const base = PRICES.events[level] * count;
        const levelName = { table: 'Table sponsor', featured: 'Featured sponsor', gold: 'Gold sponsor', court_division: 'Court or division sponsor', title: 'Title sponsor' }[level];
        once(`${levelName} × ${count} ${plural(count, 'event')}`, base);
        let discountable = base;
        if (exclusivity && level !== 'title') {
          const ex = PRICES.exclusivity * count;
          once(`Category exclusivity × ${count} ${plural(count, 'event')}`, ex);
          discountable += ex;
        }
        if (count >= 6) once('Season pass (15%)', -pct15(discountable));
      }

      const { paddleUps, moneyball, leagues, pcol } = inq.series;
      if (paddleUps) once(`Paddle Ups, ${paddleUps === 'title' ? 'title' : 'supporting'} sponsor`, PRICES.series.paddleUps[paddleUps]);
      if (moneyball) once(`Moneyball, ${moneyball === 'title' ? 'title' : 'prize partner'}`, PRICES.series.moneyball[moneyball]);
      if (leagues) once(leagues === 'season' ? 'Leagues, every league in a season' : 'Leagues, one 6-week league', PRICES.series.leagues[leagues]);
      if (pcol) once(`PCOL, ${pcol} sponsor`, PRICES.series.pcol[pcol]);
      if (paddleUps === 'title' && leagues === 'season') once('Bundle saving', -PRICES.bundleSaving);

      const a = inq.addons;
      const A = PRICES.addons;
      if (a.passes) monthly(`Unlimited membership pass × ${a.passes}`, a.passes * A.pass);
      if (a.freeIntro) monthly('Free Intro class partner', A.freeIntro);
      if (a.paddleSet) once('Paddle set and group lesson for 4', A.paddleSet);
      if (a.emails) once(`Dedicated email to our list × ${a.emails}`, a.emails * A.email);
      if (a.livestreams) once(`Livestream sponsor × ${a.livestreams} ${plural(a.livestreams, 'tournament')}`, a.livestreams * A.livestream);
      if (a.screens) once(`Venue screens × ${a.screens} ${plural(a.screens, 'event')}`, a.screens * A.screens);
    }
    const monthlyCents = lines.filter((l) => l.per === 'month').reduce((s, l) => s + l.cents, 0);
    const oneTimeCents = lines.filter((l) => l.per === 'once').reduce((s, l) => s + l.cents, 0);
    return { lines, monthlyCents, oneTimeCents, founding };
  }

  // ---------- markup ----------

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OPT = ' <span class="si-opt">Optional</span>';
  const CHECK = '<svg class="si-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICONS = {
    courts: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12 5v14M3 12h18"/>',
    events: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2 2 0 0 0 2 4M16 6h3a2 2 0 0 1-2 4"/><path d="M12 13v4M8.5 20h7"/>',
    series: '<path d="M4 11a8 8 0 0 1 13.5-5.5L20 8"/><path d="M20 4v4h-4"/><path d="M20 13a8 8 0 0 1-13.5 5.5L4 16"/><path d="M4 20v-4h4"/>',
    unsure: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  };
  const icon = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

  const DOORS = [
    { id: 'courts', title: 'Name a court', desc: () => `Your name on a court for a year. From ${money(isFounding() ? PRICES.courts.founding.west : PRICES.courts.regular.west)}/month.` },
    { id: 'events', title: 'Be at our events', desc: () => `A table, a banner or the title at tournaments and socials. From ${money(PRICES.events.table)}.` },
    { id: 'series', title: 'Own a series', desc: () => `Your name on something that happens every week. From ${money(PRICES.series.leagues.one)}.` },
    { id: 'unsure', title: 'Not sure yet', desc: () => "Tell us your goal and budget and we'll recommend a fit." },
  ];
  const DOOR = Object.fromEntries(DOORS.map((d) => [d.id, d]));

  function field(id, wire, label, o = {}) {
    const describedBy = o.hint ? ` aria-describedby="${id}-hint"` : '';
    const common = `id="${id}" name="${o.name || wire}" autocomplete="${o.ac || 'off'}"${o.placeholder ? ` placeholder="${esc(o.placeholder)}"` : ''}${describedBy}`;
    const control = o.area
      ? `<textarea ${common} rows="${o.rows || 4}" maxlength="${o.max || 120}"></textarea>`
      : `<input ${common} type="${o.type || 'text'}" maxlength="${o.max || 120}"${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}>`;
    return `<div class="si-field${o.cls ? ` ${o.cls}` : ''}" data-si-for="${wire}">
        <label for="${id}">${label}${o.optional ? OPT : ''}</label>${control}${o.hint ? `<p class="si-hint" id="${id}-hint">${o.hint}</p>` : ''}
      </div>`;
  }

  function select(id, wire, label, options, o = {}) {
    return `<div class="si-field${o.cls ? ` ${o.cls}` : ''}" data-si-for="${wire}">
        <label for="${id}">${label}${o.optional ? OPT : ''}</label>
        <select id="${id}" name="${wire}" autocomplete="${o.ac || 'off'}"><option value="">${esc(o.empty || 'Select one')}</option>${options.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select>
      </div>`;
  }

  /** Radio or checkbox chips. With a legend the set is its own fieldset. */
  function chips(wire, legendText, items, o = {}) {
    const type = o.type || 'radio';
    const body = items.map((it) =>
      `<label class="si-chip"><input type="${type}" name="${o.name || wire}" value="${esc(it.value)}"${it.checked ? ' checked' : ''}><span>${type === 'checkbox' ? CHECK : ''}${it.html || esc(it.label)}</span></label>`).join('');
    return `<fieldset class="si-q" data-si-for="${wire}"><legend>${legendText}${o.optional ? OPT : ''}</legend><div class="si-chips">${body}</div></fieldset>`;
  }

  const card = (type, name, value, title, inner, art, cls = '') => `
        <label class="si-card ${cls}">
          <input type="${type}" name="${name}" value="${value}">
          <span class="si-card-ui">
            ${art ? `<span class="si-card-icon">${art}</span>` : ''}
            <span class="si-card-text"><span class="si-card-title">${esc(title)}</span>${inner}</span>
            <span class="si-card-check" aria-hidden="true">${CHECK}</span>
          </span>
        </label>`;

  const bullets = (list) => `<ul class="si-bullets">${list.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
  const legend = (text, sub) => `<legend class="si-legend"><span class="si-num" aria-hidden="true"></span><span class="si-legend-text">${text}${sub ? `<span class="si-legend-sub">${sub}</span>` : ''}</span></legend>`;

  /** A number stepper: a real minus button, a typed number input, a real plus button. */
  function stepper(key, label, o = {}) {
    const id = `si-n-${key}`;
    const hint = o.hint ? `<span class="si-step-hint" id="${id}-hint" data-si-hint="${key}">${o.hint}</span>` : '';
    return `<div class="si-stepper" data-si-stepper="${key}">
        <div class="si-step-text"><span class="si-step-label" id="${id}-l">${esc(label)}</span>${hint}</div>
        <div class="si-step-ctl">
          <button type="button" class="si-step-btn" data-si-delta="-1" data-si-target="${key}" aria-label="Fewer ${esc(o.what || label)}" aria-controls="${id}"><span aria-hidden="true">&minus;</span></button>
          <input class="si-num-input" type="number" id="${id}" name="${key}" inputmode="numeric" min="${o.min || 0}" max="${o.max}" step="1" value="${o.value === undefined ? (o.min || 0) : o.value}" aria-labelledby="${id}-l"${o.hint ? ` aria-describedby="${id}-hint"` : ''} autocomplete="off">
          <button type="button" class="si-step-btn" data-si-delta="1" data-si-target="${key}" aria-label="More ${esc(o.what || label)}" aria-controls="${id}"><span aria-hidden="true">+</span></button>
        </div>
      </div>`;
  }

  const checkRow = (id, name, label, price) =>
    `<label class="si-check"><input type="checkbox" id="${id}" name="${name}"><span class="si-check-box" aria-hidden="true">${CHECK}</span><span class="si-check-text">${label}<span class="si-check-price">${price}</span></span></label>`;

  const seriesGroup = (g) => {
    const items = [{ value: '', label: 'None', checked: true }].concat(
      g.opts.map((op) => ({ value: op.v, html: `${esc(op.label)}<span class="si-chip-tag">${money(PRICES.series[g.key][op.v])}</span>` })));
    return `<div class="si-series">
          <h3 class="si-series-title">${esc(g.title)}${g.sub ? ` <span class="si-legend-sub">${esc(g.sub)}</span>` : ''}</h3>
          ${bullets(g.bullets)}
          <div class="si-chips" role="radiogroup" aria-label="${esc(g.title)}">${items.map((it) => `<label class="si-chip"><input type="radio" name="${g.key}" value="${esc(it.value)}"${it.checked ? ' checked' : ''}><span>${it.html || esc(it.label)}</span></label>`).join('')}</div>
        </div>`;
  };

  root.innerHTML = `
  <div class="si-layout">
    <form class="si-form" novalidate>
      <div class="si-progress">
        <div class="si-progress-track" role="progressbar" aria-label="Inquiry progress" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><span class="si-progress-fill"></span></div>
        <span class="si-progress-text" aria-hidden="true"></span>
      </div>

      <fieldset class="si-step si-lead" data-si-step="doors">
        ${legend('What are you interested in?', 'Pick any, or not sure')}
        <div class="si-q" data-si-for="doors">
          <div class="si-cards si-cards-doors">
            ${DOORS.map((d) => card('checkbox', 'door', d.id, d.title, `<span class="si-card-desc" data-si-door-desc="${d.id}">${esc(d.desc())}</span>`, icon(ICONS[d.id]))).join('')}
          </div>
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="courts" hidden disabled>
        ${legend('Name a court')}
        <div class="si-body">
          <div class="si-q" data-si-for="courts">
            <div class="si-steppers">
              ${COURT_COPY.map((c) => stepper(c.key, c.label, { max: c.max, what: c.label.toLowerCase(), hint: ' ' })).join('')}
            </div>
          </div>
          <p class="si-founding" data-si-founding hidden>${FOUNDING_LINE}</p>
          <p class="si-hint">12-month term, billed monthly. Name 3 or more courts and take 15% off all of them, or pair an East court with a West court and take 15% off the West ones. Discounts do not stack.</p>
          <div class="si-included">
            <p class="si-included-title">What's included</p>
            ${bullets(['Your name on the court sign', 'Your name in tournament brackets and on the venue TV screens', "Your name in that court's livestream title"])}
          </div>
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="events" hidden disabled>
        ${legend('Be at our events')}
        <div class="si-body">
          <fieldset class="si-q" data-si-for="level">
            <legend>Level</legend>
            <div class="si-cards si-cards-levels">
              ${LEVELS.map((l) => card('radio', 'level', l.id, l.title,
    `<span class="si-card-price">${money(PRICES.events[l.id])} <span class="si-per">per event</span></span>${bullets(l.bullets)}${l.note ? `<span class="si-card-note">${esc(l.note)}</span>` : ''}`, '', 'si-card-level')).join('')}
            </div>
          </fieldset>
          <div class="si-field-inline">
            ${stepper('count', 'How many events', { min: 1, max: 12, value: 1, what: 'events' })}
            <p class="si-season" data-si-season hidden>Season pass: 15% off.</p>
          </div>
          ${chips('interests', 'Which events interest you', INTERESTS.map((i) => ({ value: i.id, label: i.label })), { type: 'checkbox', name: 'interest', optional: true })}
          <div data-si-excl>
            ${checkRow('si-excl', 'exclusivity', 'Category exclusivity', `+${money(PRICES.exclusivity)} per event`)}
            <p class="si-hint">Be the only one in your category at the events you pick.</p>
          </div>
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="series" hidden disabled>
        ${legend('Own a series', 'Pick any')}
        <div class="si-body">
          <div class="si-q" data-si-for="series">${SERIES.map(seriesGroup).join('')}</div>
          <p class="si-season" data-si-bundle hidden>Paddle Ups Title and every league in a season together come to ${money(PRICES.series.paddleUps.title + PRICES.series.leagues.season - PRICES.bundleSaving)}, a ${money(PRICES.bundleSaving)} saving.</p>
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="unsure" hidden disabled>
        ${legend('Tell us what you are after')}
        <div class="si-body">
          ${chips('goals', 'What are you hoping for?', GOALS.map((g) => ({ value: g, label: g })), { type: 'checkbox', name: 'goal' })}
          ${chips('budget', 'Budget', BUDGETS.map((b) => ({ value: b, label: b })))}
          <p class="si-hint">No estimate on this path. We'll recommend a fit.</p>
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="addons" hidden disabled>
        ${legend('Add-ons', 'Optional')}
        <div class="si-body" data-si-for="addons">
          <div class="si-steppers">
            ${stepper('passes', 'Unlimited membership passes', { max: 4, what: 'membership passes', hint: `${money(PRICES.addons.pass)}/month each` })}
            ${stepper('emails', 'Dedicated email to our list', { max: 6, what: 'dedicated emails', hint: `${money(PRICES.addons.email)} each` })}
            ${stepper('livestreams', 'Livestream sponsor', { max: 6, what: 'livestreamed tournaments', hint: `${money(PRICES.addons.livestream)} per tournament` })}
            ${stepper('screens', 'Venue screens', { max: 12, what: 'events on venue screens', hint: `${money(PRICES.addons.screens)} per event` })}
          </div>
          <div class="si-checks">
            ${checkRow('si-freeintro', 'freeIntro', 'Free Intro class partner', `${money(PRICES.addons.freeIntro)}/month`)}
            ${checkRow('si-paddleset', 'paddleSet', 'Paddle set and group lesson for 4', `${money(PRICES.addons.paddleSet)} once`)}
          </div>
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="business" hidden disabled>
        ${legend('About your business')}
        <div class="si-body">
          ${field('si-company', 'company', 'Company', { ac: 'organization' })}
          <div class="si-pair si-pair-even">
            ${select('si-industry', 'industry', 'Industry', INDUSTRIES)}
            ${field('si-url', 'companyUrl', 'Website', { optional: true, type: 'text', inputmode: 'url', ac: 'url', max: 300, placeholder: 'yourcompany.com' })}
          </div>
          <div data-si-club-wrap>
            ${chips('club', 'Which club matters most?', CLUBS.map((c) => ({ value: c.id, label: c.label })))}
          </div>
          ${chips('start', 'When would you like to start?', STARTS.map((c) => ({ value: c.id, label: c.label })))}
          ${select('si-heard', 'howHeard', 'How did you hear about this?', HOW_HEARD, { optional: true })}
          ${field('si-notes', 'notes', 'Anything specific you want to do or avoid?', { area: true, rows: 3, max: 1000, optional: true })}
        </div>
      </fieldset>

      <fieldset class="si-step" data-si-step="contact" hidden disabled>
        ${legend('Who should we talk to?')}
        <div class="si-body">
          <div class="si-pair si-pair-even">
            ${field('si-name', 'name', 'Your name', { ac: 'name' })}
            ${field('si-role', 'role', 'Role', { optional: true, ac: 'organization-title' })}
          </div>
          <div class="si-pair si-pair-even">
            ${field('si-email', 'email', 'Email', { type: 'email', ac: 'email', inputmode: 'email' })}
            ${field('si-phone', 'phone', 'Phone', { type: 'tel', ac: 'tel', inputmode: 'tel' })}
          </div>
          <label class="si-check"><input type="checkbox" id="si-news" name="emailOptIn"><span class="si-check-box" aria-hidden="true">${CHECK}</span><span class="si-check-text">Send me club news and offers by email</span></label>
        </div>
      </fieldset>

      <div class="si-hp" aria-hidden="true">
        <label for="si-hp-field">Leave this field empty</label>
        <input id="si-hp-field" name="si_hp_field" type="text" tabindex="-1" autocomplete="off">
      </div>

      <fieldset class="si-step" data-si-step="send" hidden disabled>
        <div class="si-body si-send">
          <div class="si-status" role="alert" hidden></div>
          <button type="submit" class="btn si-submit">${SUBMIT_TEXT}</button>
          <p class="si-hint">${ESTIMATE_NOTE}</p>
        </div>
      </fieldset>
    </form>

    <aside class="si-side" aria-label="Your partnership so far">
      <button type="button" class="si-bar" aria-expanded="false" aria-controls="si-summary">
        <span class="si-bar-text"><span class="si-bar-kicker">Your partnership</span><span class="si-bar-line" data-si-out="line">Pick what you're interested in</span></span>
        <span class="si-bar-toggle"><span data-si-bar-label>Details</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </button>
      <div class="si-summary" id="si-summary">
        <p class="si-side-kicker">Your partnership</p>
        <div data-si-out="summary"></div>
        <p class="si-sr" data-si-out="announce" aria-live="polite" aria-atomic="true"></p>
      </div>
    </aside>
  </div>`;

  // ---------- helpers ----------

  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => Array.from(el.querySelectorAll(sel));
  const form = $('.si-form');
  const side = $('.si-side');
  const step = (name) => $(`[data-si-step="${name}"]`);
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shownAt = Date.now();
  let firstTouch = 0; // set on the first interaction; elapsedMs counts from here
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

  /** Unfold or fold a block: height and opacity over 220ms, instant under reduced motion. Folded fieldsets are disabled. */
  function setShown(el, show) {
    if (!el) return;
    const want = show ? '1' : '0';
    if ((el.dataset.siShown || (el.hidden ? '0' : '1')) === want) return;
    el.dataset.siShown = want;
    if ('disabled' in el) el.disabled = !show;
    clearTimeout(el._siTimer);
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
    el._siTimer = setTimeout(done, 240);
  }

  const isShown = (el) => !el.closest('[hidden], [data-si-shown="0"]');

  // ---------- reading the form ----------

  const clampInt = (raw, min, max) => {
    const n = Math.trunc(Number(String(raw).trim()));
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  };
  const numInput = (key) => document.getElementById(`si-n-${key}`);
  const stepVal = (key) => { const el = numInput(key); return clampInt(el.value, Number(el.min), Number(el.max)); };

  function readState() {
    const pick = (name) => { const el = form.querySelector(`input[name="${name}"]:checked`); return el ? el.value : null; };
    const many = (name) => $$(`input[name="${name}"]:checked`, form).map((el) => el.value);
    const val = (id) => document.getElementById(id).value;
    const str = (id) => val(id).trim();
    const doors = many('door');
    const level = pick('level');
    return {
      doors,
      courts: { west: stepVal('west'), east: stepVal('east'), eastChampionship: stepVal('eastChampionship') },
      level,
      count: stepVal('count'),
      interests: many('interest'),
      exclusivity: !!$('#si-excl').checked && level !== 'title',
      series: { paddleUps: pick('paddleUps') || null, moneyball: pick('moneyball') || null, leagues: pick('leagues') || null, pcol: pick('pcol') || null },
      addons: {
        passes: stepVal('passes'),
        freeIntro: $('#si-freeintro').checked,
        paddleSet: $('#si-paddleset').checked,
        emails: stepVal('emails'),
        livestreams: stepVal('livestreams'),
        screens: stepVal('screens'),
      },
      goals: many('goal'),
      budget: pick('budget'),
      company: str('si-company'),
      industry: val('si-industry'),
      companyUrl: str('si-url'),
      club: pick('club'),
      start: pick('start'),
      howHeard: val('si-heard'),
      notes: str('si-notes'),
      name: str('si-name'),
      role: str('si-role'),
      email: str('si-email'),
      phone: str('si-phone'),
      emailOptIn: $('#si-news').checked,
      website: val('si-hp-field'), // the honeypot; sent under the key `website`
    };
  }

  const has = (s, d) => s.doors.includes(d);
  const realDoors = (s) => s.doors.filter((d) => d !== 'unsure');

  /** What the estimate needs: only what the picked doors contribute. */
  function estimateFor(s) {
    const real = realDoors(s);
    return estimate({
      doors: s.doors,
      courts: has(s, 'courts') ? s.courts : { west: 0, east: 0, eastChampionship: 0 },
      events: has(s, 'events') && s.level ? { level: s.level, count: s.count, exclusivity: s.exclusivity } : null,
      series: has(s, 'series') ? s.series : { paddleUps: null, moneyball: null, leagues: null, pcol: null },
      addons: real.length ? s.addons : { passes: 0, freeIntro: false, paddleSet: false, emails: 0, livestreams: 0, screens: 0 },
    });
  }

  /** The JSON body, exactly the wire contract's keys. Doors that were not picked send nothing. */
  function wireBody(s) {
    const real = realDoors(s);
    const body = {
      submissionId,
      elapsedMs: Date.now() - (firstTouch || shownAt),
      website: s.website,
      doors: s.doors,
    };
    if (has(s, 'courts')) body.courts = { west: s.courts.west, east: s.courts.east, eastChampionship: s.courts.eastChampionship };
    if (has(s, 'events')) body.events = { level: s.level, count: s.count, interests: s.interests, exclusivity: s.exclusivity };
    if (has(s, 'series')) body.series = { paddleUps: s.series.paddleUps, moneyball: s.series.moneyball, leagues: s.series.leagues, pcol: s.series.pcol };
    if (real.length) body.addons = { ...s.addons };
    if (has(s, 'unsure')) { body.goals = s.goals; body.budget = s.budget; }
    body.company = s.company;
    body.industry = s.industry;
    body.companyUrl = s.companyUrl;
    if (!has(s, 'courts')) body.club = s.club;
    body.start = s.start;
    body.howHeard = s.howHeard || null;
    body.notes = s.notes;
    body.name = s.name;
    body.role = s.role;
    body.email = s.email;
    body.phone = s.phone;
    body.emailOptIn = s.emailOptIn;
    return body;
  }

  // ---------- validation (same rules and wording as parseInquiry on the server) ----------

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneOk = (raw) => { const d = String(raw).replace(/\D/g, ''); return d.length === 10 || (d.length === 11 && d[0] === '1'); };

  function validate(s) {
    const e = {};
    const text = (key, value, required, max = 120) => {
      const v = (value || '').trim();
      if (!v && required) e[key] = required;
      else if (v.length > max) e[key] = `Keep this under ${max.toLocaleString('en-US')} characters.`;
    };
    if (!s.doors.length) e.doors = "Pick what you're interested in.";
    if (has(s, 'courts') && s.courts.west + s.courts.east + s.courts.eastChampionship === 0) e.courts = 'Pick at least one court.';
    if (has(s, 'events') && !s.level) e.level = 'Pick an event level.';
    if (has(s, 'series') && !s.series.paddleUps && !s.series.moneyball && !s.series.leagues && !s.series.pcol) e.series = 'Pick at least one series.';
    if (has(s, 'unsure')) {
      if (!s.goals.length) e.goals = 'Pick at least one goal.';
      if (!s.budget) e.budget = 'Pick a budget range.';
    }
    text('company', s.company, 'Add your company name.');
    if (!s.industry) e.industry = 'Pick your industry.';
    text('companyUrl', s.companyUrl, null, 300);
    if (!has(s, 'courts') && !s.club) e.club = 'Pick a club.';
    if (!s.start) e.start = "Pick when you'd like to start.";
    text('notes', s.notes, null, 1000);
    text('name', s.name, 'Add your name.');
    if (s.name && !e.name && !/\p{L}/u.test(s.name)) e.name = 'Add your name.';
    text('role', s.role, null);
    text('email', s.email, 'Add an email we can reach you at.');
    if (s.email && !e.email && !EMAIL_RE.test(s.email.toLowerCase())) e.email = "That email doesn't look right.";
    text('phone', s.phone, 'Add a phone number we can reach you at.');
    if (s.phone && !e.phone && !phoneOk(s.phone)) e.phone = "That phone number doesn't look right. Use a 10-digit US number.";
    return e;
  }

  /** Required answers on the current path, for the progress bar. */
  function requiredKeys(s) {
    const keys = ['doors'];
    if (has(s, 'courts')) keys.push('courts');
    if (has(s, 'events')) keys.push('level');
    if (has(s, 'series')) keys.push('series');
    if (has(s, 'unsure')) keys.push('goals', 'budget');
    keys.push('company', 'industry');
    if (!has(s, 'courts')) keys.push('club');
    keys.push('start', 'name', 'email', 'phone');
    return keys;
  }

  // ---------- inline errors ----------

  const WRAPPER_ALIAS = { events: 'level' }; // the server reports event problems under `events`
  const wrapperFor = (key) => $$(`[data-si-for="${WRAPPER_ALIAS[key] || key}"]`).find(isShown) || null;

  function setError(w, msg) {
    const key = w.dataset.siFor;
    const errId = `si-err-${key}`;
    let p = w.querySelector(':scope > .si-error');
    if (msg) {
      if (!p) {
        p = document.createElement('p');
        p.className = 'si-error';
        p.id = errId;
        w.appendChild(p);
      }
      if (p.textContent !== msg) p.textContent = msg;
    } else if (p) {
      p.remove();
    }
    w.classList.toggle('has-error', !!msg);
    $$('input, textarea, select', w).forEach((c) => {
      const ids = (c.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== errId);
      if (msg) ids.push(errId);
      if (ids.length) c.setAttribute('aria-describedby', ids.join(' '));
      else c.removeAttribute('aria-describedby');
      if (msg) c.setAttribute('aria-invalid', 'true');
      else c.removeAttribute('aria-invalid');
    });
  }

  /** Show errors on every visible field (keys = null) or only the given keys. Returns keys with no visible field. */
  function applyErrors(errors, keys) {
    const targets = keys ? keys.map(wrapperFor).filter(Boolean) : $$('[data-si-for]').filter(isShown);
    targets.forEach((w) => setError(w, errors[w.dataset.siFor] || errors[Object.keys(WRAPPER_ALIAS).find((k) => WRAPPER_ALIAS[k] === w.dataset.siFor)] || ''));
    return Object.keys(errors).filter((k) => !wrapperFor(k));
  }

  function focusFirstError() {
    const w = $$('[data-si-for].has-error').find(isShown);
    if (!w) return false;
    const control = w.querySelector('input:checked') || w.querySelector('input:not([tabindex="-1"]), textarea, select');
    if (control) control.focus({ preventScroll: true });
    w.scrollIntoView({ block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth' });
    return true;
  }

  // ---------- unfolding ----------

  const opened = new Set(['doors']);
  const ORDER = ['doors', 'courts', 'events', 'series', 'unsure', 'addons', 'business', 'contact', 'send'];

  function unfold(s, errors) {
    const real = realDoors(s);
    const doorKeys = ['courts', 'level', 'series', 'goals', 'budget'];
    const doorsDone = s.doors.length > 0 && !doorKeys.some((k) => errors[k]);
    if (doorsDone) opened.add('business');
    const businessDone = ['company', 'industry', 'club', 'start'].every((k) => !errors[k]);
    if (opened.has('business') && businessDone) ['contact', 'send'].forEach((k) => opened.add(k));

    const want = {
      doors: true,
      courts: has(s, 'courts'),
      events: has(s, 'events'),
      series: has(s, 'series'),
      unsure: has(s, 'unsure'),
      addons: real.length > 0,
      business: opened.has('business') && s.doors.length > 0,
      contact: opened.has('contact') && s.doors.length > 0,
      send: opened.has('send') && s.doors.length > 0,
    };
    ORDER.forEach((k) => { if (k !== 'doors') setShown(step(k), want[k]); });
    setShown($('[data-si-club-wrap]'), !has(s, 'courts'));
    setShown($('[data-si-excl]'), s.level !== 'title');
    $('[data-si-season]').hidden = s.count < 6;
    $('[data-si-bundle]').hidden = !(s.series.paddleUps === 'title' && s.series.leagues === 'season');
    $('[data-si-founding]').hidden = !isFounding();

    let n = 0;
    ORDER.forEach((k) => {
      if (!want[k]) return;
      const num = $('.si-num', step(k));
      if (!num) return;
      n += 1;
      num.textContent = String(n);
    });
  }

  /** Court rates, in dollars, with the regular rate beside the founding rate. */
  function paintRates() {
    const founding = isFounding();
    COURT_COPY.forEach((c) => {
      const el = $(`[data-si-hint="${c.key}"]`);
      const reg = PRICES.courts.regular[c.key];
      const html = founding
        ? `${money(PRICES.courts.founding[c.key])}/month <span class="si-was">regular ${money(reg)}</span>`
        : `${money(reg)}/month`;
      if (el.innerHTML !== html) el.innerHTML = html;
    });
    DOORS.forEach((d) => { const el = $(`[data-si-door-desc="${d.id}"]`); const t = d.desc(); if (el.textContent !== t) el.textContent = t; });
  }

  // ---------- the summary card ----------

  function summaryHtml(s, est) {
    if (!s.doors.length) return '<p class="si-empty">Pick what you\'re interested in and your estimate builds here.</p>';
    const names = s.doors.map((d) => DOOR[d].title).join(', ');
    let html = `<dl class="si-rows"><div><dt>Interested in</dt><dd>${esc(names)}</dd></div></dl>`;
    if (has(s, 'unsure')) return `${html}<p class="si-suggest">We'll recommend a fit.</p>`;
    if (!est.lines.length) return `${html}<p class="si-empty">Make a choice below and the lines and totals show here.</p>`;
    html += `<ul class="si-lines">${est.lines.map((l) =>
      `<li${l.cents < 0 ? ' class="is-credit"' : ''}><span class="si-line-label">${esc(l.label)}</span><span class="si-line-price">${money(l.cents)}${l.per === 'month' ? '<span class="si-per">/mo</span>' : ''}</span></li>`).join('')}</ul>`;
    html += '<div class="si-totals">';
    if (est.monthlyCents) html += `<p class="si-total"><span>About</span> <strong>${money(est.monthlyCents)}/month</strong></p>`;
    if (est.oneTimeCents) html += `<p class="si-total"><span>About</span> <strong>${money(est.oneTimeCents)}</strong> <span>one-time or per event</span></p>`;
    html += '</div>';
    if (est.founding && est.lines.some((l) => l.label.includes('founding rate'))) html += `<p class="si-fine">${FOUNDING_LINE}</p>`;
    html += `<p class="si-fine">${ESTIMATE_NOTE}</p>`;
    return html;
  }

  function barLine(s, est) {
    if (!s.doors.length) return "Pick what you're interested in";
    if (has(s, 'unsure')) return "We'll recommend a fit";
    const parts = [];
    if (est.monthlyCents) parts.push(`About ${money(est.monthlyCents)}/mo`);
    if (est.oneTimeCents) parts.push(`${est.monthlyCents ? '' : 'About '}${money(est.oneTimeCents)}${est.monthlyCents ? '' : ' one-time'}`);
    return parts.length ? parts.join(' + ') : s.doors.map((d) => DOOR[d].title).join(', ');
  }

  function render() {
    const s = readState();
    const errors = validate(s);
    unfold(s, errors);
    const est = estimateFor(s);

    const sum = $('[data-si-out="summary"]');
    const html = summaryHtml(s, est);
    if (sum.innerHTML !== html) sum.innerHTML = html;
    // One persistent live node: its text changes, the node itself is never re-created.
    const announce = $('[data-si-out="announce"]');
    const said = s.doors.length && !has(s, 'unsure') && est.lines.length
      ? [est.monthlyCents ? `About ${money(est.monthlyCents)} per month` : '', est.oneTimeCents ? `About ${money(est.oneTimeCents)} one-time or per event` : ''].filter(Boolean).join(', ')
      : '';
    if (announce.textContent !== said) announce.textContent = said;
    const line = $('[data-si-out="line"]');
    const lt = barLine(s, est);
    if (line.textContent !== lt) line.textContent = lt;

    // keep the steppers' +/- looking disabled at the ends without taking them out of the tab order
    $$('.si-step-btn').forEach((b) => {
      const el = numInput(b.dataset.siTarget);
      const v = stepVal(b.dataset.siTarget);
      const atEnd = Number(b.dataset.siDelta) < 0 ? v <= Number(el.min) : v >= Number(el.max);
      b.classList.toggle('is-end', atEnd);
      b.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    });

    const keys = requiredKeys(s);
    const done = keys.filter((k) => !errors[k] && !(k === 'doors' && !s.doors.length)).length;
    const bar = $('.si-progress-track');
    bar.setAttribute('aria-valuemax', String(keys.length));
    bar.setAttribute('aria-valuenow', String(done));
    bar.setAttribute('aria-valuetext', `${done} of ${keys.length} answered`);
    $('.si-progress-fill').style.transform = `scaleX(${keys.length ? done / keys.length : 0})`;
    $('.si-progress-text').textContent = s.doors.length ? `${done} of ${keys.length}` : '';
    root.classList.toggle('is-complete', done === keys.length);
    root.classList.toggle('has-doors', s.doors.length > 0);
    return { s, est, errors };
  }

  // ---------- events ----------

  /** "Not sure yet" stands alone; any real door clears it, and it clears the real doors. */
  function keepDoorsExclusive(changed) {
    if (changed.name !== 'door' || !changed.checked) return;
    $$('input[name="door"]', form).forEach((el) => {
      if (el === changed) return;
      if (changed.value === 'unsure' || el.value === 'unsure') el.checked = false;
    });
  }

  form.addEventListener('change', (e) => {
    const t = e.target;
    if (!firstTouch) firstTouch = Date.now();
    keepDoorsExclusive(t);
    if (t.classList.contains('si-num-input')) t.value = String(stepVal(t.name)); // snap a typed number into range
    const { errors } = render();
    // A choice that answers a question clears its error at once.
    const w = t.closest('[data-si-for]');
    if ((t.type === 'radio' || t.type === 'checkbox' || t.type === 'number' || t.tagName === 'SELECT') && w && w.classList.contains('has-error')) {
      setError(w, errors[w.dataset.siFor] || '');
    }
    refreshFieldError(t);
  });

  form.addEventListener('input', (e) => {
    if (!firstTouch) firstTouch = Date.now();
    const { errors } = render();
    const w = e.target.closest && e.target.closest('[data-si-for]');
    if (w && w.classList.contains('has-error')) setError(w, errors[w.dataset.siFor] || '');
  });

  /** Once a field shows an error, keep it in step as the visitor fixes it. */
  function refreshFieldError(t) {
    const w = t.closest && t.closest('[data-si-for]');
    if (!w || !w.classList.contains('has-error')) return;
    setError(w, validate(readState())[w.dataset.siFor] || '');
  }

  form.addEventListener('focusout', (e) => {
    const t = e.target;
    if (t.type === 'radio' || t.type === 'checkbox' || t.type === 'number' || t.tagName === 'BUTTON') return;
    const w = t.closest && t.closest('[data-si-for]');
    if (!w) return;
    if (e.relatedTarget && w.contains(e.relatedTarget)) return;
    if (t.value.trim() === '' && !w.classList.contains('has-error')) return; // don't scold an empty field just passed through
    setError(w, validate(readState())[w.dataset.siFor] || '');
  });

  // Stepper buttons
  form.addEventListener('click', (e) => {
    const b = e.target.closest('.si-step-btn');
    if (!b) return;
    if (!firstTouch) firstTouch = Date.now();
    const el = numInput(b.dataset.siTarget);
    const next = clampInt(stepVal(b.dataset.siTarget) + Number(b.dataset.siDelta), Number(el.min), Number(el.max));
    if (String(next) !== el.value) {
      el.value = String(next);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  // Enter picks a card or chip (Space already does) instead of sending the form, and never sends from a stepper.
  // In a text box Enter sends as usual; until the last step is open the send button is disabled.
  form.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key !== 'Enter') return;
    if (t.type === 'number') { e.preventDefault(); t.dispatchEvent(new Event('change', { bubbles: true })); return; }
    if (t.type !== 'radio' && t.type !== 'checkbox') return;
    e.preventDefault();
    if (t.type === 'checkbox' || !t.checked) t.click();
  });

  // Summary card as a bottom bar on narrow screens
  const barBtn = $('.si-bar');
  function setOpen(open) {
    side.classList.toggle('is-open', open);
    barBtn.setAttribute('aria-expanded', String(open));
    $('[data-si-bar-label]').textContent = open ? 'Hide' : 'Details';
  }
  barBtn.addEventListener('click', () => setOpen(!side.classList.contains('is-open')));
  side.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) { setOpen(false); barBtn.focus(); } });

  // Keep the sticky card clear of the site header and the phone "Book" bar.
  function measure() {
    const header = document.querySelector('.site-header');
    const dock = document.querySelector('.mobile-book-bar');
    root.style.setProperty('--si-head', `${header ? header.offsetHeight : 0}px`);
    root.style.setProperty('--si-dock', `${dock && getComputedStyle(dock).display !== 'none' ? dock.offsetHeight : 0}px`);
  }
  measure();
  window.addEventListener('resize', measure, { passive: true });

  function scrollToForm() {
    const head = parseFloat(root.style.getPropertyValue('--si-head')) || 0;
    const y = root.getBoundingClientRect().top + window.scrollY - head - 16;
    window.scrollTo({ top: y, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }

  // ---------- doors chosen from the page's menu buttons and "Not sure" link ----------

  const INTEREST_DOOR = {
    'Court Partnerships': 'courts', 'Tournament Sponsorship': 'events', 'Event Table Partnerships': 'events',
    'Paddle Ups, Money Ball & Leagues': 'series', 'Not Sure Yet': 'unsure',
  };

  function selectDoor(id) {
    const el = $(`input[name="door"][value="${id}"]`);
    if (!el || !DOOR[id]) return;
    if (!el.checked) {
      el.checked = true;
      keepDoorsExclusive(el);
    }
    render();
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[data-door]');
    if (!a) return;
    selectDoor(a.dataset.door); // the link itself still scrolls to #form and the page's analytics still fire
  });

  // ---------- sending ----------

  const status = $('.si-status');
  const submitBtn = $('.si-submit');

  function showStatus(content) {
    status.textContent = '';
    if (typeof content === 'string') status.textContent = content;
    else status.append(...content);
    status.hidden = false;
  }

  function failureNodes() {
    const mail = document.createElement('a');
    mail.href = `mailto:${CONTACT.email}`;
    mail.textContent = CONTACT.email;
    const tel = document.createElement('a');
    tel.href = `tel:${CONTACT.tel}`;
    tel.textContent = CONTACT.phone;
    return [document.createTextNode("We couldn't send that. Please email Nico at "), mail, document.createTextNode(' or call '), tel, document.createTextNode(', or try again in a minute.')];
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
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(wireBody(s)),
        signal: ctrl.signal,
      });
      data = await res.json().catch(() => null);
    } catch (_) {
      res = null;
    } finally {
      clearTimeout(timer);
    }
    sending = false;
    submitBtn.disabled = false;
    submitBtn.textContent = SUBMIT_TEXT;
    form.removeAttribute('aria-busy');

    if (res && res.ok && data && data.ok) { showDone(s); return; }
    if (res && res.status === 400 && data && data.errors && typeof data.errors === 'object') {
      const keys = Object.keys(data.errors);
      const leftovers = applyErrors(data.errors, keys);
      const leftoverText = leftovers.map((k) => data.errors[k]).filter((m) => typeof m === 'string' && m.trim()).join(' ');
      if (leftoverText) showStatus(leftoverText);
      const fieldError = $$('[data-si-for].has-error').some(isShown);
      if (!fieldError && !leftoverText) showStatus(failureNodes()); // never leave the visitor with no feedback
    } else {
      showStatus(failureNodes());
    }
    // Put keyboard focus back: the first field with an error, or the send button.
    if (!focusFirstError()) {
      submitBtn.focus({ preventScroll: true });
      status.scrollIntoView({ block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth' });
    }
  });

  // ---------- confirmation ----------

  let doneEl = null;
  function showDone(s) {
    const first = s.name.split(/\s+/)[0];
    const est = estimateFor(s);
    doneEl = document.createElement('div');
    doneEl.className = 'si-done';
    const badge = document.createElement('span');
    badge.className = 'si-done-badge';
    badge.innerHTML = CHECK;
    const h = document.createElement('h3');
    h.tabIndex = -1;
    h.textContent = `Thanks, ${first}. Nico or Susie will reach out within two business days.`;
    const sum = document.createElement('div');
    sum.className = 'si-done-summary';
    sum.innerHTML = summaryHtml(s, est);
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'si-again';
    again.textContent = 'Send another inquiry';
    again.addEventListener('click', () => {
      showForm();
      const r = $('input[name="door"]:checked') || $('input[name="door"]');
      r.focus();
    });
    doneEl.append(badge, h, sum, again);
    form.hidden = true;
    side.hidden = true;
    root.classList.add('is-done');
    form.after(doneEl);
    submissionId = uuid(); // that id is used; anything sent from here on is a new inquiry
    firstTouch = 0;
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

  // ---------- start ----------

  paintRates();
  render();
  const fromLink = new URLSearchParams(window.location.search).get('interest');
  if (fromLink && INTEREST_DOOR[fromLink]) selectDoor(INTEREST_DOOR[fromLink]);

  // ---------- page: menu prices, hero line, pinned button ----------
  // Everything the page quotes is written from PRICES and the clock above, so the page and the form cannot disagree.
  // The static HTML carries today's founding prices as the no-JavaScript fallback.

  function paintPage() {
    const founding = isFounding();
    const rates = founding ? PRICES.courts.founding : PRICES.courts.regular;
    document.querySelectorAll('[data-si-court]').forEach((el) => { el.textContent = money(rates[el.dataset.siCourt]); });
    document.querySelectorAll('[data-si-was]').forEach((el) => { el.textContent = money(PRICES.courts.regular[el.dataset.siWas]); });
    document.querySelectorAll('[data-si-price]').forEach((el) => {
      const cents = el.dataset.siPrice.split('.').reduce((o, k) => (o ? o[k] : undefined), PRICES);
      if (typeof cents === 'number') el.textContent = money(cents);
    });
    document.querySelectorAll('[data-si-founding-only]').forEach((el) => { el.hidden = !founding; });
    document.querySelectorAll('[data-si-hero-line]').forEach((el) => {
      el.textContent = `Name a court from ${money(rates.west)}/month.${founding ? ' Founding rates end February 28, 2027.' : ''}`;
    });
  }
  paintPage();

  // The pinned "Build your package" button: bottom of the screen on phones, top right otherwise. It steps aside while the
  // form section (and so the form's own pinned summary bar) is on screen, and while the hero's own button is.
  const pin = document.createElement('a');
  pin.className = 'btn btn-accent si-pin is-away';
  pin.href = '#form';
  pin.textContent = 'Build your package';
  pin.setAttribute('data-sponsor-event', 'sponsor_pinned_cta_click');
  document.body.appendChild(pin);

  let watch = null;
  const covering = new Set();
  const targets = [document.getElementById('form'), side, document.querySelector('[data-si-hero-cta]')].filter(Boolean);
  /** Watch the targets against the part of the screen the sticky header and the phone dock leave free. */
  function watchTargets(top, bottom) {
    if (!('IntersectionObserver' in window)) { pin.classList.remove('is-away'); return; }
    if (watch) watch.disconnect();
    covering.clear();
    watch = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) covering.add(en.target); else covering.delete(en.target); });
      pin.classList.toggle('is-away', covering.size > 0);
    }, { rootMargin: `-${top}px 0px -${bottom}px 0px` });
    targets.forEach((el) => watch.observe(el));
  }

  let seen = '';
  function measurePage() {
    const header = document.querySelector('.site-header');
    const sub = document.querySelector('.sponsor-jump-nav');
    const dock = document.querySelector('.mobile-book-bar');
    const subSticks = sub && getComputedStyle(sub).position === 'sticky';
    const stick = (header ? header.offsetHeight : 0) + (subSticks ? sub.offsetHeight : 0);
    const dockH = dock && getComputedStyle(dock).display !== 'none' ? dock.offsetHeight : 0;
    document.documentElement.style.setProperty('--si-stick', `${stick}px`);
    pin.style.setProperty('--si-pin-top', `${stick + 16}px`);
    pin.style.setProperty('--si-pin-bottom', `${dockH + 12}px`);
    if (`${stick}/${dockH}` !== seen) { seen = `${stick}/${dockH}`; watchTargets(stick, dockH); }
  }
  measurePage();
  window.addEventListener('resize', measurePage, { passive: true });
  window.addEventListener('load', measurePage);
})();
