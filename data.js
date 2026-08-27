// ====== Moka Store - بيانات المنتجات الأولية ======

const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: "سيرفر ESX تحت الإنشاء",
    category: "سيرفرات",
    price: 250,
    icon: "fa-server",
    description: "سيرفر ESX احترافي جاهز للإستضافة مع إعدادات متكاملة وملفات اساسية كاملة.",
    features: ["جميع الأحياء مفتوحة", "نظام اقتصاد متكامل", "قاعدة بيانات جاهزة", "ملفات ESX محدثة", "دعم فني مجاني"],
    featured: true,
    stock: 20
  },
  {
    id: 2,
    name: "سيرفر QBCore تحت الإنشاء",
    category: "سيرفرات",
    price: 300,
    icon: "fa-server",
    description: "سيرفر QBCore كامل مع أفضل السكربتات المطورة وأمان عالي.",
    features: ["سكربتات مدفوعة مجانية", "نظام معرّف هوية", "نظام نقاط ودرجات", "سيستم مخدرات متكامل", "تحديث شهرى مجاني"],
    featured: true,
    stock: 15
  },
  {
    id: 3,
    name: "سكربت سرقة السيارات",
    category: "سكربتات",
    price: 45,
    icon: "fa-car",
    description: "سكربت سرقة ومتاجرة بالسيارات غير القانونية مع نظام تكسير الأقفال المتقدم.",
    features: ["نظام تكسير اقفال", "متاجرة بالسيارات", "دعم هيناتدا بنية", "قابل للتعديل"],
    featured: true,
    stock: 50
  },
  {
    id: 4,
    name: "نظام المخدرات المتكامل",
    category: "سكربتات",
    price: 60,
    icon: "fa-biohazard",
    description: "نظام مخدرات شامل مع بيع وشراء وإنتاج بجودة عالية.",
    features: ["3 انواع مخدرات", "نمو وتجميع", "نظام شرطة", "دعم الفاكشن فلاز"],
    featured: true,
    stock: 40
  },
  {
    id: 5,
    name: "خريطة مدينة لوس سانتوس",
    category: "ملفات",
    price: 120,
    icon: "fa-map",
    description: "خريطة مدينه متكاملة مع مبانٍ وساحات ومكاتب جاهزة.",
    features: ["مباني جاهزة", "تصميم فاخر", "متوافقة مع ESX/QB", "امكانية التعديل"],
    featured: false,
    stock: 30
  },
  {
    id: 6,
    name: "نظام الإشعارات متعدد",
    category: "سكربتات",
    price: 15,
    icon: "fa-bell",
    description: "نظام إشعارات جميل وعصري متوافق مع جميع السيرفرات.",
    features: ["6 أنماط تصميم", "سهل التركيب", "خفيف الأداء"],
    featured: false,
    stock: 100
  },
  {
    id: 7,
    name: "نظام التواصل الاجتماعي",
    category: "سكربتات",
    price: 35,
    icon: "fa-mobile-screen",
    description: "نظام هواتف ووسائل تواصل اجتماعي متكامل للعبة.",
    features: ["تطبيق الواتساب", "تويتر", "انستقرام", "الرسائل المباشرة"],
    featured: false,
    stock: 60
  },
  {
    id: 8,
    name: "ملف إذن الهوية ID Card",
    category: "ملفات",
    price: 20,
    icon: "fa-id-card",
    description: "ملف خاص ببطاقات الهوية والرخص للعبة GTA RP",
    features: ["رخيصة وخفيفة", "سهل التركيب", "دعم كامل"],
    featured: false,
    stock: 80
  }
];
