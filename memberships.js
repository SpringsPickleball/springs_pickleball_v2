// ---------------------------------------------------------------
// Membership pricing + savings calculator
// Edit PLANS and GUEST_RATES below to change pricing assumptions.
// ---------------------------------------------------------------

const SIGNUP = {
  west: 'https://app.courtreserve.com/Online/Memberships/Public/8778',
  east: 'https://app.courtreserve.com/Online/Memberships/Public/15687',
};

const PLANS = {
  guest: {
    name: 'Free Guest',
    variants: {
      single: {
        annual: { name: 'Free Guest', amount: 0, label: '/visit', billingText: 'no monthly dues; pay guest rates' },
        monthly: { name: 'Free Guest', amount: 0, label: '/visit', billingText: 'no monthly dues; pay guest rates' },
      },
      couples: {
        annual: { name: 'Free Guest', amount: 0, label: '/visit', billingText: 'no monthly dues; pay guest rates' },
        monthly: { name: 'Free Guest', amount: 0, label: '/visit', billingText: 'no monthly dues; pay guest rates' },
      },
    },
    description: 'No monthly dues. Pay guest rates for courts and open play.',
    perks: [
      'No monthly membership dues',
      'Pay standard guest rates for courts and open play',
      '3-day advance booking access',
      'Access to both Springs Pickleball locations',
      'Upgrade to Flex or Unlimited any time',
    ],
    stats: [
      ['Advance booking', '3 days'],
      ['Open play', 'Guest rate'],
      ['Court rentals', 'Guest rate'],
      ['Leagues & tournaments', 'Full price'],
    ],
    includes: [
      ['No monthly dues', 'No monthly membership dues.'],
      ['Pay as you play', 'Pay standard guest rates for courts and open play.'],
      ['3-day advance booking', '3-day advance booking access.'],
      ['Both locations', 'Access to both Springs Pickleball locations.'],
      ['Upgrade any time', 'Upgrade to Flex or Unlimited any time.'],
    ],
    example: {
      label: 'Example: Guest play',
      value: '$144',
      unit: '/mo',
      text: '<strong>8 open plays a month</strong> (4 daytime, 4 evening) at standard guest rates comes to $144. The same month on Flex is $111 with dues included.',
    },
    upsell: {
      to: 'flex',
      points: [
        '<strong>50% off</strong> court rentals and open play',
        '<strong>7-day</strong> advance registration, up from 3 days',
        'Discounts on leagues and Springs Pickleball-run tournaments',
        'From <strong>$39 / month</strong> on an annual membership',
      ],
    },
    policies: ['everyone', 'cancellations', 'upgrading', 'juniors', 'onCourt', 'notAllowed'],
  },
  flex: {
    name: 'Flex',
    variants: {
      single: {
        annual: { name: 'Flex Annual Membership', amount: 39, label: '/mo', billingText: 'normally $49/mo' },
        monthly: { name: 'Flex Month to Month Membership', amount: 49, label: '/mo', billingText: 'no annual contract' },
      },
      couples: {
        annual: { name: 'Couples Flex Annual Membership', amount: 69, label: '/mo', billingText: 'normally $98/mo' },
      },
    },
    description: 'Save 50% on open play and court rentals, with early 7-day registration access.',
    perks: [
      '50% off court rentals and open play',
      '7-day advance registration for prime open play and court spots',
      'Free paddle demos ($5 for premium paddles) and 10% account credit on paddle purchases',
      'Free access to dink room, gym, and shower rooms',
      'Discounts on leagues and Springs Pickleball-run tournaments',
    ],
    stats: [
      ['Advance booking', '7 days'],
      ['Open play', '50% off'],
      ['Court rentals', '50% off'],
      ['Leagues & tournaments', 'Discounted'],
    ],
    includes: [
      ['50% off play', '50% off court rentals and open play: $8 daytime and $10 evening open play.'],
      ['7-day advance registration', '7-day advance registration for prime open play and court spots.'],
      ['Paddle perks', 'Free paddle demos ($5 for premium paddles) and 10% account credit on paddle purchases.'],
      ['Club amenities', 'Free access to dink room, gym, and shower rooms.'],
      ['Event discounts', 'Discounts on leagues and Springs Pickleball-run tournaments.'],
      ['Both locations', 'Access to both Springs Pickleball locations.'],
    ],
    example: {
      label: 'Savings vs Free Guest',
      value: '$33',
      unit: '/mo',
      text: '<strong>8 open plays a month</strong> (4 daytime, 4 evening): $144 as a Guest. On Flex it is $72 in play plus $39 dues, $111 in all. Flex pays for itself from <strong>5 open plays a month</strong>.',
    },
    upsell: {
      to: 'unlimited',
      points: [
        '<strong>Free</strong> open play sessions and doubles court rentals',
        '<strong>9-day</strong> advance reservations, up from 7 days',
        '<strong>50% off</strong> Springs Pickleball leagues and tournaments',
        'Children under 18 receive Flex rates',
        'Guest passes included',
        'From <strong>$119 / month</strong> on an annual membership',
      ],
    },
    policies: ['billing', 'annual', 'monthToMonthFlex', 'changes', 'cancellations', 'healthPause'],
  },
  unlimited: {
    name: 'Unlimited',
    featured: true,
    variants: {
      single: {
        annual: { name: 'Unlimited Annual Membership', amount: 119, label: '/mo', billingText: 'standard annual rate', promo: '$100 paddle credit' },
        monthly: { name: 'Unlimited Month to Month Membership', amount: 149, label: '/mo', billingText: 'no annual contract', promo: '$10 off' },
      },
      couples: {
        annual: { name: 'Couples Unlimited Annual Membership', amount: 229, label: '/mo', billingText: 'normally $238/mo', promo: '$200 paddle credit for two paddles' },
      },
    },
    description: 'Never pay for open play or doubles court rentals, with 9-day advance reservations.',
    perks: [
      'Free court rentals for doubles play',
      'Free open play sessions',
      'Children under 18 receive Flex rates',
      '9-day advance reservations',
      'Free drilling and singles time when courts are available',
      '50% off Springs Pickleball leagues and tournaments',
    ],
    stats: [
      ['Advance booking', '9 days'],
      ['Open play', 'Free'],
      ['Doubles rentals', 'Free'],
      ['Leagues & tournaments', '50% off'],
    ],
    includes: [
      ['Doubles court rentals', 'Free court rentals for doubles play, with 9-day advance reservations.'],
      ['Open play', 'Free standard two-hour open play sessions, subject to registration and eligibility.'],
      ['Singles & drilling', 'Free drilling and singles time when courts are available.'],
      ['Leagues & tournaments', '50% off Springs Pickleball leagues and tournaments.'],
      ['Family & guests', 'Children under 18 receive Flex rates. Guest passes included. Access to both East and West locations.'],
      ['Paddle perks', 'Free paddle demos ($5 for premium paddles) and 10% account credit on paddle purchases.'],
    ],
    primeTime: true,
    programming: 'Paddle Up typically runs 2.5–3 hours and is separately priced at a discounted member rate. Late cancellations within four hours and no-shows may incur a $10 fee. Verified sessions require the applicable rating; staff cannot override eligibility.',
    example: {
      label: 'Savings vs Flex',
      value: '$28',
      unit: '/mo',
      text: '<strong>12 open plays a month</strong> (6 daytime at $8, 6 evening at $10): $147 on Flex with dues, $119 on Unlimited. Unlimited is ahead from <strong>10 open plays a month</strong>, before free court rentals and 50% off leagues.',
    },
    upsell: {
      to: 'ultimate',
      points: [
        '<strong>Free</strong> Springs leagues and tournaments, up from 50% off',
        '<strong>Free</strong> ball machine once a week',
        '<strong>One free clinic</strong> a month, up to $25',
        '<strong>10-day</strong> advance reservations, up from 9 days',
        '<strong>$159 / month</strong> on an annual membership',
      ],
    },
    policies: ['billing', 'annual', 'dailyPlay', 'changes', 'cancellations'],
  },
  ultimate: {
    name: 'Ultimate',
    variants: {
      single: {
        annual: { name: 'Ultimate Annual Membership', amount: 159, label: '/mo', billingText: 'annual membership', promo: '$100 paddle credit' },
      },
      couples: {},
    },
    description: 'Our top membership, with free open play, court rentals, Springs leagues and tournaments, and guest passes.',
    perks: [
      'Free open play and court rentals for doubles play',
      'Free Springs leagues and tournaments',
      'Free ball machine once a week',
      'One free clinic a month, up to $25',
      '10-day advance reservations',
      'Guest passes included',
    ],
    stats: [
      ['Advance booking', '10 days'],
      ['Open play', 'Free'],
      ['Doubles rentals', 'Free'],
      ['Leagues & tournaments', 'Free'],
    ],
    includes: [
      ['Free play', 'Free open play and court rentals for doubles play.'],
      ['Free leagues & tournaments', 'Free Springs leagues and tournaments.'],
      ['Free ball machine', 'Free ball machine once a week.'],
      ['Free monthly clinic', 'One free clinic a month, up to $25.'],
      ['10-day advance reservations', 'The earliest booking window.'],
      ['Guest passes', 'Guest passes included.'],
      ['Paddle perks', 'Free paddle demos ($5 for premium paddles) and 10% account credit on paddle purchases.'],
      ['Both locations', 'Access to both Springs Pickleball locations.'],
    ],
    primeTime: true,
    example: {
      label: 'Savings vs Unlimited',
      value: '$180',
      unit: '/yr',
      text: '<strong>4 leagues, 4 tournaments and a clinic every month:</strong> $360 in entry fees at 50% off plus $300 in clinics on Unlimited, $660 in all. On Ultimate they are free for $480 more a year in dues, before the weekly free ball machine.',
      footnote: 'Example uses standard rates: $120 league, $60 tournament, $25 clinic.',
    },
    policies: ['billing', 'annual', 'dailyPlay', 'changes', 'cancellations'],
  },
};

