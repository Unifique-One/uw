#!/usr/bin/env python3
import base64, json, os, re, sys
from pathlib import Path

ROOT = Path(os.environ.get("APP_ROOT", "/app"))
BRANDING = Path(os.environ.get("BRANDING_DIR", "/app/public/branding"))
ASSETS_JSON = BRANDING / "brand-assets.b64.json"

def read_b64(key, fallback_path):
    if ASSETS_JSON.exists():
        data = json.loads(ASSETS_JSON.read_text())
        if key in data:
            return data[key]
    return base64.b64encode(Path(fallback_path).read_bytes()).decode()

logo_color_b64 = read_b64('logo_color_svg', BRANDING / 'Bulwark_Logo_with_Lettering_Dark_Color.svg')
logo_white_b64 = read_b64('logo_white_svg', BRANDING / 'Bulwark_Logo_with_Lettering_White_and_Color.svg')
icon_b64 = read_b64('icon_svg', BRANDING / 'uw-mail-icon.svg')
favicon_b64 = read_b64('favicon_svg', BRANDING / 'favicon.svg')

logo_color_data = "data:image/svg+xml;base64," + logo_color_b64
logo_white_data = "data:image/svg+xml;base64," + logo_white_b64
icon_data = "data:image/svg+xml;base64," + icon_b64
favicon_data = "data:image/svg+xml;base64," + favicon_b64

# CSS override injected into HTML
BRAND_CSS = r'''
<style id="uw-branding-overrides">
:root, :root[data-theme="light"], body[data-theme="light"], html {
  --uw-indigo: #1C1085 !important;
  --uw-cyan: #08CFE8 !important;
  --uw-blue: #06A9EC !important;
  --uw-yellow: #FFDB00 !important;
  --background: #F4F7FB !important;
  --foreground: #182033 !important;
  --card: #FFFFFF !important;
  --card-foreground: #182033 !important;
  --popover: #FFFFFF !important;
  --popover-foreground: #182033 !important;
  --primary: #1C1085 !important;
  --primary-foreground: #FFFFFF !important;
  --secondary: #EAF2FF !important;
  --secondary-foreground: #1C1085 !important;
  --muted: #EEF3FA !important;
  --muted-foreground: #5A647A !important;
  --accent: #08CFE8 !important;
  --accent-foreground: #06202A !important;
  --destructive: #D83A56 !important;
  --destructive-foreground: #FFFFFF !important;
  --border: #D9E3F2 !important;
  --input: #D9E3F2 !important;
  --ring: #08CFE8 !important;
  --sidebar-background: #1C1085 !important;
  --sidebar-foreground: #F5F8FF !important;
  --sidebar-primary: #08CFE8 !important;
  --sidebar-primary-foreground: #06202A !important;
  --sidebar-accent: #2A3FAF !important;
  --sidebar-accent-foreground: #FFFFFF !important;
  --sidebar-border: #3149B8 !important;
  --sidebar-ring: #08CFE8 !important;
}
:root.dark, :root[data-theme="dark"], body[data-theme="dark"], .dark {
  --background: #0B1020 !important;
  --foreground: #F1F5F9 !important;
  --card: #131A2E !important;
  --card-foreground: #F1F5F9 !important;
  --popover: #131A2E !important;
  --popover-foreground: #F1F5F9 !important;
  --primary: #08CFE8 !important;
  --primary-foreground: #041018 !important;
  --secondary: #1A2442 !important;
  --secondary-foreground: #F1F5F9 !important;
  --muted: #1A2340 !important;
  --muted-foreground: #A7B3CC !important;
  --accent: #06A9EC !important;
  --accent-foreground: #FFFFFF !important;
  --border: #283149 !important;
  --input: #283149 !important;
  --ring: #08CFE8 !important;
  --sidebar-background: #0F1630 !important;
  --sidebar-foreground: #F1F5F9 !important;
  --sidebar-accent: #1E2C5C !important;
  --sidebar-border: #283149 !important;
}
body { background: var(--background) !important; color: var(--foreground) !important; }
a { color: var(--uw-blue); }
a:hover { color: var(--uw-cyan); }
button[class*="primary"], .btn-primary, [data-variant="default"] {
  background: linear-gradient(135deg, #1C1085, #2B4BCF) !important;
  color: #FFFFFF !important;
  border-color: transparent !important;
}
button[class*="primary"]:hover, .btn-primary:hover, [data-variant="default"]:hover { filter: brightness(1.07); }
:focus-visible { outline: 2px solid #08CFE8 !important; outline-offset: 2px; }
[aria-current="page"], [data-active="true"] { box-shadow: inset 3px 0 0 #08CFE8; }
* { scrollbar-width: thin; scrollbar-color: #8FA3D6 transparent; }
/* Force logo/icon via CSS as fallback */
img[src*="Bulwark_Logo_with_Lettering_Dark"], img[src*="Bulwark_Logo_Color"], img[alt*="Bulwark"], img[alt*="bulwark"] {
  content: url("__UW_LOGO_COLOR__");
}
.dark img[src*="Bulwark_Logo_with_Lettering"], :root[data-theme="dark"] img[src*="Bulwark_Logo_with_Lettering"] {
  content: url("__UW_LOGO_WHITE__");
}
img[src*="Bulwark_Favicon"], link[rel~="icon"] { content: url("__UW_ICON__"); }
</style>
<script id="uw-branding-script">
(function(){
  const LOGO_COLOR = "__UW_LOGO_COLOR__";
  const LOGO_WHITE = "__UW_LOGO_WHITE__";
  const ICON = "__UW_ICON__";
  const FAVICON = "__UW_FAVICON__";
  const APP = "Unifique Webmail";
  function replaceBrand(){
    // title
    if (document.title && document.title.includes('Bulwark')) document.title = document.title.replace(/Bulwark Webmail/g, APP).replace(/Bulwark/g,'Unifique');
    // meta
    document.querySelectorAll('meta[content*="Bulwark"]').forEach(m=>{ m.content = m.content.replace(/Bulwark Webmail/g, APP).replace(/Bulwark/g,'Unifique'); });
    // images
    document.querySelectorAll('img').forEach(img=>{
      const s = (img.getAttribute('src')||'') + ' ' + (img.getAttribute('alt')||'');
      if (/Bulwark/i.test(s) || /branding\/Bulwark_Logo/i.test(s)) {
        const dark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme')==='dark';
        if (/White|dark/i.test(s) && dark) img.src = LOGO_WHITE;
        else if (/White/i.test(img.getAttribute('src')||'')) img.src = LOGO_WHITE;
        else img.src = LOGO_COLOR;
        if (/Bulwark/i.test(img.alt||'')) img.alt = APP;
        img.removeAttribute('srcset');
      }
      if (/Bulwark_Favicon|favicon/i.test(img.getAttribute('src')||'') && /Bulwark/i.test(img.getAttribute('src')||'')) img.src = ICON;
    });
    // favicons
    document.querySelectorAll('link[rel*="icon"]').forEach(l=>{ l.href = FAVICON; l.type='image/svg+xml'; });
    document.querySelectorAll('link[rel="apple-touch-icon"]').forEach(l=>{ l.href = ICON; });
    // text nodes in common labels
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    let n; while((n=walker.nextNode())){
      if (n.nodeValue && n.nodeValue.includes('Bulwark Webmail')) n.nodeValue = n.nodeValue.replace(/Bulwark Webmail/g, APP);
    }
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', replaceBrand); else replaceBrand();
  new MutationObserver(()=>{ try{ replaceBrand(); }catch(e){} }).observe(document.documentElement,{subtree:true,childList:true,attributes:true});
})();
</script>
'''
BRAND_CSS = BRAND_CSS.replace('__UW_LOGO_COLOR__', logo_color_data).replace('__UW_LOGO_WHITE__', logo_white_data).replace('__UW_ICON__', icon_data).replace('__UW_FAVICON__', favicon_data)

