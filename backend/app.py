# Backend API xử lý đặt vé xem phim bằng Python (Flask)
from flask import Flask, jsonify, request

app = Flask(_name_)

# Danh sách phim từ Database Python
movies = [
    {"id": 1, "title": "Phim Đang Chiếu 1", "price": 90000},
    {"id": 2, "title": "Phim Đang Chiếu 2", "price": 100000}
]

@app.route('/api/movies', methods=['GET'])
def get_movies():
    """API lấy danh sách phim"""
    return jsonify({"status": "success", "data": movies})

@app.route('/api/book-ticket', methods=['POST'])
def book_ticket():
    """API xử lý đặt vé và giữ ghế"""
    data = request.json
    return jsonify({
        "status": "success", 
        "message": "Đặt vé thành công qua Python Backend!",
        "booking_details": data
    })

if _name_ == '_main_':
    print("Python Backend Server đang chạy trên cổng 5000...")
    app.run(port=5000, debug=True)
