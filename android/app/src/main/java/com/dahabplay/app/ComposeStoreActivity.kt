package com.dahabplay.app

import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedTextField
import java.net.URLEncoder
import androidx.compose.ui.viewinterop.AndroidView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private val Emerald = Color(0xFF073D32)
private val Gold = Color(0xFFD6AD55)
private val Ivory = Color(0xFFF5F4EF)
private val Ink = Color(0xFF17231F)

class ComposeStoreActivity : ComponentActivity() {
    private val baseUrl = "https://dahab-play.zozosa03.workers.dev/"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            DahabTheme {
                StoreRoot(
                    loadAds = { fetchAds() },
                    loadCatalog = { category, query -> fetchCatalog(category, query) },
                    onDownload = { path -> enqueueVerifiedDownload(path) },
                    onOpenLegacy = { startActivity(android.content.Intent(this, NativeStoreActivity::class.java)) }
                )
            }
        }
    }

    private suspend fun fetchCatalog(category: String, query: String): List<StoreApp> = withContext(Dispatchers.IO) {
        try {
            val categoryParam = URLEncoder.encode(category, "UTF-8")
            val queryParam = URLEncoder.encode(query, "UTF-8")
            val connection = (URL(baseUrl + "api/apps?category=" + categoryParam + "&q=" + queryParam).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 12000
                readTimeout = 15000
                setRequestProperty("Accept", "application/json")
            }
            try {
                val body = connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                val array = JSONObject(body).optJSONArray("apps") ?: JSONArray()
                buildList {
                    for (i in 0 until array.length()) {
                        val item = array.optJSONObject(i) ?: continue
                        add(StoreApp(
                            id = item.optString("id", ""),
                            name = item.optString("name", "تطبيق"),
                            description = item.optString("description", ""),
                            category = item.optString("category", ""),
                            version = item.optString("version", ""),
                            downloads = item.optInt("downloads", 0),
                            downloadPath = if (item.isNull("download_url")) "" else item.optString("download_url", "")
                        ))
                    }
                }
            } finally {
                connection.disconnect()
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun enqueueVerifiedDownload(path: String) {
        try {
            if (!path.matches(Regex("^/api/apps/[0-9a-fA-F-]{36}/download$"))) return
            val uri = Uri.parse(baseUrl + path)
            if (uri.scheme != "https" || uri.host != "dahab-play.zozosa03.workers.dev") return
            val manager = getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager ?: return
            val request = DownloadManager.Request(uri)
                .setTitle("تنزيل من دهب بلاي")
                .setDescription("ملف تطبيق من مصدر المتجر")
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(false)
                .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "dahabplay-" + System.currentTimeMillis() + ".apk")
            manager.enqueue(request)
        } catch (_: Exception) {
            // The native store screen remains available as a fallback for download errors.
        }
    }

    private suspend fun fetchAds(): List<AdCard> = withContext(Dispatchers.IO) {
        try {
            val connection = (URL(baseUrl + "api/ads").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 12000
                readTimeout = 15000
                setRequestProperty("Accept", "application/json")
            }
            try {
                val body = connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                val root = JSONObject(body)
                val array = root.optJSONArray("ads") ?: JSONArray()
                buildList {
                    for (i in 0 until array.length()) {
                        val item = array.optJSONObject(i) ?: continue
                        add(AdCard(item.optString("title", "إعلان دهب بلاي"), item.optString("html_code", "")))
                    }
                }
            } finally {
                connection.disconnect()
            }
        } catch (_: Exception) {
            emptyList()
        }
    }
}

@Composable
private fun DahabTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = Emerald,
            secondary = Gold,
            background = Ivory,
            surface = Color.White,
            onPrimary = Ivory,
            onSecondary = Ink,
            onBackground = Ink
        ),
        content = content
    )
}

private data class AdCard(val title: String, val htmlCode: String)
private data class StoreApp(
    val id: String,
    val name: String,
    val description: String,
    val category: String,
    val version: String,
    val downloads: Int,
    val downloadPath: String
)