const PLAN_ORDER = ['guest', 'flex', 'unlimited', 'ultimate'];

// Christmas Paddle & Membership Special. Variants with a `promo` show it on their
// card until this date (inclusive). New memberships only, while paddles last.
const PROMO_END = '2026-12-31';
const PROMO_END_LABEL = '12/31/26';

function promoActive() {
  const d = new Date();
  const today = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  return today <= PROMO_END;
}

// Key policies, shown in each plan's details. Summary only; the full terms live in CourtReserve.
const POLICIES = {
  billing: ['Billing', 'your card is charged for the first month at sign-up, then at the start of each month for dues plus any court, event or pro shop charges.'],
  annual: ['Annual memberships', 'one year, paid monthly, renewing automatically unless canceled before the next billing year. No refunds or proration of fees already paid.'],
  monthToMonthFlex: ['Month-to-month Flex', 'can be canceled or paused at any time, in one-month increments. A paused or canceled membership changes to Guest.'],
  changes: ['Changes', 'upgrade any time. Downgrade or cancel at the end of your annual commitment.'],
  cancellations: ['Court and event cancellations', 'please cancel at least 24 hours ahead. Canceling within 4 hours of the start time incurs a $10 fee. No refund for no-shows.'],
  healthPause: ['Health pause', "with a physician's written verification, a membership can be extended at no charge for up to three months."],
  dailyPlay: ['Daily play', 'one open play a day or up to 2 hours of reserved court time, with more available at the top of the hour when there is space.'],
  everyone: ['Everyone on court', 'these policies apply to members and guests, and a signed Waiver and Release of Liability is required.'],
  upgrading: ['Upgrading', 'a Guest membership can be changed to a paid membership at any time.'],
  juniors: ['Juniors', 'minimum age on court is 7. Juniors under 13 need a parent or legal guardian supervising unless with Springs Pickleball coaching staff.'],
  onCourt: ['On court', 'shirt and non-marking court shoes required.'],
  notAllowed: ['Not allowed', 'outside alcohol, outside speakers, or coaching by outside instructors.'],
};

