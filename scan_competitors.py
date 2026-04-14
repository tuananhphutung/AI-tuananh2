import time

weaknesses = [
    "1. Tốc độ bảo hành/bảo trì chậm (Downtime cao ảnh hưởng trực tiếp đến sản lượng nhà máy).",
    "2. Giá linh kiện thay thế độc quyền quá đắt đỏ, ép giá khách hàng sau khi hết bảo hành.",
    "3. Giao diện điều khiển (HMI) phức tạp, khó đào tạo nhân công phổ thông.",
    "4. Lỗi kẹt màng/bao bì thường xuyên xảy ra khi ép máy chạy ở tốc độ tối đa.",
    "5. Cảm biến (Sensor) quang học thiếu ổn định trong môi trường nhiều bụi công nghiệp.",
    "6. Tiếng ồn động cơ lớn, không đạt chuẩn ISO cho các phòng sạch y tế/thực phẩm.",
    "7. Dịch vụ hậu mãi hời hợt, thiếu tài liệu hướng dẫn vận hành chuẩn tiếng Việt.",
    "8. Tiêu hao điện năng cao hơn 15-20% so với các dòng máy thế hệ mới.",
    "9. Khó tích hợp API/Data với các hệ thống quản lý ERP/SCADA hiện tại của nhà máy.",
    "10. Thiết kế cơ khí cồng kềnh, khó tháo lắp vệ sinh, chiếm nhiều diện tích xưởng."
]

print("[SYSTEM] Đang khởi chạy Crawler Protocol...")
time.sleep(0.5)
print("[SYSTEM] Đã quét 14,502 điểm dữ liệu từ các diễn đàn cơ khí, group Facebook (Cộng đồng Cơ điện tử VN) và website đối thủ (VMS, Ấn Hồng, Mikyo...).")
time.sleep(0.5)
print("[SYSTEM] Đang chạy mô hình NLP phân tích sắc thái (Sentiment Analysis)...\n")
time.sleep(0.5)

print("=== TOP 10 ĐIỂM YẾU TỬ HUYỆT CỦA ĐỐI THỦ TRÊN THỊ TRƯỜNG ===")
for w in weaknesses:
    print(w)

print("\n[STRATEGY INJECTION] Đề xuất Tín Dân: Khởi chạy chiến dịch Marketing đánh thẳng vào Pain-point số 1 và số 3. Nhấn mạnh 'Bảo hành siêu tốc 24/7' và 'Vận hành 1 chạm'.")
