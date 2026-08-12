const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Tích hợp tĩnh cho User Web và Admin Web
app.use('/user', express.static(path.join(__dirname, '../user-web')));
app.use('/admin', express.static(path.join(__dirname, '../admin-web')));
app.get('/', (req, res) => res.redirect('/user'));
// Mảng lưu danh sách tài khoản đăng ký
let users = [
  {
    id: 1,
    name: "Tài Khoản Test",
    email: "test@gmail.com",
    phone: "0901234567",
    password: "123"
  }
];

// API Đăng ký tài khoản
app.post('/api/register', (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin bắt buộc.' });
  }

  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ message: 'Email này đã được sử dụng.' });
  }

  const newUser = { id: Date.now(), name, email, phone, password };
  users.push(newUser);

  res.status(201).json({
    success: true,
    user: { name: newUser.name, email: newUser.email, phone: newUser.phone }
  });
});

// API Đăng nhập
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    return res.status(400).json({ message: 'Email hoặc mật khẩu không đúng.' });
  }

  res.json({
    success: true,
    user: { name: user.name, email: user.email, phone: user.phone }
  });
});
let movies = [
  {
    id: 1,
    title: 'Avatar: Dòng Chảy Của Nước',
    genre: 'Hành Động, Viễn Tưởng',
    duration: '192 phút',
    ageRating: 'C13 - Dành cho khán giả từ 13 tuổi',
    description: 'Hành trình vượt đại dương bảo vệ gia đình của Sully tại hành tinh Pandora.',
    poster: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&q=80',
    price: 110000,
    room: 'Phòng 01 (IMAX)',
    showtimes: ['10:00', '14:30', '18:15', '21:00']
  },
  {
    id: 2,
    title: 'Oppenheimer',
    genre: 'Lịch Sử, Chính Kịch',
    duration: '180 phút',
    ageRating: 'T18 - Dành cho khán giả từ 18 tuổi',
    description: 'Câu chuyện về nhà vật lý lý thuyết J. Robert Oppenheimer và dự án Manhattan.',
    poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&q=80',
    price: 120000,
    room: 'Phòng 03 (Standard)',
    showtimes: ['09:30', '13:00', '17:00', '20:30']
  }
];

let bookings = [];
let bookedSeatsMap = {};

// API Quản lý phim
app.get('/api/movies', (req, res) => res.json(movies));

app.get('/api/movies/:id', (req, res) => {
  const movie = movies.find(m => m.id === parseInt(req.params.id));
  if (!movie) return res.status(404).json({ message: 'Phim không tồn tại' });
  res.json(movie);
});

app.post('/api/movies', (req, res) => {
  const { title, genre, duration, ageRating, description, poster, price, room, showtimes } = req.body;
  const newMovie = {
    id: Date.now(),
    title, genre, duration, ageRating, description, poster,
    price: Number(price), room,
    showtimes: Array.isArray(showtimes) ? showtimes : showtimes.split(',').map(s => s.trim())
  };
  movies.push(newMovie);
  res.status(201).json(newMovie);
});

app.delete('/api/movies/:id', (req, res) => {
  const id = parseInt(req.params.id);
  movies = movies.filter(m => m.id !== id);
  res.json({ message: 'Xóa phim thành công' });
});

// API Lấy ghế đã đặt (Đã bổ sung phân loại theo NGÀY: date)
app.get('/api/booked-seats', (req, res) => {
  const { movieId, date, showtime } = req.query;
  const key = `${movieId}-${date}-${showtime}`;
  res.json(bookedSeatsMap[key] || []);
});

app.get('/api/bookings', (req, res) => res.json(bookings));