const EXAMPLE_FOOTNOTE = 'Standard guest open play rates: $16 daytime, $20 evening.';
const POLICY_FOOTNOTE = 'Summary only. The full Policies, Terms and Conditions, and Membership Agreement are in the Springs Pickleball CourtReserve app.';

// Compare-at-a-glance table. Cells: string, true (included), or null (not included).
// Pricing rows are built from PLANS so prices only live in one place.
const COMPARE = [
  { section: 'Pricing' },
  { label: 'Annual membership', cells: plan => priceCell(plan, 'single', 'annual') },
  { label: 'Month-to-month (no annual contract)', cells: plan => plan === PLANS.guest ? null : priceCell(plan, 'single', 'monthly') },
  { label: 'Couples annual membership', cells: plan => plan === PLANS.guest ? null : priceCell(plan, 'couples', 'annual', true) },
  { section: 'Booking & court time' },
  { label: 'Access to both locations, East + West', cells: [true, true, true, true] },
  { label: 'Advance booking window', cells: ['3 days', '7 days', '9 days', '10 days'] },
  { label: 'Open play', cells: ['Guest rate', '50% off', 'Free', 'Free'] },
  { label: 'Doubles court rentals', cells: ['Guest rate', '50% off', 'Free', 'Free'] },
  { label: 'Free singles & drilling time when courts are available', cells: [null, null, true, true] },
  { section: 'Leagues & tournaments' },
  { label: 'Springs leagues & Springs-run tournaments', cells: ['Full price', 'Member discount', '50% off', 'Free'] },
  { section: 'Extras' },
  { label: 'Free dink room, gym & shower room access', cells: [null, true, true, true] },
  { label: 'Free paddle demos ($5 for premium paddles) + 10% account credit on paddle purchases', cells: [null, true, true, true] },
  { label: 'Children under 18 receive Flex rates', cells: [null, null, true, true] },
  { label: 'Free ball machine', cells: [null, null, null, 'Once a week'] },
  { label: 'Free clinic each month (up to $25)', cells: [null, null, null, true] },
  { label: 'Guest passes included', cells: [null, null, true, true] },
];

const GUEST_RATES = {
  openPlay: 16,        // daytime rate per 2-hr session
  openPlayEvening: 20, // evening (prime-time) rate per 2-hr session
  courtPerHr: 34,      // daytime rate per hour (full court up to 6); prime time is $40
  league: 120,         // per 6-week league
  tournament: 60,      // typical tournament entry
  clinic: 25,          // per clinic (standard rate per the Membership Guide)
};

// Ultimate includes one free clinic a month, worth up to this much.
const ULTIMATE_CLINIC_CREDIT = 25;

