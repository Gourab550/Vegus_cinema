/* ═══════════════════════════════════════════
   Vegus Cinema — Booking Page (app.js)
   Handles: movie loading, date picker,
   seat generation, selection, localStorage,
   price calc, ticket generation.
═══════════════════════════════════════════ */

/* ─── State ─── */
const state = {
  movie:        null,   // current movie object
  selectedDate: null,   // e.g. "2024-09-07"
  selectedTime: null,   // e.g. "17:00"
  selectedFormat: '2D', // e.g. "3D"
  selectedSeats: [],    // [{row, num, tier, price}]
  bookedSeats:   [],    // [{row, num}] — loaded from localStorage
};

/* ─── Show times ─── */
const SHOW_TIMES = [
  { format: '2D',  time: '10:00' },
  { format: '2D',  time: '12:30' },
  { format: '2D',  time: '14:00' },
  { format: '2D',  time: '17:00' },
  { format: '3D',  time: '18:00' },
  { format: '3D',  time: '20:00' },
  { format: '4DX', time: '21:30' },
  { format: '4DX', time: '23:00' },
];

/* ─── DOM refs ─── */
const $ = id => document.getElementById(id);
const elTitle    = $('movie-title');
const elDuration = $('movie-duration');
const elRating   = $('movie-rating');
const elPoster   = $('movie-poster');
const elBgPoster = $('bg-poster');
const elDirector = $('meta-director');
const elCast     = $('meta-cast');
const elLang     = $('meta-language');
const elGenre    = $('meta-genre');
const elImdb     = $('meta-imdb');
const elDesc     = $('meta-desc');
const elPlayBtn  = $('play-btn');
const elTrailer  = $('trailer-video');
const elDatePick = $('date-picker');
const elTimePick = $('time-picker');
const elSeatGrid = $('seat-grid');
const elPriceBar = $('price-bar');
const elSeatsCount    = $('seats-count');
const elTotalPrice    = $('total-price');
const elPriceBreakdown= $('price-breakdown');
const elBookBtn  = $('book-btn');
const elSeatView = $('seat-view');
const elTicketView   = $('ticket-view');
const elTicketsCont  = $('tickets-container');
const elBackBtn      = $('back-btn');
const elDownloadBtn  = $('download-btn');

/* ════════════════════════════════════════
   INIT
════════════════════════════════════════ */
function init() {
  const params  = new URLSearchParams(window.location.search);
  const movieId = params.get('movie') || 'jawan';

  state.movie = MOVIES.find(m => m.id === movieId) || MOVIES[0];

  loadMovieInfo();
  generateDates();
  generateShowTimes();
  generateSeats();
  setupEventListeners();
}

/* ════════════════════════════════════════
   LOAD MOVIE INFO INTO UI
════════════════════════════════════════ */
function loadMovieInfo() {
  const m = state.movie;

  document.title = `${m.title} — Vegus Cinema`;
  elTitle.textContent    = m.title;
  elDuration.textContent = m.duration;
  elRating.textContent   = m.rating;
  elDirector.textContent = m.director;
  elCast.textContent     = m.cast.join(', ');
  elLang.textContent     = m.language;
  elGenre.textContent    = m.genre;
  elImdb.textContent     = m.imdb;
  elDesc.textContent     = m.description;

  elPoster.src  = m.poster;
  elPoster.alt  = `${m.title} poster`;
  elBgPoster.src = m.poster;
  elBgPoster.alt = '';

  // Play button
  if (!m.hasTrailer) {
    elPlayBtn.classList.add('has-no-trailer');
    elPlayBtn.title = 'Trailer not available';
  } else {
    elTrailer.src = m.trailer;
  }
}

