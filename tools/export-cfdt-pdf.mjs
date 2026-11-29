import fs from 'node:fs';
import vm from 'node:vm';
import { chromium } from 'playwright';

const base='apercu-cfdt-refonte/';
const doc=fs.readFileSync(base+'index.html','utf8');
const read=fs.readFileSync(base+'reader.js','utf8');
const scripts=[...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
const ctx={window:{}};
for(const script of scripts) vm.runInNewContext(script,ctx,{timeout:5000});
const pages=ctx.window.CAHIER_PAGES;
if(!Array.isArray(pages)||pages.length!==32)throw Error('32 sections historiques attendues');
const match=read.match(/const groups=(\[[^\n]+\]);/);
if(!match)throw Error('Ordre des sections introuvable');
const order=[...new Set(JSON.parse(match[1]).flat())];
if(order.length!==32||order.some(i=>i<0||i>31))throw Error('Sommaire incohérent');
const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const sections=order.map(i=>({i,k:pages[i][0],title:pages[i][1],html:pages[i][2],source:pages[i][3]||''}));
const toc=sections.map((s,n)=>'<li><a href="#section-'+s.i+'"><span>'+String(n+1).padStart(2,'0')+'</span> '+esc(s.title)+'</a></li>').join('');
const body=sections.map(s=>'<article id="section-'+s.i+'"><p class="eyebrow">'+esc(s.k)+'</p><h2>'+esc(s.title)+'</h2>'+s.html+(s.source?'<p class="source"><b>SOURCE</b> <a href="'+esc(s.source)+'">'+esc(s.source.replace(/^https?:\/\//,''))+'</a></p>':'')+'</article>').join('');
const style=[
'@page{size:A4;margin:20mm 18mm 19mm}',
'html{font:10.5pt/1.58 Arial,sans-serif;color:#26343A;print-color-adjust:exact;-webkit-print-color-adjust:exact}',
'body{margin:0;background:#F9F6F0}',
'*,*:before,*:after{box-sizing:border-box}',
'a{color:#14536B;overflow-wrap:anywhere}',
'h1,h2,h3{font-family:Georgia,serif;break-after:avoid}',
'p{margin:0 0 11pt;orphans:3;widows:3}',
'.cover{height:252mm;break-after:page;page-break-after:always;padding:28mm 19mm 20mm;background:linear-gradient(145deg,#17313D,#2C4A4D);color:#FFF5E7}',
'.cover .brand{font:bold 10pt/1.5 Arial,sans-serif;color:#EACB94;letter-spacing:2.3px}',
'.cover .rule{height:2px;width:62px;background:#EACB94;margin:32mm 0 16mm}',
'.cover h1{font-size:41pt;line-height:1.13;color:#FFF5E7;margin:0 0 12mm}',
'.cover h1 em{display:block;color:#EDCFA3;font-weight:400}',
'.cover .deck{font:italic 18pt/1.5 Georgia,serif;color:#F4D6A9;margin-bottom:32mm}',
'.cover .author{font:bold 10pt Arial,sans-serif;letter-spacing:1.3px;color:#FFF2DA}',
'.cover .date{font:10pt Arial,sans-serif;color:#E1CBAB}',
'.toc{break-after:page;page-break-after:always}',
'.toc .eyebrow{font:bold 9pt Arial,sans-serif;letter-spacing:1.5px;color:#8A6536}',
'.toc h2{font-size:29pt;color:#1B3B45;margin:6mm 0}',
'.toc .explain{margin:4mm 0 10mm;color:#4D5955}',
'.toc ol{list-style:none;padding:0;columns:2;column-gap:13mm}',
'.toc li{break-inside:avoid;border-bottom:1px solid #D9CBB8;padding-bottom:6px;margin-bottom:7px;line-height:1.38}',
'.toc li a{text-decoration:none;color:#26343A;font-size:9.5pt}',
'.toc li span{color:#A4783D;font-weight:bold;margin-right:5px}',
'article{break-inside:auto;margin:0 0 11mm}',
'article+article{border-top:1px solid #D9CBB8;padding-top:6mm}',
'article .eyebrow{font:bold 8.2pt Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;color:#7B5731;margin:0 0 3mm}',
'article h2{font-size:20pt;line-height:1.25;color:#1B3B45;margin:0 0 4mm}',
'article h3{font-size:13pt;color:#28434A}',
'article p,article li{font-size:10pt;line-height:1.62}',
'article li{break-inside:avoid}',
'article strong{color:#23414A}',
'article .note,article blockquote,article .closing{background:#EEE5D6;color:#563C24;border-left:3px solid #947044;padding:3mm 5mm;break-inside:avoid;margin:4mm 0 5mm}',
'article blockquote{font:italic 14pt/1.5 Georgia,serif}',
'article blockquote *{color:#563C24!important}',
'article .source{font-size:8.2pt;border-top:1px solid #D9CBB8;padding-top:3mm;overflow-wrap:anywhere;break-inside:avoid}',
'.source b{font-size:7.5pt;color:#8E6C42;letter-spacing:1px}',
'.timeline{border-left:2px solid #9D7B53;padding-left:4mm}',
'.timeline>div{break-inside:avoid;padding:0 0 2.5mm}',
'.split>div{background:#F0E7DB;border-left:2px solid #B18A57;padding:3mm 4mm;margin-bottom:3mm;break-inside:avoid}',
'.ballot-card{border:2px solid #B18A57;padding:5mm;break-inside:avoid}',
'.stat{font:700 24pt Georgia,serif;color:#235668}',
'.years{font:700 16pt Georgia,serif;color:#8F6837}',
'.sources li{font-size:9pt}',
'img{max-width:100%;height:auto}'
].join('\n');
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>CFDT : la séparation — Les Cahiers</title><style>'+style+'</style></head><body>'+
'<header class="cover"><p class="brand">LES CAHIERS · HISTOIRE · SOURCES · ANALYSE</p><div class="rule"></div><h1>CFDT : <em>la séparation</em></h1><p class="deck">Du syndicalisme chrétien à la liberté de conscience.</p><p class="author">THIERRY GIBERT</p><p class="date">Étude historique et documentaire · Édition de travail · Novembre 2026</p></header>'+
'<section class="toc"><p class="eyebrow">PARCOURS HISTORIQUE</p><h2>Sommaire</h2><p class="explain">32 sections issues du cahier feuilletable. Chaque entrée du sommaire ouvre le passage correspondant et les références conservent leurs liens.</p><ol>'+toc+'</ol></section><main>'+body+'</main></body></html>';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:900}});
 await page.setContent(html,{waitUntil:'load'});
 if(await page.locator('article').count()!==32)throw Error('Sections manquantes');
 const dest=base+'cfdt-la-separation-edition-documentaire.pdf';
 await page.pdf({path:dest,format:'A4',printBackground:true,displayHeaderFooter:true,preferCSSPageSize:true,tagged:true,outline:true,
 margin:{top:'20mm',bottom:'19mm',left:'18mm',right:'18mm'},
 headerTemplate:'<div></div>',
 footerTemplate:'<div style="font:9px Arial;color:#705334;width:100%;margin:0 18mm;display:flex;justify-content:space-between;border-top:1px solid #D9CBB8;padding-top:5px"><span>THIERRY GIBERT · CFDT : LA SÉPARATION</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
 });
 const size=fs.statSync(dest).size;
 if(size<25000)throw Error('PDF suspect, moins de 25 Ko');
 console.log(JSON.stringify({pdf:dest,bytes:size,sections:32,sources:sections.filter(s=>s.source).length}));
}finally{await browser.close()}