// Flex-member rates for calculator
const FLEX_RATES = {
  openPlay: 8,
  openPlayEvening: 10,
  courtPerHr: 17,
  league: 96,          // ~20% off
  tournament: 48,      // ~20% off
};

// ---------------------------------------------------------------
// Render pricing cards based on toggle state
// ---------------------------------------------------------------

const state = { billing: 'annual', party: 'single' };
let calculatorStarted = false;

function planVariant(plan) {
  return plan.variants[state.party]?.[state.billing] || null;
}

function planAnnualCost(plan, billing = state.billing, party = state.party) {
  const variant = plan.variants[party]?.[billing] || null;
  if (!variant) return null;
  return variant.amount * 12;
}

function money(n) {
  return '$' + Math.round(n).toLocaleString();
}

function moneyMonthly(n) {
  return '$' + Math.round(n).toLocaleString();
}

function inputNumber(id) {
  return Math.max(0, parseFloat(document.getElementById(id)?.value) || 0);
}

function trackMembershipEvent(name, props = {}) {
  if (!window.spTrack) return;
  window.spTrack(name, {
    ...props,
    billing: state.billing,
    party: state.party,
  });
}

function calculatorInputs() {
  return {
    open_play_sessions_per_week: inputNumber('calc-openplay') + inputNumber('calc-openplay-evening'),
    evening_open_play_sessions_per_week: inputNumber('calc-openplay-evening'),
    court_hours_per_week: inputNumber('calc-court'),
    leagues_per_year: inputNumber('calc-leagues'),
    tournaments_per_year: inputNumber('calc-tourneys'),
    clinics_per_month: inputNumber('calc-clinics'),
    kids_under_18_free_flex: inputNumber('calc-kids'),
    couples: Boolean(document.getElementById('calc-couples')?.checked),
  };
}

function trackCalculatorStarted(source) {
  if (calculatorStarted) return;
  calculatorStarted = true;
  trackMembershipEvent('membership_calculator_started', {
    source,
    ...calculatorInputs(),
  });
}

