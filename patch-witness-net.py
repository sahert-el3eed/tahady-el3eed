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

# ---------- 1) guest witness screen ----------
rep("""  <!-- ============ SECTION ============ -->""",
"""  <!-- ============ WITNESS (فرق: السؤال على موبايل كل فريق) ============ -->
  <section class="screen" id="scr-witness">
    <div class="topbar">
      <span class="brand">المجموعة تقرر</span>
    </div>
    <div class="pad center-col">
      <p class="kicker">اسأل اللي حواليك</p>
      <h2 class="player-name" id="witness-ask">—</h2>
      <p class="q-note" id="witness-note" hidden></p>
      <p class="tiny" id="witness-state" hidden></p>
    </div>
    <div class="bottom">
      <button id="btn-witness-yes" class="btn btn-accent btn-xl">أيوه عملها</button>
      <button id="btn-witness-no" class="btn btn-ghost btn-lg">لأ، معملها</button>
    </div>
  </section>

  <!-- ============ SECTION ============ -->""", 'witness screen')

# ---------- 2) state + resolve ----------
rep("""function claimChallenge(){
  if (!S.current) return;
  askDid();
}""",
"""function claimChallenge(){
  if (!S.current) return;
  askDid();
}
/* قرار المجموعة: أول إجابة تحسم، وسواء جايّة من المضيف أو من أي فريق،
   نفس النتيجة تطلع على كل الموبايلات مرة واحدة. */
var WITNESS = {on:false};
function resolveWitness(yes){
  if (!WITNESS.on) return;
  WITNESS.on = false;
  if (NET.role === 'host' && NET.peers.length){
    broadcast({ t:'witness', on:false, yes: !!yes });
  }
  finishChallenge(!!yes);
}
function guestShowWitness(msg){
  $('witness-ask').textContent = msg.ask || 'عمل التحدي؟';
  var n = $('witness-note');
  if (msg.note){ n.textContent = msg.note; n.hidden = false; }
  else { n.hidden = true; n.textContent = ''; }
  var st = $('witness-state');
  st.hidden = true; st.textContent = '';
  $('btn-witness-yes').disabled = false;
  $('btn-witness-no').disabled = false;
  show('scr-witness');
}
function guestWitnessAnswer(yes){
  $('btn-witness-yes').disabled = true;
  $('btn-witness-no').disabled = true;
  var st = $('witness-state');
  st.hidden = false;
  st.textContent = 'اتبعت للمضيف…';
  if (NET.dc && NET.dc.readyState === 'open'){
    NET.dc.send(JSON.stringify({ t:'verdict', slot: NET.slot, yes: !!yes }));
  }
}
function guestWitnessOff(yes){
  if ($('scr-witness').classList.contains('active')){
    toast(yes ? 'المجموعة قالت: عملها ✓' : 'المجموعة قالت: معملها');
    renderGuestView();
  }
}""", 'witness logic')

# ---------- 3) askDid broadcasts the question ----------
rep("""  $('q-panel').hidden = false;
  sPlay('start');
}""",
"""  $('q-panel').hidden = false;
  WITNESS.on = true;
  if (NET.role === 'host' && NET.peers.length){
    broadcast({ t:'witness', on:true, ask: $('q-ask').textContent, note: note });
  }
  sPlay('start');
}""", 'askDid broadcast')

# ---------- 4) finish clears the witness on every phone ----------
rep("""function finishChallenge(did, selfGive){
  var c = S.current;
  if (!c) return;
  if (T) timerStop();""",
"""function finishChallenge(did, selfGive){
  var c = S.current;
  if (!c) return;
  if (WITNESS.on){
    WITNESS.on = false;
    if (NET.role === 'host' && NET.peers.length) broadcast({ t:'witness', on:false });
  }
  if (T) timerStop();""", 'finish clears')

# ---------- 5) host + guest messages ----------
rep("""  } else if (msg.t === 'pass'){""",
"""  } else if (msg.t === 'verdict'){
    resolveWitness(!!msg.yes);
  } else if (msg.t === 'pass'){""", 'host verdict')

rep("""  } else if (msg.t === 'state'){""",
"""  } else if (msg.t === 'witness'){
    if (msg.on) guestShowWitness(msg);
    else guestWitnessOff(!!msg.yes);
  } else if (msg.t === 'state'){""", 'guest witness msg')

# ---------- 6) buttons ----------
rep("""$('btn-did-yes').addEventListener('click', function(){ finishChallenge(true); });
$('btn-did-no').addEventListener('click', function(){ finishChallenge(false); });""",
"""$('btn-did-yes').addEventListener('click', function(){ resolveWitness(true); });
$('btn-did-no').addEventListener('click', function(){ resolveWitness(false); });
$('btn-witness-yes').addEventListener('click', function(){ guestWitnessAnswer(true); });
$('btn-witness-no').addEventListener('click', function(){ guestWitnessAnswer(false); });""", 'buttons')

io.open(p, 'w', encoding='utf-8').write(s)
print('written')
