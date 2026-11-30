// =====================================================================
// FASTFOOD MANAGEMENT SYSTEM - SCRIPT TẠO COLLECTION & DỮ LIỆU MẪU
// Tương thích 100% với NoSQLBooster / mongosh & dự án hiện tại
// Quy mô: 5 cửa hàng, 30 món ăn, 10 shipper, 50 khách hàng,
//         300 đơn hàng, 150 đánh giá, 2 tài khoản đăng nhập (Admin + Customer)
// Có thể chạy lại nhiều lần (tự động xóa dữ liệu cũ trước khi nạp)
// =====================================================================

db = db.getSiblingDB("fastfood_db");

// ---------- 1. Xóa dữ liệu cũ ----------
["reviews", "orders", "shippers", "menuitems", "stores", "customers", "users"].forEach(function (n) {
  db.getCollection(n).drop();
});

// ---------- 2. Tạo Collection + JSON Schema Validation (khớp Mongoose Models) ----------
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "email", "passwordHash", "role"],
      properties: {
        name: { bsonType: "string" },
        email: { bsonType: "string" },
        passwordHash: { bsonType: "string" },
        role: { enum: ["customer", "admin"] },
        customerId: { bsonType: ["objectId", "null"] }
      }
    }
  }
});

db.createCollection("customers", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "email", "phone", "address"],
      properties: {
        name: { bsonType: "string" },
        email: { bsonType: "string" },
        phone: { bsonType: "string" },
        address: { bsonType: "string" },
        totalSpent: { bsonType: "number", minimum: 0 },
        orderCount: { bsonType: "number", minimum: 0 }
      }
    }
  }
});

db.createCollection("stores", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "address", "phone", "location", "status"],
      properties: {
        name: { bsonType: "string" },
        address: { bsonType: "string" },
        phone: { bsonType: "string" },
        location: {
          bsonType: "object",
          required: ["type", "coordinates"],
          properties: {
            type: { enum: ["Point"] },
            coordinates: { bsonType: "array", minItems: 2, maxItems: 2 }
          }
        },
        openHours: {
          bsonType: "object",
          properties: {
            open: { bsonType: "string" },
            close: { bsonType: "string" }
          }
        },
        status: { enum: ["open", "closed"] }
      }
    }
  }
});

db.createCollection("menuitems", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "category", "price", "isAvailable"],
      properties: {
        name: { bsonType: "string" },
        category: { enum: ["Burgers", "Pizzas", "Drinks", "Sides", "Desserts", "Combos"] },
        price: { bsonType: "number", minimum: 0 },
        description: { bsonType: "string" },
        image: { bsonType: "string" },
        isAvailable: { bsonType: "bool" },
        storeId: { bsonType: ["objectId", "null"] }
      }
    }
  }
});

db.createCollection("shippers", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fullName", "phone", "licensePlate", "status", "storeId"],
      properties: {
        fullName: { bsonType: "string" },
        phone: { bsonType: "string" },
        vehicle: { bsonType: "string" },
        licensePlate: { bsonType: "string" },
        status: { enum: ["available", "busy", "offline"] },
        storeId: { bsonType: "objectId" }
      }
    }
  }
});

db.createCollection("orders", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["customerId", "storeId", "items", "subtotal", "totalAmount", "status", "paymentMethod", "deliveryAddress"],
      properties: {
        customerId: { bsonType: "objectId" },
        storeId: { bsonType: "objectId" },
        shipperId: { bsonType: ["objectId", "null"] },
        items: {
          bsonType: "array",
          minItems: 1,
          items: {
            bsonType: "object",
            required: ["menuItemId", "name", "qty", "price"],
            properties: {
              menuItemId: { bsonType: "objectId" },
              name: { bsonType: "string" },
              category: { enum: ["Burgers", "Pizzas", "Drinks", "Sides", "Desserts", "Combos"] },
              qty: { bsonType: "number", minimum: 1 },
              price: { bsonType: "number", minimum: 0 }
            }
          }
        },
        subtotal: { bsonType: "number", minimum: 0 },
        deliveryFee: { bsonType: "number", minimum: 0 },
        totalAmount: { bsonType: "number", minimum: 0 },
        status: { enum: ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"] },
        paymentMethod: { enum: ["cash", "card", "momo", "vnpay"] },
        deliveryAddress: { bsonType: "string" },
        note: { bsonType: "string" }
      }
    }
  }
});