function statsHtml(plan) {
  return `<dl class="plan-stats">${plan.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

function renderPlans() {
  const grid = document.getElementById('plan-grid');
  if (!grid) return;
  grid.innerHTML = '';

  PLAN_ORDER.forEach(key => {
    const plan = PLANS[key];
    const variant = planVariant(plan);
    if (!variant) return;

    const el = document.createElement('div');
    el.className = ['plan', `plan-${key}`, plan.featured ? 'featured' : ''].filter(Boolean).join(' ');
    el.innerHTML = `
      <h3 class="plan-title">${plan.name}</h3>
      <div class="price">${money(variant.amount)}<small>${variant.label}</small></div>
      ${variant?.name ? `<p class="plan-variant">${variant.name}</p>` : ''}
      ${variant?.billingText ? `<p class="plan-note">${variant.billingText}</p>` : ''}
      ${variant?.promo && promoActive() ? `<p class="plan-promo"><strong>${variant.promo}</strong> until ${PROMO_END_LABEL}<small>New members only, while paddles last</small></p>` : ''}
      ${statsHtml(plan)}
      ${plan.description ? `<p>${plan.description}</p>` : ''}
      <ul>${plan.perks.map(p => `<li>${p}</li>`).join('')}</ul>
      <button type="button" class="plan-details-btn" data-plan-details="${key}">See full details &amp; policies <span aria-hidden="true">&rarr;</span></button>
      <div class="plan-ctas">
        <a href="${SIGNUP.west}" class="btn" target="_blank" rel="noopener">Join at West</a>
        <a href="${SIGNUP.east}" class="btn" target="_blank" rel="noopener">Join at East</a>
      </div>
    `;
    el.querySelectorAll('.plan-ctas a').forEach(link => {
      link.addEventListener('click', () => {
        trackMembershipEvent('membership_plan_cta_clicked', {
          plan_key: key,
          plan_name: plan.name,
          variant_name: variant?.name || null,
          available: Boolean(variant),
          location: link.href.includes('/8778') ? 'west' : 'east',
        });
      });
    });
    // Clicking anywhere on the card (other than a link or button) opens its details.
    el.addEventListener('click', e => {
      if (e.target.closest('a, button:not(.plan-details-btn)')) return;
      openPlanDetails(key, e.target.closest('.plan-details-btn') ? 'card_button' : 'card');
    });
    grid.appendChild(el);
  });
  grid.style.setProperty('--plan-count', grid.children.length);
}

// ---------------------------------------------------------------
// Compare at a glance
// ---------------------------------------------------------------

function priceCell(plan, party, billing, showNormal = false) {
  const variant = plan.variants[party]?.[billing];
  if (!variant) return null;
  if (variant.amount === 0) return '$0';
  const normal = showNormal && /^normally /.test(variant.billingText || '')
    ? `<small>${variant.billingText.replace('/mo', ' / mo')}</small>`
    : '';
  return `$${variant.amount} / mo${normal}`;
}

function compareCell(value) {
  if (value === true) return '<span class="cmp-yes" role="img" aria-label="Included"></span>';
  if (value === null || value === undefined) return '<span class="cmp-no" aria-label="Not included">&ndash;</span>';
  return value;
}

function renderCompare() {
  const wrap = document.getElementById('compare-table');
  if (!wrap) return;
  const plans = PLAN_ORDER.map(k => PLANS[k]);
  const head = PLAN_ORDER.map((key, i) => {
    const plan = plans[i];
    const from = key === 'guest' ? '$0 / visit' : `${key === 'ultimate' ? '' : 'from '}$${plan.variants.single.annual.amount} / mo`;
    return `<th scope="col" class="cmp-${key}${plan.featured ? ' cmp-featured' : ''}">
      <button type="button" data-plan-details="${key}">${plan.name}<small>${from}</small></button>
    </th>`;
  }).join('');
  const body = COMPARE.map(row => {
    if (row.section) return `<tr class="cmp-section"><th scope="rowgroup" colspan="5">${row.section}</th></tr>`;
    const cells = typeof row.cells === 'function' ? plans.map(row.cells) : row.cells;
    return `<tr><th scope="row">${row.label}</th>${cells.map((c, i) =>
      `<td class="${plans[i].featured ? 'cmp-featured' : ''}">${compareCell(c)}</td>`).join('')}</tr>`;
  }).join('');
  wrap.innerHTML = `<table class="compare-table">
    <caption class="sr-only">Membership comparison</caption>
    <thead><tr><td></td>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table>`;
  wrap.querySelectorAll('[data-plan-details]').forEach(btn => {
    btn.addEventListener('click', () => openPlanDetails(btn.dataset.planDetails, 'compare_table'));
  });
}

// ---------------------------------------------------------------
// Plan details modal (linkable via memberships.html#flex, #ultimate, ...)
// ---------------------------------------------------------------

function detailPriceBoxes(key, plan) {
  if (key === 'guest') {
    return `<div class="pd-price"><strong>$0<small>/ visit</small></strong><span>No monthly dues</span></div>`;
  }
  const single = plan.variants.single;
  const couples = plan.variants.couples?.annual;
  const box = (label, amount, sub, foot, hot) => `
    <div class="pd-price${hot ? ' hot' : ''}">
      ${label ? `<em>${label}</em>` : ''}
      <strong>$${amount}<small>/ mo</small></strong>
      <span>${sub}</span>
      ${foot ? `<p>${foot}</p>` : ''}
    </div>`;
  return [
    box(couples ? 'Single' : '', single.annual.amount, 'Annual membership',
      single.monthly ? `Month-to-month: <b>$${single.monthly.amount} / mo</b>` : ''),
    couples ? box('Couples', couples.amount, 'Annual membership',
      couples.billingText ? couples.billingText.replace(/^normally (.*)\/mo$/, 'Normally <b>$1 / mo</b>') : '', true) : '',
  ].join('');
}

function renderPlanDetails(key) {
  const plan = PLANS[key];
  const up = plan.upsell ? PLANS[plan.upsell.to] : null;
  return `
    <header class="pd-head">
      <button type="button" class="pd-close" data-pd-close aria-label="Close">&times;</button>
      <div class="pd-head-copy">
        <span class="pd-eyebrow">Springs Pickleball Membership</span>
        <h2 id="planModalTitle">${plan.name}</h2>
        <p>${plan.description}</p>
      </div>
      <div class="pd-prices">${detailPriceBoxes(key, plan)}</div>
    </header>
    <div class="pd-body">
      ${statsHtml(plan).replace('plan-stats', 'plan-stats pd-stats')}

      <h3 class="pd-h">Your membership includes</h3>
      <div class="pd-includes">
        ${plan.includes.map(([t, d]) => `<div><h4>${t}</h4><p>${d}</p></div>`).join('')}
      </div>

      ${plan.primeTime || plan.programming ? `<div class="pd-two${plan.primeTime && plan.programming ? '' : ' single'}">
        ${plan.primeTime ? `<section>
          <h3 class="pd-h">Court access &amp; prime time</h3>
          <span class="pd-pill">Monday&ndash;Friday &middot; 5 PM to close</span>
          <p><strong>Winter months:</strong> prime time can also include mornings, 10 AM&ndash;12 PM.</p>
          <p>Advance reservations extending into prime time require four players to avoid additional court rental fees. Complimentary singles or drilling can be accommodated if a court remains available one hour before the requested time. Other high-demand periods may limit advance singles or drilling reservations.</p>
        </section>` : ''}
        ${plan.programming ? `<section>
          <h3 class="pd-h">Programming &amp; cancellations</h3>
          <p>${plan.programming}</p>
        </section>` : ''}
      </div>` : ''}

      <div class="pd-example">
        <div class="pd-example-num"><span>${plan.example.label}</span><strong>${plan.example.value}<small>${plan.example.unit}</small></strong></div>
        <div class="pd-example-copy"><p>${plan.example.text}</p><p class="pd-fine">${plan.example.footnote || EXAMPLE_FOOTNOTE}</p></div>
      </div>

      ${up ? `<div class="pd-upsell">
        <div><span>Want more?</span><h3>Step up to <em>${up.name}</em></h3>
          <button type="button" class="pd-upsell-link" data-plan-details="${plan.upsell.to}">See ${up.name} details &rarr;</button></div>
        <ul>${plan.upsell.points.map(p => `<li>${p}</li>`).join('')}</ul>
      </div>` : ''}

      <h3 class="pd-h">Key policies</h3>
      <ul class="pd-policies">
        ${plan.policies.map(id => `<li><strong>${POLICIES[id][0]}:</strong> ${POLICIES[id][1]}</li>`).join('')}
      </ul>
      <p class="pd-fine">${POLICY_FOOTNOTE}</p>

      <div class="pd-footer">
        <p>Questions? Contact the front desk or <a href="contact.html">get in touch</a>. Your membership agreement and applicable event terms govern specific benefits and fees.</p>
        <div class="plan-ctas">
          <a href="${SIGNUP.west}" class="btn" target="_blank" rel="noopener" data-pd-join="west">Join at West</a>
          <a href="${SIGNUP.east}" class="btn" target="_blank" rel="noopener" data-pd-join="east">Join at East</a>
        </div>
      </div>
    </div>
  `;
}

function openPlanDetails(key, source = 'link') {
  const dialog = document.getElementById('planModal');
  const body = document.getElementById('planModalBody');
  if (!dialog || !body || !PLANS[key]) return;

  body.innerHTML = renderPlanDetails(key);
  body.scrollTop = 0;
  dialog.dataset.plan = key;
  body.querySelectorAll('[data-pd-close]').forEach(b => b.addEventListener('click', () => dialog.close()));
  body.querySelectorAll('[data-plan-details]').forEach(b => {
    b.addEventListener('click', () => openPlanDetails(b.dataset.planDetails, 'upsell'));
  });
  body.querySelectorAll('[data-pd-join]').forEach(link => {
    link.addEventListener('click', () => {
      trackMembershipEvent('membership_plan_cta_clicked', {
        plan_key: key,
        plan_name: PLANS[key].name,
        source: 'details_modal',
        location: link.dataset.pdJoin,
      });
    });
  });

  if (!dialog.open) {
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }
  if (location.hash !== `#${key}`) history.replaceState(null, '', `#${key}`);
  trackMembershipEvent('membership_details_opened', { plan_key: key, plan_name: PLANS[key].name, source });
}

