"""Records the Wildcat Run Club promo video.

Needs: python playwright (+ `playwright install chromium`), numpy, ffmpeg, node/npx.
Run from anywhere:  python tools/promo/record.py
Output: tools/promo/out/wildcat-promo.mp4 (git-ignored)
The Tailwind CDN is replaced with a locally built stylesheet so recording works offline.
"""
import re, asyncio, glob, os, shutil, subprocess, sys, time, base64, wave
import numpy as np
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = HERE / "out"
SITE = f"file://{ROOT}/index.html"
ICON = f"file://{ROOT}/assets/apple-touch-icon.png"
FINAL = OUT / "wildcat-promo.mp4"

OVERLAY_JS = r"""
(() => {
  if (window.__promo) return;
  const css = document.createElement('style');
  css.textContent = `
  #toast-container{display:none!important}
  #promo-cap{position:fixed;left:0;right:0;bottom:0;height:92px;padding:16px 40px;background:linear-gradient(0deg,rgba(2,12,8,.97),rgba(2,12,8,.88));
    border-top:2px solid #34d399;z-index:99990;color:#fff;font-family:Inter,Arial,sans-serif;transform:translateY(100%);transition:transform .6s cubic-bezier(.22,1,.36,1)}
  #promo-cap.on{transform:translateY(0)}
  #promo-cap .k{display:flex;justify-content:space-between;font-size:14px;font-weight:800;letter-spacing:.12em;color:#6ee7b7;text-transform:uppercase}
  #promo-cap .k span:last-child{font-size:11px;color:#cbd5e1}
  #promo-cap .t{margin-top:8px;font-size:25px;font-weight:800}
  #promo-spot{position:fixed;z-index:99991;pointer-events:none;border:3px solid #facc15;border-radius:18px;opacity:0;
    box-shadow:0 0 0 4000px rgba(2,10,6,.62),0 0 32px 6px rgba(250,204,21,.55);
    transition:left .65s cubic-bezier(.6,0,.2,1),top .65s cubic-bezier(.6,0,.2,1),width .65s cubic-bezier(.6,0,.2,1),height .65s cubic-bezier(.6,0,.2,1),opacity .4s}
  #promo-spot.on{opacity:1;animation:spotp 1.4s ease-in-out infinite}
  @keyframes spotp{50%{border-color:#fde68a}}
  #promo-bub{position:fixed;z-index:99992;pointer-events:none;width:340px;padding:16px 18px;border-radius:20px;color:#fff;font-family:Inter,Arial,sans-serif;
    background:linear-gradient(135deg,#0b3a24,#06180f);border:2px solid #34d399;box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 30px rgba(52,211,153,.35);
    opacity:0;transform:scale(.4);transform-origin:var(--ox,50%) var(--oy,0%)}
  #promo-bub.pop{animation:pop .55s cubic-bezier(.34,1.56,.64,1) forwards}
  #promo-bub.out{animation:pout .25s ease-in forwards}
  @keyframes pop{to{opacity:1;transform:scale(1)}}
  @keyframes pout{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(.7)}}
  #promo-bub .h{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:800}
  #promo-bub .n{width:28px;height:28px;border-radius:50%;background:#facc15;color:#052015;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center}
  #promo-bub .d{margin-top:8px;font-size:15px;line-height:1.35;color:#d1fae5}
  #promo-bub:after{content:'';position:absolute;left:var(--ax,50%);width:18px;height:18px;background:#0a2a1b;border:2px solid #34d399;transform:translateX(-50%) rotate(45deg)}
  #promo-bub.below:after{top:-11px;border-right:0;border-bottom:0}
  #promo-bub.above:after{bottom:-11px;border-left:0;border-top:0}
  #promo-intro{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;pointer-events:none;transform:scale(1.07);filter:blur(6px);transition:opacity .8s ease,transform 1s cubic-bezier(.22,1,.36,1),filter .8s ease;
    background:radial-gradient(circle at 30% 30%,#1a6b47 0,#052015 45%,#020c08 100%);background-size:160% 160%;animation:drift 9s ease-in-out infinite alternate;
    color:#fff;font-family:Inter,Arial,sans-serif;text-align:center;overflow:hidden}
  #promo-intro.on{opacity:1;transform:none;filter:none}
  #promo-intro:before{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(52,211,153,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(52,211,153,.07) 1px,transparent 1px);background-size:56px 56px;
    -webkit-mask-image:radial-gradient(circle at 50% 50%,#000 0,transparent 70%);mask-image:radial-gradient(circle at 50% 50%,#000 0,transparent 70%);animation:grid 12s linear infinite}
  @keyframes grid{to{background-position:56px 56px}}
  #promo-intro .ghost{position:absolute;right:4%;top:-4%;font-size:380px;font-weight:900;line-height:1;color:transparent;-webkit-text-stroke:2px rgba(52,211,153,.22);opacity:0;transform:translateX(80px);animation:ghost 1.4s cubic-bezier(.22,1,.36,1) .1s forwards}
  @keyframes ghost{to{opacity:1;transform:none}}
  #promo-intro .orb{position:absolute;border-radius:50%;filter:blur(70px);opacity:.5;animation:orb 7s ease-in-out infinite alternate}
  @keyframes orb{to{transform:translate(60px,-40px) scale(1.25)}}
  #promo-intro h1:after{content:'';display:block;height:4px;margin:16px auto 0;border-radius:3px;width:0;background:linear-gradient(90deg,#10b981,#facc15);box-shadow:0 0 18px #facc15;animation:ul 1s cubic-bezier(.22,1,.36,1) .6s forwards}
  @keyframes ul{to{width:200px}}
  #promo-intro .kk{opacity:0;animation:up .8s cubic-bezier(.22,1,.36,1) forwards}
  #promo-intro p,#promo-intro em{opacity:0;animation:up .9s cubic-bezier(.22,1,.36,1) 1.1s forwards}
  @keyframes drift{from{background-position:0% 0%}to{background-position:100% 100%}}
  #promo-intro .kk{color:#facc15;font-weight:800;letter-spacing:.22em;font-size:18px}
  #promo-intro h1{font-size:52px;margin:22px 0 38px;font-weight:800;text-transform:uppercase;text-shadow:0 0 30px rgba(52,211,153,.55)}
  #promo-intro h1 span,#promo-intro .big span{display:inline-block;opacity:0;animation:chr .7s cubic-bezier(.22,1,.36,1) forwards}
  @keyframes chr{from{opacity:0;transform:translateY(34px) scale(.8);filter:blur(10px)}to{opacity:1;transform:none;filter:none}}
  #promo-intro .row{display:flex;gap:26px;min-height:210px}
  #promo-intro .c{position:relative;overflow:hidden;width:260px;padding:26px 12px;border:1px solid rgba(110,231,183,.35);border-radius:26px;background:linear-gradient(160deg,rgba(18,70,48,.85),rgba(4,24,15,.92));backdrop-filter:blur(8px);box-shadow:0 18px 40px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.12);opacity:0;transform:translateY(60px) rotateX(35deg) scale(.85);transform-origin:50% 100%}
  #promo-intro .row{perspective:900px}
  #promo-intro .c:after{content:'';position:absolute;top:0;bottom:0;width:60px;left:-100px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.28),transparent);transform:skewX(-18deg);animation:shine 1.1s ease-out var(--sd,1s) forwards}
  #promo-intro .c:nth-child(2){--sd:1.2s}#promo-intro .c:nth-child(3){--sd:1.4s}
  @keyframes shine{to{left:340px}}
  #promo-intro.on .c{animation:up 1s cubic-bezier(.16,1,.3,1) forwards,pulse 2.6s ease-in-out 1.4s infinite}
  #promo-intro.on .c:nth-child(2){animation-delay:.25s,1.6s}
  #promo-intro.on .c:nth-child(3){animation-delay:.5s,1.8s}
  @keyframes up{to{opacity:1;transform:none}}
  #promo-intro .c b{font-size:22px}
  #promo-intro .bd{display:flex;flex-direction:column;align-items:center;width:150px;opacity:0;animation:bdin .9s cubic-bezier(.16,1,.3,1) forwards,flt 3.4s ease-in-out 1.2s infinite}
  @keyframes bdin{from{opacity:0;transform:translateY(50px) rotateY(-180deg) scale(.4)}to{opacity:1;transform:none}}
  #promo-intro .bd svg{filter:drop-shadow(0 0 16px rgba(250,204,21,.55))}
  #promo-intro .bd b{margin-top:10px;font-size:15px;line-height:1.2}
  #promo-intro .bd.big svg{filter:drop-shadow(0 0 36px rgba(250,204,21,.95))}
  #promo-intro .bds{display:flex;flex-wrap:wrap;justify-content:center;gap:22px 18px;max-width:1100px}
  #promo-intro .plus{font-size:44px;font-weight:900;color:#facc15;opacity:0;animation:up .6s ease forwards}
  @keyframes pulse{50%{box-shadow:0 0 34px rgba(52,211,153,.4);border-color:#34d399}}
  #promo-intro .c b{display:block;font-size:20px;margin:12px 0 6px}
  #promo-intro .c small{color:#bfe5d1;font-size:14px}
  #promo-intro .c i{font-style:normal;display:flex;justify-content:center;align-items:center;height:96px;animation:flt 3.2s ease-in-out infinite}
  #promo-intro .c i svg{animation:flip 1s cubic-bezier(.22,1,.36,1) both;filter:drop-shadow(0 0 14px rgba(250,204,21,.5))}
  @keyframes flt{50%{transform:translateY(-7px)}}
  @keyframes flip{from{transform:rotateY(-180deg) scale(.5);opacity:0}to{transform:none;opacity:1}}
  #promo-intro p{margin:34px 0 18px;font-size:21px;color:#d1fae5}
  #promo-intro em{font-style:normal;font-size:12px;font-weight:800;letter-spacing:.12em;color:#e2e8f0;text-transform:uppercase}
  #promo-intro img{width:120px;height:120px;border-radius:28px;margin-bottom:26px;box-shadow:0 0 50px rgba(52,211,153,.45)}
  #promo-intro .big{font-size:60px;font-weight:800;letter-spacing:.04em;text-transform:uppercase}
  #promo-intro .sub{color:#6ee7b7;letter-spacing:.3em;font-weight:800;font-size:18px;margin-top:14px;text-transform:uppercase}
  .pt{position:absolute;bottom:-20px;border-radius:50%;background:radial-gradient(circle,#fde68a,rgba(250,204,21,0));animation:rise linear infinite;opacity:0}
  @keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:.8}100%{transform:translateY(-780px);opacity:0}}
  #promo-wipe{position:fixed;top:-10%;bottom:-10%;width:60%;left:-70%;z-index:100001;pointer-events:none;transform:skewX(-14deg);
    background:linear-gradient(90deg,rgba(52,211,153,0),rgba(52,211,153,.9) 45%,#facc15 50%,rgba(52,211,153,.9) 55%,rgba(52,211,153,0))}
  #promo-wipe.go{animation:wipe 1.1s cubic-bezier(.65,0,.35,1)}
  @keyframes wipe{from{left:-70%}to{left:130%}}
  #promo-prog{position:fixed;top:0;left:0;height:5px;width:0;z-index:100002;background:linear-gradient(90deg,#10b981,#facc15);box-shadow:0 0 12px #facc15;transition:width 1.2s ease}`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend',
    '<div id="promo-cap"><div class="k"><span id="pk"></span><span>DESKTOP PREVIEW • DEMO DATA</span></div><div class="t" id="pt"></div></div>' +
    '<div id="promo-spot"></div><div id="promo-bub"></div><div id="promo-intro"></div><div id="promo-wipe"></div><div id="promo-prog"></div>');
  const $ = id => document.getElementById(id);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.__promo = {
    caption(){ },  // bottom banner disabled; callout popups carry the messaging
    intro(html){ const e = $('promo-intro'); if(html === null){ e.classList.remove('on'); return; }
      e.classList.remove('on'); let pts = '';
      for(let i=0;i<30;i++){ const sz=3+Math.random()*7; pts += `<div class="pt" style="left:${Math.random()*100}%;width:${sz}px;height:${sz}px;animation-duration:${4+Math.random()*5}s;animation-delay:${Math.random()*4}s"></div>`; }
      e.innerHTML = html + '<div class="orb" style="left:8%;top:12%;width:340px;height:340px;background:#10b981"></div><div class="orb" style="right:6%;bottom:6%;width:300px;height:300px;background:#facc15;opacity:.28;animation-delay:-3s"></div>' + pts; void e.offsetWidth; e.classList.add('on'); },
    wipe(){ const w = $('promo-wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); },
    prog(p){ $('promo-prog').style.width = p + '%'; },
    async callout(sel, n, title, text){
      const el = document.querySelector(sel); if(!el) return false;
      const sp = $('promo-spot'), bub = $('promo-bub');
      bub.classList.remove('pop'); bub.classList.add('out'); await wait(220);
      let r = el.getBoundingClientRect();
      if(r.top < 110 || r.top > 380 || r.bottom > 600) { window.scrollBy(0, r.top - (r.height > 360 ? 110 : 150)); await wait(120); r = el.getBoundingClientRect(); }
      const top = Math.max(r.top, 78), bottom = Math.min(r.bottom, top + 380, 610);
      const pad = 10, L = Math.max(10, r.left - pad), W = Math.min(innerWidth - 20 - L, r.width + pad * 2), T = top - pad, H = bottom - top + pad * 2;
      sp.classList.add('on'); sp.style.cssText += `;left:${L}px;top:${T}px;width:${W}px;height:${H}px`;
      bub.innerHTML = `<div class="h"><span class="n">${n}</span>${title}</div><div class="d">${text}</div>`;
      const bw = 340, bh = 110, cx = Math.min(Math.max(L + W / 2, bw / 2 + 16), innerWidth - bw / 2 - 16);
      let below = T + H + 22 + bh < 630, y = below ? T + H + 22 : Math.max(86, T - bh - 22);
      if(!below && T - bh - 22 < 86) { y = Math.min(T + H - bh - 20, 500); below = true; }
      bub.className = below ? 'below' : 'above';
      bub.style.left = (cx - bw / 2) + 'px'; bub.style.top = y + 'px';
      bub.style.setProperty('--ax', (L + W / 2 - (cx - bw / 2)) + 'px'); bub.style.setProperty('--ax', Math.min(Math.max(L + W / 2 - (cx - bw / 2), 30), bw - 30) + 'px');
      bub.style.setProperty('--oy', below ? '0%' : '100%');
      await wait(450); void bub.offsetWidth; bub.classList.add('pop'); return true;
    },
    async calloutHide(){ $('promo-bub').classList.remove('pop'); $('promo-bub').classList.add('out'); $('promo-spot').classList.remove('on'); await wait(300); }
  };
})();
"""