db.createCollection("reviews", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["orderId", "customerId", "storeId", "rating", "createdAt"],
      properties: {
        orderId: { bsonType: "objectId" },
        customerId: { bsonType: "objectId" },
        storeId: { bsonType: "objectId" },
        rating: { bsonType: "number", minimum: 1, maximum: 5 },
        comment: { bsonType: "string" },
        createdAt: { bsonType: "date" }
      }
    }
  }
});

// ---------- 3. Tạo Index ----------
db.users.createIndex({ email: 1 }, { unique: true, name: "uq_user_email" });
db.users.createIndex({ role: 1 }, { name: "idx_user_role" });

db.customers.createIndex({ email: 1 }, { unique: true, name: "uq_customer_email" });
db.customers.createIndex({ name: "text", email: "text", phone: "text" }, { name: "txt_customers", default_language: "none" });

db.stores.createIndex({ location: "2dsphere" }, { name: "geo_location" });

db.menuitems.createIndex({ category: 1, price: 1 }, { name: "idx_menu_cat_price" });
db.menuitems.createIndex({ name: "text", description: "text" }, { name: "txt_menuitems", default_language: "none" });

db.shippers.createIndex({ storeId: 1, status: 1 }, { name: "idx_shipper_store_status" });

db.orders.createIndex({ status: 1 }, { name: "idx_order_status" });
db.orders.createIndex({ createdAt: -1 }, { name: "idx_order_createdAt" });
db.orders.createIndex({ customerId: 1, createdAt: -1 }, { name: "idx_order_customer" });
db.orders.createIndex({ storeId: 1, createdAt: -1 }, { name: "idx_order_store" });
db.orders.createIndex({ shipperId: 1 }, { name: "idx_order_shipper" });
db.orders.createIndex({ "items.menuItemId": 1 }, { name: "idx_order_items_menu" });

db.reviews.createIndex({ orderId: 1 }, { unique: true, name: "uq_review_order" });
db.reviews.createIndex({ storeId: 1, rating: 1 }, { name: "idx_review_store_rating" });
db.reviews.createIndex({ customerId: 1 }, { name: "idx_review_customer" });

// ---------- 4. Bộ sinh số ngẫu nhiên cố định ----------
var _seed = 20240501;
function rnd() { _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; }
function ri(a, b) { return Math.floor(rnd() * (b - a + 1)) + a; }
function pick(arr) { return arr[ri(0, arr.length - 1)]; }

var NOW = Date.now();
var DAY = 24 * 3600 * 1000;

// ---------- 5. stores (5 chi nhánh) ----------
var storeSeed = [
  ["FastFood Quận 1 - Flagship",   "12 Nguyễn Huệ, Q.1, TP.HCM",          106.7040, 10.7745, "open"],
  ["FastFood Quận 3 - Express",    "85 Võ Văn Tần, Q.3, TP.HCM",          106.6913, 10.7794, "open"],
  ["FastFood Bình Thạnh",          "210 Xô Viết Nghệ Tĩnh, Bình Thạnh",   106.7110, 10.8040, "open"],
  ["FastFood Gò Vấp",              "45 Quang Trung, Gò Vấp, TP.HCM",      106.6660, 10.8350, "open"],
  ["FastFood Thủ Đức",             "18 Võ Văn Ngân, TP.Thủ Đức",          106.7600, 10.8500, "open"]
];
var stores = storeSeed.map(function (s, i) {
  var created = new Date(NOW - (180 + i * 10) * DAY);
  return {
    _id: new ObjectId(),
    name: s[0],
    address: s[1],
    phone: "028-3800-00" + (10 + i),
    location: { type: "Point", coordinates: [s[2], s[3]] },
    openHours: { open: "08:00", close: "23:00" },
    status: s[4],
    createdAt: created,
    updatedAt: created
  };
});
db.stores.insertMany(stores);

// ---------- 6. menuitems (30 món, 2 món tạm hết, ảnh thật) ----------
var IMG = {
  Burgers: [
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600&auto=format&fit=crop&q=80"
  ],
  Pizzas: [
    "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=600&auto=format&fit=crop&q=80"
  ],
  Sides: [
    "https://images.unsplash.com/photo-1576107232684-1279f3908594?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1562967914-608f82629710?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=600&auto=format&fit=crop&q=80"
  ],
  Drinks: [
    "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1558857563-b371033873b8?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80"
  ],
  Desserts: [
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1587314168485-3236d6710814?w=600&auto=format&fit=crop&q=80"
  ],
  Combos: [
    "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1610614819513-58e34989848b?w=600&auto=format&fit=crop&q=80"
  ]
};