function bindPlanModal() {
  const dialog = document.getElementById('planModal');
  if (!dialog) return;
  // Clicking the backdrop (the dialog element itself, outside the panel) closes it.
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    if (PLANS[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search);
  });
  const fromHash = () => {
    const key = location.hash.slice(1);
    if (PLANS[key]) openPlanDetails(key, 'url_hash');
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();
}

// ---------------------------------------------------------------
// Toggles
// ---------------------------------------------------------------

function bindToggles() {
  document.querySelectorAll('[data-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.toggle;
      const value = btn.dataset.value;
      state[group] = value;
      document.querySelectorAll(`[data-toggle="${group}"]`).forEach(b => {
        b.classList.toggle('active', b.dataset.value === value);
      });
      renderPlans();
      trackMembershipEvent('membership_toggle_changed', {
        toggle: group,
        value,
      });
    });
  });
}

// ---------------------------------------------------------------
// Calculator: recommend the best-value plan
// ---------------------------------------------------------------

function calculate() {
  trackCalculatorStarted('calculate_button');
  trackMembershipEvent('membership_calculator_calculate_clicked', calculatorInputs());

  const dayOpenPlays = inputNumber('calc-openplay');
  const eveningOpenPlays = inputNumber('calc-openplay-evening');
  const openPlays = dayOpenPlays + eveningOpenPlays;
  const courtHrs = inputNumber('calc-court');
  const leagues = inputNumber('calc-leagues');
  const tourneys = inputNumber('calc-tourneys');
  const clinics = inputNumber('calc-clinics');
  const kids = inputNumber('calc-kids');
  const couples = document.getElementById('calc-couples').checked;

  const adultPlayers = couples ? 2 : 1;

  // Weekly events scaled to yearly for paying adult players.
  const yearlyDayOpenPlay = dayOpenPlays * 52 * adultPlayers;
  const yearlyEveningOpenPlay = eveningOpenPlays * 52 * adultPlayers;
  const yearlyCourtHrs = courtHrs * 52 * adultPlayers;
  const yearlyLeagues = leagues * adultPlayers;
  const yearlyTourneys = tourneys * adultPlayers;
  const yearlyClinics = clinics * 12 * adultPlayers;
  const adultYearlyCourtHrs = courtHrs * 52 * adultPlayers;
  const adultYearlyLeagues = leagues * adultPlayers;
  const adultYearlyTourneys = tourneys * adultPlayers;
  const adultYearlyClinics = clinics * 12 * adultPlayers;

  const guestYearly =
    yearlyDayOpenPlay * GUEST_RATES.openPlay +
    yearlyEveningOpenPlay * GUEST_RATES.openPlayEvening +
    yearlyCourtHrs * GUEST_RATES.courtPerHr +
    yearlyLeagues * GUEST_RATES.league +
    yearlyTourneys * GUEST_RATES.tournament +
    yearlyClinics * GUEST_RATES.clinic;

  // Cost under each plan uses current annual pricing from CourtReserve.
  const party = couples ? 'couples' : 'single';

  const flexMembership = planAnnualCost(PLANS.flex, 'annual', party);
  const flexUsage =
    yearlyDayOpenPlay * FLEX_RATES.openPlay +
    yearlyEveningOpenPlay * FLEX_RATES.openPlayEvening +
    adultYearlyCourtHrs * FLEX_RATES.courtPerHr +
    adultYearlyLeagues * FLEX_RATES.league +
    adultYearlyTourneys * FLEX_RATES.tournament +
    adultYearlyClinics * GUEST_RATES.clinic;
  const flexTotal = flexMembership + flexUsage;

  const unlimitedMembership = planAnnualCost(PLANS.unlimited, 'annual', party);
  const unlimitedUsage =
    adultYearlyLeagues * GUEST_RATES.league * 0.5 +
    adultYearlyTourneys * GUEST_RATES.tournament * 0.5 +
    adultYearlyClinics * GUEST_RATES.clinic; // Unlimited gets 50% off adult events; clinics are paid separately.
  const unlimitedTotal = unlimitedMembership + unlimitedUsage;

  const options = [
    { key: 'guest', name: 'Pay as Guest', total: guestYearly, dues: 0, usage: guestYearly, includedValue: 0, benefitRank: 0 },
    { key: 'flex', name: PLANS.flex.variants[party].annual.name || PLANS.flex.name, total: flexTotal, dues: flexMembership, usage: flexUsage, includedValue: 0, benefitRank: 1 },
    { key: 'unlimited', name: PLANS.unlimited.variants[party].annual.name || PLANS.unlimited.name, total: unlimitedTotal, dues: unlimitedMembership, usage: unlimitedUsage, includedValue: 0, benefitRank: 2 },
  ];

  const ultimateMembership = planAnnualCost(PLANS.ultimate, 'annual', party);
  if (ultimateMembership !== null) {
    // One free clinic a month (up to ULTIMATE_CLINIC_CREDIT) for each adult on Ultimate.
    const ultimateClinicCredit = Math.min(clinics, 1) * 12 * adultPlayers * Math.min(GUEST_RATES.clinic, ULTIMATE_CLINIC_CREDIT);
    const ultimateUsage = adultYearlyClinics * GUEST_RATES.clinic - ultimateClinicCredit;
    const ultimateIncludedValue =
      adultYearlyLeagues * GUEST_RATES.league +
      adultYearlyTourneys * GUEST_RATES.tournament +
      ultimateClinicCredit;
    options.push({
      key: 'ultimate',
      name: PLANS.ultimate.variants[party].annual.name || PLANS.ultimate.name,
      total: ultimateMembership + ultimateUsage,
      dues: ultimateMembership,
      usage: ultimateUsage,
      includedValue: ultimateIncludedValue,
      benefitRank: 3,
    });
  }

  options.forEach(option => {
    option.comparisonTotal = option.total;
  });
  options.sort((a, b) => {
    const costDifference = a.comparisonTotal - b.comparisonTotal;
    if (Math.abs(costDifference) > 1) return costDifference;
    return b.benefitRank - a.benefitRank;
  });

  const best = options[0];
  const vsGuest = guestYearly - best.comparisonTotal;
  const guestMonthly = guestYearly / 12;
  const bestMonthly = best.total / 12;
  const bestDuesMonthly = best.dues / 12;
  const bestUsageMonthly = best.usage / 12;
  const bestIncludedMonthly = best.includedValue / 12;
  const monthlySavings = Math.max(0, vsGuest / 12);
  const bestIsMembership = best.key !== 'guest';
  const bestIncludesFreeFlexKids = kids > 0 && ['unlimited', 'ultimate'].includes(best.key);
  const kidsNote = bestIncludesFreeFlexKids
    ? `<p class="calc-kids-note">Under-18 discount: ${kids} kid${kids === 1 ? '' : 's'} ${kids === 1 ? 'gets' : 'get'} Flex rates with no added Flex dues.</p>`
    : '';
  const includedValueNote = bestIncludedMonthly > 0
    ? `<p class="calc-kids-note">Includes ${moneyMonthly(bestIncludedMonthly)}/mo in league, tournament, and clinic value.</p>`
    : '';
  const savingsLead = monthlySavings > 0
    ? `${moneyMonthly(monthlySavings)}<small>/mo saved versus guest pricing</small>`
    : `$0<small>/mo saved versus guest pricing</small>`;
  const duesDetail = bestIsMembership
    ? `${moneyMonthly(bestDuesMonthly)}/mo dues${bestUsageMonthly > 0 ? ` + ${moneyMonthly(bestUsageMonthly)}/mo usage` : ''}`
    : 'pay as you play';

  const out = document.getElementById('calc-result');
  out.innerHTML = `
    <div class="calc-recommend">
      <span class="eyebrow">Best Fit</span>
      <h3>${best.name}</h3>
      <div class="calc-cost-line">
        <span>Estimated monthly total</span>
        <strong>${moneyMonthly(bestMonthly)}<small>/mo</small></strong>
      </div>
      <p class="calc-dues">${duesDetail}</p>
      <p class="calc-total calc-savings-total">${savingsLead}</p>
      ${kidsNote}
      ${includedValueNote}
    </div>
    <div class="calc-snapshot">
      <div>
        <span>Monthly savings</span>
        <strong>${monthlySavings > 0 ? moneyMonthly(monthlySavings) : '$0'}<small>/mo</small></strong>
      </div>
      <div>
        <span>Your best plan</span>
        <strong>${moneyMonthly(bestMonthly)}<small>/mo</small></strong>
      </div>
      <div>
        <span>Guest pricing</span>
        <strong>${moneyMonthly(guestMonthly)}<small>/mo</small></strong>
      </div>
    </div>
    <div class="calc-breakdown">
      <h4>Plan comparison</h4>
      <ol>
        ${options.map(o => {
          const optionSavings = Math.max(0, guestYearly - o.comparisonTotal);
          const savingsText = o.key !== 'guest' ? `, saves ${moneyMonthly(optionSavings / 12)}/mo` : '';
          return `<li><strong>${o.name}</strong> — ${moneyMonthly(o.total / 12)}/mo${savingsText} <span>(${money(o.total)}/yr)</span></li>`;
        }).join('')}
      </ol>
      <p class="calc-note">All values are estimates. Open play uses $16 daytime and $20 evening guest rates ($8 and $10 on Flex). Court rentals use the regular daytime rate; the prime-time rate is $40 per court hour. Kids under 18 are noted as a benefit only and are not factored into play or usage cost estimates. Ultimate savings includes Springs Pickleball-hosted leagues and tournaments plus one free clinic a month (up to $25). With Unlimited or Ultimate, kids under 18 get Flex pricing with no added Flex dues. Event pricing may vary.</p>
    </div>
  `;
  out.style.display = 'block';

  trackMembershipEvent('membership_calculator_used', {
    open_play_sessions_per_week: openPlays,
    evening_open_play_sessions_per_week: eveningOpenPlays,
    court_hours_per_week: courtHrs,
    leagues_per_year: leagues,
    tournaments_per_year: tourneys,
    clinics_per_month: clinics,
    kids_under_18_free_flex: kids,
    couples,
    best_plan_key: best.key,
    best_plan_name: best.name,
    guest_monthly: Math.round(guestMonthly),
    best_monthly: Math.round(bestMonthly),
    monthly_savings: Math.round(monthlySavings),
    annual_savings: Math.round(Math.max(0, vsGuest)),
  });
}

