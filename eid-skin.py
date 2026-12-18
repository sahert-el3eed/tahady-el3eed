from pathlib import Path
import urllib.parse

p = Path('index.html'); s = p.read_text()

def rep(a, b, n=1):
    global s
    assert s.count(a) == n, ('MISS', a[:70], s.count(a))
    s = s.replace(a, b)

# ---------- 1. palette ----------
rep("""  --bg:#0f1319;
  --surface:#181e27;
  --surface-2:#212a37;
  --line:#2c3644;
  --ink:#f4f7fa;
  --muted:#96a3b3;
  --accent:#f4b942;
  --accent-ink:#1b1305;
  --physical:#4cc2ff;
  --performance:#b18cff;
  --dare:#ff7a8a;
  --ok:#3ddc97;""",
"""  /* ليلة العيد: سما غامقة، دهب، شوية أخضر */
  --bg:#07161d;
  --surface:#0c212a;
  --surface-2:#133039;
  --line:#21454e;
  --ink:#f6eedb;
  --muted:#9db3ae;
  --accent:#e8c266;
  --accent-ink:#1b1206;
  --physical:#57d0c3;
  --performance:#c1a4ff;
  --dare:#ff8a9b;
  --ok:#4fd39a;
  --gold-line:rgba(232,194,102,.16);
  --gold-line-strong:rgba(232,194,102,.34);""")

rep('<meta name="theme-color" content="#0f1319">', '<meta name="theme-color" content="#07161d">')

# ---------- 2. star field data uri ----------
def star(cx, cy, r, o):
    k = r * 0.26
    return (f"<path d='M{cx} {cy-r}L{cx+k} {cy-k}L{cx+r} {cy}L{cx+k} {cy+k}"
            f"L{cx} {cy+r}L{cx-k} {cy+k}L{cx-r} {cy}L{cx-k} {cy-k}Z' fill='rgb(246,238,219)' opacity='{o}'/>")
stars = ''.join([
    star(38, 44, 4.2, .55), star(120, 22, 2.6, .4), star(196, 62, 3.2, .35),
    star(262, 18, 4.6, .5), star(300, 96, 2.4, .3), star(72, 140, 2.8, .32),
    star(148, 190, 3.4, .28), star(236, 150, 2.2, .3), star(20, 250, 3.6, .3),
    star(284, 232, 2.8, .26), star(160, 118, 1.8, .22), star(320, 176, 3.0, .24),
])
field = ("<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320' viewBox='0 0 320 320'>"
         "<g>" + stars + "</g></svg>")
field_uri = "data:image/svg+xml," + urllib.parse.quote(field, safe="=:;,/ '()")

# ---------- 3. corner arabesque data uri ----------
corner = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' fill='none' "
          "stroke='rgb(232,194,102)' stroke-linecap='round'>"
          "<path d='M2.5 24V9.5a7 7 0 0 1 7-7H24' stroke-width='1.5' opacity='.9'/>"
          "<path d='M2.5 33V10.5a8 8 0 0 1 8-8H33' stroke-width='.9' opacity='.55'/>"
          "<path d='M10 10.5c4.2 0 7.6 3.4 7.6 7.6 0 2.9-2.2 5.2-4.9 5.2' stroke-width='1.2' opacity='.8'/>"
          "<circle cx='12.7' cy='23.3' r='1.1' fill='rgb(232,194,102)' stroke='none' opacity='.85'/>"
          "</svg>")
corner_uri = "data:image/svg+xml," + urllib.parse.quote(corner, safe="=:;,/ '()")