var menuSeed = [
  // Burgers (5)
  ["Burger Bò Phô Mai Supreme",       "Burgers",  69000, "Bò Úc nướng lửa, phô mai Cheddar tan chảy, rau tươi"],
  ["Burger Gà Giòn Cay",              "Burgers",  59000, "Ức gà chiên giòn rụm, sốt Mayo cay béo"],
  ["Double Cheeseburger Bò Đôi",      "Burgers",  89000, "2 lớp bò nướng, phô mai kép, sốt BBQ đặc biệt"],
  ["Burger Cá Phi Lê Tartar",         "Burgers",  62000, "Cá phi lê chiên vàng, sốt Tartar chua béo"],
  ["Burger Tôm Chiên Xù",             "Burgers",  72000, "Tôm tươi tẩm bột chiên giòn, sốt Mayonnaise"],
  // Pizzas (5)
  ["Pizza Hải Sản Pesto 9\"",         "Pizzas",  159000, "Tôm sú, mực tươi, thanh cua, sốt Pesto xanh"],
  ["Pizza Phô Mai 4 Loại",            "Pizzas",  129000, "Mozzarella, Cheddar, Parmesan, Cream Cheese"],
  ["Pizza Pepperoni Passion 9\"",     "Pizzas",  149000, "Xúc xích Ý cay Pepperoni và phô mai kéo sợi"],
  ["Pizza Thập Cẩm Đặc Biệt",         "Pizzas",  139000, "Giăm bông, xúc xích, nấm tươi, ớt chuông"],
  ["Pizza Bò Nướng BBQ",              "Pizzas",  145000, "Thịt bò bằm ướp BBQ, hành tím nướng thơm lừng"],
  // Sides (7)
  ["Gà Rán Giòn Cay (1 miếng)",       "Sides",    38000, "Đùi/ức gà rán giòn tan chuẩn vị cay"],
  ["Gà Rán Giòn Cay (3 miếng)",       "Sides",   105000, "3 miếng gà rán nóng giòn kèm tương ớt"],
  ["Cánh Gà Sốt Chua Cay Hàn Quốc",   "Sides",    75000, "4 cánh gà áo sốt Gochujang chua cay đậm đà"],
  ["Gà Viên Popcorn Lắc Phô Mai",     "Sides",    49000, "Gà viên chiên giòn lắc bột phô mai béo"],
  ["Khoai Tây Chiên Lắc Phô Mai",     "Sides",    35000, "Khoai tây cắt lát giòn rụm lắc phô mai"],
  ["Salad Rau Trộn Sốt Mè Rang",      "Sides",    39000, "Xà lách giòn, cà chua bi, trứng và sốt mè rang"],
  ["Hành Tây Chiên Giòn Onion Rings", "Sides",    32000, "Khoanh hành tây chiên giòn tan chấm tương cà"],
  // Drinks (5)
  ["Coca-Cola Tươi Đá Lạnh L",        "Drinks",   22000, "Coca-Cola tươi mát lạnh ly lớn 500ml"],
  ["Pepsi Chanh Không Đường",         "Drinks",   22000, "Pepsi vị chanh sảng khoái không calo"],
  ["Trà Đào Cam Sả",                  "Drinks",   35000, "Trà đen ủ lạnh, đào miếng giòn và hương sả"],
  ["Trà Sữa Trân Châu Đường Đen",     "Drinks",   42000, "Trà sữa béo mịn kết hợp trân châu đường đen dẻo"],
  ["Nước Cam Ép Tươi 100%",           "Drinks",   39000, "Cam vàng vắt tươi giàu vitamin C"],
  // Desserts (3)
  ["Bánh Kem Lava Chocolate",         "Desserts", 45000, "Bánh nướng nóng hổi nhân socola chảy đậm vị"],
  ["Kem Sundae Sốt Chocolate",        "Desserts", 25000, "Kem tươi vani mịn phủ sốt socola ngọt ngào"],
  ["Bánh Táo Chiên Giòn Quế",         "Desserts", 29000, "Vỏ bánh giòn rụm nhân táo quế ấm nóng"],
  // Combos (5)
  ["Combo Solo Meal Năng Lượng",      "Combos",   99000, "1 Burger Bò Phô Mai + Khoai Tây Lắc + Coca L"],
  ["Combo Đôi Tiết Kiệm",             "Combos",  179000, "2 Burger tuỳ chọn + 2 Khoai Tây + 2 Nước ngọt"],
  ["Combo Party Gia Đình 4 Người",    "Combos",  329000, "1 Pizza 9\" + 4 Cánh Gà + Khoai Tây + 4 Coca"],
  ["Combo Gà Rán Siêu Giòn",          "Combos",  139000, "3 Miếng Gà Rán + Khoai Tây + 2 Pepsi"],
  ["Combo Pizza & Salad Thanh Mát",   "Combos",  199000, "1 Pizza Hải Sản + 1 Salad Mè Rang + 2 Trà Đào"]
];