function resetCalculator() {
  trackMembershipEvent('membership_calculator_reset_clicked', calculatorInputs());

  ['calc-openplay', 'calc-openplay-evening', 'calc-court', 'calc-leagues', 'calc-tourneys', 'calc-clinics', 'calc-kids'].forEach(id => {
    const input = document.getElementById(id);
    if (input) input.value = '0';
  });

  const couples = document.getElementById('calc-couples');
  if (couples) couples.checked = false;

  const out = document.getElementById('calc-result');
  if (out) {
    out.innerHTML = '';
    out.style.display = 'none';
  }

  trackMembershipEvent('membership_calculator_reset');
}

// ---------------------------------------------------------------
// Init
// ---------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  renderPlans();
  renderCompare();
  bindToggles();
  bindPlanModal();
  ['calc-openplay', 'calc-openplay-evening', 'calc-court', 'calc-leagues', 'calc-tourneys', 'calc-clinics', 'calc-kids'].forEach(id => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('change', () => {
      trackCalculatorStarted(id);
      trackMembershipEvent('membership_calculator_input_changed', {
        field: id.replace('calc-', ''),
        ...calculatorInputs(),
      });
    });
  });
  const couples = document.getElementById('calc-couples');
  if (couples) {
    couples.addEventListener('change', () => {
      trackCalculatorStarted('calc-couples');
      trackMembershipEvent('membership_calculator_input_changed', {
        field: 'couples',
        ...calculatorInputs(),
      });
    });
  }
  const calcBtn = document.getElementById('calc-btn');
  if (calcBtn) calcBtn.addEventListener('click', calculate);
  const calcReset = document.getElementById('calc-reset');
  if (calcReset) calcReset.addEventListener('click', resetCalculator);
});
