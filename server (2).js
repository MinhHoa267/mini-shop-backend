// Backend lab MiniShop (bản có đăng nhập)
//  - POST /auth/google  : nhận { "idToken": "<Firebase ID token>" }, trả { "token": "<app JWT>" }
//  - GET  /products     : cần header  Authorization: Bearer <app JWT>
//  - GET  /products/:id : cần header  Authorization: Bearer <app JWT>
//
// Biến môi trường cần đặt trên Render (tab Environment):
//  - FIREBASE_PROJECT_ID : Project ID của Firebase (Project settings → General)
//  - JWT_SECRET          : một chuỗi bí mật dài, tự đặt (ví dụ 40 ký tự ngẫu nhiên)
const http = require('http');
const admin = require('firebase-admin');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;

if (!JWT_SECRET || !FIREBASE_PROJECT_ID) {
  console.warn('⚠️ Thiếu biến môi trường JWT_SECRET hoặc FIREBASE_PROJECT_ID — đăng nhập sẽ không hoạt động.');
}

// verifyIdToken chỉ cần projectId (nó tự tải khóa công khai của Google để kiểm tra chữ ký)
admin.initializeApp({ projectId: FIREBASE_PROJECT_ID });

const products = [
  { id: 1, name: 'Áo thun cotton basic', price: 159000, imageUrl: 'https://picsum.photos/seed/shop1/600/600', description: 'Áo thun cotton 100%, mềm mại, thoáng mát, phù hợp mặc hằng ngày.', category: 'Thời trang' },
  { id: 2, name: 'Quần jean slim fit', price: 389000, imageUrl: 'https://picsum.photos/seed/shop2/600/600', description: 'Quần jean co giãn nhẹ, form slim fit tôn dáng.', category: 'Thời trang' },
  { id: 3, name: 'Giày sneaker trắng', price: 599000.5, imageUrl: 'https://picsum.photos/seed/shop3/600/600', description: 'Giày sneaker đế cao su êm chân, dễ phối đồ.', category: 'Giày dép' },
  { id: 4, name: 'Balo laptop chống nước', price: 429000, imageUrl: 'https://picsum.photos/seed/shop4/600/600', description: 'Balo vải chống nước, ngăn laptop 15.6 inch, nhiều ngăn tiện dụng.', category: 'Phụ kiện' },
  { id: 5, name: 'Tai nghe Bluetooth', price: 799000, imageUrl: 'https://picsum.photos/seed/shop5/600/600', description: 'Tai nghe không dây, pin 20 giờ, chống ồn cơ bản.', category: 'Điện tử' },
  { id: 6, name: 'Sạc dự phòng 10000mAh', price: 349000, imageUrl: 'https://picsum.photos/seed/shop6/600/600', description: 'Sạc nhanh 18W, hai cổng ra USB, nhỏ gọn dễ mang theo.', category: 'Điện tử' },
  { id: 7, name: 'Bình giữ nhiệt 500ml', price: 199000, imageUrl: 'https://picsum.photos/seed/shop7/600/600', description: 'Inox 304, giữ nóng 12 giờ, giữ lạnh 24 giờ.', category: 'Gia dụng' },
  { id: 8, name: 'Đèn bàn LED', price: 259000.75, imageUrl: 'https://picsum.photos/seed/shop8/600/600', description: 'Đèn bàn 3 chế độ sáng, chống cận, cổng sạc USB.', category: 'Gia dụng' },
  { id: 9, name: 'Sổ tay bìa da A5', price: 89000, imageUrl: null, description: 'Sản phẩm này cố ý không có ảnh để test ô ảnh dự phòng.', category: 'Văn phòng phẩm' },
  { id: 10, name: 'Bút gel (hộp 10 cây)', price: 45000, imageUrl: 'https://picsum.photos/seed/shop10/600/600', description: null, category: 'Văn phòng phẩm' },
];

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  });
  res.end(data);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) req.destroy(); // chặn body quá lớn
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

// Trả về payload của JWT nếu header Authorization hợp lệ, ngược lại trả null
function getAuthUser(req) {
  const header = req.headers['authorization'] || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match || !JWT_SECRET) return null;
  try {
    return jwt.verify(match[1], JWT_SECRET);
  } catch (e) {
    return null; // sai chữ ký hoặc hết hạn
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      });
      return res.end();
    }

    // Kiểm tra server còn sống (không cần đăng nhập)
    if (req.method === 'GET' && path === '/') {
      return sendJson(res, 200, { status: 'ok', service: 'mini-shop-backend' });
    }

    // POST /auth/google — đổi Firebase ID token lấy JWT của app
    if (req.method === 'POST' && path === '/auth/google') {
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        return sendJson(res, 400, { error: 'Body không phải JSON hợp lệ' });
      }
      const idToken = body.idToken;
      if (!idToken) return sendJson(res, 400, { error: 'Thiếu idToken' });

      let decoded;
      try {
        decoded = await admin.auth().verifyIdToken(idToken);
      } catch (e) {
        console.error('verifyIdToken lỗi:', e.message);
        return sendJson(res, 401, { error: 'Firebase token không hợp lệ' });
      }

      const token = jwt.sign(
        { uid: decoded.uid, email: decoded.email || null, name: decoded.name || null },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      return sendJson(res, 200, { token });
    }

    // Các endpoint dưới đây yêu cầu Bearer JWT
    if (req.method === 'GET' && (path === '/products' || path.startsWith('/products/'))) {
      if (!getAuthUser(req)) {
        return sendJson(res, 401, { error: 'Chưa đăng nhập hoặc token hết hạn' });
      }

      // GET /products  (kèm ?category=... nếu có)
      if (path === '/products') {
        const category = url.searchParams.get('category');
        const list = category
          ? products.filter((p) => p.category.toLowerCase() === category.toLowerCase())
          : products;
        return sendJson(res, 200, list);
      }

      // GET /products/:id
      const match = path.match(/^\/products\/(\d+)$/);
      if (match) {
        const product = products.find((p) => p.id === Number(match[1]));
        if (!product) return sendJson(res, 404, { error: 'Không tìm thấy sản phẩm' });
        return sendJson(res, 200, product);
      }
    }

    if (req.method !== 'GET' && req.method !== 'POST') {
      return sendJson(res, 405, { error: 'Phương thức không được hỗ trợ' });
    }
    return sendJson(res, 404, { error: 'Không tìm thấy đường dẫn' });
  } catch (e) {
    console.error(e);
    return sendJson(res, 500, { error: 'Lỗi server' });
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`mini-shop-backend đang chạy ở cổng ${PORT}`));