var catCounter = {};
var menuItems = menuSeed.map(function (m, i) {
  var cat = m[1];
  catCounter[cat] = (catCounter[cat] || 0) + 1;
  var imgs = IMG[cat];
  var created = new Date(NOW - (120 + i) * DAY);
  return {
    _id: new ObjectId(),
    name: m[0],
    category: cat,
    price: m[2],
    description: m[3],
    image: imgs[(catCounter[cat] - 1) % imgs.length],
    isAvailable: !(i === 4 || i === 16), // "Burger Tôm Chiên Xù" và "Hành Tây Chiên Giòn" tạm hết để test UI hết món
    storeId: null,                       // null = bán chung toàn hệ thống chi nhánh
    createdAt: created,
    updatedAt: created
  };
});
db.menuitems.insertMany(menuItems);
var availableItems = menuItems.filter(function (m) { return m.isAvailable; });

// ---------- 7. shippers (10 shipper = 2 shipper mỗi chi nhánh) ----------
var shipperNames = [
  "Nguyễn Văn Hùng", "Trần Minh Tuấn", "Lê Quốc Bảo", "Phạm Đức Anh", "Hoàng Văn Nam",
  "Vũ Thanh Sơn", "Đặng Hữu Phúc", "Bùi Quang Huy", "Ngô Thành Long", "Đỗ Minh Khôi"
];
var vehicles = ["Honda Wave", "Yamaha Sirius", "Honda Vision", "Honda Air Blade", "Yamaha Exciter"];
var shippers = shipperNames.map(function (n, i) {
  var created = new Date(NOW - (90 + i) * DAY);
  return {
    _id: new ObjectId(),
    fullName: n,
    phone: "09010000" + (10 + i),
    vehicle: vehicles[i % vehicles.length],
    licensePlate: "59X" + (1 + (i % 3)) + "-" + (10000 + i * 357),
    status: "available", // ban đầu rảnh hết; bên dưới sẽ set busy cho tối đa 1 shipper/chi nhánh đang giao
    storeId: stores[i % stores.length]._id,
    createdAt: created,
    updatedAt: created
  };
});
db.shippers.insertMany(shippers);

// ---------- 8. customers (50 khách hàng, khách #1 là customer@fastfood.vn) ----------
var ho = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô"];
var dem = ["Văn", "Thị", "Minh", "Quốc", "Thanh", "Ngọc", "Hữu", "Gia", "Anh", "Thu"];
var ten = ["An", "Bình", "Chi", "Dũng", "Giang", "Hà", "Khoa", "Lan", "Mai", "Nam",
           "Phong", "Quân", "Trang", "Uyên", "Vy"];
var streets = ["Lê Lợi", "Hai Bà Trưng", "Cách Mạng Tháng 8", "Điện Biên Phủ", "Nguyễn Trãi",
               "Lý Thường Kiệt", "Phan Xích Long", "Nguyễn Thị Minh Khai", "Trường Chinh", "Lạc Long Quân"];
var districts = ["Q.1", "Q.3", "Q.5", "Q.7", "Bình Thạnh", "Gò Vấp", "Phú Nhuận", "Tân Bình", "TP.Thủ Đức"];

var customers = [];
for (var i = 0; i < 50; i++) {
  var isDemo = i === 0;
  var name = isDemo ? "Nguyễn Minh Anh" : (pick(ho) + " " + pick(dem) + " " + pick(ten));
  var email = isDemo ? "customer@fastfood.vn" : ("khach" + (i + 1) + "@fastfood.vn");
  var phone = isDemo ? "0912345678" : ("09" + (10000000 + i * 7919));
  var addr = ri(1, 300) + " " + pick(streets) + ", " + pick(districts) + ", TP.HCM";
  var created = new Date(NOW - ri(30, 365) * DAY);
  customers.push({
    _id: new ObjectId(),
    name: name,
    email: email,
    phone: phone,
    address: addr,
    totalSpent: 0,
    orderCount: 0,
    createdAt: created,
    updatedAt: created
  });
}
db.customers.insertMany(customers);

