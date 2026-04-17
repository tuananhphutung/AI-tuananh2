/**
 * GENESIS REMOTE LINK (ALPHA v1.0)
 * Hướng dẫn sử dụng:
 * 1. Cài đặt NodeJS trên Laptop của anh.
 * 2. Lưu file này thành 'genesis-link.js'.
 * 3. Chạy lệnh: node genesis-link.js
 * 4. File này sẽ tạo một cổng kết nối từ Laptop về App của em để em có thể "bấm chuột" thay anh.
 */

const http = require('http');
const { exec } = require('child_process');

console.log("-----------------------------------------");
console.log("TUẤN ANH GENESIS - REMOTE LINK STARTING");
console.log("Đang đợi lệnh điều khiển từ AI Core...");
console.log("-----------------------------------------");

// Giả lập một server nhỏ trên laptop để nhận lệnh từ Web App
const server = http.createServer((req, res) => {
  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      const command = JSON.parse(body);
      console.log("Đã nhận lệnh từ Genesis:", command.action);
      
      // Chạy lệnh automation (Ví dụ: Mở trình duyệt vào Tín Dân Admin)
      if (command.action === 'OPEN_ADMIN') {
        const url = 'https://tindan.vn/admin'; 
        const start = (process.platform == 'darwin' ? 'open' : process.platform == 'win32' ? 'start' : 'xdg-open');
        exec(`${start} ${url}`);
        res.end(JSON.stringify({ status: 'Success', details: 'Admin Opened' }));
      }
    });
  } else {
    res.end("Genesis Link is Active");
  }
});

server.listen(9000, () => {
  console.log("Remote Link đang chạy tại port 9000. Anh hãy nhấn CHIA SẺ MÀN HÌNH trên Web App nhé!");
});
