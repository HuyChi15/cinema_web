const API_URL = '/api';
let currentMovie = null, selectedDate = '', selectedShowtime = '', selectedSeats = [], bookedSeats = [];
let pendingBookingData = null;
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null; // Lấy thông tin đăng nhập từ Trình duyệt

const rows = ['A', 'B', 'C', 'D'], seatsPerRow = 8;

// --- 1. QUẢN LÝ TÀI KHOẢN & TRẠNG THÁI ---
function renderAuthHeader() {
  const container = document.getElementById('authHeader');
  if (!container) return;

  if (currentUser) {
    container.innerHTML = `
      <span class="user-badge">👤 ${currentUser.name}</span>
      <button class="logout-btn" onclick="logout()">Đăng xuất</button>
    `;
  } else {
    container.innerHTML = `
      <button class="auth-btn outline" onclick="openLoginModal()">Đăng Nhập</button>
      <button class="auth-btn" onclick="openRegisterModal()">Đăng Ký</button>
    `;
  }
}

function openLoginModal() {
  document.getElementById('loginModal').style.display = 'block';
  document.getElementById('registerModal').style.display = 'none';
}

function openRegisterModal() {
  document.getElementById('registerModal').style.display = 'block';
  document.getElementById('loginModal').style.display = 'none';
}

function closeAuthModals() {
  document.getElementById('loginModal').style.display = 'none';
  document.getElementById('registerModal').style.display = 'none';
}

function switchModal(type) {
  if (type === 'login') openLoginModal();
  else openRegisterModal();
}

function logout() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  renderAuthHeader();
  alert('Đã đăng xuất thành công!');
}

