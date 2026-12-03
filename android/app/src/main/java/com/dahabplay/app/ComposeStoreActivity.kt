// Compose-first storefront preview. Legacy account, download, and prayer flows remain available.
package com.dahabplay.app

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private const val STORE_API = "https://dahab-play.zozosa03.workers.dev"
private val Emerald = Color(0xFF075B46)
private val EmeraldLight = Color(0xFFB7E2CF)
private val DahabGold = Color(0xFFD6AD55)

private data class RemoteStoreApp(
    val id: String,
    val name: String,
    val description: String,
    val category: String,
    val iconUrl: String?,
    val developer: String,
    val downloads: Long,
    val rating: Double
)

class ComposeStoreActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            DahabComposeTheme {
                DahabStoreRoot(
                    onOpenLegacyStore = { appId -> startActivity(Intent(this, NativeStoreActivity::class.java).putExtra("open_app_id", appId)) },
                    onOpenPrayer = { startActivity(Intent(this, NativePrayerActivity::class.java)) }
                )
            }
        }
    }
}

@Composable
private fun DahabComposeTheme(content: @Composable () -> Unit) {
    var dark by remember { mutableStateOf(true) }
    val colors = if (dark) darkColorScheme(
        primary = EmeraldLight,
        secondary = DahabGold,
        background = Color(0xFF101713),
        surface = Color(0xFF18231D),
        surfaceVariant = Color(0xFF223129),
        onPrimary = Color(0xFF063B2D),
        onSecondary = Color(0xFF211806)
    ) else lightColorScheme(
        primary = Emerald,
        secondary = Color(0xFF9B742A),
        background = Color(0xFFF6F5EF),
        surface = Color.White,
        surfaceVariant = Color(0xFFECEFE9)
    )
    MaterialTheme(colorScheme = colors) {
        CompositionLocalProvider(LocalDahabDark provides dark, LocalDahabDarkSetter provides { dark = it }) {
            content()
        }
    }
}

