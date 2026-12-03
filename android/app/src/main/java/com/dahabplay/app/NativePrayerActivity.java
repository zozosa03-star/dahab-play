package com.dahabplay.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class NativePrayerActivity extends Activity {
    private int GOLD, BG, PANEL, TEXT, MUTED;
    private static final int PRIMARY_TEXT = 0xFF201B11;
    private boolean isDarkMode = true;
    private static final int REQUEST_AUDIO = 8110;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private LinearLayout content;
    private EditText city, country;
    private TextView status, audioStatus;
    private CheckBox notifications, adhan;
    private final String[] keys = {"Fajr","Dhuhr","Asr","Maghrib","Isha"};
    private final String[] labels = {"الفجر","الظهر","العصر","المغرب","العشاء"};
    private final CheckBox[] prayerChecks = new CheckBox[5];
    private JSONObject currentTimings;

    @Override protected void onCreate(Bundle state) {
        isDarkMode = getSharedPreferences("dahab_native", MODE_PRIVATE).getBoolean("dark_mode", true);
        setTheme(isDarkMode ? R.style.AppThemeDark : R.style.AppTheme);
        super.onCreate(state);
        applyPalette();
        updateSystemBars();
        buildUi();
        loadSaved();
    }

    private void applyPalette() {
        if (isDarkMode) {
            GOLD = 0xFFD6AD55;
            BG = 0xFF073D32;
            PANEL = 0xFF0B3029;
            TEXT = 0xFFF5F4EF;
            MUTED = 0xFFBECFC7;
        } else {
            GOLD = 0xFF8C681F;
            BG = 0xFFF5F4EF;
            PANEL = 0xFFFFFFFF;
            TEXT = 0xFF073D32;
            MUTED = 0xFF5B7067;
        }
    }

    private void updateSystemBars() {
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        getWindow().getDecorView().setSystemUiVisibility(isDarkMode ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    private void buildUi() {
        updateSystemBars();
        ScrollView scroll = new ScrollView(this);
        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(18),dp(18),dp(18),dp(28));
        content.setBackgroundColor(BG);
        scroll.addView(content);
        setContentView(scroll);

        content.addView(text("مواقيت الصلاة والأذان",24,GOLD,true));
        content.addView(text("إعدادات أصلية من داخل تطبيق دهب بلاي",13,MUTED,false),space());
        city = field("المدينة");
        country = field("الدولة");
        content.addView(city,space());
        content.addView(country,space());
        content.addView(button("تحديث مواقيت الصلاة",true,v -> fetchTimings()),space());
        status = text("أدخل المدينة والدولة ثم حدّث المواقيت.",13,MUTED,false);
        content.addView(status,space());

        content.addView(text("التنبيهات",18,GOLD,true),space());
        notifications = new CheckBox(this);
        notifications.setText("تفعيل تنبيهات مواقيت الصلاة");
        styleCheck(notifications);
        content.addView(notifications,space());
        for(int i=0;i<keys.length;i++){
            prayerChecks[i]=new CheckBox(this);
            prayerChecks[i].setText("تنبيه صلاة "+labels[i]);
            styleCheck(prayerChecks[i]);
            prayerChecks[i].setChecked(true);
            content.addView(prayerChecks[i],spaceSmall());
        }

        content.addView(text("صوت الأذان",18,GOLD,true),space());
        adhan = new CheckBox(this);
        adhan.setText("تشغيل ملف الأذان عند دخول وقت الصلاة");
        styleCheck(adhan);
        content.addView(adhan,space());
        audioStatus = text(audioFile().isFile()?"يوجد ملف أذان محفوظ على الهاتف.":"لم تختر ملف أذان بعد.",13,MUTED,false);
        content.addView(audioStatus,spaceSmall());
        content.addView(button("اختيار ملف صوت الأذان",false,v -> chooseAudio()),spaceSmall());
        content.addView(button("تجربة صوت الأذان",false,v -> previewAdhan()),spaceSmall());
        content.addView(button("حذف ملف الأذان",false,v -> clearAudio()),spaceSmall());

        content.addView(button("حفظ الإعدادات",true,v -> saveSettings()),space());
        content.addView(button("أذونات الإشعارات والمنبهات",false,v -> requestPermissionsForPrayer()),spaceSmall());
        content.addView(button("العودة إلى دهب بلاي",false,v -> finish()),space());
    }

    private void loadSaved() {
        android.content.SharedPreferences p=getSharedPreferences("dahab_native_prayer",MODE_PRIVATE);
        city.setText(p.getString("city",""));
        country.setText(p.getString("country",""));
        notifications.setChecked(p.getBoolean("notifications",false));
        adhan.setChecked(p.getBoolean("adhan",false));
        for(int i=0;i<keys.length;i++) prayerChecks[i].setChecked(p.getBoolean("prayer_"+keys[i],true));
        String raw=getSharedPreferences(PrayerScheduler.PREFS,MODE_PRIVATE).getString(PrayerScheduler.DATA,null);
        if(raw!=null) try {
            JSONObject data=new JSONObject(raw);
            currentTimings=data.optJSONObject("timings");
            if(currentTimings!=null) showTimings(currentTimings);
        } catch(Exception ignored) {}
        if(!city.getText().toString().trim().isEmpty()&&!country.getText().toString().trim().isEmpty()) fetchTimings();
    }

    private void fetchTimings() {
        String c=city.getText().toString().trim(), co=country.getText().toString().trim();
        if(c.isEmpty()||co.isEmpty()) { status.setText("اكتب اسم المدينة والدولة أولاً."); return; }
        status.setText("جارٍ تحديث المواقيت…");
        final boolean[] prayerEnabled = new boolean[keys.length];
        for(int i=0;i<keys.length;i++) prayerEnabled[i]=notifications.isChecked()&&prayerChecks[i].isChecked();
        io.execute(() -> {
            HttpURLConnection connection=null;
            try {
                String date=new SimpleDateFormat("dd-MM-yyyy",Locale.US).format(new Date());
                String url="https://api.aladhan.com/v1/timingsByCity/"+date+"?city="+URLEncoder.encode(c,"UTF-8")+"&country="+URLEncoder.encode(co,"UTF-8")+"&method=3";
                connection=(HttpURLConnection)new URL(url).openConnection();
                connection.setConnectTimeout(15000); connection.setReadTimeout(20000);
                connection.setRequestProperty("Accept","application/json");
                int code=connection.getResponseCode();
                if(code<200||code>=300) throw new Exception("تعذر الاتصال بخدمة المواقيت.");
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
                try(InputStream in=connection.getInputStream()) {
                    byte[] buffer=new byte[4096]; int n;
                    while((n=in.read(buffer))!=-1) bytes.write(buffer,0,n);
                }
                JSONObject payload=new JSONObject(bytes.toString("UTF-8"));
                JSONObject data=payload.optJSONObject("data");
                JSONObject timings=data==null?null:data.optJSONObject("timings");
                if(payload.optInt("code")!=200||timings==null) throw new Exception("لم تصل مواقيت صحيحة لهذه المدينة.");
                currentTimings=timings;
                JSONObject enabled=new JSONObject();
                for(int i=0;i<keys.length;i++) enabled.put(keys[i],prayerEnabled[i]);
                JSONObject schedule=new JSONObject();
                schedule.put("timings",timings); schedule.put("enabled",enabled);
                PrayerScheduler.saveAndSchedule(this,schedule);
                runOnUiThread(() -> {
                    showTimings(timings);
                    status.setText("تم تحديث المواقيت لـ "+c+"، "+co+" · طريقة الحساب: رابطة العالم الإسلامي.");
                    getSharedPreferences("dahab_native_prayer",MODE_PRIVATE).edit().putString("city",c).putString("country",co).apply();
                });
            } catch(Exception error) {
                runOnUiThread(() -> status.setText(error.getMessage()==null?"تعذر تحديث المواقيت.":error.getMessage()));
            } finally { if(connection!=null)connection.disconnect(); }
        });
    }

    private void showTimings(JSONObject timings) {
        StringBuilder out=new StringBuilder("مواقيت اليوم: ");
        for(int i=0;i<keys.length;i++) out.append(labels[i]).append(" ").append(timings.optString(keys[i],"—")).append(i==keys.length-1?"":"  •  ");
        status.setText(out.toString());
    }

    private void saveSettings() {
        android.content.SharedPreferences.Editor e=getSharedPreferences("dahab_native_prayer",MODE_PRIVATE).edit()
            .putString("city",city.getText().toString().trim())
            .putString("country",country.getText().toString().trim())
            .putBoolean("notifications",notifications.isChecked())
            .putBoolean("adhan",adhan.isChecked());
        for(int i=0;i<keys.length;i++) e.putBoolean("prayer_"+keys[i],prayerChecks[i].isChecked());
        e.apply();
        getSharedPreferences(PrayerScheduler.PREFS,MODE_PRIVATE).edit().putBoolean("adhan_enabled",adhan.isChecked()).apply();
        if(currentTimings!=null) {
            try {
                JSONObject enabled=new JSONObject();
                for(int i=0;i<keys.length;i++) enabled.put(keys[i],notifications.isChecked()&&prayerChecks[i].isChecked());
                JSONObject schedule=new JSONObject(); schedule.put("timings",currentTimings); schedule.put("enabled",enabled);
                PrayerScheduler.saveAndSchedule(this,schedule);
            } catch(Exception ignored) {}
        }
        if(notifications.isChecked()) requestPermissionsForPrayer();
        Toast.makeText(this,"تم حفظ إعدادات الصلاة والأذان.",Toast.LENGTH_SHORT).show();
    }

    private void requestPermissionsForPrayer() {
        if(!notifications.isChecked()) return;
        if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},8111);
            return;
        }
        if(Build.VERSION.SDK_INT>=31) {
            AlarmManager manager=(AlarmManager)getSystemService(ALARM_SERVICE);
            if(manager!=null&&!manager.canScheduleExactAlarms()) {
                try { startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName()))); }
                catch(Exception ignored) {}
            }
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grantResults) {
        super.onRequestPermissionsResult(requestCode,permissions,grantResults);
        if(requestCode==8111) {
            boolean granted=grantResults.length>0&&grantResults[0]==PackageManager.PERMISSION_GRANTED;
            if(granted) {
                status.setText("تم السماح بالإشعارات.");
                if(Build.VERSION.SDK_INT>=31) {
                    AlarmManager manager=(AlarmManager)getSystemService(ALARM_SERVICE);
                    if(manager!=null&&!manager.canScheduleExactAlarms()) {
                        try { startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName()))); }
                        catch(Exception ignored) {}
                    }
                }
            } else status.setText("إذن الإشعارات غير مفعّل. يمكنك السماح به من إعدادات الهاتف.");
        }
    }

    private void chooseAudio() {
        Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE); pick.setType("audio/*");
        pick.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { startActivityForResult(pick,REQUEST_AUDIO); }
        catch(Exception e) { audioStatus.setText("تعذر فتح ملفات الهاتف."); }
    }

    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data) {
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode!=REQUEST_AUDIO||resultCode!=RESULT_OK||data==null||data.getData()==null)return;
        Uri uri=data.getData();
        String mime=getContentResolver().getType(uri);
        if(mime==null||!mime.startsWith("audio/")) { audioStatus.setText("اختر ملفاً صوتياً صالحاً."); return; }
        File target=audioFile();
        long total=0;
        try(InputStream in=getContentResolver().openInputStream(uri);FileOutputStream out=new FileOutputStream(target)) {
            if(in==null)throw new Exception("تعذر قراءة الملف.");
            byte[] buffer=new byte[8192];int n;
            while((n=in.read(buffer))!=-1) { total+=n;if(total>30L*1024L*1024L)throw new Exception("الحد الأقصى لحجم الصوت 30 ميغابايت.");out.write(buffer,0,n); }
            if(total==0)throw new Exception("الملف فارغ.");
            audioStatus.setText("تم حفظ ملف الأذان داخل التطبيق.");
        } catch(Exception e) {
            target.delete();
            audioStatus.setText(e.getMessage()==null?"تعذر حفظ الملف الصوتي.":e.getMessage());
        }
    }

    private void previewAdhan() {
        if(!audioFile().isFile()||audioFile().length()==0) { audioStatus.setText("اختر ملف أذان أولاً."); return; }
        try {
            Intent play=new Intent(this,AdhanPlaybackService.class);
            if(Build.VERSION.SDK_INT>=26)startForegroundService(play);else startService(play);
            audioStatus.setText("بدأ تشغيل تجربة الأذان.");
        } catch(Exception e) { audioStatus.setText("تعذر تشغيل ملف الأذان."); }
    }

    private void clearAudio() {
        boolean deleted=!audioFile().exists()||audioFile().delete();
        audioStatus.setText(deleted?"تم حذف ملف الأذان.":"تعذر حذف ملف الأذان.");
        if(deleted) getSharedPreferences(PrayerScheduler.PREFS,MODE_PRIVATE).edit().putBoolean("adhan_enabled",false).apply();
    }

    private File audioFile() { return new File(getFilesDir(),"adhan_audio"); }
    private void styleCheck(CheckBox c) { c.setTextColor(TEXT); c.setButtonTintList(android.content.res.ColorStateList.valueOf(0xFFDAB14E)); }
    private EditText field(String hint) { EditText e=new EditText(this);e.setSingleLine(true);e.setHint(hint);e.setTextColor(TEXT);e.setHintTextColor(MUTED);e.setPadding(dp(12),0,dp(12),0);e.setBackgroundColor(PANEL);return e; }
    private TextView text(String value,int size,int color,boolean bold) { TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);if(bold)t.setTypeface(null,1);return t; }
    private Button button(String value,boolean primary,View.OnClickListener click) { Button b=new Button(this);b.setText(value);b.setAllCaps(false);b.setTextColor(primary?PRIMARY_TEXT:TEXT);b.setBackgroundColor(primary?GOLD:PANEL);b.setOnClickListener(click);return b; }
    private LinearLayout.LayoutParams space() { LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.setMargins(0,dp(10),0,dp(5));return p; }
    private LinearLayout.LayoutParams spaceSmall() { LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.setMargins(0,dp(3),0,dp(2));return p; }
    private int dp(int v) { return (int)(v*getResources().getDisplayMetrics().density+0.5f); }
    @Override protected void onResume() {
        super.onResume();
        PrayerScheduler.restore(this);
    }

    @Override protected void onDestroy() { io.shutdownNow();super.onDestroy(); }
}