ANN_JS = r"""
(() => {
  if (window.__ann) return;
  const css = document.createElement('style');
  css.textContent = `
  #ann{position:fixed;inset:0;z-index:100003;background:#f1f3f4;font-family:Arial,Helvetica,sans-serif;overflow:hidden;opacity:0;transition:opacity .5s}
  #ann.on{opacity:1}
  #ann .top{height:92px;background:#fff;border-bottom:1px solid #dadce0;padding:10px 18px;display:flex;gap:14px;align-items:center}
  #ann .logo{width:34px;height:44px;background:#0f9d58;border-radius:5px;position:relative}
  #ann .logo:after{content:'';position:absolute;left:8px;top:16px;width:18px;height:20px;border:2px solid #fff;background:linear-gradient(#fff 2px,transparent 2px) 0 5px/100% 7px}
  #ann .ttl{font-size:20px;color:#202124}
  #ann .menu{font-size:13px;color:#444;margin-top:4px;word-spacing:14px}
  #ann .fx{height:30px;background:#fff;border-bottom:1px solid #dadce0;display:flex;align-items:center;font-size:13px;color:#555;padding:0 14px;gap:16px}
  #ann table{border-collapse:collapse;margin:0;background:#fff;font-size:13px;color:#202124;width:100%;table-layout:fixed}
  #ann td,#ann th{border:1px solid #e2e3e3;height:27px;padding:0 8px;text-align:left;overflow:hidden;white-space:nowrap}
  #ann th{background:#f8f9fa;color:#5f6368;font-weight:400;text-align:center}
  #ann td.n{background:#f8f9fa;color:#5f6368;text-align:center;width:40px}
  #ann tr.h td:not(.n){background:#e6f4ea;font-weight:700}
  #ann .bad{color:#d93025;font-weight:700}
  #ann .tabs{position:absolute;left:0;right:0;bottom:0;height:38px;background:#f1f3f4;border-top:1px solid #dadce0;display:flex;align-items:center;padding:0 14px;font-size:13px;color:#555;gap:22px}
  #ann .tabs b{background:#e6f4ea;color:#0b8043;padding:7px 14px;border-radius:4px}
  #ann .dim{position:absolute;inset:0;background:rgba(20,0,0,0);transition:background .5s}
  #ann.err .dim{background:rgba(70,0,0,.62)}
  #ann.err.load .dim,#ann.ok .dim{background:rgba(0,20,10,.7)}
  #ann .dlg{position:absolute;left:50%;top:50%;width:620px;margin:-160px 0 0 -310px;border-radius:18px;overflow:hidden;color:#fff;text-align:center;
    background:#12090a;border:2px solid #ef4444;box-shadow:0 0 70px rgba(239,68,68,.6);transform:scale(.3);opacity:0}
  #ann .dlg.pop{animation:dpop .5s cubic-bezier(.34,1.56,.64,1) forwards}
  @keyframes dpop{to{transform:scale(1);opacity:1}}
  #ann .dlg.shake{animation:shake .5s linear}
  @keyframes shake{20%{transform:translateX(-14px)}40%{transform:translateX(12px)}60%{transform:translateX(-8px)}80%{transform:translateX(6px)}}
  #ann .dh{padding:12px;background:#dc2626;font-weight:900;letter-spacing:.3em;font-size:16px}
  #ann .db{padding:26px 30px 30px}
  #ann .big{font-size:44px;font-weight:900;letter-spacing:.04em}
  #ann .err .big{}
  #ann.err:not(.load) .big{animation:glitch .9s steps(2) infinite;text-shadow:3px 0 #ef4444,-3px 0 #22d3ee}
  @keyframes glitch{50%{text-shadow:-4px 0 #ef4444,4px 0 #22d3ee;transform:translateX(3px)}}
  #ann .sm{margin-top:10px;font-size:17px;color:#fecaca}
  #ann .btn{display:inline-block;margin-top:22px;padding:12px 32px;border-radius:12px;background:#ef4444;font-weight:900;letter-spacing:.14em;animation:bp 1s ease-in-out infinite}
  @keyframes bp{50%{box-shadow:0 0 0 10px rgba(239,68,68,.3)}}
  #ann .bar{margin:26px 0 8px;height:18px;border-radius:9px;background:#1f2937;overflow:hidden;border:1px solid #34d399}
  #ann .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#10b981,#facc15);box-shadow:0 0 16px #34d399}
  #ann .pct{font-size:20px;font-weight:800;color:#6ee7b7;display:flex;justify-content:space-between}
  #ann .chk{width:96px;height:96px;margin:0 auto 12px}
  #ann .chk circle{stroke-dasharray:300;stroke-dashoffset:300;animation:dr .7s ease forwards}
  #ann .chk path{stroke-dasharray:80;stroke-dashoffset:80;animation:dr .5s .6s ease forwards}
  @keyframes dr{to{stroke-dashoffset:0}}
  #shatter{position:fixed;inset:0;z-index:100010;pointer-events:none;overflow:hidden}
  #shatter .s{position:absolute;inset:0;background-size:100% 100%;animation:fall var(--d) cubic-bezier(.5,0,.9,.6) var(--dl) forwards}
  @keyframes fall{0%{transform:none;opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(.7);opacity:0}}
  #shatter .flash{position:absolute;inset:0;background:#fff;opacity:.9;animation:fl .35s ease-out forwards}
  @keyframes fl{to{opacity:0}}
  #shatter svg{position:absolute;inset:0;width:100%;height:100%;animation:cr .35s ease-out forwards}
  @keyframes cr{0%{opacity:1}100%{opacity:1}}`;
  document.head.appendChild(css);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rows = [['Class 01','4th','Tigers',5,6,4,5,'=SUM(D2:G2)'],['Class 02','5th','Pumas',4,5,6,5,'=SUM(D3:G3)'],['Class 03','4th','Jaguars',6,3,5,4,'#REF!'],
    ['Class 04','5th','Cheetahs',5,5,4,6,'=SUM(D5:G5)'],['Class 05','4th','Leopards',3,4,5,5,'=SUM(D6:G6)'],['Class 06','5th','Panthers',4,6,5,4,'#N/A'],
    ['Class 07','4th','Tigers',5,4,6,5,'=SUM(D8:G8)'],['Class 08','5th','Pumas',6,5,4,3,'=SUM(D9:G9)'],['Class 09','4th','Jaguars',4,5,5,5,'=SUM(D10:G10)'],
    ['Class 10','5th','Cheetahs',5,4,6,4,'=SUM(D11:G11)'],['Class 11','4th','Leopards',4,5,3,6,'#REF!'],['Class 12','5th','Panthers',5,6,5,4,'=SUM(D13:G13)'],
    ['','','','','','','',''],['','','','','','','','']];
  const cols = ['A','B','C','D','E','F','G','H'];
  function sheetHTML(img){
    if (img) return `<img src="${img}" style="width:100%;height:100%;object-fit:cover">`;
    const body = rows.map((r,i)=>`<tr${i===0?' class="h"':''}><td class="n">${i+2}</td>${r.map(c=>`<td class="${String(c).startsWith('#')?'bad':''}">${c}</td>`).join('')}</tr>`).join('');
    return `<div class="top"><div class="logo"></div><div><div class="ttl">Wildcat Run Club - Daily Points</div><div class="menu">File Edit View Insert Format Data Tools Extensions Help</div></div></div>
      <div class="fx"><b>fx</b><span>=SUM(D2:G2)</span></div>
      <table><tr><th class="n"></th>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>
      <tr><td class="n">1</td>${['Classroom','Grade','Team','Mon','Tue','Wed','Thu','Total'].map(c=>`<td style="font-weight:700;background:#f8f9fa">${c}</td>`).join('')}</tr>${body}</table>
      <div class="tabs"><span>+</span><b>Daily Points</b><span>Teams</span><span>Check-ins</span></div>`;
  }
  const dlg = h => `<div class="dlg pop" id="annd">${h}</div>`;
  window.__ann = {
    show(img){ document.getElementById('ann')?.remove(); document.body.insertAdjacentHTML('beforeend',`<div id="ann">${sheetHTML(img)}<div class="dim"></div></div>`);
      const a = document.getElementById('ann'); a.style.transition = 'none'; a.classList.add('on'); },
    error(){ const a = document.getElementById('ann'); a.classList.add('err'); a.insertAdjacentHTML('beforeend', dlg(
      `<div class="dh">⚠ ERROR! ⚠</div><div class="db"><div class="big">UPDATE REQUIRED</div><div class="sm">The spreadsheet can no longer keep up.</div><div class="btn">UPDATE NOW</div></div>`));
      setTimeout(()=>{ const d=document.getElementById('annd'); d.classList.remove('pop'); d.style.transform='scale(1)'; d.style.opacity=1; d.classList.add('shake'); }, 600); },
    loading(){ const a = document.getElementById('ann'); a.classList.add('load'); const d = document.getElementById('annd'); d.classList.remove('shake'); d.style.borderColor='#34d399'; d.style.boxShadow='0 0 70px rgba(52,211,153,.5)'; d.style.background='#04140c';
      d.innerHTML = `<div class="dh" style="background:#0E6B38">UPDATING</div><div class="db"><div class="big" style="color:#fff">UPDATE LOADING<span id="dots">...</span></div><div class="bar"><i id="pb"></i></div>
        <div class="pct"><span id="step" style="font-size:15px;color:#bbf7d0;font-weight:600">Preparing…</span><span id="pc">0%</span></div></div>`;
      const steps = ['Syncing classrooms…','Loading badges…','Building the live board…','Connecting teams…']; const t0 = performance.now(); const D = 3000;
      const f = now => { const t = Math.min(1,(now-t0)/D); const e = t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2; document.getElementById('pb').style.width=(e*100)+'%';
        document.getElementById('pc').textContent=Math.round(e*100)+'%'; document.getElementById('step').textContent=steps[Math.min(3,Math.floor(t*4))];
        document.getElementById('dots').textContent='.'.repeat(1+Math.floor(now/300)%3); if(t<1) requestAnimationFrame(f); }; requestAnimationFrame(f); },
    complete(){ const a = document.getElementById('ann'); a.classList.add('ok'); const d = document.getElementById('annd');
      d.innerHTML = `<div class="dh" style="background:#0E6B38">SUCCESS</div><div class="db"><svg class="chk" viewBox="0 0 96 96" fill="none" stroke="#34d399" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="48" cy="48" r="44"/><path d="M28 50l14 14 28-32" stroke="#facc15"/></svg>
        <div class="big" style="color:#6ee7b7">UPDATE COMPLETE</div><div class="sm" style="color:#d1fae5">Welcome to the new Wildcat Run Club.</div></div>`; },
    async shatter(img){
      const W = innerWidth, H = innerHeight, NX = 9, NY = 6, cx = W * .5, cy = H * .5;
      const pts = []; for(let j=0;j<=NY;j++){ pts[j]=[]; for(let i=0;i<=NX;i++){ const edge = i===0||j===0||i===NX||j===NY;
        pts[j][i] = [i/NX*100 + (edge?0:(Math.random()-.5)*7), j/NY*100 + (edge?0:(Math.random()-.5)*9)]; } }
      const box = document.createElement('div'); box.id = 'shatter'; let lines = '';
      for(let j=0;j<NY;j++) for(let i=0;i<NX;i++){ const a=pts[j][i], b=pts[j][i+1], c=pts[j+1][i+1], d=pts[j+1][i];
        for (const tri of (Math.random()<.5 ? [[a,b,c],[a,c,d]] : [[a,b,d],[b,c,d]])) {
          const mx=(tri[0][0]+tri[1][0]+tri[2][0])/3*W/100, my=(tri[0][1]+tri[1][1]+tri[2][1])/3*H/100;
          const dist=Math.hypot(mx-cx,my-cy)/Math.hypot(cx,cy), ang=Math.atan2(my-cy,mx-cx), sp=250+Math.random()*500;
          const s=document.createElement('div'); s.className='s'; s.style.backgroundImage=`url(${img})`;
          s.style.clipPath=`polygon(${tri.map(p=>p[0]+'% '+p[1]+'%').join(',')})`;
          s.style.setProperty('--dx',Math.cos(ang)*sp*.5+(Math.random()-.5)*120+'px'); s.style.setProperty('--dy',Math.sin(ang)*sp*.4+500+Math.random()*500+'px');
          s.style.setProperty('--r',(Math.random()-.5)*140+'deg'); s.style.setProperty('--d',(.9+Math.random()*.5)+'s'); s.style.setProperty('--dl',(.35+dist*.45)+'s');
          s.style.transformOrigin=`${mx}px ${my}px`; box.appendChild(s); }
        lines += `<path d="M${a[0]}% ${a[1]}% L${b[0]}% ${b[1]}% L${c[0]}% ${c[1]}% L${d[0]}% ${d[1]}% Z" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.5"/>`; }
      box.insertAdjacentHTML('beforeend', `<svg>${lines}</svg><div class="flash"></div>`);
      document.body.appendChild(box); document.getElementById('ann')?.remove(); window.__promo.caption('');
      // hold the splash longer for the video (site default dismisses at 1750 ms)
      const st = window.setTimeout; window.setTimeout = (fn, ms, ...r) => st(fn, ms === 1750 ? 4800 : ms, ...r);
      startMobileOpeningScreen(); window.setTimeout = st;
      await wait(5400); box.remove(); }
  };
})();
"""


