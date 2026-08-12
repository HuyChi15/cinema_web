const API = '/api';
let movies = [];
let bookings = [];

// --- 1. HÀM CHUYỂN TAB ---
function openTab(tabId, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

  if (btn) btn.classList.add('active');
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
}

// --- 2. HÀM TẢI DỮ LIỆU TỪ SERVER ---
async function loadData() {
  const statusEl = document.getElementById('status');
  try {
    const resM = await fetch(`${API}/movies`);
    const resB = await fetch(`${API}/bookings`);

    if (!resM.ok || !resB.ok) throw new Error("Server error");

    movies = await resM.json();
    bookings = await resB.json();

    if (statusEl) {
      statusEl.className = "badge-status online";
      statusEl.innerText = "🟢 Online";
    }

    renderBookings();
    renderMovies();
    renderRevenue();
  } catch (err) {
    if (statusEl) {
      statusEl.className = "badge-status offline";
      statusEl.innerText = "🔴 Server Chưa Chạy";
    }
    const tbody = document.getElementById('bookingList');
    if (tbody) {
      tbody.innerHTML = `
        <tr><td colspan="10" style="text-align:center; color:#f87171; padding:20px;">
          Chưa kết nối Server! Hãy mở Terminal gõ: <b>node backend/server.js</b>
        </td></tr>`;
    }
  }
}

// --- 3. VẼ BẢNG ĐẶT VÉ ---
function renderBookings() {
  const tbody = document.getElementById('bookingList');
  if (!tbody) return;

  if (!Array.isArray(bookings) || bookings.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:15px; color:#94a3b8;">Chưa có lịch đặt vé.</td></tr>`;
    return;
  }

  tbody.innerHTML = bookings.map(b => `
    <tr>
      <td><b>${b.id || ''}</b></td>
      <td>${b.customerName || 'Khách'}</td>
      <td>${b.customerPhone || ''}</td>
      <td>${b.movieTitle || ''}</td>
      <td><span style="color:#38bdf8;">${b.room || ''}</span></td>
      <td>${b.date || ''}<br><small style="color:#94a3b8;">${b.showtime || ''}</small></td>
      <td style="color:#4ade80; font-weight:bold;">${Array.isArray(b.seats) ? b.seats.join(', ') : ''}</td>
      <td>${(Number(b.totalPrice) || 0).toLocaleString('vi-VN')}đ</td>
      <td>${b.checkedIn ? '<span style="color:#4ade80;">Đã Check-in</span>' : '<span style="color:#facc15;">Chờ vô rạp</span>'}</td>
      <td>
        ${!b.checkedIn 
          ? `<button class="btn btn-green" onclick="doCheckin('${b.id}')">CHECK-IN</button>` 
          : '<span style="color:#64748b; font-size:11px;">Hoàn tất</span>'}
      </td>
    </tr>
  `).join('');
}

async function doCheckin(id) {
  try {
    const res = await fetch(`${API}/bookings/${id}/checkin`, { method: 'POST' });
    if (res.ok) {
      alert(`Đã Check-in thành công vé ${id}!`);
      loadData();
    }
  } catch (e) {
    alert("Lỗi kết nối khi check-in!");
  }
}

// --- 4. QUẢN LÝ PHIM ---
function renderMovies() {
  const container = document.getElementById('movieList');
  if (!container) return;

  if (!Array.isArray(movies) || movies.length === 0) {
    container.innerHTML = '<p style="color:#94a3b8;">Chưa có phim nào.</p>';
    return;
  }

  container.innerHTML = movies.map(m => `
    <div class="movie-item">
      <img src="${m.poster || ''}" alt="${m.title}">
      <div class="movie-item-info">
        <h4 style="font-size:13px; color:#fff;">${m.title}</h4>
        <p style="font-size:11px; color:#94a3b8;">${m.room} | ${(Number(m.price) || 0).toLocaleString('vi-VN')}đ</p>
      </div>
      <button class="btn btn-red" onclick="deleteMovie(${m.id})">Xóa</button>
    </div>
  `).join('');
}

const addForm = document.getElementById('addMovieForm');
if (addForm) {
  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newMovie = {
      title: document.getElementById('mTitle').value,
      genre: document.getElementById('mGenre').value,
      duration: document.getElementById('mDuration').value,
      ageRating: document.getElementById('mAge').value,
      room: document.getElementById('mRoom').value,
      price: Number(document.getElementById('mPrice').value),
      poster: document.getElementById('mPoster').value,
      showtimes: ['10:00', '13:30', '16:00', '19:30', '22:00']
    };

    try {
      const res = await fetch(`${API}/movies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMovie)
      });

      if (res.ok) {
        alert('Đã thêm phim mới!');
        e.target.reset();
        loadData();
      }
    } catch (err) {
      alert('Lỗi thêm phim!');
    }
  });
}

async function deleteMovie(id) {
  if (!confirm('Xóa phim này?')) return;
  try {
    const res = await fetch(`${API}/movies/${id}`, { method: 'DELETE' });
    if (res.ok) {
      alert('Đã xóa!');
      loadData();
    }
  } catch (err) {
    alert('Lỗi xóa phim!');
  }
}

// --- 5. THỐNG KÊ DOANH THU ---
function renderRevenue() {
  let rev = 0, count = 0, checked = 0;
  const stats = {};

  if (Array.isArray(movies)) {
    movies.forEach(m => {
      if (m && m.title) stats[m.title] = { tickets: 0, seats: 0, rev: 0 };
    });
  }

  if (Array.isArray(bookings)) {
    bookings.forEach(b => {
      if (!b) return;
      const price = Number(b.totalPrice) || 0;
      const title = b.movieTitle || 'Khác';
      const seatsCount = Array.isArray(b.seats) ? b.seats.length : 0;

      rev += price;
      count += 1;
      if (b.checkedIn) checked += 1;

      if (!stats[title]) stats[title] = { tickets: 0, seats: 0, rev: 0 };
      stats[title].tickets += 1;
      stats[title].seats += seatsCount; // Đã sửa đúng cú pháp
      stats[title].rev += price;
    });
  }

  const totalRevEl = document.getElementById('totalRev');
  if (totalRevEl) totalRevEl.innerText = rev.toLocaleString('vi-VN') + ' VNĐ';

  const totalTicketsEl = document.getElementById('totalTickets');
  if (totalTicketsEl) totalTicketsEl.innerText = `${count} Đơn vé`;

  const totalCheckedInEl = document.getElementById('totalCheckedIn');
  if (totalCheckedInEl) totalCheckedInEl.innerText = `${checked} / ${count}`;

  const tbody = document.getElementById('revenueList');
  if (tbody) {
    tbody.innerHTML = Object.keys(stats).map(t => `
      <tr>
        <td><b>${t}</b></td>
        <td>${stats[t].tickets} Đơn</td>
        <td>${stats[t].seats} Ghế</td>
        <td style="color:#4ade80; font-weight:bold;">${stats[t].rev.toLocaleString('vi-VN')} VNĐ</td>
      </tr>
    `).join('');
  }
}

// TẢI BAN ĐẦU VÀ TỰ ĐỘNG CẬP NHẬT MỖI 3 GIÂY
loadData();
setInterval(loadData, 3000);