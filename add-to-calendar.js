// "Add to calendar" links for the dated special-event cards.
//
// To give a card the link, add three attributes to its .event-card element:
//   data-cal-start="2027-01-01T10:00"   start, in Colorado (Mountain) time
//   data-cal-end="2027-01-01T13:00"     end, in Colorado (Mountain) time
//   data-cal-location="east"            "east" or "west"
// The title comes from the card's <h3> and the description from its first <p>.
// Cards without data-cal-start (recurring events, promos) get no link.
(function () {
  'use strict';

  var TIME_ZONE = 'America/Denver';
  var DETAILS_URL = 'https://springspickleball.com/events.html';
  var LOCATIONS = {
    east: 'Springs Pickleball East, 2975 New Center Point, Colorado Springs, CO 80922',
    west: 'Springs Pickleball West, 780 Vondelpark Dr, Colorado Springs, CO 80907'
  };

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  // "2027-01-01T10:00" read as Mountain time -> Date (a UTC instant), or null.
  function parseLocal(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || '');
    if (!m) return null;
    var guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    var parts = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE, hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric'
    }).formatToParts(new Date(guess)).forEach(function (p) { parts[p.type] = +p.value; });
    var shown = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    return new Date(guess - (shown - guess));
  }

  // Date -> "20270101T170000Z"
  function stamp(d) {
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
      pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
  }

  function googleUrl(ev) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(ev.title) +
      '&dates=' + stamp(ev.start) + '/' + stamp(ev.end) +
      '&details=' + encodeURIComponent(ev.description) +
      '&location=' + encodeURIComponent(ev.location);
  }

  function icsText(value) {
    return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  // Calendar files cap lines at 75 bytes; longer ones continue on a line that starts with a space.
  function fold(line) {
    var out = [];
    var current = '';
    var bytes = 0;
    Array.from(line).forEach(function (ch) {
      var size = unescape(encodeURIComponent(ch)).length;
      if (bytes + size > 74) {
        out.push(current);
        current = ' ';
        bytes = 1;
      }
      current += ch;
      bytes += size;
    });
    out.push(current);
    return out.join('\r\n');
  }

  function icsFile(ev) {
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Springs Pickleball//Events//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + ev.slug + '-' + stamp(ev.start) + '@springspickleball.com',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(ev.start),
      'DTEND:' + stamp(ev.end),
      'SUMMARY:' + icsText(ev.title),
      'DESCRIPTION:' + icsText(ev.description),
      'LOCATION:' + icsText(ev.location),
      'URL:' + DETAILS_URL,
      'END:VEVENT',
      'END:VCALENDAR'
    ].map(fold).join('\r\n') + '\r\n';
  }

  function readEvent(card) {
    var start = parseLocal(card.getAttribute('data-cal-start'));
    var end = parseLocal(card.getAttribute('data-cal-end'));
    var heading = card.querySelector('h3');
    if (!start || !end || end <= start || !heading) return null;
    var title = heading.textContent.trim();
    var blurb = card.querySelector('.event-body > p');
    var place = (card.getAttribute('data-cal-location') || '').toLowerCase();
    return {
      title: title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      start: start,
      end: end,
      location: LOCATIONS[place] || 'Springs Pickleball, Colorado Springs, CO',
      description: (blurb ? blurb.textContent.trim() + '\n\n' : '') + 'Details and registration: ' + DETAILS_URL
    };
  }

  function build(card) {
    var ev = readEvent(card);
    var body = card.querySelector('.event-body');
    if (!ev || !body || body.querySelector('.add-cal')) return;

    var wrap = document.createElement('div');
    wrap.className = 'add-cal';

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'add-cal-toggle';
    toggle.textContent = 'Add to calendar';
    toggle.setAttribute('aria-expanded', 'false');

    var options = document.createElement('span');
    options.className = 'add-cal-options';
    options.hidden = true;

    var google = document.createElement('a');
    google.href = googleUrl(ev);
    google.target = '_blank';
    google.rel = 'noopener';
    google.textContent = 'Google';

    var file = document.createElement('a');
    file.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsFile(ev));
    file.textContent = 'Apple / Outlook';
    // iPhones and iPads open the calendar sheet straight from the link; everything else saves the file.
    var isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isIos) file.download = ev.slug + '.ics';

    options.appendChild(google);
    options.appendChild(file);

    toggle.addEventListener('click', function () {
      var open = options.hidden;
      options.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    wrap.appendChild(toggle);
    wrap.appendChild(options);
    body.appendChild(wrap);
  }

  function init() {
    document.querySelectorAll('.event-card[data-cal-start]').forEach(build);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
