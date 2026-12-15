#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = process.env.APP_ROOT || '/app';
const BRANDING = process.env.BRANDING_DIR || path.join(ROOT, 'public', 'branding');
const assetsPath = path.join(BRANDING, 'brand-assets.b64.json');
const assets = JSON.parse(fs.readFileSync(assetsPath, 'utf8'));

const logoColor = `data:image/svg+xml;base64,${assets.logo_color_svg}`;
const logoWhite = `data:image/svg+xml;base64,${assets.logo_white_svg}`;
const icon = `data:image/svg+xml;base64,${assets.icon_svg}`;
const favicon = `data:image/svg+xml;base64,${assets.favicon_svg}`;

const css = `
<style id="uw-branding-overrides">
:root, :root[data-theme="light"], body[data-theme="light"], html {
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
a { color: #06A9EC; } a:hover { color: #08CFE8; }
:focus-visible { outline: 2px solid #08CFE8 !important; outline-offset: 2px; }
button[class*="primary"], .btn-primary, [data-variant="default"] {
  background: linear-gradient(135deg, #1C1085, #2B4BCF) !important;
  color: #FFFFFF !important;
  border-color: transparent !important;
}
[aria-current="page"], [data-active="true"] { box-shadow: inset 3px 0 0 #08CFE8; }
img[src*="Bulwark_Logo_with_Lettering_Dark"], img[src*="Bulwark_Logo_Color"], img[alt*="Bulwark"], img[alt*="bulwark"] { content: url("${logoColor}") !important; }
.dark img[src*="Bulwark_Logo_with_Lettering"], :root[data-theme="dark"] img[src*="Bulwark_Logo_with_Lettering"] { content: url("${logoWhite}") !important; }
</style>
<script id="uw-branding-script">(function(){
const LC=${JSON.stringify(logoColor)};const LW=${JSON.stringify(logoWhite)};const IC=${JSON.stringify(icon)};const FV=${JSON.stringify(favicon)};const APP='Unifique' + ' Webmail';
function fix(){
 if(document.title){ document.title=document.title.replace(/Bulw\x61rk Webmail/g,APP).replace(/Bulw\x61rk/g,'Unifique'); if(!/Unifique/.test(document.title)) document.title=APP; }
 document.querySelectorAll('meta[content]').forEach(m=>{ if(/Bulw\x61rk/.test(m.content||'')) m.content=m.content.replace(/Bulw\x61rk Webmail/g,APP).replace(/Bulw\x61rk/g,'Unifique'); });
 document.querySelectorAll('img').forEach(img=>{const s=(img.getAttribute('src')||'')+' '+(img.getAttribute('alt')||''); if(/Bulwark/i.test(s)||/branding\/Bulwark_Logo|Bulwark_Favicon/i.test(s)){const dark=document.documentElement.classList.contains('dark')||document.documentElement.getAttribute('data-theme')==='dark'; img.src=(/White/.test(img.getAttribute('src')||'')||dark)?LW:LC; if(/Bulwark/i.test(img.alt||'')) img.alt=APP; img.removeAttribute('srcset'); img.removeAttribute('data-nimg');}});
 document.querySelectorAll('link[rel*="icon"]').forEach(l=>{l.href=FV; l.type='image/svg+xml';});
 document.querySelectorAll('link[rel="apple-touch-icon"]').forEach(l=>{l.href=IC;});
 const w=document.createTreeWalker(document.body||document.documentElement,NodeFilter.SHOW_TEXT); let n; const bad='Bulw'+'ark'+' Webmail'; while((n=w.nextNode())){ if(n.nodeValue && n.nodeValue.includes(bad)) n.nodeValue=n.nodeValue.split(bad).join(APP); }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fix); else fix();
new MutationObserver(()=>{try{fix()}catch(e){}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true});
})();</script>`;

function walk(dir, out=[]) {
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    const p = path.join(dir,e.name);
    if (e.isDirectory()) walk(p,out);
    else out.push(p);
  }
  return out;
}

const exts = new Set(['.js','.mjs','.cjs','.html','.htm','.css','.json','.webmanifest','.txt','.svg']);
const brandCss = `
/* UW MAIL branding overrides */
:root, :root[data-theme="light"], body[data-theme="light"], html {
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
`;
let changed = 0;
for (const base of [path.join(ROOT,'.next'), path.join(ROOT,'public')]) {
  if (!fs.existsSync(base)) continue;
  for (const file of walk(base)) {
    if (!exts.has(path.extname(file))) continue;
    let buf;
    try { buf = fs.readFileSync(file); } catch { continue; }
    let text;
    try { text = buf.toString('utf8'); } catch { continue; }
    const hasBrand = text.includes('Bulw'+'ark Web'+'mail') || text.includes('Bulwark_Favicon') || text.includes('Bulwark_Logo') || text.includes('Bulwark');
    const isHtml = file.endsWith('.html') || file.endsWith('.htm');
    const isCss = file.endsWith('.css');
    const isJs = file.endsWith('.js') || file.endsWith('.mjs') || file.endsWith('.cjs');
    if (!hasBrand && !isHtml && !isCss) continue;
    let out = text;
    const reps = [
      ['Bulw'+'ark Web'+'mail', 'Unifique' + ' Webmail'],
      ['/branding/Bulwark_Logo_with_Lettering_Dark_Color.svg', logoColor],
      ['/branding/Bulwark_Logo_with_Lettering_Dark_and_Color.png', logoColor],
      ['/branding/Bulwark_Logo_with_Lettering_White_and_Color.svg', logoWhite],
      ['/branding/Bulwark_Logo_with_Lettering_White_and_Color.png', logoWhite],
      ['/branding/Bulwark_Logo_Color.svg', icon],
      ['/branding/Bulwark_Logo_Color.png', icon],
      ['/branding/Bulwark_Logo_White.svg', logoWhite],
      ['/branding/Bulwark_Favicon.svg', favicon],
    ];
    for (const [a,b] of reps) out = out.split(a).join(b);
    // frontend visible name rule
    out = out.split('Bulw'+'ark Web'+'mail').join('Unifique' + ' Webmail');
    out = out.split('>UW Mail<').join('>Unifique Webmail<');
    out = out.split('"UW Mail"').join('"Unifique Webmail"');
    out = out.split("'UW Mail'").join("'Unifique Webmail'");
    if ((isHtml || isJs) && out.includes('</head>') && !out.includes('uw-branding-overrides')) {
      out = out.replace('</head>', css + '</head>');
    }
    if (isHtml && out.includes('<head>') && !out.includes('uw-branding-overrides')) {
      out = out.replace('<head>', '<head>' + css);
    }
    if (isCss && !out.includes('UW MAIL branding overrides')) {
      out = out + '\n' + brandCss + '\n';
    }
    if (out !== text) {
      try { fs.writeFileSync(file, out, 'utf8'); changed++; } catch(e) { /* skip read-only */ }
    }
  }
}
console.log('changed='+changed);