# ---------- 4. sky / stage ornament markup ----------
sky = """
        <div class="eid-sky" aria-hidden="true">
          <svg viewBox="0 0 400 226" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="eidGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#f9e6ae"/><stop offset="1" stop-color="#d5a03a"/>
              </linearGradient>
              <radialGradient id="eidLamp" cx="50%" cy="50%" r="50%">
                <stop offset="0" stop-color="#fff0c2"/><stop offset="1" stop-color="#f0b64a" stop-opacity=".18"/>
              </radialGradient>
              <radialGradient id="eidHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0" stop-color="#ffd98a" stop-opacity=".38"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/>
              </radialGradient>
              <mask id="eidMoonMask">
                <rect x="-34" y="-34" width="68" height="68" fill="#fff"/>
                <circle cx="7.4" cy="-4.6" r="13.8" fill="#000"/>
              </mask>
            </defs>
            <g fill="#f6eedb">
              <path d="M70 30l1.5 3.9 3.9 1.5-3.9 1.5-1.5 3.9-1.5-3.9-3.9-1.5 3.9-1.5z" opacity=".55"/>
              <path d="M118 14l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" opacity=".4"/>
              <path d="M164 54l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" opacity=".3"/>
              <path d="M292 16l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" opacity=".5"/>
              <path d="M330 104l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" opacity=".34"/>
              <path d="M44 108l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" opacity=".3"/>
              <path d="M382 152l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" opacity=".26"/>
              <path d="M22 170l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" opacity=".26"/>
              <path d="M206 8l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" opacity=".35"/>
            </g>
            <g transform="translate(354,48)">
              <circle r="29" fill="url(#eidHalo)"/>
              <circle r="15.5" fill="url(#eidGold)" mask="url(#eidMoonMask)"/>
            </g>
            <g transform="translate(50,0)">
              <circle cx="0" cy="26" r="20" fill="url(#eidHalo)" opacity=".5"/>
              <line x1="0" y1="0" x2="0" y2="9" stroke="#d9a63f" stroke-width="1.1" opacity=".75"/>
              <circle cx="0" cy="10.4" r="2.1" fill="none" stroke="#d9a63f" stroke-width="1.1" opacity=".85"/>
              <path d="M-6.6 14.6h13.2l-1.7 3.6h-9.8z" fill="url(#eidGold)"/>
              <path d="M-6 19.2h12c1.7 3.6 1.7 8.8 0 12.4h-12c-1.7-3.6-1.7-8.8 0-12.4z" fill="#0a1e26" stroke="url(#eidGold)" stroke-width="1.2"/>
              <ellipse cx="0" cy="25.4" rx="3.4" ry="4.4" fill="url(#eidLamp)"/>
              <path d="M-6 32.4h12l-1.5 3h-9z" fill="url(#eidGold)"/>
              <path d="M0 35.6v3.4" stroke="#d9a63f" stroke-width="1.1"/>
              <circle cx="0" cy="40.4" r="1.5" fill="#f0c869"/>
            </g>
            <g transform="translate(312,0) scale(.78)">
              <circle cx="0" cy="26" r="20" fill="url(#eidHalo)" opacity=".42"/>
              <line x1="0" y1="0" x2="0" y2="9" stroke="#d9a63f" stroke-width="1.3" opacity=".7"/>
              <circle cx="0" cy="10.4" r="2.1" fill="none" stroke="#d9a63f" stroke-width="1.3" opacity=".8"/>
              <path d="M-6.6 14.6h13.2l-1.7 3.6h-9.8z" fill="url(#eidGold)"/>
              <path d="M-6 19.2h12c1.7 3.6 1.7 8.8 0 12.4h-12c-1.7-3.6-1.7-8.8 0-12.4z" fill="#0a1e26" stroke="url(#eidGold)" stroke-width="1.4"/>
              <ellipse cx="0" cy="25.4" rx="3.4" ry="4.4" fill="url(#eidLamp)"/>
              <path d="M-6 32.4h12l-1.5 3h-9z" fill="url(#eidGold)"/>
              <path d="M0 35.6v3.4" stroke="#d9a63f" stroke-width="1.3"/>
              <circle cx="0" cy="40.4" r="1.5" fill="#f0c869"/>
            </g>
          </svg>
        </div>
        <div class="eid-frame" aria-hidden="true">
          <span class="ec tl"></span><span class="ec tr"></span><span class="ec bl"></span><span class="ec br"></span>
        </div>
"""

rep("""      <div class="stage">
        <div class="statue" id="statue-main">""",
    """      <div class="stage">""" + sky + """        <div class="statue" id="statue-main">""")

