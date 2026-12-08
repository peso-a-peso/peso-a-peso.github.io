package io.github.pesoapeso;

import android.content.res.Configuration;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// La página pregunta al arrancar si el teléfono está en modo oscuro
@CapacitorPlugin(name = "Tema")
public class TemaPlugin extends Plugin {
    @PluginMethod
    public void get(PluginCall call) {
        int modo = getContext().getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        JSObject r = new JSObject();
        r.put("dark", modo == Configuration.UI_MODE_NIGHT_YES);
        call.resolve(r);
    }
}
