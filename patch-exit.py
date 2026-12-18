import io, sys
p = '/downloads/tahady/index.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, label, count=1):
    global s
    c = s.count(old)
    if c != count:
        print('FAIL', label, c)
        sys.exit(1)
    s = s.replace(old, new)
    print('ok', label)

# 1) button on the end-of-round state of the guess screen
rep("""      <button id="btn-pass-guess" class="btn btn-ghost btn-lg" hidden>مش هخمن · الدور اللي بعده</button>
    </div>""",
"""      <button id="btn-pass-guess" class="btn btn-ghost btn-lg" hidden>مش هخمن · الدور اللي بعده</button>
      <button id="btn-exit-round" class="btn btn-ghost btn-sm" hidden>خروج من اللعبة</button>
    </div>""", 'exit button html')

# 2) logic: clean exit, and guests are sent home instead of being stranded
rep("""function nextRoundTurn(){""",
"""/* خروج من اللعبة: بيقفل الجولة الحالية ويرجع لشاشة البداية،
   وأي فريق متصل بيطلع معاه بدل ما يفضل معلّق. */
var exitArmed = null;
function resetExitButton(){
  var b = $('btn-exit-round');
  if (!b) return;
  b.setAttribute('data-armed', '0');
  b.textContent = 'خروج من اللعبة';
}
function exitGame(){
  if (exitArmed){ clearTimeout(exitArmed); exitArmed = null; }
  WITNESS.on = false;
  if (NET.role === 'host' && NET.peers.length) broadcast({ t:'end' });
  try { if (NET.dc && NET.dc.close) NET.dc.close(); } catch(e){}
  NET.role = null; NET.peers = []; NET.dc = null; NET.connected = false;
  resetSession();
  S.current = null; S.lastHint = null; S.phase = 'entry';
  save();
  resetExitButton();
  show('scr-entry');
  toast('خرجت من اللعبة');
}
function tapExit(){
  var b = $('btn-exit-round');
  if (b.getAttribute('data-armed') === '1'){
    exitGame();
    return;
  }
  b.setAttribute('data-armed', '1');
  b.textContent = 'متأكد؟ اضغط تاني';
  if (exitArmed) clearTimeout(exitArmed);
  exitArmed = setTimeout(resetExitButton, 4000);
}
function guestEnded(){
  WITNESS.on = false;
  resetSession();
  S.current = null; S.lastHint = null; S.phase = 'entry';
  NET.role = null; NET.peers = []; NET.connected = false;
  save();
  show('scr-entry');
  toast('المضيف قفل اللعبة');
}
function nextRoundTurn(){""", 'exit logic')

# 3) show it only when the round is over
rep("""  var pb = $('btn-pass-guess');
  if (pb){""",
"""  var eb = $('btn-exit-round');
  if (eb){
    if (eb.hidden){ resetExitButton(); }
    eb.hidden = !r.done;
  }
  var pb = $('btn-pass-guess');
  if (pb){""", 'exit visible host')

rep("""  $('btn-guess-next').hidden = true;
  $('btn-pass-guess').hidden = !!r.done;""",
"""  $('btn-guess-next').hidden = true;
  $('btn-pass-guess').hidden = !!r.done;
  var geb = $('btn-exit-round');
  if (geb){ if (geb.hidden) resetExitButton(); geb.hidden = !r.done; }""", 'exit visible guest')

# 4) wiring
rep("""$('btn-pass-guess').addEventListener('click', passGuess);""",
"""$('btn-pass-guess').addEventListener('click', passGuess);
$('btn-exit-round').addEventListener('click', tapExit);""", 'exit wiring')

# 5) guests get the host's end message
rep("""  } else if (msg.t === 'witness'){""",
"""  } else if (msg.t === 'end'){
    guestEnded();
  } else if (msg.t === 'witness'){""", 'guest end msg')

io.open(p, 'w', encoding='utf-8').write(s)
print('written')
