package com.dahabplay.app

import android.os.Bundle
import android.os.SystemClock
import android.os.Build
import android.webkit.WebView
import android.webkit.WebViewClient
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.BroadcastReceiver
import android.net.Uri
import android.os.Environment
import android.provider.Settings
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import androidx.compose.foundation.lazy.items
import coil.ImageLoader
import coil.decode.GifDecoder
import coil.decode.ImageDecoderDecoder
import coil.compose.AsyncImage
import androidx.compose.material3.Button
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.TextButton
import androidx.compose.material3.OutlinedTextField
import java.net.URLEncoder
import androidx.compose.ui.viewinterop.AndroidView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import androidx.compose.ui.platform.LocalContext
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private val emeraldColorState = mutableStateOf(Color(0xFF073D32))
private val goldColorState = mutableStateOf(Color(0xFFD6AD55))
private val ivoryColorState = mutableStateOf(Color(0xFFF5F4EF))
private val surfaceColorState = mutableStateOf(Color.White)
private val inkColorState = mutableStateOf(Color(0xFF17231F))
private val cloudDarkThemeState = mutableStateOf(true)
private val adTextColorState = mutableStateOf(Color.White)
private val adBackgroundColorState = mutableStateOf(Color(0xFF073D32))
private val adHighlightColorState = mutableStateOf(Color(0xFFD6AD55))
private val Emerald: Color get() = emeraldColorState.value
private val Gold: Color get() = goldColorState.value
private val Ivory: Color get() = ivoryColorState.value
private val StoreSurface: Color get() = surfaceColorState.value
private val Ink: Color get() = inkColorState.value
private val HeadingColor: Color get() = if (cloudDarkThemeState.value) Gold else Emerald

private fun parseCloudColor(value: String?, fallback: Color): Color {
    if (value == null || !value.matches(Regex("^#[0-9a-fA-F]{6}$"))) return fallback
    return runCatching { Color(android.graphics.Color.parseColor(value)) }.getOrDefault(fallback)
}

private data class AuthUser(val uid: String, val displayName: String, val role: String)

