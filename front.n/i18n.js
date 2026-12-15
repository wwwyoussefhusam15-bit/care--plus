/*
 * CARE PLUS – Arabic / English switcher
 * Arabic stays the source language in the HTML/JS. This file translates the DOM
 * on the fly (static + dynamically rendered content) and flips dir/lang.
 *
 * To add translations: put the Arabic text on the left of DICT (exact string)
 * or add single words/brands to WORDS. Run  i18nMissing()  in the browser
 * console (English mode) to list every text that is still Arabic.
 */
(function () {
  'use strict';

  var AR = /[\u0600-\u06FF]/;

  // Normalise Arabic spelling variants so أ/إ/آ/ا, ة/ه, ى/ي don't matter.
  function norm(s) {
    return s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
            .replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- Full-string UI translations ---------- */
  var DICT_RAW = {
    // header
    'توصيل إلى': 'Deliver to', 'حدد موقعك': 'Set your location', 'تسجيل الدخول': 'Log in',
    'المفضلة': 'Wishlist', 'السلة': 'Cart', 'سلة التسوق': 'Shopping cart', 'الإجمالي:': 'Total:',
    'ابحث عن منتج...': 'Search for a product...', 'إغلاق': 'Close', 'التالي': 'Next', 'السابق': 'Previous',
    // main nav + dropdowns
    'الأدوية': 'Medicines', 'حسب الحالة الصحية': 'By health condition', 'أدوية الكحة والزكام': 'Cough & cold',
    'قطرات العين والأذن': 'Eye & ear drops', 'أدوية الأطفال': "Children's medicines",
    'أدوية المعدة والقولون': 'Stomach & colon', 'ادوية المعدة والقولون': 'Stomach & colon',
    'مسكنات الألم': 'Pain relievers', 'أدوية الجلدية': 'Dermatology', 'الحساسية': 'Allergy',
    'العناية بالشعر': 'Hair care', 'شامبو وبلسم': 'Shampoo & conditioner', 'ترطيب وعلاج الشعر': 'Hair moisturizing & treatment',
    'اجهزة تصفيف الشعر': 'Hair styling tools', 'صبغات الشعر': 'Hair dyes',
    'العناية بالبشرة': 'Skin care', 'الغسول': 'Cleanser', 'الترطيب': 'Moisturizer', 'السيروم': 'Serum', 'الماسك': 'Mask',
    'الوقاية من الشمس': 'Sun protection', 'أجهزة البشرة': 'Skin devices', 'العناية بالعيون': 'Eye care',
    'العناية اليومية': 'Daily care', 'العناية بالجسم والاستحمام': 'Body care & bath',
    'العناية بالفم والاسنان': 'Oral & dental care', 'العناية النسائية': "Women's care", 'العناية الرجالية': "Men's care",
    'الحماية': 'Protection', 'الأعشاب الطبيعية والفيتامينات': 'Herbs & vitamins',
    'المكياج والاكسسوارات': 'Makeup & accessories', 'الوجه': 'Face', 'العيون': 'Eyes', 'الرموش': 'Lashes',
    'الشفاه': 'Lips', 'الاظافر': 'Nails', 'المستلزمات الطبية': 'Medical supplies', 'ادارة الالم': 'Pain management',
    'اجهزة مساعدات التنفس': 'Breathing aids', 'الاسعافات الاولية': 'First aid', 'العناية بالسكري': 'Diabetes care',
    'ادارة الوزن': 'Weight management', 'كمامات': 'Face masks', 'التبول اللاإرادي': 'Incontinence',
    'آجهزة مراقبة الصحة': 'Health monitors', 'الفيتامينات والمكملات': 'Vitamins & supplements',
    'الفيتامينات والمعادن': 'Vitamins & minerals', 'المكملات الغذائية': 'Dietary supplements', 'التخسيس': 'Slimming',
    'الفيتامينات': 'Vitamins', 'الأقسام': 'Categories', 'الرئيسية': 'Home', 'الرئيسية ←': 'Home ←',
    // home
    'حمل التطبيق وتسوّق بسهولة أكثر!': 'Get the app and shop more easily!', 'عندك روشتة؟': 'Have a prescription?',
    'اطلب أدويتك بسهولة من غير ما تنزل من البيت.': 'Order your medicines easily without leaving home.',
    'اطلب أدويتك بالروشتة': 'Order with a prescription', '💊 أدوية مسكنة': '💊 Pain relievers',
    'عرض الكل': 'View all', 'تسوق الان': 'Shop now', 'كمية محدودة': 'Limited quantity',
    'المنتجات الأكثر طلباً': 'Most requested products', 'منتجات البشرة الأكثر مبيعًا💯': 'Best-selling skin products💯',
    'أفضل منتجات العناية بالشعر👌': 'Best hair care products👌', 'كل ما يحتاجه طفلك🤱🏾': 'Everything your baby needs🤱🏾',
    'لها👄💅': 'For her👄💅', 'أفضل منتجات نيفيا للعناية بالبشرة': 'Best NIVEA skin care products',
    'منتجات النظافة والانتعاش': 'Hygiene & freshness products', 'جميع منتجات التخسيس': 'All slimming products',
    'نحن نغطي كل احتياجاتك من الصيدلية': 'We cover all your pharmacy needs', 'صيدلية': 'Pharmacy',
    'منتج مرخص': 'Licensed products', 'مدينة': 'Cities',
    'اطلب شاور جيل نيفيا يوصلك خلال ساعتين': 'Order NIVEA shower gel, delivered within 2 hours',
    'احتياجاتك من نيفيا توصلك في أقل من ساعة مع تجربة شراء سهلة وسريعة.': 'Your NIVEA essentials delivered in under an hour with a quick and easy checkout.',
    'من 30 إلى 60 دقيقة': '30 to 60 minutes', 'لدعم صحتك ونشاطك': 'To support your health and energy',
    // product cards / pages
    'أضف إلى العربية': 'Add to cart', 'أضف للعربة': 'Add to cart', 'أضف إلى العربة': 'Add to cart',
    'اضف الى العربة': 'Add to cart', 'أضف للعربية': 'Add to cart',
    'يلزم وصفة طبية': 'Prescription required', 'زمن التوصيل :': 'Delivery time:', 'زمن التوصيل:': 'Delivery time:',
    'خلال 30-60 دقيقة': 'Within 30-60 minutes', 'تباع بواسطة :': 'Sold by:', 'تباع بواسطة:': 'Sold by:',
    'أقرب صيدلية': 'Nearest pharmacy', 'يمكنك استبدال أو استرجاع هذا المنتج': 'You can exchange or return this product',
    '🔄 يمكنك استبدال أو استرجاع هذا المنتج أعرف أكثر': '🔄 You can exchange or return this product. Learn more',
    'أعرف أكثر': 'Learn more', 'اسم المنتج': 'Product name', 'نظرة عامة': 'Overview', 'ترتيب حسب:': 'Sort by:',
    'الترتيب الافتراضي': 'Default order', 'السعر من الأقل للأعلى': 'Price: low to high',
    'السعر من الأعلى للأقل': 'Price: high to low', 'الكمية': 'Quantity', '← رجوع': '← Back',
    'لا توجد نتائج': 'No results', 'لا توجد منتجات في هذا القسم حالياً.': 'There are no products in this section yet.',
    'أهلا بك، كيف يمكننا مساعدتك في الوصول الي ما تحتاجه؟': 'Welcome! How can we help you find what you need?',
    'الروشتة': 'Prescription', 'اسال صيدلي': 'Ask a pharmacist', 'اسأل صيدلي': 'Ask a pharmacist',
    'كريم جريبكسون للعناية بالبشرة. يُرجى قراءة التعليمات الموجودة على العبوة قبل الاستخدام.':
      'Gribexon cream for skin care. Please read the instructions on the package before use.',
    // cart / prescription / auth
    'إرفاق الروشتة': 'Attach prescription',
    'اختاري صورة من المعرض أو صوّري الروشتة. يمكنكِ إضافة أكثر من صورة.': 'Choose a photo from your gallery or take a picture of the prescription. You can add more than one.',
    '📷 تصوير الروشتة': '📷 Take a photo', '🖼️ اختيار من المعرض': '🖼️ Choose from gallery',
    'ملاحظة للصيدلي': 'Note to the pharmacist', 'اكتبي أي تفاصيل تساعد الصيدلي...': 'Write any details that help the pharmacist...',
    'رقم للتواصل (اختياري)': 'Contact number (optional)', 'العنوان (اختياري)': 'Address (optional)',
    'المنطقة والشارع': 'Area and street', 'مراجعة الطلب': 'Review order', 'إنشاء حساب': 'Create account',
    'الاسم': 'Name', 'اكتبي اسمك': 'Enter your name', 'رقم الموبايل': 'Mobile number', 'النوع': 'Gender',
    'اختاري': 'Select', 'أنثى': 'Female', 'ذكر': 'Male', 'أفضل عدم التحديد': 'Prefer not to say',
    'متابعة': 'Continue', 'كود التحقق': 'Verification code', 'اكتبي الكود': 'Enter the code',
    'تأكيد التسجيل': 'Confirm registration', 'رجوع للبيانات': 'Back to details',
    // reviews + footer
    'ما رأي عملاء CARE PLUS عن خدماتنا': 'What CARE PLUS customers say about us',
    'تطبيق رائع وخدمة ممتازة بصراحة، المعاملة راقية جداً وسريعة في التوصيل. شكراً CARE PLUS على المجهود الرائع.':
      'Honestly a great app and excellent service. Very polite treatment and fast delivery. Thank you CARE PLUS for the great effort.',
    'خدمة ممتازة وتوصيل في الميعاد بالكميات المطلوبة والخصم شكرا لتعاونكم وبالتوفيق.':
      'Excellent service, on-time delivery with the requested quantities and the discount. Thanks for your cooperation and good luck.',
    'أفضل تطبيق صيدلية جربته، الأسعار مناسبة والأصناف متوفرة دايماً. أنصح الجميع باستخدامه.':
      'The best pharmacy app I have tried. Fair prices and items are always available. I recommend it to everyone.',
    'فريق الدعم ممتاز جداً وبيجاوب بسرعة. تجربة شراء مريحة جداً وسهلة.':
      'The support team is excellent and replies quickly. A very comfortable and easy shopping experience.',
    'أحمد محمود': 'Ahmed Mahmoud', 'عبير الشحات': 'Abeer El-Shahat', 'سارة علي': 'Sara Ali', 'مصطفى كامل': 'Mostafa Kamel',
    'اطلب الآن جميع احتياجاتك من الصيدلية بسهولة، اطلب أدويتك من صيدلية أون لاين في مصر.':
      'Order all your pharmacy needs easily. Order your medicines from an online pharmacy in Egypt.',
    'رقم التسجيل الضريبي:': 'Tax registration number:', 'المزيد عننا': 'More about us', 'عن CARE PLUS': 'About CARE PLUS',
    'المدونة': 'Blog', 'تواصل معنا': 'Contact us', 'هل تملك صيدلية؟': 'Do you own a pharmacy?',
    'سهلناها عليك': 'We made it easy', 'إرسال الروشتة': 'Send a prescription', 'الروشتة الشهرية': 'Monthly prescription',
    'إيضاً في CARE PLUS': 'Also at CARE PLUS', 'حمل التطبيق': 'Download the app',
    '© 2026 CARE PLUS. كل الحقوق محفوظة': '© 2026 CARE PLUS. All rights reserved.',
    'شروط الاستخدام': 'Terms of use', 'سياسات الخصوصية': 'Privacy policy',
    // chatbot (UI only – the bot's answers stay Arabic, see README)
    'متابعة الطلب': 'Track order', 'التوصيل': 'Delivery', 'رفع روشتة': 'Upload prescription',
    'السؤال عن دواء': 'Ask about a medicine', 'اكتبي رسالتك...': 'Type your message...'
  };

  /* ---------- Word / brand glossary (fallback for product names & descriptions) ---------- */
  var WORDS_RAW = {
    // units & packaging
    'جنيه': 'EGP', 'جنية': 'EGP', 'مل': 'ml', 'جم': 'g', 'مجم': 'mg', 'مج': 'mg', 'قرص': 'tablets', 'اقراص': 'tablets',
    'كبسولة': 'capsules', 'كبسولات': 'capsules', 'كبسول': 'capsules', 'امبول': 'ampoules', 'امبولات': 'ampoules',
    'اكياس': 'sachets', 'كيس': 'sachet', 'قطعة': 'pcs', 'قطع': 'pcs', 'شريط': 'strips', 'السعر': 'Price',
    // forms
    'كريم': 'cream', 'جل': 'gel', 'بخاخ': 'spray', 'سبراي': 'spray', 'شراب': 'syrup', 'شامبو': 'shampoo', 'بلسم': 'conditioner',
    'ماسك': 'mask', 'غسول': 'wash', 'لوشن': 'lotion', 'نقط': 'drops', 'قطرة': 'drops', 'فوار': 'effervescent', 'برشام': 'tablets',
    'صابون': 'soap', 'معجون': 'toothpaste', 'الاسنان': 'teeth', 'للاسنان': 'dental', 'مزيل': 'remover', 'العرق': 'sweat',
    'رول': 'roll', 'اون': 'on', 'زيت': 'oil', 'ترمومتر': 'thermometer', 'قطن': 'cotton', 'شرائط': 'strips', 'حفاضات': 'diapers',
    'حفاظات': 'diapers', 'فوط': 'pads', 'صحية': 'sanitary', 'شفرات': 'razors', 'حلاقه': 'shaving', 'رغوة': 'foam',
    // descriptors
    'مسكن': 'pain reliever', 'وخافض': 'and fever reducer', 'خافض': 'fever reducer', 'للحرارة': 'for fever', 'حرارة': 'fever',
    'للصداع': 'for headache', 'الصداع': 'headache', 'للالم': 'for pain', 'للألم': 'for pain', 'مضاد': 'anti', 'للحساسية': 'for allergy',
    'للبرد': 'for colds', 'البرد': 'colds', 'نزلات': 'colds', 'للكحة': 'for cough', 'الكحة': 'cough', 'لعلاج': 'for treating',
    'علاج': 'treatment', 'للرجال': 'for men', 'للنساء': 'for women', 'للسيدات': 'for women', 'للاطفال': 'for kids',
    'للاطفال': 'for kids', 'للكبار': 'for adults', 'للبالغين': 'for adults', 'للرضع': 'for infants', 'والاطفال': 'and kids',
    'للشعر': 'for hair', 'الشعر': 'hair', 'للبشرة': 'for skin', 'البشرة': 'skin', 'للبشره': 'for skin', 'الدهنية': 'oily',
    'الجافة': 'dry', 'الحساسة': 'sensitive', 'مرطب': 'moisturizing', 'لترطيب': 'to moisturize', 'للقشرة': 'for dandruff',
    'القشرة': 'dandruff', 'والفطريات': 'and fungus', 'للحموضة': 'for acidity', 'الحموضة': 'acidity', 'المعدة': 'stomach',
    'القولون': 'colon', 'للقولون': 'for colon', 'بروبيوتيك': 'probiotic', 'الاسهال': 'diarrhea', 'للانف': 'for the nose',
    'الانف': 'nose', 'لاحتقان': 'for congestion', 'احتقان': 'congestion', 'موضعي': 'topical', 'مخدر': 'anesthetic',
    'للعظام': 'for bones', 'والعضلات': 'and muscles', 'العظام': 'bones', 'للتخسيس': 'for slimming', 'للوزن': 'for weight',
    'الشمس': 'sun', 'الحماية': 'protection', 'واقي': 'sunscreen', 'مكمل': 'supplement', 'غذائي': 'dietary', 'فيتامين': 'vitamin',
    'تساقط': 'hair loss', 'المتساقط': 'falling', 'التساقط': 'hair loss', 'ازالة': 'removal', 'لإزالة': 'to remove',
    'المكياج': 'makeup', 'للعناية': 'for care', 'بالبشرة': 'skin care', 'الاظافر': 'nails', 'الاستحمام': 'shower',
    'استحمام': 'shower', 'جوز': 'coconut', 'الهند': '', 'الصبار': 'aloe', 'بالصبار': 'with aloe', 'الفراولة': 'strawberry',
    'بالفراولة': 'strawberry', 'الفانيليا': 'vanilla', 'بالفانيليا': 'vanilla', 'العسل': 'honey', 'بنكهة': 'flavor',
    'برائحة': 'scent', 'التوت': 'berry', 'المسك': 'musk', 'ياسمين': 'jasmine', 'وياسمين': 'and jasmine', 'ازرق': 'blue',
    'الازرق': 'blue', 'كبير': 'large', 'صغير': 'small', 'فاتح': 'light', 'اسود': 'black', 'ماء': 'water', 'نقي': 'pure',
    'طبي': 'medical', 'لاصق': 'adhesive', 'ضاغط': 'compression', 'رباط': 'bandage', 'محلول': 'solution', 'ملح': 'salt',
    'بلاستر': 'plaster', 'حرير': 'silk', 'شريط': 'tape', 'نمبر': 'size', 'مقاس': 'size', 'عبوه': 'pack', 'جديد': 'new',
    'حديثي': 'newborn', 'الولادة': 'babies', 'والمناعة': 'and immunity', 'الذاكرة': 'memory', 'وتعزيز': 'and boosting',
    'للشعر': 'for hair', 'و': 'and', 'مع': 'with', 'من': 'from', 'في': 'in', 'علي': 'on', 'على': 'on',
    // brands
    'بانادول': 'Panadol', 'كولد': 'Cold', 'اند': '&', 'فلو': 'Flu', 'اكسترا': 'Extra', 'اونيتشوب': 'Onetab', 'كومتركس': 'Comtrex',
    'كومترك': 'Comtrex', 'دوليبران': 'Doliprane', 'باراسيتامول': 'Paracetamol', 'بارامول': 'Paramol', 'ابيمول': 'Apimol',
    'بروفين': 'Brufen', 'فولتارين': 'Voltaren', 'كتافلام': 'Cataflam', 'كتافاست': 'Catafast', 'فاستريل': 'Fastaren',
    'نيو': 'New', 'مووف': 'Move', 'نيفيا': 'NIVEA', 'ايفا': 'Eva', 'إيفا': 'Eva', 'ستارفيل': 'Starville', 'ستار': 'Star', 'فيل': 'Ville',
    'ليمتلس': 'Limitless', 'ليمنتلس': 'Limitless', 'تلفاست': 'Telfast', 'نازونيكس': 'Nasonex', 'نازاكورت': 'Nasacort',
    'ايريوس': 'Aerius', 'انتوبال': 'Antopral', 'لينكس': 'Linex', 'برونشيكم': 'Bronchicum', 'انتروجيرمينا': 'Enterogermina',
    'انتروجرمينا': 'Enterogermina', 'روتاهيلكس': 'Rotahelex', 'روتادايجست': 'Rotadigest', 'روتادايجيست': 'Rotadigest',
    'فياجرا': 'Viagra', 'نيزابكس': 'Nizapex', 'كونجستال': 'Congestal', 'اوتريفين': 'Otrivin', 'ألتراكين': 'Ultracaine',
    'التراكين': 'Ultracaine', 'جريبكسون': 'Gribexon', 'سنترم': 'Centrum', 'سليفار': 'Slivar', 'جاستين': 'Justin', 'جاستن': 'Justin',
    'بلو': 'Blue', 'سيلنجينا': 'Selengena', 'سيلينجينا': 'Selengena', 'لوريال': "L'Oréal", 'الفيف': 'Elvive', 'إلفيف': 'Elvive',
    'ديرماكتيف': 'Dermactive', 'بيبانثين': 'Bepanthen', 'سنسوداين': 'Sensodyne', 'افوفا': 'Avova', 'اوميجا': 'Omega',
    'فيتاسيد': 'Vitacid', 'فيدروب': 'Vidrop', 'فيروجلوبين': 'Feroglobin', 'كتوزنك': 'Octozinc', 'اوستيوكير': 'Osteocare',
    'برفكتيل': 'Perfectil', 'جنكو': 'Ginkgo', 'اكتي': 'Acti', 'كولا': 'Colla', 'ادفانس': 'Advance', 'ميلجا': 'Milga',
    'ابيلبفاي': 'Abilify', 'اسيكلوفير': 'Acyclovir', 'فلاجيل': 'Flagyl', 'اتينال': 'Ethinal', 'اوكاربون': 'Okarbon',
    'سيميثيكون': 'Simethicone', 'انبول': 'Enbol', 'سيلك': 'Silk', 'جونسون': "Johnson's", 'بامبرز': 'Pampers', 'مولفيكس': 'Molfix',
    'هابينيس': 'Happiness', 'سوبر': 'Super', 'كيدز': 'Kids', 'بيبي': 'Baby', 'اولويز': 'Always', 'أولويز': 'Always',
    'كير': 'Care', 'فري': 'Free', 'جيليت': 'Gillette', 'فينوس': 'Venus', 'تامباكس': 'Tampax', 'كولاجرا': 'Collagra',
    'ميكب': 'Makeup', 'انشور': 'Ensure', 'جى.دو': 'G.Do', 'رو': 'Ro', 'افريكان': 'African', 'كلاري': 'Clary', 'سيروبايب': 'Serobipe',
    'فيشي': 'Vichy', 'ديركوس': 'Dercos', 'امينيكسيل': 'Aminexil', 'غارنييه': 'Garnier', 'ميسيلار': 'Micellar', 'اكيو': 'Accu',
    'تشيك': 'Chek', 'اكتيف': 'Active', 'ساني': 'Sunny', 'اسيل': 'Asil', 'ايزابيلا': 'Isabella', 'إيزابيلا': 'Isabella',
    'دراكون': 'Dragon', 'موود': 'Mood', 'مود': 'Mood', 'انفينيتي': 'Infinity', 'سنترم': 'Centrum', 'مالتي': 'Multi',
    'انرجي': 'Energy', 'إنرجي': 'Energy', 'سياليس': 'Cialis', 'نوفالجين': 'Novalgin', 'باي': 'Bay', 'الكوفان': 'Alcovan'
  };

  var DICT = {}, WORDS = {};
  Object.keys(DICT_RAW).forEach(function (k) { DICT[norm(k)] = DICT_RAW[k]; });
  Object.keys(WORDS_RAW).forEach(function (k) { WORDS[norm(k)] = WORDS_RAW[k]; });

  function digits(s) { return s.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }

  function gloss(s) {
    s = digits(s).replace(/(\d)([\u0600-\u06FF])/g, '$1 $2').replace(/([\u0600-\u06FF])(\d)/g, '$1 $2');
    return s.replace(/[\u0600-\u06FF]+/g, function (w) {
      var t = WORDS[norm(w)];
      return t === undefined ? w : t;
    }).replace(/\s{2,}/g, ' ');
  }

  function tr(s) {
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
    if (!AR.test(core)) return s;
    var hit = DICT[norm(core)];
    return lead + (hit !== undefined ? hit : gloss(core)) + trail;
  }

  /* ---------- State ---------- */
  var lang = 'ar';
  try { lang = localStorage.getItem('lang') || 'ar'; } catch (e) {}
  var textOrig = new WeakMap(), textWritten = new WeakMap(), attrOrig = new WeakMap();
  var ATTRS = ['placeholder', 'title', 'alt', 'aria-label'];
  var busy = false, observer = null, docTitleAr = document.title;

  function skip(n) {
    var p = n.parentNode;
    return !p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.nodeName) || (p.closest && p.closest('[data-i18n-skip]'));
  }

  function doText(n) {
    if (skip(n)) return;
    var cur = n.nodeValue;
    if (textWritten.get(n) === cur) return;           // already our translation
    if (!AR.test(cur)) return;
    textOrig.set(n, cur);
    var out = tr(cur);
    textWritten.set(n, out);
    n.nodeValue = out;
  }

  function doAttrs(el) {
    if (!el.getAttribute || (el.closest && el.closest('[data-i18n-skip]'))) return;
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a);
      if (!v) return;
      var rec = attrOrig.get(el) || {};
      if (rec[a] && rec[a].w === v) return;
      if (!AR.test(v)) return;
      var out = tr(v);
      rec[a] = { o: v, w: out };
      attrOrig.set(el, rec);
      el.setAttribute(a, out);
    });
  }

  function translateTree(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(doText);
    if (root.nodeType === 1) doAttrs(root);
    var els = (root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[alt],[aria-label]') : []);
    for (var i = 0; i < els.length; i++) doAttrs(els[i]);
  }

  function restoreAll() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      if (textWritten.has(t) && textWritten.get(t) === t.nodeValue) t.nodeValue = textOrig.get(t);
      textWritten.delete(t);
    });
    document.querySelectorAll('[placeholder],[title],[alt],[aria-label]').forEach(function (el) {
      var rec = attrOrig.get(el); if (!rec) return;
      Object.keys(rec).forEach(function (a) { if (el.getAttribute(a) === rec[a].w) el.setAttribute(a, rec[a].o); });
      attrOrig.delete(el);
    });
  }

  function chrome() {
    var en = lang === 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = en ? 'ltr' : 'rtl';
    document.title = en ? 'CARE PLUS' : docTitleAr;
    var b = document.getElementById('langBtn');
    if (b) b.textContent = en ? 'العربية' : 'English';
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(function (muts) {
      if (busy || lang !== 'en') return;
      busy = true;
      muts.forEach(function (m) {
        if (m.type === 'childList') m.addedNodes.forEach(translateTree);
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      });
      busy = false;
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function apply() {
    busy = true;
    chrome();
    if (lang === 'en') { translateTree(document.body); startObserver(); } else { restoreAll(); }
    busy = false;
    document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: lang } }));
  }

  window.setLanguage = function (l) {
    lang = l === 'en' ? 'en' : 'ar';
    try { localStorage.setItem('lang', lang); } catch (e) {}
    apply();
  };
  window.toggleLanguage = function () { window.setLanguage(lang === 'en' ? 'ar' : 'en'); };
  window.getLanguage = function () { return lang; };

  // Dev helper: list Arabic text that is still untranslated (run in English mode).
  window.i18nMissing = function () {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, seen = {};
    while ((n = w.nextNode())) { var v = n.nodeValue.trim(); if (AR.test(v) && !skip(n)) seen[v] = 1; }
    var out = Object.keys(seen); console.log(out.length + ' untranslated strings'); console.table(out); return out;
  };

  function init() { chrome(); if (lang === 'en') apply(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();