/* ════════════════════════════════════════
   DATE PICKER — generate next 14 days
════════════════════════════════════════ */
function generateDates() {
  elDatePick.innerHTML = '';
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const today = new Date();

  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);

    const chip = document.createElement('div');
    chip.className = 'date-chip' + (i === 0 ? ' today active' : '');
    chip.setAttribute('role', 'option');
    chip.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    chip.dataset.date = formatDate(d);

    chip.innerHTML = `
      <span class="day-name">${i === 0 ? 'Today' : DAYS[d.getDay()]}</span>
      <span class="day-num">${d.getDate()}</span>
    `;
    elDatePick.appendChild(chip);

    if (i === 0) {
      state.selectedDate = chip.dataset.date;
    }
  }
}

/* ════════════════════════════════════════
   SHOW TIME PICKER
════════════════════════════════════════ */
function generateShowTimes() {
  elTimePick.innerHTML = '';

  SHOW_TIMES.forEach((st, i) => {
    const chip = document.createElement('div');
    chip.className = 'time-chip' + (i === 3 ? ' active' : ''); // default: 17:00
    chip.setAttribute('role', 'option');
    chip.setAttribute('aria-selected', i === 3 ? 'true' : 'false');
    chip.dataset.time   = st.time;
    chip.dataset.format = st.format;

    chip.innerHTML = `
      <span class="time-format">${st.format}</span>
      <span class="time-val">${st.time}</span>
    `;
    elTimePick.appendChild(chip);

    if (i === 3) {
      state.selectedTime   = st.time;
      state.selectedFormat = st.format;
    }
  });
}

/* ════════════════════════════════════════
   SEAT GRID — generate A–J × 22 seats
════════════════════════════════════════ */
function generateSeats() {
  elSeatGrid.innerHTML = '';
  const rows = ['A','B','C','D','E','F','G','H','I','J'];

  rows.forEach(row => {
    const tier = ROW_TIERS[row];
    const rowDiv = document.createElement('div');
    rowDiv.className = 'seat-row';

    // Left label
    rowDiv.innerHTML = `<span class="row-label">${row}</span>`;

    // Left group (seats 1–11)
    const leftGroup = document.createElement('div');
    leftGroup.className = 'seats-group';
    for (let n = 1; n <= 11; n++) {
      leftGroup.appendChild(makeSeat(row, n, tier));
    }

    // Aisle
    const aisle = document.createElement('div');
    aisle.className = 'aisle';

    // Right group (seats 12–22)
    const rightGroup = document.createElement('div');
    rightGroup.className = 'seats-group';
    for (let n = 12; n <= 22; n++) {
      rightGroup.appendChild(makeSeat(row, n, tier));
    }

    // Right label
    const rightLabel = document.createElement('span');
    rightLabel.className = 'row-label';
    rightLabel.textContent = row;

    rowDiv.appendChild(leftGroup);
    rowDiv.appendChild(aisle);
    rowDiv.appendChild(rightGroup);
    rowDiv.appendChild(rightLabel);
    elSeatGrid.appendChild(rowDiv);
  });

  loadBookedSeats();
}

function makeSeat(row, num, tier) {
  const li = document.createElement('div');
  li.className  = 'seat';
  li.dataset.row  = row;
  li.dataset.num  = num;
  li.dataset.tier = tier;
  li.setAttribute('role', 'button');
  li.setAttribute('aria-label', `Row ${row}, Seat ${num} — ${tier} — ₹${SEAT_PRICES[tier]}`);
  li.title = `Row ${row} | Seat ${num} | ₹${SEAT_PRICES[tier]}`;
  return li;
}

/* ════════════════════════════════════════
   LOCALSTORAGE — persist booked seats per
   movie + date + showtime combo
════════════════════════════════════════ */
function storageKey() {
  return `vegus_booked_${state.movie.id}_${state.selectedDate}_${state.selectedTime}`;
}