private val LocalDahabDark = androidx.compose.runtime.staticCompositionLocalOf { true }
private val LocalDahabDarkSetter = androidx.compose.runtime.staticCompositionLocalOf<(Boolean) -> Unit> { {} }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DahabStoreRoot(
    onOpenLegacyStore: (String) -> Unit,
    onOpenPrayer: () -> Unit
) {
    val dark = LocalDahabDark.current
    val setDark = LocalDahabDarkSetter.current
    var section by remember { mutableStateOf("الرئيسية") }
    var query by remember { mutableStateOf("") }
    var selectedApp by remember { mutableStateOf<RemoteStoreApp?>(null) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    var reloadCounter by remember { mutableIntStateOf(0) }
    var apps by remember { mutableStateOf<List<RemoteStoreApp>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var loadError by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(reloadCounter) {
        try {
            val loaded = withContext(Dispatchers.IO) { loadApprovedApps() }
            apps = loaded
            if (loaded.isEmpty()) loadError = "لا توجد تطبيقات منشورة حالياً"
        } catch (e: Exception) {
            loadError = "تعذر الاتصال بالمتجر. تحقق من الإنترنت وحاول مجدداً."
        } finally {
            loading = false
        }
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet {
                Column(Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Emerald, Color(0xFF10251D)))).padding(20.dp)) {
                    Text("دهب بلاي", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.ExtraBold)
                    Text("متجرك الرقمي الآمن", color = Color.White.copy(alpha = .8f), fontSize = 12.sp)
                }
                NavigationDrawerItem(label = { Text("الرئيسية") }, selected = section == "الرئيسية", onClick = { section = "الرئيسية"; scope.launch { drawerState.close() } }, icon = { Icon(Icons.Default.Home, null) })
                NavigationDrawerItem(label = { Text("إدارة الحساب والمتجر") }, selected = false, onClick = { scope.launch { drawerState.close() }; onOpenLegacyStore() }, icon = { Icon(Icons.Default.ManageAccounts, null) })
                NavigationDrawerItem(label = { Text("مواقيت الصلاة والأذان") }, selected = false, onClick = { scope.launch { drawerState.close() }; onOpenPrayer() }, icon = { Icon(Icons.Default.NotificationsActive, null) })
                NavigationDrawerItem(label = { Text(if (dark) "الوضع الفاتح" else "الوضع الداكن") }, selected = false, onClick = { setDark(!dark) }, icon = { Icon(if (dark) Icons.Default.LightMode else Icons.Default.DarkMode, null) })
                Spacer(Modifier.height(12.dp))
                Text("دهب بلاي • إصدار Compose", modifier = Modifier.padding(16.dp), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 11.sp)
            }
        },
        gesturesEnabled = true
    ) {
        Scaffold(
            topBar = {
                Column(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.background).statusBarsPadding()) {
                    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) { Icon(Icons.Default.Menu, "القائمة") }
                        Column(Modifier.weight(1f)) {
                            Text("دهب بلاي", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.primary)
                            Text("اكتشف تطبيقات وألعاب تستحق التجربة", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        IconButton(onClick = { loading = true; loadError = null; reloadCounter++ }) {
                            Icon(Icons.Default.Refresh, "تحديث")
                        }
                    }
                    OutlinedTextField(
                        value = query,
                        onValueChange = { query = it },
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp),
                        placeholder = { Text("ابحث عن تطبيق أو لعبة") },
                        leadingIcon = { Icon(Icons.Default.Search, null) },
                        trailingIcon = { if (query.isNotEmpty()) IconButton(onClick = { query = "" }) { Icon(Icons.Default.Close, "مسح") } },
                        singleLine = true,
                        shape = RoundedCornerShape(24.dp)
                    )
                }
            },
            bottomBar = {
                NavigationBar {
                    listOf("الرئيسية" to Icons.Default.Home, "ألعاب" to Icons.Default.SportsEsports, "تطبيقات" to Icons.Default.Apps, "اجتماعي" to Icons.Default.Groups).forEach { (label, icon) ->
                        NavigationBarItem(selected = section == label, onClick = { section = label; query = ""; selectedApp = null }, icon = { Icon(icon, label) }, label = { Text(label, fontSize = 10.sp) })
                    }
                }
            }
        ) { padding ->
            AnimatedContent(
                targetState = selectedApp,
                modifier = Modifier.fillMaxSize().padding(padding),
                label = "store-page"
            ) { detail ->
                if (detail != null) {
                    AppDetailPanel(detail, onBack = { selectedApp = null }, onInstall = { onOpenLegacyStore(detail.id) })
                } else {
                    val filtered = apps.filter {
                        val sectionMatch = section == "الرئيسية" || when (section) {
                            "ألعاب" -> it.category.contains("لعب") || it.category.contains("game", true)
                            "اجتماعي" -> it.category.contains("تواصل") || it.category.contains("اجتماع")
                            else -> !it.category.contains("لعب") && !it.category.contains("game", true)
                        }
                        sectionMatch && (query.isBlank() || it.name.contains(query, true) || it.description.contains(query, true))
                    }
                    StoreHomeContent(
                        section = section,
                        apps = filtered,
                        loading = loading,
                        error = loadError,
                        onRetry = {
                            loading = true
                            loadError = null
                            reloadCounter++
                        },
                        onOpenApp = { selectedApp = it }
                    )
                }
            }
        }
    }
}