def make_sfx(marks, dur):
    sr = 44100
    out = np.zeros(int(sr * dur) + sr * 3)
    def put(t, sig):
        i = int(t * sr); out[i:i + len(sig)] += sig[:len(out) - i]
    def tone(f, d, vol=.5, sq=False):
        x = np.arange(int(sr * d)) / sr
        w = np.sin(2 * np.pi * f * x)
        if sq: w = np.sign(w) * .6
        return w * vol * np.exp(-3 * x / d)
    put(marks["error"], np.concatenate([tone(180, .18, .6, True), tone(140, .35, .6, True)]))
    put(marks["ok"], tone(880, .5))
    put(marks["ok"] + .12, tone(1320, .7, .35))
    n = int(sr * 1.4); x = np.arange(n) / sr
    put(marks["shatter"], np.random.randn(n) * np.exp(-5 * x) * .7)
    put(marks["shatter"], tone(70, .6, .8))
    pcm = (np.clip(out, -1, 1) * 32767).astype("<i2")
    with wave.open(str(OUT / "sfx.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())


def svg(inner, size=88):
    return (f'<svg viewBox="0 0 64 64" width="{size}" height="{size}" fill="none" stroke="#6ee7b7" stroke-width="3.2" '
            f'stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="29" fill="#052015" stroke="#2f7a55" stroke-width="2.5"/>{inner}</svg>')


ICONS = {
    "check": svg('<path d="M19 33l9 9 18-20" stroke="#6ee7b7" stroke-width="5"/>'),
    "chart": svg('<path d="M16 46V30M27 46V20M38 46V34M49 46V14" stroke="#facc15" stroke-width="5"/>'),
    "trend": svg('<path d="M14 44l12-13 9 8 15-20" stroke="#6ee7b7" stroke-width="4.5"/><path d="M42 19h8v8" stroke="#facc15" stroke-width="4"/>'),
    "pin": svg('<path d="M32 50S19 38 19 28a13 13 0 0126 0c0 10-13 22-13 22z" stroke="#facc15"/><circle cx="32" cy="28" r="4.5" fill="#6ee7b7" stroke="none"/>'),
    "school": svg('<path d="M14 28l18-12 18 12M18 28v18h28V28M28 46V36h8v10" stroke="#facc15"/>'),
    "medal": svg('<path d="M24 12l8 14 8-14" stroke="#6ee7b7"/><circle cx="32" cy="40" r="11" stroke="#facc15"/><path d="M32 34l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z" fill="#facc15" stroke="none"/>'),
    "heart": svg('<path d="M32 49S15 38 15 26a9 9 0 0117-4 9 9 0 0117 4c0 12-17 23-17 23z" stroke="#fb7185" fill="rgba(251,113,133,.2)"/>'),
    "star": svg('<path d="M32 13l5.6 11.5 12.4 1.8-9 8.8 2.1 12.4L32 41.6 20.9 47.5 23 35.1l-9-8.8 12.4-1.8z" stroke="#facc15" fill="rgba(250,204,21,.2)"/>'),
    "hands": svg('<path d="M12 34l10-10 8 3 8-3 14 10-12 12-6-4-6 4z" stroke="#6ee7b7" fill="rgba(110,231,183,.15)"/><path d="M22 24l-4-4M42 24l4-4" stroke="#facc15"/>'),
    "bolt": svg('<path d="M35 11L19 34h11l-3 19 17-25H33z" stroke="#facc15" fill="rgba(250,204,21,.2)"/>'),
    "flame": svg('<path d="M32 12c2 9 12 12 12 24a12 12 0 01-24 0c0-6 3-9 6-12 0 5 3 7 5 7-1-7-1-13 1-19z" stroke="#fb923c" fill="rgba(251,146,60,.2)"/>'),
}

SAMPLE = "Desktop preview • sample data"
CHAPTERS = [
    dict(n="01", name="Live round board", title="Live Round Board", tab=None,
         cards=[("crest:tigers", "Live Round", "Follow the current format"), ("crest:pumas", "Teams", "See classroom partnerships"), ("crest:cheetahs", "Check-ins", "Follow the day’s progress")],
         line="The round board brings the club together in one place.", tag=SAMPLE,
         cap="Follow the live round, teams and daily progress.",
         calls=[("#round-header-card", "Live round", "Follow the current format and round at a glance."),
                ("#podium-section", "Top 3 podium", "See which teams are leading right now."),
                ("#standings-list", "Team standings", "Every team's points and classroom check-ins in one list.")]),
    dict(n="02", name="Badges & milestones", title="Badges & Milestones", tab="badges", showcase=True,
         cards=[("badge:first-pawprint", "First Pawprint", "A classroom's first points"), ("badge:streak-3", "3-Day Streak Starter", "Consistency pays off"), ("badge:pts-25", "25-Point Milestone", "Celebrate the climb")],
         line="Celebrate effort, consistency, and classroom milestones.", tag="Example animation • no badges earned yet",
         cap="Badges and ROAR status recognize effort and consistency.",
         calls=[("#view-badges > :first-child", "Trophy case", "R.O.A.R. honors, streaks and round points."),
                ("#badges-collection-grid", "Badge collection", "Classrooms unlock badges as they earn points and check-ins.")]),
    dict(n="03", name="Trends & progress", title="Trends & Progress", tab="trends",
         cards=[("count:96", "Season Points", "All classrooms combined"), ("icon:chart", "4th Grade", "Sample season total"), ("icon:trend", "5th Grade", "Sample season total")],
         line="Explore all-time totals and current-round progress.", tag=SAMPLE,
         cap="Switch between all-time totals and the current round.",
         calls=[("#trends-highlights-grid", "Season highlights", "Points, leaders, streaks and badges in one row."),
                ("#trends-grade-cards", "Grade totals", "4th and 5th grade, side by side."),
                ("#trends-table-head", "Standings board", "Toggle all-time totals or the current round.")]),
    dict(n="04", name="Game formats", title="Game Formats", tab="formats",
         cards=[("icon:pin", "Landmark Expedition", "Destination Trek"), ("icon:school", "School-Wide Co-Op", "Team Goal"), ("icon:medal", "Relay Marathon", "Distance Relay")],
         line="Explore different ideas for future rounds.", tag="Format ideas • desktop preview",
         cap="Explore formats for future rounds.",
         calls=[("#view-formats > :first-child", "Round formats", "Pick from lively PE formats for your next round."),
                ("#formats-grid > :nth-child(1)", "Launch a round", "Every card starts a new round in one tap."),
                ("#formats-grid > :nth-child(5)", "Always something new", "Try different ideas for future rounds.")]),
]


def spans(text):
    return "".join(f'<span style="animation-delay:{.35 + i * .045:.2f}s">{"&nbsp;" if c == " " else c}</span>' for i, c in enumerate(text))


async def card_html(page, cards):
    out = []
    for icon, title, sub in cards:
        kind, _, key = icon.partition(":")
        if kind == "crest":
            icon = await page.evaluate("k=>renderBigCatLogoSVG(k,92)", key)
        elif kind == "badge":
            icon = await page.evaluate("k=>renderBadgeCoinSVG(BADGE_MAP[k],92,false)", key)
        elif kind == "icon":
            icon = ICONS[key]
        elif kind == "count":
            icon = (f'<span style="font-size:64px;font-weight:800;color:#6ee7b7" id="cnt">0</span>')
        out.append(f'<div class="c"><i>{icon}</i><b>{title}</b><small>{sub}</small></div>')
    return "".join(out)


async def count_up(page, to):
    await page.evaluate("""to=>{const n=document.getElementById('cnt');if(!n)return;const t0=performance.now()+500;
      const f=now=>{const t=Math.max(0,Math.min(1,(now-t0)/1500));n.textContent=Math.round(to*(1-Math.pow(1-t,3)));if(t<1)requestAnimationFrame(f)};requestAnimationFrame(f)}""", to)


async def run_chapter(page, ch):
    P = page.evaluate
    await P("()=>window.__promo.caption('')")
    await P("()=>window.__promo.calloutHide()")
    html = (f'<div class="ghost">{ch["n"]}</div><div class="kk">NEW • DISCOVER</div><h1>{spans(ch["title"])}</h1><div class="row">{await card_html(page, ch["cards"])}</div>'
            f'<p>{ch["line"]}</p><em>{ch["tag"]}</em>')
    await P("()=>window.__promo.wipe()")
    await page.wait_for_timeout(350)
    await P("h=>window.__promo.intro(h)", html)
    for icon, *_ in ch["cards"]:
        if icon.startswith("count:"):
            await count_up(page, int(icon[6:]))
    await page.wait_for_timeout(1600)
    await P("()=>window.scrollTo(0,0)")
    if ch["tab"]:
        await P("t=>switchTab(t)", ch["tab"])
    else:
        await P("openCurrentRoundWithTimer()")
    await page.wait_for_timeout(2100)
    await P("()=>window.__promo.wipe()")
    await page.wait_for_timeout(350)
    await P("()=>window.__promo.intro(null)")
    await page.wait_for_timeout(600)
    await P("([k,t])=>window.__promo.caption(k,t)", [f"{ch['n']} / {ch['name'].upper()}", ch["cap"]])
    await page.wait_for_timeout(100)
    for i, (sel, title, text) in enumerate(ch["calls"], 1):
        ok = await P("([s,n,t,x])=>window.__promo.callout(s,n,t,x)", [sel, i, title, text])
        if not ok:
            print("missing callout target:", sel)
        await page.wait_for_timeout(2300)
    await P("()=>window.__promo.calloutHide()")
    if ch.get("showcase"):
        await badge_showcase(page)
    if ch.get("modal"):
        await P("k=>openWhyWeRunModal(k)", ch["modal"])
        await page.wait_for_timeout(2400)
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(500)


ROAR_IDS = ["roar-r1", "roar-o", "roar-a", "roar-r2"]
MILESTONES = ["first-pawprint", "streak-3", "streak-5", "streak-10", "pts-25", "pts-50", "pts-75", "pts-100", "squad-sync", "perfect-round"]


async def badge_cell(page, bid, size, delay, extra=""):
    h = await page.evaluate("([i,z])=>{const b=BADGE_MAP[i];return b?renderBadgeCoinSVG(b,z,false)+'<b>'+b.name.replace('ROAR • ','')+'</b>':''}", [bid, size])
    return f'<div class="bd {extra}" style="animation-delay:{delay:.2f}s,{delay + 1:.2f}s">{h}</div>' if h else ""


async def badge_showcase(page):
    P = page.evaluate
    await P("()=>window.__promo.wipe()")
    await page.wait_for_timeout(450)
    cells = [await badge_cell(page, i, 120, .5 + k * .45) for k, i in enumerate(ROAR_IDS)]
    final = await badge_cell(page, "roar-status", 190, 2.8, "big")
    html = ('<div class="kk">UNLOCK • R.O.A.R.</div><h1>Earn Full ROAR Status</h1>'
            f'<div class="bds" style="flex-wrap:nowrap;align-items:center;gap:26px">{"".join(cells)}<span class="plus" style="animation-delay:2.4s">=</span>{final}</div>'
            '<p>Respect • Ownership • Accepting • Ready — a classroom that earns all four letters is crowned.</p>')
    await P("h=>window.__promo.intro(h)", html)
    await page.wait_for_timeout(6800)
    await P("()=>window.__promo.wipe()")
    await page.wait_for_timeout(450)
    cells = [await badge_cell(page, i, 104, .4 + k * .22) for k, i in enumerate(MILESTONES)]
    html = ('<div class="kk">MILESTONES</div><h1>Badges to Chase</h1>'
            f'<div class="bds">{"".join(cells)}</div>'
            '<p>Streaks, point goals, squad sync and perfect rounds — every classroom has something to earn.</p>')
    await P("h=>window.__promo.intro(h)", html)
    await page.wait_for_timeout(8500)
    await P("()=>window.__promo.wipe()")
    await page.wait_for_timeout(450)
    await P("()=>window.__promo.intro(null)")
    await page.wait_for_timeout(700)


def build_assets():
    OUT.mkdir(exist_ok=True)
    css = OUT / "tw.css"
    if not css.exists():
        (OUT / "in.css").write_text("@tailwind base;@tailwind components;@tailwind utilities;")
        subprocess.run(["npx", "--yes", "tailwindcss@3", "-c", str(HERE / "tw.config.js"), "-i", str(OUT / "in.css"), "-o", str(css)], check=True)
    if not (OUT / "music.wav").exists():
        subprocess.run([sys.executable, str(HERE / "music.py")], check=True)
    return css.read_text()


async def main():
    css = build_assets()
    raw = OUT / "raw"
    shutil.rmtree(raw, ignore_errors=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=str(raw), record_video_size={"width": 1280, "height": 720})
        ctx_t = time.monotonic()
        page = await ctx.new_page()
        page.set_default_timeout(6000)

        async def stub(route):
            await route.fulfill(content_type="application/javascript",
                                body="window.tailwind={};document.head.insertAdjacentHTML('beforeend','<style>'+%r+'</style>');" % css)
        await page.route("**/cdn.tailwindcss.com/**", stub)
        await page.route(re.compile(r"(gstatic|jsdelivr|googleapis)"), lambda r: r.abort())
        await page.goto(SITE, wait_until="domcontentloaded")
        await page.evaluate(OVERLAY_JS)
        await page.evaluate("()=>{document.getElementById('promo-intro').style.transition='none'}")
        await page.evaluate(ANN_JS)
        sfx = {}
        mark = lambda k: sfx.__setitem__(k, time.monotonic() - t0)
        sheet = HERE / "sheet.png"
        img = ("data:image/png;base64," + base64.b64encode(sheet.read_bytes()).decode()) if sheet.exists() else None
        await page.evaluate("i=>window.__ann.show(i)", img)
        await page.wait_for_timeout(250)  # let the sheet image decode before the visible start
        t0 = time.monotonic()
        trim = t0 - ctx_t
        await page.evaluate("()=>window.__promo.caption('Until now, every score lived in a spreadsheet')")
        await page.wait_for_timeout(2300)
        await page.evaluate("()=>window.__ann.error()")
        mark("error")
        await page.wait_for_timeout(2300)
        await page.evaluate("()=>window.__ann.loading()")
        await page.wait_for_timeout(2400)
        await page.evaluate("()=>window.__ann.complete()")
        mark("ok")
        await page.wait_for_timeout(1000)
        shot = "data:image/png;base64," + base64.b64encode(await page.screenshot()).decode()
        mark("shatter")
        await page.evaluate("s=>window.__ann.shatter(s)", shot)
        await page.wait_for_timeout(500)
        await page.evaluate("()=>{document.getElementById('promo-intro').style.transition=''}")
        for i, ch in enumerate(CHAPTERS):
            await run_chapter(page, ch)
            await page.evaluate("p=>window.__promo.prog(p)", (i + 1) / len(CHAPTERS) * 100)
        await page.evaluate("()=>window.__promo.caption('')")
        await page.evaluate("()=>window.__promo.wipe()")
        await page.wait_for_timeout(350)
        await page.evaluate("h=>window.__promo.intro(h)",
                            f'<img src="{ICON}"><div class="big">{spans("Woodland Intermediate")}</div><div class="sub">Wildcat Run Club</div>'
                            '<p style="margin-top:34px;font-size:22px;color:#fde68a;font-weight:800;letter-spacing:.08em">RUN WITH HEART • WILDCAT PRIDE</p>'
                            '<em>dist50.net &nbsp;•&nbsp; wildcat-run-club.web.app</em>')
        await page.wait_for_timeout(4500)
        await ctx.close()
        await b.close()

    webm = glob.glob(str(raw / "*.webm"))[0]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", webm]).decode()) - trim
    make_sfx(sfx, dur)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{trim:.3f}", "-i", webm, "-i", str(OUT / "music.wav"), "-i", str(OUT / "sfx.wav"),
                    "-filter_complex", f"[1:a]atrim=0:{dur},afade=t=in:d=1.5,afade=t=out:st={dur - 3}:d=3[m];[2:a]atrim=0:{dur}[x];[m][x]amix=inputs=2:duration=first:normalize=0[a]",
                    "-map", "0:v", "-map", "[a]", "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
                    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(FINAL)], check=True)
    print("done", FINAL, round(dur, 1), "s")

asyncio.run(main())