function loadBookedSeats() {
  // Random pre-booked seats seeded by movie+date+time for realism
  const seed = hashCode(`${state.movie.id}_${state.selectedDate}_${state.selectedTime}`);
  state.bookedSeats = generateBookedSeats(seed);

  // Also load any manually booked seats from localStorage
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || '[]');
    saved.forEach(s => {
      if (!state.bookedSeats.find(b => b.row === s.row && b.num === s.num)) {
        state.bookedSeats.push(s);
      }
    });
  } catch (e) { /* ignore */ }

  // Mark seats in DOM
  document.querySelectorAll('.seat').forEach(el => {
    const r = el.dataset.row, n = parseInt(el.dataset.num);
    if (state.bookedSeats.find(b => b.row === r && b.num === n)) {
      el.classList.add('booked');
      el.setAttribute('aria-disabled', 'true');
    }
  });
}

/* Deterministic pseudo-random booked seats per show */
function generateBookedSeats(seed) {
  const rows = ['A','B','C','D','E','F','G','H','I','J'];
  const booked = [];
  let rand = seed;
  const count = 40 + (Math.abs(seed) % 30); // 40–70 seats pre-booked

  for (let i = 0; i < count; i++) {
    rand = (rand * 1664525 + 1013904223) & 0xffffffff;
    const row = rows[Math.abs(rand) % rows.length];
    rand = (rand * 1664525 + 1013904223) & 0xffffffff;
    const num = (Math.abs(rand) % 22) + 1;
    if (!booked.find(b => b.row === row && b.num === num)) {
      booked.push({ row, num });
    }
  }
  return booked;
}

function saveBookedSeats() {
  try {
    const existing = JSON.parse(localStorage.getItem(storageKey()) || '[]');
    state.selectedSeats.forEach(s => {
      if (!existing.find(e => e.row === s.row && e.num === s.num)) {
        existing.push({ row: s.row, num: s.num });
      }
    });
    localStorage.setItem(storageKey(), JSON.stringify(existing));
  } catch (e) { /* ignore */ }
}

/* ════════════════════════════════════════
   SEAT CLICK
════════════════════════════════════════ */
function handleSeatClick(e) {
  const seat = e.target.closest('.seat');
  if (!seat || seat.classList.contains('booked')) return;

  const row  = seat.dataset.row;
  const num  = parseInt(seat.dataset.num);
  const tier = seat.dataset.tier;
  const price = SEAT_PRICES[tier];

  if (seat.classList.contains('selected')) {
    // Deselect
    seat.classList.remove('selected');
    state.selectedSeats = state.selectedSeats.filter(
      s => !(s.row === row && s.num === num)
    );
  } else {
    // Max 8 seats per booking
    if (state.selectedSeats.length >= 8) {
      flashMessage('You can book a maximum of 8 seats at once.');
      return;
    }
    seat.classList.add('selected');
    state.selectedSeats.push({ row, num, tier, price });
  }

  updatePriceBar();
}

/* ════════════════════════════════════════
   PRICE BAR
════════════════════════════════════════ */
function updatePriceBar() {
  const seats = state.selectedSeats;
  const total = seats.reduce((sum, s) => sum + s.price, 0);

  if (seats.length === 0) {
    elPriceBar.classList.add('hidden');
    return;
  }

  elPriceBar.classList.remove('hidden');
  elSeatsCount.textContent = `${seats.length} seat${seats.length > 1 ? 's' : ''} selected`;
  elTotalPrice.textContent = total.toLocaleString('en-IN');

  // Breakdown by tier
  const tiers = {};
  seats.forEach(s => {
    if (!tiers[s.tier]) tiers[s.tier] = { count: 0, total: 0 };
    tiers[s.tier].count++;
    tiers[s.tier].total += s.price;
  });
  elPriceBreakdown.innerHTML = Object.entries(tiers)
    .map(([t, v]) => `${v.count}× ${capitalize(t)} ₹${v.total.toLocaleString('en-IN')}`)
    .join(' &nbsp;+&nbsp; ');

  elBookBtn.disabled = seats.length === 0;
}

