package io.github.celtill0s.sommets3000;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;

/**
 * Mode invité hors ligne : le site (static/, embarqué dans les assets de l'APK) servi
 * par l'appli elle-même, sans serveur. Seules les deux routes dont la page a besoin pour un invité
 * sont simulées : /api/me (rôle invité) et /mountains.json (catalogue seul, comme le serveur).
 * Origine https réservée aux contenus locaux d'Android : contexte sécurisé (géolocalisation).
 */
final class LocalSite {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;

    private static final Map<String, String> TYPES = Map.ofEntries(
            Map.entry("html", "text/html"), Map.entry("js", "text/javascript"),
            Map.entry("css", "text/css"), Map.entry("json", "application/json"),
            Map.entry("webmanifest", "application/manifest+json"), Map.entry("svg", "image/svg+xml"),
            Map.entry("png", "image/png"), Map.entry("jpg", "image/jpeg"), Map.entry("webp", "image/webp"),
            Map.entry("ico", "image/x-icon"), Map.entry("woff2", "font/woff2"), Map.entry("gpx", "application/gpx+xml"));

    private static final Set<String> TEXT = Set.of("html", "js", "css", "json", "webmanifest", "svg");

    private LocalSite() {}

    static boolean handles(Uri uri) {
        return HOST.equalsIgnoreCase(uri.getHost()) && "https".equals(uri.getScheme());
    }

    static WebResourceResponse serve(AssetManager assets, Uri uri) {
        String path = uri.getPath() == null ? "/" : uri.getPath();
        if (path.equals("/api/me")) return json(200, "{\"username\":\"invité\",\"role\":\"guest\",\"local\":true}");
        if (path.equals("/") || path.equals("/index.html")) path = "/index.html";
        else if (path.equals("/legal")) path = "/legal.html";
        else if (path.equals("/sw.js") || path.startsWith("/api/")) return json(404, "{\"error\":\"hors ligne\"}");
        if (path.contains("..")) return json(404, "{}");
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
        try {
            WebResourceResponse r = new WebResourceResponse(TYPES.getOrDefault(ext, "application/octet-stream"),
                    TEXT.contains(ext) ? "utf-8" : null, assets.open(path.substring(1)));
            r.setResponseHeaders(Map.of("Cache-Control", "no-cache"));
            return r;
        } catch (IOException e) {
            return json(404, "{\"error\":\"introuvable\"}");
        }
    }

    private static WebResourceResponse json(int status, String body) {
        return new WebResourceResponse("application/json", "utf-8", status, status == 200 ? "OK" : "Not Found",
                Map.of("Cache-Control", "no-store"), new ByteArrayInputStream(body.getBytes(StandardCharsets.UTF_8)));
    }
}