private val storeSections = listOf("رئيسية", "ألعاب", "تواصل", "تعليم", "تطبيقات", "كتب", "مدونات")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun StoreRoot(
    loadAds: suspend () -> List<AdCard>,
    loadCatalog: suspend (String, String) -> List<StoreApp>,
    onDownload: (String) -> Unit,
    onOpenLegacy: () -> Unit
) {
    var selected by remember { mutableStateOf("رئيسية") }
    var searchText by remember { mutableStateOf("") }
    var appliedQuery by remember { mutableStateOf("") }
    var apps by remember { mutableStateOf<List<StoreApp>>(emptyList()) }
    var loadingApps by remember { mutableStateOf(true) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    var ads by remember { mutableStateOf<List<AdCard>>(emptyList()) }
    var loadingAds by remember { mutableStateOf(true) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        ads = loadAds()
        loadingAds = false
    }
    LaunchedEffect(selected, appliedQuery) {
        loadingApps = true
        apps = loadCatalog(if (selected == "رئيسية") "" else selected, appliedQuery)
        loadingApps = false
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = Emerald,
                drawerContentColor = Ivory
            ) {
                Text("دهب بلاي", modifier = Modifier.padding(22.dp), color = Gold, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                HorizontalDivider(color = Gold.copy(alpha = .35f))
                listOf("حسابي", "مكتبتي", "النقاط", "طلب مطور", "إعدادات", "إدارة تطبيقاتي").forEach { item ->
                    NavigationDrawerItem(
                        label = { Text(item) },
                        selected = false,
                        onClick = { scope.launch { drawerState.close() }; selected = item },
                        colors = NavigationDrawerItemDefaults.colors(
                            unselectedTextColor = Ivory,
                            unselectedIconColor = Gold,
                            selectedContainerColor = Gold,
                            selectedTextColor = Emerald
                        )
                    )
                }
                Spacer(Modifier.height(12.dp))
                Text("لوحة المالك تظهر للحساب المصرّح فقط", color = Gold.copy(alpha = .8f), modifier = Modifier.padding(16.dp), fontSize = 12.sp)
            }
        },
        gesturesEnabled = true
    ) {
        Scaffold(
            containerColor = Ivory,
            topBar = {
                CenterAlignedTopAppBar(
                    title = { Text("دهب بلاي", color = Gold, fontWeight = FontWeight.Bold) },
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                            Icon(Icons.Default.Menu, contentDescription = "القائمة", tint = Gold)
                        }
                    },
                    actions = {
                        IconButton(onClick = { scope.launch { loadingAds = true; ads = loadAds(); loadingAds = false } }) {
                            Icon(Icons.Default.Refresh, contentDescription = "تحديث", tint = Gold)
                        }
                    },
                    colors = TopAppBarDefaults.centerAlignedTopAppBarColors(containerColor = Emerald)
                )
            },
            bottomBar = {
                Column {
                    if (ads.isNotEmpty()) {
                        Box(
                            modifier = Modifier.fillMaxWidth().height(60.dp).background(Emerald),
                            contentAlignment = Alignment.Center
                        ) {
                            Text("✦ ${ads.first().title} ✦", color = Gold, fontWeight = FontWeight.Bold, maxLines = 1)
                        }
                    }
                    NavigationBar(containerColor = Emerald, contentColor = Ivory, tonalElevation = 0.dp) {
                        val icons = listOf(Icons.Default.Home, Icons.Default.SportsEsports, Icons.Default.Forum, Icons.Default.School, Icons.Default.Apps, Icons.Default.MenuBook, Icons.Default.Article)
                        storeSections.forEachIndexed { index, section ->
                            NavigationBarItem(
                                selected = selected == section,
                                onClick = { selected = section },
                                icon = { Icon(icons[index], contentDescription = section, modifier = Modifier.size(19.dp)) },
                                label = { Text(section, fontSize = 9.sp, maxLines = 1) },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = Gold,
                                    selectedTextColor = Gold,
                                    indicatorColor = Gold.copy(alpha = .16f),
                                    unselectedIconColor = Ivory.copy(alpha = .78f),
                                    unselectedTextColor = Ivory.copy(alpha = .78f)
                                )
                            )
                        }
                    }
                }
            }
        ) { padding ->
            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
                contentPadding = PaddingValues(top = 16.dp, bottom = 18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item {
                    Text(if (selected == "رئيسية") "اكتشف عالم دهب بلاي" else selected, color = Emerald, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                    Text("تطبيقات وألعاب ومحتوى في مكان واحد", color = Ink.copy(alpha = .65f), fontSize = 13.sp)
                }
                item {
                    OutlinedTextField(
                        value = searchText,
                        onValueChange = { searchText = it },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        label = { Text("ابحث عن تطبيق أو لعبة") }
                    )
                    Button(onClick = { appliedQuery = searchText.trim() }, modifier = Modifier.fillMaxWidth()) {
                        Text("بحث")
                    }
                }
                if (selected != "رئيسية") {
                    item {
                        Text("تصفح $selected", color = Emerald, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    }
                }
                if (loadingApps) {
                    item { CircularProgressIndicator(color = Gold, modifier = Modifier.size(28.dp)) }
                } else if (apps.isEmpty()) {
                    item { Text("ما في تطبيقات منشورة بهالقسم حالياً.", color = Ink.copy(alpha = .65f)) }
                } else {
                    items(apps, key = { it.id }) { app ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(Modifier.padding(14.dp)) {
                                Text(app.name, color = Emerald, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                                if (app.description.isNotBlank()) Text(app.description, color = Ink.copy(alpha = .72f), fontSize = 13.sp)
                                Text("التصنيف: ${app.category}  •  الإصدار: ${app.version}  •  التنزيلات: ${app.downloads}", color = Ink.copy(alpha = .55f), fontSize = 11.sp)
                                if (app.downloadPath.isNotBlank()) {
                                    Button(onClick = { onDownload(app.downloadPath) }, modifier = Modifier.fillMaxWidth()) {
                                        Text("تنزيل التطبيق")
                                    }
                                } else {
                                    Text("رابط التنزيل غير متاح حالياً.", color = Ink.copy(alpha = .55f), fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
                if (selected == "رئيسية") {
                    item {
                        Column(
                            Modifier.fillMaxWidth().background(Emerald, RoundedCornerShape(18.dp)).padding(18.dp)
                        ) {
                            Text("مرحباً بك في دهب بلاي", color = Gold, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.height(6.dp))
                            Text("متجرك العربي للتطبيقات والألعاب", color = Ivory)
                        }
                    }
                    item { AdSlot("مساحة الإعلانات الرئيسية", "تُحمّل الإعلانات المنشورة من لوحة الإدارة") }
                    item { AdSlot("معرض الصور والعروض", "مساحة مخصصة لعروض المتجر") }
                    item { AdSlot("الفيديو وملفات GIF", "محتوى ترويجي يديره المالك") }
                    item {
                        Text("إعلانات المتجر", color = Emerald, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                        when {
                            loadingAds -> CircularProgressIndicator(color = Gold, modifier = Modifier.size(26.dp))
                            ads.isEmpty() -> Text("لا توجد إعلانات منشورة حالياً.", color = Ink.copy(alpha = .6f))
                            else -> ads.forEach { ad ->
                                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
                                    Column(Modifier.padding(10.dp)) {
                                        Text(ad.title, color = Emerald, fontWeight = FontWeight.Bold)
                                        if (ad.htmlCode.isNotBlank()) {
                                            AdHtmlContent(ad.htmlCode)
                                        } else {
                                            Text("الإعلان لا يحتوي على مادة HTML قابلة للعرض.", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    item {
                        OutlinedButton(onClick = onOpenLegacy, modifier = Modifier.fillMaxWidth()) {
                            Text("فتح وظائف المتجر الحالية (مرحلياً)")
                        }
                    }
                } else {
                    item {
                        AdSlot("قسم $selected", "يجري نقل وظائف هذا القسم إلى واجهات Compose")
                    }
                    item {
                        OutlinedButton(onClick = onOpenLegacy, modifier = Modifier.fillMaxWidth()) {
                            Text("فتح وظائف المتجر الحالية")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AdSlot(title: String, subtitle: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(title, color = Emerald, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Spacer(Modifier.height(5.dp))
            Text(subtitle, color = Ink.copy(alpha = .62f), fontSize = 12.sp)
        }
    }
}


@Composable
private fun AdHtmlContent(html: String) {
    AndroidView(
        modifier = Modifier.fillMaxWidth().height(640.dp),
        factory = { context ->
            WebView(context).apply {
                setBackgroundColor(android.graphics.Color.TRANSPARENT)
                settings.javaScriptEnabled = false
                settings.domStorageEnabled = false
                settings.allowFileAccess = false
                settings.allowContentAccess = false
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: android.webkit.WebResourceRequest?
                    ): Boolean = true
                }
                loadDataWithBaseURL(
                    "https://dahab-play.zozosa03.workers.dev/",
                    prepareAdHtml(html),
                    "text/html",
                    "UTF-8",
                    null
                )
            }
        },
        update = { view ->
            view.loadDataWithBaseURL(
                "https://dahab-play.zozosa03.workers.dev/",
                prepareAdHtml(html),
                "text/html",
                "UTF-8",
                null
            )
        }
    )
}


private fun prepareAdHtml(source: String): String {
    val safeAnimation = """
        <style>
          body { padding-bottom: 0 !important; background: #F5F4EF !important; color: #17231F !important; }
          .theme-bar, .bottom-banner { display: none !important; }
          .slider { position: relative !important; height: 200px !important; overflow: hidden !important; }
          .slider .slide {
            display: flex !important; position: absolute !important; inset: 0 !important;
            opacity: 0; animation: dahabAutoSlide 9s infinite;
          }
          .slider .slide:nth-child(2) { animation-delay: -3s; }
          .slider .slide:nth-child(3) { animation-delay: -6s; }
          @keyframes dahabAutoSlide {
            0%, 29% { opacity: 1; }
            33%, 96% { opacity: 0; }
            100% { opacity: 0; }
          }
        </style>
    """.trimIndent()
    val headEnd = Regex("</head>", RegexOption.IGNORE_CASE)
    return if (headEnd.containsMatchIn(source)) {
        headEnd.replaceFirst(source, safeAnimation + "</head>")
    } else {
        "<!doctype html><html lang=\"ar\" dir=\"rtl\"><head><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">$safeAnimation</head><body>$source</body></html>"
    }
}