/* ════════════════════════════════════════
   DATE PICKER CLICK
════════════════════════════════════════ */
function handleDateClick(e) {
  const chip = e.target.closest('.date-chip');
  if (!chip) return;

  document.querySelectorAll('.date-chip').forEach(c => {
    c.classList.remove('active');
    c.setAttribute('aria-selected', 'false');
  });
  chip.classList.add('active');
  chip.setAttribute('aria-selected', 'true');
  state.selectedDate = chip.dataset.date;

  resetSeats();
}

/* ════════════════════════════════════════
   SHOW TIME PICKER CLICK
════════════════════════════════════════ */
function handleTimeClick(e) {
  const chip = e.target.closest('.time-chip');
  if (!chip) return;

  document.querySelectorAll('.time-chip').forEach(c => {
    c.classList.remove('active');
    c.setAttribute('aria-selected', 'false');
  });
  chip.classList.add('active');
  chip.setAttribute('aria-selected', 'true');
  state.selectedTime   = chip.dataset.time;
  state.selectedFormat = chip.dataset.format;

  resetSeats();
}

/* Reset seat selection & reload booked seats for new combo */
function resetSeats() {
  state.selectedSeats = [];
  document.querySelectorAll('.seat').forEach(el => {
    el.classList.remove('booked', 'selected');
    el.removeAttribute('aria-disabled');
  });
  loadBookedSeats();
  updatePriceBar();
}

/* ════════════════════════════════════════
   PLAY TRAILER
════════════════════════════════════════ */
function toggleTrailer() {
  if (!state.movie.hasTrailer) return;

  if (elTrailer.classList.contains('playing')) {
    elTrailer.pause();
    elTrailer.classList.remove('playing');
    elPlayBtn.innerHTML = '<i class="bi bi-play-fill"></i>';
  } else {
    elTrailer.classList.add('playing');
    elTrailer.play();
    elPlayBtn.innerHTML = '<i class="bi bi-x-lg"></i>';
  }
}

elTrailer.addEventListener('ended', () => {
  elTrailer.classList.remove('playing');
  elPlayBtn.innerHTML = '<i class="bi bi-play-fill"></i>';
});

/* ════════════════════════════════════════
   BOOK TICKETS — switch to ticket view
════════════════════════════════════════ */
function bookTickets() {
  if (state.selectedSeats.length === 0) return;

  saveBookedSeats();
  renderTickets();

  elSeatView.style.display  = 'none';
  elTicketView.classList.add('visible');
  elPriceBar.classList.add('hidden');

  // Scroll right panel to top
  document.querySelector('.book-right').scrollTop = 0;
}

