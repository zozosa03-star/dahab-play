package com.dahabplay.app

import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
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
                    onOpenLegacy = { startActivity(android.content.Intent(this, NativeStoreActivity::class.java)) }
                )
            }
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

private val storeSections = listOf("رئيسية", "ألعاب", "تواصل", "تعليم", "تطبيقات", "كتب", "مدونات")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun StoreRoot(loadAds: suspend () -> List<AdCard>, onOpenLegacy: () -> Unit) {
    var selected by remember { mutableStateOf("رئيسية") }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    var ads by remember { mutableStateOf<List<AdCard>>(emptyList()) }
    var loadingAds by remember { mutableStateOf(true) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        ads = loadAds()
        loadingAds = false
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
        modifier = Modifier.fillMaxWidth().height(180.dp),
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
                    html,
                    "text/html",
                    "UTF-8",
                    null
                )
            }
        },
        update = { view ->
            view.loadDataWithBaseURL(
                "https://dahab-play.zozosa03.workers.dev/",
                html,
                "text/html",
                "UTF-8",
                null
            )
        }
    )
}
