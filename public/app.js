const root = document.querySelector("#apps");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const categories = document.querySelector("#categories");
const year = document.querySelector("#year");
let activeCategory = "";

if (year) year.textContent = new Date().getFullYear();

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

async function loadApps() {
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
      { name: "فيسبوك", category: "تواصل", description: "تواصل مع الأصدقاء والعائلة وشارك المنشورات.", version: "رسمي", icon_url: "https://www.facebook.com/images/fb_icon_325x325.png", download_url: "https://play.google.com/store/apps/details?id=com.facebook.katana" },
      { name: "تلغرام", category: "تواصل", description: "مراسلة سريعة ومكالمات ومجموعات وقنوات.", version: "رسمي - APK مباشر", icon_url: "https://telegram.org/img/t_logo.png", download_url: "https://telegram.org/dl/android/apk" },
      { name: "واتساب", category: "تواصل", description: "مراسلة ومكالمات صوتية ومرئية.", version: "رسمي", icon_url: "https://www.whatsapp.com/favicon.ico", download_url: "https://www.whatsapp.com/download/android" },
      { name: "ببجي موبايل", category: "ألعاب", description: "لعبة باتل رويال متعددة اللاعبين من Level Infinite.", version: "رسمي", icon_url: "https://www.pubgmobile.com/common/images/icon_logo.jpg", download_url: "https://play.google.com/store/apps/details?id=com.tencent.ig" },
      { name: "Google Play Games", category: "أدوات", description: "إدارة ألعاب الهاتف والإنجازات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.play.games" },
      { name: "Amazon Kindle", category: "أدوات", description: "قراءة الكتب الإلكترونية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.amazon.kindle" },
      { name: "Duolingo", category: "تعليم", description: "تعلم اللغات عبر دروس قصيرة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.duolingo" },
      { name: "Photomath", category: "تعليم", description: "المساعدة في فهم وحل مسائل الرياضيات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microblink.photomath" },
      { name: "Khan Academy", category: "تعليم", description: "دروس تعليمية مجانية في مواد متعددة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.khanacademy.android" },
      { name: "ماسنجر", category: "تواصل", description: "مراسلة الأصدقاء وإجراء المكالمات.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.facebook.orca" },
      { name: "إنستغرام", category: "تواصل", description: "مشاركة الصور والفيديوهات والقصص.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.instagram.android" },
      { name: "سناب شات", category: "تواصل", description: "مشاركة اللحظات والقصص والتواصل.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.snapchat.android" },
      { name: "تيك توك", category: "تواصل", description: "مشاهدة وإنشاء مقاطع فيديو قصيرة.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.zhiliaoapp.musically" },
      { name: "ديسكورد", category: "تواصل", description: "محادثات صوتية ونصية ومجتمعات.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.discord" },
      { name: "إكس", category: "تواصل", description: "متابعة الأخبار والمنشورات والمحادثات.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.twitter.android" },
      { name: "فري فاير", category: "ألعاب", description: "لعبة باتل رويال من Garena.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.dts.freefireth" },
      { name: "كلاش أوف كلانس", category: "ألعاب", description: "ابنِ قريتك ودرّب جيشك وخض المعارك.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.supercell.clashofclans" },
      { name: "كلاش رويال", category: "ألعاب", description: "معارك استراتيجية سريعة بالبطاقات.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.supercell.clashroyale" },
      { name: "روبلوكس", category: "ألعاب", description: "العب تجارب متنوعة واصنع عوالمك.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.roblox.client" },
      { name: "كول أوف ديوتي موبايل", category: "ألعاب", description: "لعبة تصويب ومنافسات متعددة اللاعبين.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.activision.callofduty.shooter" },
      { name: "صب واي سيرفرز", category: "ألعاب", description: "اركض وتجاوز العقبات في لعبة لا نهائية.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.kiloo.subwaysurf" },
      { name: "كاندي كراش", category: "ألعاب", description: "لعبة ألغاز ومطابقة الحلوى.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.king.candycrushsaga" },
      { name: "إي فوتبول", category: "ألعاب", description: "كرة قدم ومباريات تنافسية على الهاتف.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=jp.konami.pesam" },
      { name: "كروم", category: "أدوات", description: "متصفح إنترنت من Google.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.android.chrome" },
      { name: "خرائط Google", category: "أدوات", description: "خرائط وملاحة والبحث عن الأماكن.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.maps" },
      { name: "جيميل", category: "أدوات", description: "إدارة البريد الإلكتروني.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.google.android.gm" },
      { name: "Google Drive", category: "أدوات", description: "حفظ الملفات ومزامنتها ومشاركتها.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.docs" },
      { name: "VLC", category: "أدوات", description: "مشغل فيديو وصوت لمجموعة واسعة من الصيغ.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=org.videolan.vlc" },
      { name: "Files من Google", category: "أدوات", description: "إدارة الملفات وتنظيف مساحة الهاتف.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.files" },
      { name: "Adobe Acrobat Reader", category: "أدوات", description: "قراءة ملفات PDF والتعليق عليها.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.adobe.reader" },
      { name: "ChatGPT", category: "أدوات", description: "مساعد ذكي للكتابة والتعلّم والأفكار.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.openai.chatgpt" },
      { name: "زووم", category: "أدوات", description: "اجتماعات ومكالمات فيديو.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=us.zoom.videomeetings" },
      { name: "كانفا", category: "أدوات", description: "تصميم منشورات وعروض وصور بسهولة.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.canva.editor" },
      { name: "كاب كت", category: "أدوات", description: "تحرير الفيديو وإضافة المؤثرات.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.lemon.lvoverseas" },
      { name: "إنشوت", category: "أدوات", description: "تعديل الفيديو والصور للهاتف.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.camerasideas.instashot" },
      { name: "سنابسيد", category: "أدوات", description: "تحرير الصور وضبط الألوان والتفاصيل.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.niksoftware.snapseed" },
      { name: "لايت روم", category: "أدوات", description: "تحرير الصور والألوان باحترافية.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.adobe.lrmobile" },
      { name: "بيكس آرت", category: "أدوات", description: "تعديل الصور وتصميم الملصقات والكولاج.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.picsart.studio" },
      { name: "كين ماستر", category: "أدوات", description: "مونتاج فيديو بطبقات وأدوات تحرير.", version: "رسمي", download_url: "https://play.google.com/store/apps/details?id=com.nexstreaming.app.kinemaster" },
      { name: "فيسبوك لايت", category: "تواصل", description: "نسخة أخف من فيسبوك للأجهزة والاتصالات المحدودة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.facebook.lite" },
      { name: "واتساب للأعمال", category: "تواصل", description: "أدوات مراسلة وملف تجاري للأعمال الصغيرة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.whatsapp.w4b" },
      { name: "Truecaller", category: "أدوات", description: "معرفة المتصل وحظر المكالمات المزعجة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.truecaller" },
      { name: "Google Gemini", category: "أدوات", description: "مساعد Google للبحث والكتابة والأفكار.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.bard" },
      { name: "Wattpad", category: "كتب", description: "قراءة وكتابة القصص والروايات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=wp.wattpad" },
      { name: "Audible", category: "كتب", description: "الكتب الصوتية والبودكاست.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.audible.application" },
      { name: "Amazon Shopping", category: "تسوق", description: "تصفح المنتجات والتسوق من Amazon.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.amazon.mShop.android.shopping" },
      { name: "eBay", category: "تسوق", description: "شراء وبيع المنتجات عبر الإنترنت.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ebay.mobile" },
      { name: "AliExpress", category: "تسوق", description: "تسوق المنتجات من متاجر متعددة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.alibaba.aliexpresshd" },
      { name: "Temu", category: "تسوق", description: "تسوق منتجات متنوعة عبر التطبيق.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.einnovation.temu" },
      { name: "Uber", category: "خدمات", description: "طلب رحلات ومتابعة السائق.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ubercab" },
      { name: "Uber Eats", category: "خدمات", description: "طلب الطعام والتوصيل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ubercab.eats" },
      { name: "Booking.com", category: "سفر", description: "البحث عن الفنادق وأماكن الإقامة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.booking" },
      { name: "Airbnb", category: "سفر", description: "البحث عن أماكن إقامة وتجارب سفر.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.airbnb.android" },
      { name: "Google Translate", category: "تعليم", description: "ترجمة النصوص والصوت والصور.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.translate" },
      { name: "Coursera", category: "تعليم", description: "دورات تعليمية عبر الإنترنت.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.coursera.android" },
      { name: "Udemy", category: "تعليم", description: "دورات ومهارات تعليمية متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.udemy.android" },
      { name: "Quizlet", category: "تعليم", description: "بطاقات تعليمية واختبارات للمذاكرة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.quizlet.quizletandroid" },
      { name: "Busuu", category: "تعليم", description: "تعلم اللغات والتدرب عليها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.busuu.android.enc" },
      { name: "Memrise", category: "تعليم", description: "تعلم اللغات والمفردات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.memrise.android.memrisecompanion" },
      { name: "Duolingo ABC", category: "تعليم", description: "تعلم القراءة للأطفال.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.duolingo.literacy" },
      { name: "Trello", category: "أدوات", description: "تنظيم المهام والمشاريع.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.trello" },
      { name: "Notion", category: "أدوات", description: "ملاحظات وقواعد بيانات وتنظيم العمل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=notion.id" },
      { name: "Evernote", category: "أدوات", description: "تدوين الملاحظات وتنظيمها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.evernote" },
      { name: "Todoist", category: "أدوات", description: "إدارة المهام والتذكيرات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.todoist" },
      { name: "Dropbox", category: "أدوات", description: "تخزين الملفات ومشاركتها سحابياً.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.dropbox.android" },
      { name: "MEGA", category: "أدوات", description: "تخزين الملفات ومزامنتها سحابياً.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=mega.privacy.android.app" },
      { name: "Proton Mail", category: "أدوات", description: "بريد إلكتروني يركز على الخصوصية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=ch.protonmail.android" },
      { name: "Windy", category: "أدوات", description: "خرائط الطقس وتوقعات الرياح.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.windyty.android" },
      { name: "Strava", category: "رياضة", description: "تتبع الجري وركوب الدراجة والنشاط.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.strava" }
,
      { name: "Spotify", category: "ترفيه", description: "الاستماع إلى الموسيقى والبودكاست.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.spotify.music" },
      { name: "SoundCloud", category: "ترفيه", description: "اكتشاف الموسيقى والاستماع إلى المقاطع الصوتية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.soundcloud.android" },
      { name: "Shazam", category: "ترفيه", description: "التعرف على الأغاني التي تسمعها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.shazam.android" },
      { name: "Anghami", category: "ترفيه", description: "موسيقى عربية وعالمية وقوائم تشغيل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.anghami" },
      { name: "YouTube", category: "ترفيه", description: "مشاهدة الفيديوهات والقنوات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.youtube" },
      { name: "YouTube Music", category: "ترفيه", description: "الاستماع إلى الموسيقى والأغاني.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.youtube.music" },
      { name: "Netflix", category: "ترفيه", description: "مشاهدة الأفلام والمسلسلات عبر الاشتراك.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.netflix.mediaclient" },
      { name: "Disney+", category: "ترفيه", description: "مشاهدة أفلام ومسلسلات Disney.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.disney.disneyplus" },
      { name: "Twitch", category: "ترفيه", description: "مشاهدة البث المباشر للألعاب والمحتوى.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=tv.twitch.android.app" },
      { name: "Pinterest", category: "تواصل", description: "اكتشاف الأفكار والصور وحفظها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.pinterest" },
      { name: "Reddit", category: "تواصل", description: "مجتمعات ونقاشات حول اهتمامات متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.reddit.frontpage" },
      { name: "LinkedIn", category: "تواصل", description: "التواصل المهني والبحث عن فرص العمل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.linkedin.android" },
      { name: "Skype", category: "تواصل", description: "مكالمات صوتية ومرئية ومراسلة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.skype.raider" },
      { name: "Signal", category: "تواصل", description: "مراسلة ومكالمات مع تركيز على الخصوصية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.thoughtcrime.securesms" },
      { name: "Viber", category: "تواصل", description: "مراسلة ومكالمات صوتية ومرئية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.viber.voip" },
      { name: "LINE", category: "تواصل", description: "مراسلة ومكالمات ومشاركة الملصقات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=jp.naver.line.android" },
      { name: "WeChat", category: "تواصل", description: "مراسلة ومكالمات وخدمات متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.tencent.mm" },
      { name: "imo", category: "تواصل", description: "مكالمات فيديو ومراسلة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.imo.android.imoim" },
      { name: "Telegram X", category: "تواصل", description: "عميل بديل لتلغرام.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.thunderdog.challegram" },
      { name: "Microsoft Teams", category: "أدوات", description: "اجتماعات ومحادثات وتعاون للعمل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.teams" },
      { name: "Microsoft Outlook", category: "أدوات", description: "إدارة البريد والتقويم.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.office.outlook" },
      { name: "Microsoft Word", category: "أدوات", description: "إنشاء وتحرير المستندات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.office.word" },
      { name: "Microsoft Excel", category: "أدوات", description: "إنشاء الجداول وتحليل البيانات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.office.excel" },
      { name: "Microsoft PowerPoint", category: "أدوات", description: "إنشاء العروض التقديمية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.office.powerpoint" },
      { name: "Google Meet", category: "أدوات", description: "مكالمات واجتماعات فيديو.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.meetings" },
      { name: "Google Keep", category: "أدوات", description: "ملاحظات وقوائم وتذكيرات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.keep" },
      { name: "Google Photos", category: "أدوات", description: "نسخ الصور احتياطياً وتنظيمها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.photos" },
      { name: "Google Home", category: "أدوات", description: "إدارة أجهزة المنزل الذكي المتوافقة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.chromecast.app" },
      { name: "Bitwarden", category: "أدوات", description: "إدارة كلمات المرور بشكل آمن.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.x8bit.bitwarden" },
      { name: "1Password", category: "أدوات", description: "حفظ كلمات المرور والبيانات الحساسة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.agilebits.onepassword" },
      { name: "Asphalt 9", category: "ألعاب", description: "سباقات سيارات ومنافسات على مسارات متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.gameloft.android.ANMP.GloftA9HM" },
      { name: "Mobile Legends", category: "ألعاب", description: "لعبة معارك جماعية بين الفرق.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.mobile.legends" },
      { name: "Brawl Stars", category: "ألعاب", description: "معارك سريعة ضمن فرق وشخصيات متعددة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.supercell.brawlstars" },
      { name: "Among Us", category: "ألعاب", description: "لعبة جماعية لاكتشاف المحتال بين أفراد الطاقم.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.innersloth.spacemafia" },
      { name: "Minecraft", category: "ألعاب", description: "استكشاف وبناء عوالم مكعبة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.mojang.minecraftpe" },
      { name: "Stumble Guys", category: "ألعاب", description: "تحديات جماعية وعقبات ممتعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.kitkagames.fallbuddies" },
      { name: "Hill Climb Racing", category: "ألعاب", description: "قيادة مركبات وتجاوز تضاريس صعبة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.fingersoft.hillclimb" },
      { name: "Plants vs Zombies 2", category: "ألعاب", description: "دافع عن الحديقة في لعبة استراتيجية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.game.pvz2_row" },
      { name: "Angry Birds 2", category: "ألعاب", description: "ألغاز وتصويب الطيور لهزيمة الخنازير.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.rovio.baba" },
      { name: "8 Ball Pool", category: "ألعاب", description: "لعبة بلياردو أونلاين.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.miniclip.eightballpool" },
      { name: "Chess.com", category: "ألعاب", description: "لعب الشطرنج والتدرب وحل المسائل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.chess" },
      { name: "Ludo King", category: "ألعاب", description: "لعبة لودو مع الأصدقاء والعائلة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ludo.king" },
      { name: "Temple Run 2", category: "ألعاب", description: "اركض وتفادَ العقبات في مغامرة لا نهائية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.imangi.templerun2" },
      { name: "Plants vs Zombies", category: "ألعاب", description: "لعبة دفاع كلاسيكية ضد موجات الزومبي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.game.pvzfree_row" },
      { name: "Real Racing 3", category: "ألعاب", description: "سباقات سيارات وتجارب قيادة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.games.r3_row" },
      { name: "eFootball Champion Squads", category: "ألعاب", description: "إدارة فريق كرة قدم ومنافسات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=jp.konami.efootball.champ" },
      { name: "Duet Cats", category: "ألعاب", description: "لعبة إيقاع وموسيقى بشخصيات قطط.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.amanotes.duetcats" },
      { name: "Geometry Dash Lite", category: "ألعاب", description: "تحديات منصات بإيقاع موسيقي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.robtopx.geometryjump" },
      { name: "Vector", category: "ألعاب", description: "لعبة باركور وحركة ومطاردات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.nekki.vector" },
      { name: "Shadow Fight 2", category: "ألعاب", description: "قتال ومغامرات بأسلوب الظلال.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.nekki.shadowfight" },
      { name: "My Talking Tom", category: "ألعاب", description: "اعتنِ بالقط توم والعب معه.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.outfit7.mytalkingtomfree" },
      { name: "Pou", category: "ألعاب", description: "اعتنِ بحيوانك الأليف الافتراضي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=me.pou.app" },
      { name: "Gardenscapes", category: "ألعاب", description: "ألغاز ومطابقة لتجديد الحديقة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.playrix.gardenscapes" },
      { name: "Homescapes", category: "ألعاب", description: "ألغاز ومطابقة لتجديد المنزل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.playrix.homescapes" },
      { name: "Royal Match", category: "ألعاب", description: "ألغاز مطابقة ومراحل متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.dreamgames.royalmatch" },
      { name: "Whiteout Survival", category: "ألعاب", description: "استراتيجية وبقاء في عالم جليدي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.gof.global" },
      { name: "Rise of Kingdoms", category: "ألعاب", description: "بناء حضارة وقيادة الجيوش.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.lilithgame.roc.gp" },
      { name: "Lords Mobile", category: "ألعاب", description: "استراتيجية وبناء ممالك ومعارك.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.igg.android.lordsmobile" },
      { name: "State of Survival", category: "ألعاب", description: "بقاء واستراتيجية في عالم الزومبي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.kingsgroup.sos" },
      { name: "Plants vs Zombies Heroes", category: "ألعاب", description: "مواجهات بطاقات بشخصيات النباتات والزومبي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.gp.pvzheroes" },
      { name: "Asphalt 8", category: "ألعاب", description: "سباقات سيارات ومراحل متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.gameloft.android.ANMP.GloftA8HM" },
      { name: "Hill Climb Racing 2", category: "ألعاب", description: "سباقات ومركبات وتحديات فيزياء.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.fingersoft.hcr2" },
      { name: "Dead Trigger 2", category: "ألعاب", description: "لعبة تصويب وبقاء ضد الزومبي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.madfingergames.deadtrigger2" },
      { name: "Into the Dead 2", category: "ألعاب", description: "مغامرة وبقاء في عالم مليء بالزومبي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.pikpok.dr2.play" },
      { name: "Sniper 3D", category: "ألعاب", description: "مهام تصويب وقنص متنوعة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.fungames.sniper3d" },
      { name: "Traffic Rider", category: "ألعاب", description: "قيادة دراجات نارية وسط حركة المرور.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.skgames.trafficrider" },
      { name: "CSR Racing 2", category: "ألعاب", description: "سباقات سيارات وتخصيص المركبات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.naturalmotion.customstreetracer2" },
      { name: "Need for Speed No Limits", category: "ألعاب", description: "سباقات شوارع وتحديات سيارات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.game.nfs14_row" },
      { name: "Shadow Fight 3", category: "ألعاب", description: "قتال ومبارزات بحركات قتالية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.nekki.shadowfight3" },
      { name: "Mortal Kombat", category: "ألعاب", description: "قتال ومواجهات بشخصيات متعددة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.wb.goog.mkx" },
      { name: "EA SPORTS FC Mobile", category: "ألعاب", description: "كرة قدم وأندية ولاعبون ومباريات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.gp.fifamobile" },
      { name: "Dream League Soccer", category: "ألعاب", description: "إدارة فريق كرة قدم وخوض المباريات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.firsttouchgames.dls7" },
      { name: "Score! Hero", category: "ألعاب", description: "مراحل كرة قدم تعتمد على صناعة اللعب.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.firsttouchgames.hero" },
      { name: "Township", category: "ألعاب", description: "بناء مدينة ومزرعة وإدارة الموارد.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.playrix.township" },
      { name: "Boom Beach", category: "ألعاب", description: "استراتيجية ومعارك على الجزر.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.supercell.boombeach" },
      { name: "Hay Day", category: "ألعاب", description: "إدارة مزرعة وزراعة وتجارة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.supercell.hayday" },
      { name: "SimCity BuildIt", category: "ألعاب", description: "بناء مدينة وإدارة مرافقها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ea.game.simcitymobile_row" },
      { name: "Crossy Road", category: "ألعاب", description: "لعبة أركيد لعبور الطرق والعقبات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.yodo1.crossyroad" },
      { name: "ZArchiver", category: "أدوات", description: "ضغط الملفات وفك الأرشيفات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=ru.zdevs.zarchiver" },
      { name: "RAR", category: "أدوات", description: "إنشاء وفك ملفات RAR وZIP.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.rarlab.rar" },
      { name: "AIDA64", category: "أدوات", description: "عرض معلومات ومواصفات الجهاز.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.finalwire.aida64" },
      { name: "CPU-Z", category: "أدوات", description: "عرض معلومات المعالج ومكونات الهاتف.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.cpuid.cpu_z" },
      { name: "Termux", category: "أدوات", description: "بيئة طرفية وأدوات سطر أوامر للأندرويد.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.termux" },
      { name: "AnyDesk", category: "أدوات", description: "الوصول والتحكم عن بعد بالأجهزة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.anydesk.anydeskandroid" },
      { name: "TeamViewer Remote Control", category: "أدوات", description: "الدعم والتحكم عن بعد.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.teamviewer.remote.market" },
      { name: "Firefox", category: "أدوات", description: "متصفح إنترنت من Mozilla.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.mozilla.firefox" },
      { name: "Opera Browser", category: "أدوات", description: "متصفح ويب مع أدوات توفير البيانات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.opera.browser" },
      { name: "Brave Browser", category: "أدوات", description: "متصفح يركز على الخصوصية وحجب المتتبعات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.brave.browser" },
      { name: "Google Earth", category: "أدوات", description: "استكشاف الكرة الأرضية والصور الجغرافية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.earth" },
      { name: "Waze", category: "أدوات", description: "خرائط وملاحة ومعلومات حركة المرور.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.waze" },
      { name: "YouTube Kids", category: "تعليم", description: "محتوى فيديو مخصص للأطفال مع أدوات للوالدين.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.youtube.kids" },
      { name: "Google Wallet", category: "أدوات", description: "حفظ بطاقات الدفع والتذاكر والبطاقات المتوافقة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.walletnfcrel" },
      { name: "Google One", category: "أدوات", description: "إدارة مساحة التخزين والنسخ الاحتياطي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.subscriptions.red" },
      { name: "Google Authenticator", category: "أدوات", description: "إنشاء رموز تحقق بخطوتين.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2" },
      { name: "Microsoft OneDrive", category: "أدوات", description: "تخزين الملفات والصور سحابياً.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.skydrive" },
      { name: "Microsoft OneNote", category: "أدوات", description: "تدوين الملاحظات وتنظيمها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.office.onenote" },
      { name: "Samsung Internet", category: "أدوات", description: "متصفح ويب لأجهزة أندرويد.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.sec.android.app.sbrowser" },
      { name: "DuckDuckGo Browser", category: "أدوات", description: "متصفح يركز على الخصوصية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.duckduckgo.mobile.android" },
      { name: "CCleaner", category: "أدوات", description: "أدوات تنظيف وإدارة مساحة الجهاز.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.piriform.ccleaner" },
      { name: "MiXplorer Silver", category: "أدوات", description: "مدير ملفات متقدم.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.mixplorer.silver" },
      { name: "Google Calendar", category: "أدوات", description: "تنظيم المواعيد والتذكيرات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.calendar" },
      { name: "Microsoft To Do", category: "أدوات", description: "قوائم المهام والتخطيط اليومي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.microsoft.todos" },
      { name: "CamScanner", category: "أدوات", description: "مسح المستندات وتحويلها إلى PDF.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.intsig.camscanner" },
      { name: "XRecorder", category: "أدوات", description: "تسجيل شاشة الهاتف.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=videoeditor.videorecorder.screenrecorder" },
      { name: "AZ Screen Recorder", category: "أدوات", description: "تسجيل الشاشة والتقاط الفيديو.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.hecorat.screenrecorder.free" },
      { name: "Remini", category: "تعديل", description: "تحسين الصور ورفع وضوحها.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.bigwinepot.nwdn.international" },
      { name: "Picsart Animator", category: "تعديل", description: "إنشاء رسوم متحركة ومقاطع قصيرة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.picsart.animate" },
      { name: "ibis Paint X", category: "تعديل", description: "الرسم الرقمي والتلوين.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=jp.ne.ibis.ibispaintx.app" },
      { name: "Sketchbook", category: "تعديل", description: "الرسم والتخطيط الرقمي.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.adsk.sketchbook" },
      { name: "Background Eraser", category: "تعديل", description: "إزالة خلفيات الصور.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.handycloset.android.eraser" },
      { name: "Krita", category: "تعديل", description: "الرسم الرقمي بأدوات احترافية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.krita" },
      { name: "Google Classroom", category: "تعليم", description: "إدارة الصفوف والواجبات التعليمية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.classroom" },
      { name: "Google Arts & Culture", category: "تعليم", description: "استكشاف الفنون والثقافة والمتاحف.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.cultural" },
      { name: "SoloLearn", category: "تعليم", description: "تعلم البرمجة بلغات متعددة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.sololearn" },
      { name: "Mimo", category: "تعليم", description: "تعلم البرمجة عبر دروس قصيرة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.getmimo" },
      { name: "Brilliant", category: "تعليم", description: "تعلم الرياضيات والعلوم وحل المسائل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=org.brilliant.android" },
      { name: "Star Walk 2", category: "تعليم", description: "استكشاف النجوم والكواكب والسماء.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.vitotechnology.StarWalk2" },
      { name: "NASA", category: "تعليم", description: "أخبار وصور ومعلومات الفضاء.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=gov.nasa" },
      { name: "TED", category: "تعليم", description: "مشاهدة المحاضرات والأفكار الملهمة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ted.android" },
      { name: "Crunchyroll", category: "ترفيه", description: "مشاهدة الأنمي عبر التطبيق.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.crunchyroll.crunchyroid" },
      { name: "Plex", category: "ترفيه", description: "تنظيم وتشغيل الوسائط ومشاهدة المحتوى.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.plexapp.android" },
      { name: "Viki", category: "ترفيه", description: "مشاهدة الدراما والبرامج الآسيوية.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.viki.android" },
      { name: "MX Player", category: "ترفيه", description: "مشغل فيديو ووسائط.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.mxtech.videoplayer.ad" },
      { name: "Jumia", category: "تسوق", description: "تصفح المنتجات والتسوق الإلكتروني.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.jumia.android" },
      { name: "IKEA", category: "تسوق", description: "تصفح الأثاث ومنتجات المنزل.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.ingka.ikea.app" },
      { name: "Nike", category: "تسوق", description: "تصفح منتجات Nike والتسوق.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.nike.omega" },
      { name: "adidas", category: "تسوق", description: "تصفح منتجات adidas والتسوق.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.adidas.app" },
      { name: "Komoot", category: "رياضة", description: "تخطيط مسارات المشي وركوب الدراجات.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=de.komoot.android" },
      { name: "Nike Run Club", category: "رياضة", description: "تتبع الجري والتدريب.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.nike.plusone" },
      { name: "Fitbit", category: "رياضة", description: "متابعة النشاط واللياقة مع الأجهزة المتوافقة.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.fitbit.FitbitMobile" },
      { name: "Strava Routes", category: "رياضة", description: "اكتشاف مسارات النشاط الرياضي عبر Strava.", version: "رابط المتجر", download_url: "https://play.google.com/store/apps/details?id=com.strava" }
    ];

    // شعارات التطبيقات من نطاقات الناشرين الرسمية، مع رمز بديل عند تعذر التحميل.
    const officialIconDomains = {
      "فيسبوك":"facebook.com","تلغرام":"telegram.org","واتساب":"whatsapp.com","ببجي موبايل":"pubgmobile.com",
      "Google Play Games":"play.google.com","Amazon Kindle":"amazon.com","Duolingo":"duolingo.com","Photomath":"photomath.com",
      "Khan Academy":"khanacademy.org","ماسنجر":"messenger.com","إنستغرام":"instagram.com","سناب شات":"snapchat.com",
      "تيك توك":"tiktok.com","ديسكورد":"discord.com","إكس":"x.com","فري فاير":"ff.garena.com",
      "كلاش أوف كلانس":"supercell.com","كلاش رويال":"supercell.com","روبلوكس":"roblox.com",
      "كول أوف ديوتي موبايل":"callofduty.com","صب واي سيرفرز":"sybogames.com","كاندي كراش":"king.com",
      "إي فوتبول":"konami.com","كروم":"google.com","خرائط Google":"google.com","جيميل":"gmail.com",
      "Google Drive":"google.com","VLC":"videolan.org","Files من Google":"google.com",
      "Adobe Acrobat Reader":"adobe.com","ChatGPT":"chatgpt.com","زووم":"zoom.us","كانفا":"canva.com",
      "كاب كت":"capcut.com","إنشوت":"inshot.com","سنابسيد":"snapseed.online","لايت روم":"adobe.com",
      "بيكس آرت":"picsart.com","كين ماستر":"kinemaster.com","فيسبوك لايت":"facebook.com",
      "واتساب للأعمال":"whatsapp.com","Truecaller":"truecaller.com","Google Gemini":"gemini.google.com",
      "Wattpad":"wattpad.com","Audible":"audible.com","Amazon Shopping":"amazon.com","eBay":"ebay.com",
      "AliExpress":"aliexpress.com","Temu":"temu.com","Uber":"uber.com","Uber Eats":"ubereats.com",
      "Booking.com":"booking.com","Airbnb":"airbnb.com","Google Translate":"translate.google.com",
      "Coursera":"coursera.org","Udemy":"udemy.com","Quizlet":"quizlet.com","Busuu":"busuu.com",
      "Memrise":"memrise.com","Duolingo ABC":"duolingo.com","Trello":"trello.com","Notion":"notion.so",
      "Evernote":"evernote.com","Todoist":"todoist.com","Dropbox":"dropbox.com","MEGA":"mega.io",
      "Proton Mail":"proton.me","Windy":"windy.com","Strava":"strava.com","Spotify":"spotify.com",
      "SoundCloud":"soundcloud.com","Shazam":"shazam.com","Anghami":"anghami.com","YouTube":"youtube.com",
      "IKEA":"ikea.com","Nike":"nike.com","adidas":"adidas.com","Komoot":"komoot.com",
      "Nike Run Club":"nike.com","Fitbit":"fitbit.com","Strava Routes":"strava.com"
    };
    for (const app of socialApps) {
      const domain = officialIconDomains[app.name];
      if (domain) app.icon_url = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
    }

    const query = searchInput?.value.trim().toLocaleLowerCase() || "";
    const curated = socialApps.filter(app =>
      (!activeCategory || activeCategory === app.category) &&
      (!query || (app.name + " " + app.description).toLocaleLowerCase().includes(query))
    );
    const databaseApps = apps.filter(app =>
      !socialApps.some(item => item.name === app.name) &&
      (!activeCategory || app.category === activeCategory) &&
      (!query || (String(app.name || "") + " " + String(app.description || "")).toLocaleLowerCase().includes(query))
    );
    const visibleApps = [...curated, ...databaseApps].sort((a, b) =>
      String(a.category || "").localeCompare(String(b.category || ""), "ar") ||
      String(a.name || "").localeCompare(String(b.name || ""), "ar")
    );
    count.textContent = `${visibleApps.length} تطبيق`;
    root.innerHTML = visibleApps.length ? visibleApps.map(app => {
      const internalDownload = typeof app.download_url === "string" && app.download_url.startsWith("/api/apps/");
      const directApk = typeof app.download_url === "string" && /^https:\/\/telegram\.org\/dl\/android\/apk(?:[?#].*)?$/i.test(app.download_url);
      const externalStore = typeof app.download_url === "string" && /^https:\/\//i.test(app.download_url);
      const googlePlayLink = externalStore && /^https:\/\/play\.google\.com\/store\/apps\//i.test(app.download_url);
      const safeIcon = typeof app.icon_url === "string" && /^https:\/\//i.test(app.icon_url);
      const initial = String(app.name || "ت").trim().charAt(0) || "ت";
      const iconMarkup = safeIcon
        ? `<img src="${escapeHtml(app.icon_url)}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${escapeHtml(initial)}</span>`
        : `<span>${escapeHtml(initial)}</span>`;
      const action = internalDownload
        ? `<a class="download-btn" href="${escapeHtml(app.download_url)}">تنزيل من دهب بلاي</a><span class="link-note">ملف APK مستضاف ضمن دهب بلاي</span>`
        : directApk
          ? `<a class="download-btn" href="${escapeHtml(app.download_url)}" download>تنزيل ملف APK</a><span class="link-note">تنزيل مباشر من الموقع الرسمي للناشر</span>`
          : '<span class="link-note unavailable-download">ملف APK غير متوفر بعد في دهب بلاي</span>';
      return `
        <article class="app">
          <div class="app-card-top">
            <div class="app-icon">${iconMarkup}</div>
            <div class="app-heading">
              <div class="meta">${escapeHtml(app.category || "أخرى")}</div>
              <h3>${escapeHtml(app.name || "تطبيق")}</h3>
            </div>
          </div>
          <p class="app-description">${escapeHtml(app.description || "لا يوجد وصف بعد")}</p>
          <div class="meta app-meta">الإصدار: ${escapeHtml(app.version || "—")} · التنزيلات: ${(Number(app.downloads) || 0)} · التقييم: ${(app.rating || "—")}</div>
          <div class="app-actions">${action}<div class="download-progress" hidden><div class="progress-ring"><span class="progress-value">0%</span></div><span class="progress-status">جاري التنزيل</span></div></div>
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
  categories.querySelectorAll("button").forEach(item => item.classList.toggle("active", item === button));
  loadApps();
});


const authDialog = document.querySelector("#auth-dialog");
const authForm = document.querySelector("#auth-form");
const authNameWrap = document.querySelector("#auth-name-wrap");
const authTitle = document.querySelector("#auth-title");
const authSwitch = document.querySelector("#auth-switch");
const authMessage = document.querySelector("#auth-message");
const authSubmit = document.querySelector("#auth-submit");
let authMode = "login";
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

loadApps();


const advertiseDialog = document.querySelector("#advertise-dialog");
const advertiseForm = document.querySelector("#advertise-form");
const advertiseMessage = document.querySelector("#advertise-message");
const advertiseSubmit = document.querySelector("#advertise-submit");
document.querySelector("#advertise-open")?.addEventListener("click", () => advertiseDialog?.showModal());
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
