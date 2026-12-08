package io.github.pesoapeso;

import android.content.res.Configuration;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(TemaPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    // Cuando el teléfono pasa a modo claro u oscuro con la app abierta, le avisamos a la página
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        avisarModoOscuro(newConfig);
    }

    @Override
    public void onResume() {
        super.onResume();
        avisarModoOscuro(getResources().getConfiguration());
    }

    private void avisarModoOscuro(Configuration config) {
        boolean oscuro = (config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        if (getBridge() == null) return;
        WebView web = getBridge().getWebView();
        if (web == null) return;
        web.post(() -> web.evaluateJavascript("window.dispatchEvent(new CustomEvent('sysdark',{detail:" + oscuro + "}))", null));
    }
}