@Composable
private fun StoreHomeContent(
    section: String,
    apps: List<RemoteStoreApp>,
    loading: Boolean,
    error: String?,
    onRetry: () -> Unit,
    onOpenApp: (RemoteStoreApp) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(bottom = 24.dp, top = 10.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        if (section == "الرئيسية") {
            item { DahabPromoCarousel() }
            item {
                Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("اكتشف الجديد", fontSize = 19.sp, fontWeight = FontWeight.Bold)
                        Text("اختيارات من التطبيقات المنشورة في المتجر", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Icon(Icons.Default.AutoAwesome, null, tint = DahabGold)
                }
            }
        } else {
            item {
                Text(section, modifier = Modifier.padding(horizontal = 18.dp), fontSize = 22.sp, fontWeight = FontWeight.Bold)
            }
        }
        when {
            loading -> item { Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) { CircularProgressIndicator() } }
            error != null && apps.isEmpty() -> item {
                Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Default.CloudOff, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(40.dp))
                    Spacer(Modifier.height(8.dp))
                    Text(error, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    TextButton(onClick = onRetry) { Text("إعادة المحاولة") }
                }
            }
            apps.isEmpty() -> item { Text("لا توجد نتائج مطابقة حالياً", modifier = Modifier.padding(24.dp), color = MaterialTheme.colorScheme.onSurfaceVariant) }
            else -> {
                item {
                    LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(apps.take(8), key = { it.id }) { app -> FeaturedAppCard(app, onClick = { onOpenApp(app) }) }
                    }
                }
                item { Text("كل التطبيقات", modifier = Modifier.padding(horizontal = 18.dp), fontSize = 18.sp, fontWeight = FontWeight.Bold) }
                items(apps, key = { it.id }) { app -> StoreAppRow(app, onClick = { onOpenApp(app) }) }
            }
        }
        item {
            Text("المحتوى المنشور يخضع لمراجعة المتجر. التوفر والتنزيل يعتمدان على مصدر التطبيق وترخيصه.", modifier = Modifier.padding(horizontal = 18.dp), fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun DahabPromoCarousel() {
    val banners = listOf(
        Triple("اكتشف عالمك الرقمي", "تطبيقات وألعاب مختارة في مكان واحد", listOf(Emerald, Color(0xFF0C382C))),
        Triple("تجربة دهب بلاي", "واجهة أسرع واكتشاف أسهل", listOf(Color(0xFF3A2A12), Color(0xFF9B742A))),
        Triple("أمان ووضوح", "معلومات التطبيق ومصدره قبل التنزيل", listOf(Color(0xFF183D4B), Color(0xFF0C272F)))
    )
    val pager = rememberPagerState(pageCount = { banners.size })
    LaunchedEffect(pager.currentPage) {
        delay(4200)
        pager.animateScrollToPage((pager.currentPage + 1) % banners.size)
    }
    Column {
        HorizontalPager(state = pager, contentPadding = PaddingValues(horizontal = 16.dp), pageSpacing = 12.dp) { page ->
            val banner = banners[page]
            Box(
                Modifier.fillMaxWidth().height(182.dp).clip(RoundedCornerShape(24.dp))
                    .background(Brush.linearGradient(banner.third)).padding(20.dp)
            ) {
                Column(Modifier.align(Alignment.BottomStart)) {
                    Surface(color = DahabGold.copy(alpha = .18f), shape = RoundedCornerShape(20.dp)) {
                        Text("DAHAB PLAY", modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp), color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(10.dp))
                    Text(banner.first, color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.ExtraBold)
                    Text(banner.second, color = Color.White.copy(alpha = .82f), fontSize = 12.sp)
                }
                Icon(Icons.Default.AutoAwesome, null, tint = DahabGold, modifier = Modifier.align(Alignment.TopEnd).size(34.dp))
            }
        }
        Row(Modifier.fillMaxWidth().padding(top = 9.dp), horizontalArrangement = Arrangement.Center) {
            repeat(banners.size) { index ->
                Box(Modifier.padding(horizontal = 3.dp).size(width = if (pager.currentPage == index) 20.dp else 6.dp, height = 6.dp).clip(CircleShape).background(if (pager.currentPage == index) DahabGold else MaterialTheme.colorScheme.outlineVariant))
            }
        }
    }
}

@Composable
private fun FeaturedAppCard(app: RemoteStoreApp, onClick: () -> Unit) {
    Column(Modifier.width(118.dp).clickable(onClick = onClick), verticalArrangement = Arrangement.spacedBy(7.dp)) {
        AppIcon(app, Modifier.size(112.dp))
        Text(app.name, fontWeight = FontWeight.SemiBold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        Text(if (app.rating > 0) "★ %.1f".format(app.rating) else app.category, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 11.sp, maxLines = 1)
    }
}

@Composable
private fun StoreAppRow(app: RemoteStoreApp, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 18.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(13.dp)
    ) {
        AppIcon(app, Modifier.size(58.dp))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(app.name, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(app.developer.ifBlank { app.category }, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            Text(if (app.rating > 0) "★ %.1f  •  %s تنزيل".format(app.rating, app.downloads) else "%s تنزيل".format(app.downloads), fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun AppIcon(app: RemoteStoreApp, modifier: Modifier = Modifier) {
    if (!app.iconUrl.isNullOrBlank()) {
        AsyncImage(model = app.iconUrl, contentDescription = app.name, modifier = modifier.clip(RoundedCornerShape(22.dp)))
    } else {
        Box(modifier.clip(RoundedCornerShape(22.dp)).background(Brush.linearGradient(listOf(Emerald, DahabGold))), contentAlignment = Alignment.Center) {
            Icon(Icons.Default.Apps, null, tint = Color.White, modifier = Modifier.size(34.dp))
        }
    }
}

@Composable
private fun AppDetailPanel(app: RemoteStoreApp, onBack: () -> Unit, onInstall: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
        item {
            IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, "رجوع") }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                AppIcon(app, Modifier.size(82.dp))
                Column(Modifier.weight(1f)) {
                    Text(app.name, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    Text(app.developer.ifBlank { app.category }, color = MaterialTheme.colorScheme.primary)
                    Text(app.category, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                DetailStat(if (app.rating > 0) "★ %.1f".format(app.rating) else "—", "التقييم")
                DetailStat(app.downloads.toString(), "التنزيلات")
                DetailStat("متاح", "حالة النشر")
            }
        }
        item {
            Button(onClick = onInstall, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp)) {
                Icon(Icons.Default.Download, null)
                Spacer(Modifier.width(8.dp))
                Text("متابعة إلى صفحة التنزيل")
            }
            Text("سيتم فتح واجهة المتجر الحالية لإكمال التحقق والتنزيل وفق مصدر التطبيق.", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        item {
            Text("حول التطبيق", fontWeight = FontWeight.Bold, fontSize = 17.sp)
            Text(app.description.ifBlank { "لم يضف المطور وصفاً لهذا التطبيق بعد." }, color = MaterialTheme.colorScheme.onSurfaceVariant, lineHeight = 22.sp)
        }
        item {
            Text("معلومات المصدر", fontWeight = FontWeight.Bold)
            Text("يُعرض هذا التطبيق من كتالوج دهب بلاي المنشور. تحقق دائماً من المصدر والترخيص قبل التثبيت.", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun DetailStat(value: String, label: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontWeight = FontWeight.Bold, fontSize = 15.sp)
        Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

private fun loadApprovedApps(): List<RemoteStoreApp> {
    val connection = (URL("$STORE_API/api/apps").openConnection() as HttpURLConnection).apply {
        requestMethod = "GET"
        connectTimeout = 12000
        readTimeout = 15000
        setRequestProperty("Accept", "application/json")
    }
    try {
        val status = connection.responseCode
        val stream = if (status in 200..299) connection.inputStream else connection.errorStream
        val body = stream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        if (status !in 200..299) error("Catalog request failed: $status")
        val root = JSONObject(body)
        val array = root.optJSONArray("apps") ?: return emptyList()
        return buildList {
            for (index in 0 until array.length()) {
                val item = array.optJSONObject(index) ?: continue
                val rawIcon = item.optString("icon_url").takeIf { it.isNotBlank() && it != "null" }
                add(
                    RemoteStoreApp(
                        id = item.optString("id"),
                        name = item.optString("name", "تطبيق"),
                        description = item.optString("description"),
                        category = item.optString("category", "عام"),
                        iconUrl = rawIcon?.let { if (it.startsWith("http")) it else "$STORE_API$it" },
                        developer = item.optString("developer"),
                        downloads = item.optLong("downloads"),
                        rating = item.optDouble("rating")
                    )
                )
            }
        }
    } finally {
        connection.disconnect()
    }
}
