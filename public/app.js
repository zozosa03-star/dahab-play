const root = document.querySelector("#apps");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const categories = document.querySelector("#categories");
const year = document.querySelector("#year");
let activeCategory = "تواصل";
let currentView = "home";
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

if (location.pathname === "/" || location.pathname === "/index.html") {
  fetch("/api/visit", { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => {});
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

const officialCompanyApps = [
  {name:"Facebook",category:"تواصل",developer:"Meta",package_name:"com.facebook.katana",description:"تطبيق التواصل الاجتماعي الرسمي لمشاركة المنشورات والصور ومتابعة الأصدقاء والصفحات.",icon_url:"/api/playstore/icon?id=com.facebook.katana",source_url:"https://www.facebook.com/",source_kind:"official_web",source_label:"موقع Facebook الرسمي",source_reason:"نوجّهك إلى موقع Meta الرسمي للوصول إلى خيار التطبيق الذي توفره الشركة لجهازك، بدلاً من توزيع APK غير موثّق."},
  {name:"Facebook Lite",category:"تواصل",developer:"Meta",package_name:"com.facebook.lite",description:"نسخة خفيفة من Facebook مصممة لاستهلاك بيانات ومساحة أقل والعمل بكفاءة على الهواتف محدودة الموارد.",icon_url:"/api/playstore/icon?id=com.facebook.lite",source_url:"https://www.facebook.com/lite/",source_kind:"official_web",source_label:"صفحة Facebook Lite الرسمية",source_reason:"نوجّهك إلى صفحة Meta الرسمية للوصول إلى النسخة المتاحة لجهازك ومنطقتك، ولا نستضيف APK غير موثّق."},
  {name:"Messenger",category:"تواصل",developer:"Meta",package_name:"com.facebook.orca",description:"تطبيق المراسلة الرسمي من Meta للمحادثات والمكالمات ومشاركة الصور والملفات.",icon_url:"/api/playstore/icon?id=com.facebook.orca",source_url:"https://www.messenger.com/",source_kind:"official_web",source_label:"موقع Messenger الرسمي",source_reason:"نوجّهك إلى موقع Messenger الرسمي للوصول إلى النسخة التي توفرها الشركة لجهازك، بدلاً من توزيع APK غير موثّق."},
  {name:"Instagram",category:"تواصل",developer:"Meta",package_name:"com.instagram.android",description:"تطبيق مشاركة الصور والفيديوهات والقصص والتواصل مع الأشخاص والمبدعين.",icon_url:"/api/playstore/icon?id=com.instagram.android",source_url:"https://www.instagram.com/",source_kind:"official_web",source_label:"موقع Instagram الرسمي",source_reason:"نوجّهك إلى موقع Instagram الرسمي لأن دهب بلاي لا يستضيف ملف APK غير موثّق. تابع خيار تنزيل التطبيق من المصدر الرسمي."},
  {name:"WhatsApp Messenger",category:"تواصل",developer:"WhatsApp LLC",package_name:"com.whatsapp",description:"تطبيق مراسلة ومكالمات خاصة لمشاركة الرسائل والصور والملفات مع جهات الاتصال.",icon_url:"/api/playstore/icon?id=com.whatsapp",source_url:"https://www.whatsapp.com/android/",source_kind:"official_web",source_label:"صفحة تنزيل WhatsApp الرسمية لأندرويد",source_reason:"هذا رابط صفحة WhatsApp الرسمية لأندرويد. نوجّهك إليها حتى تحصل على النسخة المنشورة من الشركة مباشرةً بدلاً من ملف APK من طرف ثالث."},
  {name:"YouTube",category:"ترفيه",developer:"Google LLC",package_name:"com.google.android.youtube",description:"منصة الفيديو الرسمية لمشاهدة المحتوى والقنوات والبثوث ومتابعة صناع المحتوى.",icon_url:"/api/playstore/icon?id=com.google.android.youtube",source_url:"https://www.youtube.com/",source_kind:"official_web",source_label:"موقع YouTube الرسمي",source_reason:"نوجّهك إلى موقع YouTube الرسمي. لا نعرض ملف APK غير موثّق؛ استخدم خيار التطبيق أو التنزيل الذي توفره الشركة لجهازك."},
  {name:"PUBG Mobile",category:"ألعاب",developer:"Tencent Games",package_name:"com.tencent.ig",description:"لعبة باتل رويال متعددة اللاعبين؛ يوفّر الموقع الرسمي معلومات اللعبة وروابط التنزيل المعتمدة حسب المنطقة والجهاز.",icon_url:"/api/playstore/icon?id=com.tencent.ig",source_url:"https://www.pubgmobile.com/",source_kind:"official_web",source_label:"موقع PUBG MOBILE الرسمي",source_reason:"نوجّهك إلى موقع PUBG MOBILE الرسمي للحصول على رابط التنزيل المتاح لمنطقتك وجهازك، وتجنّب ملفات APK المعدّلة أو غير الموثّقة."},
  {name:"Clash of Clans",category:"ألعاب",developer:"Supercell",package_name:"com.supercell.clashofclans",description:"لعبة استراتيجية لبناء القرية وتطوير الجيش والانضمام إلى العشائر وخوض المعارك.",icon_url:"/api/playstore/icon?id=com.supercell.clashofclans",source_url:"https://supercell.com/en/games/clashofclans/",source_kind:"official_web",source_label:"صفحة Clash of Clans الرسمية",source_reason:"نوجّهك إلى صفحة Supercell الرسمية لمعرفة طريقة الحصول على اللعبة للمنصة والمنطقة المدعومتين، دون استضافة نسخة غير مصرّح بها."},
  {name:"Free Fire",category:"ألعاب",developer:"Garena",package_name:"com.dts.freefireth",description:"لعبة باتل رويال سريعة متعددة اللاعبين من Garena.",icon_url:"/api/playstore/icon?id=com.dts.freefireth",source_url:"https://ff.garena.com/",source_kind:"official_web",source_label:"موقع Free Fire الرسمي",source_reason:"نوجّهك إلى موقع Garena الرسمي للوصول إلى خيار التنزيل الصحيح حسب بلدك وجهازك، بدلاً من ملف APK غير موثّق."}
,
  {name:"Google Maps",category:"سفر",developer:"Google LLC",package_name:"com.google.android.apps.maps",description:"خرائط وملاحة للعثور على الأماكن والاتجاهات ومعلومات الطرق.",icon_url:"/api/playstore/icon?id=com.google.android.apps.maps",source_url:"https://maps.google.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Google Maps",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Gmail",category:"تواصل",developer:"Google LLC",package_name:"com.google.android.gm",description:"بريد إلكتروني لإرسال الرسائل وتنظيم البريد وإدارة الحسابات.",icon_url:"/api/playstore/icon?id=com.google.android.gm",source_url:"https://mail.google.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Gmail",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Google Drive",category:"أدوات",developer:"Google LLC",package_name:"com.google.android.apps.docs",description:"حفظ الملفات والمستندات ومزامنتها ومشاركتها عبر الإنترنت.",icon_url:"/api/playstore/icon?id=com.google.android.apps.docs",source_url:"https://drive.google.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Google Drive",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Google Translate",category:"تعليم",developer:"Google LLC",package_name:"com.google.android.apps.translate",description:"ترجمة النصوص والمواقع والمحادثات بين لغات متعددة.",icon_url:"/api/playstore/icon?id=com.google.android.apps.translate",source_url:"https://translate.google.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Google Translate",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Google Photos",category:"تعديل",developer:"Google LLC",package_name:"com.google.android.apps.photos",description:"تنظيم الصور والفيديوهات ونسخها احتياطياً وإجراء تعديلات أساسية.",icon_url:"/api/playstore/icon?id=com.google.android.apps.photos",source_url:"https://photos.google.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Google Photos",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Google Chrome",category:"أدوات",developer:"Google LLC",package_name:"com.android.chrome",description:"متصفح ويب سريع مع مزامنة الإشارات وكلمات المرور بين الأجهزة.",icon_url:"/api/playstore/icon?id=com.android.chrome",source_url:"https://www.google.com/chrome/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Google Chrome",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Telegram",category:"تواصل",developer:"Telegram FZ-LLC",package_name:"org.telegram.messenger",description:"مراسلة سحابية مع مجموعات وقنوات ومكالمات ومشاركة الملفات.",icon_url:"/api/playstore/icon?id=org.telegram.messenger",source_url:"https://telegram.org/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Telegram",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Signal",category:"تواصل",developer:"Signal Foundation",package_name:"org.thoughtcrime.securesms",description:"تطبيق مراسلة ومكالمات يركز على الخصوصية والتشفير التام.",icon_url:"/api/playstore/icon?id=org.thoughtcrime.securesms",source_url:"https://signal.org/android/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Signal",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Zoom Workplace",category:"خدمات",developer:"Zoom Communications",package_name:"us.zoom.videomeetings",description:"اجتماعات فيديو ومكالمات ومشاركة شاشة للعمل والدراسة.",icon_url:"/api/playstore/icon?id=us.zoom.videomeetings",source_url:"https://zoom.us/download",source_kind:"official_web",source_label:"الموقع الرسمي لـ Zoom Workplace",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Spotify",category:"ترفيه",developer:"Spotify AB",package_name:"com.spotify.music",description:"استماع إلى الموسيقى والبودكاست وفق التوفر في بلدك.",icon_url:"/api/playstore/icon?id=com.spotify.music",source_url:"https://www.spotify.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Spotify",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"TikTok",category:"ترفيه",developer:"TikTok Ltd.",package_name:"com.zhiliaoapp.musically",description:"منصة لمشاهدة وإنشاء ومشاركة مقاطع الفيديو القصيرة.",icon_url:"/api/playstore/icon?id=com.zhiliaoapp.musically",source_url:"https://www.tiktok.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ TikTok",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Discord",category:"تواصل",developer:"Discord Inc.",package_name:"com.discord",description:"مجتمعات ومحادثات صوتية ونصية ومكالمات ومشاركة محتوى.",icon_url:"/api/playstore/icon?id=com.discord",source_url:"https://discord.com/download",source_kind:"official_web",source_label:"الموقع الرسمي لـ Discord",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Canva",category:"تعديل",developer:"Canva Pty Ltd",package_name:"com.canva.editor",description:"تصميم منشورات وعروض وسير ذاتية ومحتوى بصري بسهولة.",icon_url:"/api/playstore/icon?id=com.canva.editor",source_url:"https://www.canva.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Canva",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"ChatGPT",category:"أدوات",developer:"OpenAI",package_name:"com.openai.chatgpt",description:"مساعد ذكاء اصطناعي للشرح والكتابة والتلخيص وتوليد الأفكار.",icon_url:"/api/playstore/icon?id=com.openai.chatgpt",source_url:"https://chatgpt.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ ChatGPT",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Firefox",category:"أدوات",developer:"Mozilla",package_name:"org.mozilla.firefox",description:"متصفح ويب من موزيلا مع أدوات خصوصية ومزامنة.",icon_url:"/api/playstore/icon?id=org.mozilla.firefox",source_url:"https://www.mozilla.org/firefox/browsers/mobile/android/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Firefox",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"VLC",category:"ترفيه",developer:"VideoLAN",package_name:"org.videolan.vlc",description:"مشغل وسائط مفتوح المصدر لتشغيل صيغ صوت وفيديو كثيرة.",icon_url:"/api/playstore/icon?id=org.videolan.vlc",source_url:"https://www.videolan.org/vlc/download-android.html",source_kind:"official_web",source_label:"الموقع الرسمي لـ VLC",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Wikipedia",category:"كتب",developer:"Wikimedia Foundation",package_name:"org.wikipedia",description:"موسوعة حرة للبحث والقراءة في موضوعات ومقالات متنوعة.",icon_url:"/api/playstore/icon?id=org.wikipedia",source_url:"https://www.wikipedia.org/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Wikipedia",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Khan Academy",category:"تعليم",developer:"Khan Academy",package_name:"org.khanacademy.android",description:"دروس وتمارين مجانية في الرياضيات والعلوم ومواد دراسية أخرى.",icon_url:"/api/playstore/icon?id=org.khanacademy.android",source_url:"https://www.khanacademy.org/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Khan Academy",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Duolingo",category:"تعليم",developer:"Duolingo",package_name:"com.duolingo",description:"تعلم اللغات من خلال دروس قصيرة وتمارين تفاعلية.",icon_url:"/api/playstore/icon?id=com.duolingo",source_url:"https://www.duolingo.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Duolingo",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Microsoft Teams",category:"خدمات",developer:"Microsoft",package_name:"com.microsoft.teams",description:"اجتماعات ومحادثات وتعاون للمدارس وفرق العمل.",icon_url:"/api/playstore/icon?id=com.microsoft.teams",source_url:"https://www.microsoft.com/microsoft-teams/download-app",source_kind:"official_web",source_label:"الموقع الرسمي لـ Microsoft Teams",source_reason:"هذا رابط الشركة أو المشروع الرسمي. دهب بلاي يوجّهك للمصدر الأصلي ولا يوزّع ملف APK غير موثّق."},
  {name:"Roblox",category:"ألعاب",developer:"Roblox Corporation",package_name:"com.roblox.client",description:"منصة ألعاب وتجارب تفاعلية يبتكرها اللاعبون ويشاركونها مع الأصدقاء.",icon_url:"/api/playstore/icon?id=com.roblox.client",source_url:"https://www.roblox.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Roblox",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Asphalt Legends",category:"ألعاب",developer:"Gameloft",package_name:"com.gameloft.android.ANMP.GloftA9HM",description:"سباقات سيارات أركيد سريعة مع سيارات مرخّصة ومسارات عالمية.",icon_url:"/api/playstore/icon?id=com.gameloft.android.ANMP.GloftA9HM",source_url:"https://asphaltlegends.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Asphalt Legends",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"EA SPORTS FC Mobile",category:"ألعاب",developer:"Electronic Arts",package_name:"com.ea.gp.fifamobile",description:"كرة قدم على الهاتف مع فرق ولاعبين ومباريات وأطوار تنافسية.",icon_url:"/api/playstore/icon?id=com.ea.gp.fifamobile",source_url:"https://www.ea.com/games/ea-sports-fc/fc-mobile",source_kind:"official_web",source_label:"الموقع الرسمي لـ EA SPORTS FC Mobile",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Brawl Stars",category:"ألعاب",developer:"Supercell",package_name:"com.supercell.brawlstars",description:"معارك جماعية سريعة بأبطال متنوعين وأطوار لعب متعددة.",icon_url:"/api/playstore/icon?id=com.supercell.brawlstars",source_url:"https://supercell.com/en/games/brawlstars/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Brawl Stars",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Subway Surfers",category:"ألعاب",developer:"SYBO",package_name:"com.kiloo.subwaysurf",description:"اركض وتفادَ القطارات والعوائق واجمع العملات في مغامرة لا تنتهي.",icon_url:"/api/playstore/icon?id=com.kiloo.subwaysurf",source_url:"https://sybogames.com/games/subway-surfers/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Subway Surfers",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Candy Crush Saga",category:"ألعاب",developer:"King",package_name:"com.king.candycrushsaga",description:"لعبة ألغاز مطابقة الحلوى بمئات المراحل والتحديات.",icon_url:"/api/playstore/icon?id=com.king.candycrushsaga",source_url:"https://www.king.com/game/candycrush",source_kind:"official_web",source_label:"الموقع الرسمي لـ Candy Crush Saga",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Hill Climb Racing 2",category:"ألعاب",developer:"Fingersoft",package_name:"com.fingersoft.hillclimb2",description:"سباقات ومراحل فيزياء ممتعة مع تطوير المركبات والتحديات.",icon_url:"/api/playstore/icon?id=com.fingersoft.hillclimb2",source_url:"https://www.fingersoft.com/games/hill-climb-racing-2/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Hill Climb Racing 2",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Among Us",category:"ألعاب",developer:"Innersloth",package_name:"com.innersloth.spacemafia",description:"لعبة جماعية للاستنتاج والخداع وكشف المحتال بين أفراد الطاقم.",icon_url:"/api/playstore/icon?id=com.innersloth.spacemafia",source_url:"https://www.innersloth.com/games/among-us/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Among Us",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Mobile Legends: Bang Bang",category:"ألعاب",developer:"MOONTON",package_name:"com.mobile.legends",description:"معارك MOBA جماعية بخمسة لاعبين ضد خمسة وأبطال بمهارات مختلفة.",icon_url:"/api/playstore/icon?id=com.mobile.legends",source_url:"https://www.mobilelegends.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Mobile Legends: Bang Bang",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Call of Duty: Mobile",category:"ألعاب",developer:"Activision",package_name:"com.activision.callofduty.shooter",description:"تصويب ومنافسات جماعية وأطوار متعددة على الهاتف.",icon_url:"/api/playstore/icon?id=com.activision.callofduty.shooter",source_url:"https://www.callofduty.com/mobile",source_kind:"official_web",source_label:"الموقع الرسمي لـ Call of Duty: Mobile",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Stumble Guys",category:"ألعاب",developer:"Scopely",package_name:"com.kitkagames.fallbuddies",description:"سباقات عوائق جماعية مضحكة حتى يبقى لاعب واحد في النهاية.",icon_url:"/api/playstore/icon?id=com.kitkagames.fallbuddies",source_url:"https://www.stumbleguys.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Stumble Guys",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},
  {name:"Brave Browser",category:"أدوات",developer:"Brave Software",package_name:"com.brave.browser",description:"Brave Browser تطبيق رسمي من Brave Software. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.brave.browser",source_url:"https://brave.com/download/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Brave Browser",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Proton Mail",category:"تواصل",developer:"Proton AG",package_name:"ch.protonmail.android",description:"Proton Mail تطبيق رسمي من Proton AG. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=ch.protonmail.android",source_url:"https://proton.me/mail",source_kind:"official_web",source_label:"الموقع الرسمي لـ Proton Mail",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Proton VPN",category:"أدوات",developer:"Proton AG",package_name:"ch.protonvpn.android",description:"Proton VPN تطبيق رسمي من Proton AG. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=ch.protonvpn.android",source_url:"https://protonvpn.com/download",source_kind:"official_web",source_label:"الموقع الرسمي لـ Proton VPN",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Bitwarden",category:"أدوات",developer:"Bitwarden Inc.",package_name:"com.x8bit.bitwarden",description:"Bitwarden تطبيق رسمي من Bitwarden Inc.. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.x8bit.bitwarden",source_url:"https://bitwarden.com/download/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Bitwarden",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Microsoft 365",category:"أدوات",developer:"Microsoft Corporation",package_name:"com.microsoft.office.officehubrow",description:"Microsoft 365 تطبيق رسمي من Microsoft Corporation. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.microsoft.office.officehubrow",source_url:"https://www.microsoft.com/microsoft-365/mobile",source_kind:"official_web",source_label:"الموقع الرسمي لـ Microsoft 365",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Adobe Acrobat Reader",category:"أدوات",developer:"Adobe",package_name:"com.adobe.reader",description:"Adobe Acrobat Reader تطبيق رسمي من Adobe. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.adobe.reader",source_url:"https://www.adobe.com/acrobat/mobile/acrobat-reader.html",source_kind:"official_web",source_label:"الموقع الرسمي لـ Adobe Acrobat Reader",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Google Meet",category:"تواصل",developer:"Google LLC",package_name:"com.google.android.apps.tachyon",description:"Google Meet تطبيق رسمي من Google LLC. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.google.android.apps.tachyon",source_url:"https://meet.google.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Google Meet",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Amazon Shopping",category:"تسوق",developer:"Amazon",package_name:"com.amazon.mShop.android.shopping",description:"Amazon Shopping تطبيق رسمي من Amazon. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.amazon.mShop.android.shopping",source_url:"https://www.amazon.com/gp/aw",source_kind:"official_web",source_label:"الموقع الرسمي لـ Amazon Shopping",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Shazam",category:"ترفيه",developer:"Apple",package_name:"com.shazam.android",description:"Shazam تطبيق رسمي من Apple. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=com.shazam.android",source_url:"https://www.shazam.com/apps",source_kind:"official_web",source_label:"الموقع الرسمي لـ Shazam",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Notion",category:"أدوات",developer:"Notion Labs, Inc.",package_name:"notion.id",description:"Notion تطبيق رسمي من Notion Labs, Inc.. افتح الموقع الرسمي لمعرفة النسخة المتاحة لجهازك.",icon_url:"/api/playstore/icon?id=notion.id",source_url:"https://www.notion.com/product",source_kind:"official_web",source_label:"الموقع الرسمي لـ Notion",source_reason:"نوجّهك إلى موقع المطوّر الرسمي للتحقق من النسخة المتاحة لجهازك، ولا نستضيف ملف APK غير موثّق."},
  {name:"Pokémon GO",category:"ألعاب",developer:"Niantic",package_name:"com.nianticlabs.pokemongo",description:"استكشف العالم الحقيقي والتقط البوكيمونات وشارك في الغارات.",icon_url:"/api/playstore/icon?id=com.nianticlabs.pokemongo",source_url:"https://pokemongolive.com/",source_kind:"official_web",source_label:"الموقع الرسمي لـ Pokémon GO",source_reason:"التنزيل من المصدر الرسمي للعبة؛ لا يوزّع دهب بلاي ملفات APK غير موثّقة."},

  {name:"Microsoft Outlook",category:"تواصل",developer:"Microsoft Corporation",description:"إدارة البريد الإلكتروني والتقويم وجهات الاتصال من Microsoft.",package_name:"com.microsoft.office.outlook",icon_url:"/api/playstore/icon?id=com.microsoft.office.outlook",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.office.outlook",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"OneDrive",category:"أدوات",developer:"Microsoft Corporation",description:"تخزين الملفات والصور ونسخها احتياطياً ومزامنتها عبر الأجهزة.",package_name:"com.microsoft.skydrive",icon_url:"/api/playstore/icon?id=com.microsoft.skydrive",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.skydrive",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"LinkedIn",category:"خدمات",developer:"LinkedIn Corporation",description:"شبكة مهنية للوظائف والتواصل وبناء العلاقات ومتابعة الشركات.",package_name:"com.linkedin.android",icon_url:"/api/playstore/icon?id=com.linkedin.android",source_url:"https://play.google.com/store/apps/details?id=com.linkedin.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Pinterest",category:"تعديل",developer:"Pinterest",description:"اكتشاف الأفكار وحفظ الصور والإلهام للمشاريع والتصميم.",package_name:"com.pinterest",icon_url:"/api/playstore/icon?id=com.pinterest",source_url:"https://play.google.com/store/apps/details?id=com.pinterest",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Reddit",category:"تواصل",developer:"Reddit Inc.",description:"مجتمعات للنقاش ومشاركة الأخبار والأسئلة والاهتمامات.",package_name:"com.reddit.frontpage",icon_url:"/api/playstore/icon?id=com.reddit.frontpage",source_url:"https://play.google.com/store/apps/details?id=com.reddit.frontpage",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Dropbox",category:"أدوات",developer:"Dropbox, Inc.",description:"حفظ الملفات ومزامنتها ومشاركتها والوصول إليها من الهاتف.",package_name:"com.dropbox.android",icon_url:"/api/playstore/icon?id=com.dropbox.android",source_url:"https://play.google.com/store/apps/details?id=com.dropbox.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Trello",category:"أدوات",developer:"Atlassian",description:"تنظيم المشاريع والمهام باستخدام اللوحات والقوائم والبطاقات.",package_name:"com.trello",icon_url:"/api/playstore/icon?id=com.trello",source_url:"https://play.google.com/store/apps/details?id=com.trello",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Todoist",category:"أدوات",developer:"Doist Inc.",description:"قوائم مهام وتذكيرات وتنظيم الأعمال والخطط اليومية.",package_name:"com.todoist",icon_url:"/api/playstore/icon?id=com.todoist",source_url:"https://play.google.com/store/apps/details?id=com.todoist",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Slack",category:"تواصل",developer:"Salesforce",description:"محادثات فرق العمل والقنوات ومشاركة الملفات والتكاملات.",package_name:"com.Slack",icon_url:"/api/playstore/icon?id=com.Slack",source_url:"https://play.google.com/store/apps/details?id=com.Slack",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Netflix",category:"ترفيه",developer:"Netflix, Inc.",description:"مشاهدة الأفلام والمسلسلات والبرامج عبر الاشتراك.",package_name:"com.netflix.mediaclient",icon_url:"/api/playstore/icon?id=com.netflix.mediaclient",source_url:"https://play.google.com/store/apps/details?id=com.netflix.mediaclient",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Twitch",category:"ترفيه",developer:"Twitch Interactive, Inc.",description:"مشاهدة البث المباشر للألعاب والمحتوى والتفاعل مع المجتمعات.",package_name:"tv.twitch.android.app",icon_url:"/api/playstore/icon?id=tv.twitch.android.app",source_url:"https://play.google.com/store/apps/details?id=tv.twitch.android.app",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"SoundCloud",category:"ترفيه",developer:"SoundCloud Global Limited",description:"اكتشاف الموسيقى والمقاطع الصوتية ومتابعة الفنانين.",package_name:"com.soundcloud.android",icon_url:"/api/playstore/icon?id=com.soundcloud.android",source_url:"https://play.google.com/store/apps/details?id=com.soundcloud.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Temple Run 2",category:"ألعاب",developer:"Imangi Studios",description:"اركض وتجاوز العقبات واجمع الكنوز في مغامرة لا نهائية.",package_name:"com.imangi.templerun2",icon_url:"/api/playstore/icon?id=com.imangi.templerun2",source_url:"https://play.google.com/store/apps/details?id=com.imangi.templerun2",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Angry Birds 2",category:"ألعاب",developer:"Rovio Entertainment",description:"أطلق الطيور لهدم الأبراج واجتز مراحل الألغاز والتحديات.",package_name:"com.rovio.baba",icon_url:"/api/playstore/icon?id=com.rovio.baba",source_url:"https://play.google.com/store/apps/details?id=com.rovio.baba",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Plants vs. Zombies 2",category:"ألعاب",developer:"Electronic Arts",description:"دافع عن الحديقة باستخدام النباتات في معارك استراتيجية ضد الزومبي.",package_name:"com.ea.game.pvz2_row",icon_url:"/api/playstore/icon?id=com.ea.game.pvz2_row",source_url:"https://play.google.com/store/apps/details?id=com.ea.game.pvz2_row",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"8 Ball Pool",category:"ألعاب",developer:"Miniclip",description:"لعبة بلياردو تنافسية والعب مباريات فردية أو عبر الإنترنت.",package_name:"com.miniclip.eightballpool",icon_url:"/api/playstore/icon?id=com.miniclip.eightballpool",source_url:"https://play.google.com/store/apps/details?id=com.miniclip.eightballpool",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Gardenscapes",category:"ألعاب",developer:"Playrix",description:"حل ألغاز المطابقة وجدّد الحديقة واكتشف قصتها.",package_name:"com.playrix.gardenscapes",icon_url:"/api/playstore/icon?id=com.playrix.gardenscapes",source_url:"https://play.google.com/store/apps/details?id=com.playrix.gardenscapes",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Homescapes",category:"ألعاب",developer:"Playrix",description:"حل ألغاز المطابقة وساعد أوستن في تجديد المنزل.",package_name:"com.playrix.homescapes",icon_url:"/api/playstore/icon?id=com.playrix.homescapes",source_url:"https://play.google.com/store/apps/details?id=com.playrix.homescapes",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Fruit Ninja",category:"ألعاب",developer:"Halfbrick Studios",description:"اقطع الفواكه وتجنب القنابل في لعبة أركيد سريعة.",package_name:"com.halfbrick.fruitninja",icon_url:"/api/playstore/icon?id=com.halfbrick.fruitninja",source_url:"https://play.google.com/store/apps/details?id=com.halfbrick.fruitninja",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Jetpack Joyride",category:"ألعاب",developer:"Halfbrick Studios",description:"انطلق بحقيبة نفاثة وتفادَ الفخاخ واجمع العملات.",package_name:"com.halfbrick.jetpackjoyride",icon_url:"/api/playstore/icon?id=com.halfbrick.jetpackjoyride",source_url:"https://play.google.com/store/apps/details?id=com.halfbrick.jetpackjoyride",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Hay Day",category:"ألعاب",developer:"Supercell",description:"أنشئ مزرعتك وازرع المحاصيل وربّ الحيوانات وتاجر مع الجيران.",package_name:"com.supercell.hayday",icon_url:"/api/playstore/icon?id=com.supercell.hayday",source_url:"https://play.google.com/store/apps/details?id=com.supercell.hayday",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Township",category:"ألعاب",developer:"Playrix",description:"ابنِ مدينة ومزرعة ووسّع مجتمعك عبر الإنتاج والتجارة.",package_name:"com.playrix.township",icon_url:"/api/playstore/icon?id=com.playrix.township",source_url:"https://play.google.com/store/apps/details?id=com.playrix.township",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Royal Match",category:"ألعاب",developer:"Dream Games",description:"حل ألغاز مطابقة الألوان وساعد الملك على تجديد القصر.",package_name:"com.dreamgames.royalmatch",icon_url:"/api/playstore/icon?id=com.dreamgames.royalmatch",source_url:"https://play.google.com/store/apps/details?id=com.dreamgames.royalmatch",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Toon Blast",category:"ألعاب",developer:"Peak Games",description:"فجّر مكعبات الألوان واجتز مراحل الألغاز الكرتونية.",package_name:"net.peakgames.toonblast",icon_url:"/api/playstore/icon?id=net.peakgames.toonblast",source_url:"https://play.google.com/store/apps/details?id=net.peakgames.toonblast",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Minion Rush",category:"ألعاب",developer:"Gameloft",description:"اركض مع المينيون واجمع الموز وتجاوز العقبات في عوالم متنوعة.",package_name:"com.gameloft.android.ANMP.GloftDMHM",icon_url:"/api/playstore/icon?id=com.gameloft.android.ANMP.GloftDMHM",source_url:"https://play.google.com/store/apps/details?id=com.gameloft.android.ANMP.GloftDMHM",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},

  {name:"Zombie Tsunami",category:"ألعاب",developer:"Mobigame",description:"حوّل المارة إلى زومبي واجمع الحشود وتجاوز العقبات.",package_name:"net.mobigame.zombietsunami",icon_url:"/api/playstore/icon?id=net.mobigame.zombietsunami",source_url:"https://play.google.com/store/apps/details?id=net.mobigame.zombietsunami",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Bad Piggies",category:"ألعاب",developer:"Rovio Entertainment",description:"صمّم مركبات غريبة لمساعدة الخنازير على الوصول إلى الهدف.",package_name:"com.rovio.BadPiggies",icon_url:"/api/playstore/icon?id=com.rovio.BadPiggies",source_url:"https://play.google.com/store/apps/details?id=com.rovio.BadPiggies",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Angry Birds Friends",category:"ألعاب",developer:"Rovio Entertainment",description:"تحديات تصويب الطيور ومنافسات أسبوعية مع الأصدقاء.",package_name:"com.rovio.angrybirdsfriends",icon_url:"/api/playstore/icon?id=com.rovio.angrybirdsfriends",source_url:"https://play.google.com/store/apps/details?id=com.rovio.angrybirdsfriends",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Fishdom",category:"ألعاب",developer:"Playrix",description:"حل ألغاز المطابقة وصمّم أحواض أسماكك وزيّنها.",package_name:"com.playrix.fishdomdd.gplay",icon_url:"/api/playstore/icon?id=com.playrix.fishdomdd.gplay",source_url:"https://play.google.com/store/apps/details?id=com.playrix.fishdomdd.gplay",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Sonic Dash",category:"ألعاب",developer:"SEGA",description:"اركض بسرعة مع Sonic وأصدقائه وتفادَ العقبات.",package_name:"com.sega.sonicdash",icon_url:"/api/playstore/icon?id=com.sega.sonicdash",source_url:"https://play.google.com/store/apps/details?id=com.sega.sonicdash",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Smash Hit",category:"ألعاب",developer:"Mediocre",description:"حطّم العوائق الزجاجية بتوقيت دقيق في تجربة إيقاعية.",package_name:"com.mediocre.smashhit",icon_url:"/api/playstore/icon?id=com.mediocre.smashhit",source_url:"https://play.google.com/store/apps/details?id=com.mediocre.smashhit",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"My Talking Tom",category:"ألعاب",developer:"Outfit7",description:"اعتنِ بالقط توم وأطعمه والعب معه وخصص مظهره.",package_name:"com.outfit7.mytalkingtomfree",icon_url:"/api/playstore/icon?id=com.outfit7.mytalkingtomfree",source_url:"https://play.google.com/store/apps/details?id=com.outfit7.mytalkingtomfree",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"My Talking Tom 2",category:"ألعاب",developer:"Outfit7",description:"اعتنِ بتوم في مغامرات جديدة وألعاب صغيرة وتخصيصات.",package_name:"com.outfit7.mytalkingtom2",icon_url:"/api/playstore/icon?id=com.outfit7.mytalkingtom2",source_url:"https://play.google.com/store/apps/details?id=com.outfit7.mytalkingtom2",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Talking Tom Gold Run",category:"ألعاب",developer:"Outfit7",description:"اركض واجمع الذهب وطارد اللص في مراحل مليئة بالعقبات.",package_name:"com.outfit7.talkingtomgoldrun",icon_url:"/api/playstore/icon?id=com.outfit7.talkingtomgoldrun",source_url:"https://play.google.com/store/apps/details?id=com.outfit7.talkingtomgoldrun",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Dragon City",category:"ألعاب",developer:"Socialpoint",description:"اجمع التنانين وربّها ودرّبها وخض معارك استراتيجية.",package_name:"com.socialpoint.DragonCity",icon_url:"/api/playstore/icon?id=com.socialpoint.DragonCity",source_url:"https://play.google.com/store/apps/details?id=com.socialpoint.DragonCity",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Hungry Shark Evolution",category:"ألعاب",developer:"Ubisoft",description:"تحكم بقرش جائع واستكشف المحيط والتهم الكائنات للبقاء.",package_name:"com.fgol.HungrySharkEvolution",icon_url:"/api/playstore/icon?id=com.fgol.HungrySharkEvolution",source_url:"https://play.google.com/store/apps/details?id=com.fgol.HungrySharkEvolution",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Golf Battle",category:"ألعاب",developer:"Miniclip",description:"نافس لاعبين آخرين في جولات غولف مصغّرة سريعة.",package_name:"com.moonactive.golfbattle",icon_url:"/api/playstore/icon?id=com.moonactive.golfbattle",source_url:"https://play.google.com/store/apps/details?id=com.moonactive.golfbattle",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Carrom Pool",category:"ألعاب",developer:"Miniclip",description:"العب الكاروم ضد الأصدقاء أو لاعبين من حول العالم.",package_name:"com.miniclip.carrom",icon_url:"/api/playstore/icon?id=com.miniclip.carrom",source_url:"https://play.google.com/store/apps/details?id=com.miniclip.carrom",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Red Ball 4",category:"ألعاب",developer:"FDG Entertainment",description:"اقفز وتدحرج عبر مراحل منصات مليئة بالألغاز والعقبات.",package_name:"com.FDGEntertainment.redball4.gp",icon_url:"/api/playstore/icon?id=com.FDGEntertainment.redball4.gp",source_url:"https://play.google.com/store/apps/details?id=com.FDGEntertainment.redball4.gp",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Geometry Dash Lite",category:"ألعاب",developer:"RobTop Games",description:"تجاوز العقبات بإيقاع الموسيقى في تحديات منصات دقيقة.",package_name:"com.robtopx.geometryjumplite",icon_url:"/api/playstore/icon?id=com.robtopx.geometryjumplite",source_url:"https://play.google.com/store/apps/details?id=com.robtopx.geometryjumplite",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google Docs",category:"أدوات",developer:"Google LLC",description:"إنشاء المستندات وتحريرها والتعاون عليها من الهاتف.",package_name:"com.google.android.apps.docs.editors.docs",icon_url:"/api/playstore/icon?id=com.google.android.apps.docs.editors.docs",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.docs.editors.docs",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google Sheets",category:"أدوات",developer:"Google LLC",description:"إنشاء جداول البيانات وتعديلها وتحليلها ومشاركتها.",package_name:"com.google.android.apps.docs.editors.sheets",icon_url:"/api/playstore/icon?id=com.google.android.apps.docs.editors.sheets",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.docs.editors.sheets",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google Slides",category:"أدوات",developer:"Google LLC",description:"إنشاء العروض التقديمية وتحريرها وعرضها والتعاون عليها.",package_name:"com.google.android.apps.docs.editors.slides",icon_url:"/api/playstore/icon?id=com.google.android.apps.docs.editors.slides",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.docs.editors.slides",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google Calendar",category:"أدوات",developer:"Google LLC",description:"تنظيم المواعيد والتذكيرات والاجتماعات ومزامنة التقويمات.",package_name:"com.google.android.calendar",icon_url:"/api/playstore/icon?id=com.google.android.calendar",source_url:"https://play.google.com/store/apps/details?id=com.google.android.calendar",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google Keep",category:"أدوات",developer:"Google LLC",description:"تدوين الملاحظات والقوائم والتذكيرات وحفظ الأفكار بسرعة.",package_name:"com.google.android.keep",icon_url:"/api/playstore/icon?id=com.google.android.keep",source_url:"https://play.google.com/store/apps/details?id=com.google.android.keep",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google Authenticator",category:"أدوات",developer:"Google LLC",description:"إنشاء رموز تحقق بخطوتين لحماية تسجيل الدخول إلى الحسابات.",package_name:"com.google.android.apps.authenticator2",icon_url:"/api/playstore/icon?id=com.google.android.apps.authenticator2",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Google News",category:"خدمات",developer:"Google LLC",description:"متابعة الأخبار والمصادر الصحفية والموضوعات التي تهمك.",package_name:"com.google.android.apps.magazines",icon_url:"/api/playstore/icon?id=com.google.android.apps.magazines",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.magazines",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Microsoft Word",category:"أدوات",developer:"Microsoft Corporation",description:"إنشاء المستندات وقراءتها وتحريرها باستخدام Word.",package_name:"com.microsoft.office.word",icon_url:"/api/playstore/icon?id=com.microsoft.office.word",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.office.word",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Microsoft Excel",category:"أدوات",developer:"Microsoft Corporation",description:"إنشاء جداول البيانات والصيغ والرسوم البيانية وتحريرها.",package_name:"com.microsoft.office.excel",icon_url:"/api/playstore/icon?id=com.microsoft.office.excel",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.office.excel",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Microsoft PowerPoint",category:"أدوات",developer:"Microsoft Corporation",description:"إنشاء العروض التقديمية وتعديل الشرائح وتقديمها.",package_name:"com.microsoft.office.powerpoint",icon_url:"/api/playstore/icon?id=com.microsoft.office.powerpoint",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.office.powerpoint",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"eBay",category:"تسوق",developer:"eBay",description:"تسوّق المنتجات الجديدة والمستعملة وتابع المزادات والطلبات.",package_name:"com.ebay.mobile",icon_url:"/api/playstore/icon?id=com.ebay.mobile",source_url:"https://play.google.com/store/apps/details?id=com.ebay.mobile",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"AliExpress",category:"تسوق",developer:"Alibaba Mobile",description:"تسوّق منتجات متنوعة من البائعين وتابع الشحن والطلبات.",package_name:"com.alibaba.aliexpresshd",icon_url:"/api/playstore/icon?id=com.alibaba.aliexpresshd",source_url:"https://play.google.com/store/apps/details?id=com.alibaba.aliexpresshd",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Booking.com",category:"سفر",developer:"Booking.com",description:"البحث عن أماكن الإقامة وحجز الفنادق وإدارة الرحلات.",package_name:"com.booking",icon_url:"/api/playstore/icon?id=com.booking",source_url:"https://play.google.com/store/apps/details?id=com.booking",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Uber",category:"سفر",developer:"Uber Technologies, Inc.",description:"طلب الرحلات ومتابعة السائق وخيارات التنقل المتاحة.",package_name:"com.ubercab",icon_url:"/api/playstore/icon?id=com.ubercab",source_url:"https://play.google.com/store/apps/details?id=com.ubercab",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Airbnb",category:"سفر",developer:"Airbnb, Inc.",description:"اكتشاف أماكن الإقامة والتجارب وحجز الرحلات.",package_name:"com.airbnb.android",icon_url:"/api/playstore/icon?id=com.airbnb.android",source_url:"https://play.google.com/store/apps/details?id=com.airbnb.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Clash Royale",category:"ألعاب",developer:"Supercell",description:"معارك استراتيجية سريعة بالبطاقات والشخصيات في الوقت الحقيقي.",package_name:"com.supercell.clashroyale",icon_url:"/api/playstore/icon?id=com.supercell.clashroyale",source_url:"https://play.google.com/store/apps/details?id=com.supercell.clashroyale",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Boom Beach",category:"ألعاب",developer:"Supercell",description:"قد قواتك لتحرير الجزر ومواجهة قواعد العدو في لعبة استراتيجية.",package_name:"com.supercell.boombeach",icon_url:"/api/playstore/icon?id=com.supercell.boombeach",source_url:"https://play.google.com/store/apps/details?id=com.supercell.boombeach",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Hill Climb Racing",category:"ألعاب",developer:"Fingersoft",description:"قد مركبات متنوعة عبر تضاريس صعبة واجمع القطع لتطويرها.",package_name:"com.fingersoft.hillclimb",icon_url:"/api/playstore/icon?id=com.fingersoft.hillclimb",source_url:"https://play.google.com/store/apps/details?id=com.fingersoft.hillclimb",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Real Racing 3",category:"ألعاب",developer:"Electronic Arts",description:"سباقات سيارات واقعية على حلبات وسيارات مرخصة.",package_name:"com.ea.games.r3_row",icon_url:"/api/playstore/icon?id=com.ea.games.r3_row",source_url:"https://play.google.com/store/apps/details?id=com.ea.games.r3_row",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Asphalt 8",category:"ألعاب",developer:"Gameloft",description:"سباقات أركيد ومناورات جوية وسيارات رياضية متنوعة.",package_name:"com.gameloft.android.ANMP.GloftA8HM",icon_url:"/api/playstore/icon?id=com.gameloft.android.ANMP.GloftA8HM",source_url:"https://play.google.com/store/apps/details?id=com.gameloft.android.ANMP.GloftA8HM",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"CSR 2",category:"ألعاب",developer:"NaturalMotion",description:"سباقات سحب وتخصيص سيارات رياضية بتفاصيل دقيقة.",package_name:"com.naturalmotion.customstreetracer2",icon_url:"/api/playstore/icon?id=com.naturalmotion.customstreetracer2",source_url:"https://play.google.com/store/apps/details?id=com.naturalmotion.customstreetracer2",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Traffic Rider",category:"ألعاب",developer:"SKgames",description:"قد دراجة نارية عبر حركة المرور في منظور الشخص الأول.",package_name:"com.skgames.trafficrider",icon_url:"/api/playstore/icon?id=com.skgames.trafficrider",source_url:"https://play.google.com/store/apps/details?id=com.skgames.trafficrider",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Shadow Fight 2",category:"ألعاب",developer:"NEKKI",description:"قاتل بأساليب قتالية متنوعة وطوّر الأسلحة والمهارات.",package_name:"com.nekki.shadowfight",icon_url:"/api/playstore/icon?id=com.nekki.shadowfight",source_url:"https://play.google.com/store/apps/details?id=com.nekki.shadowfight",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Shadow Fight 3",category:"ألعاب",developer:"NEKKI",description:"مواجهات قتال ثلاثية الأبعاد مع تخصيص المعدات والقدرات.",package_name:"com.nekki.shadowfight3",icon_url:"/api/playstore/icon?id=com.nekki.shadowfight3",source_url:"https://play.google.com/store/apps/details?id=com.nekki.shadowfight3",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Standoff 2",category:"ألعاب",developer:"AXLEBOLT",description:"تصويب تكتيكي جماعي ومواجهات تنافسية عبر الإنترنت.",package_name:"com.axlebolt.standoff2",icon_url:"/api/playstore/icon?id=com.axlebolt.standoff2",source_url:"https://play.google.com/store/apps/details?id=com.axlebolt.standoff2",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Critical Ops",category:"ألعاب",developer:"Critical Force",description:"لعبة تصويب تكتيكية جماعية تعتمد على التعاون والمهارة.",package_name:"com.criticalforceentertainment.criticalops",icon_url:"/api/playstore/icon?id=com.criticalforceentertainment.criticalops",source_url:"https://play.google.com/store/apps/details?id=com.criticalforceentertainment.criticalops",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Crossy Road",category:"ألعاب",developer:"HIPSTER WHALE",description:"اعبر الطرق والأنهار وتفادى القطارات في لعبة أركيد لا نهائية.",package_name:"com.yodo1.crossyroad",icon_url:"/api/playstore/icon?id=com.yodo1.crossyroad",source_url:"https://play.google.com/store/apps/details?id=com.yodo1.crossyroad",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Super Mario Run",category:"ألعاب",developer:"Nintendo Co., Ltd.",description:"اركض واقفز مع ماريو واجمع العملات واجتز المراحل.",package_name:"com.nintendo.zara",icon_url:"/api/playstore/icon?id=com.nintendo.zara",source_url:"https://play.google.com/store/apps/details?id=com.nintendo.zara",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Where's My Water?",category:"ألعاب",developer:"Disney",description:"وجّه الماء عبر الألغاز لمساعدة المستنقع على الاستحمام.",package_name:"com.disney.wheresmywater_goo",icon_url:"/api/playstore/icon?id=com.disney.wheresmywater_goo",source_url:"https://play.google.com/store/apps/details?id=com.disney.wheresmywater_goo",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"My Talking Tom Friends",category:"ألعاب",developer:"Outfit7",description:"العب واعتنِ بمجموعة توم وأصدقائه في منزل واحد.",package_name:"com.outfit7.mytalkingtomfriends",icon_url:"/api/playstore/icon?id=com.outfit7.mytalkingtomfriends",source_url:"https://play.google.com/store/apps/details?id=com.outfit7.mytalkingtomfriends",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Hunter Assassin",category:"ألعاب",developer:"Ruby Games",description:"تسلل بين الحراس ونفّذ المهام دون أن يتم كشفك.",package_name:"com.rubygames.assassin",icon_url:"/api/playstore/icon?id=com.rubygames.assassin",source_url:"https://play.google.com/store/apps/details?id=com.rubygames.assassin",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Worms Zone.io",category:"ألعاب",developer:"CASUAL AZUR GAMES",description:"تحكم بدودة واجمع الطعام وكبّر حجمك وتنافس مع الآخرين.",package_name:"com.wormszone",icon_url:"/api/playstore/icon?id=com.wormszone",source_url:"https://play.google.com/store/apps/details?id=com.wormszone",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Banana Kong",category:"ألعاب",developer:"FDG Entertainment",description:"اركض واقفز عبر الغابة والكهوف واجمع الموز.",package_name:"com.fdgentertainment.bananakong",icon_url:"/api/playstore/icon?id=com.fdgentertainment.bananakong",source_url:"https://play.google.com/store/apps/details?id=com.fdgentertainment.bananakong",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر قبل التثبيت."},
  {name:"Temple Run",category:"ألعاب",developer:"Imangi Studios",description:"اهرب من المعبد واجمع القطع الأثرية وتجاوز العقبات.",package_name:"com.imangi.templerun",icon_url:"/api/playstore/icon?id=com.imangi.templerun",source_url:"https://play.google.com/store/apps/details?id=com.imangi.templerun",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Cut the Rope",category:"ألعاب",developer:"ZeptoLab",description:"اقطع الحبال بالترتيب الصحيح لإيصال الحلوى إلى Om Nom.",package_name:"com.zeptolab.ctr.ads",icon_url:"/api/playstore/icon?id=com.zeptolab.ctr.ads",source_url:"https://play.google.com/store/apps/details?id=com.zeptolab.ctr.ads",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Where's My Perry?",category:"ألعاب",developer:"Disney",description:"حل ألغاز الفيزياء لتوصيل الماء إلى العميل Perry.",package_name:"com.disney.WMW",icon_url:"/api/playstore/icon?id=com.disney.WMW",source_url:"https://play.google.com/store/apps/details?id=com.disney.WMW",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Angry Birds Dream Blast",category:"ألعاب",developer:"Rovio Entertainment",description:"طابق الفقاعات الملونة في ألغاز خفيفة ومراحل متجددة.",package_name:"com.rovio.dream",icon_url:"/api/playstore/icon?id=com.rovio.dream",source_url:"https://play.google.com/store/apps/details?id=com.rovio.dream",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Cookie Jam",category:"ألعاب",developer:"Jam City",description:"طابق الحلوى والمكونات في ألغاز مطابقة ثلاثية.",package_name:"air.com.sgn.cookiejam.gp",icon_url:"/api/playstore/icon?id=air.com.sgn.cookiejam.gp",source_url:"https://play.google.com/store/apps/details?id=air.com.sgn.cookiejam.gp",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"June's Journey",category:"ألعاب",developer:"Wooga",description:"ابحث عن الأدلة والأشياء المخفية في مشاهد غامضة.",package_name:"com.wooga.junes_journey_hidden_object_mystery_game",icon_url:"/api/playstore/icon?id=com.wooga.junes_journey_hidden_object_mystery_game",source_url:"https://play.google.com/store/apps/details?id=com.wooga.junes_journey_hidden_object_mystery_game",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Pearl's Peril",category:"ألعاب",developer:"Wooga",description:"اكتشف الأشياء المخفية وساعد Pearl في مغامرتها.",package_name:"com.wooga.pearlsperil",icon_url:"/api/playstore/icon?id=com.wooga.pearlsperil",source_url:"https://play.google.com/store/apps/details?id=com.wooga.pearlsperil",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Lords Mobile",category:"ألعاب",developer:"IGG",description:"ابنِ مملكتك ودرّب الجيوش وخض معارك استراتيجية.",package_name:"com.igg.android.lordsmobile",icon_url:"/api/playstore/icon?id=com.igg.android.lordsmobile",source_url:"https://play.google.com/store/apps/details?id=com.igg.android.lordsmobile",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Rise of Kingdoms",category:"ألعاب",developer:"Lilith Games",description:"طوّر حضارتك وقُد القادة في عالم استراتيجي واسع.",package_name:"com.lilithgame.roc.gp",icon_url:"/api/playstore/icon?id=com.lilithgame.roc.gp",source_url:"https://play.google.com/store/apps/details?id=com.lilithgame.roc.gp",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"State of Survival",category:"ألعاب",developer:"FunPlus",description:"أدر مستوطنتك وواجه تحديات البقاء في عالم موبوء.",package_name:"com.kingsgroup.sos",icon_url:"/api/playstore/icon?id=com.kingsgroup.sos",source_url:"https://play.google.com/store/apps/details?id=com.kingsgroup.sos",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"白猫プロジェクト",category:"ألعاب",developer:"COLOPL",description:"مغامرات وأكشن وأدوار في عالم خيالي.",package_name:"jp.colopl.wcat",icon_url:"/api/playstore/icon?id=jp.colopl.wcat",source_url:"https://play.google.com/store/apps/details?id=jp.colopl.wcat",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Archero",category:"ألعاب",developer:"Habby",description:"تجاوز موجات الأعداء باستخدام مهارات ومعدات متنوعة.",package_name:"com.habby.archero",icon_url:"/api/playstore/icon?id=com.habby.archero",source_url:"https://play.google.com/store/apps/details?id=com.habby.archero",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Survivor.io",category:"ألعاب",developer:"Habby",description:"واجه جحافل الأعداء وطوّر قدراتك خلال كل جولة.",package_name:"com.dxx.firenow",icon_url:"/api/playstore/icon?id=com.dxx.firenow",source_url:"https://play.google.com/store/apps/details?id=com.dxx.firenow",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Merge Dragons!",category:"ألعاب",developer:"Gram Games",description:"ادمج العناصر واكتشف مخلوقات وأراضي جديدة.",package_name:"com.gramgames.mergedragons",icon_url:"/api/playstore/icon?id=com.gramgames.mergedragons",source_url:"https://play.google.com/store/apps/details?id=com.gramgames.mergedragons",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Lily's Garden",category:"ألعاب",developer:"Tactile Games",description:"حل ألغاز المطابقة وجدّد الحديقة واكتشف القصة.",package_name:"dk.tactile.lilysgarden",icon_url:"/api/playstore/icon?id=dk.tactile.lilysgarden",source_url:"https://play.google.com/store/apps/details?id=dk.tactile.lilysgarden",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Two Dots",category:"ألعاب",developer:"Playdots",description:"اربط النقاط المتشابهة وتجاوز ألغازاً متدرجة الصعوبة.",package_name:"com.weplaydots.twodotsandroid",icon_url:"/api/playstore/icon?id=com.weplaydots.twodotsandroid",source_url:"https://play.google.com/store/apps/details?id=com.weplaydots.twodotsandroid",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Block Blast!",category:"ألعاب",developer:"Hungry Studio",description:"رتّب الكتل على اللوحة وحقق أعلى نتيجة ممكنة.",package_name:"com.block.juggle",icon_url:"/api/playstore/icon?id=com.block.juggle",source_url:"https://play.google.com/store/apps/details?id=com.block.juggle",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Google Play Games",category:"خدمات",developer:"Google LLC",description:"اكتشف ألعاب Android وأنجز التحديات وتابع إنجازاتك.",package_name:"com.google.android.play.games",icon_url:"/api/playstore/icon?id=com.google.android.play.games",source_url:"https://play.google.com/store/apps/details?id=com.google.android.play.games",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Google Home",category:"أدوات",developer:"Google LLC",description:"تحكم بالأجهزة المنزلية الذكية المتوافقة من مكان واحد.",package_name:"com.google.android.apps.chromecast.app",icon_url:"/api/playstore/icon?id=com.google.android.apps.chromecast.app",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.chromecast.app",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Google Wallet",category:"خدمات",developer:"Google LLC",description:"احفظ بطاقات الدفع والتذاكر والبطاقات الرقمية المتوافقة.",package_name:"com.google.android.apps.walletnfcrel",icon_url:"/api/playstore/icon?id=com.google.android.apps.walletnfcrel",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.walletnfcrel",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Google One",category:"خدمات",developer:"Google LLC",description:"إدارة مساحة التخزين والنسخ الاحتياطي ومزايا Google One.",package_name:"com.google.android.apps.subscriptions.red",icon_url:"/api/playstore/icon?id=com.google.android.apps.subscriptions.red",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.subscriptions.red",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Google Family Link",category:"أدوات",developer:"Google LLC",description:"إدارة إعدادات الإشراف العائلي وأوقات استخدام الأجهزة.",package_name:"com.google.android.apps.kids.familylink",icon_url:"/api/playstore/icon?id=com.google.android.apps.kids.familylink",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.kids.familylink",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Microsoft OneNote",category:"أدوات",developer:"Microsoft Corporation",description:"دوّن الملاحظات واجمع الصور والقوائم والأفكار في دفاتر.",package_name:"com.microsoft.office.onenote",icon_url:"/api/playstore/icon?id=com.microsoft.office.onenote",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.office.onenote",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Microsoft Edge",category:"أدوات",developer:"Microsoft Corporation",description:"تصفح الويب مع مزامنة المفضلة وكلمات المرور.",package_name:"com.microsoft.emmx",icon_url:"/api/playstore/icon?id=com.microsoft.emmx",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.emmx",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Microsoft To Do",category:"أدوات",developer:"Microsoft Corporation",description:"نظّم مهامك وقوائمك اليومية مع التذكيرات.",package_name:"com.microsoft.todos",icon_url:"/api/playstore/icon?id=com.microsoft.todos",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.todos",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Microsoft Translator",category:"أدوات",developer:"Microsoft Corporation",description:"ترجم النصوص والمحادثات بين لغات متعددة.",package_name:"com.microsoft.translator",icon_url:"/api/playstore/icon?id=com.microsoft.translator",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.translator",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Amazon Kindle",category:"تعليم",developer:"Amazon Mobile LLC",description:"اقرأ الكتب الإلكترونية وأدر مكتبتك على الهاتف.",package_name:"com.amazon.kindle",icon_url:"/api/playstore/icon?id=com.amazon.kindle",source_url:"https://play.google.com/store/apps/details?id=com.amazon.kindle",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Amazon Alexa",category:"أدوات",developer:"Amazon Mobile LLC",description:"تحكم بأجهزة Alexa والمنزل الذكي المتوافق.",package_name:"com.amazon.dee.app",icon_url:"/api/playstore/icon?id=com.amazon.dee.app",source_url:"https://play.google.com/store/apps/details?id=com.amazon.dee.app",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Snapchat",category:"اجتماعي",developer:"Snap Inc.",description:"شارك الصور والفيديوهات والرسائل مع الأصدقاء.",package_name:"com.snapchat.android",icon_url:"/api/playstore/icon?id=com.snapchat.android",source_url:"https://play.google.com/store/apps/details?id=com.snapchat.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"X",category:"اجتماعي",developer:"X Corp.",description:"تابع الأخبار والمحادثات والمنشورات العامة.",package_name:"com.twitter.android",icon_url:"/api/playstore/icon?id=com.twitter.android",source_url:"https://play.google.com/store/apps/details?id=com.twitter.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Threads",category:"اجتماعي",developer:"Instagram",description:"شارك المنشورات النصية وتابع المحادثات العامة.",package_name:"com.instagram.barcelona",icon_url:"/api/playstore/icon?id=com.instagram.barcelona",source_url:"https://play.google.com/store/apps/details?id=com.instagram.barcelona",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"CapCut",category:"ترفيه",developer:"Bytedance Pte. Ltd.",description:"حرر الفيديوهات وأضف المؤثرات والنصوص والموسيقى.",package_name:"com.lemon.lvoverseas",icon_url:"/api/playstore/icon?id=com.lemon.lvoverseas",source_url:"https://play.google.com/store/apps/details?id=com.lemon.lvoverseas",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Picsart",category:"ترفيه",developer:"PicsArt, Inc.",description:"حرر الصور وصمم الملصقات والتصاميم الإبداعية.",package_name:"com.picsart.studio",icon_url:"/api/playstore/icon?id=com.picsart.studio",source_url:"https://play.google.com/store/apps/details?id=com.picsart.studio",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Duolingo ABC",category:"تعليم",developer:"Duolingo",description:"أنشطة تعليم القراءة واللغة للأطفال.",package_name:"com.duolingo.literacy",icon_url:"/api/playstore/icon?id=com.duolingo.literacy",source_url:"https://play.google.com/store/apps/details?id=com.duolingo.literacy",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Coursera",category:"تعليم",developer:"Coursera, Inc.",description:"تعلم مهارات جديدة عبر دورات ومحاضرات عبر الإنترنت.",package_name:"org.coursera.android",icon_url:"/api/playstore/icon?id=org.coursera.android",source_url:"https://play.google.com/store/apps/details?id=org.coursera.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Udemy",category:"تعليم",developer:"Udemy",description:"تابع الدورات التعليمية وتعلم مهارات مهنية وتقنية.",package_name:"com.udemy.android",icon_url:"/api/playstore/icon?id=com.udemy.android",source_url:"https://play.google.com/store/apps/details?id=com.udemy.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Strava",category:"صحة",developer:"Strava, Inc.",description:"سجل أنشطة الجري وركوب الدراجات وتابع تقدمك.",package_name:"com.strava",icon_url:"/api/playstore/icon?id=com.strava",source_url:"https://play.google.com/store/apps/details?id=com.strava",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Komoot",category:"سفر",developer:"komoot GmbH",description:"خطط لمسارات المشي وركوب الدراجات والتنقل الخارجي.",package_name:"de.komoot.android",icon_url:"/api/playstore/icon?id=de.komoot.android",source_url:"https://play.google.com/store/apps/details?id=de.komoot.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Tripadvisor",category:"سفر",developer:"Tripadvisor",description:"اكتشف الفنادق والمطاعم والأنشطة واقرأ تقييمات المسافرين.",package_name:"com.tripadvisor.tripadvisor",icon_url:"/api/playstore/icon?id=com.tripadvisor.tripadvisor",source_url:"https://play.google.com/store/apps/details?id=com.tripadvisor.tripadvisor",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Skyscanner",category:"سفر",developer:"Skyscanner Ltd",description:"قارن رحلات الطيران والفنادق وخيارات استئجار السيارات.",package_name:"net.skyscanner.android.main",icon_url:"/api/playstore/icon?id=net.skyscanner.android.main",source_url:"https://play.google.com/store/apps/details?id=net.skyscanner.android.main",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Deezer",category:"ترفيه",developer:"Deezer Music",description:"استمع إلى الموسيقى والبودكاست واكتشف قوائم التشغيل.",package_name:"deezer.android.app",icon_url:"/api/playstore/icon?id=deezer.android.app",source_url:"https://play.google.com/store/apps/details?id=deezer.android.app",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Pinterest Lite",category:"اجتماعي",developer:"Pinterest",description:"نسخة خفيفة لاكتشاف الأفكار والصور إذا كانت متاحة ببلدك.",package_name:"com.pinterest.twa",icon_url:"/api/playstore/icon?id=com.pinterest.twa",source_url:"https://play.google.com/store/apps/details?id=com.pinterest.twa",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"PayPal",category:"خدمات",developer:"PayPal Mobile",description:"إدارة حساب PayPal وإرسال المدفوعات حيثما تتوفر الخدمة.",package_name:"com.paypal.android.p2pmobile",icon_url:"/api/playstore/icon?id=com.paypal.android.p2pmobile",source_url:"https://play.google.com/store/apps/details?id=com.paypal.android.p2pmobile",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Evernote",category:"أدوات",developer:"Evernote Corporation",description:"احفظ الملاحظات والمستندات والمهام في مساحة منظمة.",package_name:"com.evernote",icon_url:"/api/playstore/icon?id=com.evernote",source_url:"https://play.google.com/store/apps/details?id=com.evernote",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"CamScanner",category:"أدوات",developer:"INTSIG",description:"مسح المستندات وتحويلها إلى ملفات رقمية.",package_name:"com.intsig.camscanner",icon_url:"/api/playstore/icon?id=com.intsig.camscanner",source_url:"https://play.google.com/store/apps/details?id=com.intsig.camscanner",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"RAR",category:"أدوات",developer:"RARLAB",description:"ضغط الملفات وفك أرشيفات RAR وZIP وصيغ أخرى.",package_name:"com.rarlab.rar",icon_url:"/api/playstore/icon?id=com.rarlab.rar",source_url:"https://play.google.com/store/apps/details?id=com.rarlab.rar",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"ZArchiver",category:"أدوات",developer:"ZDevs",description:"إدارة الأرشيفات وضغط الملفات وفكها على Android.",package_name:"ru.zdevs.zarchiver",icon_url:"/api/playstore/icon?id=ru.zdevs.zarchiver",source_url:"https://play.google.com/store/apps/details?id=ru.zdevs.zarchiver",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Aptoide",category:"أدوات",developer:"Aptoide S.A.",description:"متجر تطبيقات بديل؛ تحقق من المصدر والناشر قبل التثبيت.",package_name:"cm.aptoide.pt",icon_url:"/api/playstore/icon?id=cm.aptoide.pt",source_url:"https://play.google.com/store/apps/details?id=cm.aptoide.pt",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Opera Browser",category:"أدوات",developer:"Opera",description:"تصفح الويب مع أدوات توفير البيانات والخصوصية.",package_name:"com.opera.browser",icon_url:"/api/playstore/icon?id=com.opera.browser",source_url:"https://play.google.com/store/apps/details?id=com.opera.browser",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Opera Mini",category:"أدوات",developer:"Opera",description:"متصفح خفيف لتقليل استهلاك البيانات.",package_name:"com.opera.mini.native",icon_url:"/api/playstore/icon?id=com.opera.mini.native",source_url:"https://play.google.com/store/apps/details?id=com.opera.mini.native",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Waze",category:"سفر",developer:"Google LLC",description:"تنقل بالخرائط ومعلومات الطريق والازدحام المباشرة.",package_name:"com.waze",icon_url:"/api/playstore/icon?id=com.waze",source_url:"https://play.google.com/store/apps/details?id=com.waze",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Plants vs. Zombies",category:"ألعاب",developer:"PopCap Games",description:"ازرع النباتات ودافع عن حديقتك ضد موجات الزومبي.",package_name:"com.ea.game.pvzfree_row",icon_url:"/api/playstore/icon?id=com.ea.game.pvzfree_row",source_url:"https://play.google.com/store/apps/details?id=com.ea.game.pvzfree_row",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Plants vs. Zombies Heroes",category:"ألعاب",developer:"Electronic Arts",description:"اجمع الأبطال والبطاقات وخض معارك استراتيجية.",package_name:"com.ea.gp.pvzheroes",icon_url:"/api/playstore/icon?id=com.ea.gp.pvzheroes",source_url:"https://play.google.com/store/apps/details?id=com.ea.gp.pvzheroes",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"The Sims FreePlay",category:"ألعاب",developer:"Electronic Arts",description:"أنشئ شخصيات Sims وصمم منازلهم ووجّه حياتهم.",package_name:"com.ea.games.simsfreeplay_row",icon_url:"/api/playstore/icon?id=com.ea.games.simsfreeplay_row",source_url:"https://play.google.com/store/apps/details?id=com.ea.games.simsfreeplay_row",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"SimCity BuildIt",category:"ألعاب",developer:"Electronic Arts",description:"ابنِ مدينة متكاملة وأدر الخدمات والموارد.",package_name:"com.ea.game.simcitymobile_row",icon_url:"/api/playstore/icon?id=com.ea.game.simcitymobile_row",source_url:"https://play.google.com/store/apps/details?id=com.ea.game.simcitymobile_row",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Need for Speed No Limits",category:"ألعاب",developer:"Electronic Arts",description:"شارك في سباقات شوارع وطوّر سياراتك.",package_name:"com.ea.game.nfs14_row",icon_url:"/api/playstore/icon?id=com.ea.game.nfs14_row",source_url:"https://play.google.com/store/apps/details?id=com.ea.game.nfs14_row",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Monopoly GO!",category:"ألعاب",developer:"Scopely",description:"ارمِ النرد وابنِ المعالم وتنافس مع الأصدقاء.",package_name:"com.scopely.monopolygo",icon_url:"/api/playstore/icon?id=com.scopely.monopolygo",source_url:"https://play.google.com/store/apps/details?id=com.scopely.monopolygo",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Pokémon TCG Pocket",category:"ألعاب",developer:"The Pokémon Company",description:"اجمع بطاقات Pokémon الرقمية وافتح الحزم والفعاليات.",package_name:"jp.pokemon.pokemontcgp",icon_url:"/api/playstore/icon?id=jp.pokemon.pokemontcgp",source_url:"https://play.google.com/store/apps/details?id=jp.pokemon.pokemontcgp",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Pokémon UNITE",category:"ألعاب",developer:"The Pokémon Company",description:"تعاون مع فريقك في معارك Pokémon جماعية.",package_name:"jp.pokemon.pokemonunite",icon_url:"/api/playstore/icon?id=jp.pokemon.pokemonunite",source_url:"https://play.google.com/store/apps/details?id=jp.pokemon.pokemonunite",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Wordscapes",category:"ألعاب",developer:"PeopleFun",description:"حل ألغاز الكلمات عبر ربط الحروف واكتشاف الكلمات.",package_name:"com.peoplefun.wordcross",icon_url:"/api/playstore/icon?id=com.peoplefun.wordcross",source_url:"https://play.google.com/store/apps/details?id=com.peoplefun.wordcross",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Words With Friends 2",category:"ألعاب",developer:"Zynga",description:"نافس الأصدقاء في لعبة تركيب الكلمات.",package_name:"com.zynga.words3",icon_url:"/api/playstore/icon?id=com.zynga.words3",source_url:"https://play.google.com/store/apps/details?id=com.zynga.words3",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Bowling Crew",category:"ألعاب",developer:"Wargaming Group",description:"العب البولينغ في منافسات مباشرة مع لاعبين.",package_name:"com.tetrox.bowling",icon_url:"/api/playstore/icon?id=com.tetrox.bowling",source_url:"https://play.google.com/store/apps/details?id=com.tetrox.bowling",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Dream League Soccer",category:"ألعاب",developer:"First Touch Games",description:"أنشئ فريق كرة قدم ونافس في البطولات.",package_name:"com.firsttouchgames.dls7",icon_url:"/api/playstore/icon?id=com.firsttouchgames.dls7",source_url:"https://play.google.com/store/apps/details?id=com.firsttouchgames.dls7",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Golf Clash",category:"ألعاب",developer:"Playdemic",description:"نافس لاعبين في مباريات غولف مباشرة.",package_name:"com.playdemic.golf.android",icon_url:"/api/playstore/icon?id=com.playdemic.golf.android",source_url:"https://play.google.com/store/apps/details?id=com.playdemic.golf.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"CSR Racing",category:"ألعاب",developer:"NaturalMotion",description:"شارك في سباقات سحب وطوّر سياراتك.",package_name:"com.naturalmotion.csrracing",icon_url:"/api/playstore/icon?id=com.naturalmotion.csrracing",source_url:"https://play.google.com/store/apps/details?id=com.naturalmotion.csrracing",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"The Walking Dead: Survivors",category:"ألعاب",developer:"Galaxy Play Technology",description:"ابنِ ملجأك وواجه تهديدات عالم الزومبي.",package_name:"com.elex.twdsaw.gp",icon_url:"/api/playstore/icon?id=com.elex.twdsaw.gp",source_url:"https://play.google.com/store/apps/details?id=com.elex.twdsaw.gp",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"War Robots",category:"ألعاب",developer:"MY.GAMES",description:"قد روبوتات قتالية في معارك جماعية عبر الإنترنت.",package_name:"com.pixonic.wwr",icon_url:"/api/playstore/icon?id=com.pixonic.wwr",source_url:"https://play.google.com/store/apps/details?id=com.pixonic.wwr",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"World of Tanks Blitz",category:"ألعاب",developer:"Wargaming Group",description:"خض معارك دبابات جماعية سريعة.",package_name:"net.wargaming.wot.blitz",icon_url:"/api/playstore/icon?id=net.wargaming.wot.blitz",source_url:"https://play.google.com/store/apps/details?id=net.wargaming.wot.blitz",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Shadowgun Legends",category:"ألعاب",developer:"MADFINGER Games",description:"واجه مهام التصويب والقتال في عالم خيال علمي.",package_name:"com.madfingergames.legends",icon_url:"/api/playstore/icon?id=com.madfingergames.legends",source_url:"https://play.google.com/store/apps/details?id=com.madfingergames.legends",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Hungry Shark World",category:"ألعاب",developer:"Ubisoft",description:"استكشف المحيط بقرش مفترس وتحدى الأخطار.",package_name:"com.ubisoft.hungrysharkworld",icon_url:"/api/playstore/icon?id=com.ubisoft.hungrysharkworld",source_url:"https://play.google.com/store/apps/details?id=com.ubisoft.hungrysharkworld",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Ludo King",category:"ألعاب",developer:"Gametion",description:"العب اللودو مع الأصدقاء أو لاعبين عبر الإنترنت.",package_name:"com.ludo.king",icon_url:"/api/playstore/icon?id=com.ludo.king",source_url:"https://play.google.com/store/apps/details?id=com.ludo.king",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Chess.com",category:"ألعاب",developer:"Chess.com",description:"العب الشطرنج وتدرّب على الألغاز والمباريات التعليمية.",package_name:"com.chess",icon_url:"/api/playstore/icon?id=com.chess",source_url:"https://play.google.com/store/apps/details?id=com.chess",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"My Talking Angela",category:"ألعاب",developer:"Outfit7",description:"اعتنِ بأنجيلا وخصص مظهرها والعب معها ألعاباً صغيرة.",package_name:"com.outfit7.mytalkingangelafree",icon_url:"/api/playstore/icon?id=com.outfit7.mytalkingangelafree",source_url:"https://play.google.com/store/apps/details?id=com.outfit7.mytalkingangelafree",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة اللعبة على متجر Google Play الرسمي؛ تحقق من اسم الناشر والتوفر في بلدك قبل التثبيت."},
  {name:"Google Messages",category:"اتصال",developer:"Google LLC",description:"أرسل الرسائل النصية ورسائل RCS للأجهزة المدعومة.",package_name:"com.google.android.apps.messaging",icon_url:"/api/playstore/icon?id=com.google.android.apps.messaging",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.messaging",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Phone",category:"اتصال",developer:"Google LLC",description:"إجراء المكالمات وإدارة سجل الاتصال والبريد الصوتي المدعوم.",package_name:"com.google.android.dialer",icon_url:"/api/playstore/icon?id=com.google.android.dialer",source_url:"https://play.google.com/store/apps/details?id=com.google.android.dialer",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Contacts",category:"أدوات",developer:"Google LLC",description:"إدارة جهات الاتصال ومزامنتها مع حساب Google.",package_name:"com.google.android.contacts",icon_url:"/api/playstore/icon?id=com.google.android.contacts",source_url:"https://play.google.com/store/apps/details?id=com.google.android.contacts",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Files",category:"أدوات",developer:"Google LLC",description:"إدارة الملفات وتنظيف مساحة التخزين ومشاركة الملفات.",package_name:"com.google.android.apps.nbu.files",icon_url:"/api/playstore/icon?id=com.google.android.apps.nbu.files",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.files",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Assistant",category:"أدوات",developer:"Google LLC",description:"استخدم المساعد الصوتي لتنفيذ المهام والاستفسارات.",package_name:"com.google.android.googlequicksearchbox",icon_url:"/api/playstore/icon?id=com.google.android.googlequicksearchbox",source_url:"https://play.google.com/store/apps/details?id=com.google.android.googlequicksearchbox",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google TV",category:"ترفيه",developer:"Google LLC",description:"اكتشف الأفلام والعروض وشاهد المحتوى المتاح.",package_name:"com.google.android.videos",icon_url:"/api/playstore/icon?id=com.google.android.videos",source_url:"https://play.google.com/store/apps/details?id=com.google.android.videos",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Earth",category:"تعليم",developer:"Google LLC",description:"استكشف صور الأقمار الصناعية والمعالم حول العالم.",package_name:"com.google.earth",icon_url:"/api/playstore/icon?id=com.google.earth",source_url:"https://play.google.com/store/apps/details?id=com.google.earth",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Arts & Culture",category:"تعليم",developer:"Google LLC",description:"اكتشف الأعمال الفنية والمتاحف والمعارض الثقافية.",package_name:"com.google.android.apps.cultural",icon_url:"/api/playstore/icon?id=com.google.android.apps.cultural",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.cultural",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Classroom",category:"تعليم",developer:"Google LLC",description:"تابع الصفوف والواجبات والتواصل التعليمي.",package_name:"com.google.android.apps.classroom",icon_url:"/api/playstore/icon?id=com.google.android.apps.classroom",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.classroom",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Tasks",category:"أدوات",developer:"Google LLC",description:"أنشئ قوائم مهام وتذكيرات مرتبطة بحسابك.",package_name:"com.google.android.apps.tasks",icon_url:"/api/playstore/icon?id=com.google.android.apps.tasks",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.tasks",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Ads",category:"أعمال",developer:"Google LLC",description:"تابع حملاتك الإعلانية وأداءها من الهاتف.",package_name:"com.google.android.apps.adwords",icon_url:"/api/playstore/icon?id=com.google.android.apps.adwords",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.adwords",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Analytics",category:"أعمال",developer:"Google LLC",description:"راجع تقارير الزيارات وأداء المواقع والتطبيقات.",package_name:"com.google.android.apps.giant",icon_url:"/api/playstore/icon?id=com.google.android.apps.giant",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.giant",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft Authenticator",category:"أدوات",developer:"Microsoft Corporation",description:"أنشئ رموز تحقق وسجّل الدخول بخطوتين.",package_name:"com.azure.authenticator",icon_url:"/api/playstore/icon?id=com.azure.authenticator",source_url:"https://play.google.com/store/apps/details?id=com.azure.authenticator",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft SwiftKey",category:"أدوات",developer:"Microsoft Corporation",description:"لوحة مفاتيح ذكية مع اقتراحات وكتابة متعددة اللغات.",package_name:"com.touchtype.swiftkey",icon_url:"/api/playstore/icon?id=com.touchtype.swiftkey",source_url:"https://play.google.com/store/apps/details?id=com.touchtype.swiftkey",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft Start",category:"خدمات",developer:"Microsoft Corporation",description:"تابع الأخبار والطقس والمحتوى من مصادر متعددة.",package_name:"com.microsoft.amp.apps",icon_url:"/api/playstore/icon?id=com.microsoft.amp.apps",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.amp.apps",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft Copilot",category:"أدوات",developer:"Microsoft Corporation",description:"استخدم مساعد Microsoft للبحث والكتابة والإنتاجية.",package_name:"com.microsoft.copilot",icon_url:"/api/playstore/icon?id=com.microsoft.copilot",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.copilot",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft Remote Desktop",category:"أدوات",developer:"Microsoft Corporation",description:"اتصل بأجهزة الكمبيوتر البعيدة المتوافقة.",package_name:"com.microsoft.rdc.androidx",icon_url:"/api/playstore/icon?id=com.microsoft.rdc.androidx",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.rdc.androidx",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft SharePoint",category:"أعمال",developer:"Microsoft Corporation",description:"تصفح مواقع المؤسسة وملفات العمل المشتركة.",package_name:"com.microsoft.sharepoint",icon_url:"/api/playstore/icon?id=com.microsoft.sharepoint",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.sharepoint",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft Planner",category:"أعمال",developer:"Microsoft Corporation",description:"نظم خطط العمل والمهام مع فريقك.",package_name:"com.microsoft.planner",icon_url:"/api/playstore/icon?id=com.microsoft.planner",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.planner",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Microsoft Power BI",category:"أعمال",developer:"Microsoft Corporation",description:"اعرض لوحات المعلومات وتقارير البيانات.",package_name:"com.microsoft.powerbim",icon_url:"/api/playstore/icon?id=com.microsoft.powerbim",source_url:"https://play.google.com/store/apps/details?id=com.microsoft.powerbim",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Amazon Music",category:"ترفيه",developer:"Amazon Mobile LLC",description:"استمع إلى الموسيقى والبودكاست عبر خدمة Amazon Music.",package_name:"com.amazon.mp3",icon_url:"/api/playstore/icon?id=com.amazon.mp3",source_url:"https://play.google.com/store/apps/details?id=com.amazon.mp3",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Amazon Photos",category:"أدوات",developer:"Amazon Mobile LLC",description:"احفظ الصور والفيديوهات ونظم مكتبتك.",package_name:"com.amazon.clouddrive.photos",icon_url:"/api/playstore/icon?id=com.amazon.clouddrive.photos",source_url:"https://play.google.com/store/apps/details?id=com.amazon.clouddrive.photos",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Amazon Prime Video",category:"ترفيه",developer:"Amazon Mobile LLC",description:"شاهد الأفلام والمسلسلات المتاحة عبر Prime Video.",package_name:"com.amazon.avod.thirdpartyclient",icon_url:"/api/playstore/icon?id=com.amazon.avod.thirdpartyclient",source_url:"https://play.google.com/store/apps/details?id=com.amazon.avod.thirdpartyclient",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Amazon Audible",category:"تعليم",developer:"Audible, Inc.",description:"استمع إلى الكتب الصوتية والبودكاست.",package_name:"com.audible.application",icon_url:"/api/playstore/icon?id=com.audible.application",source_url:"https://play.google.com/store/apps/details?id=com.audible.application",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Amazon Seller",category:"أعمال",developer:"Amazon Mobile LLC",description:"إدارة المنتجات والطلبات والمبيعات للبائعين.",package_name:"com.amazon.sellermobile.android",icon_url:"/api/playstore/icon?id=com.amazon.sellermobile.android",source_url:"https://play.google.com/store/apps/details?id=com.amazon.sellermobile.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Internet Browser",category:"أدوات",developer:"Samsung Electronics",description:"تصفح الإنترنت مع أدوات الخصوصية والحماية.",package_name:"com.sec.android.app.sbrowser",icon_url:"/api/playstore/icon?id=com.sec.android.app.sbrowser",source_url:"https://play.google.com/store/apps/details?id=com.sec.android.app.sbrowser",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Health",category:"صحة",developer:"Samsung Electronics",description:"تابع النشاط واللياقة والعادات الصحية المتوافقة.",package_name:"com.sec.android.app.shealth",icon_url:"/api/playstore/icon?id=com.sec.android.app.shealth",source_url:"https://play.google.com/store/apps/details?id=com.sec.android.app.shealth",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung SmartThings",category:"أدوات",developer:"Samsung Electronics",description:"تحكم بأجهزة المنزل الذكي المتوافقة.",package_name:"com.samsung.android.oneconnect",icon_url:"/api/playstore/icon?id=com.samsung.android.oneconnect",source_url:"https://play.google.com/store/apps/details?id=com.samsung.android.oneconnect",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Members",category:"خدمات",developer:"Samsung Electronics",description:"احصل على دعم ومزايا ومعلومات أجهزة Samsung.",package_name:"com.samsung.android.voc",icon_url:"/api/playstore/icon?id=com.samsung.android.voc",source_url:"https://play.google.com/store/apps/details?id=com.samsung.android.voc",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Notes",category:"أدوات",developer:"Samsung Electronics",description:"أنشئ الملاحظات وارسم ونظم ملفاتك.",package_name:"com.samsung.android.app.notes",icon_url:"/api/playstore/icon?id=com.samsung.android.app.notes",source_url:"https://play.google.com/store/apps/details?id=com.samsung.android.app.notes",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Flow",category:"أدوات",developer:"Samsung Electronics",description:"اربط هاتفك وأجهزتك المتوافقة وتبادل المحتوى.",package_name:"com.samsung.android.galaxycontinuity",icon_url:"/api/playstore/icon?id=com.samsung.android.galaxycontinuity",source_url:"https://play.google.com/store/apps/details?id=com.samsung.android.galaxycontinuity",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Global Goals",category:"تعليم",developer:"Samsung Electronics",description:"تعرف على أهداف التنمية المستدامة والمبادرات.",package_name:"com.samsung.sree",icon_url:"/api/playstore/icon?id=com.samsung.sree",source_url:"https://play.google.com/store/apps/details?id=com.samsung.sree",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Samsung Find",category:"خدمات",developer:"Samsung Electronics",description:"اعثر على أجهزة Samsung المتوافقة ومواقعها.",package_name:"com.samsung.android.app.find",icon_url:"/api/playstore/icon?id=com.samsung.android.app.find",source_url:"https://play.google.com/store/apps/details?id=com.samsung.android.app.find",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Chat",category:"اتصال",developer:"Google LLC",description:"تواصل مع فريقك عبر المحادثات والمساحات.",package_name:"com.google.android.apps.dynamite",icon_url:"/api/playstore/icon?id=com.google.android.apps.dynamite",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.dynamite",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Voice",category:"اتصال",developer:"Google LLC",description:"إدارة المكالمات والرسائل عبر Google Voice حيث تتوفر.",package_name:"com.google.android.apps.googlevoice",icon_url:"/api/playstore/icon?id=com.google.android.apps.googlevoice",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.googlevoice",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Opinion Rewards",category:"خدمات",developer:"Google LLC",description:"شارك في استطلاعات الرأي المؤهلة واحصل على مكافآت.",package_name:"com.google.android.apps.paidtasks",icon_url:"/api/playstore/icon?id=com.google.android.apps.paidtasks",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.paidtasks",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Play Books",category:"تعليم",developer:"Google LLC",description:"اقرأ الكتب الإلكترونية والكتب الصوتية.",package_name:"com.google.android.apps.books",icon_url:"/api/playstore/icon?id=com.google.android.apps.books",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.books",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Lens",category:"أدوات",developer:"Google LLC",description:"ابحث بصرياً عن الأشياء والنصوص باستخدام الكاميرا.",package_name:"com.google.ar.lens",icon_url:"/api/playstore/icon?id=com.google.ar.lens",source_url:"https://play.google.com/store/apps/details?id=com.google.ar.lens",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Recorder",category:"أدوات",developer:"Google LLC",description:"سجل الصوت وأنشئ تفريغاً نصياً على الأجهزة المدعومة.",package_name:"com.google.android.apps.recorder",icon_url:"/api/playstore/icon?id=com.google.android.apps.recorder",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.recorder",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Pixel Camera",category:"ترفيه",developer:"Google LLC",description:"التقط الصور والفيديو على أجهزة Pixel المدعومة.",package_name:"com.google.android.GoogleCamera",icon_url:"/api/playstore/icon?id=com.google.android.GoogleCamera",source_url:"https://play.google.com/store/apps/details?id=com.google.android.GoogleCamera",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Pixel Studio",category:"ترفيه",developer:"Google LLC",description:"أنشئ صوراً وملصقات على أجهزة Pixel المدعومة.",package_name:"com.google.android.apps.pixel.creativeassistant",icon_url:"/api/playstore/icon?id=com.google.android.apps.pixel.creativeassistant",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.pixel.creativeassistant",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Health Connect",category:"صحة",developer:"Google LLC",description:"إدارة مشاركة بيانات الصحة واللياقة بين التطبيقات.",package_name:"com.google.android.apps.healthdata",icon_url:"/api/playstore/icon?id=com.google.android.apps.healthdata",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Device Policy",category:"أعمال",developer:"Google LLC",description:"إدارة الأجهزة ضمن المؤسسات التي تستخدم Google Workspace.",package_name:"com.google.android.apps.enterprise.dmagent",icon_url:"/api/playstore/icon?id=com.google.android.apps.enterprise.dmagent",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.enterprise.dmagent",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Admin",category:"أعمال",developer:"Google LLC",description:"إدارة حسابات وخدمات Google Workspace للمشرفين.",package_name:"com.google.android.apps.enterprise.cpanel",icon_url:"/api/playstore/icon?id=com.google.android.apps.enterprise.cpanel",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.enterprise.cpanel",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Cloud",category:"أعمال",developer:"Google LLC",description:"إدارة موارد Google Cloud ومتابعة التنبيهات.",package_name:"com.google.android.apps.cloudconsole",icon_url:"/api/playstore/icon?id=com.google.android.apps.cloudconsole",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.cloudconsole",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Google Maps Go",category:"سفر",developer:"Google LLC",description:"نسخة خفيفة من الخرائط للأجهزة والاتصالات المحدودة.",package_name:"com.google.android.apps.mapslite",icon_url:"/api/playstore/icon?id=com.google.android.apps.mapslite",source_url:"https://play.google.com/store/apps/details?id=com.google.android.apps.mapslite",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ قد يختلف التوفر حسب الجهاز والبلد، تحقق من الناشر قبل التثبيت."},
  {name:"Proton Calendar",category:"أدوات",developer:"Proton AG",description:"نظم مواعيدك وتقويماتك مع مزايا الخصوصية من Proton.",package_name:"ch.protonmail.android.calendar",icon_url:"/api/playstore/icon?id=ch.protonmail.android.calendar",source_url:"https://play.google.com/store/apps/details?id=ch.protonmail.android.calendar",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."},
  {name:"Proton Drive",category:"أدوات",developer:"Proton AG",description:"خزن ملفاتك وشاركها عبر مساحة تخزين سحابية مشفرة.",package_name:"ch.protonmail.android.drive",icon_url:"/api/playstore/icon?id=ch.protonmail.android.drive",source_url:"https://play.google.com/store/apps/details?id=ch.protonmail.android.drive",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."},
  {name:"Proton Pass",category:"أدوات",developer:"Proton AG",description:"احفظ كلمات المرور والهويات الرقمية في مدير كلمات مرور.",package_name:"proton.me.protonpass",icon_url:"/api/playstore/icon?id=proton.me.protonpass",source_url:"https://play.google.com/store/apps/details?id=proton.me.protonpass",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."},
  {name:"DuckDuckGo Browser",category:"أدوات",developer:"DuckDuckGo",description:"تصفح الويب مع أدوات خصوصية وحماية من التتبع.",package_name:"com.duckduckgo.mobile.android",icon_url:"/api/playstore/icon?id=com.duckduckgo.mobile.android",source_url:"https://play.google.com/store/apps/details?id=com.duckduckgo.mobile.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."},
  {name:"Yandex Browser",category:"أدوات",developer:"Yandex",description:"تصفح الإنترنت مع أدوات بحث وترجمة مدمجة.",package_name:"com.yandex.browser",icon_url:"/api/playstore/icon?id=com.yandex.browser",source_url:"https://play.google.com/store/apps/details?id=com.yandex.browser",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."},
  {name:"Yandex Maps",category:"سفر",developer:"Yandex",description:"استكشف الخرائط والطرق والمواصلات والأماكن.",package_name:"ru.yandex.yandexmaps",icon_url:"/api/playstore/icon?id=ru.yandex.yandexmaps",source_url:"https://play.google.com/store/apps/details?id=ru.yandex.yandexmaps",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."},
  {name:"NordVPN",category:"أدوات",developer:"Nord Security",description:"اتصل بخوادم VPN وأدر إعدادات الخصوصية والاتصال.",package_name:"com.nordvpn.android",icon_url:"/api/playstore/icon?id=com.nordvpn.android",source_url:"https://play.google.com/store/apps/details?id=com.nordvpn.android",source_kind:"official_store",source_label:"Google Play الرسمي",source_reason:"صفحة التطبيق على متجر Google Play الرسمي؛ تحقق من التوفر والناشر قبل التثبيت."}
];

function attachAppIconFallbacks(container) {
  if (!container) return;
  container.querySelectorAll(".app-icon img").forEach(img => {
    img.addEventListener("error", () => {
      const card = img.closest(".app-open-card");
      const name = card?.querySelector("h3")?.textContent?.trim() || "ت";
      const fallback = document.createElement("span");
      fallback.className = "icon-pending";
      fallback.setAttribute("aria-hidden", "true");
      fallback.textContent = Array.from(name)[0] || "ت";
      img.replaceWith(fallback);
    }, { once: true });
  });
}

let extendedOfficialCatalogPromise;
async function loadExtendedOfficialCatalog() {
  if (!extendedOfficialCatalogPromise) {
    extendedOfficialCatalogPromise = fetch("/official-app-catalog.json", { credentials: "same-origin" })
      .then(response => response.ok ? response.json() : [])
      .then(items => Array.isArray(items) ? items : [])
      .catch(error => { console.warn("Extended official catalog unavailable", error); return []; });
  }
  return extendedOfficialCatalogPromise;
}

async function loadApps() {
  syncCategoryUI();
  const query = searchInput?.value.trim() || "";
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  try {
    // Keep the built-in, publisher-linked directory usable when D1 is unavailable
    // or its optional catalog columns have not been migrated yet.
    let data = { apps: [] };
    try {
      const response = await fetch("/api/apps?" + params.toString(), { credentials: "same-origin" });
      if (response.ok) data = await response.json();
      else console.warn("Dahab Play D1 catalog unavailable; showing the built-in directory.");
    } catch (catalogError) {
      console.warn("Dahab Play D1 catalog request failed; showing the built-in directory.", catalogError);
    }
    const aliases = {
      "تواصل اجتماعي":"تواصل","اجتماعي":"تواصل","مراسلة":"تواصل","اتصالات":"تواصل",
      "وسائط وفيديو":"ترفيه","وسائط":"ترفيه","فيديو":"ترفيه","صوتيات":"ترفيه",
      "أدوات وإنترنت":"أدوات","أدوات و إنترنت":"أدوات","إنترنت":"أدوات","أدوات":"أدوات",
      "ألعاب":"ألعاب","العاب":"ألعاب","تعليم":"تعليم","كتب":"كتب","تعديل":"تعديل",
      "تخصيص":"تعديل","تسوق":"تسوق","خدمات":"خدمات","سفر":"سفر","رياضة":"رياضة",
      "Communication":"تواصل","Social":"تواصل","Games":"ألعاب","Game":"ألعاب",
      "Utilities":"أدوات","Tools":"أدوات","Education":"تعليم","Books":"كتب",
      "Personalization":"تعديل","Entertainment":"ترفيه","Shopping":"تسوق",
      "Services":"خدمات","Travel":"سفر","Sports":"رياضة"
    };
    const verifiedApps = (Array.isArray(data.apps) ? data.apps : [])
      .filter(app => {
        const internalApk = typeof app.download_url === "string" && app.download_url.startsWith("/api/apps/");
        let officialSource = false;
        try {
          const source = new URL(app.source_url || "");
          officialSource = source.protocol === "https:" && Boolean(app.source_kind);
        } catch {}
        return internalApk || officialSource;
      })
      .map(app => ({ ...app, category: aliases[app.category] || app.category || "أدوات" }))
      .filter(app => query || app.category === activeCategory);
    const extendedCatalog = await loadExtendedOfficialCatalog();
    const knownNames = new Set(officialCompanyApps.map(app => String(app.name || "").toLowerCase()));
    const builtInCatalog = [...officialCompanyApps, ...extendedCatalog
      .filter(app => app && app.name && !knownNames.has(String(app.name).toLowerCase()))
      .map(app => ({ ...app, source_kind: "official_web", source_label: "المصدر الرسمي للناشر", source_reason: "يفتح رابط الناشر الرسمي. لا يوزّع دهب بلاي ملفات APK غير موثقة." }))];
    const officialMatches = builtInCatalog.filter(app =>
      (query || (aliases[app.category] || app.category) === activeCategory) &&
      (!query || (app.name + " " + app.description + " " + app.developer).toLowerCase().includes(query.toLowerCase())) &&
      !verifiedApps.some(existing => existing.name.toLowerCase() === app.name.toLowerCase())
    ).map(app => ({ ...app, category: aliases[app.category] || app.category || "أدوات" }));
    const displayApps = [...verifiedApps, ...officialMatches];
    window.dahabCatalog = [...verifiedApps, ...builtInCatalog, ...Object.values(walletApps || {})];
    count.textContent = displayApps.length + " تطبيق متاح";
    root.innerHTML = displayApps.length ? displayApps.map(app => {
      const safeIcon = typeof app.icon_url === "string" && (/^https:\/\//i.test(app.icon_url) || /^\/api\/playstore\/icon\?id=[A-Za-z0-9._]+$/.test(app.icon_url));
      const initial = String(app.name || "ت").trim().charAt(0) || "ت";
      const iconMarkup = app.icon_markup || (safeIcon
        ? '<img src="' + escapeHtml(app.icon_url) + '" alt="" loading="lazy">'
        : '<span class="icon-pending" aria-hidden="true">' + escapeHtml(initial) + '</span>');
      const payload = escapeHtml(JSON.stringify({
        id:app.id || "", name:app.name || "", description:app.description || "",
        category:app.category || "أدوات", version:app.version || "",
        developer:app.developer || "", package_name:app.package_name || "",
        icon_url:app.icon_url || "", icon_markup:app.icon_markup || "", rating:app.rating || "",
        review_count:app.review_count || 0, downloads:app.downloads || 0,
        download_url:app.download_url || "", direct_apk:app.direct_apk === true,
        wallet_kind:app.wallet_kind || "", source_url:app.source_url || "",
        source_kind:app.source_kind || "", source_label:app.source_label || "",
        source_reason:app.source_reason || "", license:app.license || ""
      }));
      return '<article class="app app-open-card" role="button" tabindex="0" data-open-app="' + payload +
        '" aria-label="تفاصيل ' + escapeHtml(app.name || "التطبيق") + '">' +
        '<div class="app-card-top"><div class="app-icon">' + iconMarkup + '</div>' +
        '<div class="app-heading"><div class="meta">' + escapeHtml(app.category) + '</div><h3>' +
        escapeHtml(app.name || "تطبيق") + '</h3></div></div>' +
        '<p class="app-description">' + escapeHtml(app.description || "لا يوجد وصف بعد") + '</p>' +
        '<div class="meta app-meta">الإصدار: ' + escapeHtml(app.version || "—") +
        ' · التنزيلات: ' + (Number(app.downloads) || 0) + '</div></article>';
    }).join("") : '<article class="empty">لا توجد تطبيقات بهذا القسم اجتازت التحقق من ملف APK ومصدره بعد.</article>';
    attachAppIconFallbacks(root);

    const fdroidRoot = document.querySelector("#fdroid-apps");
    const fdroidSection = document.querySelector("#fdroid-section");
    if (fdroidRoot && fdroidSection) {
      fdroidRoot.replaceChildren();
      fdroidSection.hidden = query.length < 2;
      if (query.length >= 2) {
        try {
          const fdroidResponse = await fetch("/api/fdroid/search?q=" + encodeURIComponent(query));
          const fdroidData = await fdroidResponse.json();
          const fdroidApps = Array.isArray(fdroidData.apps) ? fdroidData.apps : [];
          const cards = fdroidApps.map(app => {
            const payload = escapeHtml(JSON.stringify(app));
            const icon = app.icon_url
              ? '<img src="' + escapeHtml(app.icon_url) + '" alt="" loading="lazy">'
              : '<span aria-hidden="true">' + escapeHtml((app.name || "F").charAt(0)) + '</span>';
            return '<article class="app app-open-card" role="button" tabindex="0" data-open-app="' + payload +
              '" aria-label="تفاصيل ' + escapeHtml(app.name) + '">' +
              '<div class="app-card-top"><div class="app-icon">' + icon + '</div>' +
              '<div class="app-heading"><div class="meta">F-Droid</div><h3>' + escapeHtml(app.name) +
              '</h3></div></div><p class="app-description">' + escapeHtml(app.description || "تطبيق مجاني ومفتوح المصدر.") +
              '</p><div class="meta app-meta">المصدر: F-Droid الرسمي</div></article>';
          });
          fdroidRoot.innerHTML = cards.length ? cards.join("") :
            '<article class="empty">ما لقينا نتائج مطابقة في F-Droid.</article>';
          attachAppIconFallbacks(fdroidRoot);
          window.dahabCatalog = [...verifiedApps, ...builtInCatalog, ...Object.values(walletApps || {}), ...fdroidApps];
        } catch {
          fdroidRoot.innerHTML = '<article class="empty">تعذر الاتصال بمستودع F-Droid حالياً.</article>';
        }
      }
    }
    renderLibrary();
  } catch {
    count.textContent = "تعذر تحميل الكتالوج";
    root.innerHTML = '<article class="empty">تعذر تحميل التطبيقات الموثقة حالياً. جرّب لاحقاً.</article>';
    const fdroidSection = document.querySelector("#fdroid-section");
    if (fdroidSection) fdroidSection.hidden = true;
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
    a.download = (card.querySelector("h3")?.textContent || "app").replace(/[^\w\u0600-\u06FF-]+/g, "_") + ".apk";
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

// Populate the home screen with real, source-checked apps instead of empty placeholder tiles.
async function loadHomeFeaturedApps() {
  const grid = document.querySelector(".reserved-apps-grid");
  const heading = document.querySelector(".reserved-apps-heading h2");
  const note = document.querySelector(".reserved-apps-heading span");
  if (!grid) return;
  if (heading) heading.textContent = "أفضل التطبيقات والألعاب";
  if (note) note.textContent = "مصادر رسمية وتطبيقات موثقة";
  grid.innerHTML = '<article class="empty">جارٍ تحميل التطبيقات الموثقة…</article>';
  try {
    // Keep the home screen populated from the verified built-in directory
    // when the optional D1 catalog is unavailable.
    let data = { apps: [] };
    try {
      const response = await fetch("/api/apps", { credentials: "same-origin" });
      if (response.ok) data = await response.json();
      else console.warn("Dahab Play featured catalog unavailable; using built-in entries.");
    } catch (catalogError) {
      console.warn("Dahab Play featured catalog request failed; using built-in entries.", catalogError);
    }
    const aliases = {
      "تواصل اجتماعي":"تواصل","اجتماعي":"تواصل","مراسلة":"تواصل","اتصالات":"تواصل",
      "وسائط وفيديو":"ترفيه","وسائط":"ترفيه","فيديو":"ترفيه","أدوات وإنترنت":"أدوات",
      "Communication":"تواصل","Social":"تواصل","Games":"ألعاب","Game":"ألعاب",
      "Utilities":"أدوات","Tools":"أدوات","Education":"تعليم","Entertainment":"ترفيه"
    };
    const verified = (Array.isArray(data.apps) ? data.apps : []).filter(app => {
      const internalApk = typeof app.download_url === "string" && app.download_url.startsWith("/api/apps/");
      try { return internalApk || (new URL(app.source_url || "").protocol === "https:" && !!app.source_kind); }
      catch { return false; }
    }).map(app => ({...app, category: aliases[app.category] || app.category || "أدوات"}));
    const all = [...verified, ...officialCompanyApps];
    const byName = new Map();
    all.forEach(app => { if (app.name && !byName.has(app.name.toLowerCase())) byName.set(app.name.toLowerCase(), app); });
    const preferred = ["Telegram","WhatsApp Messenger","Google Maps","Gmail","Roblox","PUBG Mobile","Free Fire","Clash of Clans","YouTube","ChatGPT","Brawl Stars","Subway Surfers"];
    const featured = preferred.map(name => byName.get(name.toLowerCase())).filter(Boolean);
    for (const app of all) {
      if (featured.length >= 12) break;
      if (app.name && !featured.some(item => item.name.toLowerCase() === app.name.toLowerCase())) featured.push(app);
    }
    if (!featured.length) throw new Error("no_verified_apps");
    grid.innerHTML = featured.slice(0, 12).map(app => {
      const payload = escapeHtml(JSON.stringify({
        id:app.id || "", name:app.name || "", description:app.description || "",
        category:app.category || "أدوات", version:app.version || "",
        developer:app.developer || "", package_name:app.package_name || "",
        icon_url:app.icon_url || "", icon_markup:app.icon_markup || "",
        rating:app.rating || "", review_count:app.review_count || 0, downloads:app.downloads || 0,
        download_url:app.download_url || "", direct_apk:app.direct_apk === true,
        source_url:app.source_url || "", source_kind:app.source_kind || "",
        source_label:app.source_label || "", source_reason:app.source_reason || "", license:app.license || ""
      }));
      const icon = app.icon_markup || (app.icon_url && (/^https:\/\//i.test(app.icon_url) || /^\/api\/playstore\/icon\?id=[A-Za-z0-9._]+$/.test(app.icon_url))
        ? '<img src="' + escapeHtml(app.icon_url) + '" alt="" loading="lazy">'
        : '<span class="icon-pending" aria-hidden="true">' + escapeHtml((app.name || "ت").charAt(0)) + '</span>');
      return '<article class="app app-open-card" role="button" tabindex="0" data-open-app="' + payload +
        '" aria-label="تفاصيل ' + escapeHtml(app.name) + '"><div class="app-card-top"><div class="app-icon">' + icon +
        '</div><div class="app-heading"><div class="meta">' + escapeHtml(app.category || "تطبيقات") +
        '</div><h3>' + escapeHtml(app.name) + '</h3></div></div><p class="app-description">' +
        escapeHtml(app.description || "افتح التفاصيل لمعرفة المصدر وخيارات التثبيت.") +
        '</p><div class="meta app-meta">' + escapeHtml(app.developer || "المصدر الرسمي") + '</div></article>';
    }).join("");
    attachAppIconFallbacks(grid);
    window.dahabCatalog = [...verified, ...officialCompanyApps, ...Object.values(walletApps || {})];
  } catch {
    grid.innerHTML = '<article class="empty">تعذر تحميل التطبيقات الآن. تحقق من الاتصال ثم أعد فتح دهب بلاي.</article>';
  }
}
const homeFeaturedGrid = document.querySelector(".reserved-apps-grid");
homeFeaturedGrid?.addEventListener("click", event => {
  const card = event.target.closest("[data-open-app]");
  if (!card) return;
  try { openAppDetails(JSON.parse(card.dataset.openApp)); }
  catch { /* Ignore malformed card data. */ }
});
homeFeaturedGrid?.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-open-app]");
  if (!card) return;
  event.preventDefault();
  try { openAppDetails(JSON.parse(card.dataset.openApp)); }
  catch { /* Ignore malformed card data. */ }
});
loadApps();
loadHomeFeaturedApps();

searchInput?.addEventListener("input", () => {
  if (searchInput.value.trim()) setStoreView("catalog");
  loadApps();
});
categories?.addEventListener("click", event => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category || "تواصل";
  setStoreView("catalog");
  syncCategoryUI();
  loadApps();
});



const appDetailDialog = document.querySelector("#app-detail-dialog");
let selectedDetailApp = null;
let nativeDownloadActive = "";
function dahabVersionCompare(a, b) {
  const left = String(a || "").match(/\\d+/g)?.map(Number) || [];
  const right = String(b || "").match(/\\d+/g)?.map(Number) || [];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const x = left[i] || 0, y = right[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return String(a || "").localeCompare(String(b || ""));
}
function nativeAppId(app) { return String(app?.id || app?.package_name || app?.name || "app"); }
function nativeVersion(app) { return String(app?.version || "current"); }
function nativeStatusMarkup(status) {
  if (!selectedDetailApp || !status || status.appId !== nativeAppId(selectedDetailApp)) return;
  const app = selectedDetailApp;
  if (status.packageName && !app.package_name) app.package_name = status.packageName;
  const wrap = document.querySelector("#app-detail-download");
  const progress = document.querySelector("#app-detail-progress");
  const statusText = document.querySelector("#app-detail-download-status");
  const action = wrap?.querySelector("[data-native-action]");
  if (!action) return;
  const installed = status.installed === true;
  const upToDate = installed && dahabVersionCompare(status.versionName, app.version) >= 0;
  if (!installed) wrap.querySelectorAll('[data-native-action="uninstall"]').forEach(button => button.remove());
  if (installed && upToDate) {
    wrap.querySelectorAll('[data-native-action="uninstall"]').forEach(button => button.remove());
    action.outerHTML = '<button type="button" class="download-btn install-btn" data-native-action="open"><span class="install-button-icon">▶</span><span>فتح</span></button><button type="button" class="detail-cancel-btn" data-native-action="uninstall">حذف</button>';
    if (progress) progress.hidden = true;
    if (statusText) statusText.textContent = "التطبيق مثبت على جهازك · الإصدار " + (status.versionName || app.version);
    return;
  }
  if (installed && !upToDate) {
    wrap.querySelectorAll('[data-native-action="uninstall"]').forEach(button => button.remove());
    action.outerHTML = '<button type="button" class="download-btn install-btn" data-native-action="' + (status.downloaded ? "install" : "download") + '"><span class="install-button-icon">↻</span><span>' + (status.downloaded ? "تثبيت التحديث" : "تحديث") + '</span></button><button type="button" class="detail-cancel-btn" data-native-action="uninstall">حذف</button>';
    if (statusText) statusText.textContent = "المثبت حالياً " + (status.versionName || "إصدار أقدم") + " · المتوفر " + (app.version || "الأحدث");
  } else if (status.downloaded) {
    action.dataset.nativeAction = "install";
    action.innerHTML = '<span class="install-button-icon">✓</span><span>تثبيت</span>';
    if (statusText) statusText.textContent = "اكتمل التنزيل. اضغط تثبيت لفتح مثبت Android.";
  } else {
    action.dataset.nativeAction = "download";
    action.innerHTML = '<span class="install-button-icon">↓</span><span>تنزيل وتثبيت</span>';
    if (statusText) statusText.textContent = "سيُحفظ ملف التثبيت داخل دهب بلاي ثم يُفتح مثبت Android.";
  }
  if (progress && status.downloaded) {
    const bytes = Number(status.downloadedBytes) || 0;
    const ring = progress.querySelector(".progress-ring");
    const value = progress.querySelector(".progress-value");
    const label = progress.querySelector(".progress-status");
    const size = progress.querySelector(".progress-size");
    ring?.style.setProperty("--progress", "100%");
    ring?.classList.remove("is-indeterminate");
    if (value) value.textContent = "100%";
    if (label) label.textContent = "الملف جاهز للتثبيت";
    if (size) size.textContent = (bytes / 1048576).toFixed(2) + " MB · محفوظ داخل دهب بلاي";
    progress.hidden = false;
  } else if (progress) progress.hidden = true;
}
window.onDahabAppStatus = raw => {
  try { nativeStatusMarkup(typeof raw === "string" ? JSON.parse(raw) : raw); } catch {}
};
window.onDahabNativeDownloadProgress = raw => {
  let data;
  try { data = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { return; }
  if (!selectedDetailApp || data.appId !== nativeAppId(selectedDetailApp)) return;
  const progress = document.querySelector("#app-detail-progress");
  const received = Number(data.received) || 0, total = Number(data.total) > 0 ? Number(data.total) : 0;
  const percent = total > 0 ? Math.max(1, Math.min(100, Math.round(received / total * 100))) : (data.done ? 100 : 0);
  const sizeText = (received / 1048576).toFixed(2) + " MB" + (total > 0 ? " / " + (total / 1048576).toFixed(2) + " MB" : " · الحجم الكلي غير معروف");
  if (progress) {
    const ring = progress.querySelector(".progress-ring");
    const value = progress.querySelector(".progress-value");
    const label = progress.querySelector(".progress-status");
    const size = progress.querySelector(".progress-size");
    ring?.style.setProperty("--progress", percent + "%");
    ring?.classList.toggle("is-indeterminate", !total && !data.done);
    if (value) value.textContent = total ? percent + "%" : (data.done ? "100%" : "…");
    if (label) label.textContent = data.error ? "فشل التنزيل" : data.done ? "اكتمل التنزيل" : "جاري التنزيل";
    if (size) size.textContent = sizeText;
    progress.hidden = false;
  }
  const status = document.querySelector("#app-detail-download-status");
  if (status) status.textContent = data.error ? data.error : data.done ? "اكتمل التنزيل · أصبح زر التثبيت جاهزاً." : "جاري التنزيل · " + sizeText;
  if (data.done || data.error) {
    nativeDownloadActive = "";
    if (data.done) window.DahabNative?.getAppStatus(nativeAppId(selectedDetailApp), selectedDetailApp.package_name || "", nativeVersion(selectedDetailApp));
    else {
      const button = document.querySelector('#app-detail-download [data-native-action]');
      if (button) { button.disabled = false; button.dataset.nativeAction = "download"; button.textContent = "إعادة المحاولة"; }
    }
  }
};
window.onDahabNativeInstallError = raw => {
  let data; try { data = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { return; }
  const status = document.querySelector("#app-detail-download-status");
  if (status) status.textContent = data.error || "تعذر فتح مثبت Android.";
};
window.refreshDahabCurrentAppStatus = () => {
  const app = selectedDetailApp;
  if (app && window.DahabNative) window.DahabNative.getAppStatus(nativeAppId(app), app.package_name || "", nativeVersion(app));
};
async function openAppDetails(app) {
  selectedDetailApp = app;
  document.querySelector("#app-detail-title").textContent = app.name || "تطبيق";
  const detailCategoryAliases = {
    "System Tools":"أدوات","Productivity":"أدوات","Network & Privacy":"أدوات","Media":"ترفيه",
    "Reading & Maps":"كتب","Cloud & Self-Hosted":"أدوات","Customization":"تعديل","Root & Mods":"أدوات",
    "Communication":"تواصل","Social":"تواصل","Games":"ألعاب","Game":"ألعاب","Education":"تعليم",
    "Books":"كتب","Personalization":"تعديل","Entertainment":"ترفيه","Shopping":"تسوق",
    "Services":"خدمات","Travel":"سفر","Sports":"رياضة"
  };
  const rawDetailCategory = String(app.category || "أدوات");
  document.querySelector("#app-detail-category").textContent = detailCategoryAliases[rawDetailCategory] || rawDetailCategory;
  const rawDetailDescription = String(app.description || "");
  document.querySelector("#app-detail-description").textContent = /[\u0600-\u06FF]/.test(rawDetailDescription)
    ? rawDetailDescription
    : "تطبيق أندرويد باسم " + (app.name || "التطبيق") +
      ". راجع الإصدار والمطوّر ومصدر التنزيل الظاهرين في هذه الصفحة قبل التثبيت.";
  document.querySelector("#app-detail-version").textContent = "الإصدار: " + (app.version || "غير محدد") + (app.license ? " · الترخيص: " + app.license : "");
  const developer = document.querySelector("#app-detail-developer");
  if (developer) developer.textContent = "المطوّر: " + (app.developer || "غير محدد");
  const icon = document.querySelector("#app-detail-icon");
  icon.replaceChildren();
  if (app.icon_markup) icon.innerHTML = app.icon_markup;
  else if (app.icon_url && (/^https:\/\//i.test(app.icon_url) || /^\/api\/playstore\/icon\?id=[A-Za-z0-9._]+$/.test(app.icon_url))) {
    const img = document.createElement("img"); img.src = app.icon_url; img.alt = "";
    img.addEventListener("error", () => { icon.textContent = (app.name || "ت").trim().charAt(0) || "ت"; }, { once: true });
    icon.append(img);
  } else icon.textContent = (app.name || "ت").trim().charAt(0);
  const download = document.querySelector("#app-detail-download");
  const isMetaApp = /^(?:meta|whatsapp llc)$/i.test(String(app.developer || "").trim()) || /^(?:facebook(?: lite)?|messenger|instagram|whatsapp(?: messenger)?)$/i.test(String(app.name || "").trim());
  const hasInternalApk = !isMetaApp && typeof app.download_url === "string" && app.download_url.startsWith("/api/apps/");
  const isDirectApk = !isMetaApp && app.direct_apk === true && typeof app.download_url === "string";
  let externalSource = "";
  try {
    const parsedSource = new URL(app.source_url || "");
    if (parsedSource.protocol === "https:" || (parsedSource.protocol === "http:" && parsedSource.hostname === "app.syriatel.sy")) externalSource = parsedSource.href;
  } catch {}
  if (isMetaApp) externalSource = "";
  const sourceLabel = escapeHtml(app.source_label || (app.wallet_kind === "sham" ? "الموقع الرسمي لشام كاش" : "الموقع الرسمي للمطوّر"));
  const isWallet = ["sham", "syriatel", "mtn"].includes(app.wallet_kind);
  const sourceReason = isMetaApp
    ? "وفق سياسة دهب بلاي، لا نعرض تنزيل تطبيقات Meta إلا عند التحقق من رابط APK مباشر مستضاف رسمياً من Meta. لا يتوفر حالياً رابط مستوفٍ لهذا الشرط، لذلك لن نوجّهك إلى متجر أو صفحة خارجية ولن نستضيف نسخة غير موثّقة."
    : app.wallet_kind === "sham"
    ? "لماذا نوجّهك إلى المصدر الرسمي؟ لأن شام كاش محفظة مالية، وسلامة الحساب والبيانات والمعاملات مهمة. نفتح موقع الشركة الرسمي حتى تحصل على النسخة الصحيحة والحديثة، ولا نستضيف APK غير موثّق أو قديم."
    : isWallet
      ? "لماذا نوجّهك إلى المصدر الرسمي؟ لأن تطبيقات الدفع والمحافظ تتعامل مع حسابك وبياناتك المالية. نعتمد رابط الشركة نفسها لتقليل مخاطر النسخ المعدّلة أو غير الموثّقة وحماية حقوق المطوّر."
      : app.source_kind === "fdroid"
        ? "لماذا نوجّهك إلى هذا المصدر؟ صفحة F-Droid تعرض الإصدار ومتطلبات Android ومعلومات التوقيع والترخيص، ويمكنك مراجعة هذه التفاصيل قبل التنزيل."
        : app.source_kind === "2113"
          ? "لماذا نوجّهك إلى مصدر التطبيق؟ نعرض بيانات المصدر المتاحة للتطبيق، ويجب أن تتطابق معلومات الحزمة والإصدار والتوقيع والترخيص قبل اعتماد أي ملف. لا نعرض ملفاً غير موثّق على أنه رسمي."
          : app.source_reason || "لماذا نوجّهك إلى المصدر الرسمي؟ لأن المطوّر هو المرجع للتحقق من أصالة النسخة وحقوق النشر والتحديثات. نفضّل فتح مصدره الموثوق بدلاً من توزيع ملف غير معتمد.";
  const sourceUrl = hasInternalApk ? "" : (externalSource || (isDirectApk ? app.download_url : ""));
  let actionMarkup = "";
  if (isDirectApk) {
    const directNote = app.wallet_kind === "syriatel"
      ? "هذا رابط التنزيل المعتمد لتطبيق «أقرب إليك» من سيريتل؛ خدمة سيريتل كاش تعمل ضمن التطبيق وليست تطبيقاً مستقلاً."
      : "يتوفر رابط APK مباشر من المصدر المحدد. بعد اكتمال التنزيل افتح الملف ووافق على التثبيت من Android.";
    actionMarkup = '<div class="detail-actions"><a class="download-btn install-btn direct-apk-btn" data-apk-download href="' + escapeHtml(app.download_url) + '" target="_self" rel="noopener noreferrer">تثبيت · تنزيل APK</a></div><p class="link-note">' + escapeHtml(directNote) + '</p>';
  } else if (hasInternalApk) {
    const nativeReady = Boolean(window.DahabNative);
    actionMarkup = '<div class="detail-actions">' +
      (nativeReady
        ? '<button type="button" class="download-btn install-btn" data-native-action="download"><span class="install-button-icon">↓</span><span>تنزيل وتثبيت</span></button>'
        : '<a class="download-btn install-btn" data-internal-apk-download href="' + escapeHtml(app.download_url) + '" target="_self"><span class="install-button-icon" aria-hidden="true">↓</span><span>تنزيل APK</span></a>') +
      '</div><div class="detail-download-progress" id="app-detail-progress" hidden aria-live="polite"><div class="progress-ring" role="img" aria-label="تقدم التنزيل"><span class="progress-value">0%</span></div><div class="detail-progress-copy"><strong class="progress-status">جاهز للتنزيل</strong><small class="progress-size">0.00 MB / —</small></div></div><p id="app-detail-download-status" class="link-note" aria-live="polite">سيُعرض التقدم والحجم، وبعد اكتمال التنزيل سيظهر زر تثبيت Android.</p>';
  } else if (externalSource) {
    const externalInstallNote = app.source_kind === "official_store"
      ? "هذا الزر يفتح صفحة التطبيق في متجر Google Play الرسمي؛ اضغط تثبيت داخل المتجر لإكمال العملية."
      : "هذا الزر يفتح صفحة المطوّر الرسمية ولا يثبت التطبيق تلقائياً؛ أكمل التنزيل من الموقع إذا كان متاحاً.";
    actionMarkup = '<div class="detail-actions"><a class="download-btn install-btn external-source-btn" href="' + escapeHtml(externalSource) + '" target="_blank" rel="noopener noreferrer">فتح المصدر للتثبيت</a></div><p class="link-note">' + escapeHtml(externalInstallNote) + '</p>';
  } else {
    actionMarkup = '<div class="detail-actions"><button type="button" class="download-btn install-btn install-unavailable" disabled>التثبيت غير متاح حالياً</button></div><p class="link-note">مصدر التنزيل قيد التحقق، ولن نعرض رابطاً غير موثوق.</p>';
  }
  const sourceMarkup = hasInternalApk ? "" : (sourceUrl
    ? '<section class="source-note"><h3>المصدر الرسمي</h3><p><strong>' + sourceLabel + '</strong></p><p>' + escapeHtml(sourceReason) + '</p><a class="official-source-link" href="' + escapeHtml(sourceUrl) + '" target="_blank" rel="noopener noreferrer">زيارة المصدر الرسمي</a></section>'
    : '<section class="source-note"><h3>المصدر الرسمي</h3><p>' + escapeHtml(sourceReason) + '</p><p>رابط المصدر الرسمي غير متاح حالياً؛ لن نعرض رابطاً غير متحقق منه.</p></section>');
  download.innerHTML = actionMarkup + sourceMarkup;
  if (window.DahabNative && hasInternalApk) {
    window.DahabNative.getAppStatus(nativeAppId(app), app.package_name || "", nativeVersion(app));
  }
  const internalInstallLink = download.querySelector("a[data-internal-apk-download]");
  if (internalInstallLink) {
    const downloadKey = "dahab-play-downloaded:" +
      encodeURIComponent(String(app.id || app.package_name || app.name || "app")) + ":" +
      encodeURIComponent(String(app.version || "current"));
    internalInstallLink.dataset.downloadKey = downloadKey;
    try {
      if (localStorage.getItem(downloadKey) === "1") {
        internalInstallLink.dataset.downloadComplete = "1";
        internalInstallLink.removeAttribute("href");
        internalInstallLink.setAttribute("aria-disabled", "true");
        internalInstallLink.innerHTML = '<span aria-hidden="true">✓</span><span>تم تنزيل التطبيق</span>';
        updateDetailDownloadProgress(100, "التنزيل مكتمل مسبقاً");
        const completedStatus = download.querySelector("#app-detail-download-status");
        if (completedStatus) completedStatus.textContent = "هذا الإصدار تم تنزيله من قبل. افتح الملف الذي تم تنزيله وثبّته من Android؛ لن نكرر تنزيله تلقائياً.";
      }
    } catch {}
  }
  const saved = readLibrary().some(item => (app.id && item.id === app.id) || item.name === app.name);
  download.insertAdjacentHTML("beforeend", '<button type="button" class="save-app-btn detail-save-btn" data-save-selected-app>' + (saved ? 'موجود في مكتبتي' : 'إضافة إلى مكتبتي') + '</button>');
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
const walletApps = {
  sham: {
    wallet_kind:"sham", name:"شام كاش", category:"محافظ إلكترونية",
    icon_markup:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="15" width="48" height="36" rx="9" fill="#e7b84f"/><path d="M8 24h48" stroke="#5c3d08" stroke-width="4"/><path d="M40 32h16v12H40a6 6 0 0 1 0-12Z" fill="#fff1c4"/><circle cx="44" cy="38" r="2.5" fill="#6c4a0b"/><path d="M17 11h26" stroke="#fff0bd" stroke-width="4" stroke-linecap="round"/></svg>',
    description:"محفظة إلكترونية لإدارة المدفوعات والخدمات المالية. للوصول إلى التنزيل الصحيح نفتح الموقع الرسمي لشام كاش حتى لا نوزّع ملف APK غير موثّق أو نسخة قديمة.",
    developer:"شام كاش", source_url:"https://shamcash.sy/ar", source_kind:"official_web",
    source_label:"الموقع الرسمي لشام كاش"
  },
  syriatel: {
    wallet_kind:"syriatel", name:"سيريتل كاش", category:"محافظ إلكترونية",
    icon_markup:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="16" y="7" width="32" height="50" rx="8" fill="#e8e5df"/><rect x="20" y="13" width="24" height="34" rx="3" fill="#a8212c"/><circle cx="32" cy="52" r="2.5" fill="#a8212c"/><path d="M25 29c4-5 10-5 14 0M28 34c2-2 6-2 8 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    description:"خدمة الدفع والتحويل الإلكتروني من سيريتل. الخدمة تعمل عبر تطبيق «أقرب إليك» أو الرمز *3040#، وليست تطبيقاً مستقلاً باسم سيريتل كاش.",
    developer:"سيريتل",
    source_url:"http://app.syriatel.sy/a/AAE", source_kind:"official_web",
    source_label:"رابط سيريتل الرسمي لتطبيق أقرب إليك"
  },
  mtn: {
    wallet_kind:"mtn", name:"MTN كاش", category:"محافظ إلكترونية",
    icon_markup:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="7" y="9" width="50" height="46" rx="13" fill="#ffdf00"/><path d="M15 43V21h7l10 12 10-12h7v22h-8V33l-9 10-9-10v10Z" fill="#242018"/><circle cx="49" cy="17" r="4" fill="#fff4a5"/></svg>',
    description:"تطبيق كاش موبايل من MTN للدفع الإلكتروني وإدارة المحفظة. رابط APK المباشر منشور من قناة MTN الرسمية.",
    developer:"MTN Syria", direct_apk:true,
    download_url:"https://mtnsyr.com/Sites/CMS//Files//34551536-5549-457a-af57-9b71317fde1f//CashMobile2022.apk",
    source_url:"https://mtnsyr.com/Sites/CMS//Files//34551536-5549-457a-af57-9b71317fde1f//CashMobile2022.apk",
    source_kind:"direct_apk", source_label:"ملف APK المباشر من MTN"
  }
};
document.querySelector(".download-shortcuts")?.addEventListener("click", event => {
  const trigger = event.target.closest("[data-wallet-app]");
  if (!trigger) return;
  const app = walletApps[trigger.dataset.walletApp];
  if (app) openAppDetails(app);
});

root?.addEventListener("click", event => {
  const trigger = event.target.closest("[data-open-app]");
  if (!trigger) return;
  try { openAppDetails(JSON.parse(trigger.dataset.openApp)); } catch {}
});
root?.addEventListener("keydown", event => {
  const trigger = event.target.closest("[data-open-app]");
  if (!trigger || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  try { openAppDetails(JSON.parse(trigger.dataset.openApp)); } catch {}
});
const fdroidRoot = document.querySelector("#fdroid-apps");
fdroidRoot?.addEventListener("click", event => {
  const trigger = event.target.closest("[data-open-app]");
  if (!trigger) return;
  try { openAppDetails(JSON.parse(trigger.dataset.openApp)); } catch {}
});
fdroidRoot?.addEventListener("keydown", event => {
  const trigger = event.target.closest("[data-open-app]");
  if (!trigger || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  try { openAppDetails(JSON.parse(trigger.dataset.openApp)); } catch {}
});
document.querySelector("#app-detail-close")?.addEventListener("click", () => {
  if (activeDetailDownloadController) activeDetailDownloadController.abort();
  appDetailDialog?.close();
});
let activeDetailDownloadController = null;
function updateDetailDownloadProgress(percent, label, indeterminate = false) {
  const wrap = document.querySelector("#app-detail-progress");
  if (!wrap) return;
  const ring = wrap.querySelector(".progress-ring");
  const value = wrap.querySelector(".progress-value");
  const status = wrap.querySelector(".progress-status");
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  ring?.style.setProperty("--progress", p + "%");
  ring?.classList.toggle("is-indeterminate", indeterminate);
  if (value) value.textContent = indeterminate ? "…" : p + "%";
  if (status) status.textContent = label || "جاري التنزيل";
  wrap.hidden = false;
}
document.querySelector("#app-detail-download")?.addEventListener("click", async event => {
  const nativeButton = event.target.closest("button[data-native-action]");
  if (nativeButton && selectedDetailApp && window.DahabNative) {
    const app = selectedDetailApp;
    const action = nativeButton.dataset.nativeAction;
    const id = nativeAppId(app), version = nativeVersion(app), pkg = app.package_name || "";
    if (action === "download") {
      if (nativeDownloadActive === id) return;
      nativeDownloadActive = id;
      nativeButton.disabled = true;
      nativeButton.innerHTML = '<span class="install-button-spinner"></span><span>جاري التنزيل</span>';
      updateDetailDownloadProgress(0, "بدء التنزيل");
      const size = document.querySelector("#app-detail-progress .progress-size");
      if (size) size.textContent = "0.00 MB / جارٍ تحديد الحجم";
      window.DahabNative.startApkDownload(new URL(app.download_url, location.origin).href, id, pkg, version);
    } else if (action === "install") {
      nativeButton.disabled = true;
      window.DahabNative.installDownloadedApk(id, pkg, version);
      nativeButton.disabled = false;
    } else if (action === "open") {
      window.DahabNative.openInstalledApp(pkg);
    } else if (action === "uninstall") {
      if (confirm("سيطلب Android تأكيد حذف التطبيق من جهازك. متابعة؟")) window.DahabNative.uninstallApp(pkg);
    }
    return;
  }
  const apkLink = event.target.closest("a[data-internal-apk-download]");
  if (apkLink) {
    event.preventDefault();
    if (apkLink.dataset.downloadComplete === "1" || activeDetailDownloadController) return;
    const controller = new AbortController();
    activeDetailDownloadController = controller;
    const cancelButton = document.querySelector("#app-detail-download [data-detail-cancel]");
    const status = document.querySelector("#app-detail-download-status");
    apkLink.setAttribute("aria-busy", "true");
    apkLink.innerHTML = '<span class="install-button-spinner" aria-hidden="true"></span><span>جاري التنزيل</span>';
    updateDetailDownloadProgress(0, "بدء التنزيل");
    if (cancelButton) cancelButton.textContent = "إلغاء التنزيل";
    try {
      const response = await fetch(apkLink.href, { signal: controller.signal, credentials: "same-origin" });
      if (!response.ok) throw new Error("download_failed");
      const total = Number(response.headers.get("Content-Length")) || 0;
      let blob;
      if (response.body?.getReader) {
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          chunks.push(part.value);
          received += part.value.byteLength;
          const percent = total ? Math.max(1, Math.min(99, Math.round(received / total * 100))) : 0;
          const progress = total ? "جاري التنزيل " + percent + "%" : "تم تنزيل " + (received / 1048576).toFixed(1) + " MB";
          updateDetailDownloadProgress(percent, total ? "جاري التنزيل" : progress, !total);
          if (status) status.textContent = progress;
        }
        blob = new Blob(chunks, { type: "application/vnd.android.package-archive" });
      } else {
        blob = await response.blob();
      }
      if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = (selectedDetailApp?.name || "Dahab-Play-App").replace(/[^\w\u0600-\u06FF-]+/g, "_") + ".apk";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      updateDetailDownloadProgress(100, "اكتمل التنزيل");
      apkLink.dataset.downloadComplete = "1";
      try { if (apkLink.dataset.downloadKey) localStorage.setItem(apkLink.dataset.downloadKey, "1"); } catch {}
      apkLink.removeAttribute("href");
      apkLink.setAttribute("aria-disabled", "true");
      apkLink.innerHTML = '<span aria-hidden="true">✓</span><span>تم تنزيل التطبيق</span>';
      if (status) status.textContent = "اكتمل التنزيل. افتح الملف ووافق على التثبيت من Android.";
    } catch (error) {
      updateDetailDownloadProgress(0, error?.name === "AbortError" ? "تم إلغاء التنزيل" : "تعذّر التنزيل");
      if (status) status.textContent = error?.name === "AbortError" ? "تم إلغاء التنزيل." : "تعذّر التنزيل؛ حاول مرة ثانية.";
    } finally {
      activeDetailDownloadController = null;
      apkLink.removeAttribute("aria-busy");
      if (apkLink.dataset.downloadComplete !== "1") apkLink.innerHTML = '<span class="install-button-icon" aria-hidden="true">↻</span><span>إعادة المحاولة</span>';
      if (cancelButton) cancelButton.textContent = "إغلاق";
    }
  }
  if (event.target.closest("[data-detail-cancel]")) {
    if (activeDetailDownloadController) {
      activeDetailDownloadController.abort();
      return;
    }
    appDetailDialog?.close();
  }
  const saveButton = event.target.closest("[data-save-selected-app]");
  if (saveButton && selectedDetailApp) {
    await saveLibraryItem(selectedDetailApp);
    saveButton.textContent = "موجود في مكتبتي";
  }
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
    const loginButton = document.querySelector("#login");
    if (response.ok && data.user) {
      if (loginButton) loginButton.textContent = data.user.display_name || "حسابي";
      setOwnerNavigationVisible(data.user.role === "owner");
      try { await loadAccountLibrary(data.user, { mergeLegacy: true }); }
      catch (error) { accountLibraryUid = ""; libraryStatus(error.message); }
    } else {
      if (loginButton) loginButton.textContent = "الحساب / تسجيل الدخول";
      setOwnerNavigationVisible(false);
      clearAccountLibrarySession();
    }
  } catch {
    setOwnerNavigationVisible(false);
    accountLibraryUid = "";
    libraryStatus("تعذر الاتصال بالمكتبة حالياً؛ بقيت بياناتك المحفوظة على الجهاز.");
  }
}
refreshOwnerNavigation();
async function loadAccountSettings() {
  const status = document.querySelector("#settings-status");
  const profileForm = document.querySelector("#settings-profile-form");
  if (!status || !profileForm) return;
  status.textContent = "جارٍ تحميل بيانات الحساب…";
  try {
    const response = await fetch("/api/account/settings", { credentials: "same-origin" });
    const data = await response.json();
    if (response.status === 401) {
      status.textContent = "سجّل الدخول أولاً حتى تتمكن من إدارة إعدادات حسابك.";
      profileForm.hidden = true;
      return;
    }
    if (!response.ok) throw new Error(data.message || "تعذر تحميل الإعدادات.");
    profileForm.hidden = false;
    document.querySelector("#settings-name").value = data.user.display_name || "";
    document.querySelector("#settings-email").value = data.user.email || "";
    status.textContent = "أنت مسجّل الدخول كـ " + (data.user.role || "مستخدم") + ".";
  } catch (error) { status.textContent = error.message || "تعذر تحميل الإعدادات."; }
}
document.querySelector("#settings-profile-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  const status = document.querySelector("#settings-status");
  const button = document.querySelector("#settings-save-profile");
  button.disabled = true;
  status.textContent = "جارٍ حفظ بيانات الحساب…";
  try {
    const response = await fetch("/api/account/settings", {
      method: "PATCH", credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        display_name: document.querySelector("#settings-name").value.trim(),
        email: document.querySelector("#settings-email").value.trim(),
        current_password: document.querySelector("#settings-current-password").value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر حفظ البيانات.");
    document.querySelector("#settings-current-password").value = "";
    document.querySelector("#login").textContent = data.user.display_name || "حسابي";
    status.textContent = "تم حفظ بيانات الحساب بنجاح.";
  } catch (error) { status.textContent = error.message || "حدث خطأ أثناء الحفظ."; }
  finally { button.disabled = false; }
});
document.querySelector("#settings-password-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  const current = document.querySelector("#settings-password-current").value;
  const next = document.querySelector("#settings-new-password").value;
  const confirm = document.querySelector("#settings-confirm-password").value;
  const status = document.querySelector("#settings-status");
  const button = document.querySelector("#settings-save-password");
  if (next !== confirm) { status.textContent = "كلمتا المرور الجديدتان غير متطابقتين."; return; }
  button.disabled = true;
  status.textContent = "جارٍ تحديث كلمة المرور…";
  try {
    const response = await fetch("/api/account/settings", {
      method: "PATCH", credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        display_name: document.querySelector("#settings-name").value.trim(),
        email: document.querySelector("#settings-email").value.trim(),
        current_password: current, new_password: next
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر تحديث كلمة المرور.");
    document.querySelector("#settings-password-form").reset();
    status.textContent = "تم تحديث كلمة المرور بنجاح.";
  } catch (error) { status.textContent = error.message || "حدث خطأ أثناء التحديث."; }
  finally { button.disabled = false; }
});
const STORE_DISPLAY_KEY = "dahab_store_display_v1";
function applyStoreDisplaySettings(settings = {}) {
  const fontSize = ["normal", "large", "larger"].includes(settings.fontSize) ? settings.fontSize : "normal";
  const theme = settings.theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.storeTheme = theme;
  const themeControl = document.querySelector("#settings-theme");
  if (themeControl) themeControl.value = theme;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = theme === "dark" ? "#10100f" : "#ffffff";
  document.body.dataset.storeFont = fontSize;
  document.body.classList.toggle("store-reduce-motion", !!settings.reduceMotion);
  const fontControl = document.querySelector("#settings-font-size");
  const motionControl = document.querySelector("#settings-reduce-motion");
  if (fontControl) fontControl.value = fontSize;
  if (motionControl) motionControl.checked = !!settings.reduceMotion;
}
function readStoreDisplaySettings() {
  try { return JSON.parse(localStorage.getItem(STORE_DISPLAY_KEY) || "{}"); }
  catch { return {}; }
}
function saveStoreDisplaySettings() {
  const settings = {
    theme: document.querySelector("#settings-theme")?.value === "dark" ? "dark" : "light",
    fontSize: document.querySelector("#settings-font-size")?.value || "normal",
    reduceMotion: !!document.querySelector("#settings-reduce-motion")?.checked
  };
  try { localStorage.setItem(STORE_DISPLAY_KEY, JSON.stringify(settings)); } catch {}
  applyStoreDisplaySettings(settings);
  const status = document.querySelector("#settings-display-status");
  if (status) status.textContent = "تم حفظ إعدادات العرض على هذا الجهاز.";
}
applyStoreDisplaySettings(readStoreDisplaySettings());
document.querySelector("#settings-theme")?.addEventListener("change", saveStoreDisplaySettings);
document.querySelector("#settings-font-size")?.addEventListener("change", saveStoreDisplaySettings);
document.querySelector("#settings-reduce-motion")?.addEventListener("change", saveStoreDisplaySettings);
document.querySelector("#settings-reset-display")?.addEventListener("click", () => {
  try { localStorage.removeItem(STORE_DISPLAY_KEY); } catch {}
  applyStoreDisplaySettings({});
  const status = document.querySelector("#settings-display-status");
  if (status) status.textContent = "تمت استعادة إعدادات العرض الافتراضية.";
});
document.querySelector("#settings-test-notification")?.addEventListener("click", async () => {
  const status = document.querySelector("#settings-notification-status");
  const button = document.querySelector("#settings-test-notification");
  if (!("Notification" in window)) {
    status.textContent = "هذا المتصفح لا يدعم إشعارات النظام.";
    return;
  }
  button.disabled = true;
  try {
    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission !== "granted") throw new Error("لم تسمح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح أو الهاتف.");
    new Notification("دهب بلاي", { body: "الإشعارات تعمل على هذا الجهاز.", icon: "/icon.svg", tag: "dahab-settings-test" });
    status.textContent = "نجح الاختبار؛ الجهاز سمح بعرض الإشعارات.";
  } catch (error) {
    status.textContent = error.message || "تعذر إرسال الإشعار التجريبي.";
  } finally { button.disabled = false; }
});
document.querySelector("#settings-logout")?.addEventListener("click", async () => {
  const button = document.querySelector("#settings-logout");
  button.disabled = true;
  try {
    const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    if (!response.ok) throw new Error("تعذر تسجيل الخروج. حاول مرة ثانية.");
    clearAccountLibrarySession();
    document.querySelector("#login").textContent = "الحساب / تسجيل الدخول";
    setOwnerNavigationVisible(false);
    document.querySelector("#settings-status").textContent = "تم تسجيل الخروج من حسابك.";
    document.querySelector("#settings-profile-form").hidden = true;
    setStoreView("home");
  } catch (error) { document.querySelector("#settings-status").textContent = error.message; }
  finally { button.disabled = false; }
});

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
    try { await loadAccountLibrary(data.user, { mergeLegacy: true }); }
    catch (error) { libraryStatus(error.message); }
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
  openBot?.classList.toggle("is-chat-open", open);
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
const LIBRARY_OWNER_KEY = "dahab-play-library-owner-v1";
let accountLibraryUid = "";
function readLibrary() {
  try {
    const value = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function writeLibrary(items) {
  try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(items)); } catch {}
}
function libraryStatus(message) {
  const status = document.querySelector("#library-status");
  if (status) status.textContent = message || "";
}
async function loadAccountLibrary(user, options = {}) {
  const uid = String(user?.uid || "");
  if (!uid) return;
  const previousOwner = localStorage.getItem(LIBRARY_OWNER_KEY) || "";
  const canImportLegacy = !previousOwner || previousOwner === uid;
  if (options.mergeLegacy && canImportLegacy) {
    for (const item of readLibrary()) {
      if (!/^[0-9a-f-]{36}$/i.test(String(item.id || ""))) continue;
      try {
        await fetch("/api/account/library", {
          method: "POST", credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ app_id: item.id })
        });
      } catch {}
    }
  }
  const response = await fetch("/api/account/library", { credentials: "same-origin" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "تعذرت مزامنة مكتبتك.");
  accountLibraryUid = uid;
  localStorage.setItem(LIBRARY_OWNER_KEY, uid);
  writeLibrary((Array.isArray(data.apps) ? data.apps : []).map(item => ({
    id: item.id, name: item.name, version: item.version || "", saved_at: item.saved_at || ""
  })));
  libraryStatus("مكتبتك محفوظة على حسابك وتظهر على أجهزتك الأخرى.");
  renderLibrary();
}
function clearAccountLibrarySession() {
  accountLibraryUid = "";
  const previousOwner = localStorage.getItem(LIBRARY_OWNER_KEY);
  if (previousOwner) {
    writeLibrary([]);
    localStorage.removeItem(LIBRARY_OWNER_KEY);
    renderLibrary();
  }
}
async function saveLibraryItem(app) {
  const item = { id: app.id || "", name: app.name || "تطبيق", version: app.version || "", saved_at: new Date().toISOString() };
  const items = readLibrary().filter(saved => (item.id && saved.id !== item.id) || (!item.id && saved.name !== item.name));
  items.push(item);
  writeLibrary(items);
  renderLibrary();
  if (accountLibraryUid && item.id) {
    try {
      const response = await fetch("/api/account/library", {
        method: "POST", credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app_id: item.id })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "تعذر حفظ التطبيق على الحساب.");
      libraryStatus(data.message || "تم حفظ التطبيق على حسابك.");
    } catch (error) { libraryStatus(error.message); }
  }
}
async function removeLibraryItem(appId, appName) {
  writeLibrary(readLibrary().filter(item => appId ? item.id !== appId : item.name !== appName));
  renderLibrary();
  if (accountLibraryUid && appId) {
    try {
      const response = await fetch("/api/account/library?app_id=" + encodeURIComponent(appId), {
        method: "DELETE", credentials: "same-origin"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "تعذرت إزالة التطبيق من الحساب.");
      libraryStatus(data.message || "تمت إزالة التطبيق.");
    } catch (error) { libraryStatus(error.message); }
  }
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
    const hasUpdate = !!(latest && latest.version && item.version && latest.version !== item.version);
    let updateUrl = "";
    if (hasUpdate && latest) {
      if (typeof latest.download_url === "string" && (latest.download_url.startsWith("/api/apps/") || latest.download_url.startsWith("https://"))) updateUrl = latest.download_url;
      else if (typeof latest.source_url === "string" && latest.source_url.startsWith("https://")) updateUrl = latest.source_url;
    }
    return {item,latest,hasUpdate,updateUrl};
  });
  const updateAction = (latest, updateUrl) => {
    if (!updateUrl) return '<p class="meta">الإصدار أحدث، لكن رابط تحديث موثوق غير متاح حالياً.</p>';
    const external = updateUrl.startsWith("https://");
    return '<a class="download-btn install-btn" href="' + escapeHtml(updateUrl) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + (external ? 'فتح التحديث الرسمي' : 'تنزيل التحديث') + '</a>';
  };
  if (libraryRoot) libraryRoot.innerHTML = rows.length ? rows.map(({item,latest,hasUpdate,updateUrl}) =>
    '<article class="app"><h3>' + escapeHtml(item.name) + '</h3><p class="meta">النسخة المسجلة في مكتبتك: ' + escapeHtml(item.version || "غير محدد") + '</p>' +
    (hasUpdate ? '<p class="update-available">يتوفر إصدار أحدث: ' + escapeHtml(latest.version) + '</p>' + updateAction(latest, updateUrl) : '<p class="meta">لا يوجد تحديث أحدث معروف ضمن كتالوج دهب بلاي.</p>') +
    '<button type="button" class="remove-saved-btn" data-remove-id="' + escapeHtml(item.id || "") + '" data-remove-app="' + escapeHtml(item.name) + '">إزالة من مكتبتي</button></article>'
  ).join("") : '<article class="empty">لم تحفظ أي تطبيق بعد. استخدم زر «أضف إلى مكتبتي» من بطاقة التطبيق.</article>';
  if (updatesRoot) {
    const updates = rows.filter(row => row.hasUpdate);
    updatesRoot.innerHTML = updates.length ? updates.map(({item,latest,updateUrl}) =>
      '<article class="app"><h3>' + escapeHtml(item.name) + '</h3><p>النسخة المسجلة في مكتبتك: ' + escapeHtml(item.version) + '</p><p class="update-available">الإصدار المتوفر في المتجر: ' + escapeHtml(latest.version) + '</p>' + updateAction(latest, updateUrl) + '</article>'
    ).join("") : '<article class="empty">لا توجد تحديثات للتطبيقات المحفوظة حالياً.</article>';
  }
}
root?.addEventListener("click", async event => {
  const saveButton = event.target.closest("button[data-save-app]");
  const removeButton = event.target.closest("button[data-remove-app]");
  if (saveButton) {
    try {
      const app = JSON.parse(saveButton.dataset.saveApp);
      await saveLibraryItem(app);
      saveButton.textContent = "أُضيف إلى مكتبتي";
    } catch {}
  }
  if (removeButton) {
    await removeLibraryItem(removeButton.dataset.removeId || "", removeButton.dataset.removeApp);
  }
});
function closeStoreMenu(){const backdrop=document.querySelector("#menu-backdrop");const toggle=document.querySelector("#menu-toggle");if(backdrop)backdrop.hidden=true;toggle?.setAttribute("aria-expanded","false");}
document.querySelector("#menu-toggle")?.addEventListener("click",()=>{const backdrop=document.querySelector("#menu-backdrop");if(backdrop)backdrop.hidden=false;document.querySelector("#menu-toggle")?.setAttribute("aria-expanded","true");});
document.querySelector("#menu-close")?.addEventListener("click",closeStoreMenu);
document.querySelector("#menu-backdrop")?.addEventListener("click",event=>{if(event.target.id==="menu-backdrop")closeStoreMenu();});

async function loadPoints() {
  const balance = document.querySelector("#points-balance");
  const history = document.querySelector("#points-history");
  if (balance) balance.textContent = "جارٍ تحميل رصيدك…";
  if (history) history.replaceChildren();
  try {
    const response = await fetch("/api/points", { credentials: "same-origin" });
    const data = await response.json();
    if (response.status === 401) {
      if (balance) balance.textContent = "سجّل الدخول حتى تجمع نقاطك وتشاهد رصيدك.";
      return;
    }
    if (!response.ok) throw new Error(data.message || "تعذر تحميل النقاط.");
    if (balance) balance.textContent = "رصيدك الحالي: " + Number(data.balance || 0) + " نقطة";
    const level = document.querySelector("#points-level");
    if (level) level.textContent = data.level ? "مستواك الحالي: " + data.level +
      (data.next_level && Number.isFinite(Number(data.next_level_points))
        ? " · تحتاج " + Math.max(0, Number(data.next_level_points) - Number(data.balance || 0)) + " نقطة للوصول إلى " + data.next_level
        : " · وصلت إلى أعلى مستوى متاح") : "";
    const reasonLabels = {
      app_download_reward: "مكافأة تنزيل تطبيق مكتمل",
      successful_app_download: "تنزيل تطبيق مكتمل",
      reward_offer: "مكافأة استبدال عرض",
      ad_view_reward: "مكافأة مشاهدة إعلان مكتملة"
    };
    const rows = Array.isArray(data.history) ? data.history : [];
    if (history) history.innerHTML = rows.length ? rows.map(row =>
      '<article class="point-row"><strong>' + (Number(row.delta) > 0 ? "+" : "") + Number(row.delta) +
      ' نقطة</strong><span>' + escapeHtml(reasonLabels[row.reason] || "حركة نقاط") +
      '</span><small>' + escapeHtml(row.created_at || "") + '</small></article>'
    ).join("") : '<p class="panel-note">لا توجد حركات نقاط بعد.</p>';
  } catch (error) {
    if (balance) balance.textContent = error.message || "تعذر تحميل النقاط حالياً.";
  }
}

function setStoreView(view) {
  currentView = view;
  const panels = {
    home: document.querySelector("#home-panel"),
    catalog: document.querySelector("#catalog-panel"),
    library: document.querySelector("#library-panel"),
    updates: document.querySelector("#updates-panel"),
    points: document.querySelector("#points-panel"),
    settings: document.querySelector("#settings-panel")
  };
  Object.entries(panels).forEach(([key, panel]) => { if (panel) panel.hidden = key !== view; });
  document.querySelectorAll(".view-button[data-view]").forEach(item =>
    item.classList.toggle("active", item.dataset.view === view)
  );
}
document.querySelectorAll(".view-button[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    setStoreView(view);
    if (view === "library" || view === "updates") renderLibrary();
    if (view === "points") loadPoints();
    if (view === "settings") loadAccountSettings();
    closeStoreMenu();
    window.scrollTo({top:0,behavior:"smooth"});
  });
});
renderLibrary();
setStoreView("home");


const advertiseDialog = document.querySelector("#advertise-dialog");
const advertiseForm = document.querySelector("#advertise-form");
const advertiseMessage = document.querySelector("#advertise-message");
const advertiseSubmit = document.querySelector("#advertise-submit");
const advertiseType = document.querySelector("#advertise-type");
const advertiseFile = document.querySelector("#advertise-file");
const advertisePaymentPanel = document.querySelector("#advertise-payment-panel");
const advertiseInquiryId = document.querySelector("#advertise-inquiry-id");
const advertisePaymentStatus = document.querySelector("#advertise-payment-status");
const advertiseShamCashAccount = document.querySelector("#advertise-sham-cash-account");
const advertisePaymentReference = document.querySelector("#advertise-payment-reference");
function updateAdvertiseCreativeFields() {
  const codeMode = advertiseType?.value === "banner_code";
  const videoMode = advertiseType?.value === "video";
  const fileWrap = document.querySelector("#advertise-file-wrap");
  const codeWrap = document.querySelector("#advertise-code-wrap");
  if (fileWrap) fileWrap.hidden = codeMode;
  if (codeWrap) codeWrap.hidden = !codeMode;
  if (advertiseFile) {
    advertiseFile.required = !codeMode;
    advertiseFile.accept = videoMode ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/gif";
  }
  const code = document.querySelector("#advertise-html-code");
  if (code) code.required = codeMode;
}
advertiseType?.addEventListener("change", updateAdvertiseCreativeFields);
updateAdvertiseCreativeFields();
document.querySelector("#advertise-open")?.addEventListener("click", () => advertiseDialog?.showModal());
document.querySelector("#advertise-open-bottom")?.addEventListener("click", () => advertiseDialog?.showModal());
document.querySelector("#advertise-cancel")?.addEventListener("click", () => advertiseDialog?.close());
async function refreshAdvertiserStatus() {
  const id = advertiseInquiryId?.value?.trim();
  if (!id || !advertisePaymentStatus) return;
  advertisePaymentStatus.textContent = "عم نحدّث حالة الطلب...";
  try {
    const response = await fetch("/api/advertising/inquiries/" + encodeURIComponent(id), { credentials: "same-origin", headers: { accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر جلب حالة الطلب.");
    const q = data.inquiry || {};
    const amount = Number(q.quoted_amount_minor || 0);
    const money = amount ? new Intl.NumberFormat("ar-SY").format(amount) + " " + (q.currency || "SYP") : "لم يحدد بعد";
    const payment = ({not_requested:"لم يطلب الدفع بعد",awaiting_payment:"بانتظار الدفع",pending_verification:"إثبات الدفع قيد التحقق",verified:"تم تأكيد الدفع",rejected:"تم رفض إثبات الدفع"})[q.payment_status] || q.payment_status || "غير محددة";
    advertisePaymentStatus.textContent = "حالة الطلب: " + q.status + " • السعر: " + money + " • المدة: " + (q.duration_days || "—") + " يوم • موضع العرض: " + (q.placement || "—") + " • الدفع: " + payment + (q.payment_review_note ? " • ملاحظة: " + q.payment_review_note : "");
    if (advertiseShamCashAccount) {
      const showWallet = q.payment_status === "awaiting_payment" && q.sham_cash_account;
      advertiseShamCashAccount.hidden = !showWallet;
      advertiseShamCashAccount.textContent = showWallet ? "حوّل قيمة الإعلان إلى محفظة شام كاش: " + q.sham_cash_account + "، ثم أدخل كود العملية أدناه." : "";
    }
    if (advertisePaymentReference) advertisePaymentReference.disabled = q.payment_status === "pending_verification" || q.payment_status === "verified";
    const submit = document.querySelector("#advertise-payment-submit");
    if (submit) submit.disabled = !["awaiting_payment","rejected"].includes(q.payment_status);
  } catch (error) {
    advertisePaymentStatus.textContent = error.message || "تعذر تحديث حالة الطلب.";
  }
}
document.querySelector("#advertise-status-refresh")?.addEventListener("click", refreshAdvertiserStatus);
document.querySelector("#advertise-payment-submit")?.addEventListener("click", async () => {
  const id = advertiseInquiryId?.value?.trim();
  const reference = advertisePaymentReference?.value?.trim();
  if (!id || !reference || reference.length < 4) {
    if (advertisePaymentStatus) advertisePaymentStatus.textContent = "أدخل كود عملية شام كاش بعد ظهور السعر.";
    return;
  }
  const button = document.querySelector("#advertise-payment-submit");
  button.disabled = true;
  try {
    const response = await fetch("/api/advertising/inquiries/" + encodeURIComponent(id) + "/payment", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ payment_reference: reference })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر إرسال كود الدفع.");
    if (advertisePaymentStatus) advertisePaymentStatus.textContent = data.message;
    if (advertisePaymentReference) advertisePaymentReference.value = "";
    await refreshAdvertiserStatus();
  } catch (error) {
    if (advertisePaymentStatus) advertisePaymentStatus.textContent = error.message || "تعذر إرسال كود الدفع.";
  } finally { button.disabled = false; }
});
advertiseForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const file = advertiseFile?.files?.[0];
  if (advertiseType?.value !== "banner_code" && (!file || file.size > 25 * 1024 * 1024)) {
    advertiseMessage.textContent = "اختر ملفاً صالحاً لا يتجاوز 25 ميغابايت.";
    return;
  }
  advertiseSubmit.disabled = true;
  advertiseMessage.textContent = "عم نرفع الملف ونرسل طلبك للمراجعة...";
  try {
    const response = await fetch("/api/advertising/inquiries", {
      method: "POST", credentials: "same-origin", body: new FormData(advertiseForm)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر إرسال الطلب.");
    advertiseMessage.textContent = data.message;
    if (advertiseInquiryId && data.id) advertiseInquiryId.value = data.id;
    if (advertisePaymentPanel) advertisePaymentPanel.hidden = !data.id;
    advertiseForm.reset();
    updateAdvertiseCreativeFields();
  } catch (error) {
    advertiseMessage.textContent = error.message || "صار خطأ. جرّب مرة ثانية.";
  } finally {
    advertiseSubmit.disabled = false;
  }
});


// Load the active owner-managed banner ad from the same cloud API used by the store.
(function initCloudBannerAd(){
  const root=document.querySelector("#main-ad-content");
  if(!root)return;
  let rotationTimer=null;
  let rewardInProgress=false;
  function waitForVisibleSeconds(seconds,onTick){
    return new Promise(resolve=>{
      const duration=seconds*1000;
      let elapsed=0;
      let last=performance.now();
      let lastRemaining=seconds;
      const onVisibilityChange=()=>{last=performance.now();};
      const timer=window.setInterval(()=>{
        const now=performance.now();
        if(!document.hidden)elapsed+=Math.max(0,now-last);
        last=now;
        const remaining=Math.max(0,Math.ceil((duration-elapsed)/1000));
        if(remaining!==lastRemaining){lastRemaining=remaining;onTick(remaining);}
        if(elapsed>=duration){
          window.clearInterval(timer);
          document.removeEventListener("visibilitychange",onVisibilityChange);
          resolve();
        }
      },100);
      document.addEventListener("visibilitychange",onVisibilityChange);
      onTick(seconds);
    });
  }
  function safeUrl(value){
    const raw=String(value??"").trim();
    if(!raw||["لا يوجد","none","null","undefined"].includes(raw.toLowerCase()))return "";
    try{const u=new URL(raw,location.origin);return (u.protocol==="https:"||u.origin===location.origin||(u.protocol==="http:"&&u.hostname==="app.syriatel.sy"))?u.href:"";}catch{return "";}
  }
  async function load(){
    if(rewardInProgress)return;
    try{
      const response=await fetch("/api/ads?placement=home_banner",{credentials:"same-origin",headers:{accept:"application/json"}});
      if(!response.ok)return;
      const data=await response.json();if(rewardInProgress)return;const ads=Array.isArray(data.ads)?data.ads:[];
      if(rotationTimer){window.clearInterval(rotationTimer);rotationTimer=null}
      if(!ads.length){root.replaceChildren(document.createTextNode("مساحة الإعلان الرئيسية"));return;}
      const render=ad=>{
        const type=String(ad.content_type||"html");
        if(type==="html"&&typeof ad.html_code==="string"&&ad.html_code.trim()){
          const frame=document.createElement("iframe");
          frame.title=String(ad.title||"إعلان دهب بلاي").slice(0,120);
          frame.setAttribute("sandbox","");
          frame.setAttribute("referrerpolicy","no-referrer");
          frame.setAttribute("loading","lazy");
          frame.style.cssText="display:block;width:100%;min-height:180px;max-height:320px;border:0;border-radius:12px;background:#fff";
          frame.srcdoc=ad.html_code;
          frame.style.pointerEvents="none";
          const target=safeUrl(ad.target_url||"");
          if(target){
            const link=document.createElement("a");
            link.href=target;link.target="_blank";link.rel="noopener noreferrer sponsored";
            link.setAttribute("aria-label","فتح "+String(ad.title||"الإعلان").slice(0,120));
            link.append(frame);root.replaceChildren(link);
          }else root.replaceChildren(frame);
        }else{
          const fragment=document.createDocumentFragment();
          const target=safeUrl(ad.target_url||"");
          const mediaUrl=safeUrl(ad.image_url||ad.creative_url||"");
          let content;
          if(type==="image"||type==="gif"){
            if(!mediaUrl)return;
            content=document.createElement("img");content.src=mediaUrl;content.alt=String(ad.title||"إعلان").slice(0,120);content.loading="eager";content.style.maxWidth="100%";content.style.maxHeight="220px";content.style.objectFit="contain";
          }else if(type==="video"){
            if(!mediaUrl)return;
            content=document.createElement("video");content.src=mediaUrl;content.controls=true;content.autoplay=true;content.muted=true;content.loop=true;content.playsInline=true;content.style.maxWidth="100%";content.style.maxHeight="220px";
            content.play().catch(()=>{});
          }else{
            content=document.createElement("p");content.textContent=String(ad.text_content||ad.title||"إعلان").slice(0,2000);
          }
          if(target){const link=document.createElement("a");link.href=target;link.rel="noopener noreferrer sponsored";link.append(content);fragment.append(link);}else fragment.append(content);
          root.replaceChildren(fragment);
        }
        if (ad.id && /^[0-9a-f-]{36}$/i.test(ad.id)) {
          const reward = document.createElement("button");
          reward.type = "button";
          reward.className = "live-ad-reward-button";
          reward.textContent = "شاهد الإعلان 10 ثوانٍ واكسب نقطتين";
          const status = document.createElement("small");
          status.className = "live-ad-reward-status";
          status.setAttribute("aria-live", "polite");
          reward.addEventListener("click", async () => {
            if (reward.disabled || rewardInProgress) return;
            rewardInProgress = true;
            reward.disabled = true;
            status.textContent = "جارٍ بدء احتساب المشاهدة…";
            try {
              const startResponse = await fetch("/api/ads/reward/start", {
                method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", accept: "application/json" },
                body: JSON.stringify({ ad_id: ad.id })
              });
              const started = await startResponse.json();
              if (!startResponse.ok) throw new Error(started.message || "سجّل الدخول أولاً لتجميع النقاط.");
              if (started.already_rewarded) {
                reward.textContent = "حصلت على نقاط هذا الإعلان اليوم";
                status.textContent = started.message || "";
                return;
              }
              await waitForVisibleSeconds(10, remaining => {
                status.textContent = "باقي " + remaining + " ثوانٍ لإكمال المشاهدة";
              });
              const completeResponse = await fetch("/api/ads/reward/complete", {
                method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", accept: "application/json" },
                body: JSON.stringify({ session_id: started.session_id })
              });
              const completed = await completeResponse.json();
              if (!completeResponse.ok) throw new Error(completed.message || "تعذر تسجيل النقاط.");
              reward.textContent = "تم كسب نقطتين ✓";
              status.textContent = "رصيدك الحالي: " + completed.balance + " نقطة";
            } catch (error) {
              status.textContent = error?.message || "تعذر احتساب المشاهدة.";
              reward.disabled = false;
            } finally {
              rewardInProgress = false;
            }
          });
          root.append(reward, status);
        }
        root.setAttribute("aria-label",String(ad.title||"إعلان دهب بلاي").slice(0,120));
      };
      let current=0;render(ads[current]);
      if(ads.length>1)rotationTimer=window.setInterval(()=>{if(document.hidden||rewardInProgress)return;current=(current+1)%ads.length;render(ads[current]);},6000);
    }catch{/* Keep the reserved banner visible if the cloud ad service is unavailable. */}
  }
  load();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});
})();


// Tap the banner video to open a fullscreen player; the tap is the user gesture
// that allows audio playback. Closing returns to the normal muted banner.
(function initAdFullscreenPlayer(){
  const root=document.querySelector("#main-ad-content");
  if(!root)return;
  let overlay=null,player=null;
  function close(){
    if(player){player.pause();player.removeAttribute("src");player.querySelectorAll("source").forEach(source=>source.remove());player.load();player=null;}
    if(overlay){overlay.remove();overlay=null;}
  }
  root.addEventListener("click",event=>{
    const source=event.target.closest("video");
    if(!source||event.target.closest(".ad-sound-toggle"))return;
    event.preventDefault();
    close();
    overlay=document.createElement("div");overlay.className="ad-fullscreen";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","مشاهدة الإعلان");
    player=source.cloneNode(true);player.controls=true;player.autoplay=true;player.muted=false;player.playsInline=true;player.style.width="100%";player.style.height="100%";
    const closeButton=document.createElement("button");closeButton.type="button";closeButton.className="ad-fullscreen-close";closeButton.textContent="×";closeButton.setAttribute("aria-label","إغلاق الإعلان");closeButton.addEventListener("click",close);
    overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
    overlay.append(player,closeButton);document.body.append(overlay);
    player.play().catch(()=>{player.muted=true;player.play().catch(()=>{});});
    closeButton.focus();
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&overlay)close();});
})();


/* Accessible accordion navigation for real settings sections */
document.querySelector("#settings-panel")?.addEventListener("click", event => {
  const toggle = event.target.closest("[data-settings-section]");
  if (!toggle) return;
  const target = document.getElementById(toggle.getAttribute("aria-controls"));
  if (!target) return;
  const willOpen = target.hidden;
  document.querySelectorAll("#settings-panel [data-settings-section]").forEach(button => {
    const body = document.getElementById(button.getAttribute("aria-controls"));
    const open = button === toggle && willOpen;
    if (body) body.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    const icon = button.querySelector(".settings-section-icon");
    if (icon) icon.textContent = open ? "－" : "＋";
  });
});


/* Installable standalone app support (PWA) and native Android app awareness. */
let dahabInstallPrompt = null;
const installButtons = [document.querySelector("#install-app"), document.querySelector("#settings-install-app")].filter(Boolean);
const installStatus = document.querySelector("#settings-install-status");
const isNativeDahabApp = typeof window.DahabNative?.schedulePrayerAlarms === "function";
if (isNativeDahabApp || window.matchMedia?.("(display-mode: standalone)")?.matches) {
  installButtons.forEach(button => { button.hidden = true; });
}
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  dahabInstallPrompt = event;
  installButtons.forEach(button => { button.hidden = false; button.disabled = false; });
});
window.addEventListener("appinstalled", () => {
  dahabInstallPrompt = null;
  installButtons.forEach(button => { button.textContent = "تم تثبيت دهب بلاي"; button.disabled = true; });
  if (installStatus) installStatus.textContent = "تم تثبيت دهب بلاي كتطبيق مستقل. افتحه من أيقونته على الهاتف.";
});
async function installDahabApp() {
  if (isNativeDahabApp) {
    if (installStatus) installStatus.textContent = "أنت تستخدم نسخة دهب بلاي كتطبيق أندرويد مستقل.";
    return;
  }
  if (!dahabInstallPrompt) {
    if (installStatus) installStatus.textContent = "إذا لم يظهر طلب التثبيت، افتح قائمة المتصفح واختر «إضافة إلى الشاشة الرئيسية».";
    return;
  }
  dahabInstallPrompt.prompt();
  const choice = await dahabInstallPrompt.userChoice;
  if (installStatus) installStatus.textContent = choice?.outcome === "accepted"
    ? "تم قبول تثبيت دهب بلاي. ستظهر أيقونته على الشاشة."
    : "تم إلغاء التثبيت. يمكنك المحاولة لاحقاً.";
  dahabInstallPrompt = null;
}
installButtons.forEach(button => button.addEventListener("click", installDahabApp));
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("/service-worker.js").catch(() => {});
}


/* Show the store's welcome announcement once per browser session. */
(function initWelcomeAnnouncement(){
  const dialog=document.getElementById("welcome-announcement");
  const close=document.getElementById("welcome-announcement-close");
  if(!dialog||!close)return;
  const key="dahab-play-welcome-announcement-v2";
  let alreadyShown=false;
  try{alreadyShown=localStorage.getItem(key)==="shown";}catch{}
  if(alreadyShown)return;
  const show=()=>{if(typeof dialog.showModal==="function"&&!dialog.open){dialog.showModal();try{localStorage.setItem(key,"shown");}catch{}}};
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",show,{once:true});else show();
})();


/* Render every active owner-approved campaign placement from the shared ads API. */
(function initLiveAdPlacements(){
  const hosts = {
    ticker: document.querySelector("#ad-ticker"),
    slider: document.querySelector("#ad-slider"),
    video: document.querySelector("#ad-video"),
    gif: document.querySelector("#ad-gif"),
    featured: document.querySelector("#ad-featured"),
    bottom: document.querySelector("#ad-bottom")
  };
  if (!Object.values(hosts).some(Boolean)) return;
  function safeAdUrl(value) {
    const raw = String(value ?? "").trim();
    if (!raw || ["لا يوجد", "none", "null", "undefined"].includes(raw.toLowerCase())) return "";
    try {
      const url = new URL(raw, location.origin);
      if (url.protocol === "https:" || url.origin === location.origin) return url.href;
    } catch {}
    return "";
  }
  function makeAdContent(ad, compact = false) {
    const card = document.createElement("article");
    card.className = "live-ad-card";
    const title = document.createElement("strong");
    title.textContent = String(ad.title || "إعلان دهب بلاي").slice(0, 120);
    card.append(title);
    const mediaUrl = safeAdUrl(ad.creative_url || ad.image_url);
    if (ad.content_type === "html" && typeof ad.html_code === "string" && ad.html_code.trim()) {
      const frame = document.createElement("iframe");
      frame.title = title.textContent;
      frame.setAttribute("sandbox", "");
      frame.setAttribute("referrerpolicy", "no-referrer");
      frame.srcdoc = ad.html_code;
      card.append(frame);
    } else if (ad.content_type === "video" && mediaUrl) {
      const video = document.createElement("video");
      video.src = mediaUrl;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      card.append(video);
    } else if (["image", "gif"].includes(ad.content_type) && mediaUrl) {
      const image = document.createElement("img");
      image.src = mediaUrl;
      image.alt = title.textContent;
      image.loading = "lazy";
      card.append(image);
    }
    const copyText = String(ad.text_content || ad.description || "").trim();
    if (copyText && ad.content_type !== "html") {
      const copy = document.createElement("p");
      copy.textContent = copyText.slice(0, 2000);
      card.append(copy);
    }
    const wrapper = document.createElement("div");
    wrapper.className = "live-ad-reward-wrap";
    const target = safeAdUrl(ad.target_url);
    if (target) {
      const link = document.createElement("a");
      link.href = target;
      link.target = "_blank";
      link.rel = "noopener noreferrer sponsored";
      link.setAttribute("aria-label", "فتح " + title.textContent);
      link.append(card);
      wrapper.append(link);
    } else {
      wrapper.append(card);
    }

    if (ad.id && /^[0-9a-f-]{36}$/i.test(ad.id)) {
      const reward = document.createElement("button");
      reward.type = "button";
      reward.className = "live-ad-reward-button";
      reward.textContent = "شاهد الإعلان 10 ثوانٍ واكسب نقطتين";
      const status = document.createElement("small");
      status.className = "live-ad-reward-status";
      status.setAttribute("aria-live", "polite");
      reward.addEventListener("click", async () => {
        if (reward.disabled) return;
        reward.disabled = true;
        status.textContent = "جارٍ بدء احتساب المشاهدة…";
        try {
          const startedResponse = await fetch("/api/ads/reward/start", {
            method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify({ ad_id: ad.id })
          });
          const started = await startedResponse.json();
          if (!startedResponse.ok) throw new Error(started.message || (startedResponse.status === 401 ? "سجّل الدخول أولاً لتجميع النقاط." : "تعذر بدء المشاهدة."));
          if (started.already_rewarded) {
            reward.textContent = "حصلت على نقاط هذا الإعلان اليوم";
            status.textContent = started.message || "";
            return;
          }
          await waitForVisibleSeconds(10, remaining => {
            status.textContent = "باقي " + remaining + " ثوانٍ لإكمال المشاهدة";
          });
          const completedResponse = await fetch("/api/ads/reward/complete", {
            method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify({ session_id: started.session_id })
          });
          const completed = await completedResponse.json();
          if (!completedResponse.ok) throw new Error(completed.message || "تعذر تسجيل النقاط.");
          reward.textContent = "تم كسب نقطتين ✓";
          status.textContent = "رصيدك الحالي: " + completed.balance + " نقطة";
        } catch (error) {
          status.textContent = error?.message || "تعذر احتساب المشاهدة.";
          reward.disabled = false;
        }
      });
      wrapper.append(reward, status);
    }
    return wrapper;
  }
  function renderRotating(host, ads, className, intervalMs = 5000) {
    if (!host || !ads.length) return;
    host.replaceChildren();
    host.classList.add(className);
    host.setAttribute("aria-live", "polite");
    host.setAttribute("aria-roledescription", "عرض إعلانات متناوبة");
    const slides = ads.map((ad, index) => {
      const slide = document.createElement("div");
      slide.className = "live-ad-slide" + (index === 0 ? " active" : "");
      slide.append(makeAdContent(ad, true));
      host.append(slide);
      return slide;
    });
    host.hidden = false;
    if (slides.length > 1) {
      let current = 0;
      let timer = null;
      const advance = () => {
        if (document.hidden) return;
        slides[current]?.classList.remove("active");
        current = (current + 1) % slides.length;
        slides[current]?.classList.add("active");
      };
      const start = () => { if (!timer) timer = window.setInterval(advance, intervalMs); };
      const stop = () => { if (timer) window.clearInterval(timer); timer = null; };
      document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
      start();
    }
  }
  async function load() {
    try {
      const response = await fetch("/api/ads", { credentials: "same-origin", cache: "no-store", headers: { accept: "application/json" } });
      if (!response.ok) return;
      const data = await response.json();
      const configuredModules = window.DahabCloudConfig?.home?.modules;
      const enabledModules = new Set(Array.isArray(configuredModules)
        ? configuredModules.map(value => String(value).trim().toLowerCase())
        : ["text", "image_slider", "video", "gif", "bottom_banner"]);
      const moduleByPlacement = {
        ticker: "text",
        home_slider: "image_slider",
        video: "video",
        gif: "gif",
        bottom_banner: "bottom_banner"
      };
      const ads = (Array.isArray(data.ads) ? data.ads : []).filter(ad => {
        const module = moduleByPlacement[ad.placement];
        return !module || enabledModules.has(module);
      });
      Object.values(hosts).forEach(host => {
        if (!host) return;
        host.replaceChildren();
        host.hidden = true;
      });
      const byPlacement = name => ads.filter(ad => ad.placement === name);
      const tickerAds = byPlacement("ticker");
      if (hosts.ticker && tickerAds.length) {
        const track = document.createElement("div");
        track.className = "live-ad-ticker-track";
        tickerAds.forEach((ad, index) => {
          if (index) track.append(document.createTextNode("   ✦   "));
          const label = document.createTextNode(String(ad.text_content || ad.title || "إعلان").slice(0, 2000));
          const target = safeAdUrl(ad.target_url);
          if (target) {
            const link = document.createElement("a");
            link.href = target;
            link.target = "_blank";
            link.rel = "noopener noreferrer sponsored";
            link.append(label);
            track.append(link);
          } else track.append(label);
        });
        hosts.ticker.replaceChildren(track);
        hosts.ticker.hidden = false;
      }
      const sliderAds = byPlacement("home_slider");
      if (hosts.slider && sliderAds.length) {
        const slides = sliderAds.map((ad, index) => {
          const slide = document.createElement("div");
          slide.className = "live-ad-slide" + (index === 0 ? " active" : "");
          slide.append(makeAdContent(ad));
          hosts.slider.append(slide);
          return slide;
        });
        hosts.slider.hidden = false;
        if (slides.length > 1) {
          let current = 0;
          window.setInterval(() => {
            slides[current]?.classList.remove("active");
            current = (current + 1) % slides.length;
            slides[current]?.classList.add("active");
          }, 3000);
        }
      }
      renderRotating(hosts.video, byPlacement("video"), "live-ad-video-content", 8000);
      renderRotating(hosts.gif, byPlacement("gif"), "live-ad-gif-content", 5000);
      renderRotating(hosts.featured, byPlacement("featured"), "live-ad-featured-content", 6000);
      renderRotating(hosts.bottom, byPlacement("bottom_banner"), "live-ad-bottom-content", 6000);
    } catch {
      /* Ads are optional; the storefront remains usable if the feed is unavailable. */
    }
  }
  load();
  document.addEventListener("dahab:cloud-config", load);
})();