def replace_in_file(path: Path):
    try:
        data = path.read_bytes()
    except Exception:
        return False
    if b'Bulwark Webmail' not in data and b'Bulwark_Favicon' not in data and b'Bulwark_Logo' not in data and (path.suffix not in ('.html','.htm') or b'<head' not in data.lower()):
        return False
    orig = data
    # name replacements (frontend visible)
    data = data.replace(b'Bulwark Webmail', b'Unifique Webmail')
    # replace logo paths with base64 data URIs in built files where safe (strings)
    repls = [
        (b'/branding/Bulwark_Logo_with_Lettering_Dark_Color.svg', logo_color_data.encode()),
        (b'/branding/Bulwark_Logo_with_Lettering_Dark_and_Color.png', logo_color_data.encode()),
        (b'/branding/Bulwark_Logo_with_Lettering_White_and_Color.svg', logo_white_data.encode()),
        (b'/branding/Bulwark_Logo_with_Lettering_White_and_Color.png', logo_white_data.encode()),
        (b'/branding/Bulwark_Logo_Color.svg', icon_data.encode()),
        (b'/branding/Bulwark_Logo_Color.png', icon_data.encode()),
        (b'/branding/Bulwark_Logo_White.svg', logo_white_data.encode()),
        (b'/branding/Bulwark_Favicon.svg', favicon_data.encode()),
    ]
    for old,new in repls:
        data = data.replace(old,new)
    # inject CSS/JS into html files
    if path.suffix in ('.html','.htm') and b'</head>' in data and b'uw-branding-overrides' not in data:
        data = data.replace(b'</head>', BRAND_CSS.encode() + b'</head>', 1)
    # also inject into server-rendered JS chunks that contain html template head markers
    if path.suffix in ('.js','.mjs') and b'</head>' in data and b'uw-branding-overrides' not in data:
        data = data.replace(b'</head>', BRAND_CSS.replace('\n',' ').encode() + b'</head>', 1)
    if data != orig:
        path.write_bytes(data)
        return True
    return False

def main():
    targets = []
    for base in [ROOT/'.next', ROOT/'public']:
        if base.exists():
            for p in base.rglob('*'):
                if p.is_file() and p.suffix in ('.js','.mjs','.html','.htm','.css','.json','.webmanifest','.svg','.txt'):
                    targets.append(p)
    changed = 0
    for p in targets:
        if replace_in_file(p):
            changed += 1
    # also patch any standalone node_modules next server files that might contain the name
    for base in [ROOT/'node_modules/next/dist']:
        if base.exists():
            for p in base.rglob('*.js'):
                try:
                    d=p.read_bytes()
                except Exception:
                    continue
                if b'Bulwark Webmail' in d:
                    p.write_bytes(d.replace(b'Bulwark Webmail', b'Unifique Webmail'))
                    changed += 1
    print(f'changed={changed}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
