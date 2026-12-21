/*
 * Coaching request: the guided form on instructors.html (#cr-root).
 * Each question unfolds once the one before it has an answer, and the side card repeats the answers.
 * Sends JSON to the Springs Marketing app (POST /api/coaching-request). The option slugs and the
 * validation wording mirror lib/coaching-request.ts and lib/coaches.ts there.
 */
(() => {
  'use strict';

  const root = document.getElementById('cr-root');
  if (!root) return;

  const ENDPOINT = (() => {
    const prod = 'https://springs-marketing.vercel.app/api/coaching-request';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      const override = new URLSearchParams(window.location.search).get('cr_endpoint');
      if (override) return override;
    }
    return prod;
  })();

  // ---------- options (slugs must match the Marketing app) ----------

  /** Same slugs, names and clubs as lib/coaches.ts. */
  const COACHES = [
    { slug: 'ellen-steinlein', name: 'Ellen Steinlein', clubs: ['east'] },
    { slug: 'graham-redfearn', name: 'Graham Redfearn', clubs: ['west'] },
    { slug: 'susie-roberts', name: 'Susie Roberts', clubs: ['west'] },
    { slug: 'mick-tingstrom', name: 'Mick Tingstrom', clubs: ['east'] },
    { slug: 'joe-frasca', name: 'Joe Frasca', clubs: ['east'] },
    { slug: 'samantha-morgan', name: 'Samantha Morgan', clubs: ['east'] },
    { slug: 'miles-hoover', name: 'Miles Hoover', clubs: ['west'] },
  ];

  const KINDS = [
    { id: 'private', title: 'Private lesson', desc: '1 on 1 with a Springs coach.' },
    { id: 'small_group', title: 'Small group', desc: '2 to 3 players sharing a coach.' },
    { id: 'clinic', title: 'Clinics and classes', desc: 'Group sessions matched to your level.' },
    { id: 'smartdinker', title: 'Ladies SmartDinker Club', desc: 'Coached sessions for women.' },
    { id: 'little_dinkers', title: 'Little Dinkers', desc: 'For kids 7 to 10.' },
    { id: 'not_sure', title: 'Not sure, guide me', desc: "Tell us about your game and we'll point the way." },
  ];

  const LEVELS = [
    { id: 'new', title: 'Brand new', desc: "I'm new to pickleball." },
    { id: 'beginner', title: 'Beginner', desc: 'I know the rules and can rally.' },
    { id: 'intermediate', title: 'Intermediate', desc: 'I play regularly (around 3.0 to 3.5).' },
    { id: 'advanced', title: 'Advanced', desc: 'Competitive or tournament play (4.0 and up).' },
  ];

  /** Same four strings as classSuggestion() in lib/coaching-request.ts. */
  const SUGGESTION = {
    new: 'New players usually start with the Free Intro class.',
    beginner: 'Foundations (Parts 1 and 2) is built for this.',
    intermediate: 'Level Up 3.0+ is built for this.',
    advanced: 'Advanced 4.0+ is built for this.',
  };

  const FOCUS = [
    { id: 'fundamentals', label: 'Shot fundamentals' },
    { id: 'strategy', label: 'Strategy and game IQ' },
    { id: 'footwork', label: 'Footwork and movement' },
    { id: 'drills', label: 'Drills and skill building' },
    { id: 'teamplay', label: 'Communication and team play' },
    { id: 'coach_call', label: "Not sure, coach's call" },
  ];

  const TIMES_OF_DAY = [
    { id: 'mornings', label: 'Mornings' },
    { id: 'afternoons', label: 'Afternoons' },
    { id: 'evenings', label: 'Evenings' },
  ];
  const DAYS = [
    { id: 'weekdays', label: 'Weekdays' },
    { id: 'weekends', label: 'Weekends' },
  ];

  const CLUBS = [
    { id: 'east', title: 'East', desc: '2975 New Center Point' },
    { id: 'west', title: 'West', desc: '780 Vondelpark Dr.' },
    { id: 'either', title: 'Either', desc: 'Whichever fits best.' },
  ];

  const CLUB_SHORT = { east: 'East', west: 'West' };
  const CLUB_TEXT = { east: 'East', west: 'West', either: 'Either club' };
  const DONE_FAIL = "We couldn't send that. Please call the club or try again in a minute.";
  const DASH = '–';
  const SUBMIT_TEXT = 'Send my request';

  const byId = (list) => Object.fromEntries(list.map((o) => [o.id, o]));
  const KIND = byId(KINDS);
  const LEVEL = byId(LEVELS);
  const FOCUS_BY = byId(FOCUS);
  const TIME_BY = byId(TIMES_OF_DAY.concat(DAYS));
  const COACH = Object.fromEntries(COACHES.map((c) => [c.slug, c]));

  // ---------- markup ----------

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OPT = ' <span class="cr-opt">Optional</span>';
  const CHECK = '<svg class="cr-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICONS = {
    private: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5v-1.2A5.3 5.3 0 0 1 10.3 14h3.4a5.3 5.3 0 0 1 5.3 5.3v1.2"/>',
    small_group: '<circle cx="12" cy="7" r="3"/><circle cx="5.5" cy="9.5" r="2.3"/><circle cx="18.5" cy="9.5" r="2.3"/><path d="M7.5 20v-1a4.5 4.5 0 0 1 9 0v1"/><path d="M2 19.5v-.6a3.4 3.4 0 0 1 4.6-3.2"/><path d="M22 19.5v-.6a3.4 3.4 0 0 0-4.6-3.2"/>',
    clinic: '<rect x="3.5" y="4" width="17" height="11.5" rx="1.5"/><path d="M8 20l4-4.5 4 4.5"/><path d="M7.5 8.5h6M7.5 11.5h9"/>',
    smartdinker: '<ellipse cx="9.5" cy="9" rx="5.5" ry="6" transform="rotate(-35 9.5 9)"/><path d="M13 13.5l6.5 6.5"/><circle cx="18" cy="5.5" r="2"/>',
    little_dinkers: '<path d="M12 3.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.9l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
    not_sure: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  };
  const icon = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

  function field(id, wire, label, o = {}) {
    const describedBy = o.hint ? ` aria-describedby="${id}-hint"` : '';
    const common = `id="${id}" name="${o.name || wire}" autocomplete="${o.ac || 'off'}"${o.placeholder ? ` placeholder="${esc(o.placeholder)}"` : ''}${describedBy}`;
    const control = o.area
      ? `<textarea ${common} rows="${o.rows || 4}" maxlength="${o.max || 120}"></textarea>`
      : `<input ${common} type="${o.type || 'text'}"${o.type === 'number' ? '' : ` maxlength="${o.max || 120}"`}${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}${o.attrs ? ` ${o.attrs}` : ''}>`;
    return `<div class="cr-field${o.cls ? ` ${o.cls}` : ''}" data-cr-for="${wire}">
        <label for="${id}">${label}${o.optional ? OPT : ''}</label>${control}${o.hint ? `<p class="cr-hint" id="${id}-hint">${o.hint}</p>` : ''}
      </div>`;
  }

  /** Radio or checkbox chips. With a legend the set is its own fieldset. */
  function chips(wire, legendText, items, o = {}) {
    const type = o.type || 'radio';
    const body = items.map((it) =>
      `<label class="cr-chip"${it.attrs ? ` ${it.attrs}` : ''}><input type="${type}" name="${o.name || wire}" value="${it.value}"${it.checked ? ' checked' : ''}><span>${type === 'checkbox' ? CHECK : ''}${it.html || esc(it.label)}</span></label>`).join('');
    return legendText
      ? `<fieldset class="cr-q" data-cr-for="${wire}"><legend>${legendText}${o.optional ? OPT : ''}</legend><div class="cr-chips">${body}</div>${o.after || ''}</fieldset>`
      : `<div class="cr-q" data-cr-for="${wire}"><div class="cr-chips">${body}</div></div>`;
  }

  const card = (name, value, title, desc, art) => `
        <label class="cr-card">
          <input type="radio" name="${name}" value="${value}">
          <span class="cr-card-ui">
            ${art ? `<span class="cr-card-icon">${art}</span>` : ''}
            <span class="cr-card-text"><span class="cr-card-title">${esc(title)}</span><span class="cr-card-desc">${esc(desc)}</span></span>
            <span class="cr-card-check" aria-hidden="true">${CHECK}</span>
          </span>
        </label>`;

  const legend = (text, sub) => `<legend class="cr-legend"><span class="cr-num" aria-hidden="true"></span><span class="cr-legend-text">${text}${sub ? `<span class="cr-legend-sub">${sub}</span>` : ''}</span></legend>`;

  const coachChips = [{ value: '', label: 'Match me with the right coach', checked: true, attrs: 'data-cr-match' }]
    .concat(COACHES.map((c) => ({
      value: c.slug,
      html: `${esc(c.name)}<span class="cr-chip-tag">${c.clubs.map((k) => CLUB_SHORT[k]).join(' · ')}</span>`,
      attrs: `data-cr-coach="${c.slug}"`,
    })));

  root.innerHTML = `
  <div class="cr-layout">
    <form class="cr-form" novalidate>
      <div class="cr-progress">
        <div class="cr-progress-track" role="progressbar" aria-label="Request progress" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><span class="cr-progress-fill"></span></div>
        <span class="cr-progress-text" aria-hidden="true"></span>
      </div>

      <fieldset class="cr-step cr-lead" data-cr-step="kind">
        ${legend('What are you looking for?')}
        <div class="cr-q" data-cr-for="kind">
          <div class="cr-cards">
            ${KINDS.map((k) => card('kind', k.id, k.title, k.desc, icon(ICONS[k.id]))).join('')}
          </div>
        </div>

        <fieldset class="cr-sub" data-cr-sub="small_group" hidden disabled>
          ${chips('groupSize', 'How many players?', [{ value: '2', label: '2 players' }, { value: '3', label: '3 players' }])}
          ${chips('hasGroup', 'Do you already have your group?', [{ value: 'yes', label: 'Yes, I have my group' }, { value: 'no', label: 'Looking for partners' }], { optional: true })}
        </fieldset>

        <fieldset class="cr-sub" data-cr-sub="little_dinkers" hidden disabled>
          <div class="cr-pair">
            ${field('cr-child-name', 'childName', "Child's first name", { ac: 'off' })}
            ${field('cr-child-age', 'childAge', 'Age', { type: 'number', inputmode: 'numeric', attrs: 'min="4" max="17" step="1"', cls: 'cr-narrow' })}
          </div>
          <p class="cr-hint cr-hint-block">Little Dinkers is for kids 7 to 10. Your details go in the last step.</p>
        </fieldset>

        <fieldset class="cr-sub" data-cr-sub="not_sure" hidden disabled>
          ${field('cr-about', 'about', 'Tell us about your game', { area: true, max: 2000, rows: 3, placeholder: 'How long you have played, what you enjoy, what you want next' })}
        </fieldset>
      </fieldset>

      <fieldset class="cr-step" data-cr-step="level" hidden disabled>
        ${legend('Where is your game right now?')}
        <div class="cr-body">
          <div class="cr-q" data-cr-for="level">
            <div class="cr-cards cr-cards-level">
              ${LEVELS.map((l) => card('level', l.id, l.title, l.desc)).join('')}
            </div>
          </div>
          <div class="cr-ld-hide" data-cr-ld-hide>
            ${field('cr-dupr', 'dupr', 'DUPR rating', { type: 'number', inputmode: 'decimal', attrs: 'min="2" max="8" step="0.01"', optional: true, cls: 'cr-narrow', hint: 'If you have one. 2.0 to 8.0.' })}
          </div>
        </div>
      </fieldset>

      <fieldset class="cr-step" data-cr-step="focus" hidden disabled>
        ${legend('What do you want to work on?', 'Pick any')}
        <div class="cr-body">
          ${chips('focus', null, FOCUS.map((f) => ({ value: f.id, label: f.label })), { type: 'checkbox' })}
          ${field('cr-trouble', 'trouble', 'Anything specific giving you trouble?', { optional: true, max: 2000, placeholder: 'e.g. my third shot drop' })}
        </div>
      </fieldset>

      <fieldset class="cr-step" data-cr-step="where" hidden disabled>
        ${legend('Where and when?')}
        <div class="cr-body">
          <fieldset class="cr-q" data-cr-for="club">
            <legend>Club</legend>
            <div class="cr-cards cr-cards-club">
              ${CLUBS.map((c) => card('club', c.id, c.title, c.desc)).join('')}
            </div>
          </fieldset>
          <fieldset class="cr-q" data-cr-for="times">
            <legend>Times that work <span class="cr-legend-sub">Pick any</span></legend>
            <div class="cr-chips">
              ${TIMES_OF_DAY.map((t) => `<label class="cr-chip"><input type="checkbox" name="times" value="${t.id}"><span>${CHECK}${t.label}</span></label>`).join('')}
            </div>
            <div class="cr-chips cr-chips-gap">
              ${DAYS.map((t) => `<label class="cr-chip"><input type="checkbox" name="times" value="${t.id}"><span>${CHECK}${t.label}</span></label>`).join('')}
            </div>
          </fieldset>
        </div>
      </fieldset>

      <fieldset class="cr-step" data-cr-step="coach" hidden disabled>
        ${legend('A coach in mind?')}
        <div class="cr-body">
          ${chips('coach', null, coachChips)}
          <p class="cr-hint" data-cr-coach-note></p>
        </div>
      </fieldset>

      <fieldset class="cr-step" data-cr-step="details" hidden disabled>
        ${legend('Your details')}
        <div class="cr-body">
          ${field('cr-name', 'name', 'Your name', { ac: 'name' })}
          <div class="cr-pair cr-pair-even">
            ${field('cr-email', 'email', 'Email', { type: 'email', ac: 'email', inputmode: 'email' })}
            ${field('cr-phone', 'phone', 'Phone', { type: 'tel', ac: 'tel', inputmode: 'tel' })}
          </div>
          <label class="cr-check"><input type="checkbox" id="cr-news" name="newsOptIn"><span class="cr-check-box" aria-hidden="true">${CHECK}</span><span>Send me club news and offers</span></label>
        </div>
      </fieldset>

      <div class="cr-hp" aria-hidden="true">
        <label for="cr-hp-field">Leave this field empty</label>
        <input id="cr-hp-field" name="cr_hp_field" type="text" tabindex="-1" autocomplete="off">
      </div>

      <fieldset class="cr-step" data-cr-step="send" hidden disabled>
        <div class="cr-body cr-send">
          <div class="cr-status" role="alert" hidden></div>
          <button type="submit" class="btn cr-submit">${SUBMIT_TEXT}</button>
          <p class="cr-hint">A Springs coach will reach out to set things up.</p>
        </div>
      </fieldset>
    </form>

    <aside class="cr-side" aria-label="Your request so far">
      <button type="button" class="cr-bar" aria-expanded="false" aria-controls="cr-summary">
        <span class="cr-bar-text"><span class="cr-bar-kicker">Your request</span><span class="cr-bar-line" data-cr-out="line">Pick what you're looking for</span></span>
        <span class="cr-bar-toggle"><span data-cr-bar-label>Details</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </button>
      <div class="cr-summary" id="cr-summary">
        <p class="cr-side-kicker">Your request</p>
        <dl class="cr-rows">
          <div><dt>Looking for</dt><dd class="is-empty" data-cr-out="kind">${DASH}</dd></div>
          <div><dt>Level</dt><dd class="is-empty" data-cr-out="level">${DASH}</dd></div>
          <div data-cr-row="focus"><dt>Work on</dt><dd class="is-empty" data-cr-out="focus">${DASH}</dd></div>
          <div><dt>Club</dt><dd class="is-empty" data-cr-out="club">${DASH}</dd></div>
          <div><dt>Times</dt><dd class="is-empty" data-cr-out="times">${DASH}</dd></div>
          <div><dt>Coach</dt><dd class="is-empty" data-cr-out="coach">${DASH}</dd></div>
        </dl>
        <p class="cr-suggest" data-cr-out="suggest" hidden></p>
      </div>
    </aside>
  </div>`;

  // ---------- helpers ----------

  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => Array.from(el.querySelectorAll(sel));
  const form = $('.cr-form');
  const side = $('.cr-side');
  const out = (key) => $(`[data-cr-out="${key}"]`);
  const step = (name) => $(`[data-cr-step="${name}"]`);
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shownAt = Date.now(); // the form is drawn here; elapsedMs counts from this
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

  /** Unfold or fold a block: height and opacity over 220ms, instant under reduced motion. Folded blocks are disabled. */
  function setShown(el, show) {
    if (!el) return;
    const want = show ? '1' : '0';
    if ((el.dataset.crShown || (el.hidden ? '0' : '1')) === want) return;
    el.dataset.crShown = want;
    if ('disabled' in el) el.disabled = !show;
    clearTimeout(el._crTimer);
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
    el._crTimer = setTimeout(done, 240);
  }

  const isShown = (el) => !el.closest('[hidden], [data-cr-shown="0"]');

  // ---------- reading the form ----------

  function readState() {
    const pick = (name) => { const el = form.querySelector(`input[name="${name}"]:checked`); return el ? el.value : null; };
    const many = (name) => $$(`input[name="${name}"]:checked`, form).map((el) => el.value);
    const val = (id) => document.getElementById(id).value;
    const str = (id) => val(id).trim();
    const num = (id) => { const s = val(id).trim(); return s === '' ? null : Number(s); };
    const kind = pick('kind');
    const ld = kind === 'little_dinkers';
    const has = pick('hasGroup');
    const size = pick('groupSize');
    const coach = pick('coach');
    return {
      kind,
      groupSize: kind === 'small_group' && size ? Number(size) : null,
      hasGroup: kind === 'small_group' && has ? has === 'yes' : null,
      childName: ld ? str('cr-child-name') : null,
      childAge: ld ? num('cr-child-age') : null,
      level: pick('level'),
      dupr: ld ? null : num('cr-dupr'),
      duprRaw: str('cr-dupr'),
      focus: ld ? [] : many('focus'),
      trouble: ld ? '' : str('cr-trouble'),
      about: kind === 'not_sure' ? str('cr-about') : '',
      club: pick('club'),
      times: many('times'),
      coach: coach || null,
      name: str('cr-name'),
      email: str('cr-email'),
      phone: str('cr-phone'),
      newsOptIn: $('#cr-news').checked,
      website: val('cr-hp-field'), // the honeypot; sent under the key `website`
    };
  }

  /** The JSON body, exactly the wire contract's keys. */
  function wireBody(s) {
    return {
      kind: s.kind,
      groupSize: s.groupSize,
      hasGroup: s.hasGroup,
      childName: s.childName,
      childAge: s.childAge,
      level: s.level,
      dupr: s.dupr,
      focus: s.focus,
      trouble: s.trouble,
      about: s.about,
      club: s.club,
      times: s.times,
      coach: s.coach,
      name: s.name,
      email: s.email,
      phone: s.phone,
      newsOptIn: s.newsOptIn,
      website: s.website,
      elapsedMs: Date.now() - shownAt,
      submissionId,
    };
  }

  // ---------- validation (same rules and wording as parseRequest on the server) ----------

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneOk = (raw) => { const d = String(raw).replace(/\D/g, ''); return d.length === 10 || (d.length === 11 && d[0] === '1'); };

  function validate(s) {
    const e = {};
    const text = (key, value, required, max = 120) => {
      const v = (value || '').trim();
      if (!v && required) e[key] = required;
      else if (v.length > max) e[key] = `Keep this under ${max.toLocaleString('en-US')} characters.`;
    };
    if (!s.kind) e.kind = "Pick what you're looking for.";
    if (s.kind === 'small_group' && s.groupSize !== 2 && s.groupSize !== 3) e.groupSize = 'Pick 2 or 3 players.';
    if (s.kind === 'little_dinkers') {
      text('childName', s.childName, "Add your child's name.");
      const a = s.childAge;
      if (typeof a !== 'number' || !Number.isInteger(a) || a < 4 || a > 17) e.childAge = 'Little Dinkers is for ages 4 to 17.';
    }
    if (s.kind === 'not_sure') text('about', s.about, "Tell us a bit about what you're looking for.", 2000);
    if (!s.level) e.level = 'Pick your level.';
    if (s.kind !== 'little_dinkers') {
      const d = s.dupr;
      if (s.duprRaw !== '' && (d === null || !Number.isFinite(d) || d < 2 || d > 8)) e.dupr = 'Enter a DUPR rating from 2.0 to 8.0, or leave it blank.';
      // The server takes no focus at all; here the "coach's call" chip is the way to skip it.
      if (s.kind && !s.focus.length) e.focus = "Pick at least one, or choose Not sure, coach's call.";
      text('trouble', s.trouble, null, 2000);
    }
    if (!s.club) e.club = 'Pick a club.';
    if (!s.times.length) e.times = 'Pick at least one time that works.';
    text('name', s.name, 'Add your name.');
    if (s.name && !e.name && !/\p{L}/u.test(s.name)) e.name = 'Add your name.';
    text('email', s.email, 'Add an email we can reach you at.');
    if (s.email && !e.email && !EMAIL_RE.test(s.email.toLowerCase())) e.email = "That email doesn't look right.";
    text('phone', s.phone, 'Add a phone number we can reach you at.');
    if (s.phone && !e.phone && !phoneOk(s.phone)) e.phone = "That phone number doesn't look right. Use a 10-digit US number.";
    return e;
  }

  /** Required answers on the current path, for the progress bar. */
  function requiredKeys(s) {
    const keys = ['kind'];
    if (s.kind === 'small_group') keys.push('groupSize');
    if (s.kind === 'little_dinkers') keys.push('childName', 'childAge');
    if (s.kind === 'not_sure') keys.push('about');
    keys.push('level');
    if (s.kind !== 'little_dinkers') keys.push('focus');
    keys.push('club', 'times', 'name', 'email', 'phone');
    return keys;
  }

  // ---------- inline errors ----------

  const wrapperFor = (key) => $$(`[data-cr-for="${key}"]`).find(isShown) || null;

  function setError(w, msg) {
    const key = w.dataset.crFor;
    const errId = `cr-err-${key}`;
    let p = w.querySelector(':scope > .cr-error');
    if (msg) {
      if (!p) {
        p = document.createElement('p');
        p.className = 'cr-error';
        p.id = errId;
        w.appendChild(p);
      }
      if (p.textContent !== msg) p.textContent = msg;
    } else if (p) {
      p.remove();
    }
    w.classList.toggle('has-error', !!msg);
    $$('input, textarea', w).forEach((c) => {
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
    const targets = keys ? keys.map(wrapperFor).filter(Boolean) : $$('[data-cr-for]').filter(isShown);
    targets.forEach((w) => setError(w, errors[w.dataset.crFor] || ''));
    return Object.keys(errors).filter((k) => !wrapperFor(k));
  }

  function focusFirstError() {
    const w = $$('[data-cr-for].has-error').find(isShown);
    if (!w) return false;
    const control = w.querySelector('input:checked') || w.querySelector('input:not([tabindex="-1"]), textarea');
    if (control) control.focus({ preventScroll: true });
    w.scrollIntoView({ block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth' });
    return true;
  }

  // ---------- unfolding ----------

  const opened = new Set(['kind']);

  /** Each step opens once the one before it has an answer, and stays open. */
  function unfold(s) {
    const ld = s.kind === 'little_dinkers';
    if (s.kind) opened.add('level');
    if (s.kind && s.level) { opened.add('focus'); if (ld) opened.add('where'); }
    if (opened.has('focus') && s.focus.length) opened.add('where');
    if (opened.has('where') && s.club && s.times.length) ['coach', 'details', 'send'].forEach((k) => opened.add(k));

    ['small_group', 'little_dinkers', 'not_sure'].forEach((k) => setShown($(`[data-cr-sub="${k}"]`), s.kind === k));
    setShown($('[data-cr-ld-hide]'), !ld);
    ['level', 'focus', 'where', 'coach', 'details', 'send'].forEach((k) => setShown(step(k), opened.has(k) && !(k === 'focus' && ld)));

    // Number the steps that are on the path (Little Dinkers skips "work on").
    let n = 0;
    ['kind', 'level', 'focus', 'where', 'coach', 'details'].forEach((k) => {
      if (k === 'focus' && ld) return;
      n += 1;
      $('.cr-num', step(k)).textContent = String(n);
    });
  }

  /** The coach list shows only coaches at the chosen club (all of them for Either). */
  function filterCoaches(club) {
    let lost = false;
    $$('[data-cr-coach]').forEach((label) => {
      const c = COACH[label.dataset.crCoach];
      const fits = !club || club === 'either' || c.clubs.includes(club);
      const input = $('input', label);
      if (!fits && input.checked) lost = true;
      label.hidden = !fits;
      input.disabled = !fits;
    });
    if (lost) $('[data-cr-match] input').checked = true;
    const note = $('[data-cr-coach-note]');
    note.textContent = club === 'east' || club === 'west' ? `Showing coaches at ${CLUB_SHORT[club]}.` : 'Showing coaches at both clubs.';
  }

  // ---------- the side card ----------

  const listText = (ids, map) => ids.map((id) => map[id].label).join(', ');

  function describe(s) {
    const d = { kind: DASH, level: DASH, focus: DASH, club: DASH, times: DASH, coach: DASH, suggest: '', line: "Pick what you're looking for" };
    if (s.kind) {
      let k = KIND[s.kind].title;
      if (s.kind === 'small_group' && s.groupSize) k += `, ${s.groupSize} players`;
      if (s.kind === 'little_dinkers' && s.childName) k += `, ${s.childName}${Number.isInteger(s.childAge) ? ` (${s.childAge})` : ''}`;
      d.kind = k;
      d.line = KIND[s.kind].title;
    }
    if (s.level) {
      d.level = LEVEL[s.level].title + (s.dupr !== null && Number.isFinite(s.dupr) && s.dupr >= 2 && s.dupr <= 8 ? `, DUPR ${s.dupr}` : '');
      if (s.kind !== 'little_dinkers') d.suggest = SUGGESTION[s.level];
      if (s.kind) d.line = `${KIND[s.kind].title} · ${LEVEL[s.level].title}`;
    }
    if (s.focus.length) d.focus = listText(s.focus, FOCUS_BY);
    if (s.club) d.club = CLUB_TEXT[s.club];
    if (s.times.length) d.times = listText(s.times, TIME_BY);
    if (opened.has('coach')) d.coach = s.coach && COACH[s.coach] ? COACH[s.coach].name : 'Match me';
    return d;
  }

  function render() {
    const s = readState();
    unfold(s);
    const d = describe(s);
    ['kind', 'level', 'focus', 'club', 'times', 'coach'].forEach((k) => {
      const el = out(k);
      if (el.textContent !== d[k]) {
        el.textContent = d[k];
        el.classList.toggle('is-empty', d[k] === DASH);
        el.classList.remove('is-fresh');
        if (d[k] !== DASH && !prefersReduced()) { void el.offsetWidth; el.classList.add('is-fresh'); }
      }
    });
    $('[data-cr-row="focus"]').hidden = s.kind === 'little_dinkers';
    const sug = out('suggest');
    if (sug.textContent !== d.suggest) sug.textContent = d.suggest;
    sug.hidden = !d.suggest;
    const line = out('line');
    if (line.textContent !== d.line) line.textContent = d.line;

    const errors = validate(s);
    const keys = requiredKeys(s);
    const done = keys.filter((k) => !errors[k]).length;
    const bar = $('.cr-progress-track');
    bar.setAttribute('aria-valuemax', String(keys.length));
    bar.setAttribute('aria-valuenow', String(done));
    bar.setAttribute('aria-valuetext', `${done} of ${keys.length} answered`);
    $('.cr-progress-fill').style.transform = `scaleX(${keys.length ? done / keys.length : 0})`;
    $('.cr-progress-text').textContent = s.kind ? `${done} of ${keys.length}` : '';
    root.classList.toggle('is-complete', done === keys.length);
    root.classList.toggle('has-kind', !!s.kind);
    return s;
  }

  // ---------- events ----------

  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'club') filterCoaches(t.value);
    const s = render();
    // A choice that answers a question clears its error at once.
    if (t.type === 'radio' || t.type === 'checkbox') {
      const w = t.closest('[data-cr-for]');
      if (w && w.classList.contains('has-error')) setError(w, validate(s)[w.dataset.crFor] || '');
    }
    refreshFieldError(t);
  });

  form.addEventListener('input', (e) => { render(); refreshFieldError(e.target); });

  /** Once a field shows an error, keep it in step as the visitor fixes it. */
  function refreshFieldError(t) {
    const w = t.closest && t.closest('[data-cr-for]');
    if (!w || !w.classList.contains('has-error')) return;
    setError(w, validate(readState())[w.dataset.crFor] || '');
  }

  form.addEventListener('focusout', (e) => {
    const t = e.target;
    if (t.type === 'radio' || t.type === 'checkbox') return;
    const w = t.closest && t.closest('[data-cr-for]');
    if (!w) return;
    if (e.relatedTarget && w.contains(e.relatedTarget)) return;
    if (t.value.trim() === '' && !w.classList.contains('has-error')) return; // don't scold an empty field just passed through
    setError(w, validate(readState())[w.dataset.crFor] || '');
  });

  // Enter picks a card or chip (Space already does) instead of sending the form.
  // In a text box Enter sends as usual; until the last step is open the send button is disabled.
  form.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key !== 'Enter' || (t.type !== 'radio' && t.type !== 'checkbox')) return;
    e.preventDefault();
    if (t.type === 'checkbox' || !t.checked) t.click();
  });

  // Summary card as a bottom bar on narrow screens
  const barBtn = $('.cr-bar');
  function setOpen(open) {
    side.classList.toggle('is-open', open);
    barBtn.setAttribute('aria-expanded', String(open));
    $('[data-cr-bar-label]').textContent = open ? 'Hide' : 'Details';
  }
  barBtn.addEventListener('click', () => setOpen(!side.classList.contains('is-open')));
  side.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) { setOpen(false); barBtn.focus(); } });

  // Keep the sticky card clear of the site header and the phone "Book" bar.
  function measure() {
    const header = document.querySelector('.site-header');
    const dock = document.querySelector('.mobile-book-bar');
    root.style.setProperty('--cr-head', `${header ? header.offsetHeight : 0}px`);
    root.style.setProperty('--cr-dock', `${dock && getComputedStyle(dock).display !== 'none' ? dock.offsetHeight : 0}px`);
  }
  measure();
  window.addEventListener('resize', measure, { passive: true });

  function scrollToForm() {
    const head = parseFloat(root.style.getPropertyValue('--cr-head')) || 0;
    const y = root.getBoundingClientRect().top + window.scrollY - head - 16;
    window.scrollTo({ top: y, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }

  // ---------- sending ----------

  const status = $('.cr-status');
  const submitBtn = $('.cr-submit');

  function showStatus(text) {
    status.textContent = text;
    status.hidden = false;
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
      const fieldError = $$('[data-cr-for].has-error').some(isShown);
      if (!fieldError && !leftoverText) showStatus(DONE_FAIL); // never leave the visitor with no feedback
    } else {
      showStatus(DONE_FAIL);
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
    doneEl = document.createElement('div');
    doneEl.className = 'cr-done';
    const badge = document.createElement('span');
    badge.className = 'cr-done-badge';
    badge.innerHTML = CHECK;
    const h = document.createElement('h3');
    h.tabIndex = -1;
    h.textContent = `Got it, ${first}. A Springs coach will reach out within two days.`;
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'cr-again';
    again.textContent = 'Send another request';
    again.addEventListener('click', () => {
      showForm();
      const r = $('input[name="kind"]:checked') || $('input[name="kind"]');
      r.focus();
    });
    doneEl.append(badge, h, again);
    form.hidden = true;
    side.hidden = true;
    root.classList.add('is-done');
    form.after(doneEl);
    submissionId = uuid(); // that id is used; anything sent from here on is a new request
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

  filterCoaches(null);
  render();
})();