# ---------- 5. greeting line ----------
rep("""        <h1>تحدي العيد</h1>
        <p class="sub">الموبايل بيلف على اللاعبين""",
"""        <h1>تحدي العيد</h1>
        <p class="eid-greet"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><mask id="greetMoon"><rect width="24" height="24" fill="#fff"/><circle cx="15.8" cy="9.4" r="8.2" fill="#000"/></mask></defs><circle cx="12" cy="12" r="9.4" fill="currentColor" mask="url(#greetMoon)"/></svg>عيد مبارك، وكل سنة وأنتم طيبين</p>
        <p class="sub">الموبايل بيلف على اللاعبين""")

# ---------- 6. skin css ----------
skin = """
/* ==========================================================================
   3) EID NIGHT SKIN — الشكل بس: ليلة العيد، فوانيس، دهب، زخرفة عربية.
   مفيش أي تغيير في التخطيط أو الميكانيكا.
   ========================================================================== */
body{
  background:
    radial-gradient(135% 58% at 50% -14%, #0e3a45 0%, rgba(14,58,69,0) 64%),
    radial-gradient(95% 46% at 50% 114%, rgba(232,194,102,.13), rgba(232,194,102,0) 72%),
    linear-gradient(180deg,#07161d 0%,#061219 100%);
}
body::before{
  content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
  background-image:url("__STARS__");
  background-size:320px 320px;opacity:.55;
}
.topbar{box-shadow:0 1px 0 rgba(232,194,102,.10)}
.btn-accent{background:linear-gradient(180deg,#f4d992 0%,#e2b552 100%);box-shadow:0 10px 24px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.4) inset}
.btn-ghost{background:linear-gradient(180deg,#10262f,#0b1d24);border-color:rgba(232,194,102,.16)}
.mode-btn.primary{background:linear-gradient(180deg,#f4d992 0%,#e2b552 100%)}
.card,.mode-btn,.vote-card,.q-panel,.challenge-text,.board li,.history li,.shop-card{border-color:rgba(232,194,102,.15)}
.section-art,.net-qr{border-color:rgba(232,194,102,.18)}
.shop-head{display:flex;align-items:center;gap:10px;color:var(--accent)}
.shop-head::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(232,194,102,.5),rgba(232,194,102,0))}
.sq{border-color:rgba(232,194,102,.2)}
.key{border-color:rgba(232,194,102,.16)}
.wallet-card,.shop-balance{border-color:rgba(232,194,102,.3)}
.eid-greet{
  margin:8px 0 0;display:inline-flex;align-items:center;gap:8px;
  font-weight:900;font-size:var(--fs-body);color:var(--accent);
}
.eid-greet svg{width:17px;height:17px;flex:0 0 auto;opacity:.9}

/* the stage: ليلة العيد */
.stage{
  position:relative;overflow:hidden;
  background:
    radial-gradient(120% 100% at 50% 120%, rgba(232,194,102,.20), rgba(232,194,102,0) 66%),
    radial-gradient(85% 72% at 50% -8%, rgba(46,124,136,.55), rgba(7,22,29,0) 72%),
    linear-gradient(180deg,#0a1e27 0%,#081821 58%,#061219 100%);
  box-shadow:0 0 0 1px rgba(232,194,102,.26) inset,0 0 0 5px rgba(232,194,102,.05) inset,0 14px 34px rgba(0,0,0,.42);
}
.eid-sky,.eid-frame{position:absolute;inset:0;pointer-events:none;border-radius:inherit;overflow:hidden}
.eid-sky svg{display:block;width:100%;height:100%}
.ec{position:absolute;width:34px;height:34px;opacity:.5;background:url("__CORNER__") center/contain no-repeat}
.ec.tl{top:7px;left:7px}
.ec.tr{top:7px;right:7px;transform:scaleX(-1)}
.ec.bl{bottom:7px;left:7px;transform:scaleY(-1)}
.ec.br{bottom:7px;right:7px;transform:scale(-1,-1)}
"""
skin = skin.replace('__STARS__', field_uri).replace('__CORNER__', corner_uri)
rep('\n</style>', skin + '\n</style>')

p.write_text(s)
print('ok', len(s))