// ---------- 9. users (Tài khoản đăng nhập mặc định: Admin + Customer) ----------
// Mật khẩu đã hash bcryptjs (rounds=10):
//   - admin@fastfood.vn    / Admin@123
//   - customer@fastfood.vn / Customer@123
db.users.insertMany([
  {
    _id: new ObjectId(),
    name: "Admin Master",
    email: "admin@fastfood.vn",
    passwordHash: "$2b$10$2M2iu02kaa7JOMUEn9Dvs.pLfc6hMGFN.f8L1cnm0Cgc3tfoHuCAO",
    role: "admin",
    createdAt: new Date(NOW - 365 * DAY),
    updatedAt: new Date(NOW - 365 * DAY)
  },
  {
    _id: new ObjectId(),
    name: customers[0].name,
    email: "customer@fastfood.vn",
    passwordHash: "$2b$10$4UHeczct6TD8xQQ/aqct7.TB6j6N70NnJlNsLclyfoGqWQc0GoQsm",
    role: "customer",
    customerId: customers[0]._id,
    createdAt: customers[0].createdAt,
    updatedAt: customers[0].createdAt
  }
]);

// ---------- 10. orders (300 đơn hàng khớp 7 trạng thái & 4 phương thức thanh toán) ----------
var DELIVERY_FEE = 15000;
var statusPool = [];
for (var k = 0; k < 72; k++) statusPool.push("delivered");
for (var k = 0; k < 8; k++) statusPool.push("cancelled");
for (var k = 0; k < 5; k++) statusPool.push("pending");
for (var k = 0; k < 4; k++) statusPool.push("confirmed");
for (var k = 0; k < 4; k++) statusPool.push("preparing");
for (var k = 0; k < 4; k++) statusPool.push("ready");
for (var k = 0; k < 3; k++) statusPool.push("out_for_delivery");

var flow = ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"];
var payments = ["cash", "cash", "momo", "momo", "vnpay", "card"];

// Mỗi chi nhánh có 2 shipper: shipper[stIdx] dành cho đơn đang giao, shipper[stIdx + 5] luôn rảnh để test gán tự động/thủ công!
var primaryShipperByStore = stores.map(function (_, stIdx) { return shippers[stIdx]; });
var allShippersByStore = stores.map(function (_, stIdx) { return [shippers[stIdx], shippers[stIdx + 5]]; });

var orders = [];
var custStats = {}; // customerId -> { orderCount, totalSpent }
var busyShipperIds = {};

for (var i = 0; i < 300; i++) {
  var c = i < 6 ? customers[0] : pick(customers); // Đảm bảo customer@fastfood.vn có sẵn ít nhất 6 đơn hàng
  var stIdx = ri(0, stores.length - 1);
  var st = stores[stIdx];
  var status = pick(statusPool);

  var isActive = ["pending", "confirmed", "preparing", "ready", "out_for_delivery"].indexOf(status) !== -1;
  var created;
  if (isActive) {
    created = new Date(NOW - ri(5, 90) * 60 * 1000);
  } else {
    var minT = c.createdAt.getTime();
    created = new Date(minT + rnd() * Math.max(1, NOW - 3 * 3600 * 1000 - minT));
  }

  // Chọn 1–4 món khác nhau
  var n = ri(1, 4), usedIdx = [], items = [], subtotal = 0, guard = 0;
  while (items.length < n && guard++ < 100) {
    var idx = ri(0, availableItems.length - 1);
    if (usedIdx.indexOf(idx) !== -1) continue;
    usedIdx.push(idx);
    var mi = availableItems[idx];
    var qty = ri(1, 3);
    items.push({
      menuItemId: mi._id,
      name: mi.name,
      category: mi.category,
      qty: qty,
      price: mi.price
    });
    subtotal += qty * mi.price;
  }

  var history = [];
  if (status === "cancelled") {
    history.push({ status: "pending", at: created });
    if (rnd() < 0.5) history.push({ status: "confirmed", at: new Date(created.getTime() + 4 * 60000) });
    history.push({ status: "cancelled", at: new Date(created.getTime() + 10 * 60000) });
  } else {
    var upTo = flow.indexOf(status);
    for (var s = 0; s <= upTo; s++) {
      history.push({ status: flow[s], at: new Date(created.getTime() + s * 6 * 60000) });
    }
  }

  var shipperId = null;
  if (status === "out_for_delivery") {
    // Chỉ gán shipper đầu tiên của chi nhánh -> shipper thứ 2 luôn available để test đặt đơn mới!
    shipperId = primaryShipperByStore[stIdx]._id;
    busyShipperIds[String(shipperId)] = shipperId;
  } else if (status === "delivered") {
    shipperId = pick(allShippersByStore[stIdx])._id;
  }

  var totalAmount = subtotal + DELIVERY_FEE;
  orders.push({
    _id: new ObjectId(),
    customerId: c._id,
    storeId: st._id,
    shipperId: shipperId,
    items: items,
    subtotal: subtotal,
    deliveryFee: DELIVERY_FEE,
    totalAmount: totalAmount,
    status: status,
    paymentMethod: pick(payments),
    deliveryAddress: c.address,
    note: rnd() < 0.25 ? "Ít cay, thêm tương ớt và khăn giấy" : "",
    statusHistory: history,
    createdAt: created,
    updatedAt: history[history.length - 1].at
  });

  var cid = String(c._id);
  if (!custStats[cid]) custStats[cid] = { id: c._id, orderCount: 0, totalSpent: 0 };
  custStats[cid].orderCount += 1;
  if (status === "delivered") custStats[cid].totalSpent += totalAmount;
}

