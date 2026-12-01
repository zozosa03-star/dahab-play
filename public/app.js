const root = document.querySelector("#apps");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const categories = document.querySelector("#categories");
const year = document.querySelector("#year");
let activeCategory = "تواصل";
const categoryTitle = document.querySelector("#current-category-title");
const categoryLabels = {"تواصل":"التواصل","ألعاب":"الألعاب","أدوات":"الأدوات","تعليم":"التعليم","تعديل":"التعديل","ترفيه":"الترفيه","كتب":"الكتب","تسوق":"التسوق","خدمات":"الخدمات","سفر":"السفر","رياضة":"الرياضة"};
function syncCategoryUI() {
  if (categoryTitle) categoryTitle.textContent = "تطبيقات " + (categoryLabels[activeCategory] || activeCategory);
  categories?.querySelectorAll("button[data-category]").forEach(button => {
    const selected = button.dataset.category === activeCategory;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

if (year) year.textContent = new Date().getFullYear();

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

async function loadApps() {
  syncCategoryUI();
  try {
    const params = new URLSearchParams();
    const q = searchInput?.value.trim() || "";
    if (q) params.set("q", q);
    if (activeCategory) params.set("category", activeCategory);
    let apps = [];
    try {
      const response = await fetch("/api/apps?" + params.toString());
      if (response.ok) {
        const data = await response.json();
        apps = Array.isArray(data.apps) ? data.apps : [];
      }
    } catch {
      // Keep the built-in catalog visible even when the database/API is offline.
    }
    const socialApps = [
      { name: "فيسبوك", category: "تواصل", description: "تواصل مع الأصدقاء والعائلة وشارك المنشورات.", version: "رسمي", icon_url: "https://www.facebook.com/images/fb_icon_325x325.png" },
      { name: "تلغرام", category: "تواصل", description: "مراسلة سريعة ومكالمات ومجموعات وقنوات.", version: "رسمي - APK مباشر", icon_url: "https://telegram.org/img/t_logo.png" },
      { name: "واتساب", category: "تواصل", description: "مراسلة ومكالمات صوتية ومرئية.", version: "رسمي", icon_url: "https://www.whatsapp.com/favicon.ico" },
      { name: "ببجي موبايل", category: "ألعاب", description: "لعبة باتل رويال متعددة اللاعبين من Level Infinite.", version: "رسمي", icon_url: "https://www.pubgmobile.com/common/images/icon_logo.jpg" },
      { name: "Amazon Kindle", category: "أدوات", description: "قراءة الكتب الإلكترونية.", version: "رابط المتجر" },
      { name: "Duolingo", category: "تعليم", description: "تعلم اللغات عبر دروس قصيرة.", version: "رابط المتجر" },
      { name: "Photomath", category: "تعليم", description: "المساعدة في فهم وحل مسائل الرياضيات.", version: "رابط المتجر" },
      { name: "Khan Academy", category: "تعليم", description: "دروس تعليمية مجانية في مواد متعددة.", version: "رابط المتجر" },
      { name: "ماسنجر", category: "تواصل", description: "مراسلة الأصدقاء وإجراء المكالمات.", version: "رسمي" },
      { name: "إنستغرام", category: "تواصل", description: "مشاركة الصور والفيديوهات والقصص.", version: "رسمي" },
      { name: "سناب شات", category: "تواصل", description: "مشاركة اللحظات والقصص والتواصل.", version: "رسمي" },
      { name: "تيك توك", category: "تواصل", description: "مشاهدة وإنشاء مقاطع فيديو قصيرة.", version: "رسمي" },
      { name: "ديسكورد", category: "تواصل", description: "محادثات صوتية ونصية ومجتمعات.", version: "رسمي" },
      { name: "إكس", category: "تواصل", description: "متابعة الأخبار والمنشورات والمحادثات.", version: "رسمي" },
      { name: "فري فاير", category: "ألعاب", description: "لعبة باتل رويال من Garena.", version: "رسمي" },
      { name: "كلاش أوف كلانس", category: "ألعاب", description: "ابنِ قريتك ودرّب جيشك وخض المعارك.", version: "رسمي" },
      { name: "كلاش رويال", category: "ألعاب", description: "معارك استراتيجية سريعة بالبطاقات.", version: "رسمي" },
      { name: "روبلوكس", category: "ألعاب", description: "العب تجارب متنوعة واصنع عوالمك.", version: "رسمي" },
      { name: "كول أوف ديوتي موبايل", category: "ألعاب", description: "لعبة تصويب ومنافسات متعددة اللاعبين.", version: "رسمي" },
      { name: "صب واي سيرفرز", category: "ألعاب", description: "اركض وتجاوز العقبات في لعبة لا نهائية.", version: "رسمي" },
      { name: "كاندي كراش", category: "ألعاب", description: "لعبة ألغاز ومطابقة الحلوى.", version: "رسمي" },
      { name: "إي فوتبول", category: "ألعاب", description: "كرة قدم ومباريات تنافسية على الهاتف.", version: "رسمي" },
      { name: "كروم", category: "أدوات", description: "متصفح إنترنت من Google.", version: "رسمي" },
      { name: "خرائط Google", category: "أدوات", description: "خرائط وملاحة والبحث عن الأماكن.", version: "رسمي" },
      { name: "جيميل", category: "أدوات", description: "إدارة البريد الإلكتروني.", version: "رسمي" },
      { name: "Google Drive", category: "أدوات", description: "حفظ الملفات ومزامنتها ومشاركتها.", version: "رسمي" },
      { name: "VLC", category: "أدوات", description: "مشغل فيديو وصوت لمجموعة واسعة من الصيغ.", version: "رسمي" },
      { name: "Files من Google", category: "أدوات", description: "إدارة الملفات وتنظيف مساحة الهاتف.", version: "رسمي" },
      { name: "Adobe Acrobat Reader", category: "أدوات", description: "قراءة ملفات PDF والتعليق عليها.", version: "رسمي" },
      { name: "ChatGPT", category: "أدوات", description: "مساعد ذكي للكتابة والتعلّم والأفكار.", version: "رسمي" },
      { name: "زووم", category: "أدوات", description: "اجتماعات ومكالمات فيديو.", version: "رسمي" },
      { name: "كانفا", category: "أدوات", description: "تصميم منشورات وعروض وصور بسهولة.", version: "رسمي" },
      { name: "كاب كت", category: "أدوات", description: "تحرير الفيديو وإضافة المؤثرات.", version: "رسمي" },
      { name: "إنشوت", category: "أدوات", description: "تعديل الفيديو والصور للهاتف.", version: "رسمي" },
      { name: "سنابسيد", category: "أدوات", description: "تحرير الصور وضبط الألوان والتفاصيل.", version: "رسمي" },
      { name: "لايت روم", category: "أدوات", description: "تحرير الصور والألوان باحترافية.", version: "رسمي" },
      { name: "بيكس آرت", category: "أدوات", description: "تعديل الصور وتصميم الملصقات والكولاج.", version: "رسمي" },
      { name: "كين ماستر", category: "أدوات", description: "مونتاج فيديو بطبقات وأدوات تحرير.", version: "رسمي" },
      { name: "فيسبوك لايت", category: "تواصل", description: "نسخة أخف من فيسبوك للأجهزة والاتصالات المحدودة.", version: "رابط المتجر" },
      { name: "واتساب للأعمال", category: "تواصل", description: "أدوات مراسلة وملف تجاري للأعمال الصغيرة.", version: "رابط المتجر" },
      { name: "Truecaller", category: "أدوات", description: "معرفة المتصل وحظر المكالمات المزعجة.", version: "رابط المتجر" },
      { name: "Google Gemini", category: "أدوات", description: "مساعد Google للبحث والكتابة والأفكار.", version: "رابط المتجر" },
      { name: "Wattpad", category: "كتب", description: "قراءة وكتابة القصص والروايات.", version: "رابط المتجر" },
      { name: "Audible", category: "كتب", description: "الكتب الصوتية والبودكاست.", version: "رابط المتجر" },
      { name: "Amazon Shopping", category: "تسوق", description: "تصفح المنتجات والتسوق من Amazon.", version: "رابط المتجر" },
      { name: "eBay", category: "تسوق", description: "شراء وبيع المنتجات عبر الإنترنت.", version: "رابط المتجر" },
      { name: "AliExpress", category: "تسوق", description: "تسوق المنتجات من متاجر متعددة.", version: "رابط المتجر" },
      { name: "Temu", category: "تسوق", description: "تسوق منتجات متنوعة عبر التطبيق.", version: "رابط المتجر" },
      { name: "Uber", category: "خدمات", description: "طلب رحلات ومتابعة السائق.", version: "رابط المتجر" },
      { name: "Uber Eats", category: "خدمات", description: "طلب الطعام والتوصيل.", version: "رابط المتجر" },
      { name: "Booking.com", category: "سفر", description: "البحث عن الفنادق وأماكن الإقامة.", version: "رابط المتجر" },
      { name: "Airbnb", category: "سفر", description: "البحث عن أماكن إقامة وتجارب سفر.", version: "رابط المتجر" },
      { name: "Google Translate", category: "تعليم", description: "ترجمة النصوص والصوت والصور.", version: "رابط المتجر" },
      { name: "Coursera", category: "تعليم", description: "دورات تعليمية عبر الإنترنت.", version: "رابط المتجر" },
      { name: "Udemy", category: "تعليم", description: "دورات ومهارات تعليمية متنوعة.", version: "رابط المتجر" },
      { name: "Quizlet", category: "تعليم", description: "بطاقات تعليمية واختبارات للمذاكرة.", version: "رابط المتجر" },
      { name: "Busuu", category: "تعليم", description: "تعلم اللغات والتدرب عليها.", version: "رابط المتجر" },
      { name: "Memrise", category: "تعليم", description: "تعلم اللغات والمفردات.", version: "رابط المتجر" },
      { name: "Duolingo ABC", category: "تعليم", description: "تعلم القراءة للأطفال.", version: "رابط المتجر" },
      { name: "Trello", category: "أدوات", description: "تنظيم المهام والمشاريع.", version: "رابط المتجر" },
      { name: "Notion", category: "أدوات", description: "ملاحظات وقواعد بيانات وتنظيم العمل.", version: "رابط المتجر" },
      { name: "Evernote", category: "أدوات", description: "تدوين الملاحظات وتنظيمها.", version: "رابط المتجر" },
      { name: "Todoist", category: "أدوات", description: "إدارة المهام والتذكيرات.", version: "رابط المتجر" },
      { name: "Dropbox", category: "أدوات", description: "تخزين الملفات ومشاركتها سحابياً.", version: "رابط المتجر" },
      { name: "MEGA", category: "أدوات", description: "تخزين الملفات ومزامنتها سحابياً.", version: "رابط المتجر" },
      { name: "Proton Mail", category: "أدوات", description: "بريد إلكتروني يركز على الخصوصية.", version: "رابط المتجر" },
      { name: "Windy", category: "أدوات", description: "خرائط الطقس وتوقعات الرياح.", version: "رابط المتجر" },
      { name: "Strava", category: "رياضة", description: "تتبع الجري وركوب الدراجة والنشاط.", version: "رابط المتجر" }
,
      { name: "Spotify", category: "ترفيه", description: "الاستماع إلى الموسيقى والبودكاست.", version: "رابط المتجر" },
      { name: "SoundCloud", category: "ترفيه", description: "اكتشاف الموسيقى والاستماع إلى المقاطع الصوتية.", version: "رابط المتجر" },
      { name: "Shazam", category: "ترفيه", description: "التعرف على الأغاني التي تسمعها.", version: "رابط المتجر" },
      { name: "Anghami", category: "ترفيه", description: "موسيقى عربية وعالمية وقوائم تشغيل.", version: "رابط المتجر" },
      { name: "YouTube", category: "ترفيه", description: "مشاهدة الفيديوهات والقنوات.", version: "رابط المتجر" },
      { name: "YouTube Music", category: "ترفيه", description: "الاستماع إلى الموسيقى والأغاني.", version: "رابط المتجر" },
      { name: "Netflix", category: "ترفيه", description: "مشاهدة الأفلام والمسلسلات عبر الاشتراك.", version: "رابط المتجر" },
      { name: "Disney+", category: "ترفيه", description: "مشاهدة أفلام ومسلسلات Disney.", version: "رابط المتجر" },
      { name: "Twitch", category: "ترفيه", description: "مشاهدة البث المباشر للألعاب والمحتوى.", version: "رابط المتجر" },
      { name: "Pinterest", category: "تواصل", description: "اكتشاف الأفكار والصور وحفظها.", version: "رابط المتجر" },
      { name: "Reddit", category: "تواصل", description: "مجتمعات ونقاشات حول اهتمامات متنوعة.", version: "رابط المتجر" },
      { name: "LinkedIn", category: "تواصل", description: "التواصل المهني والبحث عن فرص العمل.", version: "رابط المتجر" },
      { name: "Skype", category: "تواصل", description: "مكالمات صوتية ومرئية ومراسلة.", version: "رابط المتجر" },
      { name: "Signal", category: "تواصل", description: "مراسلة ومكالمات مع تركيز على الخصوصية.", version: "رابط المتجر" },
      { name: "Viber", category: "تواصل", description: "مراسلة ومكالمات صوتية ومرئية.", version: "رابط المتجر" },
      { name: "LINE", category: "تواصل", description: "مراسلة ومكالمات ومشاركة الملصقات.", version: "رابط المتجر" },
      { name: "WeChat", category: "تواصل", description: "مراسلة ومكالمات وخدمات متنوعة.", version: "رابط المتجر" },
      { name: "imo", category: "تواصل", description: "مكالمات فيديو ومراسلة.", version: "رابط المتجر" },
      { name: "Telegram X", category: "تواصل", description: "عميل بديل لتلغرام.", version: "رابط المتجر" },
      { name: "Microsoft Teams", category: "أدوات", description: "اجتماعات ومحادثات وتعاون للعمل.", version: "رابط المتجر" },
      { name: "Microsoft Outlook", category: "أدوات", description: "إدارة البريد والتقويم.", version: "رابط المتجر" },
      { name: "Microsoft Word", category: "أدوات", description: "إنشاء وتحرير المستندات.", version: "رابط المتجر" },
      { name: "Microsoft Excel", category: "أدوات", description: "إنشاء الجداول وتحليل البيانات.", version: "رابط المتجر" },
      { name: "Microsoft PowerPoint", category: "أدوات", description: "إنشاء العروض التقديمية.", version: "رابط المتجر" },
      { name: "Google Meet", category: "أدوات", description: "مكالمات واجتماعات فيديو.", version: "رابط المتجر" },
      { name: "Google Keep", category: "أدوات", description: "ملاحظات وقوائم وتذكيرات.", version: "رابط المتجر" },
      { name: "Google Photos", category: "أدوات", description: "نسخ الصور احتياطياً وتنظيمها.", version: "رابط المتجر" },
      { name: "Google Home", category: "أدوات", description: "إدارة أجهزة المنزل الذكي المتوافقة.", version: "رابط المتجر" },
      { name: "Bitwarden", category: "أدوات", description: "إدارة كلمات المرور بشكل آمن.", version: "رابط المتجر" },
      { name: "1Password", category: "أدوات", description: "حفظ كلمات المرور والبيانات الحساسة.", version: "رابط المتجر" },
      { name: "Asphalt 9", category: "ألعاب", description: "سباقات سيارات ومنافسات على مسارات متنوعة.", version: "رابط المتجر" },
      { name: "Mobile Legends", category: "ألعاب", description: "لعبة معارك جماعية بين الفرق.", version: "رابط المتجر" },
      { name: "Brawl Stars", category: "ألعاب", description: "معارك سريعة ضمن فرق وشخصيات متعددة.", version: "رابط المتجر" },
      { name: "Among Us", category: "ألعاب", description: "لعبة جماعية لاكتشاف المحتال بين أفراد الطاقم.", version: "رابط المتجر" },
      { name: "Minecraft", category: "ألعاب", description: "استكشاف وبناء عوالم مكعبة.", version: "رابط المتجر" },
      { name: "Stumble Guys", category: "ألعاب", description: "تحديات جماعية وعقبات ممتعة.", version: "رابط المتجر" },
      { name: "Hill Climb Racing", category: "ألعاب", description: "قيادة مركبات وتجاوز تضاريس صعبة.", version: "رابط المتجر" },
      { name: "Plants vs Zombies 2", category: "ألعاب", description: "دافع عن الحديقة في لعبة استراتيجية.", version: "رابط المتجر" },
      { name: "Angry Birds 2", category: "ألعاب", description: "ألغاز وتصويب الطيور لهزيمة الخنازير.", version: "رابط المتجر" },
      { name: "8 Ball Pool", category: "ألعاب", description: "لعبة بلياردو أونلاين.", version: "رابط المتجر" },
      { name: "Chess.com", category: "ألعاب", description: "لعب الشطرنج والتدرب وحل المسائل.", version: "رابط المتجر" },
      { name: "Ludo King", category: "ألعاب", description: "لعبة لودو مع الأصدقاء والعائلة.", version: "رابط المتجر" },
      { name: "Temple Run 2", category: "ألعاب", description: "اركض وتفادَ العقبات في مغامرة لا نهائية.", version: "رابط المتجر" },
      { name: "Plants vs Zombies", category: "ألعاب", description: "لعبة دفاع كلاسيكية ضد موجات الزومبي.", version: "رابط المتجر" },
      { name: "Real Racing 3", category: "ألعاب", description: "سباقات سيارات وتجارب قيادة.", version: "رابط المتجر" },
      { name: "eFootball Champion Squads", category: "ألعاب", description: "إدارة فريق كرة قدم ومنافسات.", version: "رابط المتجر" },
      { name: "Duet Cats", category: "ألعاب", description: "لعبة إيقاع وموسيقى بشخصيات قطط.", version: "رابط المتجر" },
      { name: "Geometry Dash Lite", category: "ألعاب", description: "تحديات منصات بإيقاع موسيقي.", version: "رابط المتجر" },
      { name: "Vector", category: "ألعاب", description: "لعبة باركور وحركة ومطاردات.", version: "رابط المتجر" },
      { name: "Shadow Fight 2", category: "ألعاب", description: "قتال ومغامرات بأسلوب الظلال.", version: "رابط المتجر" },
      { name: "My Talking Tom", category: "ألعاب", description: "اعتنِ بالقط توم والعب معه.", version: "رابط المتجر" },
      { name: "Pou", category: "ألعاب", description: "اعتنِ بحيوانك الأليف الافتراضي.", version: "رابط المتجر" },
      { name: "Gardenscapes", category: "ألعاب", description: "ألغاز ومطابقة لتجديد الحديقة.", version: "رابط المتجر" },
      { name: "Homescapes", category: "ألعاب", description: "ألغاز ومطابقة لتجديد المنزل.", version: "رابط المتجر" },
      { name: "Royal Match", category: "ألعاب", description: "ألغاز مطابقة ومراحل متنوعة.", version: "رابط المتجر" },
      { name: "Whiteout Survival", category: "ألعاب", description: "استراتيجية وبقاء في عالم جليدي.", version: "رابط المتجر" },
      { name: "Rise of Kingdoms", category: "ألعاب", description: "بناء حضارة وقيادة الجيوش.", version: "رابط المتجر" },
      { name: "Lords Mobile", category: "ألعاب", description: "استراتيجية وبناء ممالك ومعارك.", version: "رابط المتجر" },
      { name: "State of Survival", category: "ألعاب", description: "بقاء واستراتيجية في عالم الزومبي.", version: "رابط المتجر" },
      { name: "Plants vs Zombies Heroes", category: "ألعاب", description: "مواجهات بطاقات بشخصيات النباتات والزومبي.", version: "رابط المتجر" },
      { name: "Asphalt 8", category: "ألعاب", description: "سباقات سيارات ومراحل متنوعة.", version: "رابط المتجر" },
      { name: "Hill Climb Racing 2", category: "ألعاب", description: "سباقات ومركبات وتحديات فيزياء.", version: "رابط المتجر" },
      { name: "Dead Trigger 2", category: "ألعاب", description: "لعبة تصويب وبقاء ضد الزومبي.", version: "رابط المتجر" },
      { name: "Into the Dead 2", category: "ألعاب", description: "مغامرة وبقاء في عالم مليء بالزومبي.", version: "رابط المتجر" },
      { name: "Sniper 3D", category: "ألعاب", description: "مهام تصويب وقنص متنوعة.", version: "رابط المتجر" },
      { name: "Traffic Rider", category: "ألعاب", description: "قيادة دراجات نارية وسط حركة المرور.", version: "رابط المتجر" },
      { name: "CSR Racing 2", category: "ألعاب", description: "سباقات سيارات وتخصيص المركبات.", version: "رابط المتجر" },
      { name: "Need for Speed No Limits", category: "ألعاب", description: "سباقات شوارع وتحديات سيارات.", version: "رابط المتجر" },
      { name: "Shadow Fight 3", category: "ألعاب", description: "قتال ومبارزات بحركات قتالية.", version: "رابط المتجر" },
      { name: "Mortal Kombat", category: "ألعاب", description: "قتال ومواجهات بشخصيات متعددة.", version: "رابط المتجر" },
      { name: "EA SPORTS FC Mobile", category: "ألعاب", description: "كرة قدم وأندية ولاعبون ومباريات.", version: "رابط المتجر" },
      { name: "Dream League Soccer", category: "ألعاب", description: "إدارة فريق كرة قدم وخوض المباريات.", version: "رابط المتجر" },
      { name: "Score! Hero", category: "ألعاب", description: "مراحل كرة قدم تعتمد على صناعة اللعب.", version: "رابط المتجر" },
      { name: "Township", category: "ألعاب", description: "بناء مدينة ومزرعة وإدارة الموارد.", version: "رابط المتجر" },
      { name: "Boom Beach", category: "ألعاب", description: "استراتيجية ومعارك على الجزر.", version: "رابط المتجر" },
      { name: "Hay Day", category: "ألعاب", description: "إدارة مزرعة وزراعة وتجارة.", version: "رابط المتجر" },
      { name: "SimCity BuildIt", category: "ألعاب", description: "بناء مدينة وإدارة مرافقها.", version: "رابط المتجر" },
      { name: "Crossy Road", category: "ألعاب", description: "لعبة أركيد لعبور الطرق والعقبات.", version: "رابط المتجر" },
      { name: "ZArchiver", category: "أدوات", description: "ضغط الملفات وفك الأرشيفات.", version: "رابط المتجر" },
      { name: "RAR", category: "أدوات", description: "إنشاء وفك ملفات RAR وZIP.", version: "رابط المتجر" },
      { name: "AIDA64", category: "أدوات", description: "عرض معلومات ومواصفات الجهاز.", version: "رابط المتجر" },
      { name: "CPU-Z", category: "أدوات", description: "عرض معلومات المعالج ومكونات الهاتف.", version: "رابط المتجر" },
      { name: "Termux", category: "أدوات", description: "بيئة طرفية وأدوات سطر أوامر للأندرويد.", version: "رابط المتجر" },
      { name: "AnyDesk", category: "أدوات", description: "الوصول والتحكم عن بعد بالأجهزة.", version: "رابط المتجر" },
      { name: "TeamViewer Remote Control", category: "أدوات", description: "الدعم والتحكم عن بعد.", version: "رابط المتجر" },
      { name: "Firefox", category: "أدوات", description: "متصفح إنترنت من Mozilla.", version: "رابط المتجر" },
      { name: "Opera Browser", category: "أدوات", description: "متصفح ويب مع أدوات توفير البيانات.", version: "رابط المتجر" },
      { name: "Brave Browser", category: "أدوات", description: "متصفح يركز على الخصوصية وحجب المتتبعات.", version: "رابط المتجر" },
      { name: "Google Earth", category: "أدوات", description: "استكشاف الكرة الأرضية والصور الجغرافية.", version: "رابط المتجر" },
      { name: "Waze", category: "أدوات", description: "خرائط وملاحة ومعلومات حركة المرور.", version: "رابط المتجر" },
      { name: "YouTube Kids", category: "تعليم", description: "محتوى فيديو مخصص للأطفال مع أدوات للوالدين.", version: "رابط المتجر" },
      { name: "Google Wallet", category: "أدوات", description: "حفظ بطاقات الدفع والتذاكر والبطاقات المتوافقة.", version: "رابط المتجر" },
      { name: "Google One", category: "أدوات", description: "إدارة مساحة التخزين والنسخ الاحتياطي.", version: "رابط المتجر" },
      { name: "Google Authenticator", category: "أدوات", description: "إنشاء رموز تحقق بخطوتين.", version: "رابط المتجر" },
      { name: "Microsoft OneDrive", category: "أدوات", description: "تخزين الملفات والصور سحابياً.", version: "رابط المتجر" },
      { name: "Microsoft OneNote", category: "أدوات", description: "تدوين الملاحظات وتنظيمها.", version: "رابط المتجر" },
      { name: "Samsung Internet", category: "أدوات", description: "متصفح ويب لأجهزة أندرويد.", version: "رابط المتجر" },
      { name: "DuckDuckGo Browser", category: "أدوات", description: "متصفح يركز على الخصوصية.", version: "رابط المتجر" },
      { name: "CCleaner", category: "أدوات", description: "أدوات تنظيف وإدارة مساحة الجهاز.", version: "رابط المتجر" },
      { name: "MiXplorer Silver", category: "أدوات", description: "مدير ملفات متقدم.", version: "رابط المتجر" },
      { name: "Google Calendar", category: "أدوات", description: "تنظيم المواعيد والتذكيرات.", version: "رابط المتجر" },
      { name: "Microsoft To Do", category: "أدوات", description: "قوائم المهام والتخطيط اليومي.", version: "رابط المتجر" },
      { name: "CamScanner", category: "أدوات", description: "مسح المستندات وتحويلها إلى PDF.", version: "رابط المتجر" },
      { name: "XRecorder", category: "أدوات", description: "تسجيل شاشة الهاتف.", version: "رابط المتجر" },
      { name: "AZ Screen Recorder", category: "أدوات", description: "تسجيل الشاشة والتقاط الفيديو.", version: "رابط المتجر" },
      { name: "Remini", category: "تعديل", description: "تحسين الصور ورفع وضوحها.", version: "رابط المتجر" },
      { name: "Picsart Animator", category: "تعديل", description: "إنشاء رسوم متحركة ومقاطع قصيرة.", version: "رابط المتجر" },
      { name: "ibis Paint X", category: "تعديل", description: "الرسم الرقمي والتلوين.", version: "رابط المتجر" },
      { name: "Sketchbook", category: "تعديل", description: "الرسم والتخطيط الرقمي.", version: "رابط المتجر" },
      { name: "Background Eraser", category: "تعديل", description: "إزالة خلفيات الصور.", version: "رابط المتجر" },
      { name: "Krita", category: "تعديل", description: "الرسم الرقمي بأدوات احترافية.", version: "رابط المتجر" },
      { name: "Google Classroom", category: "تعليم", description: "إدارة الصفوف والواجبات التعليمية.", version: "رابط المتجر" },
      { name: "Google Arts & Culture", category: "تعليم", description: "استكشاف الفنون والثقافة والمتاحف.", version: "رابط المتجر" },
      { name: "SoloLearn", category: "تعليم", description: "تعلم البرمجة بلغات متعددة.", version: "رابط المتجر" },
      { name: "Mimo", category: "تعليم", description: "تعلم البرمجة عبر دروس قصيرة.", version: "رابط المتجر" },
      { name: "Brilliant", category: "تعليم", description: "تعلم الرياضيات والعلوم وحل المسائل.", version: "رابط المتجر" },
      { name: "Star Walk 2", category: "تعليم", description: "استكشاف النجوم والكواكب والسماء.", version: "رابط المتجر" },
      { name: "NASA", category: "تعليم", description: "أخبار وصور ومعلومات الفضاء.", version: "رابط المتجر" },
      { name: "TED", category: "تعليم", description: "مشاهدة المحاضرات والأفكار الملهمة.", version: "رابط المتجر" },
      { name: "Crunchyroll", category: "ترفيه", description: "مشاهدة الأنمي عبر التطبيق.", version: "رابط المتجر" },
      { name: "Plex", category: "ترفيه", description: "تنظيم وتشغيل الوسائط ومشاهدة المحتوى.", version: "رابط المتجر" },
      { name: "Viki", category: "ترفيه", description: "مشاهدة الدراما والبرامج الآسيوية.", version: "رابط المتجر" },
      { name: "MX Player", category: "ترفيه", description: "مشغل فيديو ووسائط.", version: "رابط المتجر" },
      { name: "Jumia", category: "تسوق", description: "تصفح المنتجات والتسوق الإلكتروني.", version: "رابط المتجر" },
      { name: "IKEA", category: "تسوق", description: "تصفح الأثاث ومنتجات المنزل.", version: "رابط المتجر" },
      { name: "Nike", category: "تسوق", description: "تصفح منتجات Nike والتسوق.", version: "رابط المتجر" },
      { name: "adidas", category: "تسوق", description: "تصفح منتجات adidas والتسوق.", version: "رابط المتجر" },
      { name: "Komoot", category: "رياضة", description: "تخطيط مسارات المشي وركوب الدراجات.", version: "رابط المتجر" },
      { name: "Nike Run Club", category: "رياضة", description: "تتبع الجري والتدريب.", version: "رابط المتجر" },
      { name: "Fitbit", category: "رياضة", description: "متابعة النشاط واللياقة مع الأجهزة المتوافقة.", version: "رابط المتجر" },
      { name: "Strava Routes", category: "رياضة", description: "اكتشاف مسارات النشاط الرياضي عبر Strava.", version: "رابط المتجر" },
      { name: "NewPipe", category: "ترفيه", description: "مشغل مفتوح المصدر لمشاهدة محتوى YouTube مع خيارات خصوصية وتحكم إضافية.", version: "من F-Droid" },
      { name: "LibreTube", category: "ترفيه", description: "واجهة مفتوحة المصدر لمشاهدة YouTube مع تركيز على الخصوصية.", version: "من F-Droid" },
      { name: "SimpleX Chat", category: "تواصل", description: "مراسلة خاصة لا تعتمد على معرّف مستخدم ثابت أو رقم هاتف.", version: "من F-Droid" },
      { name: "Briar", category: "تواصل", description: "مراسلة خاصة يمكنها المزامنة عبر Bluetooth أو Wi-Fi عند انقطاع الإنترنت.", version: "من F-Droid" },
      { name: "Aegis", category: "أدوات", description: "مدير رموز المصادقة الثنائية مع نسخ احتياطية مشفرة.", version: "من F-Droid" },
      { name: "Organic Maps", category: "أدوات", description: "خرائط وملاحة GPS تعمل دون اتصال بعد تنزيل الخرائط.", version: "من F-Droid" },
      { name: "LocalSend", category: "أدوات", description: "إرسال الملفات بين الأجهزة على الشبكة المحلية دون خادم خارجي.", version: "من F-Droid" },
      { name: "KOReader", category: "كتب", description: "قارئ كتب إلكترونية وملفات PDF يدعم إعدادات قراءة متقدمة.", version: "من F-Droid" },
      { name: "AntennaPod", category: "ترفيه", description: "مدير بودكاست مفتوح المصدر لتنظيم الحلقات والاستماع إليها.", version: "من F-Droid" },
      { name: "Open Camera", category: "أدوات", description: "كاميرا مفتوحة المصدر بخيارات تصوير وتحكم متقدمة.", version: "من F-Droid" },
      { name: "AnkiDroid", category: "تعليم", description: "بطاقات تعليمية للمراجعة المتباعدة وحفظ المعلومات.", version: "من F-Droid" },
      { name: "OsmAnd", category: "أدوات", description: "خرائط وملاحة مبنية على OpenStreetMap مع إمكانات للعمل دون إنترنت.", version: "من F-Droid" },
      { name: "F-Droid", category: "أدوات", description: "عميل مستودع تطبيقات Android الحرة والمفتوحة المصدر.", version: "من F-Droid" }
    ];

    // روابط المصادر الرسمية وصفحات F-Droid؛ لا تُعرض كملفات APK مستضافة لدى دهب بلاي.
    const officialSources = {
      "واتساب": { developer: "WhatsApp LLC", source_url: "https://www.whatsapp.com/android", source_kind: "official_download", source_label: "موقع التنزيل الرسمي" },
      "تلغرام": { developer: "Telegram", source_url: "https://telegram.org/android", source_kind: "official_download", source_label: "موقع التنزيل الرسمي" },
      "فيسبوك": { developer: "Meta Platforms", source_url: "https://www.facebook.com/", source_kind: "official_web", source_label: "موقع Meta الرسمي" },
      "ماسنجر": { developer: "Meta Platforms", source_url: "https://www.messenger.com/", source_kind: "official_web", source_label: "موقع Meta الرسمي" },
      "إنستغرام": { developer: "Meta Platforms", source_url: "https://www.instagram.com/", source_kind: "official_web", source_label: "موقع Meta الرسمي" },
      "ببجي موبايل": { developer: "Level Infinite", source_url: "https://www.pubgmobile.com/", source_kind: "official_web", source_label: "موقع اللعبة الرسمي" },
      "فري فاير": { developer: "Garena", source_url: "https://ff.garena.com/", source_kind: "official_web", source_label: "موقع اللعبة الرسمي" },
      "كلاش أوف كلانس": { developer: "Supercell", source_url: "https://supercell.com/en/games/clashofclans/", source_kind: "official_web", source_label: "موقع اللعبة الرسمي" },
      "YouTube": { developer: "Google LLC", source_url: "https://www.youtube.com/", source_kind: "official_web", source_label: "موقع YouTube الرسمي" },
      "VLC": { developer: "VideoLAN", package_name: "org.videolan.vlc", source_url: "https://f-droid.org/packages/org.videolan.vlc/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "NewPipe": { developer: "TeamNewPipe", package_name: "org.schabi.newpipe", source_url: "https://f-droid.org/packages/org.schabi.newpipe/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "LibreTube": { developer: "LibreTube Team", package_name: "com.github.libretube", source_url: "https://f-droid.org/packages/com.github.libretube/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "SimpleX Chat": { developer: "SimpleX Chat", package_name: "chat.simplex.app", source_url: "https://f-droid.org/packages/chat.simplex.app/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "Briar": { developer: "Briar Project", package_name: "org.briarproject.briar.android", source_url: "https://f-droid.org/packages/org.briarproject.briar.android/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "Aegis": { developer: "Beem Development", package_name: "com.beemdevelopment.aegis", source_url: "https://f-droid.org/packages/com.beemdevelopment.aegis/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "Organic Maps": { developer: "Organic Maps", package_name: "app.organicmaps", source_url: "https://f-droid.org/packages/app.organicmaps/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "LocalSend": { developer: "LocalSend", package_name: "org.localsend.localsend_app", source_url: "https://f-droid.org/packages/org.localsend.localsend_app/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "KOReader": { developer: "KOReader Team", package_name: "org.koreader.launcher.fdroid", source_url: "https://f-droid.org/packages/org.koreader.launcher.fdroid/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "AntennaPod": { developer: "AntennaPod Team", package_name: "de.danoeh.antennapod", source_url: "https://f-droid.org/packages/de.danoeh.antennapod/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "Open Camera": { developer: "Mark Harman", package_name: "net.sourceforge.opencamera", source_url: "https://f-droid.org/packages/net.sourceforge.opencamera/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "AnkiDroid": { developer: "AnkiDroid Open Source Team", package_name: "com.ichi2.anki", source_url: "https://f-droid.org/packages/com.ichi2.anki/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "OsmAnd": { developer: "OsmAnd", package_name: "net.osmand.plus", source_url: "https://f-droid.org/packages/net.osmand.plus/", source_kind: "fdroid", source_label: "مستودع F-Droid" },
      "F-Droid": { developer: "F-Droid Team", package_name: "org.fdroid.fdroid", source_url: "https://f-droid.org/packages/org.fdroid.fdroid/", source_kind: "fdroid", source_label: "مستودع F-Droid" }
    };

    // أيقونات التطبيقات المعتمدة.
    const verifiedPlayIcons = {
      "واتساب": "https://play-lh.googleusercontent.com/Gqxk4T0uZsDwFp07DE-508hkyvcNmgFuRwPiwTEfF7D7OzGv1FdHDzEyMxNsSBZLOJlGpe3ULvVM2RgrRAlBqA=w240-h480",
      "إنستغرام": "https://play-lh.googleusercontent.com/yHi59jmO_lVamcyJ1i3rM1_E8bAiAspShnGjjURq05ipQQSUksO3QVEsXTegRSqul038-4YNA7O644XAcx251Q=w240-h480",
      "فيسبوك": "https://play-lh.googleusercontent.com/12KEJDhgk6oyE1VgmfCuFzFrQripZ_endElbvEhU1rZawQgV3RI-v3II8fDslI1sdC_WKBkmtxS3jxuIihk33Q=w240-h480",
      "تلغرام": "https://play-lh.googleusercontent.com/PyZ3akMGXPV0tKKirKNwfO--PSQW3FHR6rD_H9mAaukZ8LiHyYFuBLeU8UZ2ok6r5SP79-3prkfybWKh98AZAD0=w240-h480",
      "تيك توك": "https://play-lh.googleusercontent.com/2o7iuqPe-0msP3DvNhzoOgNo4eZ6GkL_RtGVeKyBn5UBQAW5cw-GW5V3wDOHB1yTQuqWzrFLFOv2u4_5ea1uhg=w240-h480",
      "سناب شات": "https://play-lh.googleusercontent.com/nOJWJoDAzuRSHmlFfpzHXAj8UbTJwk_JGYf0uAPTKPtiiIX_2Y7r5ATO1ZtxHRqaFTqfIDZ40PnBK4hukeJh=w240-h480",
      "ديسكورد": "https://play-lh.googleusercontent.com/w2DdjDHGSj3DQElQQM0_J3PsNsALS-WD3CBeH0aXOYceR-F3aT02gFonhoFzz-Tc9ec8Dx9cLqh48-tzIFcP=w240-h480",
      "إكس": "https://play-lh.googleusercontent.com/IsLsCD4eLC2CYvlkgTI6Z5TROj0BJIBgUF7BZ5eliTzyyTjqG_mbofeG4kw2s7oG_JZMSi5ErLz_qsDi169C8w=w240-h480",
      "Spotify": "https://play-lh.googleusercontent.com/IzQgYCcnCFCD08GR-3bdtcT8xzOvrNkC84avGT5CwTX2VIqmTmKKJcP_Cd4JoBOdmCMlTndlOzV6hrthg2fOWA=w240-h480",
      "YouTube": "https://play-lh.googleusercontent.com/QNmuZQc9I6Zbe3mWnSr0hycnENqGFCI5p3yE29Hkxtf22T0IWS6zTrpxULLyyjWpB7ONAXDsDQXnXcVWokl3eg=w240-h480",
      "ماسنجر": "https://play-lh.googleusercontent.com/cuRpiGqvAMkcbAOibD-AKCBagAunUkspQUWC_jVZF2Hob_ODdmkefnZeqkofW1idFQHhgZgnLIjsqT-2v7JKBw=w240-h480",
      "Pinterest": "https://play-lh.googleusercontent.com/VExMwhu9Fe5kz72YnPWP6mHrNA5WfgZ-PJMnBnQmXFpLncTAOaaHtK4b8w7b2xxGxtqycDatYslVyNSLucl9QA=w240-h480",
      "Reddit": "https://play-lh.googleusercontent.com/8FVS0kvM60JwqZWRNzBIlwrZZxJa8vpli8IWaaTo8QXRe1PHmCNJ8UpWoXkGPV3jKEaTY2OVAeYoisOnGJXY=w240-h480",
      "LinkedIn": "https://play-lh.googleusercontent.com/oij55bxj3e-4JrhGntpki0lnQyE8yQn8X5FPEzZ0t7cLppeiSINynEk7n9COoh7QSaCOZ_yiPO31NVaW4SDbWg=w240-h480",
      "Viber": "https://play-lh.googleusercontent.com/iGHZEkEJBBcOyMEETvYrwCXk-eYQ_TaEgBHPKVptKSon4QQHqhD3Zs-tdeINPZucc1sokQ5FJ4ig-YOGh1Lm=w240-h480",
      "LINE": "https://play-lh.googleusercontent.com/7PeaZXtTu7EuCuWzGpkXWAnT9pLs_Ly9MbVSeZUULlIc5H02wGWzvrbmqxj86UnkM9gjUaGSeAcKbYbfbegTJw=w240-h480",
      "WeChat": "https://play-lh.googleusercontent.com/dsQ_iB6i-B_FSmgaOpLA-FmHC5U7pjqzV7P6FFr0USeKEl2Y7LqsLQIEeqhjweXHMLUKBF_WOf2TmMOxcYcT=w240-h480",
      "Telegram X": "https://play-lh.googleusercontent.com/cVX0DX8dvrC2Q5A0E3swXM1bjGz2fyuGNrarVG144xNltRAAIipbNVCtzMao9yeFNRCLrO9n0sJmX05ahypGOsM=w240-h480",
      "Microsoft Teams": "https://play-lh.googleusercontent.com/afnciqsoxrp8BYGFAS_BZtUBn2NvmxTVoKFproR5SljREfTBnueRjPxzxCXvIJNYTUdbtOWz-_GjVuOCMfi7fiU=w240-h480",
      "Microsoft Outlook": "https://play-lh.googleusercontent.com/cQ6W3fn_i56tK1PDQZlKvpuggupXR-kGyzwCtF1vYw-wK9FS3YDVUTnpfEvpbWXXuqH6aJ1JRD_t5bfAyCD4=w240-h480",
      "Signal": "https://play-lh.googleusercontent.com/HXEs85Okatm4_lZMmCaLFk3iXQ6_lrr00i8nsxaqBRSy6VGnsP7F50dKUfrO37Sj0nxtzSjMpKbjgWh6d0PTyEA=w240-h480",
      "Google Keep": "https://play-lh.googleusercontent.com/0AM0MfDO-MWUAKwg8vpbftm7GqvEW1JfLGHCgwsgIemF6hMW61XOVnnNDHCGeRMiYZtVaxV2M-AYoP_zMoJt6w=w240-h480",
      "Google Photos": "https://play-lh.googleusercontent.com/kErBTF4VcGwhtKbCr80Bs2R1lNZiYkHbKcf1i3ZF6dg_5LqDAlCI4wU-nzwvo7PAbxeBXM_tv1hc11gr4aIIW-Q=w240-h480",
      "كروم": "https://play-lh.googleusercontent.com/gbkzfC3R1fXcGR4Uag1uRSN_123Tpo_KxhVZFLFCatmthFuO1bzPczUomFtxI42YYEQMJeAaZuIFVrTF58gZYg=w240-h480",
      "خرائط Google": "https://play-lh.googleusercontent.com/B8pdO_2K5nBsF0g1h6dKwV_jQFLP-XombGDEQGtJT-mw1EUKCKJpa9lBGCF4rP_MwCsozSXyvI3z19g9R3J4=w240-h480",
      "جيميل": "https://play-lh.googleusercontent.com/c6KD_8-GvnGRJA4lRQ4y5YnUa3-LOeYAS7ubw1jWyB9bmr6Kj6zzRvh2A5WBB-Vd3e6zhElmhDv07fCJx2Fc=w240-h480",
      "Google Drive": "https://play-lh.googleusercontent.com/chc-Fx3Qi3BisTZw1aOteYK_XkMHUiXKRbX2Hc8shyFI8pYt7DcyUPzVwLGJKIeKCKDD6nFVhEtUrIaEyzcnmA=w240-h480",
      "VLC": "https://play-lh.googleusercontent.com/BG5YwziGHjh0wvWg6VO9c3iprYa3vFww1CnNqPvFszUVxcY4yB29dy7t2jsLwwI4jAqX08_--12FmMxgNG1JFg=w240-h480",
      "ChatGPT": "https://play-lh.googleusercontent.com/T9J8e9oxxPd600j_KPM4KK2GHfNpUpGBdTy8lHPXBXpOUfGusRuZXj0UMgFNrP8we6LVt9V-AibEgcLootE6VK4=w240-h480",
      "زووم": "https://play-lh.googleusercontent.com/-Ajlo-aDBHtpCez_yILc8Kepv_kNhbTJPw1WyvXgkh4O-hvUN-YD_v_0FlJmgRbZ2vn1OmZCmCBOY23h4kJYEA=w240-h480",
      "ببجي موبايل": "https://play-lh.googleusercontent.com/Se7jR6A5R0Mk9ClaIguf46yi2K3k32JsqKb3gAtrktIh3JwnFfxrQRmG9GLvdMpbxbMrReUOxzDkStxGxNo-5Q=w240-h480",
      "فري فاير": "https://play-lh.googleusercontent.com/hnnIRd5AAf7T2gWzwki00aA9aWMX9JUbr8N42WjGqSVEq36Ey5_T0GCvyekeBkn_rSknR3vXvF4zTkZh4j-KRw=w240-h480",
      "كلاش أوف كلانس": "https://play-lh.googleusercontent.com/sFmWfYbYp_2ea7VRMTnwd3gjIBrPGXHj_d_ab1_k1q1p2OMk4riGMF1vqxdhONOtTYOt_BVpk7a4AYcKU68LNGQ=w240-h480",
      "كلاش رويال": "https://play-lh.googleusercontent.com/z0rspJKftanEI7MA4WOdypbaaHfeKy4UjoawRGKf4Ys3v6LrrcleZWOfms7XK-J33Oqyfm3DlFd4Z_eKWafVFg=w240-h480",
      "روبلوكس": "https://play-lh.googleusercontent.com/QqZj22aXblAyYDxLQw-Gg0ycW0QkKhrDnwqgERZU9BMRXZnMlgXfq-94sikG5mEpt_I0lzZxcUzfLblmQgwYzUE=w240-h480",
      "كول أوف ديوتي موبايل": "https://play-lh.googleusercontent.com/cKXlbU72_2wSXdjcD_zPWED3EVaaOQVqqHgiA9JoRQMprYen49arNUMTngcRc9UWLnv-ANT9gyQBDQpvAn61lg=w240-h480",
      "صب واي سيرفرز": "https://play-lh.googleusercontent.com/G1eIJ3yor1yW20izrYjOfCzHgVkRtewlfPFG9CEFTHzSI2m0Lwds_Y1xYgeg21CFok_UXrol-ox2IwqL4JMrLQ=w240-h480",
      "كاندي كراش": "https://play-lh.googleusercontent.com/JvMhIxuwArVmcMReJQB8PIEB1MIQNMGf9j5i914JtkBrHrA55K-nMUIVlYCa7SXAdHtzLtsycEo6NpXeHFxLwvI=w240-h480",
      "إي فوتبول": "https://play-lh.googleusercontent.com/jn-jaGEFUPiu0dBP9O6PjiRk-BCwFFLm0RdeOjLH-qLYjhHJlzNBMgl3Sah24htajj67_fdve-DzGsqmMUx1tqQ=w240-h480",
      "Firefox": "https://play-lh.googleusercontent.com/jQAmlGUkuJGc4TjZs2OEUeB5Gy3dCpKCWqfgVmab5NvM_43oed2qhVhrlEajccjJV6VkDFCEXws_6t6StKKLTY4=w240-h480",
      "Opera Browser": "https://play-lh.googleusercontent.com/-Bm0-kPKh4ehWGmA8lndXL-JeYCVOcG2-vxaekD0yyz7gR3f9GxQU4psTQFnM8MgR0g2KfFF1c5k0ysI7B-2Aw=w240-h480",
      "Brave Browser": "https://play-lh.googleusercontent.com/UBrZnuXGb-QACU0uUdF5r_n5nx5oBbdfPyEbtsr0xXv00RN7rpaTVu3GjLeE90aHFmNlbaCmm8vNcmY0eE98U9E=w240-h480",
      "Samsung Internet": "https://play-lh.googleusercontent.com/mOALIZAY5JGaI1txlkeVvluM3QTRGmTbjGZcmrjqYdlz2f7asSPko05A5xCHZ_uczulElA_kOJq2rfjgoCyN=w240-h480",
      "DuckDuckGo Browser": "https://play-lh.googleusercontent.com/R9-3PbO5ywKx6dA5OQI2wkesOpmgY9CzKhB_1Eqn-GC_vRjeqwtG-CLVs2o55wuRhiLS0pd1Sui_kUyn7Q4dng=w240-h480",
      "Truecaller": "https://play-lh.googleusercontent.com/kVMxXC3fV4cyG56MZunYS2-HYaHh3eM3YTWoDbYaN5-G9xIU2k235hHVQmRrm79tzBSzt0cZ6GsBbzGzGbbMwg=w240-h480",
      "Google Translate": "https://play-lh.googleusercontent.com/muIZuJn9awFB9XWa4g0aiqFxHbgAFVVfHVQrEmos46v29NfyZX5z1n1ZYBjH3Zvg80Dm90TI2ZdQZMr2cLMcCg=w240-h480",
      "كانفا": "https://play-lh.googleusercontent.com/52fzAlhKzDyZV8ttyQ_DHB-jOeLZAZEdKlgXnWL__YNMZuvsoRCshJX5mr_ArFZjK7rte4hqEJ4ucjtuKJK5=w240-h480",
      "كاب كت": "https://play-lh.googleusercontent.com/M78HyakHaxKrjoeqYx41E9DXfVYYtx67nvc7Ks4G4zFQeaAJdGCi8gzzGSrHIwlrmnJS6zD9S4fAXqdEwfuHQAQ=w240-h480",
      "إنشوت": "https://play-lh.googleusercontent.com/SwG0XbEyZC-fh5codVCcC1c-Vw6G-Ap7BDLPO5LYgeGPaYYBzPFcGgfIllbo-uS63gB2hPbFCFEb-YB4bW5OEg=w240-h480",
      "Amazon Kindle": "https://play-lh.googleusercontent.com/OMOY8Erqgf955efAZgpCJLC9yU8W8WMRgiZSUc4jf653YyV3XwTY2uFQZCY1nz8-8Lb4eZXRCmd4RoWK5q6G2A=w240-h480",
      "Photomath": "https://play-lh.googleusercontent.com/SdtwWRFWpe98RgGwOM1dsBEoNYUd9H6KZKFs8WpWFb6YZvDM3xY3kiUK0BcV-ZzPjjLp_HuFagj1lbm2fsnmcMY=w240-h480",
      "Khan Academy": "https://play-lh.googleusercontent.com/ZpYO18Se26RWzXzmOGvT7R_5wBknrnznqKqFjXUiMIZDCD_OO1V4Nr8q_bJrU34jR2TaZPNOSzbUrKb8DeZatro=w240-h480",
      "Google Gemini": "https://play-lh.googleusercontent.com/C64IqPWyFoCZzXVxXVl0Y6mliiNlG_sZJsqul-SBvk9ZL0wJHlU0Eho2wvsBHhho0FT5XQtH55RVGerIwXF_MA=w240-h480",
      "Wattpad": "https://play-lh.googleusercontent.com/oTgNY0uhLlzHhjLDjfGF-cOQUREyoOuJktjdUPgZgjzdoV1-TkTLFV-yRChWjmpAbZexGTR32YGBxJpj9SfNrQ=w240-h480",
      "Audible": "https://play-lh.googleusercontent.com/LrA0bv-RgOlwONOM-yNHiQQJncEsOlQCLjMEOQTMNUw1gbbLBq92gVcr3SSoVNl5WKFw-3JeJFaKWVcYYvE6=w240-h480",
      "Amazon Shopping": "https://play-lh.googleusercontent.com/UIYZ9hTFNg-zZUg_uzLS9YdyDpvoo1VHNFb6VlzHy5JqNMq9Uq-p2S1VPwzXCipHTFacfGKhJkyAuKL19VVlcWA=w240-h480",
      "eBay": "https://play-lh.googleusercontent.com/q0_ZVJFuUH3WFZuZrP8JUMC54dwz1q_SZZufBDMqYaE8O2sLPulV1_dF3xGMQ6b102MTBZlluAF8z4AgZ-Isow=w240-h480",
      "AliExpress": "https://play-lh.googleusercontent.com/-26EaFSeFE-GPfgjA98H_ukuK2AEN0ZlMNB9lECGJDxUSG7G20emcnXaHrM5fL2d7mCi3O825iShQvn2J0ZY=w240-h480",
      "Temu": "https://play-lh.googleusercontent.com/opNFHpwXUxk8zAVzQbvBgEcBPmgYt0uX-p28VKDZ8nJNFPA7_JHx3PO3ski-GW_FW7gf3jrEP4OCKxTpP7Wv_w=w240-h480",
      "فيسبوك لايت": "https://play-lh.googleusercontent.com/HWNSz5n5jIISnAJDfnReYsNN565LJlEBfg8GoCsGWpS-rbt9txAwXCQCSJkpl8UObQLRqrGx2xi50epl1JfKP4o=w240-h480",
      "واتساب للأعمال": "https://play-lh.googleusercontent.com/4LJ6f3U5wANt09KBlZ-F-YKooCQXTwHsa3vtTBFmsXWmNy-AdBEoHnWmyT0mGxh-1pQetlSoc9mIkRDJotQYbg=w240-h480",
      "Coursera": "https://play-lh.googleusercontent.com/LbjoYTPK5ZlNO3GDMZsFoGoRXHLoA2iTAUvJF7ePRZzbRPu7En-Go3wWXPXEdCL6grpkPHHavvzalozZrbJi=w240-h480",
      "Udemy": "https://play-lh.googleusercontent.com/b4vY9kDlVRfWsPCi4GEOvCtoQs0vU6lo2RFYc2qixQBVMzYmA9UebE8R4xbnrRMy4jB6NQEBNqd0ZDyg2Wciig=w240-h480",
      "Quizlet": "https://play-lh.googleusercontent.com/ppK0J4O_f4d2GBDaNEUQky_LoHfv6TKTBUVjNvD6vVSOhRF6V9uKm4W2VJZ-z6nMEfCUW5QICZF3A8GhBVOPFKQ=w240-h480",
      "Busuu": "https://play-lh.googleusercontent.com/bodOsAH2LLt33V_Y43_f5HcH7oPf77s8LV2cWjXTHz3DMOeKlnWZStVgW9LjFODWPD0a9lI_zalvkmr1gG5W=w240-h480",
      "Memrise": "https://play-lh.googleusercontent.com/Vjyi1MGzec2ZakgqO1uRozgnUoc6mV5ls6XmId46WMvM_12zo7wLcXWnE2f3e0w2fEQn72j822BSldTySluc1w=w240-h480",
      "Trello": "https://play-lh.googleusercontent.com/n61MGuPfTK5t8ETbAAmc2nwy6CQnw5BFCqPSTRdsPbUc2e9MJhKu4GGB6qYgi2-B8-Cx6LVPPGqUKNkgPnO-xg=w240-h480",
      "Notion": "https://play-lh.googleusercontent.com/-GY1Xv9hhhK_RFJCCb-rvDX8OMR8Fj68AgcRIFcD8zIXlOA8pG-L-cuOJbgSs_U6GGGyGs8qiiQsjIfEBazE8g=w240-h480",
      "Duolingo": "https://play-lh.googleusercontent.com/pqFmHbv3xch90DSVOb5yPXiTSzhRUNeKwayFQog3ljIBfvDGyUBAJv7wX1ympc5mE__G6Mult5pd4siYXsp4Bg=w240-h480",
      "Files من Google": "https://play-lh.googleusercontent.com/cjyFg0ABFwOFdLf1GsCGRvOoAANqCnIsFCgwGe8g-FPVaQ5STxoqZAKQOph44Hlx-gO0GMx8AZC9AY1VUBiO=w240-h480",
      "Adobe Acrobat Reader": "https://play-lh.googleusercontent.com/VIohTA3wyJgKJ-SZzoJeYuykxyVFCbSmXFAjefIGQybY57FX44VCHyVa3CTOZROzWLbMc-VFwL4CEDj47LeRpM0=w240-h480",
      "سنابسيد": "https://play-lh.googleusercontent.com/w7o-_yhpqhfsGMrrdYYhgAA7LxiX8yAO-CG_6FGEraUDKGGlXDEDNf_RFtr5f7OJxLVa3dRcPf4WRl8k8ez7=w240-h480",
      "لايت روم": "https://play-lh.googleusercontent.com/ALv_YzwUQTXc17qvu2oy7JTl8Qn-zm22M4FoZKVv2Ru541nDa2EltKPSlv_KyQGacLdpHLotR9Z98bamyEd9rKc=w240-h480",
      "بيكس آرت": "https://play-lh.googleusercontent.com/wXk_X0uT6AeWv5TFfheHP8NrOmtz17BX-2uEZ7H4naTIzuFpSIfohvQTA4pKOCF71TmeUF3DfMAGq1SlK2hH7Qk=w240-h480",
      "كين ماستر": "https://play-lh.googleusercontent.com/Jc_gKnGxM5p4_FuWQ_v2k6HlMaCcExeIDt--PkcWrLj_VQ2OyMPhDaycC1s9wG3yOwjviVA4M1go0O-foAx0=w240-h480",
      "Uber": "https://play-lh.googleusercontent.com/OXQnDlRtPa5ha6KCnKPqVmxHYBP7tjrAa7PXGNRqcwDC_J03HVeuEKcKrkcIqnfOqsF5uy3uwWxIXR067QHsNQ=w240-h480",
      "Uber Eats": "https://play-lh.googleusercontent.com/nQpl8xd3y1dpvHp-VcZrQ7H8ikP5jDYi0tYdS-FzqKyb0qqBb-0FVzuC3eepETxYECADHSitC89yhvWkXxcy=w240-h480",
      "Booking.com": "https://play-lh.googleusercontent.com/ozdbI6WGLCrPRNmc2TqrxgOx_TBIOB7WSeLE5iPkCuBiLyB0tkBo2o3l-VRdD71aKaY-mTwzLQY8zpeo9rOLkwA=w240-h480",
      "Airbnb": "https://play-lh.googleusercontent.com/PDPmzZUDSmFa33PmzoZ_OWLeIbj23UtGFE9fXVEVjfuyMGvPygT-v9N7bFsJwc8PojCmw72i8Xn45qHElm8b=w240-h480",
      "Evernote": "https://play-lh.googleusercontent.com/dVQlfnQ_Fp-wNfKv2eI9XxbLymV6oGW_0ywIw3pxhYyKhjC0Lk8y6Ru_-sUc1fq2akADzAN7QWn8nPvcw6Ck=w240-h480",
      "Todoist": "https://play-lh.googleusercontent.com/03uYCmB2qWmmr-rIL8X_gj20wdIxLPW3bmqf1ZSNlwf_ZjuQYGnNnOB-8ig2CBzwqyf5meCgOgUEzxvC1QY6rg=w240-h480",
      "Dropbox": "https://play-lh.googleusercontent.com/A8rNctsbRVnv05n6gwR74kN68SuSaBW-B9NTdCrq62snoMxMnedV2PGZaatv-sPS9ygdVvXUomyRfGWa8Xul1Q=w240-h480",
      "Proton Mail": "https://play-lh.googleusercontent.com/3w_PNTzvsPVG6c0H8C62JgrRDid8fUEnls77E2qhgM_qSPKY3gfxGZH4ZBjM2H0tcPhbBLy-P7fayWDUVeuCjA=w240-h480",
      "Windy": "https://play-lh.googleusercontent.com/u-KmXMFiH9SLeIpYeNBKzHrwRX3Fi53H4ij3240cuOqxnrMMTpb8n0bVEC25VzqTKU90m43l4UaBg8ahP9RcUg=w240-h480",
      "Strava": "https://play-lh.googleusercontent.com/J4LN2qH2PQkZ3sFQonz-HWYkd7M38BtEO4Grzh1Xn7L2J6NUILHPkhYvPjdhMZQzrdm4BarUj547wfthyMz_vWM=w240-h480",
      "SoundCloud": "https://play-lh.googleusercontent.com/rfmCNUApzYntPTdAVmor5vpaOGxIUJWNlpED2pwKcDuCTUaf_2vJlOALNzX1PiejSgZIuAT8k0F5xIBU58JG3g=w240-h480",
      "Shazam": "https://play-lh.googleusercontent.com/Ne3g286DhSUmbg75RI5hmJLAFLPZfgIiWVOboDL8Rb08iQAAfqb7CBfwI6eU3rIvI6Kk6B9CySgMUTbh7i42_Q=w240-h480",
      "Anghami": "https://play-lh.googleusercontent.com/cyO-0JWAVAm0K4ovqHEPOX2dihQ3hD9QxoD7GWUSBftc0SNPounjJPQCUg4CbGjypTi_7iBBblBfO6A5Bah7u1I=w240-h480",
      "YouTube Music": "https://play-lh.googleusercontent.com/MyptZXmcCyF59phIWPsNCfHq6zSO_ojEdw_4rMYYWPOGdikSjqeOXcoszBZ053VYpINe5K7ZR9KV1nkFWgxdOw=w240-h480",
      "Netflix": "https://play-lh.googleusercontent.com/fXVS45nukV1x9PYVSKHkCQK0QGCOishIvAOxIZS3sgRem8HS7l9l94_Ggj-WZPrTLePRdNYN4pp4SPAQL7oS0PU=w240-h480",
      "Disney+": "https://play-lh.googleusercontent.com/AEX_3Bk5_SEZfR4fUcJsWiyqW_RRVcLED9AM2HMUVHAPVTZhZHfP2q3M35mRe4LtCXlb712DtkKwkZa_nJ-0=w240-h480",
      "Twitch": "https://play-lh.googleusercontent.com/ii5k3zcHiswGTgLkaQJDUm_nVBR_mo8u_M2M7oPWYuQWm8aviaSLd_ldf8PO_U1-lOdVLzZ6DARs_UxMG9sL=w240-h480",
      "imo": "https://play-lh.googleusercontent.com/tiKyH1CeGfFp08Ka83S9jb1Zp5SaCZdo-xP2B95UyB_KfytMGP1aS0mguBpSp911PBZFq8_vBwnBB-m0pO8pxg=w240-h480",
      "Microsoft Word": "https://play-lh.googleusercontent.com/UPPHK323_gvNZWTnmq_lgp_qrSXwdXI8aYNfqNF27MtuujT2YAytdueWIKncRh5YfNB_rfpCBfImzo95iYC1Fw=w240-h480",
      "Microsoft Excel": "https://play-lh.googleusercontent.com/yycGmvRqYttLxLsu_2mMo17jb5KVfrSSj0W67w5nN6QcOn30HIxQ7DBwdNVtbTRTFCQNd5vNyd-bgeGfmiSS=w240-h480",
      "Microsoft PowerPoint": "https://play-lh.googleusercontent.com/T1Jpfdfi6q8x0da-eNvBve4UlTxxLBGDFEeXR9sH5uFwU5m6EUpaK6vL4J3t4Gc9RlzDCgmsp4N4E8aeNCmNCw=w240-h480",
      "Brawl Stars": "https://play-lh.googleusercontent.com/QNLPDSxg6A4xz5pRQW30Fec-Q9JtyBe_oNIZ84ssgmaX-06nKgoKu9qbwq1ug1jwdqSD17eZ8P_Oz_IshakH5g=w240-h480",
      "Among Us": "https://play-lh.googleusercontent.com/pfGArJJx-vtMRVu2-ziedzAhTLsHgks6N3mNyyOC0oxRdsXINGwdd9h4ZutdTG7MfgiqlDXBXnk-kNo-Fns70Q=w240-h480",
      "Stumble Guys": "https://play-lh.googleusercontent.com/NW7_ezBVEWM3ovtvz57SrSNJw-n9C78cV8PSz2sjhp5eCmtBAawQ3CE3VR3Da9hESb8QQ1hhz2wEFg71y1rG=w240-h480",
      "Hill Climb Racing": "https://play-lh.googleusercontent.com/7YJtBKClRTrPRIO-vm-_GoqAEwob4kQ-wJd0qmUMLdbor5Jxj-IKpsXOj6MQejf2XYN9YE0q6IUgYnu-fcAGIg=w240-h480",
      "Angry Birds 2": "https://play-lh.googleusercontent.com/XrA1acf-l1YT0jw0QTxWqpJLE_TYSgdGpWE1vrEepFpA2128Zx4to0ARPvKFdhT5vAc0LHHC7xAAwa8aABIFeg=w240-h480",
      "8 Ball Pool": "https://play-lh.googleusercontent.com/F2_Kbn1-vQePDh_Y0qNCDhkmpEK5qdEyPwcJqwXho54ZVG4w6Szt32VHsyPzeVLPR2kfYI62-hGmNpQoDxS-wQ=w240-h480",
      "Chess.com": "https://play-lh.googleusercontent.com/JO7Z75U1oypXpNTAklroO5emKWePni0sK9zn1E_nRgqmbAHoMxz1oQHDfSTpcycdht92dTBejkpEDXttGeCWN74=w240-h480",
      "Temple Run 2": "https://play-lh.googleusercontent.com/48yHWnGUQ5S8qgQ13CAtp0EOuPN23443EM7K_NG0HiX_icUINAbUPLJoVOuGSTy9zTIPIDJ9shcSVPhe-VHmCE0=w240-h480",
      "Ludo King": "https://play-lh.googleusercontent.com/qSN0Eb6mDVPIX4PRggTB3PsEU1oyPorteUfiuJ709P9cZxdWP9Y-kV0htG7rtJNYywGE-3wlrC_7Gix0h0-Urw=w240-h480",
      "Pou": "https://play-lh.googleusercontent.com/tzBwQ9l18TBjObuRh_oSEKZgN38yBReXFuwPX77HGSqhBTvh8I70QqqT3Iyqme-O1ywjeHm5wsSGuVkzaV3eSA=w240-h480",
      "Gardenscapes": "https://play-lh.googleusercontent.com/C5Yp55qwwU8zJAkfO9DQTtHauJcmQgMM59HH8odxPM6KlHiqO6WY9jZsWnIN1k3pfgwo2o3e3ygiizwHSIPbY-w=w240-h480",
      "Homescapes": "https://play-lh.googleusercontent.com/98F-rCvO3NbMvijqi_bRDAt4x9y3sBbTffMFxK0iOn8W0SlFqs7BkmKE9UsqgPH07yDNj2B2IrKeoYGjvGGYcHU=w240-h480",
      "Royal Match": "https://play-lh.googleusercontent.com/lUzqBD356bdUuhqH0S6THgftTXyqDXW76fstJX1fQbdd0mpxL4oHjI38vrpzsnGQ_-qmBOIkf0uOGaNWFFbmC-A=w240-h480",
      "Township": "https://play-lh.googleusercontent.com/bVg7mo4Mdc1bq882a-q3SxgiWKIiRLsW1MdYcwXvtLEDlXrKorLm3p8kHB2MUJhWL5tjVk6_-_I2DOAIwmR2EA=w240-h480",
      "Hay Day": "https://play-lh.googleusercontent.com/f_ANUktbqGVjj9DNAzZ7ZOAV2JjZfb72BbGhd1ooXdIIki9zeInSwK6RRfaRpX8cdzm9BGfWTMEa1CHJ80XxCw=w240-h480",
      "Boom Beach": "https://play-lh.googleusercontent.com/y00q-AKP76E5TchBl5MZ7jC1LxF6cWdHzqWz_fHPamWndfRYBldxhIwKT_60fOM_cB_aV7M3Hx3znRWZXgC3=w240-h480",
      "ZArchiver": "https://play-lh.googleusercontent.com/ubWO7zLAqlwlULUxKYZuzkPjQFT9U2-MDwHlubO5Eee-Lx3LUzUzhTG_X17NltWEAw3ES66-VtectWveKsBS=w240-h480",
      "RAR": "https://play-lh.googleusercontent.com/wWn5oCBNr1mP0CFWGK9esgaY62mNbHsm6T4gDCxFTz2ymSXVNpGEbigW_0oiE-TEMHAwu7BLofIQvPlBAlAdow=w240-h480",
      "AIDA64": "https://play-lh.googleusercontent.com/KNLC9bz3iU2eQsPZmFRUTR7tjjvYQOXggWwkmFjk774XcKBX4f-qLjzViH6aoEaZuLUtj5Tk-3JghquUo-lJSw=w240-h480",
      "CPU-Z": "https://play-lh.googleusercontent.com/ZrHa04Sd63PqJNHlvpCz8K94AKdmqDmCacf6iQ0rBZs4s7JmcevoetuduWsRo3S3SC0DIDh273mwU_P0gSc2cQ=w240-h480",
      "Termux": "https://play-lh.googleusercontent.com/3FXmU_EG8STFwy1wzCSgBh86qMv1TcFsbHmeypzpwaOOqRzs-7ondLbF5AUzk3SzlRp67ht1n7711c74Akoh=w240-h480",
      "AnyDesk": "https://play-lh.googleusercontent.com/1yOTw4DyEuHxddrrUsXGaRH68JnbkQ1-QJBlK0LwHOFIs0IQHWlcRlwJV6AdFhiRsLyEdv-LqeF5krAPPcZO6_c=w240-h480",
      "Google Earth": "https://play-lh.googleusercontent.com/F1XopRE2Iz5J6RS8P4MxD3ERp71TvUxhTjbOLrGIYwkmos0JGTFZ54TQ-8fBJbWtK1XjCL_Md4GU_gpaD985_w=w240-h480",
      "Waze": "https://play-lh.googleusercontent.com/d4dltd4baeDGnfJD1H-ut68ERsIynfywij9zHRL7ioB-PJW3ENw-bFgg08KGPo8zQfSyRW36e58xhlqQ0pE1gg=w240-h480",
      "YouTube Kids": "https://play-lh.googleusercontent.com/XmNSJLiwxfeoGwofbTZ37le-jDNAdZmHbVo7un7y2g-d-A3iD0LKUm1FMAgdURw8PFEiFh4Vv14u7q_nvET-=w240-h480",
      "Google One": "https://play-lh.googleusercontent.com/pnaxOl9i4YnkYKGMYkH17y_hA_FJOZRahlRGHQaaEGuLwPme68AfPShN2na5dEGOsem3hEzFvWXMz62WPVx8=w240-h480",
      "Google Authenticator": "https://play-lh.googleusercontent.com/4qyuLCJkVpVfoIeu6b0ld6LkKzPHHby9ZilLbxhUZLK4f64o65oHGW-ZsuVe3LAWDVuIZpkQISmmVvA4-qnofw=w240-h480",
      "Microsoft OneDrive": "https://play-lh.googleusercontent.com/pkzkr91OWFffdDGZ9706Ev2lxjM1pMizefY__r8JkCAtNVO-hmaMG2Qfx9ngpu7V7K4Yx_E7csAMl6fP7dGNS28=w240-h480",
      "Microsoft OneNote": "https://play-lh.googleusercontent.com/9EfkTyLOKF8za5xRjWQOSkGn-YuXnPVYbXBN9mT_HZp9PcIuMl4wqxTBeE-iN0fbfYDqBiUdr8Vd2ip9sX2n0g=w240-h480",
      "Google Calendar": "https://play-lh.googleusercontent.com/vEoqLbT_QkYcEaawWBRc22N6i98OUtOUpM1LmKdVs_xx7lCsUyFfV0ZiqoUXjMijUteiBhhN4K5MpoF96FRNOg=w240-h480",
      "Microsoft To Do": "https://play-lh.googleusercontent.com/0fRzm2MnlTBFTzOc2nnQQvnsW4r3r1m4gN1oo33JDoNejOkgg1iy0BuUNrX81wGd6RRPb-Epwa3w_1jvToiU=w240-h480",
      "Google Wallet": "https://play-lh.googleusercontent.com/zd5pb7c2r_TXGBPSQyNN_Kq_WzsjhEqX8sdyl0CkEAjshnbscd71SmLPh1L_xVCcckP2LOC2ZpB1n23Q8NuRvA=w240-h480",
      "Google Home": "https://play-lh.googleusercontent.com/Y35Iso7Wf1by9qyzQ0971DtYaQooYt1k5cdDCuDu_pEP-1arRaIjpeUR9lOIoiK6hqgR6eklcWucoZbbZc1PlEA=w240-h480",
      "CamScanner": "https://play-lh.googleusercontent.com/XSoqEDquJuenUosbMN_EA2n2U5lsomPEUdCKj4j9bUdPfdWMCtRqXlyPgQ6zxQxWaDFIXrqbqyFjwXQ5FMYubw=w240-h480",
      "Remini": "https://play-lh.googleusercontent.com/9RmPcE8hzIr9M9_1PiIvzmhg70zW2whRd26n2GMOIT9xRtUR18U00d_U5Ldcdac3NlwUL5Es_MN4vwqCR5LIPA=w240-h480",
      "ibis Paint X": "https://play-lh.googleusercontent.com/OCUAuT3z9O_YGN6LX3fBIS4S2sv1ArhtMO1PRYqoyDRqEJnILt_rIvfsjYakxRnuc9mAtDwbBYUb4r2h2ubvzrc=w240-h480",
      "Sketchbook": "https://play-lh.googleusercontent.com/SAwYo44DrmijrKgVa8VhGB4zFshE7Luw0stwCos86Id3jVd2q1dSs4rjbi25IvUQCpzvLk1pdrld7ZcapdX9RA=w240-h480",
      "Background Eraser": "https://play-lh.googleusercontent.com/s-qwNe2bkWq0WK4cS-Y0MxdE3euzkHTTojL3PrvOAJw0gExrp_ZrD3JcRZTaB4_ooheEjnl5QVBJxAlf1hztug=w240-h480",
      "Krita": "https://play-lh.googleusercontent.com/_OrKvCvTU10UNkMyayAvF1wyzYMFyB34H9jouQ7h9DrH4W_yYPqwLSqf1bRwch0N6JMH3P4Rc_X4XldgovbEWA=w240-h480",
      "Google Classroom": "https://play-lh.googleusercontent.com/PNYNq4kPt-oJMEJb91DUYgsjMl9Ubx5KHP5c1UglZJd8FQWv0xvRL3mZdTvicuhaF0yQm00lV7RN0eAxUbkvQw=w240-h480",
      "Google Arts & Culture": "https://play-lh.googleusercontent.com/5JCrWPekB83I0pbJOXVhEnghr0KaLoSpjNeIzDhNae_o28HZUZ51sDkGCv3JZEnsxVZ1QGSJ7CtbeUU4_9mf=w240-h480",
      "SoloLearn": "https://play-lh.googleusercontent.com/PFmNIm2mn6t-x-aaJTxt5dqnLpw3mqDM6ehet4Miqk61JZ_oC71hpxu2jMpPbNJ_Q9c4Gfn3G680e2XMIusAWfo=w240-h480",
      "Mimo": "https://play-lh.googleusercontent.com/L6b68qSB3yeqDkTd9cmBvImYgPmn4bHujX75G-3mdXgeXi6ZAzaUPkKD-bvj3_HNOVpaRRymixZQ0-22xLra=w240-h480",
      "Brilliant": "https://play-lh.googleusercontent.com/qAcKXgdsb6BHXFA0tWsmSzbRyFzmScdscuDvUsYtn_eFIWFmuPCTkK1X-ok-LqO2B_OQqK5xcKCjIBv_9fm2Lw=w240-h480",
      "NASA": "https://play-lh.googleusercontent.com/oVqYAwNGdMPQGtooDs4bo-pJXrfxcO0nel9PT24KS_1PqIzYZRrBgWpQh8iyMuY_XUxjfDG7-dJUlsQwXsy88A=w240-h480",
      "TED": "https://play-lh.googleusercontent.com/GJTrpzrJltWBGETh1PBR2pboFGh-Y3Av0oMBPZoiULNS5FQRQgyuvGaOI9HMC1dD158cErAo_ttF9e8_JQMO=w240-h480",
      "Crunchyroll": "https://play-lh.googleusercontent.com/FUEOotGzxEZqItvGGov0YBiOhZBCACxCM6kF37OtpWrCG9H6EyxSeY2G8PDXQGueLxlxtL3Xr0fbkvXaQ67NLg=w240-h480",
      "Plex": "https://play-lh.googleusercontent.com/0-rSvTIYVEveysANiSS5FITkkD-kpe6TG91nJRy7ht2J0BHlPWXiGaMcDRYUOwTVuZsE4-HyI-qSL0KkNEvQ=w240-h480",
      "Viki": "https://play-lh.googleusercontent.com/UEsYcM2VWWJOW1GfrzMPVVReav7gf2TKQVYPr_H-rAKc8FPv0DrxVYGAk-4M3aQ_BXrwg0gRaoFK6dT_BOU_tQ=w240-h480",
      "MX Player": "https://play-lh.googleusercontent.com/pL-FlnQwdyKetEhT_Uzre61MnGKhMgLC7wnV12KgC_wrQbU0UbSkYs4T5fQQWL_QLZZ48fl1mBmN-cNbc1wSZA=w240-h480",
      "Jumia": "https://play-lh.googleusercontent.com/PAROaShaNTNX1_emCubsT85vYhPFeaWSxEy6RLn_Fg8zg05fQrYS82CUmtpba54EzFhfPI9vPujSmBpx-7jCkg=w240-h480",
      "IKEA": "https://play-lh.googleusercontent.com/_N3NNenXYjsa8DyXNixRtrCeNmW2p5F5Kk_vSkMUc-TJek2dg9xWGqUwm9OavAqTlAKaY5S2HluK87mKIQL1=w240-h480",
      "Nike": "https://play-lh.googleusercontent.com/HF1dbeyo0XYM3eMn9O1W41ccasIg8qk565xVTk8IRJR0futX3x2NmiEcw17z-XggxQiGOqm3ogu5iqkXrrhXxA=w240-h480",
      "adidas": "https://play-lh.googleusercontent.com/nvTUy38MgHtKlsFGe-ZOIy1YmYwN1f2P6raNHmNrrWGW4rXGWY3Mz1Gmvv9ci9LVn-0sI9BwaSj6vrEfL-EA8A=w240-h480",
      "Komoot": "https://play-lh.googleusercontent.com/IyQKMI6etTvtjEv6pSzQ4TnTlfKWbwT39vQMO4vpBlzQJfGKdA9zZ38sOXtt0yuZbwJBdKoP_RNPZnQiTuaceg=w240-h480",
      "Fitbit": "https://play-lh.googleusercontent.com/W1N5QAjSPsNwmwLo135MWqTnlCpkULVTVvf4eN_FekTOJ3gV53vi_lhxd3pk8oVXdUuqKPU8SkhA1iRnPzJeng=w240-h480",
      "Vector": "https://play-lh.googleusercontent.com/9FoG1-SqhzaFcaOckhyExPFI2_eUMENolN1xm2hnR2qnwOe7HVG-L6lncv3IXvMt4Z8JASROvxQxWecB9cwp=w240-h480",
      "My Talking Tom": "https://play-lh.googleusercontent.com/WcyzKmezd5XQgLqdSch8N0PungS1iXsHTq8R1wzCY35YuFNnvhSIVQRmVia1Uw1ivJwSpbDrzRmaELKlEKUDCw=w240-h480",
      "Asphalt 8": "https://play-lh.googleusercontent.com/EonozrGjJhluE503o0d_jSE1bx3WiEff-9rlyqtmJkgB8ETkiWebTAx-7f_Sqkx7n8aEIhk1PxcVVMfyccwH7A=w240-h480",
      "Hill Climb Racing 2": "https://play-lh.googleusercontent.com/txB7-bJOtbijarGbXMB4hMmwFM3Xp_zyR3esLFMBco2wIGsrodNow8_HZSjKNgHT3GhPdBunMf6Fu_kJmwe57g=w240-h480",
      "Sniper 3D": "https://play-lh.googleusercontent.com/seWyOBcAUUgzE8USqm7I5W9qZ2McX6USk8aRBSQ7HJLLwjPyjnrJV9rf66ZD2icbwKUXcBnB3fCchLqXGtGEEKY=w240-h480",
      "Traffic Rider": "https://play-lh.googleusercontent.com/Eki6lQF8HawMz0M5pD-4d8g_VV-EybGQSTtsgkhX10F4rU4oHrP6sug9tLsVPFIk0iVe2rwUmFPj7uWRJCZr=w240-h480",
      "CSR Racing 2": "https://play-lh.googleusercontent.com/sCQkeJ15RFEkGoBaVeNjpyMuOYAjo0bvPijzETCC74vp9SsVEGr-WZhHRXdhU8Py_p87Boo8VDRm_pkHF1AVfg=w240-h480",
      "Asphalt 9": "https://play-lh.googleusercontent.com/53ngsanoIl6vcppIwZD2LGMcjT9j5beVN_GakLncwrIr7WjTXYs6lnaSef-zlKmWr2NaaoSmMs1qQjtyXgLnSiw=w240-h480",
      "EA SPORTS FC Mobile": "https://play-lh.googleusercontent.com/uT1JkXWK9pv1DWWOuVebnsbATHMZmhG4LUDkvoXne9H2MDF1im00_-U4taZPifIBpJ47sA0i8IoCh5aEVuUG5JI=w240-h480",
      "Dream League Soccer": "https://play-lh.googleusercontent.com/ldysRAGsIH0zWeNoCMhAUNx6OXp6SuNyeSMXiW7SHTluJVAkfxHP2XLTlxiV9WkBvvE2JXsK08JveGAuGNZNMw=w240-h480",
      "Score! Hero": "https://play-lh.googleusercontent.com/ufqvcHKWB7NVjQ1wLtacnwSj-Jx6PtYuGJtxTp09eGTRtBHSD5Q8gzw-Jq-PBhaH4UXPnUskWfZrMDaGZd8h=w240-h480",
      "SimCity BuildIt": "https://play-lh.googleusercontent.com/WHXeuAGEnnmiBjAzXvwZHlXWF4FSIzEuEx8tQI_MueCS7EyCM5HPLm571SICY--Z1pRugvvoutot7wtqBDK6gw=w240-h480",
      "Crossy Road": "https://play-lh.googleusercontent.com/LX__Y8tKCvkvEgboZtQfDsvYiNFa6kwWSpqObipZI2MLK5rFVd5tEU8xgMNoMj1ICOf9TO7PFoFmiKGeIpf1=w240-h480",
      "Lords Mobile": "https://play-lh.googleusercontent.com/9gTDGNC_Ly7dWNWcfZtnBKdIY8a9REzuWMCC89ycYugXGvWgAPDo4GgnyitrX2LpMqE-1yb_2CDFugre9QVKfg=w240-h480",
      "Rise of Kingdoms": "https://play-lh.googleusercontent.com/HD0DeTH3uY8-4xKW54eH4yViYQtdLMtGKv_EYdAnH75a2-SdRLKZVZOJgxS1BfAug4eqVsVgDs3eoL3YfMU9lg=w240-h480",
      "Whiteout Survival": "https://play-lh.googleusercontent.com/tNMaMiJ4wTQy_TeZSWHdSlP5qH0PGig9g9sDJu2QFvCHdnrbo2u17pX55W4i6KITo56v_ZyICkqLgA2svH9ycQ=w240-h480",
      "Bitwarden": "https://play-lh.googleusercontent.com/ezsPZ5JtRMkMd6DtbUOZghm4m-EbYcZSzXAIxJMumYOaDP9sI8o-DN8-tZpds0HJUXb-ur7F-oB9rFH78Jy2lA=w240-h480",
      "1Password": "https://play-lh.googleusercontent.com/3ckBn4bE0VULcacvvTJxnC4nHLIgMa81ZaQOCvZ0K4ygNir1VoArIlnrAPcSZhh2BwPLbQrJrxuMJO-SYEnjcB4=w240-h480",
      "CCleaner": "https://play-lh.googleusercontent.com/4TzP6UEY4IJCNntREn5fm1eojCC1MeBvR5B2Hl2-IICBAtU8HT5HrM1wcruwtLbVCQbfezTbonVbv-pgf8-UUg=w240-h480",
      "MiXplorer Silver": "https://play-lh.googleusercontent.com/x_Ljwv77Ti6WW9I8fBI_Xxi5xGpyUOyezFRoVgiNuAryF8CQTb94VUxhkNVKlvZeiU-kz3S9TmIe0V3DfFHByg=w240-h480",
      "AZ Screen Recorder": "https://play-lh.googleusercontent.com/OGAwJ4ExW76Y73F2KFszYY7uNLApmGIlQBgffKxi6JOpvuFcML86xXSlToW2VLMRUOMK_RU_HJ-2Uassi6Im7DY=w240-h480",
      "XRecorder": "https://play-lh.googleusercontent.com/bfewUxobdHumF6r7pj6teHAPnLWXWpRapcgipF4-WjU8ziVwQpm5nyOhM9FNq2-G2axH74JiDU9z3Fc_5FeS=w240-h480",
      "Duet Cats": "https://play-lh.googleusercontent.com/lvXdiEP9Jrpaz3BLETQj8mJD4-8EwPHSwKtaS6l3Y_27y3sQ3TJdbUGX7ot9BjhCm0ljQ5NudRB0Laj8diR-1Q=w240-h480",
      "Geometry Dash Lite": "https://play-lh.googleusercontent.com/StEbdIF-rV4EoYfIdaP07zClA50KSs-i9o12kceyecfw8R0nwYfzqV64h3UlEzh_fCqxyNCj7Bb7ro86pfYDsSU=w240-h480",
      "Plants vs Zombies Heroes": "https://play-lh.googleusercontent.com/B0G4J3QhWC4z5xKKgUa4rUcWklYJqqWDycWgCu17uB7G8a3iyMv63KTe7UtT6HZrpFzkk2xzk7GaavqUyALV=w240-h480",
      "Duolingo ABC": "https://play-lh.googleusercontent.com/58s5lWO21lIB7GgF25qLz9DUZsi5BO-CXd9Yplcgc6eq6VC4h7VW3leUxUlAzSg-HeSAYFKymk4JT2gSXsE1Tg=w240-h480",
      "State of Survival": "https://play-lh.googleusercontent.com/v4gBYHQkkjokISNaGIogV1PyR6vFJr-dFvoybqbtW5g4Zwk9l2mRHOL0rSwbigyVIIFe3FDuiqtESq4SJAeMNg=w240-h480",
      "Mortal Kombat": "https://play-lh.googleusercontent.com/eq6L2G3aWNK6mptbjF-N0Ybobfm7QB6K3rr8qrUSEiz-d_XfL85gaO7fBg274rqcZn_IJFnGCX4VpeUBXtgeYBM=w240-h480",
      "Need for Speed No Limits": "https://play-lh.googleusercontent.com/oDE3uQuehhsunvS9RbLkT-OoiEGLI42hg5metQxxJzEBqRppVwcgUdA_hzQhQBysH4IFPiT-9PejQlXh-kHKHg=w240-h480",
      "TeamViewer Remote Control": "https://play-lh.googleusercontent.com/ziceP9Ih1fJCDJ7Y4vtsVejEsakMD6i2bxexTl_PFxSDs6M46X02QDGzfPlIJlcDZgahzWycdixXxoIvrIaFiA=w240-h480",
      "Star Walk 2": "https://play-lh.googleusercontent.com/zZ5e1E8yT8YGhWv4tLxMGgIWM5VGab8HATT5IKOw8dfyKUBy6LUJyZcehzyWJQsj3YpxrCLkS4Q7-mdlcMwO290=w240-h480",
      "Shadow Fight 3": "https://play-lh.googleusercontent.com/u-O4udMVaX3bldBnd5WVyUFiR4k8U-FPXdjy-7pkW5aGKOMoM5kxKKqsojOrlr2q8y2KZd8spzBFns8CiKaRAA=w240-h480",
      "Shadow Fight 2": "https://play-lh.googleusercontent.com/rB5t9vDbW40Dap29jsgFKRJ_hywyXhpGHE_52rZwmkSURnJyubYj58wIb77yflBixBuHpEewAVHaHsjKdv_Ohg=w240-h480",
      "Plants vs Zombies": "https://play-lh.googleusercontent.com/FGB00L2-aGHPAiRJPxbC3Th_KEaGvVroVF-tPSf_1Unh9kzzY-al4mp1yJT16I16FuLK6oJ-3H-KrVgTrg3ABFc=w240-h480",
      "Plants vs Zombies 2": "https://play-lh.googleusercontent.com/CHs8RA1-LrlwGZIOVY1iE_n6AT852yv1QX_HXJLdwgmRHGHhIpWCviEPbRs_mpJaRE1mhHS4zkhdTo5NUPMG_g=w240-h480",
      "MEGA": "https://play-lh.googleusercontent.com/4IDzX-5oH2pR3xvhtV7U0q2_3hPFd7KHmcK9Jj5oN0ISJfIBuctADot0Z1kQK1OFLX87nWxmPUzUU6TdymGdIw=w240-h480",
      "Google Meet": "https://play-lh.googleusercontent.com/G7KKIhzS9ZKa5iCVAkt1P8vXvVWPbaV9JjkMsgb4BcEjqov0TysngtuJ4jE17DYhi4wblu4UXJDWjr7SYgnZ6A=w240-h480",
      "eFootball Champion Squads": "https://play-lh.googleusercontent.com/jn-jaGEFUPiu0dBP9O6PjiRk-BCwFFLm0RdeOjLH-qLYjhHJlzNBMgl3Sah24htajj67_fdve-DzGsqmMUx1tqQ=w240-h480",
      "Dead Trigger 2": "https://play-lh.googleusercontent.com/637QSvuzbSVTCm-lfG7IJuknUtklt3nxGlogVkfpk_SOp1HGDOEQqtRgsAoJUiXFIhlViOgoXL9XB2xUlET8Pg=w240-h480",
      "Into the Dead 2": "https://play-lh.googleusercontent.com/yiYo46DSQffJotlCoi_BVKA-ckV42ZyBw4lZ61a4zrpRGVNiD3yBz4MUz7lx0JvuSN7r0ObqkEvCw01ejbkH=w240-h480",
      "Minecraft": "https://play-lh.googleusercontent.com/tI4StRSPVhpGJH5R013naszLUawOjao1ya8FvyaNO7XY_cJFHFqo1EFaEJv_7zz3rRJ5lEpLiw14ZqQLCOYc=w240-h480",
      "Strava Routes": "https://play-lh.googleusercontent.com/J4LN2qH2PQkZ3sFQonz-HWYkd7M38BtEO4Grzh1Xn7L2J6NUILHPkhYvPjdhMZQzrdm4BarUj547wfthyMz_vWM=w240-h480",
      "Nike Run Club": "https://play-lh.googleusercontent.com/nx_wxu1Dsx7THHRNIrdGNY60lS3zxFwyBvfu-DpvEOcTN46JXq57YARSX3PLEBApghfwIn50mxJcLU-RD5qzJQ=w240-h480",
      "Mobile Legends": "https://play-lh.googleusercontent.com/5fSojy0X1dXUlDOCkToGwjEVTYKDweTDSL0_xOgeWrn1sYiPOu4O1yJs60umVoIsiJ-e6n2937Iy_7WA7Z8I6A=w240-h480",
    };
    for (const app of socialApps) {
      if (verifiedPlayIcons[app.name]) app.icon_url = verifiedPlayIcons[app.name];
    }

    const query = searchInput?.value.trim().toLocaleLowerCase() || "";
    // Merge approved database records into matching catalog cards so an uploaded APK
    // activates the existing card instead of being hidden by the curated catalog entry.
    const normalizeAppName = value => String(value || "").trim().toLocaleLowerCase();
    const databaseByName = new Map(apps.map(app => [normalizeAppName(app.name), app]));
    const curated = socialApps
      .filter(app =>
        (!activeCategory || activeCategory === app.category) &&
        (!query || (app.name + " " + app.description).toLocaleLowerCase().includes(query))
      )
      .map(app => {
        const published = databaseByName.get(normalizeAppName(app.name));
        const sourceInfo = officialSources[app.name] || {};
        return published ? {
          ...app,
          ...published,
          ...sourceInfo,
          developer: published.developer || sourceInfo.developer || "",
          package_name: published.package_name || sourceInfo.package_name || "",
          icon_url: published.icon_url || app.icon_url,
          description: published.description || app.description,
          category: published.category || app.category,
          version: published.version || app.version
        } : { ...app, ...sourceInfo };
      });
    const curatedNames = new Set(socialApps.map(app => normalizeAppName(app.name)));
    const databaseApps = apps.filter(app =>
      !curatedNames.has(normalizeAppName(app.name)) &&
      (!activeCategory || app.category === activeCategory) &&
      (!query || (String(app.name || "") + " " + String(app.description || "")).toLocaleLowerCase().includes(query))
    );
    const visibleApps = [...curated, ...databaseApps].sort((a, b) =>
      String(a.category || "").localeCompare(String(b.category || ""), "ar") ||
      String(a.name || "").localeCompare(String(b.name || ""), "ar")
    );
    window.dahabCatalog = visibleApps;
    count.textContent = `${visibleApps.length} تطبيق`;
    renderLibrary();
    root.innerHTML = visibleApps.length ? visibleApps.map(app => {
      const internalDownload = typeof app.download_url === "string" && app.download_url.startsWith("/api/apps/");
      const safeIcon = typeof app.icon_url === "string" && /^https:\/\//i.test(app.icon_url);
      const initial = String(app.name || "ت").trim().charAt(0) || "ت";
      const iconMarkup = safeIcon
        ? `<img src="${escapeHtml(app.icon_url)}" alt="أيقونة ${escapeHtml(app.name || "التطبيق")}" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${escapeHtml(initial)}</span>`
        : `<span class="icon-pending" title="الشعار الأصلي قيد الإضافة">${escapeHtml(initial)}</span>`;
      // Download controls are intentionally shown only inside the app details dialog.
      const appPayload = escapeHtml(JSON.stringify({id:app.id||"",name:app.name||"",description:app.description||"",category:app.category||"أخرى",version:app.version||"",developer:app.developer||"",package_name:app.package_name||"",icon_url:app.icon_url||"",rating:app.rating||"",review_count:app.review_count||0,download_url:app.download_url||"",source_url:app.source_url||"",source_kind:app.source_kind||"",source_label:app.source_label||""}));
      return `
        <article class="app">
          <div class="app-card-top" role="button" tabindex="0" data-open-app="${appPayload}" aria-label="عرض تفاصيل ${escapeHtml(app.name || "التطبيق")}">
            <div class="app-icon">${iconMarkup}</div>
            <div class="app-heading">
              <div class="meta">${escapeHtml(app.category || "أخرى")}</div>
              <h3>${escapeHtml(app.name || "تطبيق")}</h3>
            </div>
          </div>
          <p class="app-description">${escapeHtml(app.description || "لا يوجد وصف بعد")}</p>
          <div class="meta app-meta">الإصدار: ${escapeHtml(app.version || "—")} · التنزيلات: ${(Number(app.downloads) || 0)} · التقييم: ${(app.rating || "—")}</div>
          <div class="app-actions"><button type="button" class="details-btn" data-app="${appPayload}">التفاصيل والتقييمات</button><button type="button" class="save-app-btn" data-save-app="${appPayload}">أضف إلى مكتبتي</button></div>
        </article>`;
    }).join("") : '<article class="empty">ما في تطبيقات منشورة بهالقسم حالياً.</article>';
  } catch {
    count.textContent = "وضع المعاينة";
    root.innerHTML = '<article class="empty">واجهة المتجر جاهزة. تأكد من تجهيز قاعدة البيانات وربط خدمة API.</article>';
  }
}


function setDownloadProgress(card, percent, label) {
  const wrap = card.querySelector(".download-progress");
  if (!wrap) return;
  const ring = wrap.querySelector(".progress-ring");
  const value = wrap.querySelector(".progress-value");
  const status = wrap.querySelector(".progress-status");
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  ring?.style.setProperty("--progress", p + "%");
  if (value) value.textContent = p + "%";
  if (status) status.textContent = label || "جاري التنزيل";
  wrap.hidden = false;
}
root?.addEventListener("click", async event => {
  const link = event.target.closest('a.download-btn[href^="/api/apps/"]');
  if (!link) return;
  event.preventDefault();
  if (link.dataset.downloading === "1") return;
  const card = link.closest(".app");
  if (!card) return;
  link.dataset.downloading = "1";
  link.setAttribute("aria-disabled", "true");
  link.textContent = "جاري تجهيز التنزيل…";
  let objectUrl = null;
  try {
    const response = await fetch(link.href);
    if (!response.ok) throw new Error("download_failed");
    const total = Number(response.headers.get("Content-Length")) || 0;
    if (!response.body?.getReader) {
      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = (card.querySelector("h3")?.textContent || "app") + ".apk";
      document.body.appendChild(a); a.click(); a.remove();
      setDownloadProgress(card, 100, "اكتمل التنزيل");
      return;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    setDownloadProgress(card, 0, "جاري التنزيل");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      if (total > 0) setDownloadProgress(card, received / total * 100, "جاري التنزيل");
      else {
        const status = card.querySelector(".progress-status");
        if (status) status.textContent = "جاري التنزيل · " + (received / 1048576).toFixed(1) + " MB";
      }
    }
    const blob = new Blob(chunks, { type: response.headers.get("Content-Type") || "application/vnd.android.package-archive" });
    objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = (card.querySelector("h3")?.textContent || "app").replace(/[^\\w\\u0600-\\u06FF-]+/g, "_") + ".apk";
    document.body.appendChild(a); a.click(); a.remove();
    setDownloadProgress(card, 100, "اكتمل التنزيل");
  } catch {
    const status = card.querySelector(".progress-status");
    if (status) status.textContent = "تعذّر التنزيل؛ حاول مرة ثانية";
    link.textContent = "إعادة المحاولة";
    delete link.dataset.downloading;
    link.removeAttribute("aria-disabled");
  } finally {
    if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    if (link.dataset.downloading === "1") {
      link.textContent = "تنزيل مرة أخرى";
      delete link.dataset.downloading;
      link.removeAttribute("aria-disabled");
    }
  }
});

searchInput?.addEventListener("input", loadApps);
categories?.addEventListener("click", event => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category || "";
  syncCategoryUI();
  loadApps();
});



const appDetailDialog = document.querySelector("#app-detail-dialog");
let selectedDetailApp = null;
async function openAppDetails(app) {
  selectedDetailApp = app;
  document.querySelector("#app-detail-title").textContent = app.name || "تطبيق";
  document.querySelector("#app-detail-category").textContent = app.category || "أخرى";
  document.querySelector("#app-detail-description").textContent = app.description || "لا يوجد شرح متاح حالياً.";
  document.querySelector("#app-detail-version").textContent = "الإصدار: " + (app.version || "غير محدد");
  const developer = document.querySelector("#app-detail-developer");
  if (developer) developer.textContent = "المطوّر: " + (app.developer || "غير محدد");
  const icon = document.querySelector("#app-detail-icon");
  icon.replaceChildren();
  if (app.icon_url && /^https:\/\//i.test(app.icon_url)) {
    const img = document.createElement("img"); img.src = app.icon_url; img.alt = ""; icon.append(img);
  } else icon.textContent = (app.name || "ت").trim().charAt(0);
  const download = document.querySelector("#app-detail-download");
  const hasInternalApk = typeof app.download_url === "string" && app.download_url.startsWith("/api/apps/");
  let externalSource = "";
  try {
    const parsedSource = new URL(app.source_url || "");
    if (parsedSource.protocol === "https:") externalSource = parsedSource.href;
  } catch {}
  const cancelAction = '<button type="button" class="detail-cancel-btn" data-detail-cancel>إلغاء</button>';
  if (hasInternalApk) {
    download.innerHTML = '<p class="link-note">ملف APK متاح من دهب بلاي. بعد التنزيل، يعرض Android خطوة التثبيت وموافقتك.</p><div class="detail-actions"><a class="download-btn install-btn" href="' + escapeHtml(app.download_url) + '">تثبيت</a>' + cancelAction + '</div>';
  } else if (externalSource) {
    const sourceLabel = escapeHtml(app.source_label || "المصدر الخارجي");
    const sourceNote = app.source_kind === "fdroid"
      ? "لماذا يتم توجيهك؟ هذه صفحة التطبيق في F-Droid، وتعرض الإصدار ومتطلبات Android ومعلومات التوقيع قبل التنزيل. تنزيل APK مباشرة من صفحة F-Droid لا يوفّر إشعارات تحديث تلقائية؛ يُنصح بعميل F-Droid لإدارة التحديثات."
      : app.source_kind === "official_web"
        ? "لماذا يتم توجيهك؟ هذا الموقع الرسمي للمطوّر أو اللعبة. قد يوفّر معلومات أو خدمة ويب فقط ولا يقدّم ملف APK؛ زر «تثبيت» يفتح المصدر الرسمي ولا يعني تثبيتاً تلقائياً."
        : "لماذا يتم توجيهك؟ ملف أو صفحة التنزيل موجودة لدى المطوّر نفسه، لذلك نفتح المصدر الرسمي بدلاً من استضافة نسخة غير مصرح بها داخل دهب بلاي.";
    download.innerHTML = '<section class="source-note"><h3>مصدر التنزيل: ' + sourceLabel + '</h3><p>' + escapeHtml(sourceNote) + '</p><p>دهب بلاي لا يحجب هذا الرابط. لكن فتح الموقع وتوفر التنزيل قد يتأثران بالبلد واتصال الإنترنت وسياسات المصدر.</p></section><div class="detail-actions"><a class="download-btn install-btn external-source-btn" href="' + escapeHtml(externalSource) + '" target="_blank" rel="noopener noreferrer">تثبيت</a>' + cancelAction + '</div><p class="link-note">سيُفتح المصدر في صفحة جديدة، وتبقى تفاصيل التطبيق في دهب بلاي.</p>';
  } else {
    download.innerHTML = '<span class="unavailable-download">مصدر التنزيل قيد التحقق، ولن نعرض رابطاً غير موثوق.</span><div class="detail-actions">' + cancelAction + '</div>';
  }
  const form = document.querySelector("#app-review-form");
  const loginNote = document.querySelector("#app-review-login-note");
  const message = document.querySelector("#app-review-message");
  form.hidden = !app.id;
  message.textContent = "";
  if (!app.id) {
    document.querySelector("#app-review-summary").textContent = "التقييمات ستتوفر بعد إدراج نسخة التطبيق المعتمدة في قاعدة المتجر.";
    document.querySelector("#app-review-list").replaceChildren();
    loginNote.textContent = "";
  } else {
    try {
      const [reviewsResponse, sessionResponse] = await Promise.all([
        fetch("/api/apps/" + encodeURIComponent(app.id) + "/reviews"),
        fetch("/api/auth/session", {credentials:"same-origin"})
      ]);
      const reviewsData = await reviewsResponse.json();
      const sessionData = await sessionResponse.json();
      const list = document.querySelector("#app-review-list");
      list.replaceChildren();
      const reviews = Array.isArray(reviewsData.reviews) ? reviewsData.reviews : [];
      document.querySelector("#app-review-summary").textContent =
        (reviewsData.rating || "—") + " من 5 · " + (reviewsData.review_count || 0) + " تقييم";
      for (const review of reviews) {
        const item = document.createElement("article"); item.className = "review-item";
        const head = document.createElement("strong");
        head.textContent = (review.display_name || "مستخدم") + " · " + "★".repeat(Number(review.rating)||0);
        const body = document.createElement("p"); body.textContent = review.review_text || "قيّم التطبيق دون كتابة تعليق.";
        const date = document.createElement("small"); date.textContent = review.created_at || "";
        item.append(head, body, date); list.append(item);
      }
      if (!sessionData.user) {
        form.hidden = true;
        loginNote.textContent = "سجّل الدخول حتى تتمكن من إضافة تقييم أو رأي.";
      } else loginNote.textContent = "يمكن لكل حساب إضافة تقييم واحد وتعديله لاحقاً.";
    } catch {
      document.querySelector("#app-review-summary").textContent = "تعذر تحميل التقييمات حالياً.";
      loginNote.textContent = "";
    }
  }
  if (!appDetailDialog.open) appDetailDialog.showModal();
}
root?.addEventListener("click", event => {
  const trigger = event.target.closest("[data-open-app]");
  const button = event.target.closest("button.details-btn[data-app]");
  const payload = trigger?.dataset.openApp || button?.dataset.app;
  if (!payload) return;
  try { openAppDetails(JSON.parse(payload)); } catch {}
});
root?.addEventListener("keydown", event => {
  const trigger = event.target.closest("[data-open-app]");
  if (!trigger || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  try { openAppDetails(JSON.parse(trigger.dataset.openApp)); } catch {}
});
document.querySelector("#app-detail-close")?.addEventListener("click", () => appDetailDialog?.close());
document.querySelector("#app-detail-download")?.addEventListener("click", event => {
  if (event.target.closest("[data-detail-cancel]")) appDetailDialog?.close();
});
document.querySelector("#app-review-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!selectedDetailApp?.id) return;
  const submit = document.querySelector("#app-review-submit");
  const message = document.querySelector("#app-review-message");
  submit.disabled = true; message.textContent = "جارٍ نشر تقييمك…";
  try {
    const response = await fetch("/api/apps/" + encodeURIComponent(selectedDetailApp.id) + "/reviews", {
      method:"POST", credentials:"same-origin",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({rating:Number(document.querySelector("#app-review-rating").value),review_text:document.querySelector("#app-review-text").value})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر نشر التقييم.");
    message.textContent = "تم حفظ تقييمك.";
    await openAppDetails(selectedDetailApp);
    loadApps();
  } catch(error) { message.textContent = error.message || "حدث خطأ، حاول مجدداً."; }
  finally { submit.disabled = false; }
});


const authDialog = document.querySelector("#auth-dialog");
const authForm = document.querySelector("#auth-form");
const authNameWrap = document.querySelector("#auth-name-wrap");
const authTitle = document.querySelector("#auth-title");
const authSwitch = document.querySelector("#auth-switch");
const authMessage = document.querySelector("#auth-message");
const authSubmit = document.querySelector("#auth-submit");
let authMode = "login";
function setOwnerNavigationVisible(isOwner) {
  document.querySelectorAll("[data-owner-only]").forEach(link => { link.hidden = !isOwner; });
}
async function refreshOwnerNavigation() {
  try {
    const response = await fetch("/api/auth/session", { credentials: "same-origin" });
    const data = await response.json();
    setOwnerNavigationVisible(response.ok && data.user?.role === "owner");
  } catch {
    setOwnerNavigationVisible(false);
  }
}
refreshOwnerNavigation();
function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "register";
  authTitle.textContent = registering ? "إنشاء حساب" : "تسجيل الدخول";
  authNameWrap.hidden = !registering;
  document.querySelector("#auth-password").autocomplete = registering ? "new-password" : "current-password";
  authSubmit.textContent = registering ? "إنشاء الحساب" : "دخول";
  authSwitch.textContent = registering ? "عندي حساب — تسجيل الدخول" : "إنشاء حساب جديد";
  authMessage.textContent = "";
}
document.querySelector("#login")?.addEventListener("click", async () => {
  try {
    const response = await fetch("/api/auth/session");
    const data = await response.json();
    if (data.user) {
      authMessage.textContent = "أهلاً " + (data.user.display_name || "بك") + " — " + data.user.role;
      setAuthMode("login");
      authDialog?.showModal();
      return;
    }
  } catch {}
  setAuthMode("login");
  authDialog?.showModal();
});
authSwitch?.addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
document.querySelector("#auth-cancel")?.addEventListener("click", () => authDialog?.close());
authForm?.addEventListener("submit", async event => {
  event.preventDefault();
  authMessage.textContent = "لحظة...";
  authSubmit.disabled = true;
  const payload = {
    email: document.querySelector("#auth-email").value.trim(),
    password: document.querySelector("#auth-password").value,
    display_name: document.querySelector("#auth-name").value.trim()
  };
  try {
    const response = await fetch("/api/auth/" + authMode, {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر تسجيل الدخول.");
    authMessage.textContent = "تم " + (authMode === "register" ? "إنشاء الحساب" : "تسجيل الدخول") + " بنجاح.";
    document.querySelector("#login").textContent = data.user?.display_name || "حسابي";
    setOwnerNavigationVisible(data.user?.role === "owner");
    setTimeout(() => authDialog?.close(), 900);
  } catch (error) {
    authMessage.textContent = error.message || "صار خطأ. جرّب مرة ثانية.";
  } finally {
    authSubmit.disabled = false;
  }
});


const assistant = document.querySelector("#assistant");
const openBot = document.querySelector("#bot-open");
const closeBot = document.querySelector("#bot-close");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatMessages = document.querySelector("#chat-messages");

function toggleBot(open) {
  assistant?.classList.toggle("open", open);
  openBot?.setAttribute("aria-expanded", String(open));
  if (open) chatInput?.focus();
}
openBot?.addEventListener("click", () => toggleBot(true));
closeBot?.addEventListener("click", () => toggleBot(false));

function addMessage(text, className) {
  const message = document.createElement("p");
  message.className = className;
  message.textContent = text;
  chatMessages.append(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return message;
}

chatForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;
  addMessage(message, "user-message");
  chatInput.value = "";
  const pending = addMessage("عم فكّر...", "bot-message");
  const submit = chatForm.querySelector("button");
  submit.disabled = true;
  try {
    const response = await fetch("/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر الاتصال بالمساعد");
    pending.textContent = data.reply || "ما قدرت أجهز جواب هالمرة.";
  } catch (error) {
    pending.textContent = error.message || "صار خطأ بالاتصال. جرّب مرة ثانية.";
  } finally {
    submit.disabled = false;
    chatInput.focus();
  }
});


const LIBRARY_KEY = "dahab-play-library-v1";
function readLibrary() {
  try {
    const value = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function writeLibrary(items) {
  try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(items)); } catch {}
}
function renderLibrary() {
  const saved = readLibrary();
  const catalog = Array.isArray(window.dahabCatalog) ? window.dahabCatalog : [];
  const libraryRoot = document.querySelector("#library-apps");
  const updatesRoot = document.querySelector("#updates-apps");
  const libraryCount = document.querySelector("#library-count");
  if (libraryCount) libraryCount.textContent = saved.length + " تطبيق";
  const rows = saved.map(item => {
    const latest = catalog.find(app => (item.id && app.id === item.id) || app.name === item.name);
    return {item,latest,hasUpdate:!!(latest && latest.version && item.version && latest.version !== item.version)};
  });
  if (libraryRoot) libraryRoot.innerHTML = rows.length ? rows.map(({item,latest,hasUpdate}) =>
    '<article class="app"><h3>' + escapeHtml(item.name) + '</h3><p class="meta">نسختك المحفوظة: ' + escapeHtml(item.version || "غير محدد") + '</p>' +
    (hasUpdate ? '<p class="update-available">يتوفر إصدار أحدث: ' + escapeHtml(latest.version) + '</p>' : '<p class="meta">لا يوجد تحديث معروف لهذا التطبيق ضمن كتالوج المتجر.</p>') +
    '<button type="button" class="remove-saved-btn" data-remove-app="' + escapeHtml(item.name) + '">إزالة من مكتبتي</button></article>'
  ).join("") : '<article class="empty">لم تحفظ أي تطبيق بعد. استخدم زر «أضف إلى مكتبتي» من بطاقة التطبيق.</article>';
  if (updatesRoot) {
    const updates = rows.filter(row => row.hasUpdate);
    updatesRoot.innerHTML = updates.length ? updates.map(({item,latest}) =>
      '<article class="app"><h3>' + escapeHtml(item.name) + '</h3><p>الإصدار المحفوظ: ' + escapeHtml(item.version) + '</p><p class="update-available">الإصدار المتوفر في المتجر: ' + escapeHtml(latest.version) + '</p></article>'
    ).join("") : '<article class="empty">لا توجد تحديثات للتطبيقات المحفوظة حالياً.</article>';
  }
}
root?.addEventListener("click", event => {
  const saveButton = event.target.closest("button[data-save-app]");
  const removeButton = event.target.closest("button[data-remove-app]");
  if (saveButton) {
    try {
      const app = JSON.parse(saveButton.dataset.saveApp);
      const items = readLibrary().filter(item => item.name !== app.name);
      items.push({id:app.id || "",name:app.name,version:app.version || "",saved_at:new Date().toISOString()});
      writeLibrary(items);
      renderLibrary();
      saveButton.textContent = "أُضيف إلى مكتبتي";
    } catch {}
  }
  if (removeButton) {
    writeLibrary(readLibrary().filter(item => item.name !== removeButton.dataset.removeApp));
    renderLibrary();
  }
});
function closeStoreMenu(){const backdrop=document.querySelector("#menu-backdrop");const toggle=document.querySelector("#menu-toggle");if(backdrop)backdrop.hidden=true;toggle?.setAttribute("aria-expanded","false");}
document.querySelector("#menu-toggle")?.addEventListener("click",()=>{const backdrop=document.querySelector("#menu-backdrop");if(backdrop)backdrop.hidden=false;document.querySelector("#menu-toggle")?.setAttribute("aria-expanded","true");});
document.querySelector("#menu-close")?.addEventListener("click",closeStoreMenu);
document.querySelector("#menu-backdrop")?.addEventListener("click",event=>{if(event.target.id==="menu-backdrop")closeStoreMenu();});
document.querySelectorAll(".view-button[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    const main = document.querySelector(".store-content main");
    const library = document.querySelector("#library-panel");
    const updates = document.querySelector("#updates-panel");
    const points = document.querySelector("#points-panel");
    if (!main) return;
    [...main.children].forEach(child => {
      if (child === library) child.hidden = view !== "library";
      else if (child === updates) child.hidden = view !== "updates";
      else if (child === points) child.hidden = view !== "points";
      else child.hidden = view !== "home";
    });
    document.querySelectorAll(".view-button[data-view]").forEach(item => item.classList.toggle("active", item.dataset.view === view));
    if (view === "library" || view === "updates") renderLibrary();
    closeStoreMenu();
    window.scrollTo({top:0,behavior:"smooth"});
  });
});
renderLibrary();

loadApps();


const advertiseDialog = document.querySelector("#advertise-dialog");
const advertiseForm = document.querySelector("#advertise-form");
const advertiseMessage = document.querySelector("#advertise-message");
const advertiseSubmit = document.querySelector("#advertise-submit");
document.querySelector("#advertise-open")?.addEventListener("click", () => advertiseDialog?.showModal());
document.querySelector("#advertise-open-bottom")?.addEventListener("click", () => advertiseDialog?.showModal());
document.querySelector("#advertise-cancel")?.addEventListener("click", () => advertiseDialog?.close());
advertiseForm?.addEventListener("submit", async event => {
  event.preventDefault();
  advertiseSubmit.disabled = true;
  advertiseMessage.textContent = "عم نرسل طلبك...";
  const form = new FormData(advertiseForm);
  const payload = Object.fromEntries(form.entries());
  try {
    const response = await fetch("/api/advertising/inquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر إرسال الطلب.");
    advertiseMessage.textContent = data.message;
    advertiseForm.reset();
  } catch (error) {
    advertiseMessage.textContent = error.message || "صار خطأ. جرّب مرة ثانية.";
  } finally {
    advertiseSubmit.disabled = false;
  }
});
