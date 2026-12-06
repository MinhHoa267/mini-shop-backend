// Backend nhỏ cho lab MiniShop — không cần cài thư viện nào (chỉ dùng module có sẵn của Node).
const http = require('http');

// Dữ liệu mẫu. Cố ý trộn nhiều trường hợp để test app:
//  - price là số nguyên (int) và số thập phân (double)
//  - 1 sản phẩm không có imageUrl, 1 sản phẩm không có description (null)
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
  });
  res.end(data);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Chỉ hỗ trợ GET' });
  }

  // Kiểm tra server còn sống
  if (path === '/') {
    return sendJson(res, 200, { status: 'ok', service: 'mini-shop-backend' });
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

  sendJson(res, 404, { error: 'Không tìm thấy đường dẫn' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`mini-shop-backend đang chạy ở cổng ${PORT}`));
