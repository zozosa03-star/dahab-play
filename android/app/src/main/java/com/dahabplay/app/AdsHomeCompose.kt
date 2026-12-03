package com.dahabplay.app

import android.content.Context
import android.view.View
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.platform.ViewCompositionStrategy

/**
 * Compose host for the existing ad surface.
 *
 * This lets the Android store migrate incrementally: the existing WebView ad
 * renderer and its network/rotation lifecycle stay owned by NativeStoreActivity.
 */
object AdsHomeCompose {
    @JvmStatic
    fun create(context: Context, adContent: View): ComposeView {
        return ComposeView(context).apply {
            setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnDetachedFromWindow)
            setContent {
                MaterialTheme {
                    AdsSurface(adContent)
                }
            }
        }
    }
}

@Composable
private fun AdsSurface(adContent: View) {
    Surface(
        modifier = Modifier.fillMaxSize(),
        color = Color.Transparent
    ) {
        AndroidView(
            factory = { adContent },
            modifier = Modifier.fillMaxSize()
        )
    }
}