orders.sort(function (x, y) { return x.createdAt - y.createdAt; });
db.orders.insertMany(orders);

// Cập nhật orderCount & totalSpent chuẩn xác cho từng khách hàng
Object.keys(custStats).forEach(function (cid) {
  var st = custStats[cid];
  db.customers.updateOne(
    { _id: st.id },
    { $set: { orderCount: st.orderCount, totalSpent: st.totalSpent } }
  );
});

// Chuyển shipper đang giao đơn sang busy (shipper thứ 2 mỗi chi nhánh vẫn available!)
var busyIdList = Object.keys(busyShipperIds).map(function (k) { return busyShipperIds[k]; });
if (busyIdList.length > 0) {
  db.shippers.updateMany({ _id: { $in: busyIdList } }, { $set: { status: "busy" } });
}

// ---------- 11. reviews (150 đánh giá cho đơn delivered) ----------
var cmt = {
  5: ["Giao nhanh, đồ ăn còn nóng hổi!", "Rất ngon, phô mai kéo sợi, sẽ đặt lại!", "Đóng gói kỹ, shipper thân thiện nhiệt tình."],
  4: ["Ngon, giao hơi chậm một chút giờ cao điểm.", "Món ăn vừa miệng, giá hợp lý.", "Hài lòng, đóng gói sạch sẽ."],
  3: ["Bình thường, ổn trong tầm giá.", "Đồ ăn hơi nguội chút xíu.", "Tạm được."],
  2: ["Giao hơi lâu, khoai tây bị mềm.", "Thiếu tương ớt kèm theo đơn."],
  1: ["Rất thất vọng, đồ ăn nguội lạnh.", "Giao nhầm món nước."]
};
var deliveredOrders = orders.filter(function (o) { return o.status === "delivered"; }).slice(0, 150);
var ratingPool = [5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1];
var reviews = deliveredOrders.map(function (o) {
  var r = pick(ratingPool);
  var at = Math.min(o.createdAt.getTime() + ri(1, 48) * 3600 * 1000, NOW);
  return {
    orderId: o._id,
    customerId: o.customerId,
    storeId: o.storeId,
    rating: r,
    comment: pick(cmt[r]),
    createdAt: new Date(at)
  };
});
db.reviews.insertMany(reviews);

// ---------- 12. Báo cáo kết quả ----------
print("=== KẾT QUẢ NẠP DỮ LIỆU FASTFOOD_DB ===");
["users", "customers", "stores", "menuitems", "shippers", "orders", "reviews"].forEach(function (n) {
  print(" - " + n + ": " + db.getCollection(n).countDocuments());
});
print("Phân bố trạng thái đơn hàng:");
printjson(db.orders.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]).toArray());
print("Phân bố trạng thái shipper:");
printjson(db.shippers.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray());
print("Tài khoản đăng nhập sẵn:");
print(" - Admin:    admin@fastfood.vn / Admin@123");
print(" - Customer: customer@fastfood.vn / Customer@123");