// Xử lý submit form Đăng ký
document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const phone = document.getElementById('regPhone').value;
  const password = document.getElementById('regPassword').value;

  const res = await fetch(`${API_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, phone, password })
  });

  const data = await res.json();
  if (res.ok) {
    alert('🎉 Đăng ký thành công! Hãy đăng nhập để tiếp tục.');
    e.target.reset();
    openLoginModal();
  } else {
    alert(data.message || 'Lỗi đăng ký!');
  }
});

// Xử lý submit form Đăng nhập
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (res.ok) {
    currentUser = data.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    renderAuthHeader();
    closeAuthModals();
    e.target.reset();
    alert(`👋 Xin chào ${currentUser.name}! Đăng nhập thành công.`);
  } else {
    alert(data.message || 'Sai tài khoản hoặc mật khẩu!');
  }
});

// --- 2. HIỂN THỊ DANH SÁCH PHIM ---
async function loadMovies() {
  const res = await fetch(`${API_URL}/movies`);
  const movies = await res.json();
  const container = document.getElementById('movies-container');
  container.innerHTML = movies.map(m => `
    <div class="movie-card">
      <img src="${m.poster}" alt="${m.title}">
      <div class="card-content">
        <h3>${m.title}</h3>
        <div>
          <span class="badge age">${m.ageRating.split('-')[0]}</span>
          <span class="badge">${m.genre}</span>
          <span class="badge">⏱️ ${m.duration}</span>
        </div>
        <p class="price">Giá vé: ${m.price.toLocaleString('vi-VN')} VNĐ</p>
        <button onclick="openBookingModal(${m.id})">ĐẶT VÉ NGAY</button>
      </div>
    </div>
  `).join('');
}

// --- 3. XỬ LÝ CHỌN NGÀY & SUẤT CHIẾU ---
function getUpcomingDates() {
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const list = [];
  const today = new Date();
  for (let i = 0; i < 3; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dayNum = String(d.getDate()).padStart(2, '0');
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');
    const dayOfWeek = days[d.getDay()];
    const fullDate = `${dayNum}/${monthNum}/${d.getFullYear()}`;
    list.push({
      fullDate,
      displayNum: dayNum,
      displaySub: `/${monthNum} - ${dayOfWeek}`
    });
  }
  return list;
}

function renderDateButtons() {
  const dates = getUpcomingDates();
  if (!selectedDate) selectedDate = dates[0].fullDate;
  document.getElementById('dateList').innerHTML = dates.map(d => `
    <button class="date-btn ${d.fullDate === selectedDate ? 'active' : ''}" onclick="selectDate('${d.fullDate}')">
      <span class="date-num">${d.displayNum}</span>
      <span class="date-sub">${d.displaySub}</span>
    </button>
  `).join('');
}

async function selectDate(dateStr) {
  selectedDate = dateStr;
  selectedSeats = [];
  renderDateButtons();
  updateSummary();
  await loadBookedSeats();
}

async function openBookingModal(movieId) {
  const res = await fetch(`${API_URL}/movies/${movieId}`);
  currentMovie = await res.json();
  document.getElementById('modalMovieTitle').innerText = currentMovie.title;
  document.getElementById('modalMovieMeta').innerText = `${currentMovie.genre} | ${currentMovie.duration} | ${currentMovie.room}`;
  document.getElementById('summaryRoom').innerText = currentMovie.room;
  
  selectedDate = getUpcomingDates()[0].fullDate;
  selectedShowtime = currentMovie.showtimes[0];
  selectedSeats = [];
  
  // Tự động điền thông tin nếu đã đăng nhập
  if (currentUser) {
    document.getElementById('custName').value = currentUser.name || '';
    document.getElementById('custPhone').value = currentUser.phone || '';
    document.getElementById('custEmail').value = currentUser.email || '';
  }

  renderDateButtons();
  renderShowtimeButtons();
  updateSummary();
  document.getElementById('bookingModal').style.display = 'block';
  await loadBookedSeats();
}

function renderShowtimeButtons() {
  document.getElementById('showtimeList').innerHTML = currentMovie.showtimes.map(st => `
    <button class="showtime-btn ${st === selectedShowtime ? 'active' : ''}" onclick="selectShowtime('${st}')">${st}</button>
  `).join('');
}

async function selectShowtime(st) {
  selectedShowtime = st;
  selectedSeats = [];
  renderShowtimeButtons();
  updateSummary();
  await loadBookedSeats();
}

// --- 4. XỬ LÝ CHỌN GHẾ ---
async function loadBookedSeats() {
  const res = await fetch(`${API_URL}/booked-seats?movieId=${currentMovie.id}&date=${selectedDate}&showtime=${selectedShowtime}`);
  bookedSeats = await res.json();
  renderSeatMap();
}

function renderSeatMap() {
  const mapContainer = document.getElementById('seatMap');
  mapContainer.innerHTML = '';
  rows.forEach(r => {
    for (let i = 1; i <= seatsPerRow; i++) {
      const seatCode = `${r}${i}`;
      const isBooked = bookedSeats.includes(seatCode);
      const isSelected = selectedSeats.includes(seatCode);
      const seatDiv = document.createElement('div');
      
      seatDiv.className = `seat ${isBooked ? 'occupied' : ''} ${isSelected ? 'selected' : ''}`;
      seatDiv.innerText = seatCode;

      if (isBooked) {
        seatDiv.onclick = () => {
          alert(`⚠️ Chỗ ${seatCode} này đã có người đặt! Vui lòng chọn ghế màu xanh lá.`);
        };
      } else {
        seatDiv.onclick = () => toggleSeat(seatCode);
      }

      mapContainer.appendChild(seatDiv);
    }
  });
}

function toggleSeat(seatCode) {
  selectedSeats = selectedSeats.includes(seatCode) ? selectedSeats.filter(s => s !== seatCode) : [...selectedSeats, seatCode];
  renderSeatMap();
  updateSummary();
}

function updateSummary() {
  document.getElementById('summarySeats').innerText = selectedSeats.length > 0 ? selectedSeats.join(', ') : 'Chưa chọn';
  const total = selectedSeats.length * (currentMovie ? currentMovie.price : 0);
  document.getElementById('summaryPrice').innerText = total.toLocaleString('vi-VN') + ' VNĐ';
}

function closeModal() { document.getElementById('bookingModal').style.display = 'none'; }

// --- 5. BƯỚC MỞ BẢNG XÁC NHẬN THÔNG TIN ---
document.getElementById('bookingForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (selectedSeats.length === 0) return alert('Vui lòng chọn ít nhất 1 vị trí ghế!');

  pendingBookingData = {
    customerName: document.getElementById('custName').value,
    customerPhone: document.getElementById('custPhone').value,
    customerEmail: document.getElementById('custEmail').value,
    movieId: currentMovie.id, 
    movieTitle: currentMovie.title,
    date: selectedDate,
    showtime: selectedShowtime, 
    room: currentMovie.room,
    seats: selectedSeats, 
    totalPrice: selectedSeats.length * currentMovie.price
  };

  document.getElementById('confirmMovie').innerText = pendingBookingData.movieTitle;
  document.getElementById('confirmDate').innerText = pendingBookingData.date;
  document.getElementById('confirmShowtime').innerText = pendingBookingData.showtime;
  document.getElementById('confirmRoom').innerText = pendingBookingData.room;
  document.getElementById('confirmSeats').innerText = pendingBookingData.seats.join(', ');
  document.getElementById('confirmName').innerText = pendingBookingData.customerName;
  document.getElementById('confirmPhone').innerText = pendingBookingData.customerPhone;
  document.getElementById('confirmEmail').innerText = pendingBookingData.customerEmail;
  document.getElementById('confirmPrice').innerText = pendingBookingData.totalPrice.toLocaleString('vi-VN') + ' VNĐ';

  document.getElementById('confirmModal').style.display = 'block';
});

function closeConfirmModal() {
  document.getElementById('confirmModal').style.display = 'none';
}

async function submitFinalBooking() {
  if (!pendingBookingData) return;

  const res = await fetch(`${API_URL}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pendingBookingData)
  });

  const data = await res.json();
  if (res.ok) {
    alert(`🎉 ĐẶT VÉ THÀNH CÔNG!\nMã vé: ${data.booking.id}\nNgày chiếu: ${data.booking.date}\nSuất chiếu: ${data.booking.showtime}\nTổng tiền: ${data.booking.totalPrice.toLocaleString('vi-VN')} VNĐ`);
    closeConfirmModal();
    closeModal();
    document.getElementById('bookingForm').reset();
    pendingBookingData = null;
  } else { 
    alert(data.message || 'Lỗi đặt vé!'); 
  }
}

// --- 6. LOGIC CHATBOT 🤖 ---
function toggleChatbot() {
  const chatBox = document.getElementById('chatbot-box');
  chatBox.style.display = (chatBox.style.display === 'flex') ? 'none' : 'flex';
}

document.getElementById('chat-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('chat-input');
  const message = input.value.trim();
  if (!message) return;

  const messagesContainer = document.getElementById('chat-messages');

  const userDiv = document.createElement('div');
  userDiv.className = 'user-msg';
  userDiv.innerText = message;
  messagesContainer.appendChild(userDiv);

  input.value = '';
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  try {
    const res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
    const data = await res.json();

    const botDiv = document.createElement('div');
    botDiv.className = 'bot-msg';
    botDiv.innerText = data.reply;
    messagesContainer.appendChild(botDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  } catch (err) {
    const botDiv = document.createElement('div');
    botDiv.className = 'bot-msg';
    botDiv.innerText = 'Rất tiếc, tôi đang gặp lỗi kết nối server.';
    messagesContainer.appendChild(botDiv);
  }
});

// KHỞI CHẠY LẦN ĐẦU
renderAuthHeader();
loadMovies();
setInterval(loadMovies, 5000);