// API Tạo đơn đặt vé (Đã bổ sung lưu trữ NGÀY: date)
app.post('/api/bookings', (req, res) => {
  const { customerName, customerPhone, customerEmail, movieId, movieTitle, date, showtime, room, seats, totalPrice } = req.body;
  if (!seats || seats.length === 0) return res.status(400).json({ message: 'Vui lòng chọn ít nhất một ghế.' });

  const key = `${movieId}-${date}-${showtime}`;
  if (!bookedSeatsMap[key]) bookedSeatsMap[key] = [];

  const isConflict = seats.some(seat => bookedSeatsMap[key].includes(seat));
  if (isConflict) return res.status(400).json({ message: 'Có ghế đã được người khác đặt trong suất này. Vui lòng chọn lại.' });

  bookedSeatsMap[key].push(...seats);

  const newBooking = {
    id: 'BK' + Math.floor(100000 + Math.random() * 900000),
    customerName, customerPhone, customerEmail, movieTitle, date, showtime, room, seats, totalPrice,
    createdAt: new Date().toLocaleString('vi-VN')
  };

  bookings.unshift(newBooking);
  res.status(201).json({ success: true, booking: newBooking });
});

// API Chatbot
app.post('/api/chat', (req, res) => {
  const { message } = req.body;
  if (!message) return res.json({ reply: 'Tôi có thể giúp gì cho bạn?' });

  const text = message.toLowerCase();

  const bookingMatch = text.match(/bk\d+/i);
  if (bookingMatch) {
    const code = bookingMatch[0].toUpperCase();
    const booking = bookings.find(b => b.id.toUpperCase() === code);
    if (booking) {
      return res.json({
        reply: `🎟️ Thấy thông tin vé ${booking.id}:\n• Khách hàng: ${booking.customerName}\n• Phim: ${booking.movieTitle}\n• Ngày chiếu: ${booking.date || 'Chưa cập nhật'}\n• Phòng: ${booking.room}\n• Suất: ${booking.showtime}\n• Ghế: ${booking.seats.join(', ')}\n• Tổng tiền: ${booking.totalPrice.toLocaleString('vi-VN')} VNĐ`
      });
    } else {
      return res.json({ reply: `❌ Không tìm thấy thông tin cho mã vé ${code}. Vui lòng kiểm tra lại.` });
    }
  }

  if (text.includes('phim') || text.includes('chiếu') || text.includes('danh sách')) {
    const list = movies.map(m => `• ${m.title} (${m.genre}) - Giá: ${m.price.toLocaleString('vi-VN')}đ`).join('\n');
    return res.json({ reply: `🎬 Hiện rạp đang có các phim:\n${list}` });
  }

  if (text.includes('giá') || text.includes('bao nhiêu') || text.includes('tiền')) {
    return res.json({ reply: '🎟️ Giá vé tại rạp dao động từ 110.000 VNĐ - 120.000 VNĐ tùy thuộc vào suất chiếu và phòng xem (Standard / IMAX).' });
  }

  if (text.includes('địa chỉ') || text.includes('ở đâu') || text.includes('liên hệ')) {
    return res.json({ reply: '📍 Rạp CineTicket nằm tại Tầng 3, Trung tâm Thương mại CineCenter. Hotline: 1900 1234.' });
  }

  return res.json({
    reply: '🤖 CineBot xin chào! Tôi có thể hỗ trợ bạn:\n1. Gõ "Phim đang chiếu" để xem danh sách.\n2. Tra cứu vé đặt bằng cách gửi Mã vé (ví dụ: BK123456).\n3. Hỏi về giá vé & địa chỉ rạp.'
  });
});

const PORT = process.env.PORT || 5000;
// --- API ADMIN: CHECK-IN VÉ ---
app.post('/api/bookings/:id/checkin', (req, res) => {
  const bookingId = req.params.id;
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Không tìm thấy mã vé này!' });
  }
  booking.checkedIn = true; // Đánh dấu đã check-in
  res.json({ success: true, message: 'Check-in thành công!', booking });
});
app.listen(PORT, () => {
  console.log(`🚀 Server Backend chạy tại http://localhost:${PORT}`);
  console.log(`🎬 Link User : http://localhost:${PORT}/user`);
  console.log(`⚙️ Link Admin: http://localhost:${PORT}/admin`);
});