/* ════════════════════════════════════════
   RENDER TICKETS
════════════════════════════════════════ */
function renderTickets() {
  elTicketsCont.innerHTML = '';
  const m = state.movie;

  state.selectedSeats.forEach((seat, idx) => {
    const barcodeId = `barcode-${idx}`;
    const ticketEl = document.createElement('div');
    ticketEl.className = 'ticket-card';

    ticketEl.innerHTML = `
      <div class="ticket-left">
        <div class="ticket-row">
          <div class="ticket-field">
            <span class="t-label">Row</span>
            <span class="t-val">${seat.row}</span>
          </div>
          <div class="ticket-field">
            <span class="t-label">Date</span>
            <span class="t-val">${formatDateDisplay(state.selectedDate)}</span>
          </div>
        </div>
        <div class="ticket-row">
          <div class="ticket-field">
            <span class="t-label">Seat</span>
            <span class="t-val">${seat.row}${seat.num}</span>
          </div>
          <div class="ticket-field">
            <span class="t-label">Time</span>
            <span class="t-val">${state.selectedTime}</span>
          </div>
        </div>
        <div class="ticket-row">
          <div class="ticket-field">
            <span class="t-label">Class</span>
            <span class="t-val">${capitalize(seat.tier)}</span>
          </div>
          <div class="ticket-field">
            <span class="t-label">Price</span>
            <span class="t-val">₹${seat.price}</span>
          </div>
        </div>
        <div class="ticket-barcode-wrap">
          <svg id="${barcodeId}"></svg>
          <div class="ticket-cinema-name">VEGUS CINEMA</div>
        </div>
      </div>

      <div class="ticket-right">
        <div class="ticket-cinema-badge"><span>Vegus</span> Cinema</div>
        <div class="ticket-right-content">
          <div class="ticket-movie-type">${state.selectedFormat}</div>
          <div class="ticket-movie-name">${m.title}</div>
          <div class="ticket-seat-row">
            <div class="ticket-seat-cell">
              <span class="sc-label">Row</span>
              <span class="sc-val">${seat.row}</span>
            </div>
            <div class="ticket-seat-cell">
              <span class="sc-label">Seat</span>
              <span class="sc-val">${seat.num}</span>
            </div>
            <div class="ticket-seat-cell">
              <span class="sc-label">Date</span>
              <span class="sc-val">${formatDateShort(state.selectedDate)}</span>
            </div>
            <div class="ticket-seat-cell">
              <span class="sc-label">Time</span>
              <span class="sc-val">${state.selectedTime}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    elTicketsCont.appendChild(ticketEl);

    // Generate barcode
    setTimeout(() => {
      const barcodeVal = `VGS${seat.row}${seat.num}${state.selectedDate.replace(/-/g,'')}${state.selectedTime.replace(':','')}`;
      try {
        JsBarcode(`#${barcodeId}`, barcodeVal, {
          format: 'CODE128',
          lineColor: '#111',
          background: '#fff',
          width: 1.5,
          height: 45,
          displayValue: false,
        });
      } catch(e) { /* barcode lib might not load in local file mode */ }
    }, 100);
  });
}

/* ════════════════════════════════════════
   BACK BUTTON
════════════════════════════════════════ */
function goBack() {
  elTicketView.classList.remove('visible');
  elSeatView.style.display = 'flex';
  updatePriceBar();
}

/* ════════════════════════════════════════
   DOWNLOAD / PRINT TICKETS
════════════════════════════════════════ */
function downloadTickets() {
  window.print();
}

/* ════════════════════════════════════════
   EVENT LISTENERS
════════════════════════════════════════ */
function setupEventListeners() {
  elSeatGrid.addEventListener('click', handleSeatClick);
  elDatePick.addEventListener('click', handleDateClick);
  elTimePick.addEventListener('click', handleTimeClick);
  elPlayBtn.addEventListener('click', toggleTrailer);
  elBookBtn.addEventListener('click', bookTickets);
  elBackBtn.addEventListener('click', goBack);
  elDownloadBtn.addEventListener('click', downloadTickets);

  // Close trailer on escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && elTrailer.classList.contains('playing')) {
      toggleTrailer();
    }
  });
}

/* ════════════════════════════════════════
   HELPERS
════════════════════════════════════════ */
function formatDate(d) {
  // Returns "YYYY-MM-DD"
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDateDisplay(dateStr) {
  // Returns "7 September 2024"
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatDateShort(dateStr) {
  // Returns "07 Sep"
  const d = new Date(dateStr + 'T00:00:00');
  const day = String(d.getDate()).padStart(2, '0');
  const mon = d.toLocaleDateString('en-IN', { month: 'short' });
  return `${day} ${mon}`;
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

let msgTimeout;
function flashMessage(msg) {
  let el = document.getElementById('flash-msg');
  if (!el) {
    el = document.createElement('div');
    el.id = 'flash-msg';
    el.style.cssText = `
      position:fixed; bottom:80px; left:50%; transform:translateX(-50%);
      background:#1e2028; border:1px solid var(--red); color:#fff;
      padding:10px 20px; border-radius:8px; font-size:0.8rem; z-index:1000;
      box-shadow:0 4px 20px rgba(0,0,0,0.5); pointer-events:none;
      animation: fadeIn 0.2s ease;
    `;
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(msgTimeout);
  msgTimeout = setTimeout(() => { el.style.display = 'none'; }, 2500);
}

/* ─── Start ─── */
init();