class ComposeStoreActivity : ComponentActivity() {
    private val baseUrl = "https://dahab-play.zozosa03.workers.dev/"
    private var sessionCookie: String = ""
    private var authUser by mutableStateOf<AuthUser?>(null)
    private var cloudRefreshVersion by mutableIntStateOf(0)
    private var cloudStoreSections by mutableStateOf(storeSections)
    private var cloudHomeModules by mutableStateOf(setOf("text", "image_slider", "video", "gif", "bottom_banner"))
    private val pendingInstallDownloads = mutableMapOf<Long, String>()
    private val installDownloadsInFlight = mutableSetOf<Long>()
    private var pendingInstallFile: File? = null
    private val installDownloadReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action != DownloadManager.ACTION_DOWNLOAD_COMPLETE) return
            handleCompletedInstallDownload(intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L))
        }
    }

    private fun handleCompletedInstallDownload(id: Long) {
        if (id < 0L) return
        val manager = getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager ?: return
        val preferences = getSharedPreferences("dahab_native", MODE_PRIVATE)
        val packageName = pendingInstallDownloads[id]
            ?: preferences.getString("pending_install_$id", null)
            ?: return
        // The completion broadcast and onResume recovery can arrive together.
        if (!installDownloadsInFlight.add(id)) return
        lifecycleScope.launch {
            try {
                val verification = withContext(Dispatchers.IO) {
                    runCatching { copyAndVerifyDownloadedApk(manager, id, packageName) }
                }
                // The verified copy is stored privately; remove the DownloadManager entry either way.
                runCatching { manager.remove(id) }
                pendingInstallDownloads.remove(id)
                preferences.edit().remove("pending_install_$id").apply()
                val verifiedFile = verification.getOrNull()
                if (verifiedFile == null) {
                    val reason = verification.exceptionOrNull()?.message
                        ?: "تعذر التحقق من ملف التطبيق"
                    android.widget.Toast.makeText(
                        this@ComposeStoreActivity,
                        "أُوقف التثبيت: $reason",
                        android.widget.Toast.LENGTH_LONG
                    ).show()
                    return@launch
                }
                installVerifiedApk(verifiedFile)
            } finally {
                installDownloadsInFlight.remove(id)
            }
        }
    }

    private fun recoverCompletedInstallDownloads() {
        val preferences = getSharedPreferences("dahab_native", MODE_PRIVATE)
        val pendingIds = preferences.all.keys
            .filter { it.startsWith("pending_install_") }
            .mapNotNull { it.removePrefix("pending_install_").toLongOrNull() }
        if (pendingIds.isEmpty()) return
        val manager = getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager ?: return
        lifecycleScope.launch(Dispatchers.IO) {
            pendingIds.forEach { id ->
                var queryCompleted = false
                val downloadState = try {
                    val cursor = manager.query(DownloadManager.Query().setFilterById(id))
                        ?: return@forEach
                    cursor.use {
                        queryCompleted = true
                        if (!it.moveToFirst()) null
                        else {
                            val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                            val reason = if (status == DownloadManager.STATUS_FAILED) {
                                it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))
                            } else 0
                            status to reason
                        }
                    }
                } catch (_: Exception) {
                    null
                }
                // A successful query with no row means the DownloadManager record is gone.
                // Keep the preference when the query itself was unavailable or failed.
                if (queryCompleted && downloadState == null) {
                    pendingInstallDownloads.remove(id)
                    preferences.edit().remove("pending_install_$id").apply()
                    return@forEach
                }
                when (downloadState?.first) {
                    DownloadManager.STATUS_SUCCESSFUL -> handleCompletedInstallDownload(id)
                    DownloadManager.STATUS_FAILED -> {
                        preferences.edit().remove("pending_install_$id").apply()
                        runCatching { manager.remove(id) }
                        val message = when (downloadState.second) {
                            DownloadManager.ERROR_INSUFFICIENT_SPACE -> "مساحة التخزين غير كافية لتنزيل التطبيق."
                            DownloadManager.ERROR_DEVICE_NOT_FOUND -> "تعذر العثور على وحدة التخزين."
                            DownloadManager.ERROR_FILE_ERROR -> "حدث خطأ أثناء حفظ ملف التطبيق."
                            DownloadManager.ERROR_CANNOT_RESUME -> "تعذر استكمال التنزيل؛ أعد المحاولة."
                            DownloadManager.ERROR_TOO_MANY_REDIRECTS -> "مصدر التنزيل أعاد توجيهات كثيرة؛ أُوقف التنزيل."
                            DownloadManager.ERROR_UNHANDLED_HTTP_CODE,
                            DownloadManager.ERROR_HTTP_DATA_ERROR -> "تعذر جلب ملف التطبيق من الخادم."
                            DownloadManager.ERROR_BLOCKED -> "النظام منع تنزيل ملف التطبيق."
                            else -> "فشل تنزيل التطبيق؛ تحقق من الاتصال والمساحة ثم أعد المحاولة."
                        }
                        withContext(Dispatchers.Main) {
                            android.widget.Toast.makeText(
                                this@ComposeStoreActivity,
                                message,
                                android.widget.Toast.LENGTH_LONG
                            ).show()
                        }
                    }
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val nativePreferences = getSharedPreferences("dahab_native", MODE_PRIVATE)
        sessionCookie = nativePreferences.getString("session", "") ?: ""
        val personalDarkTheme = nativePreferences.getBoolean("personal_dark_theme", true)
        cloudDarkThemeState.value = personalDarkTheme
        emeraldColorState.value = Color(0xFF090909)
        ivoryColorState.value = if (personalDarkTheme) Color(0xFF090909) else Color(0xFFF7F5EF)
        surfaceColorState.value = if (personalDarkTheme) Color(0xFF171717) else Color.White
        inkColorState.value = if (personalDarkTheme) Color(0xFFF5F5F5) else Color(0xFF17231F)
        val downloadFilter = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(installDownloadReceiver, downloadFilter, Context.RECEIVER_NOT_EXPORTED)
        else registerReceiver(installDownloadReceiver, downloadFilter)
        setContent {
            DahabTheme {
                StoreRoot(
                    user = authUser,
                    cloudRefreshVersion = cloudRefreshVersion,
                    cloudSections = cloudStoreSections,
                    loadAds = {
                        val enabledModules = cloudHomeModules
                        fetchAds().filter { ad ->
                            val module = when (ad.placement) {
                                "ticker" -> "text"
                                "home_slider" -> "image_slider"
                                "video" -> "video"
                                "gif" -> "gif"
                                "bottom_banner" -> "bottom_banner"
                                else -> null
                            }
                            module == null || module in enabledModules
                        }
                    },
                    onStartAdReward = { id -> apiRequest("api/ads/reward/start", "POST", JSONObject().put("ad_id", id)) },
                    onCompleteAdReward = { id -> apiRequest("api/ads/reward/complete", "POST", JSONObject().put("session_id", id)) },
                    loadCatalog = { category, query -> fetchCatalog(category, query) },
                    loadAccountSection = { section -> fetchAccountSection(section) },
                    loadOwnerAds = { fetchOwnerAds() },
                    loadOwnerPendingApps = { fetchOwnerPendingApps() },
                    loadOwnerAllApps = { fetchOwnerAllApps() },
                    onDeleteOwnerApp = { id -> deleteOwnerApp(id) },
                    loadOwnerPendingUpdates = { fetchOwnerPendingUpdates() },
                    onReviewOwnerUpdate = { id, approve -> reviewOwnerUpdate(id, approve) },
                    loadOwnerMessages = { fetchOwnerMessages() },
                    loadOwnerUsers = { fetchOwnerUsers() },
                    loadOwnerSessions = { fetchOwnerSessions() },
                    loadOwnerAutomation = { fetchOwnerAutomation() },
                    loadOwner2113Catalog = { fetchOwner2113Catalog() },
                    onImportOwner2113App = { packageName -> importOwner2113App(packageName) },
                    onUploadOwnerPackage = { uri, name, description, category, version, packageName -> uploadOwnerPackage(uri, name, description, category, version, packageName) },
                    loadOwnerRewardLevels = { fetchOwnerRewardLevels() },
                    loadOwnerAppPointRewards = { fetchOwnerAppPointRewards() },
                    onSaveOwnerAppPointReward = { appId, points, enabled -> saveOwnerAppPointReward(appId, points, enabled) },
                    onSaveOwnerRewardLevels = { levels -> saveOwnerRewardLevels(levels) },
                    onSetOwnerAutomation = { enabled -> setOwnerAutomation(enabled) },
                    onRevokeOtherSessions = { revokeOtherOwnerSessions() },
                    loadOwnerAdRequests = { fetchOwnerAdRequests() },
                    onReviewOwnerAdRequest = { id, approve -> reviewOwnerAdRequest(id, approve) },
                     onReviewOwnerAdQuote = { id, amount, days, placement -> reviewOwnerAdQuote(id, amount, days, placement) },
                     onReviewOwnerAdPayment = { id, verified -> reviewOwnerAdPayment(id, verified) },
                     onPublishOwnerAd = { id -> publishOwnerAdCampaign(id) },
                     onSetOwnerAdCampaignStatus = { id, enabled -> setOwnerAdCampaignStatus(id, enabled) },
                    onSetOwnerUserStatus = { uid, active -> setOwnerUserStatus(uid, active) },
                    loadAccountMessages = { fetchAccountMessages() },
                    onSubmitSupportMessage = { name, email, kind, subject, message -> submitSupportMessage(name, email, kind, subject, message) },
                    loadDeveloperApps = { fetchDeveloperApps() },
                    loadDeveloperPayment = { fetchDeveloperPayment() },
                    onSubmitDeveloperPayment = { code -> submitDeveloperPayment(code) },
                    loadOwnerDeveloperPayments = { fetchOwnerDeveloperPayments() },
                    loadOwnerDeveloperRequests = { fetchOwnerDeveloperRequests() },
                    onReviewDeveloperRequest = { id, approved, note -> reviewDeveloperRequest(id, approved, note) },
                    loadDeveloperRequestStatus = { fetchDeveloperRequestStatus() },
                    onSubmitDeveloperRequest = { note -> submitDeveloperRequest(note) },
                    onReviewOwnerDeveloperPayment = { id, approved, note -> reviewOwnerDeveloperPayment(id, approved, note) },
                    onUploadDeveloperPackage = { uri, name, description, category, version, packageName, updateId -> uploadDeveloperPackage(uri, name, description, category, version, packageName, updateId) },
                    onReplyOwnerMessage = { id, reply -> replyOwnerMessage(id, reply) },
                    onReviewOwnerApp = { id, approve -> reviewOwnerApp(id, approve) },
                    onSaveOwnerAd = { id, title, type, content, asset, target, placement, days, enabled -> saveOwnerAd(id, title, type, content, asset, target, placement, days, enabled) },
                    onDeleteOwnerAd = { id -> deleteOwnerAd(id) },
                    onReorderOwnerAds = { ids -> reorderOwnerAds(ids) },
                    onAuthenticate = { email, password, displayName, create, developer -> authenticate(email, password, displayName, create, developer) },
                    onLogout = { logout() },
                    onDownload = { path, packageName -> enqueueVerifiedDownload(path, packageName) },
                    onOpenInstalledApp = { packageName -> openInstalledApp(packageName) },
                    onUninstallInstalledApp = { packageName -> requestUninstall(packageName) },
                    onOpenLegacy = { startActivity(android.content.Intent(this, NativeStoreActivity::class.java)) },
                    onOpenPrayer = { startActivity(Intent(this, NativePrayerActivity::class.java)) },
                    onOpenOfficialSource = { url -> openOfficialSource(url) }
                )
            }
        }
        lifecycleScope.launch { authUser = fetchSession() }
    }

    private fun isPrivateStoreApk(file: File): Boolean {
        return try {
            val storeDirectory = File(filesDir, "store-apks").canonicalFile
            val candidate = file.canonicalFile
            candidate.isFile &&
                candidate.name.endsWith(".apk", ignoreCase = true) &&
                candidate.parentFile == storeDirectory
        } catch (_: IOException) {
            false
        }
    }

    override fun onResume() {
        super.onResume()
        recoverCompletedInstallDownloads()
        cloudRefreshVersion += 1
        lifecycleScope.launch { refreshCloudAppearance() }
        val preferences = getSharedPreferences("dahab_native", MODE_PRIVATE)
        val pendingPath = preferences.getString("pending_install_file", null)
        val pending = pendingInstallFile ?: pendingPath?.let { File(it) }
        if (pending != null && (Build.VERSION.SDK_INT < 26 || packageManager.canRequestPackageInstalls())) {
            pendingInstallFile = null
            if (isPrivateStoreApk(pending)) {
                launchVerifiedInstaller(pending)
            } else {
                preferences.edit().remove("pending_install_file").apply()
                android.widget.Toast.makeText(this, "ملف التثبيت المحفوظ لم يعد متاحاً؛ أعد تنزيل التطبيق.", android.widget.Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun copyAndVerifyDownloadedApk(manager: DownloadManager, downloadId: Long, expectedPackageName: String): File {
        if (!expectedPackageName.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+$"))) {
            throw IOException("اسم حزمة التطبيق غير صالح")
        }
        var expectedBytes = -1L
        val cursor = manager.query(DownloadManager.Query().setFilterById(downloadId))
        val successful = cursor?.use {
            if (!it.moveToFirst()) {
                false
            } else {
                val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                val sizeColumn = it.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)
                if (sizeColumn >= 0) expectedBytes = it.getLong(sizeColumn)
                status == DownloadManager.STATUS_SUCCESSFUL
            }
        } ?: false
        if (!successful) throw IOException("لم يكتمل تنزيل التطبيق")
        val directory = File(filesDir, "store-apks")
        if (!directory.exists() && !directory.mkdirs()) throw IOException("تعذر تجهيز مجلد التثبيت")
        val target = File(directory, "download-$downloadId.apk")
        try {
            manager.openDownloadedFile(downloadId).use { descriptor ->
                FileInputStream(descriptor.fileDescriptor).use { input ->
                    FileOutputStream(target).use { output ->
                        val buffer = ByteArray(65536)
                        var total = 0L
                        while (true) {
                            val count = input.read(buffer)
                            if (count < 0) break
                            total += count
                            if (total > 100L * 1024L * 1024L) throw IOException("حجم ملف التطبيق يتجاوز الحد المسموح")
                            output.write(buffer, 0, count)
                        }
                        if (total <= 0) throw IOException("ملف التطبيق فارغ")
                        if (expectedBytes > 0L && total != expectedBytes) {
                            throw IOException("حجم الملف المحفوظ لا يطابق الحجم المعلن؛ أُوقف التثبيت")
                        }
                        output.fd.sync()
                    }
                }
            }
            val archiveFlags = if (Build.VERSION.SDK_INT >= 28) {
                android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                @Suppress("DEPRECATION")
                android.content.pm.PackageManager.GET_SIGNATURES
            }
            val archive = packageManager.getPackageArchiveInfo(target.absolutePath, archiveFlags)
                ?: throw IOException("ملف APK غير صالح أو غير قابل للقراءة")
            if (archive.packageName != expectedPackageName) throw IOException("اسم الحزمة داخل الملف لا يطابق التطبيق المطلوب")
            val hasSigningCertificate = if (Build.VERSION.SDK_INT >= 28) {
                archive.signingInfo?.apkContentsSigners?.isNotEmpty() == true
            } else {
                @Suppress("DEPRECATION")
                archive.signatures?.isNotEmpty() == true
            }
            if (!hasSigningCertificate) throw IOException("ملف التطبيق لا يحتوي على توقيع رقمي صالح؛ أُوقف التثبيت")
            return target
        } catch (error: Exception) {
            target.delete()
            throw error
        }
    }

    private fun installVerifiedApk(file: File) {
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            val saved = getSharedPreferences("dahab_native", MODE_PRIVATE).edit()
                .putString("pending_install_file", file.absolutePath)
                .commit()
            if (!saved) {
                android.widget.Toast.makeText(this, "تعذر حفظ خطوة التثبيت بأمان؛ أعد المحاولة.", android.widget.Toast.LENGTH_LONG).show()
                return
            }
            pendingInstallFile = file
            startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
            android.widget.Toast.makeText(this, "فعّل السماح بالتثبيت من دهب بلاي، وسيُستكمل التثبيت عند عودتك.", android.widget.Toast.LENGTH_LONG).show()
            return
        }
        launchVerifiedInstaller(file)
    }

    private fun launchVerifiedInstaller(file: File) {
        try {
            if (!isPrivateStoreApk(file)) {
                throw IOException("ملف التثبيت خارج مجلد دهب بلاي الآمن")
            }
            val uri = FileProvider.getUriForFile(this, "$packageName.files", file)
            val installIntent = Intent(Intent.ACTION_INSTALL_PACKAGE).apply {
                data = uri
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(installIntent)
            getSharedPreferences("dahab_native", MODE_PRIVATE).edit()
                .remove("pending_install_file")
                .apply()
        } catch (_: Exception) {
            getSharedPreferences("dahab_native", MODE_PRIVATE).edit()
                .remove("pending_install_file")
                .apply()
            file.delete()
            android.widget.Toast.makeText(this, "تعذر فتح مثبت أندرويد لهذا الملف؛ أُزيل الملف المؤقت.", android.widget.Toast.LENGTH_LONG).show()
        }
    }

    private suspend fun apiRequest(path: String, method: String = "GET", payload: JSONObject? = null): JSONObject = withContext(Dispatchers.IO) {
        val connection = (URL(baseUrl + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            useCaches = false
            connectTimeout = 15000
            readTimeout = 20000
            setRequestProperty("Accept", "application/json")
            if (sessionCookie.isNotBlank()) setRequestProperty("Cookie", sessionCookie)
            setRequestProperty("Origin", baseUrl.trimEnd('/'))
            if (payload != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            }
        }
        try {
            connection.getHeaderField("Set-Cookie")?.let { cookie ->
                if (cookie.contains("=")) {
                    sessionCookie = cookie.substringBefore(";")
                    getSharedPreferences("dahab_native", MODE_PRIVATE).edit().putString("session", sessionCookie).apply()
                }
            }
            val status = connection.responseCode
            val stream = if (status >= 400) connection.errorStream else connection.inputStream
            val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: "{}"
            val result = JSONObject(body)
            if (status >= 400) throw IllegalStateException(result.optString("message", "تعذر إتمام الطلب."))
            result
        } finally {
            connection.disconnect()
        }
    }

    private suspend fun refreshCloudAppearance() {
        try {
            val root = apiRequest("api/public/config")
            val config = root.optJSONObject("config") ?: return
            val appearance = config.optJSONObject("appearance")
            if (appearance != null) {
                cloudDarkThemeState.value = appearance.optString("theme", "dark").equals("dark", ignoreCase = true)
                emeraldColorState.value = parseCloudColor(appearance.optString("primaryColor", null), Color(0xFF073D32))
                goldColorState.value = parseCloudColor(appearance.optString("accentColor", null), Color(0xFFD6AD55))
                ivoryColorState.value = parseCloudColor(appearance.optString("backgroundColor", null), Color(0xFFF5F4EF))
                surfaceColorState.value = parseCloudColor(appearance.optString("surfaceColor", null), Color.White)
                inkColorState.value = parseCloudColor(appearance.optString("textColor", null), Color(0xFF17231F))
            }
            val personalDarkTheme = getSharedPreferences("dahab_native", MODE_PRIVATE).getBoolean("personal_dark_theme", true)
            cloudDarkThemeState.value = personalDarkTheme
            emeraldColorState.value = Color(0xFF090909)
            ivoryColorState.value = if (personalDarkTheme) Color(0xFF090909) else Color(0xFFF7F5EF)
            surfaceColorState.value = if (personalDarkTheme) Color(0xFF171717) else Color.White
            inkColorState.value = if (personalDarkTheme) Color(0xFFF5F5F5) else Color(0xFF17231F)
            config.optJSONObject("advertising")?.let { advertising ->
                adTextColorState.value = parseCloudColor(advertising.optString("textColor", null), Color.White)
                adBackgroundColorState.value = parseCloudColor(advertising.optString("backgroundColor", null), Color(0xFF073D32))
                adHighlightColorState.value = parseCloudColor(advertising.optString("highlightColor", null), Color(0xFFD6AD55))
            }
            config.optJSONObject("navigation")?.let { navigation ->
                val values = navigation.optJSONArray("categories") ?: JSONArray().apply { listOf("تواصل", "ألعاب", "أدوات", "تعليم", "تعديل", "ترفيه", "كتب", "تسوق", "خدمات", "سفر", "رياضة").forEach(::put) }
                if (values != null) {
                    val labels = mapOf(
                        "home" to "رئيسية", "apps" to "تطبيقات", "games" to "ألعاب",
                        "communication" to "تواصل", "education" to "تعليم", "books" to "كتب",
                        "blogs" to "مدونات", "tools" to "أدوات"
                    )
                    val allowedCategories = setOf("تطبيقات", "تواصل", "ألعاب", "أدوات", "تعليم", "تعديل", "ترفيه", "كتب", "تسوق", "خدمات", "سفر", "رياضة")
                    val configured = buildList {
                        for (i in 0 until values.length()) {
                            val raw = values.optString(i).trim()
                            val label = labels[raw.lowercase()] ?: raw
                            if (label in allowedCategories && label !in this) add(label)
                        }
                    }
                    cloudStoreSections = (listOf("رئيسية", "تطبيقات", "ألعاب", "كتب") + configured.filterNot { it in setOf("رئيسية", "تطبيقات", "ألعاب", "كتب") }).distinct().take(14)
                }
            }
            config.optJSONObject("home")?.optJSONArray("modules")?.let { values ->
                val allowed = setOf("text", "image_slider", "video", "gif", "bottom_banner")
                cloudHomeModules = buildSet {
                    for (i in 0 until values.length()) {
                        val module = values.optString(i).trim().lowercase()
                        if (module in allowed) add(module)
                    }
                }
                cloudRefreshVersion += 1
            }
        } catch (_: Exception) {
            // Keep the last known appearance when the network is unavailable.
        }
    }

    private suspend fun fetchSession(): AuthUser? {
        return try {
            val user = apiRequest("api/auth/session").optJSONObject("user") ?: return null
            if (user.isNull("uid")) null else AuthUser(
                user.optString("uid"),
                user.optString("display_name", "حسابي"),
                user.optString("role", "user")
            )
        } catch (_: Exception) {
            null
        }
    }

    private suspend fun authenticate(email: String, password: String, displayName: String, create: Boolean, developer: Boolean): String? {
        return try {
            val payload = JSONObject().put("email", email.trim()).put("password", password)
            if (create) payload.put("display_name", displayName.trim())
            val result = apiRequest(if (create) "api/auth/register" else "api/auth/login", "POST", payload)
            val user = result.optJSONObject("user") ?: return "لم يرجع الخادم بيانات الحساب."
            authUser = AuthUser(user.optString("uid"), user.optString("display_name", "حسابي"), user.optString("role", "user"))
            null
        } catch (e: Exception) { e.message ?: "تعذر تسجيل الدخول." }
    }

    private suspend fun logout(): String? {
        var serverError: String? = null
        try {
            apiRequest("api/auth/logout", "POST", JSONObject())
        } catch (e: Exception) {
            serverError = e.message ?: "تعذر إبطال الجلسة على الخادم."
        }
        sessionCookie = ""
        getSharedPreferences("dahab_native", MODE_PRIVATE).edit().remove("session").apply()
        authUser = null
        return if (serverError == null) null
        else "تم تسجيل الخروج من هذا الجهاز، لكن تعذر إبطال الجلسة على الخادم. أعد المحاولة عند توفر الاتصال."
    }

    private suspend fun fetchDeveloperApps(): List<DeveloperApp> = try {
        val array = apiRequest("api/developer/apps").optJSONArray("apps") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val app = array.optJSONObject(i) ?: continue
                add(DeveloperApp(app.optString("id"), app.optString("name"), app.optString("version"), app.optString("status")))
            }
        }
    } catch (_: Exception) { emptyList() }


    private suspend fun fetchDeveloperPayment(): DeveloperPaymentInfo = try {
        val root = apiRequest("api/developer/payment-info")
        val payment = root.optJSONObject("payment") ?: JSONObject()
        val subscription = root.optJSONObject("subscription")
        val latest = root.optJSONObject("latest_request")
        DeveloperPaymentInfo(payment.optString("account_identifier"), payment.optInt("amount_usd", 15),
            subscription != null, latest?.optString("status").orEmpty(),
            latest?.optString("transaction_code").orEmpty(), latest?.optString("review_note").orEmpty())
    } catch (e: Exception) { DeveloperPaymentInfo("", 15, false, "error", "", e.message ?: "تعذر تحميل بيانات الدفع.") }

    private suspend fun submitDeveloperPayment(code: String): String? = try {
        apiRequest("api/developer/payment-request", "POST", JSONObject().put("transaction_code", code.trim()))
            .optString("message", "تم إرسال طلب الدفع للمراجعة.")
    } catch (e: Exception) { e.message ?: "تعذر إرسال طلب الدفع." }

    private suspend fun fetchDeveloperRequestStatus(): DeveloperRequestStatus = try {
        val root = apiRequest("api/developer/request-status")
        DeveloperRequestStatus(root.optString("status", "none"), root.optString("review_note"), root.optString("created_at"))
    } catch (e: Exception) { DeveloperRequestStatus("error", e.message ?: "تعذر تحميل حالة الطلب.", "") }

    private suspend fun submitDeveloperRequest(note: String): String? = try {
        apiRequest("api/developer/request", "POST", JSONObject().put("note", note.trim())).optString("message", "تم إرسال الطلب.")
    } catch (e: Exception) { e.message ?: "تعذر إرسال الطلب." }

    private suspend fun fetchOwnerDeveloperRequests(): List<DeveloperRequest> = try {
        val array = apiRequest("api/owner/developer-requests").optJSONArray("requests") ?: JSONArray()
        buildList { for (i in 0 until array.length()) { val item = array.optJSONObject(i) ?: continue; add(DeveloperRequest(item.optString("id"), item.optString("uid"), item.optString("display_name"), item.optString("email"), item.optString("note"), item.optString("status"), item.optString("created_at"))) } }
    } catch (_: Exception) { emptyList() }

    private suspend fun reviewDeveloperRequest(id: String, approved: Boolean, note: String): String? = try {
        apiRequest("api/owner/developer-requests/$id/review", "POST", JSONObject().put("status", if (approved) "approved" else "rejected").put("note", note)).optString("message", "تمت مراجعة الطلب.")
    } catch (e: Exception) { e.message ?: "تعذرت مراجعة الطلب." }

    private suspend fun fetchOwnerDeveloperPayments(): List<OwnerDeveloperPayment> = try {
        val array = apiRequest("api/owner/developer-payments").optJSONArray("requests") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val item = array.optJSONObject(i) ?: continue
                add(OwnerDeveloperPayment(item.optString("id"), item.optString("uid"), item.optString("display_name"),
                    item.optString("email"), item.optInt("amount_usd", 15), item.optString("transaction_code"),
                    item.optString("status"), item.optString("submitted_at")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun reviewOwnerDeveloperPayment(id: String, approved: Boolean, note: String): String? = try {
        apiRequest("api/owner/developer-payments/" + id + "/review", "POST",
            JSONObject().put("status", if (approved) "approved" else "rejected").put("note", note.trim()))
            .optString("message", if (approved) "تم تفعيل باقة المطوّر." else "تم رفض طلب الدفع.")
    } catch (e: Exception) { e.message ?: "تعذرت مراجعة طلب الدفع." }

    private suspend fun uploadDeveloperPackage(
        uri: Uri, name: String, description: String, category: String, version: String, packageName: String, updateAppId: String
    ): String? = withContext(Dispatchers.IO) {
        try {
            val resolver = contentResolver
            val signature = resolver.openInputStream(uri)?.use { input ->
                val header = ByteArray(4)
                if (input.read(header) != 4) return@withContext "ملف APK غير صالح."
                header
            } ?: return@withContext "تعذر قراءة ملف APK."
            if (signature[0] != 0x50.toByte() || signature[1] != 0x4b.toByte() || signature[2] != 0x03.toByte() || signature[3] != 0x04.toByte()) {
                return@withContext "الملف المحدد ليس APK صالحاً."
            }
            val boundary = "DahabPlay" + System.currentTimeMillis().toString()
            val target = if (updateAppId.isBlank()) "api/developer/apps" else "api/developer/apps/$updateAppId/updates"
            val connection = (URL(baseUrl + target).openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 30000
                readTimeout = 120000
                doOutput = true
                setChunkedStreamingMode(64 * 1024)
                setRequestProperty("Cookie", sessionCookie)
                setRequestProperty("Origin", "https://dahab-play.zozosa03.workers.dev")
                setRequestProperty("Content-Type", "multipart/form-data; boundary=$boundary")
            }
            val fields = if (updateAppId.isBlank()) mapOf(
                "name" to name, "description" to description, "category" to category, "version" to version, "package_name" to packageName
            ) else mapOf("version" to version)
            connection.outputStream.use { output ->
                fields.forEach { (key, value) ->
                    output.write("--$boundary\r\n".toByteArray())
                    output.write("Content-Disposition: form-data; name=\"$key\"\r\n\r\n".toByteArray())
                    output.write(value.toByteArray(Charsets.UTF_8))
                    output.write("\r\n".toByteArray())
                }
                output.write("--$boundary\r\n".toByteArray())
                output.write("Content-Disposition: form-data; name=\"apk\"; filename=\"upload.apk\"\r\n".toByteArray())
                output.write("Content-Type: application/vnd.android.package-archive\r\n\r\n".toByteArray())
                val input = resolver.openInputStream(uri) ?: return@withContext "تعذر قراءة ملف APK."
                input.use { stream ->
                    val buffer = ByteArray(64 * 1024)
                    var total = 0L
                    while (true) {
                        val count = stream.read(buffer)
                        if (count < 0) break
                        total += count
                        if (total > 100L * 1024L * 1024L) return@withContext "حجم ملف APK يتجاوز 100 ميغابايت."
                        output.write(buffer, 0, count)
                    }
                    if (total < 4L) return@withContext "ملف APK فارغ أو غير صالح."
                }
                output.write("\r\n--$boundary--\r\n".toByteArray())
            }
            val status = connection.responseCode
            val stream = if (status >= 400) connection.errorStream else connection.inputStream
            val result = JSONObject(stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: "{}")
            connection.disconnect()
            if (status >= 400) result.optString("message", "فشل رفع التطبيق.") else result.optString("message", "تم إرسال التطبيق للمراجعة.")
        } catch (e: Exception) { e.message ?: "تعذر رفع ملف APK." }
    }

    private suspend fun fetchOwnerAdRequests(): List<OwnerAdRequest> = try {
        val array = apiRequest("api/owner/ads?status=all").optJSONArray("inquiries") ?: JSONArray()
        buildList {
            for (itemIndex in 0 until array.length()) {
                val item = array.optJSONObject(itemIndex) ?: continue
                add(OwnerAdRequest(item.optString("id"), item.optString("advertiser"), item.optString("contact"), item.optString("title"), item.optString("description"), item.optString("target_url"), item.optString("ad_type"), item.optString("status"), item.optLong("quoted_amount_minor",0L), item.optString("currency","SYP"), item.optInt("duration_days",0), item.optString("placement","home_banner"), item.optString("payment_reference"), item.optString("payment_status"), item.optString("published_ad_id"), item.optInt("published_ad_enabled",0) == 1))
            }
        }
    } catch (_: Exception) { emptyList() }


    private suspend fun reviewOwnerAdQuote(id: String, amount: String, days: String, placement: String): String? = try {
        val value = amount.trim().toLongOrNull() ?: return "أدخل سعراً صحيحاً بالليرة السورية."
        val duration = days.trim().toIntOrNull() ?: return "أدخل مدة صحيحة بالأيام."
        if (value < 1 || duration !in 1..365) return "السعر يجب أن يكون موجباً والمدة من يوم إلى 365 يوماً."
        apiRequest("api/owner/ads/" + id + "/review", "POST", JSONObject().put("status","approved").put("amount_minor",value).put("duration_days",duration).put("placement",placement))
        null
    } catch (e: Exception) { e.message ?: "تعذر تسعير طلب الإعلان." }

    private suspend fun reviewOwnerAdPayment(id: String, verified: Boolean): String? = try {
        apiRequest("api/owner/ads/" + id + "/payment", "POST", JSONObject().put("status", if (verified) "verified" else "rejected"))
        null
    } catch (e: Exception) { e.message ?: "تعذرت مراجعة إثبات الدفع." }

    private suspend fun publishOwnerAdCampaign(id: String): String? = try {
        apiRequest("api/owner/ads/" + id + "/publish", "POST", JSONObject())
        null
    } catch (e: Exception) { e.message ?: "تعذر نشر الحملة الإعلانية." }

    private suspend fun setOwnerAdCampaignStatus(id: String, enabled: Boolean): String? = try {
        apiRequest("api/owner/ads/" + id + "/status", "POST", JSONObject().put("enabled", enabled))
        null
    } catch (e: Exception) { e.message ?: "تعذر تغيير حالة الإعلان." }

    private suspend fun reviewOwnerAdRequest(id: String, approve: Boolean): String? = try {
        apiRequest("api/owner/ads/" + id + "/review", "POST", JSONObject().put("status", if (approve) "approved" else "rejected"))
        null
    } catch (e: Exception) { e.message ?: "تعذرت مراجعة طلب الإعلان." }

    private suspend fun fetchOwnerAppPointRewards(): List<OwnerAppPointReward> = try {
        val array = apiRequest("api/owner/app-point-rewards").optJSONArray("apps") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val item = array.optJSONObject(i) ?: continue
                add(OwnerAppPointReward(item.optString("app_id"), item.optString("name"), item.optString("category"), item.optString("version"), item.optInt("points", 0).toString(), item.optInt("enabled", 0) == 1))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun saveOwnerAppPointReward(appId: String, points: String, enabled: Boolean): String? {
        val amount = points.toIntOrNull() ?: return "أدخل عدداً صحيحاً للنقاط."
        if (amount < 1 || amount > 1000000) return "عدد النقاط يجب أن يكون بين 1 و1,000,000."
        return try {
            apiRequest("api/owner/app-point-rewards", "POST", JSONObject().put("app_id", appId).put("points", amount).put("enabled", enabled))
                .optString("message", "تم حفظ إعداد نقاط التطبيق.")
        } catch (e: Exception) { e.message ?: "تعذر حفظ إعداد النقاط." }
    }

    private suspend fun fetchOwnerRewardLevels(): RewardLevels = try {
        val levels = apiRequest("api/owner/reward-levels").optJSONObject("levels") ?: JSONObject()
        RewardLevels(
            levels.optInt("bronze_points", 0).toString(),
            levels.optInt("silver_points", 100).toString(),
            levels.optInt("gold_points", 500).toString(),
            levels.optInt("platinum_points", 1000).toString()
        )
    } catch (_: Exception) { RewardLevels("0", "100", "500", "1000") }

    private suspend fun saveOwnerRewardLevels(levels: RewardLevels): String? {
        val values = listOf(levels.bronze, levels.silver, levels.gold, levels.platinum).map { it.toLongOrNull() }
        if (values.any { it == null || it < 0 || it > 100000000L }) return "أدخل أرقاماً صحيحة من 0 إلى 100000000."
        val nums = values.filterNotNull()
        if (!(nums[0] <= nums[1] && nums[1] <= nums[2] && nums[2] <= nums[3])) return "رتّب حدود المستويات تصاعدياً: برونزي، فضي، ذهبي، بلاتيني."
        return try {
            apiRequest("api/owner/reward-levels", "POST", JSONObject()
                .put("bronze_points", nums[0]).put("silver_points", nums[1])
                .put("gold_points", nums[2]).put("platinum_points", nums[3]))
                .optString("message", "تم حفظ مستويات النقاط.")
        } catch (e: Exception) { e.message ?: "تعذر حفظ مستويات النقاط." }
    }

    private suspend fun fetchOwnerAutomation(): OwnerAutomation = try {
        val root = apiRequest("api/owner/automation")
        val settings = root.optJSONObject("settings") ?: JSONObject()
        val metrics = root.optJSONObject("metrics") ?: JSONObject()
        OwnerAutomation(
            settings.optInt("enabled") == 1,
            settings.optInt("batch_size", 5),
            settings.optString("last_run_at"),
            settings.optString("last_status"),
            settings.optString("last_summary"),
            metrics.optInt("total_runs"),
            metrics.optInt("imported_total"),
            metrics.optInt("skipped_total"),
            metrics.optInt("failed_total")
        )
    } catch (_: Exception) { OwnerAutomation(false, 5, "", "", "", 0, 0, 0, 0) }

    private suspend fun setOwnerAutomation(enabled: Boolean): String? = try {
        apiRequest("api/owner/automation", "POST", JSONObject().put("action", "toggle").put("enabled", enabled)).optString("message", "تم تحديث إعداد السحب التلقائي.")
    } catch (e: Exception) { e.message ?: "تعذر تحديث إعداد السحب التلقائي." }

    private suspend fun uploadOwnerPackage(
        uri: Uri, name: String, description: String, category: String, version: String, packageName: String
    ): String? = withContext(Dispatchers.IO) {
        var connection: HttpURLConnection? = null
        try {
            if (name.trim().length < 2 || version.isBlank() || packageName.isBlank()) return@withContext "أدخل اسم التطبيق والإصدار واسم الحزمة."
            val resolver = contentResolver
            val header = resolver.openInputStream(uri)?.use { input ->
                val bytes = ByteArray(4)
                if (input.read(bytes) != 4) return@withContext "ملف APK غير صالح."
                bytes
            } ?: return@withContext "تعذر قراءة ملف APK."
            if (header[0] != 0x50.toByte() || header[1] != 0x4b.toByte() || header[2] != 0x03.toByte() || header[3] != 0x04.toByte()) {
                return@withContext "الملف المحدد ليس APK صالحاً."
            }
            val boundary = "DahabOwner" + System.currentTimeMillis().toString()
            val conn = (URL(baseUrl + "api/owner/apps").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 30000
                readTimeout = 120000
                doOutput = true
                setChunkedStreamingMode(64 * 1024)
                setRequestProperty("Cookie", sessionCookie)
                setRequestProperty("Origin", baseUrl.trimEnd('/'))
                setRequestProperty("Content-Type", "multipart/form-data; boundary=$boundary")
            }
            connection = conn
            conn.outputStream.use { output ->
                val fields = mapOf("name" to name.trim(), "description" to description.trim(), "category" to category.trim(), "version" to version.trim(), "package_name" to packageName.trim())
                fields.forEach { (key, value) ->
                    output.write("--$boundary\r\n".toByteArray())
                    output.write("Content-Disposition: form-data; name=\"$key\"\r\n\r\n".toByteArray())
                    output.write(value.toByteArray(Charsets.UTF_8))
                    output.write("\r\n".toByteArray())
                }
                output.write("--$boundary\r\n".toByteArray())
                output.write("Content-Disposition: form-data; name=\"apk\"; filename=\"owner-upload.apk\"\r\n".toByteArray())
                output.write("Content-Type: application/vnd.android.package-archive\r\n\r\n".toByteArray())
                val input = resolver.openInputStream(uri) ?: return@withContext "تعذر قراءة ملف APK."
                input.use { stream ->
                    val buffer = ByteArray(64 * 1024)
                    var total = 0L
                    while (true) {
                        val count = stream.read(buffer)
                        if (count < 0) break
                        total += count
                        if (total > 100L * 1024L * 1024L) return@withContext "حجم ملف APK يتجاوز 100 ميغابايت."
                        output.write(buffer, 0, count)
                    }
                    if (total < 4L) return@withContext "ملف APK فارغ أو غير صالح."
                }
                output.write("\r\n--$boundary--\r\n".toByteArray())
            }
            val status = conn.responseCode
            val stream = if (status >= 400) conn.errorStream else conn.inputStream
            val result = JSONObject(stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: "{}")
            if (status >= 400) result.optString("message", "فشل رفع التطبيق.") else result.optString("message", "تم رفع التطبيق ونشره.")
        } catch (e: Exception) { e.message ?: "تعذر رفع ملف APK." }
        finally { connection?.disconnect() }
    }

    private suspend fun fetchOwner2113Catalog(): Owner2113Catalog = try {
        val root = apiRequest("api/owner/apps/2113-catalog")
        val array = root.optJSONArray("apps") ?: JSONArray()
        val entries = buildList {
            for (i in 0 until array.length()) {
                val item = array.optJSONObject(i) ?: continue
                add(Owner2113App(
                    item.optString("name"), item.optString("package_name"), item.optString("version"),
                    item.optString("license"), item.optString("category"), item.optLong("size"),
                    item.optString("source"), item.optString("signed_by")
                ))
            }
        }
        Owner2113Catalog(entries, root.optInt("count"), root.optInt("imported_count"), root.optInt("target_count", 150), "")
    } catch (e: Exception) {
        Owner2113Catalog(emptyList(), 0, 0, 150, e.message ?: "تعذر تحميل كتالوج 2113.")
    }

    private suspend fun importOwner2113App(packageName: String): String? = try {
        apiRequest("api/owner/apps/import-2113", "POST", JSONObject().put("package_name", packageName))
            .optString("message", "تم استيراد التطبيق.")
    } catch (e: Exception) { e.message ?: "تعذر استيراد التطبيق." }

    private suspend fun fetchOwnerSessions(): List<OwnerSession> = try {
        val array = apiRequest("api/owner/security").optJSONArray("sessions") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val session = array.optJSONObject(i) ?: continue
                add(OwnerSession(session.optString("id"), session.optString("created_at"), session.optString("expires_at"), session.optInt("is_current") == 1))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun revokeOtherOwnerSessions(): String? = try {
        apiRequest("api/owner/security/sessions/revoke-others", "POST", JSONObject()).optString("message", "تم إنهاء الجلسات الأخرى.")
    } catch (e: Exception) { e.message ?: "تعذر إنهاء الجلسات الأخرى." }

    private suspend fun fetchOwnerUsers(): List<OwnerUser> = try {
        val array = apiRequest("api/owner/users").optJSONArray("users") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val u = array.optJSONObject(i) ?: continue
                add(OwnerUser(u.optString("uid"), u.optString("display_name"), u.optString("email"), u.optString("role"), u.optString("status")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun setOwnerUserStatus(uid: String, active: Boolean): String? = try {
        apiRequest("api/owner/users/" + uid + "/status", "POST", JSONObject().put("status", if (active) "active" else "suspended"))
        null
    } catch (e: Exception) { e.message ?: "تعذر تحديث حالة الحساب." }

    private suspend fun fetchOwnerMessages(): List<SupportMessage> = try {
        val array = apiRequest("api/owner/messages?status=all").optJSONArray("messages") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val m = array.optJSONObject(i) ?: continue
                add(SupportMessage(m.optString("id"), m.optString("sender_name"), m.optString("sender_email"), m.optString("kind"), m.optString("subject"), m.optString("message"), m.optString("status"), m.optString("reply_text"), m.optString("created_at")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun submitSupportMessage(name: String, email: String, kind: String, subject: String, message: String): String? = try {
        val payload = JSONObject()
            .put("name", name.trim())
            .put("email", email.trim())
            .put("kind", kind)
            .put("subject", subject.trim())
            .put("message", message.trim())
        apiRequest("api/contact/messages", "POST", payload).optString("message", "وصلت رسالتك للإدارة.")
    } catch (e: Exception) { e.message ?: "تعذر إرسال الرسالة." }

    private suspend fun fetchAccountMessages(): List<SupportMessage> = try {
        val array = apiRequest("api/account/messages").optJSONArray("messages") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val m = array.optJSONObject(i) ?: continue
                add(SupportMessage(m.optString("id"), "", "", m.optString("kind"), m.optString("subject"), m.optString("message"), m.optString("status"), m.optString("reply_text"), m.optString("created_at")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun replyOwnerMessage(id: String, reply: String): String? = try {
        apiRequest("api/owner/messages/" + id + "/reply", "POST", JSONObject().put("reply", reply))
        null
    } catch (e: Exception) { e.message ?: "تعذر إرسال الرد." }

    private suspend fun fetchOwnerPendingUpdates(): List<OwnerPendingUpdate> = try {
        val array = apiRequest("api/owner/updates?status=pending_review").optJSONArray("updates") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val item = array.optJSONObject(i) ?: continue
                add(OwnerPendingUpdate(item.optString("id"), item.optString("app_id"), item.optString("app_name"), item.optString("version"), item.optString("current_version")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun reviewOwnerUpdate(id: String, approve: Boolean): String? = try {
        apiRequest("api/owner/updates/" + id + "/review", "POST", JSONObject().put("status", if (approve) "approved" else "rejected"))
        null
    } catch (e: Exception) { e.message ?: "تعذرت مراجعة التحديث." }

    private suspend fun fetchOwnerPendingApps(): List<OwnerPendingApp> = try {
        val array = apiRequest("api/owner/apps?status=pending_review").optJSONArray("apps") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val app = array.optJSONObject(i) ?: continue
                add(OwnerPendingApp(app.optString("id"), app.optString("name"), app.optString("description"), app.optString("version"), app.optString("category")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun fetchOwnerAllApps(): List<OwnerPendingApp> = try {
        val array = apiRequest("api/owner/apps?status=all").optJSONArray("apps") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val app = array.optJSONObject(i) ?: continue
                add(OwnerPendingApp(app.optString("id"), app.optString("name"), app.optString("description"), app.optString("version"), app.optString("category")))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun deleteOwnerApp(id: String): String? = try {
        val result = apiRequest("api/owner/apps/" + id, "DELETE")
        if (result.optBoolean("storage_cleanup_pending")) {
            "CLEANUP_PENDING:" + result.optString("message", "تم حذف التطبيق، لكن تنظيف ملفه السحابي ما زال معلقاً.")
        } else null
    } catch (e: Exception) { e.message ?: "تعذر حذف التطبيق." }

    private suspend fun reviewOwnerApp(id: String, approve: Boolean): String? = try {
        val payload = JSONObject().put("status", if (approve) "approved" else "rejected")
        apiRequest("api/owner/apps/" + id + "/review", "POST", payload)
        null
    } catch (e: Exception) { e.message ?: "تعذرت مراجعة التطبيق." }

    private suspend fun fetchOwnerAds(): List<ManagedAd> = try {
        val array = apiRequest("api/owner/ads/manage").optJSONArray("ads") ?: JSONArray()
        buildList {
            for (i in 0 until array.length()) {
                val ad = array.optJSONObject(i) ?: continue
                add(ManagedAd(ad.optString("id"), ad.optString("title"), ad.optString("html_code"), ad.optInt("enabled") == 1, ad.optString("content_type","html"), ad.optString("placement","home_banner"), ad.optString("text_content"), ad.optString("image_url"), ad.optString("target_url"), ad.optInt("duration_days",7), ad.optInt("sort_order",1000000)))
            }
        }
    } catch (_: Exception) { emptyList() }

    private suspend fun saveOwnerAd(id: String, title: String, type: String, content: String, asset: String, target: String, placement: String, days: String, enabled: Boolean): String? = try {
        val payload = JSONObject().put("title", title).put("content_type", type).put("text_content", content).put("asset_url", asset).put("target_url", target).put("placement", placement).put("duration_days", days.toIntOrNull() ?: 0).put("enabled", enabled)
        if (type == "html") payload.put("html_code", content)
        if (id.isNotBlank()) payload.put("id", id)
        apiRequest("api/owner/ads/manage", "POST", payload)
        null
    } catch (e: Exception) { e.message ?: "تعذر حفظ الإعلان." }

    private suspend fun deleteOwnerAd(id: String): String? = try {
        apiRequest("api/owner/ads/manage/" + id, "DELETE")
        null
    } catch (e: Exception) { e.message ?: "تعذر حذف الإعلان." }

    private suspend fun reorderOwnerAds(ids: List<String>): String? = try {
        val ordered = JSONArray()
        ids.forEach { ordered.put(it) }
        apiRequest("api/owner/ads/manage/reorder", "POST", JSONObject().put("ids", ordered))
        null
    } catch (e: Exception) { e.message ?: "تعذر حفظ ترتيب الإعلانات." }

    private suspend fun fetchAccountSection(section: String): String = try {
        when (section) {
            "مكتبتي" -> {
                val data = apiRequest("api/account/library")
                val apps = data.optJSONArray("apps") ?: JSONArray()
                if (apps.length() == 0) "لم تحفظ أي تطبيق بعد."
                else (0 until apps.length()).joinToString("\n") { i ->
                    val app = apps.optJSONObject(i) ?: JSONObject()
                    "• ${app.optString("name", "تطبيق")}  |  ${app.optString("version", "")}"
                }
            }
            "النقاط" -> {
                val data = apiRequest("api/points")
                val history = data.optJSONArray("history") ?: JSONArray()
                val reasonLabels = mapOf(
                    "app_download_reward" to "مكافأة تنزيل تطبيق مكتمل",
                    "successful_app_download" to "تنزيل تطبيق مكتمل",
                    "reward_offer" to "مكافأة استبدال عرض",
                    "ad_view_reward" to "مكافأة مشاهدة إعلان مكتملة"
                )
                val entries = (0 until minOf(history.length(), 20)).mapNotNull { index ->
                    val item = history.optJSONObject(index) ?: return@mapNotNull null
                    val delta = item.optLong("delta", 0L)
                    val sign = if (delta > 0) "+" else ""
                    val reason = reasonLabels[item.optString("reason")] ?: "حركة نقاط"
                    val date = item.optString("created_at").takeIf { it.isNotBlank() }?.let { " · $it" } ?: ""
                    "$sign$delta نقطة — $reason$date"
                }
                val balance = data.optLong("balance", 0L)
                val nextLevel = data.optString("next_level").takeIf { it.isNotBlank() && it != "null" }
                val nextLevelPoints = data.optLong("next_level_points", -1L)
                val progress = if (nextLevel != null && nextLevelPoints >= 0L) "\nالمتبقي للوصول إلى $nextLevel: ${(nextLevelPoints - balance).coerceAtLeast(0L)} نقطة" else "\nوصلت إلى أعلى مستوى متاح."
                buildString {
                    append("رصيدك: $balance نقطة\n")
                    append("مستواك: ${data.optString("level", "برونزي")}")
                    append(progress)
                    append("\n\nسجل آخر الحركات:")
                    append(if (entries.isEmpty()) "\nلا توجد حركات نقاط بعد." else "\n" + entries.joinToString("\n"))
                }
            }
            "إدارة تطبيقاتي" -> {
                val data = apiRequest("api/developer/apps")
                val apps = data.optJSONArray("apps") ?: JSONArray()
                if (apps.length() == 0) "ما عندك تطبيقات مسجلة حالياً."
                else (0 until apps.length()).joinToString("\n\n") { i ->
                    val app = apps.optJSONObject(i) ?: JSONObject()
                    val status = when (app.optString("status")) {
                        "approved" -> "منشور"
                        "pending_review" -> "بانتظار المراجعة"
                        "rejected" -> "مرفوض"
                        "suspended" -> "موقوف"
                        else -> app.optString("status")
                    }
                    "• ${app.optString("name", "تطبيق")}\nالإصدار: ${app.optString("version", "—")}\nالحالة: $status"
                }
            }
            "لوحة المالك" -> {
                val overview = apiRequest("api/owner/overview").optJSONObject("stats") ?: JSONObject()
                val pending = apiRequest("api/owner/apps?status=pending_review").optJSONArray("apps") ?: JSONArray()
                "إحصائيات المتجر\nالتطبيقات: ${overview.optInt("apps", 0)}\nبانتظار المراجعة: ${overview.optInt("pending_apps", 0)}\nالتحديثات المعلقة: ${overview.optInt("pending_updates", 0)}\nالمستخدمون: ${overview.optInt("users", 0)}\n\nطلبات التطبيقات الجديدة: ${pending.length()}"
            }
            else -> "إعدادات الحساب"
        }
    } catch (e: Exception) { e.message ?: "تعذر تحميل بيانات الحساب." }

    private suspend fun fetchCatalog(category: String, query: String): List<StoreApp> = withContext(Dispatchers.IO) {
        val remoteApps = try {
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
                            downloadPath = if (item.isNull("download_url")) "" else item.optString("download_url", ""),
                            iconUrl = if (item.isNull("icon_url")) "" else item.optString("icon_url", "").let { if (it.startsWith("/")) baseUrl.trimEnd('/') + it else it },
                            packageName = item.optString("package_name", ""),
                            sourceUrl = item.optString("source_url", "")
                        ))
                    }
                }
            } finally {
                connection.disconnect()
            }
        } catch (_: Exception) {
            emptyList()
        }
        val bundledApps = runCatching {
            val array = JSONArray(assets.open("official-app-catalog.json").bufferedReader(Charsets.UTF_8).use { it.readText() })
            buildList {
                for (i in 0 until array.length()) {
                    val item = array.optJSONObject(i) ?: continue
                    val itemCategory = item.optString("category", "")
                    val itemName = item.optString("name", "")
                    val packageName = item.optString("package_name", "")
                    if (itemName.isBlank() || packageName.isBlank()) continue
                    if (category.isNotBlank() && category != "الكل" && itemCategory != category) continue
                    if (query.isNotBlank() && !listOf(itemName, item.optString("developer", ""), item.optString("description", ""), packageName).any { it.contains(query, ignoreCase = true) }) continue
                    add(StoreApp(
                        id = "builtin:$packageName",
                        name = itemName,
                        description = item.optString("description", ""),
                        category = itemCategory,
                        version = item.optString("version", ""),
                        downloads = item.optInt("downloads", 0),
                        downloadPath = "",
                        iconUrl = item.optString("icon_url", "").let { if (it.startsWith("/")) baseUrl.trimEnd('/') + it else it },
                        packageName = packageName,
                        sourceUrl = item.optString("source_url", "")
                    ))
                }
            }
        }.getOrDefault(emptyList())
        val merged = LinkedHashMap<String, StoreApp>()
        bundledApps.forEach { merged[it.packageName] = it }
        remoteApps.forEach { merged[if (it.packageName.isNotBlank()) it.packageName else it.id] = it }
        merged.values.toList()
    }

    override fun onDestroy() {
        runCatching { unregisterReceiver(installDownloadReceiver) }
        super.onDestroy()
    }

    private fun openOfficialSource(rawUrl: String) {
        val uri = runCatching { Uri.parse(rawUrl) }.getOrNull()
        val host = uri?.host?.lowercase()
        // Exact hosts only: do not trust arbitrary subdomains or the whole garena.com domain.
        val trustedHosts = setOf(
            "facebook.com", "www.facebook.com",
            "messenger.com", "www.messenger.com",
            "whatsapp.com", "www.whatsapp.com",
            "instagram.com", "www.instagram.com",
            "pubgmobile.com", "www.pubgmobile.com",
            "supercell.com", "www.supercell.com",
            "ff.garena.com"
        )
        val trusted = uri?.scheme.equals("https", ignoreCase = true) &&
            !host.isNullOrBlank() && host in trustedHosts &&
            uri.userInfo == null && (uri.port == -1 || uri.port == 443)
        if (!trusted) {
            android.widget.Toast.makeText(this, "رابط المصدر الرسمي غير موثوق؛ تم إيقاف فتحه.", android.widget.Toast.LENGTH_LONG).show()
            return
        }
        runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
            .onFailure {
                android.widget.Toast.makeText(this, "تعذر فتح رابط المصدر الرسمي.", android.widget.Toast.LENGTH_LONG).show()
            }
    }

    private fun openInstalledApp(packageName: String) {
        if (!packageName.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+$"))) return
        val launch = packageManager.getLaunchIntentForPackage(packageName) ?: return
        runCatching { startActivity(launch) }
    }

    private fun requestUninstall(packageName: String) {
        if (!packageName.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+$"))) return
        val intent = Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName"))
        runCatching { startActivity(intent) }
    }

    private fun enqueueVerifiedDownload(path: String, packageName: String) {
        fun notify(message: String) {
            android.widget.Toast.makeText(this, message, android.widget.Toast.LENGTH_LONG).show()
        }
        try {
            if (!packageName.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+$"))) {
                notify("اسم حزمة التطبيق غير صالح؛ لم يبدأ التنزيل.")
                return
            }
            if (!path.matches(Regex("^/api/apps/[0-9a-fA-F-]{36}/download$"))) {
                notify("رابط التنزيل غير صالح؛ لم يبدأ التنزيل.")
                return
            }
            val uri = Uri.parse(baseUrl + path)
            if (uri.scheme != "https" || uri.host != "dahab-play.zozosa03.workers.dev") {
                notify("مصدر التنزيل غير موثوق؛ تم إيقاف العملية.")
                return
            }
            val manager = getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
            if (manager == null) {
                notify("خدمة التنزيل غير متاحة على هذا الجهاز.")
                return
            }
            val request = DownloadManager.Request(uri)
                .setTitle("تنزيل من دهب بلاي")
                .setDescription("جارٍ تنزيل التطبيق: $packageName")
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(false)
                .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "dahabplay-" + System.currentTimeMillis() + ".apk")
            // Preserve the signed-in user session so completed downloads can earn configured points.
            if (sessionCookie.isNotBlank()) request.addRequestHeader("Cookie", sessionCookie)
            val downloadId = manager.enqueue(request)
            val persisted = getSharedPreferences("dahab_native", MODE_PRIVATE).edit()
                .putString("pending_install_$downloadId", packageName)
                .commit()
            if (!persisted) {
                runCatching { manager.remove(downloadId) }
                notify("تعذر حفظ حالة التنزيل بأمان؛ أُوقف التنزيل. حاول مجدداً.")
                return
            }
            pendingInstallDownloads[downloadId] = packageName
            notify("بدأ تنزيل $packageName. تابع الحجم والتقدم من إشعار أندرويد؛ سيُفحص الملف قبل التثبيت.")
        } catch (_: Exception) {
            notify("تعذر بدء التنزيل. تحقق من اتصال الإنترنت وحاول مجدداً.")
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
                        val rawCreativeUrl = item.optString("image_url").ifBlank { item.optString("creative_url") }
                        val creativeUrl = if (rawCreativeUrl.startsWith("/")) baseUrl.trimEnd('/') + rawCreativeUrl else rawCreativeUrl
                        add(AdCard(item.optString("id"), item.optString("title", "إعلان دهب بلاي"), item.optString("description"), item.optString("content_type","html"), item.optString("placement","home_banner"), item.optString("text_content"), item.optString("html_code"), creativeUrl, item.optString("target_url")))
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
    val scheme = if (cloudDarkThemeState.value) {
        darkColorScheme(
            primary = Emerald,
            secondary = Gold,
            background = Ivory,
            surface = StoreSurface,
            onPrimary = Ivory,
            onSecondary = Ink,
            onBackground = Ink,
            onSurface = Ink,
            primaryContainer = Emerald.copy(alpha = 0.18f),
            secondaryContainer = Gold.copy(alpha = 0.18f)
        )
    } else {
        lightColorScheme(
            primary = Emerald,
            secondary = Gold,
            background = Ivory,
            surface = StoreSurface,
            onPrimary = Ivory,
            onSecondary = Ink,
            onBackground = Ink,
            onSurface = Ink,
            primaryContainer = Emerald.copy(alpha = 0.18f),
            secondaryContainer = Gold.copy(alpha = 0.18f)
        )
    }
    MaterialTheme(colorScheme = scheme, content = content)
}

private data class AdCard(val id: String, val title: String, val description: String, val contentType: String, val placement: String, val textContent: String, val htmlCode: String, val imageUrl: String, val targetUrl: String)

@Composable
private fun AdRewardButton(
    ad: AdCard,
    onStart: suspend (String) -> JSONObject,
    onComplete: suspend (String) -> JSONObject
) {
    val scope = rememberCoroutineScope()
    val lifecycleOwner = LocalLifecycleOwner.current
    var isAppForeground by remember(lifecycleOwner) {
        mutableStateOf(lifecycleOwner.lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED))
    }
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_START, Lifecycle.Event.ON_RESUME -> isAppForeground = true
                Lifecycle.Event.ON_STOP, Lifecycle.Event.ON_PAUSE -> isAppForeground = false
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }
    var busy by remember(ad.id) { mutableStateOf(false) }
    var message by remember(ad.id) { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Button(
            enabled = !busy,
            onClick = {
                if (busy) return@Button
                scope.launch {
                    busy = true
                    try {
                        val started = onStart(ad.id)
                        if (started.optBoolean("already_rewarded")) {
                            message = started.optString("message", "حصلت على نقاط هذا الإعلان اليوم مسبقاً.")
                        } else {
                            val sessionId = started.optString("session_id")
                            if (sessionId.isBlank()) throw IllegalStateException("تعذر بدء احتساب المشاهدة.")
                            var remainingMillis = 10_000L
                            while (remainingMillis > 0L) {
                                if (isAppForeground) {
                                    val intervalStartedAt = SystemClock.elapsedRealtime()
                                    message = "شاهد الإعلان… بقي ${(remainingMillis + 999L) / 1000L} ثوانٍ"
                                    delay(100L)
                                    // Count only short intervals that began and ended in the foreground.
                                    // This deliberately under-counts a transition interval rather than
                                    // awarding time spent with the app backgrounded.
                                    if (isAppForeground) {
                                        val elapsed = (SystemClock.elapsedRealtime() - intervalStartedAt)
                                            .coerceIn(0L, 100L)
                                        remainingMillis = (remainingMillis - elapsed).coerceAtLeast(0L)
                                    }
                                } else {
                                    message = "توقف احتساب المشاهدة حتى ترجع للتطبيق"
                                    delay(100L)
                                }
                            }
                            val completed = onComplete(sessionId)
                            message = "تم كسب ${completed.optInt("points", 2)} نقطة • رصيدك ${completed.optInt("balance")} نقطة"
                        }
                    } catch (error: Exception) {
                        message = error.message ?: "تعذر تسجيل النقاط."
                    } finally {
                        busy = false
                    }
                }
            },
            colors = ButtonDefaults.buttonColors(containerColor = adHighlightColorState.value, contentColor = Color(0xFF17231F))
        ) {
            Text(if (busy) "جارٍ احتساب المشاهدة…" else "شاهد الإعلان واكسب نقطتين")
        }
        if (message.isNotBlank()) Text(message, color = adTextColorState.value, fontSize = 11.sp)
    }
}

private data class ManagedAd(val id: String, val title: String, val htmlCode: String, val enabled: Boolean, val contentType: String, val placement: String, val textContent: String, val assetUrl: String, val targetUrl: String, val durationDays: Int, val sortOrder: Int)

private fun safeAdDestination(targetUrl: String): Uri? {
    val value = targetUrl.trim()
    if (value.isBlank()) return null
    val uri = runCatching { Uri.parse(value) }.getOrNull() ?: return null
    val scheme = uri.scheme ?: return null
    val host = uri.host
    if (!scheme.equals("https", ignoreCase = true) ||
        host.isNullOrBlank() ||
        uri.encodedUserInfo != null ||
        (uri.port != -1 && uri.port != 443)
    ) return null
    return uri
}

private fun openAdDestination(context: android.content.Context, targetUrl: String) {
    val uri = safeAdDestination(targetUrl) ?: return
    runCatching {
        context.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, uri))
    }
}
private data class OwnerPendingApp(val id: String, val name: String, val description: String, val version: String, val category: String)
private data class OwnerPendingUpdate(val id: String, val appId: String, val appName: String, val version: String, val currentVersion: String)
private data class SupportMessage(val id: String, val senderName: String, val senderEmail: String, val kind: String, val subject: String, val message: String, val status: String, val replyText: String, val createdAt: String)
private data class DeveloperApp(val id: String, val name: String, val version: String, val status: String)
private data class DeveloperPaymentInfo(val accountIdentifier: String, val amountUsd: Int, val active: Boolean, val latestStatus: String, val transactionCode: String, val reviewNote: String)
private data class OwnerDeveloperPayment(val id: String, val uid: String, val displayName: String, val email: String, val amountUsd: Int, val transactionCode: String, val status: String, val submittedAt: String)
private data class DeveloperRequest(val id: String, val uid: String, val displayName: String, val email: String, val note: String, val status: String, val createdAt: String)
private data class DeveloperRequestStatus(val status: String, val note: String, val createdAt: String)
private data class OwnerUser(val uid: String, val displayName: String, val email: String, val role: String, val status: String)
private data class OwnerSession(val id: String, val createdAt: String, val expiresAt: String, val isCurrent: Boolean)
private data class OwnerAutomation(val enabled: Boolean, val batchSize: Int, val lastRunAt: String, val lastStatus: String, val lastSummary: String, val totalRuns: Int, val imported: Int, val skipped: Int, val failed: Int)
private data class Owner2113App(val name: String, val packageName: String, val version: String, val license: String, val category: String, val size: Long, val source: String, val signedBy: String)
private data class Owner2113Catalog(val apps: List<Owner2113App>, val count: Int, val importedCount: Int, val targetCount: Int, val error: String)
private data class RewardLevels(val bronze: String, val silver: String, val gold: String, val platinum: String)
private data class OwnerAppPointReward(val appId: String, val name: String, val category: String, val version: String, val points: String, val enabled: Boolean)
private data class OwnerAdRequest(val id: String, val advertiser: String, val contact: String, val title: String, val description: String, val targetUrl: String, val adType: String, val status: String, val quotedAmount: Long, val currency: String, val durationDays: Int, val placement: String, val paymentReference: String, val paymentStatus: String, val publishedAdId: String, val publishedAdEnabled: Boolean)
private data class StoreApp(
    val id: String,
    val name: String,
    val description: String,
    val category: String,
    val version: String,
    val downloads: Int,
    val downloadPath: String,
    val iconUrl: String,
    val packageName: String,
    val sourceUrl: String
)

private val officialDirectDownloadPackages = setOf(
    "com.facebook.katana", "com.facebook.lite", "com.facebook.orca",
    "com.instagram.android", "com.whatsapp", "com.tencent.ig",
    "com.supercell.clashofclans", "com.dts.freefireth"
)

private val storeSections = listOf("رئيسية", "تطبيقات", "ألعاب", "كتب", "تواصل", "أدوات", "تعليم", "تعديل", "ترفيه", "تسوق", "خدمات", "سفر", "رياضة")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun StoreRoot(
    user: AuthUser?,
    cloudRefreshVersion: Int,
    cloudSections: List<String>,
    loadAds: suspend () -> List<AdCard>,
    onStartAdReward: suspend (String) -> JSONObject,
    onCompleteAdReward: suspend (String) -> JSONObject,
    loadCatalog: suspend (String, String) -> List<StoreApp>,
    loadAccountSection: suspend (String) -> String,
    loadOwnerAds: suspend () -> List<ManagedAd>,
    loadOwnerPendingApps: suspend () -> List<OwnerPendingApp>,
    loadOwnerAllApps: suspend () -> List<OwnerPendingApp>,
    onDeleteOwnerApp: suspend (String) -> String?,
    loadOwnerPendingUpdates: suspend () -> List<OwnerPendingUpdate>,
    onReviewOwnerUpdate: suspend (String, Boolean) -> String?,
    loadOwnerMessages: suspend () -> List<SupportMessage>,
    loadOwnerUsers: suspend () -> List<OwnerUser>,
    loadOwnerSessions: suspend () -> List<OwnerSession>,
    loadOwnerAutomation: suspend () -> OwnerAutomation,
    loadOwner2113Catalog: suspend () -> Owner2113Catalog,
    onImportOwner2113App: suspend (String) -> String?,
    onUploadOwnerPackage: suspend (Uri, String, String, String, String, String) -> String?,
    loadOwnerRewardLevels: suspend () -> RewardLevels,
    loadOwnerAppPointRewards: suspend () -> List<OwnerAppPointReward>,
    onSaveOwnerAppPointReward: suspend (String, String, Boolean) -> String?,
    onSaveOwnerRewardLevels: suspend (RewardLevels) -> String?,
    onSetOwnerAutomation: suspend (Boolean) -> String?,
    onRevokeOtherSessions: suspend () -> String?,
    loadOwnerAdRequests: suspend () -> List<OwnerAdRequest>,
    onReviewOwnerAdRequest: suspend (String, Boolean) -> String?,
    onReviewOwnerAdQuote: suspend (String, String, String, String) -> String?,
    onReviewOwnerAdPayment: suspend (String, Boolean) -> String?,
    onPublishOwnerAd: suspend (String) -> String?,
    onSetOwnerAdCampaignStatus: suspend (String, Boolean) -> String?,
    onSetOwnerUserStatus: suspend (String, Boolean) -> String?,
    loadAccountMessages: suspend () -> List<SupportMessage>,
    onSubmitSupportMessage: suspend (String, String, String, String, String) -> String?,
    loadDeveloperApps: suspend () -> List<DeveloperApp>,
    loadDeveloperPayment: suspend () -> DeveloperPaymentInfo,
    onSubmitDeveloperPayment: suspend (String) -> String?,
    loadOwnerDeveloperPayments: suspend () -> List<OwnerDeveloperPayment>,
    loadOwnerDeveloperRequests: suspend () -> List<DeveloperRequest>,
    onReviewDeveloperRequest: suspend (String, Boolean, String) -> String?,
    loadDeveloperRequestStatus: suspend () -> DeveloperRequestStatus,
    onSubmitDeveloperRequest: suspend (String) -> String?,
    onReviewOwnerDeveloperPayment: suspend (String, Boolean, String) -> String?,
    onUploadDeveloperPackage: suspend (Uri, String, String, String, String, String, String) -> String?,
    onReplyOwnerMessage: suspend (String, String) -> String?,
    onReviewOwnerApp: suspend (String, Boolean) -> String?,
    onSaveOwnerAd: suspend (String, String, String, String, String, String, String, String, Boolean) -> String?,
    onDeleteOwnerAd: suspend (String) -> String?,
    onReorderOwnerAds: suspend (List<String>) -> String?,
    onAuthenticate: suspend (String, String, String, Boolean, Boolean) -> String?,
    onLogout: suspend () -> String?,
    onDownload: (String, String) -> Unit,
    onOpenInstalledApp: (String) -> Unit,
    onUninstallInstalledApp: (String) -> Unit,
    onOpenLegacy: () -> Unit,
    onOpenPrayer: () -> Unit,
    onOpenOfficialSource: (String) -> Unit
) {
    var selected by remember { mutableStateOf("رئيسية") }
    var authDialog by remember { mutableStateOf(false) }
    var authCreate by remember { mutableStateOf(false) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var displayName by remember { mutableStateOf("") }
    var authBusy by remember { mutableStateOf(false) }
    var authError by remember { mutableStateOf<String?>(null) }
    var sectionText by remember { mutableStateOf("") }
    var sectionBusy by remember { mutableStateOf(false) }
    var searchText by remember { mutableStateOf("") }
    var appliedQuery by remember { mutableStateOf("") }
    var apps by remember { mutableStateOf<List<StoreApp>>(emptyList()) }
    var loadingApps by remember { mutableStateOf(true) }
    var openedApp by remember { mutableStateOf<StoreApp?>(null) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    var ads by remember { mutableStateOf<List<AdCard>>(emptyList()) }
    var loadingAds by remember { mutableStateOf(true) }
    var managedAds by remember { mutableStateOf<List<ManagedAd>>(emptyList()) }
    var pendingOwnerApps by remember { mutableStateOf<List<OwnerPendingApp>>(emptyList()) }
    var ownerAllApps by remember { mutableStateOf<List<OwnerPendingApp>>(emptyList()) }
    var ownerAppsMessage by remember { mutableStateOf<String?>(null) }
    var appPendingDelete by remember { mutableStateOf<OwnerPendingApp?>(null) }
    var pendingOwnerUpdates by remember { mutableStateOf<List<OwnerPendingUpdate>>(emptyList()) }
    var ownerMessages by remember { mutableStateOf<List<SupportMessage>>(emptyList()) }
    var ownerUsers by remember { mutableStateOf<List<OwnerUser>>(emptyList()) }
    var ownerSessions by remember { mutableStateOf<List<OwnerSession>>(emptyList()) }
    var ownerAutomation by remember { mutableStateOf(OwnerAutomation(false, 5, "", "", "", 0, 0, 0, 0)) }
    var owner2113Catalog by remember { mutableStateOf(Owner2113Catalog(emptyList(), 0, 0, 150, "")) }
    var owner2113Message by remember { mutableStateOf<String?>(null) }
    var ownerUploadName by remember { mutableStateOf("") }
    var ownerUploadDescription by remember { mutableStateOf("") }
    var ownerUploadCategory by remember { mutableStateOf("أدوات") }
    var ownerUploadVersion by remember { mutableStateOf("") }
    var ownerUploadPackage by remember { mutableStateOf("") }
    var ownerUploadMessage by remember { mutableStateOf<String?>(null) }
    var rewardLevels by remember { mutableStateOf(RewardLevels("0", "100", "500", "1000")) }
    var rewardLevelsMessage by remember { mutableStateOf<String?>(null) }
    var ownerAppPointRewards by remember { mutableStateOf<List<OwnerAppPointReward>>(emptyList()) }
    var ownerAppPointRewardDrafts by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var ownerAppPointRewardMessage by remember { mutableStateOf<String?>(null) }
    var ownerAutomationMessage by remember { mutableStateOf<String?>(null) }
    var ownerSecurityMessage by remember { mutableStateOf<String?>(null) }
    var ownerAdRequests by remember { mutableStateOf<List<OwnerAdRequest>>(emptyList()) }
    var ownerAdRequestError by remember { mutableStateOf<String?>(null) }
    var adQuoteAmounts by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var adQuoteDurations by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var adQuotePlacements by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var ownerUsersError by remember { mutableStateOf<String?>(null) }
    var accountMessages by remember { mutableStateOf<List<SupportMessage>>(emptyList()) }
    var supportName by remember { mutableStateOf("") }
    var supportEmail by remember { mutableStateOf("") }
    var supportKind by remember { mutableStateOf("inquiry") }
    var supportSubject by remember { mutableStateOf("") }
    var supportBody by remember { mutableStateOf("") }
    var supportResult by remember { mutableStateOf<String?>(null) }
    var developerApps by remember { mutableStateOf<List<DeveloperApp>>(emptyList()) }
    var developerPayment by remember { mutableStateOf(DeveloperPaymentInfo("", 15, false, "", "", "")) }
    var developerPaymentCode by remember { mutableStateOf("") }
    var developerPaymentMessage by remember { mutableStateOf<String?>(null) }
    var developerRequestStatus by remember { mutableStateOf(DeveloperRequestStatus("none", "", "")) }
    var developerRequestNote by remember { mutableStateOf("") }
    var developerRequestMessage by remember { mutableStateOf<String?>(null) }
    var ownerDeveloperRequests by remember { mutableStateOf<List<DeveloperRequest>>(emptyList()) }
    var ownerDeveloperRequestMessage by remember { mutableStateOf<String?>(null) }
    var ownerDeveloperPayments by remember { mutableStateOf<List<OwnerDeveloperPayment>>(emptyList()) }
    var ownerDeveloperPaymentMessage by remember { mutableStateOf<String?>(null) }
    var developerAppName by remember { mutableStateOf("") }
    var developerDescription by remember { mutableStateOf("") }
    var developerCategory by remember { mutableStateOf("تطبيقات") }
    var developerVersion by remember { mutableStateOf("") }
    var developerPackage by remember { mutableStateOf("") }
    var selectedApkUri by remember { mutableStateOf<Uri?>(null) }
    var updateTargetAppId by remember { mutableStateOf("") }
    var developerUploadMessage by remember { mutableStateOf<String?>(null) }
    val apkPicker = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()) { uri ->
        selectedApkUri = uri
        developerUploadMessage = if (uri == null) "لم يتم اختيار ملف." else "تم اختيار ملف APK."
    }
    val replyDrafts = remember { mutableStateMapOf<String, String>() }
    var messageActionError by remember { mutableStateOf<String?>(null) }
    var ownerReviewError by remember { mutableStateOf<String?>(null) }
    var editingAdId by remember { mutableStateOf("") }
    var editingAdTitle by remember { mutableStateOf("") }
    var editingAdHtml by remember { mutableStateOf("") }
    var editingAdType by remember { mutableStateOf("html") }
    var editingAdAsset by remember { mutableStateOf("") }
    var editingAdTarget by remember { mutableStateOf("") }
    var editingAdPlacement by remember { mutableStateOf("home_banner") }
    var editingAdPlacementExpanded by remember { mutableStateOf(false) }
    var editingAdDays by remember { mutableStateOf("7") }
    var editingAdEnabled by remember { mutableStateOf(true) }
    var adActionError by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    BackHandler(enabled = openedApp != null || selected != "رئيسية" || drawerState.isOpen) {
        when {
            drawerState.isOpen -> scope.launch { drawerState.close() }
            openedApp != null -> openedApp = null
            selected != "رئيسية" -> {
                selected = "رئيسية"
                searchText = ""
                appliedQuery = ""
            }
        }
    }

    val animatedAdImageLoader = remember(context) {
        ImageLoader.Builder(context).components {
            if (Build.VERSION.SDK_INT >= 28) add(ImageDecoderDecoder.Factory()) else add(GifDecoder.Factory())
        }.build()
    }

    LaunchedEffect(cloudRefreshVersion) {
        loadingAds = true
        ads = loadAds()
        loadingAds = false
    }
    LaunchedEffect(selected, appliedQuery, cloudRefreshVersion) {
        if (selected in cloudSections) {
            if (selected == "رئيسية") {
                apps = emptyList()
                loadingApps = false
            } else {
                loadingApps = true
                apps = loadCatalog(selected, appliedQuery)
                loadingApps = false
            }
        } else if (selected == "لوحة المالك" && user?.role == "owner") {
            sectionBusy = true
            sectionText = loadAccountSection("لوحة المالك")
            pendingOwnerApps = loadOwnerPendingApps()
            pendingOwnerUpdates = loadOwnerPendingUpdates()
            sectionBusy = false
        } else if (selected == "إدارة التطبيقات" && user?.role == "owner") {
            sectionBusy = true
            ownerAllApps = loadOwnerAllApps()
            ownerAppsMessage = null
            sectionBusy = false
        } else if (selected == "مستويات النقاط" && user?.role == "owner") {
            sectionBusy = true
            rewardLevels = loadOwnerRewardLevels()
            rewardLevelsMessage = null
            sectionBusy = false
        } else if (selected == "نقاط التطبيقات" && user?.role == "owner") {
            sectionBusy = true
            ownerAppPointRewards = loadOwnerAppPointRewards()
            ownerAppPointRewardDrafts = ownerAppPointRewards.associate { it.appId to it.points }
            ownerAppPointRewardMessage = null
            sectionBusy = false
        } else if (selected == "كتالوج 2113" && user?.role == "owner") {
            sectionBusy = true
            owner2113Catalog = loadOwner2113Catalog()
            owner2113Message = null
            sectionBusy = false
        } else if (selected == "الأتمتة" && user?.role == "owner") {
            sectionBusy = true
            ownerAutomation = loadOwnerAutomation()
            ownerAutomationMessage = null
            sectionBusy = false
        } else if (selected == "الأمان" && user?.role == "owner") {
            sectionBusy = true
            ownerSessions = loadOwnerSessions()
            ownerSecurityMessage = null
            sectionBusy = false
        } else if (selected == "طلبات الإعلانات" && user?.role == "owner") {
            sectionBusy = true
            ownerAdRequests = loadOwnerAdRequests()
            sectionBusy = false
        } else if (selected == "إدارة المستخدمين" && user?.role == "owner") {
            sectionBusy = true
            ownerUsers = loadOwnerUsers()
            sectionBusy = false
        } else if (selected == "رسائل الإدارة" && user?.role == "owner") {
            sectionBusy = true
            ownerMessages = loadOwnerMessages()
            sectionBusy = false
        } else if (selected == "رسائلي" && user != null) {
            sectionBusy = true
            accountMessages = loadAccountMessages()
            sectionBusy = false
        } else if (selected == "إدارة تطبيقاتي" && user?.role == "developer") {
            sectionBusy = true
            developerApps = loadDeveloperApps()
            sectionBusy = false
        } else if (selected == "طلبات المطورين" && user?.role == "owner") {
            sectionBusy = true
            ownerDeveloperRequests = loadOwnerDeveloperRequests()
            ownerDeveloperRequestMessage = null
            sectionBusy = false
        } else if (selected == "طلب مطور" && user != null) {
            sectionBusy = true
            developerRequestStatus = loadDeveloperRequestStatus()
            developerRequestMessage = null
            if (user.role == "developer") developerPayment = loadDeveloperPayment()
            sectionBusy = false
        } else if (selected == "مدفوعات المطورين" && user?.role == "owner") {
            sectionBusy = true
            ownerDeveloperPayments = loadOwnerDeveloperPayments()
            ownerDeveloperPaymentMessage = null
            sectionBusy = false
        } else if (selected == "طلب مطور" && user?.role == "developer") {
            sectionBusy = true
            developerPayment = loadDeveloperPayment()
            developerPaymentMessage = null
            sectionBusy = false
        } else if (selected == "إدارة الإعلانات" && user?.role == "owner") {
            sectionBusy = true
            managedAds = loadOwnerAds()
            sectionBusy = false
        } else if (selected in listOf("مكتبتي", "النقاط", "إعدادات", "إدارة تطبيقاتي", "لوحة المالك")) {
            sectionBusy = true
            sectionText = if (selected == "إعدادات") "إعدادات التطبيق والحساب" else loadAccountSection(selected)
            sectionBusy = false
        }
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
                val drawerItems = buildList {
                    add("حسابي")
                    add("مكتبتي")
                    add("النقاط")
                    if (user != null) add("رسائلي")
                    add("طلب مطور")
                    add("إعدادات")
                    if (user?.role == "developer") add("إدارة تطبيقاتي")
                    if (user?.role == "owner") add("لوحة المالك")
                    if (user != null) add("تسجيل الخروج")
                }
                drawerItems.forEach { item ->
                    NavigationDrawerItem(
                        label = { Text(item) },
                        selected = selected == item,
                        onClick = {
                            scope.launch {
                                drawerState.close()
                                when (item) {
                                    "حسابي" -> { if (user == null) authDialog = true else { selected = "حسابي"; sectionText = "الاسم: ${user.displayName}\nنوع الحساب: ${user.role}" } }
                                    "تسجيل الخروج" -> { val error = onLogout(); if (error != null) authError = error else selected = "رئيسية" }
                                    "طلب مطور", "طلبات المطورين", "إدارة تطبيقاتي", "لوحة المالك", "مدفوعات المطورين" -> { selected = item; sectionText = if (item == "لوحة المالك") "إدارة المالك: الإحصائيات ومراجعة طلبات نشر التطبيقات." else if (item == "طلبات المطورين") "مراجعة طلبات حسابات المطورين." else "إدارة الاشتراكات والمدفوعات." }
                                    "رسائلي", "رسائل الإدارة" -> { selected = item; messageActionError = null }
                                    "إدارة المستخدمين" -> { selected = item; ownerUsersError = null }
                                    "الأمان" -> { selected = item; ownerSecurityMessage = null }
                                    "الأتمتة" -> { selected = item; ownerAutomationMessage = null }
                                    "كتالوج 2113" -> { selected = item; owner2113Message = null }
                                    "رفع تطبيق للمالك" -> { selected = item; ownerUploadMessage = null; selectedApkUri = null }
                                    "مستويات النقاط" -> { selected = item; rewardLevelsMessage = null }
                                    "نقاط التطبيقات" -> { selected = item; ownerAppPointRewardMessage = null }
                                    "طلبات الإعلانات" -> { selected = item; ownerAdRequestError = null }
                                    "إدارة تطبيقاتي" -> { selected = item; developerUploadMessage = null; updateTargetAppId = "" }
                                    "إدارة الإعلانات" -> { selected = item; editingAdId = ""; editingAdTitle = ""; editingAdHtml = ""; editingAdEnabled = true; adActionError = null }
                                    else -> selected = item
                                }
                            }
                        },
                        colors = NavigationDrawerItemDefaults.colors(
                            unselectedTextColor = Ivory,
                            unselectedIconColor = Gold,
                            selectedContainerColor = Gold,
                            selectedTextColor = Emerald
                        )
                    )
                }
                Spacer(Modifier.height(12.dp))
                if (user == null) {
                    TextButton(onClick = { authDialog = true }) { Text("تسجيل الدخول / إنشاء حساب", color = Gold) }
                } else {
                    Text("مرحباً، ${user.displayName}", color = Gold.copy(alpha = .9f), modifier = Modifier.padding(16.dp), fontSize = 12.sp)
                }
            }
        },
        gesturesEnabled = true
    ) {
        Scaffold(
            modifier = Modifier.fillMaxSize().border(2.dp, Gold, RoundedCornerShape(18.dp)),
            containerColor = Ivory,
            topBar = {
                TopAppBar(
                    title = {
                        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                            Text("دهب بلاي", color = Gold, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                            Text("اكتشف تطبيقاتك وألعابك المفضلة", color = Ivory.copy(alpha = .78f), fontSize = 10.sp)
                        }
                    },
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                            Icon(Icons.Default.Menu, contentDescription = "القائمة", tint = Gold)
                        }
                    },
                    actions = {
                        TextButton(onClick = { authDialog = true }) { Text(if (user == null) "دخول" else user.displayName.take(8), color = Gold) }
                        IconButton(onClick = { scope.launch { loadingAds = true; ads = loadAds(); loadingAds = false } }) {
                            Icon(Icons.Default.Refresh, contentDescription = "تحديث", tint = Gold)
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Emerald)
                )
            },
            bottomBar = {
                Column {
                    val fixedAd = ads.firstOrNull { it.placement == "bottom_banner" }
                    if (fixedAd != null) {
                        Box(
                            modifier = Modifier.fillMaxWidth().height(60.dp).background(adBackgroundColorState.value).border(1.dp, adHighlightColorState.value).clickable {
                                openAdDestination(context, fixedAd.targetUrl)
                            },
                            contentAlignment = Alignment.Center
                        ) {
                            if (fixedAd.contentType == "html" && fixedAd.htmlCode.isNotBlank()) {
                                AdHtmlContent(fixedAd.htmlCode, 60.dp)
                            } else if (fixedAd.contentType == "video" && fixedAd.imageUrl.startsWith("https://")) {
                                AndroidView(factory = { videoContext -> android.widget.VideoView(videoContext).apply { setVideoURI(Uri.parse(fixedAd.imageUrl)); val controls = android.widget.MediaController(videoContext); controls.setAnchorView(this); setMediaController(controls) } }, modifier = Modifier.fillMaxWidth().height(60.dp), update = { video -> if (!video.isPlaying) video.start() })
                            } else if ((fixedAd.contentType == "image" || fixedAd.contentType == "gif") && fixedAd.imageUrl.startsWith("https://")) {
                                AsyncImage(model = fixedAd.imageUrl, contentDescription = fixedAd.title, modifier = Modifier.fillMaxWidth().height(60.dp), contentScale = androidx.compose.ui.layout.ContentScale.Crop, imageLoader = animatedAdImageLoader)
                            } else {
                                Text(fixedAd.textContent.ifBlank { fixedAd.title }, color = adTextColorState.value, fontWeight = FontWeight.Bold, maxLines = 1)
                            }
                        }
                        if (user != null && fixedAd.id.isNotBlank()) AdRewardButton(fixedAd, onStartAdReward, onCompleteAdReward)
                    }
                    NavigationBar(containerColor = Emerald, contentColor = Ivory, tonalElevation = 0.dp) {
                        val destinations = listOf(
                            "رئيسية" to Icons.Default.Home,
                            "تطبيقات" to Icons.Default.Apps,
                            "ألعاب" to Icons.Default.SportsEsports,
                            "كتب" to Icons.Default.MenuBook,
                            "مكتبتي" to Icons.Default.CollectionsBookmark
                        )
                        destinations.forEach { (section, icon) ->
                            NavigationBarItem(
                                selected = selected == section,
                                onClick = { selected = section; openedApp = null },
                                icon = { Icon(icon, contentDescription = section, modifier = Modifier.size(21.dp)) },
                                label = { Text(section, fontSize = 10.sp, maxLines = 1) },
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
                    Text(
                        "Raadd£eb",
                        modifier = Modifier.fillMaxWidth().background(Emerald).padding(top = 3.dp, bottom = 5.dp),
                        color = Gold,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.SemiBold,
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                        maxLines = 1
                    )
                }
            }
        ) { padding ->
            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
                contentPadding = PaddingValues(top = 16.dp, bottom = 18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                if (selected == "رئيسية") {
                    item {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(22.dp),
                            colors = CardDefaults.cardColors(containerColor = Emerald),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Gold.copy(alpha = .65f)),
                            elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 17.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Column(
                                    modifier = Modifier.weight(1f),
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text("دهب بلاي", color = Gold, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    Text("إعلانات وعروض مختارة", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                                    Text(
                                        "اكتشف جديد المالك والمعلنين واضغط على الإعلان لمعرفة التفاصيل",
                                        color = Color.White.copy(alpha = .78f),
                                        fontSize = 11.sp,
                                        lineHeight = 16.sp
                                    )
                                }
                                Box(
                                    modifier = Modifier.size(52.dp)
                                        .background(Color.Black.copy(alpha = .22f), RoundedCornerShape(17.dp))
                                        .border(1.dp, Gold.copy(alpha = .7f), RoundedCornerShape(17.dp)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text("✦", color = Gold, fontSize = 30.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
                if (openedApp != null && selected != "رئيسية") {
                    val app = openedApp!!
                    item {
                        TextButton(onClick = { openedApp = null }) { Text("رجوع إلى التطبيقات") }
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(26.dp),
                            colors = CardDefaults.cardColors(containerColor = StoreSurface),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Gold.copy(alpha = .38f)),
                            elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
                        ) {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(16.dp),
                                modifier = Modifier.fillMaxWidth().padding(18.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    if (app.iconUrl.isNotBlank()) {
                                        AsyncImage(
                                            model = app.iconUrl,
                                            contentDescription = app.name,
                                            modifier = Modifier.size(88.dp).clip(RoundedCornerShape(22.dp)).border(1.dp, Gold.copy(alpha = .5f), RoundedCornerShape(22.dp)),
                                            contentScale = androidx.compose.ui.layout.ContentScale.Crop
                                        )
                                    } else {
                                        Box(Modifier.size(88.dp).background(Emerald, RoundedCornerShape(22.dp)).border(1.dp, Gold.copy(alpha = .5f), RoundedCornerShape(22.dp)), contentAlignment = Alignment.Center) {
                                            Text(app.name.take(1), color = Gold, fontSize = 36.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                        Text(app.name, color = Gold, fontSize = 21.sp, fontWeight = FontWeight.Bold)
                                        Text(app.category, color = Ink.copy(alpha = .68f), fontSize = 12.sp)
                                        Text("الإصدار ${app.version}", color = Ink.copy(alpha = .58f), fontSize = 11.sp)
                                    }
                                }
                                HorizontalDivider(color = Gold.copy(alpha = .3f))
                                Text("حول التطبيق", color = HeadingColor, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                                Text(app.description.ifBlank { "لا يوجد وصف متاح لهذا التطبيق حالياً." }, color = Ink, fontSize = 14.sp)
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceEvenly,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text(app.downloads.toString(), color = HeadingColor, fontWeight = FontWeight.Bold)
                                        Text("تنزيل", color = Ink.copy(alpha = .58f), fontSize = 11.sp)
                                    }
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text(app.version.ifBlank { "—" }, color = HeadingColor, fontWeight = FontWeight.Bold)
                                        Text("الإصدار", color = Ink.copy(alpha = .58f), fontSize = 11.sp)
                                    }
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text(app.category.ifBlank { "عام" }, color = HeadingColor, fontWeight = FontWeight.Bold)
                                        Text("التصنيف", color = Ink.copy(alpha = .58f), fontSize = 11.sp)
                                    }
                                }
                                HorizontalDivider(color = Gold.copy(alpha = .3f))
                                val installed = app.packageName.isNotBlank() && runCatching { context.packageManager.getLaunchIntentForPackage(app.packageName) != null }.getOrDefault(false)
                                if (installed) {
                                    Button(onClick = { onOpenInstalledApp(app.packageName) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) { Text("فتح التطبيق") }
                                    OutlinedButton(onClick = { onUninstallInstalledApp(app.packageName) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) { Text("إلغاء تثبيت التطبيق") }
                                } else if (app.downloadPath.isNotBlank()) {
                                    Button(onClick = { onDownload(app.downloadPath, app.packageName) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) { Text("تنزيل وتثبيت") }
                                    Text("بعد اكتمال التنزيل ستظهر شاشة تثبيت Android لتأكيد التثبيت.", color = Ink.copy(alpha = .6f), fontSize = 12.sp)
                                } else if (app.packageName in officialDirectDownloadPackages && app.sourceUrl.isNotBlank()) {
                                    Button(onClick = { onOpenOfficialSource(app.sourceUrl) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp)) { Text("فتح رابط التنزيل الرسمي") }
                                    Text("هذا أحد التطبيقات المستثناة من التثبيت الداخلي.", color = Ink.copy(alpha = .6f), fontSize = 12.sp)
                                } else {
                                    Text("ملف التثبيت الداخلي الموثوق غير متاح لهذا التطبيق حالياً؛ لن نوجّهك إلى متجر خارجي.", color = Ink.copy(alpha = .6f))
                                }
                            }
                        }
                    }
                } else if (selected in listOf("مكتبتي", "النقاط", "إعدادات", "حسابي", "رسائلي", "رسائل الإدارة", "إدارة المستخدمين", "الأمان", "الأتمتة", "كتالوج 2113", "رفع تطبيق للمالك", "مستويات النقاط", "طلبات الإعلانات", "طلب مطور", "طلبات المطورين", "إدارة تطبيقاتي", "لوحة المالك", "إدارة الإعلانات", "إدارة التطبيقات", "مدفوعات المطورين")) {
                    item {
                        Text(selected, color = HeadingColor, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(10.dp))
                        if (selected == "حسابي" && user == null) {
                            Text("سجّل الدخول أو أنشئ حساباً للوصول إلى حسابك.", color = Ink)
                            Button(onClick = { authDialog = true }, modifier = Modifier.fillMaxWidth()) { Text("تسجيل الدخول") }
                        } else if (selected == "لوحة المالك") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text(sectionText, color = Ink, modifier = Modifier.padding(vertical = 8.dp))
                                Text("إدارة المالك", color = HeadingColor, fontWeight = FontWeight.Bold)
                                Text("كل أدوات الإدارة مجمّعة هنا، اختر القسم المطلوب:", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    listOf(
                                        "طلبات المطورين", "رسائل الإدارة", "إدارة المستخدمين", "الأمان",
                                        "الأتمتة", "مستويات النقاط", "نقاط التطبيقات", "طلبات الإعلانات",
                                        "إدارة الإعلانات", "مدفوعات المطورين", "كتالوج 2113", "رفع تطبيق للمالك"
                                    ).forEach { destination ->
                                        OutlinedButton(onClick = { selected = destination }, modifier = Modifier.fillMaxWidth()) {
                                            Text(destination)
                                        }
                                    }
                                }
                                HorizontalDivider(color = Gold.copy(alpha = .45f))
                                Text("طلبات التطبيقات بانتظار المراجعة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                ownerReviewError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (pendingOwnerApps.isEmpty()) Text("لا توجد طلبات معلّقة حالياً.", color = Ink.copy(alpha = .65f))
                                pendingOwnerApps.forEach { app ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(app.name, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("الإصدار: ${app.version} • التصنيف: ${app.category}", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            if (app.description.isNotBlank()) Text(app.description, color = Ink)
                                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Button(onClick = {
                                                    scope.launch {
                                                        sectionBusy = true
                                                        ownerReviewError = onReviewOwnerApp(app.id, true)
                                                        if (ownerReviewError == null) pendingOwnerApps = loadOwnerPendingApps()
                                                        sectionBusy = false
                                                    }
                                                }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("موافقة ونشر") }
                                                OutlinedButton(onClick = {
                                                    scope.launch {
                                                        sectionBusy = true
                                                        ownerReviewError = onReviewOwnerApp(app.id, false)
                                                        if (ownerReviewError == null) pendingOwnerApps = loadOwnerPendingApps()
                                                        sectionBusy = false
                                                    }
                                                }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("رفض") }
                                            }
                                        }
                                    }
                                }
                                Text("تحديثات APK بانتظار المراجعة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                if (pendingOwnerUpdates.isEmpty()) Text("لا توجد تحديثات معلّقة حالياً.", color = Ink.copy(alpha = .65f))
                                pendingOwnerUpdates.forEach { update ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(update.appName, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("الإصدار الحالي: ${update.currentVersion} • الإصدار الجديد: ${update.version}", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Button(onClick = {
                                                    scope.launch {
                                                        sectionBusy = true
                                                        ownerReviewError = onReviewOwnerUpdate(update.id, true)
                                                        if (ownerReviewError == null) pendingOwnerUpdates = loadOwnerPendingUpdates()
                                                        sectionBusy = false
                                                    }
                                                }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("اعتماد التحديث") }
                                                OutlinedButton(onClick = {
                                                    scope.launch {
                                                        sectionBusy = true
                                                        ownerReviewError = onReviewOwnerUpdate(update.id, false)
                                                        if (ownerReviewError == null) pendingOwnerUpdates = loadOwnerPendingUpdates()
                                                        sectionBusy = false
                                                    }
                                                }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("رفض") }
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; pendingOwnerApps = loadOwnerPendingApps(); pendingOwnerUpdates = loadOwnerPendingUpdates(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث الطلبات") }
                            }
                        } else if (selected == "مدفوعات المطورين") {
                            if (user?.role != "owner") Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            else {
                                Text("طلبات اشتراك المطوّرين — 15 دولاراً مدى الحياة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                ownerDeveloperPaymentMessage?.let { Text(it, color = HeadingColor) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (ownerDeveloperPayments.isEmpty()) Text("لا توجد طلبات دفع حالياً.", color = Ink.copy(alpha = .65f))
                                ownerDeveloperPayments.forEach { request ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(request.displayName.ifBlank { "مطوّر" }, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text(request.email, color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                            Text("المبلغ: ${request.amountUsd} USD • كود العملية: ${request.transactionCode}", color = Ink)
                                            Text("الحالة: " + when(request.status) { "pending" -> "بانتظار المراجعة"; "approved" -> "مقبول"; "rejected" -> "مرفوض"; else -> request.status }, color = Ink.copy(alpha = .7f))
                                            if (request.status == "pending") Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Button(onClick = { scope.launch {
                                                    sectionBusy = true
                                                    ownerDeveloperPaymentMessage = onReviewOwnerDeveloperPayment(request.id, true, "")
                                                    if (ownerDeveloperPaymentMessage?.startsWith("تعذر") != true) ownerDeveloperPayments = loadOwnerDeveloperPayments()
                                                    sectionBusy = false
                                                } }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("قبول وتفعيل") }
                                                OutlinedButton(onClick = { scope.launch {
                                                    sectionBusy = true
                                                    ownerDeveloperPaymentMessage = onReviewOwnerDeveloperPayment(request.id, false, "لم يتم التحقق من التحويل.")
                                                    if (ownerDeveloperPaymentMessage?.startsWith("تعذر") != true) ownerDeveloperPayments = loadOwnerDeveloperPayments()
                                                    sectionBusy = false
                                                } }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("رفض") }
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerDeveloperPayments = loadOwnerDeveloperPayments(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث طلبات الدفع") }
                            }
                        } else if (selected == "طلب مطور") {
                            if (user == null) {
                                Text("أنشئ حساب مستخدم أولاً، ثم أرسل طلب صلاحية مطوّر مجاناً.", color = Ink)
                                Button(onClick = { authCreate = true; authError = null; authDialog = true }) { Text("إنشاء حساب") }
                            } else if (user.role == "developer") {
                                Text("تمت الموافقة على حسابك كمطوّر.", color = HeadingColor, fontWeight = FontWeight.Bold)
                                Text("باقة المطوّر مدى الحياة: ${developerPayment.amountUsd} دولار. رفع غير محدود وتحديثات مجانية وإعلان أسبوعي.", color = Ink)
                                if (developerPayment.active) {
                                    Text("اشتراكك مفعّل مدى الحياة.", color = HeadingColor, fontWeight = FontWeight.Bold)
                                } else if (developerPayment.accountIdentifier.isBlank()) {
                                    Text("تعذر تحميل بيانات التحويل. تواصل مع الإدارة.", color = MaterialTheme.colorScheme.error)
                                } else {
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                            Text("التحويل عبر شام كاش", color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("معرّف الحساب: ${developerPayment.accountIdentifier}", color = Ink)
                                            Text("المبلغ المطلوب: ${developerPayment.amountUsd} USD", color = Ink, fontWeight = FontWeight.Bold)
                                            Text("حوّل المبلغ ثم أدخل كود العملية.", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                        }
                                    }
                                    if (developerPayment.latestStatus == "pending") {
                                        Text("طلب الدفع قيد مراجعة المالك. كود العملية: ${developerPayment.transactionCode}", color = Gold, fontWeight = FontWeight.Bold)
                                    } else {
                                        if (developerPayment.latestStatus == "rejected") Text("تم رفض طلب الدفع السابق. ${developerPayment.reviewNote}", color = MaterialTheme.colorScheme.error)
                                        OutlinedTextField(value = developerPaymentCode, onValueChange = { developerPaymentCode = it.take(100) }, label = { Text("كود عملية شام كاش") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                        Button(onClick = { scope.launch {
                                            sectionBusy = true
                                            developerPaymentMessage = if (developerPaymentCode.trim().length < 4) "أدخل كود العملية بشكل صحيح." else onSubmitDeveloperPayment(developerPaymentCode)
                                            if (developerPaymentMessage?.startsWith("تعذر") != true) { developerPaymentCode = ""; developerPayment = loadDeveloperPayment() }
                                            sectionBusy = false
                                        } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("إرسال طلب تفعيل الباقة") }
                                    }
                                    developerPaymentMessage?.let { Text(it, color = if (it.startsWith("تعذر")) MaterialTheme.colorScheme.error else Emerald) }
                                }
                            } else {
                                Text("طلب حساب المطوّر مجاني، وتفعيل صلاحية المطوّر يحتاج موافقة المالك أولاً. لا يتم منح الصلاحية بمجرد التسجيل.", color = Ink)
                                when (developerRequestStatus.status) {
                                    "pending" -> Text("طلبك قيد المراجعة لدى الإدارة.", color = Gold, fontWeight = FontWeight.Bold)
                                    "approved" -> Text("تمت الموافقة. سجّل الخروج ثم الدخول لتحديث صلاحيات حسابك.", color = HeadingColor, fontWeight = FontWeight.Bold)
                                    "error" -> Text(developerRequestStatus.note, color = MaterialTheme.colorScheme.error)
                                    else -> {
                                        if (developerRequestStatus.status == "rejected") Text("تم رفض الطلب السابق. يمكنك إرسال طلب جديد بعد التعديل.", color = MaterialTheme.colorScheme.error)
                                        OutlinedTextField(value = developerRequestNote, onValueChange = { developerRequestNote = it.take(300) }, label = { Text("معلومات عنك أو عن تطبيقك (اختياري)") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                                        Button(onClick = { scope.launch {
                                            sectionBusy = true
                                            developerRequestMessage = onSubmitDeveloperRequest(developerRequestNote)
                                            developerRequestStatus = loadDeveloperRequestStatus()
                                            sectionBusy = false
                                        } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text(if (developerRequestStatus.status == "rejected") "إعادة إرسال الطلب" else "إرسال طلب مطوّر مجاناً") }
                                    }
                                }
                                developerRequestMessage?.let { Text(it, color = if (it.contains("تعذر")) MaterialTheme.colorScheme.error else Emerald) }
                            }
                            OutlinedButton(onClick = { scope.launch { sectionBusy = true; if (user != null) developerRequestStatus = loadDeveloperRequestStatus(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث حالة الطلب") }
                        } else if (selected == "طلبات المطورين") {
                            if (user?.role != "owner") Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            else {
                                Text("طلبات حسابات المطورين. الموافقة هنا تمنح صلاحية المطوّر، ولا تفعّل الباقة المدفوعة تلقائياً.", color = Ink)
                                ownerDeveloperRequestMessage?.let { Text(it, color = if (it.contains("تعذر")) MaterialTheme.colorScheme.error else Emerald) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (ownerDeveloperRequests.isEmpty()) Text("لا توجد طلبات حالياً.", color = Ink.copy(alpha = .65f))
                                ownerDeveloperRequests.filter { it.status == "pending" }.forEach { request ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(request.displayName, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text(request.email, color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            if (request.note.isNotBlank()) Text(request.note, color = Ink)
                                            Text("تاريخ الطلب: ${request.createdAt}", color = Ink.copy(alpha = .55f), fontSize = 11.sp)
                                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Button(onClick = { scope.launch {
                                                    sectionBusy = true
                                                    ownerDeveloperRequestMessage = onReviewDeveloperRequest(request.id, true, "")
                                                    ownerDeveloperRequests = loadOwnerDeveloperRequests()
                                                    sectionBusy = false
                                                } }, enabled = !sectionBusy, modifier = Modifier.weight(1f)) { Text("موافقة") }
                                                OutlinedButton(onClick = { scope.launch {
                                                    sectionBusy = true
                                                    ownerDeveloperRequestMessage = onReviewDeveloperRequest(request.id, false, "")
                                                    ownerDeveloperRequests = loadOwnerDeveloperRequests()
                                                    sectionBusy = false
                                                } }, enabled = !sectionBusy, modifier = Modifier.weight(1f)) { Text("رفض") }
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerDeveloperRequests = loadOwnerDeveloperRequests(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث الطلبات") }
                            }
                        } else if (selected == "إدارة تطبيقاتي") {
                            if (user?.role != "developer") {
                                Text("هذه الصفحة مخصصة لحساب المطوّر.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("رفع تطبيق جديد أو إرسال تحديث APK لتطبيق منشور. الحد الأقصى 100 ميغابايت.", color = Ink)
                                OutlinedTextField(value = developerAppName, onValueChange = { developerAppName = it }, label = { Text("اسم التطبيق") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = developerDescription, onValueChange = { developerDescription = it }, label = { Text("وصف التطبيق") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                                OutlinedTextField(value = developerCategory, onValueChange = { developerCategory = it }, label = { Text("التصنيف") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = developerVersion, onValueChange = { developerVersion = it }, label = { Text("رقم الإصدار") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                if (updateTargetAppId.isBlank()) {
                                    OutlinedTextField(value = developerPackage, onValueChange = { developerPackage = it }, label = { Text("اسم الحزمة مثل com.example.app") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                } else {
                                    Text("إرسال تحديث للتطبيق المحدد", color = HeadingColor, fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(onClick = { apkPicker.launch(arrayOf("application/vnd.android.package-archive", "application/octet-stream")) }, modifier = Modifier.fillMaxWidth()) { Text(if (selectedApkUri == null) "اختيار ملف APK" else "تغيير ملف APK") }
                                developerUploadMessage?.let { Text(it, color = if (it.startsWith("تعذر") || it.startsWith("فشل")) MaterialTheme.colorScheme.error else Emerald) }
                                Button(onClick = {
                                    scope.launch {
                                        val uri = selectedApkUri
                                        if (uri == null) {
                                            developerUploadMessage = "اختر ملف APK أولاً."
                                        } else if (developerVersion.isBlank() || (updateTargetAppId.isBlank() && (developerAppName.trim().length < 2 || developerPackage.isBlank()))) {
                                            developerUploadMessage = "أكمل بيانات التطبيق والإصدار."
                                        } else {
                                            sectionBusy = true
                                            developerUploadMessage = onUploadDeveloperPackage(uri, developerAppName, developerDescription, developerCategory, developerVersion, developerPackage, updateTargetAppId)
                                            selectedApkUri = null
                                            if (developerUploadMessage?.startsWith("وصل") == true) {
                                                developerAppName = ""; developerDescription = ""; developerVersion = ""; developerPackage = ""; updateTargetAppId = ""
                                                developerApps = loadDeveloperApps()
                                            }
                                            sectionBusy = false
                                        }
                                    }
                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text(if (updateTargetAppId.isBlank()) "إرسال التطبيق للمراجعة" else "إرسال التحديث للمراجعة") }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                HorizontalDivider()
                                Text("تطبيقاتي المسجلة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                if (developerApps.isEmpty()) Text("لا توجد تطبيقات مسجلة حالياً.", color = Ink.copy(alpha = .65f))
                                developerApps.forEach { app ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(app.name, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("الإصدار ${app.version} • " + when(app.status) { "approved" -> "منشور"; "pending_review" -> "بانتظار المراجعة"; "rejected" -> "مرفوض"; else -> app.status }, color = Ink.copy(alpha = .65f))
                                            if (app.status == "approved") {
                                                TextButton(onClick = { updateTargetAppId = app.id; developerVersion = ""; selectedApkUri = null; developerUploadMessage = null }) { Text("إرسال تحديث APK") }
                                            }
                                        }
                                    }
                                }
                            }
                        } else if (selected == "مستويات النقاط") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("حدود مستويات النقاط", color = HeadingColor, fontWeight = FontWeight.Bold)
                                Text("حدد الحد الأدنى لكل مستوى. يجب أن تكون القيم تصاعدية.", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                OutlinedTextField(value = rewardLevels.bronze, onValueChange = { rewardLevels = rewardLevels.copy(bronze = it.filter(Char::isDigit)) }, label = { Text("برونزي") }, modifier = Modifier.fillMaxWidth())
                                OutlinedTextField(value = rewardLevels.silver, onValueChange = { rewardLevels = rewardLevels.copy(silver = it.filter(Char::isDigit)) }, label = { Text("فضي") }, modifier = Modifier.fillMaxWidth())
                                OutlinedTextField(value = rewardLevels.gold, onValueChange = { rewardLevels = rewardLevels.copy(gold = it.filter(Char::isDigit)) }, label = { Text("ذهبي") }, modifier = Modifier.fillMaxWidth())
                                OutlinedTextField(value = rewardLevels.platinum, onValueChange = { rewardLevels = rewardLevels.copy(platinum = it.filter(Char::isDigit)) }, label = { Text("بلاتيني") }, modifier = Modifier.fillMaxWidth())
                                rewardLevelsMessage?.let { Text(it, color = HeadingColor) }
                                Button(onClick = { scope.launch { sectionBusy = true; rewardLevelsMessage = onSaveOwnerRewardLevels(rewardLevels); sectionBusy = false } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("حفظ مستويات النقاط") }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; rewardLevels = loadOwnerRewardLevels(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("إعادة تحميل القيم") }
                            }
                        } else if (selected == "نقاط التطبيقات") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("اختر التطبيقات التي تريد منح نقاط عند اكتمال تنزيلها.", color = Ink.copy(alpha = .72f), fontSize = 13.sp)
                                Text("التطبيقات غير المفعّلة لا تمنح نقاطاً. يمكنك تغيير العدد أو إيقاف المكافأة لكل تطبيق بشكل مستقل.", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                ownerAppPointRewardMessage?.let { Text(it, color = if (it.startsWith("تعذر") || it.contains("أدخل") || it.contains("يجب")) MaterialTheme.colorScheme.error else Emerald) }
                                if (ownerAppPointRewards.isEmpty()) Text("لا توجد تطبيقات منشورة حالياً، أو تعذر تحميل القائمة. تحقق من تحديث قاعدة البيانات 0012.", color = Ink.copy(alpha = .65f))
                                ownerAppPointRewards.forEach { app ->
                                    var enabledDraft by remember(app.appId, app.enabled) { mutableStateOf(app.enabled) }
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Text(app.name, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("${app.category} • الإصدار ${app.version}", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            OutlinedTextField(value = ownerAppPointRewardDrafts[app.appId] ?: app.points, onValueChange = { value -> ownerAppPointRewardDrafts = ownerAppPointRewardDrafts + (app.appId to value.filter(Char::isDigit)) }, label = { Text("عدد النقاط عند اكتمال التنزيل") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                                Text(if (enabledDraft) "مكافأة النقاط مفعّلة" else "مكافأة النقاط متوقفة", color = if (enabledDraft) Emerald else Ink.copy(alpha = .65f))
                                                Switch(checked = enabledDraft, onCheckedChange = { enabledDraft = it })
                                            }
                                            Button(onClick = { scope.launch {
                                                sectionBusy = true
                                                ownerAppPointRewardMessage = onSaveOwnerAppPointReward(app.appId, ownerAppPointRewardDrafts[app.appId] ?: app.points, enabledDraft)
                                                if (ownerAppPointRewardMessage?.startsWith("تعذر") != true && ownerAppPointRewardMessage?.contains("أدخل") != true && ownerAppPointRewardMessage?.contains("يجب") != true) {
                                                    ownerAppPointRewards = loadOwnerAppPointRewards()
                                                    ownerAppPointRewardDrafts = ownerAppPointRewards.associate { it.appId to it.points }
                                                }
                                                sectionBusy = false
                                            } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("حفظ إعداد هذا التطبيق") }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerAppPointRewards = loadOwnerAppPointRewards(); ownerAppPointRewardDrafts = ownerAppPointRewards.associate { it.appId to it.points }; sectionBusy = false } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("تحديث قائمة التطبيقات") }
                            }
                        } else if (selected == "رفع تطبيق للمالك") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("رفع APK مباشر من حساب المالك. التطبيق يُنشر بحالة معتمد بعد نجاح التحقق والحفظ السحابي.", color = Ink)
                                OutlinedTextField(value = ownerUploadName, onValueChange = { ownerUploadName = it.take(80) }, label = { Text("اسم التطبيق") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = ownerUploadDescription, onValueChange = { ownerUploadDescription = it.take(1000) }, label = { Text("وصف التطبيق") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                                OutlinedTextField(value = ownerUploadCategory, onValueChange = { ownerUploadCategory = it.take(40) }, label = { Text("القسم") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = ownerUploadVersion, onValueChange = { ownerUploadVersion = it.take(40) }, label = { Text("الإصدار") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = ownerUploadPackage, onValueChange = { ownerUploadPackage = it.take(160) }, label = { Text("اسم الحزمة package.name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedButton(onClick = { apkPicker.launch(arrayOf("application/vnd.android.package-archive", "application/octet-stream")) }, modifier = Modifier.fillMaxWidth()) { Text(if (selectedApkUri == null) "اختيار ملف APK" else "تم اختيار ملف APK • تغيير الملف") }
                                ownerUploadMessage?.let { Text(it, color = if (it.contains("تم")) Emerald else MaterialTheme.colorScheme.error) }
                                Button(onClick = {
                                    val uri = selectedApkUri
                                    if (uri == null) ownerUploadMessage = "اختر ملف APK أولاً."
                                    else scope.launch {
                                        sectionBusy = true
                                        ownerUploadMessage = onUploadOwnerPackage(uri, ownerUploadName, ownerUploadDescription, ownerUploadCategory, ownerUploadVersion, ownerUploadPackage)
                                        if (ownerUploadMessage?.contains("تم رفع التطبيق") == true) {
                                            ownerUploadName = ""; ownerUploadDescription = ""; ownerUploadVersion = ""; ownerUploadPackage = ""; selectedApkUri = null
                                        }
                                        sectionBusy = false
                                    }
                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("رفع ونشر التطبيق") }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                Text("الحد الأقصى للملف 100 ميغابايت. الخادم يتحقق من بيانات التطبيق وتوقيع ملف APK الأساسي قبل النشر.", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                            }
                        } else if (selected == "كتالوج 2113") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("كتالوج التطبيقات المؤهلة من 2113. الاستيراد يتم بعد التحقق من سياسة المصدر، والحد الإجمالي المعتمد 150 تطبيقاً.", color = Ink)
                                Text("المتاح في الكتالوج: ${owner2113Catalog.count} • المستورد: ${owner2113Catalog.importedCount} / ${owner2113Catalog.targetCount}", color = HeadingColor, fontWeight = FontWeight.Bold)
                                owner2113Catalog.error.takeIf { it.isNotBlank() }?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                                owner2113Message?.let { Text(it, color = HeadingColor) }
                                OutlinedButton(onClick = { scope.launch {
                                    sectionBusy = true
                                    owner2113Catalog = loadOwner2113Catalog()
                                    sectionBusy = false
                                } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("تحديث الكتالوج") }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (owner2113Catalog.apps.isEmpty() && owner2113Catalog.error.isBlank()) Text("لا توجد تطبيقات مؤهلة حالياً.", color = Ink.copy(alpha = .65f))
                                owner2113Catalog.apps.forEach { entry ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(entry.name, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text(entry.packageName, color = Ink, fontSize = 12.sp)
                                            Text("التصنيف: ${entry.category} • الإصدار: ${entry.version}", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                            Text("الترخيص: ${entry.license} • المصدر: ${entry.source}", color = Ink.copy(alpha = .7f), fontSize = 11.sp)
                                            Button(onClick = {
                                                scope.launch {
                                                    sectionBusy = true
                                                    owner2113Message = onImportOwner2113App(entry.packageName)
                                                    owner2113Catalog = loadOwner2113Catalog()
                                                    sectionBusy = false
                                                }
                                            }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy && owner2113Catalog.importedCount < owner2113Catalog.targetCount) { Text("استيراد هذا التطبيق") }
                                        }
                                    }
                                }
                            }
                        } else if (selected == "الأتمتة") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("السحب التلقائي لكتالوج 2113", color = HeadingColor, fontWeight = FontWeight.Bold)
                                Text("يعمل وفق إعداد الخادم كل 5 دقائق وبحد أقصى ${ownerAutomation.batchSize} تطبيقات في الدورة، مع تجاوز العناصر الموجودة مسبقاً.", color = Ink.copy(alpha = .75f), fontSize = 12.sp)
                                ownerAutomationMessage?.let { Text(it, color = HeadingColor) }
                                Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text(if (ownerAutomation.enabled) "السحب التلقائي مفعّل" else "السحب التلقائي متوقف", color = if (ownerAutomation.enabled) Emerald else Ink, fontWeight = FontWeight.Bold)
                                        Text("آخر تشغيل: ${ownerAutomation.lastRunAt.ifBlank { "لم يسجل تشغيل بعد" }}", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                        if (ownerAutomation.lastSummary.isNotBlank()) Text(ownerAutomation.lastSummary, color = Ink, fontSize = 13.sp)
                                        Text("إجمالي الدورات: ${ownerAutomation.totalRuns} • تمت إضافتها: ${ownerAutomation.imported} • تم تجاوزها: ${ownerAutomation.skipped} • أخطاء: ${ownerAutomation.failed}", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                    }
                                }
                                Button(onClick = {
                                    scope.launch {
                                        sectionBusy = true
                                        ownerAutomationMessage = onSetOwnerAutomation(!ownerAutomation.enabled)
                                        ownerAutomation = loadOwnerAutomation()
                                        sectionBusy = false
                                    }
                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) {
                                    Text(if (ownerAutomation.enabled) "إيقاف السحب التلقائي" else "تشغيل السحب التلقائي")
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerAutomation = loadOwnerAutomation(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث بيانات الأتمتة") }
                            }
                        } else if (selected == "الأمان") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("جلسات حساب المالك النشطة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                Text("يمكنك إنهاء الجلسات الأخرى مع إبقاء هذا الجهاز متصلاً.", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                ownerSecurityMessage?.let { Text(it, color = HeadingColor) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (ownerSessions.isEmpty()) Text("لا توجد جلسات نشطة أو تعذر تحميلها.", color = Ink.copy(alpha = .65f))
                                ownerSessions.forEach { session ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Text(if (session.isCurrent) "هذا الجهاز الحالي" else "جلسة أخرى", color = if (session.isCurrent) Emerald else Ink, fontWeight = FontWeight.Bold)
                                            Text("بدأت: ${session.createdAt}", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                            Text("تنتهي: ${session.expiresAt}", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                        }
                                    }
                                }
                                Button(onClick = {
                                    scope.launch {
                                        sectionBusy = true
                                        ownerSecurityMessage = onRevokeOtherSessions()
                                        ownerSessions = loadOwnerSessions()
                                        sectionBusy = false
                                    }
                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy && ownerSessions.any { !it.isCurrent }) {
                                    Text("إنهاء كل الجلسات الأخرى")
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerSessions = loadOwnerSessions(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث الجلسات") }
                            }
                        } else if (selected == "طلبات الإعلانات") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("مراجعة طلبات المعلنين وتسعيرها والتحقق من الدفع ثم النشر.", color = Ink)
                                ownerAdRequestError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (ownerAdRequests.isEmpty()) Text("لا توجد طلبات إعلانية حالياً.", color = Ink.copy(alpha = .65f))
                                ownerAdRequests.forEach { request ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(request.title, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("المعلن: ${request.advertiser} • التواصل: ${request.contact}", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            Text("النوع: ${request.adType} • الحالة: ${request.status}", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            if (request.description.isNotBlank()) Text(request.description, color = Ink)
                                            if (request.targetUrl.isNotBlank()) Text(request.targetUrl, color = HeadingColor, fontSize = 12.sp)
                                            if (request.status == "pending") {
                                                OutlinedTextField(value = adQuoteAmounts[request.id] ?: "", onValueChange = { adQuoteAmounts = adQuoteAmounts + (request.id to it.filter(Char::isDigit).take(12)) }, label = { Text("السعر بالليرة السورية") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                                OutlinedTextField(value = adQuoteDurations[request.id] ?: "", onValueChange = { adQuoteDurations = adQuoteDurations + (request.id to it.filter(Char::isDigit).take(3)) }, label = { Text("مدة الإعلان بالأيام") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                                OutlinedTextField(value = adQuotePlacements[request.id] ?: "home_banner", onValueChange = { adQuotePlacements = adQuotePlacements + (request.id to it.take(40)) }, label = { Text("موضع العرض: home_banner / home_slider / video / gif / ticker / featured / bottom_banner") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    Button(onClick = {
                                                        scope.launch {
                                                            sectionBusy = true
                                                            ownerAdRequestError = onReviewOwnerAdQuote(request.id, adQuoteAmounts[request.id].orEmpty(), adQuoteDurations[request.id].orEmpty(), adQuotePlacements[request.id] ?: "home_banner")
                                                            if (ownerAdRequestError == null) ownerAdRequests = loadOwnerAdRequests()
                                                            sectionBusy = false
                                                        }
                                                    }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("تحديد السعر والموافقة") }
                                                    OutlinedButton(onClick = {
                                                        scope.launch {
                                                            sectionBusy = true
                                                            ownerAdRequestError = onReviewOwnerAdRequest(request.id, false)
                                                            if (ownerAdRequestError == null) ownerAdRequests = loadOwnerAdRequests()
                                                            sectionBusy = false
                                                        }
                                                    }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("رفض") }
                                                }
                                            } else {
                                                Text("السعر: ${request.quotedAmount} ${request.currency} • المدة: ${request.durationDays} يوم • الموضع: ${request.placement}", color = HeadingColor)
                                                Text("حالة الدفع: ${request.paymentStatus}", color = Ink.copy(alpha = .7f))
                                                if (request.paymentReference.isNotBlank()) Text("كود شام كاش: ${request.paymentReference}", color = Ink)
                                                if (request.status == "approved" && request.paymentStatus == "pending_verification") {
                                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                        Button(onClick = { scope.launch {
                                                            sectionBusy = true
                                                            ownerAdRequestError = onReviewOwnerAdPayment(request.id, true)
                                                            if (ownerAdRequestError == null) ownerAdRequests = loadOwnerAdRequests()
                                                            sectionBusy = false
                                                        } }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("تأكيد الدفع") }
                                                        OutlinedButton(onClick = { scope.launch {
                                                            sectionBusy = true
                                                            ownerAdRequestError = onReviewOwnerAdPayment(request.id, false)
                                                            if (ownerAdRequestError == null) ownerAdRequests = loadOwnerAdRequests()
                                                            sectionBusy = false
                                                        } }, modifier = Modifier.weight(1f), enabled = !sectionBusy) { Text("رفض الإثبات") }
                                                    }
                                                }
                                                if (request.status == "approved" && request.paymentStatus == "verified" && request.publishedAdId.isBlank()) {
                                                    Button(onClick = { scope.launch {
                                                        sectionBusy = true
                                                        ownerAdRequestError = onPublishOwnerAd(request.id)
                                                        if (ownerAdRequestError == null) ownerAdRequests = loadOwnerAdRequests()
                                                        sectionBusy = false
                                                    } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("نشر الإعلان الآن") }
                                                } else if (request.publishedAdId.isNotBlank()) {
                                                    Text(if (request.publishedAdEnabled) "الإعلان منشور: ${request.publishedAdId}" else "الإعلان موقوف: ${request.publishedAdId}", color = HeadingColor)
                                                    OutlinedButton(onClick = { scope.launch {
                                                        sectionBusy = true
                                                        ownerAdRequestError = onSetOwnerAdCampaignStatus(request.id, !request.publishedAdEnabled)
                                                        if (ownerAdRequestError == null) ownerAdRequests = loadOwnerAdRequests()
                                                        sectionBusy = false
                                                    } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text(if (request.publishedAdEnabled) "إيقاف الإعلان" else "إعادة نشر الإعلان") }
                                                }
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerAdRequests = loadOwnerAdRequests(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث الطلبات") }
                            }
                        } else if (selected == "إدارة المستخدمين") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("إدارة حسابات المستخدمين والمطوّرين. حساب المالك محمي ولا يمكن إيقافه من هنا.", color = Ink)
                                ownerUsersError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (ownerUsers.isEmpty()) Text("لا توجد حسابات للعرض.", color = Ink.copy(alpha = .65f))
                                ownerUsers.forEach { account ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(account.displayName, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text(account.email, color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            Text("النوع: ${account.role} • الحالة: " + if (account.status == "active") "نشط" else "موقوف", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                            if (account.role != "owner") {
                                                OutlinedButton(onClick = {
                                                    scope.launch {
                                                        sectionBusy = true
                                                        ownerUsersError = onSetOwnerUserStatus(account.uid, account.status != "active")
                                                        if (ownerUsersError == null) ownerUsers = loadOwnerUsers()
                                                        sectionBusy = false
                                                    }
                                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) {
                                                    Text(if (account.status == "active") "إيقاف الحساب" else "إعادة تفعيل الحساب")
                                                }
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerUsers = loadOwnerUsers(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث الحسابات") }
                            }
                        } else if (selected == "رسائلي" || selected == "رسائل الإدارة") {
                            val isOwnerInbox = selected == "رسائل الإدارة" && user?.role == "owner"
                            val messages = if (isOwnerInbox) ownerMessages else accountMessages
                            Text(if (isOwnerInbox) "رسائل المستخدمين الواردة" else "رسائلي مع الإدارة", color = HeadingColor, fontWeight = FontWeight.Bold)
                            messageActionError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                            if (!isOwnerInbox) {
                                Text("إرسال رسالة جديدة للإدارة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                OutlinedTextField(value = supportName, onValueChange = { supportName = it }, label = { Text("الاسم") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = supportEmail, onValueChange = { supportEmail = it }, label = { Text("البريد الإلكتروني") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = supportKind, onValueChange = { supportKind = it }, label = { Text("النوع: inquiry أو complaint أو app_report أو ad_report أو copyright") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = supportSubject, onValueChange = { supportSubject = it }, label = { Text("عنوان الرسالة") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = supportBody, onValueChange = { supportBody = it }, label = { Text("تفاصيل الرسالة") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
                                supportResult?.let { Text(it, color = if (it.startsWith("تعذر")) MaterialTheme.colorScheme.error else Emerald) }
                                Button(onClick = {
                                    scope.launch {
                                        sectionBusy = true
                                        supportResult = when {
                                            supportName.trim().length < 2 -> "أدخل الاسم بشكل صحيح."
                                            !android.util.Patterns.EMAIL_ADDRESS.matcher(supportEmail.trim()).matches() -> "أدخل بريداً إلكترونياً صحيحاً."
                                            supportKind !in listOf("inquiry", "complaint", "app_report", "ad_report", "copyright") -> "اختر نوع رسالة صحيحاً."
                                            supportSubject.trim().length < 3 || supportBody.trim().length < 10 -> "أكمل عنوان الرسالة والتفاصيل (10 أحرف على الأقل)."
                                            else -> onSubmitSupportMessage(supportName, supportEmail, supportKind, supportSubject, supportBody)
                                        }
                                        if (supportResult?.startsWith("وصلت") == true) {
                                            supportSubject = ""; supportBody = ""
                                            if (user != null) accountMessages = loadAccountMessages()
                                        }
                                        sectionBusy = false
                                    }
                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("إرسال إلى الإدارة") }
                            }
                            if (sectionBusy) CircularProgressIndicator(color = Gold)
                            if (messages.isEmpty()) Text("لا توجد رسائل حالياً.", color = Ink.copy(alpha = .65f))
                            messages.forEach { msg ->
                                Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text(msg.subject, color = HeadingColor, fontWeight = FontWeight.Bold)
                                        if (isOwnerInbox) Text("${msg.senderName} • ${msg.senderEmail}", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                        Text("الحالة: " + when(msg.status) { "open" -> "مفتوحة"; "replied" -> "تم الرد"; "closed" -> "مغلقة"; else -> msg.status }, color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                        Text(msg.message, color = Ink)
                                        if (msg.replyText.isNotBlank()) {
                                            Text("رد الإدارة:", color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text(msg.replyText, color = Ink)
                                        }
                                        if (isOwnerInbox && msg.status != "closed") {
                                            OutlinedTextField(value = replyDrafts[msg.id] ?: "", onValueChange = { replyDrafts[msg.id] = it }, label = { Text("اكتب الرد") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                                            Button(onClick = {
                                                scope.launch {
                                                    sectionBusy = true
                                                    val draft = replyDrafts[msg.id].orEmpty().trim()
                                                    messageActionError = if (draft.length < 2) "اكتب رداً قبل الإرسال." else onReplyOwnerMessage(msg.id, draft)
                                                    if (messageActionError == null) {
                                                        replyDrafts.remove(msg.id)
                                                        ownerMessages = loadOwnerMessages()
                                                    }
                                                    sectionBusy = false
                                                }
                                            }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("إرسال الرد") }
                                        }
                                    }
                                }
                            }
                            OutlinedButton(onClick = {
                                scope.launch {
                                    sectionBusy = true
                                    if (isOwnerInbox) ownerMessages = loadOwnerMessages() else accountMessages = loadAccountMessages()
                                    sectionBusy = false
                                }
                            }, modifier = Modifier.fillMaxWidth()) { Text("تحديث الرسائل") }
                        } else if (selected == "إدارة التطبيقات") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("التطبيقات المنشورة والمرفوضة والمعلّقة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                ownerAppsMessage?.let { Text(it, color = if (it.startsWith("تعذر")) MaterialTheme.colorScheme.error else Emerald) }
                                if (ownerAllApps.isEmpty()) Text("لا توجد تطبيقات في القائمة، أو تعذر تحميلها.", color = Ink.copy(alpha = .65f))
                                ownerAllApps.forEach { app ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth().border(1.dp, Gold, RoundedCornerShape(12.dp))) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Text(app.name, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("${app.category} • ${app.version}", color = Ink.copy(alpha = .7f), fontSize = 12.sp)
                                            if (app.description.isNotBlank()) Text(app.description, color = Ink, maxLines = 2)
                                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                                Text("معرّف: ${app.id.take(8)}…", color = Ink.copy(alpha = .5f), fontSize = 10.sp)
                                                TextButton(onClick = { appPendingDelete = app }) { Text("حذف التطبيق", color = MaterialTheme.colorScheme.error) }
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick = { scope.launch { sectionBusy = true; ownerAllApps = loadOwnerAllApps(); sectionBusy = false } }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text("تحديث القائمة") }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                            }
                        } else if (selected == "إدارة الإعلانات") {
                            if (user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            } else {
                                Text("إعلانات المالك الذاتية مجانية ولا تحتاج دفع شام كاش.", color = HeadingColor, fontWeight = FontWeight.Bold)
                                Text("مكافأة المشاهدة: نقطتان للمستخدم بعد 10 ثوانٍ من بدء الإعلان المعروض كبطاقة أو بنر، مرة واحدة للإعلان يومياً.", color = Ink.copy(alpha = .72f), fontSize = 12.sp)
                                OutlinedTextField(value = editingAdTitle, onValueChange = { editingAdTitle = it }, label = { Text("عنوان الإعلان") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = editingAdType, onValueChange = { editingAdType = it }, label = { Text("النوع: html / text / image / gif / video") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = editingAdHtml, onValueChange = { editingAdHtml = it }, label = { Text("النص أو كود HTML") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
                                OutlinedTextField(value = editingAdAsset, onValueChange = { editingAdAsset = it }, label = { Text("رابط الصورة أو GIF أو الفيديو (HTTPS)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                OutlinedTextField(value = editingAdTarget, onValueChange = { editingAdTarget = it }, label = { Text("رابط الوجهة عند الضغط (اختياري)") }, placeholder = { Text("ضع رابط HTTPS أو اكتب: لا يوجد") }, supportingText = { Text("اترك الحقل فارغاً أو اكتب «لا يوجد» إذا كان الإعلان بلا رابط.") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                val adPlacements = listOf(
                                    "home_banner" to "بنر الرئيسية",
                                    "home_slider" to "سلايدر الصور",
                                    "video" to "إعلان فيديو",
                                    "gif" to "إعلان GIF",
                                    "ticker" to "الشريط النصي المتحرك",
                                    "featured" to "إعلان مميز",
                                    "bottom_banner" to "البنر السفلي الثابت"
                                )
                                Box {
                                    OutlinedButton(onClick = { editingAdPlacementExpanded = true }, modifier = Modifier.fillMaxWidth()) {
                                        Text("موضع الإعلان: " + (adPlacements.firstOrNull { it.first == editingAdPlacement }?.second ?: "بنر الرئيسية"))
                                    }
                                    DropdownMenu(expanded = editingAdPlacementExpanded, onDismissRequest = { editingAdPlacementExpanded = false }) {
                                        adPlacements.forEach { (value, label) ->
                                            DropdownMenuItem(text = { Text(label) }, onClick = {
                                                editingAdPlacement = value
                                                editingAdPlacementExpanded = false
                                            })
                                        }
                                    }
                                }
                                OutlinedTextField(value = editingAdDays, onValueChange = { editingAdDays = it.filter(Char::isDigit).take(3) }, label = { Text("مدة العرض بالأيام (1–365)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Checkbox(checked = editingAdEnabled, onCheckedChange = { editingAdEnabled = it })
                                    Text("نشر الإعلان بعد الحفظ", color = Ink)
                                }
                                adActionError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                                Button(onClick = {
                                    scope.launch {
                                        sectionBusy = true
                                        adActionError = if (editingAdTitle.trim().length < 2) "أدخل عنواناً صالحاً." else onSaveOwnerAd(editingAdId, editingAdTitle.trim(), editingAdType.trim(), editingAdHtml, editingAdAsset.trim(), editingAdTarget.trim().takeUnless { it.equals("لا يوجد", ignoreCase = true) }.orEmpty(), editingAdPlacement.trim(), editingAdDays, editingAdEnabled)
                                        if (adActionError == null) {
                                            managedAds = loadOwnerAds()
                                            editingAdId = ""; editingAdTitle = ""; editingAdHtml = ""; editingAdAsset = ""; editingAdTarget = ""; editingAdEnabled = true; editingAdType = "html"; editingAdPlacement = "home_banner"; editingAdDays = "7"
                                        }
                                        sectionBusy = false
                                    }
                                }, modifier = Modifier.fillMaxWidth(), enabled = !sectionBusy) { Text(if (editingAdId.isBlank()) "حفظ الإعلان" else "حفظ التعديلات") }
                                OutlinedButton(onClick = { editingAdId = ""; editingAdTitle = ""; editingAdHtml = ""; editingAdAsset = ""; editingAdTarget = ""; editingAdEnabled = true; editingAdType = "html"; editingAdPlacement = "home_banner"; editingAdDays = "7"; adActionError = null }, modifier = Modifier.fillMaxWidth()) { Text("إعلان جديد") }
                                HorizontalDivider()
                                Text("الإعلانات المحفوظة", color = HeadingColor, fontWeight = FontWeight.Bold)
                                adActionError?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                                if (sectionBusy) CircularProgressIndicator(color = Gold)
                                if (managedAds.isEmpty()) Text("لا توجد إعلانات محفوظة.", color = Ink.copy(alpha = .65f))
                                managedAds.forEachIndexed { adIndex, ad ->
                                    Card(colors = CardDefaults.cardColors(containerColor = StoreSurface), modifier = Modifier.fillMaxWidth()) {
                                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(ad.title, color = HeadingColor, fontWeight = FontWeight.Bold)
                                            Text("النوع: ${ad.contentType} • الموضع: ${ad.placement} • " + if (ad.enabled) "منشور" else "مسودة", color = Ink.copy(alpha = .7f))
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                TextButton(onClick = {
                                                    if (adIndex > 0) scope.launch {
                                                        sectionBusy = true
                                                        val reordered = managedAds.toMutableList().apply { add(adIndex - 1, removeAt(adIndex)) }
                                                        adActionError = onReorderOwnerAds(reordered.map { it.id })
                                                        managedAds = loadOwnerAds()
                                                        sectionBusy = false
                                                    }
                                                }, enabled = !sectionBusy && adIndex > 0) { Text("↑") }
                                                TextButton(onClick = {
                                                    if (adIndex < managedAds.lastIndex) scope.launch {
                                                        sectionBusy = true
                                                        val reordered = managedAds.toMutableList().apply { add(adIndex + 1, removeAt(adIndex)) }
                                                        adActionError = onReorderOwnerAds(reordered.map { it.id })
                                                        managedAds = loadOwnerAds()
                                                        sectionBusy = false
                                                    }
                                                }, enabled = !sectionBusy && adIndex < managedAds.lastIndex) { Text("↓") }
                                                OutlinedButton(onClick = { editingAdId = ad.id; editingAdTitle = ad.title; editingAdHtml = if (ad.contentType == "html") ad.htmlCode else ad.textContent; editingAdType = ad.contentType; editingAdAsset = ad.assetUrl; editingAdTarget = ad.targetUrl; editingAdPlacement = ad.placement; editingAdDays = ad.durationDays.toString(); editingAdEnabled = ad.enabled; adActionError = null }, modifier = Modifier.weight(1f)) { Text("تعديل") }
                                                TextButton(onClick = {
                                                    scope.launch {
                                                        sectionBusy = true
                                                        adActionError = onDeleteOwnerAd(ad.id)
                                                        if (adActionError == null) managedAds = loadOwnerAds()
                                                        sectionBusy = false
                                                    }
                                                }) { Text("حذف", color = MaterialTheme.colorScheme.error) }
                                            }
                                        }
                                    }
                                }
                            }
                        } else if (selected == "طلب مطور") {
                            Text("باقة المطوّر: 15 دولاراً أمريكياً دفعة واحدة مدى الحياة، وتشمل تطبيقات غير محدودة وتحديثات مجانية وإعلاناً أسبوعياً عن تطبيقاتك. ادخل بعد إنشاء الحساب لإتمام الدفع عبر شام كاش.", color = Ink)
                            if (user == null) {
                                Button(onClick = { authCreate = true; authError = null; authDialog = true }) { Text("طلب حساب مطوّر") }
                            } else if (user.role == "developer") {
                                Text("حسابك مطوّر بالفعل. افتح إدارة تطبيقاتك من القائمة.", color = HeadingColor)
                            } else {
                                Text("لديك حساب مستخدم مسجّل. لا يمكن تحويله من هذه الواجهة دون نقطة تحويل معتمدة في الخادم.", color = MaterialTheme.colorScheme.error)
                            }
                        } else {
                            if (sectionBusy) CircularProgressIndicator(color = Gold)
                            Text(sectionText, color = Ink, modifier = Modifier.padding(vertical = 12.dp))
                            if (selected == "إعدادات") {
                                Text("الحساب الحالي: ${user?.displayName ?: "زائر"}", color = Ink)
                                Text("نوع الحساب: ${user?.role ?: "زائر"}", color = Ink)
                                var personalDarkTheme by remember { mutableStateOf(context.getSharedPreferences("dahab_native", Context.MODE_PRIVATE).getBoolean("personal_dark_theme", cloudDarkThemeState.value)) }
                                Card(
                                    colors = CardDefaults.cardColors(containerColor = StoreSurface),
                                    modifier = Modifier.fillMaxWidth().border(2.dp, Gold, RoundedCornerShape(14.dp))
                                ) {
                                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text("مظهر التطبيق", color = Gold, fontWeight = FontWeight.Bold)
                                        Text("إطار ذهبي ثابت، واختر لون الشاشة الذي يريحك.", color = Ink)
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                            Column(Modifier.weight(1f)) {
                                                Text(if (personalDarkTheme) "الوضع الأسود" else "الوضع الأبيض", color = Ink, fontWeight = FontWeight.Bold)
                                                Text("يمكنك تغييره بأي وقت من إعدادات حسابك.", color = Ink.copy(alpha = .65f), fontSize = 12.sp)
                                            }
                                            Switch(checked = personalDarkTheme, onCheckedChange = { enabled ->
                                                personalDarkTheme = enabled
                                                context.getSharedPreferences("dahab_native", Context.MODE_PRIVATE).edit().putBoolean("personal_dark_theme", enabled).apply()
                                                cloudDarkThemeState.value = enabled
                                                emeraldColorState.value = Color(0xFF090909)
                                                ivoryColorState.value = if (enabled) Color(0xFF090909) else Color(0xFFF7F5EF)
                                                surfaceColorState.value = if (enabled) Color(0xFF171717) else Color.White
                                                inkColorState.value = if (enabled) Color(0xFFF5F5F5) else Color(0xFF17231F)
                                            })
                                        }
                                    }
                                }
                                Text("إعدادات مواقيت الصلاة والتنبيهات والأذان تُدار من إعدادات Android الأصلية.", color = Ink.copy(alpha = .7f))
                                OutlinedButton(onClick = onOpenPrayer, modifier = Modifier.fillMaxWidth()) { Text("مواقيت الصلاة والأذان والتنبيهات") }
                                if (user != null) Button(onClick = { scope.launch { val error = onLogout(); if (error != null) authError = error else selected = "رئيسية" } }) { Text("تسجيل الخروج") }
                            }
                            if (selected == "إدارة تطبيقاتي" && user?.role != "developer") {
                                Text("هذه الصفحة مخصصة لحساب المطوّر.", color = MaterialTheme.colorScheme.error)
                            }
                            if (selected == "لوحة المالك" && user?.role != "owner") {
                                Text("هذه الصفحة مخصصة للمالك فقط.", color = MaterialTheme.colorScheme.error)
                            }
                            if (selected == "طلب مطور" || selected == "طلبات المطورين" || selected == "إدارة تطبيقاتي" || selected == "لوحة المالك") {
                                OutlinedButton(onClick = {
                                    scope.launch {
                                        sectionBusy = true
                                        sectionText = loadAccountSection(selected)
                                        sectionBusy = false
                                    }
                                }, modifier = Modifier.fillMaxWidth()) { Text("تحديث البيانات") }
                                OutlinedButton(onClick = onOpenLegacy, modifier = Modifier.fillMaxWidth()) { Text("فتح أدوات الإدارة الحالية مؤقتاً") }
                            }
                        }
                    }
                } else {
                if (selected != "رئيسية") {
                    item {
                        Text(selected, color = HeadingColor, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                        Text("تصفح التطبيقات المنشورة ضمن هذا القسم", color = Ink.copy(alpha = .65f), fontSize = 13.sp)
                    }
                }
                if (selected == "رئيسية" && ads.any { it.placement == "home_slider" }) {
                    item {
                        val sliderAds = ads.filter { it.placement == "home_slider" }
                        var activeSlide by remember(sliderAds.size) { mutableStateOf(0) }
                        LaunchedEffect(sliderAds.size) {
                            while (sliderAds.size > 1) {
                                delay(3000)
                                activeSlide = (activeSlide + 1) % sliderAds.size
                            }
                        }
                        val slide = sliderAds.getOrNull(activeSlide)
                        if (slide != null) {
                            Card(
                                colors = CardDefaults.cardColors(containerColor = adBackgroundColorState.value),
                                shape = RoundedCornerShape(20.dp),
                                border = androidx.compose.foundation.BorderStroke(1.dp, adHighlightColorState.value.copy(alpha = .55f)),
                                modifier = Modifier.fillMaxWidth().clickable {
                                    openAdDestination(context, slide.targetUrl)
                                }
                            ) {
                                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(slide.title, color = adHighlightColorState.value, fontWeight = FontWeight.Bold)
                                        Text("إعلان", color = adTextColorState.value.copy(alpha = .72f), fontSize = 10.sp)
                                    }
                                    if (slide.contentType == "html" && slide.htmlCode.isNotBlank()) AdHtmlContent(slide.htmlCode, 200.dp)
                                    if (slide.contentType == "video" && slide.imageUrl.startsWith("https://")) AndroidView(factory = { videoContext -> android.widget.VideoView(videoContext).apply { setVideoURI(Uri.parse(slide.imageUrl)); val controls = android.widget.MediaController(videoContext); controls.setAnchorView(this); setMediaController(controls) } }, modifier = Modifier.fillMaxWidth().height(200.dp), update = { video -> if (!video.isPlaying) video.start() })
                                    if ((slide.contentType == "image" || slide.contentType == "gif") && slide.imageUrl.startsWith("https://")) AsyncImage(model = slide.imageUrl, contentDescription = slide.title, modifier = Modifier.fillMaxWidth().height(200.dp).clip(RoundedCornerShape(14.dp)), contentScale = androidx.compose.ui.layout.ContentScale.Crop, imageLoader = animatedAdImageLoader)
                                    if (slide.textContent.isNotBlank()) Text(slide.textContent, color = adTextColorState.value)
                                    if (user != null && slide.id.isNotBlank()) AdRewardButton(slide, onStartAdReward, onCompleteAdReward)
                                    if (sliderAds.size > 1) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.Center,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            repeat(sliderAds.size) { index ->
                                                Box(
                                                    Modifier.padding(horizontal = 3.dp)
                                                        .size(if (index == activeSlide) 9.dp else 6.dp)
                                                        .background(
                                                            if (index == activeSlide) adHighlightColorState.value else adTextColorState.value.copy(alpha = .42f),
                                                            RoundedCornerShape(50)
                                                        )
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                if (selected == "رئيسية" && ads.any { it.placement == "ticker" }) {
                    item {
                        val tickerAds = ads.filter { it.placement == "ticker" }
                        val tickerScrollState = rememberScrollState()
                        LaunchedEffect(tickerAds.size) {
                            while (tickerAds.isNotEmpty()) {
                                if (tickerScrollState.maxValue > 0) {
                                    tickerScrollState.animateScrollTo(tickerScrollState.maxValue)
                                    tickerScrollState.scrollTo(0)
                                }
                                delay(700)
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(adBackgroundColorState.value, RoundedCornerShape(14.dp))
                                .border(1.dp, adHighlightColorState.value.copy(alpha = .48f), RoundedCornerShape(14.dp))
                                .horizontalScroll(tickerScrollState).padding(horizontal = 10.dp, vertical = 9.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            tickerAds.forEachIndexed { index, ad ->
                                if (index > 0) Text("✦", color = adHighlightColorState.value, fontSize = 12.sp)
                                val linkModifier = if (safeAdDestination(ad.targetUrl) != null) Modifier.clickable {
                                    openAdDestination(context, ad.targetUrl)
                                } else Modifier
                                Text(
                                    ad.textContent.ifBlank { ad.title },
                                    color = adTextColorState.value,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    modifier = linkModifier
                                        .background(adHighlightColorState.value.copy(alpha = .10f), RoundedCornerShape(9.dp))
                                        .padding(horizontal = 10.dp, vertical = 7.dp)
                                )
                            }
                        }
                    }
                }
                item {
                    OutlinedTextField(
                        value = searchText,
                        onValueChange = { searchText = it },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        shape = RoundedCornerShape(28.dp),
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = "بحث", tint = Gold) },
                        trailingIcon = {
                            IconButton(onClick = {
                                appliedQuery = searchText.trim()
                                if (selected == "رئيسية") selected = "تطبيقات"
                                openedApp = null
                            }) {
                                Icon(Icons.Default.ArrowForward, contentDescription = "تنفيذ البحث", tint = Gold)
                            }
                        },
                        label = { Text("ابحث عن التطبيقات والألعاب والكتب") }
                    )
                }
                if (selected != "رئيسية") {
                    if (loadingApps) {
                        item { CircularProgressIndicator(color = Gold, modifier = Modifier.size(28.dp)) }
                    } else if (apps.isEmpty()) {
                        item { Text(if (selected == "رئيسية") "ما لقينا نتائج لهالبحث." else "ما في تطبيقات منشورة بهالقسم حالياً.", color = Ink.copy(alpha = .65f)) }
                    } else {
                        items(apps.chunked(2), key = { row -> row.firstOrNull()?.id ?: "empty" }) { row ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            row.forEach { app ->
                                val isInstalled = app.packageName.isNotBlank() && runCatching {
                                    context.packageManager.getLaunchIntentForPackage(app.packageName) != null
                                }.getOrDefault(false)
                                Box(modifier = Modifier.weight(1f)) {
                                    Card(
                                        modifier = Modifier.fillMaxWidth().clickable { openedApp = app },
                                        shape = RoundedCornerShape(20.dp),
                                        colors = CardDefaults.cardColors(containerColor = StoreSurface),
                                        border = androidx.compose.foundation.BorderStroke(1.dp, Gold.copy(alpha = .28f)),
                                        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                                    ) {
                                        Column(
                                            modifier = Modifier.fillMaxWidth().padding(horizontal = 7.dp, vertical = 11.dp),
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            if (app.iconUrl.isNotBlank()) {
                                                AsyncImage(
                                                    model = app.iconUrl,
                                                    contentDescription = app.name,
                                                    modifier = Modifier.size(70.dp).clip(RoundedCornerShape(18.dp)).border(1.dp, Gold.copy(alpha = .35f), RoundedCornerShape(18.dp)),
                                                    contentScale = androidx.compose.ui.layout.ContentScale.Crop
                                                )
                                            } else {
                                                Box(Modifier.size(70.dp).background(Emerald, RoundedCornerShape(18.dp)).border(1.dp, Gold.copy(alpha = .45f), RoundedCornerShape(18.dp)), contentAlignment = Alignment.Center) {
                                                    Text(app.name.take(1), color = Gold, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                                                }
                                            }
                                            Text(
                                                app.name,
                                                color = Ink,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                maxLines = 2,
                                                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                                                minLines = 2
                                            )
                                            if (isInstalled) {
                                                Text(
                                                    "مثبّت",
                                                    color = Gold,
                                                    fontSize = 10.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    modifier = Modifier.background(Emerald, RoundedCornerShape(20.dp)).padding(horizontal = 9.dp, vertical = 3.dp)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                            repeat(2 - row.size) { Spacer(Modifier.weight(1f)) }
                        }
                    }
                    }
                }
                if (selected == "رئيسية") {
                    item {
                        if (loadingAds) {
                            CircularProgressIndicator(color = Gold, modifier = Modifier.size(26.dp))
                        } else {
                            ads.filter { it.placement in listOf("home_banner", "video", "gif", "featured") }
                                .forEach { ad ->
                                Card(
                                    colors = CardDefaults.cardColors(containerColor = adBackgroundColorState.value),
                                    shape = RoundedCornerShape(18.dp),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, adHighlightColorState.value.copy(alpha = .42f)),
                                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp).clickable {
                                        openAdDestination(context, ad.targetUrl)
                                    }
                                ) {
                                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(ad.title, color = adHighlightColorState.value, fontWeight = FontWeight.Bold)
                                            val placementLabel = when (ad.placement) {
                                                "home_banner" -> "بنر"
                                                "video" -> "فيديو"
                                                "gif" -> "GIF"
                                                else -> "مميز"
                                            }
                                            Text(
                                                placementLabel,
                                                color = adTextColorState.value,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold,
                                                modifier = Modifier
                                                    .background(adHighlightColorState.value.copy(alpha = .14f), RoundedCornerShape(20.dp))
                                                    .padding(horizontal = 9.dp, vertical = 4.dp)
                                            )
                                        }
                                        if (ad.contentType == "html" && ad.htmlCode.isNotBlank()) AdHtmlContent(ad.htmlCode)
                                        if (ad.contentType == "video" && ad.imageUrl.startsWith("https://")) AndroidView(factory = { videoContext -> android.widget.VideoView(videoContext).apply { setVideoURI(Uri.parse(ad.imageUrl)); val controls = android.widget.MediaController(videoContext); controls.setAnchorView(this); setMediaController(controls) } }, modifier = Modifier.fillMaxWidth().height(200.dp).clip(RoundedCornerShape(12.dp)), update = { video -> if (!video.isPlaying) video.start() })
                                        if ((ad.contentType == "image" || ad.contentType == "gif") && ad.imageUrl.startsWith("https://")) AsyncImage(model = ad.imageUrl, contentDescription = ad.title, modifier = Modifier.fillMaxWidth().height(if (ad.contentType == "gif") 160.dp else 170.dp).clip(RoundedCornerShape(12.dp)), contentScale = androidx.compose.ui.layout.ContentScale.Crop, imageLoader = animatedAdImageLoader)
                                        if (ad.textContent.isNotBlank()) Text(ad.textContent, color = adTextColorState.value, fontWeight = FontWeight.Medium)
                                        if (ad.description.isNotBlank()) Text(ad.description, color = adTextColorState.value.copy(alpha = .75f), fontSize = 12.sp)
                                        if (user != null && ad.id.isNotBlank()) AdRewardButton(ad, onStartAdReward, onCompleteAdReward)
                                    }
                                }
                            }
                        }
                    }
                }
                }
            }
        }
    }
    appPendingDelete?.let { app ->
        AlertDialog(
            onDismissRequest = { appPendingDelete = null },
            title = { Text("تأكيد حذف التطبيق") },
            text = { Text("سيتم حذف «${app.name}» من المتجر وإزالة ارتباطاته من مكتبات المستخدمين. لن يُحذف من الأجهزة التي ثبّته المستخدمون سابقاً.") },
            confirmButton = {
                TextButton(onClick = {
                    val target = app
                    appPendingDelete = null
                    scope.launch {
                        sectionBusy = true
                        val error = onDeleteOwnerApp(target.id)
                        val cleanupPending = error?.startsWith("CLEANUP_PENDING:") == true
                        ownerAppsMessage = if (cleanupPending) error!!.removePrefix("CLEANUP_PENDING:") else error ?: "تم حذف التطبيق من المتجر."
                        if (error == null || cleanupPending) {
                            ownerAllApps = ownerAllApps.filterNot { it.id == target.id }
                            pendingOwnerApps = pendingOwnerApps.filterNot { it.id == target.id }
                        }
                        sectionBusy = false
                    }
                }) { Text("حذف نهائياً", color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = { TextButton(onClick = { appPendingDelete = null }) { Text("إلغاء") }
            }
        )
    }

    if (authDialog) {
        AlertDialog(
            onDismissRequest = { if (!authBusy) authDialog = false },
            title = { Text(if (authCreate) "إنشاء حساب" else "تسجيل الدخول", color = HeadingColor) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (authCreate) {
                        OutlinedTextField(value = displayName, onValueChange = { displayName = it }, label = { Text("الاسم") }, singleLine = true)
                        Text("بعد إنشاء الحساب يمكنك تقديم طلب مطوّر مجاناً، وتتم الموافقة من المالك.", color = Ink, fontSize = 12.sp)
                    }
                    OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("البريد الإلكتروني") }, singleLine = true)
                    OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text("كلمة المرور") }, singleLine = true, visualTransformation = PasswordVisualTransformation())
                    authError?.let { Text(it, color = MaterialTheme.colorScheme.error, fontSize = 12.sp) }
                    TextButton(onClick = { authCreate = !authCreate; authError = null }) {
                        Text(if (authCreate) "لدي حساب — تسجيل الدخول" else "إنشاء حساب جديد")
                    }
                }
            },
            confirmButton = {
                Button(enabled = !authBusy, onClick = {
                    scope.launch {
                        authBusy = true
                        authError = if (email.isBlank() || password.length < 8 || (authCreate && displayName.trim().length < 2)) {
                            "أدخل بريداً صحيحاً وكلمة مرور من 8 خانات على الأقل، والاسم عند إنشاء الحساب."
                        } else onAuthenticate(email, password, displayName, authCreate, false)
                        authBusy = false
                        if (authError == null) { authDialog = false; selected = "رئيسية" }
                    }
                }) { Text(if (authBusy) "جارٍ..." else if (authCreate) "إنشاء الحساب" else "دخول") }
            },
            dismissButton = { TextButton(onClick = { authDialog = false }) { Text("إلغاء") } }
        )
    }
}

@Composable
private fun AdSlot(title: String, subtitle: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = StoreSurface),
        shape = RoundedCornerShape(16.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(title, color = HeadingColor, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Spacer(Modifier.height(5.dp))
            Text(subtitle, color = Ink.copy(alpha = .62f), fontSize = 12.sp)
        }
    }
}


@Composable
private fun AdHtmlContent(html: String, height: androidx.compose.ui.unit.Dp = 640.dp) {
    AndroidView(
        modifier = Modifier.fillMaxWidth().height(height),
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