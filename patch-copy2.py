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

rep("? ('جاهزين: ' + S.players.length + ' لاعب. ابدأ لما تحب.')",
    "? ('جاهزين: ' + S.players.length + ' لاعب · ابدأ لما تحب.')", 'ready line')

rep("'لسه مفيش مساعدات في الكلمة دي. أول تحدي يتعمل بيجيب مساعدة، وكل اللاعبين بيشوفوها هنا.'",
    "'لسه مفيش مساعدات في الجولة دي. أول تحدي يخلص بيجيب مساعدة، والكل بيشوفها هنا.'", 'turn empty')
rep("'لسه مفيش مساعدات في الكلمة دي. اعمل تحدي عشان تاخد مساعدة.'",
    "'لسه مفيش مساعدات في الجولة دي. اعمل تحدي عشان تاخد مساعدة.'", 'guess empty')
rep("'لسه مفيش مساعدات في الكلمة دي.'", "'لسه مفيش مساعدات في الجولة دي.'", 'guest empty')
rep("'تلميح جديد: '", "'مساعدة جديدة: '", 'new help')
rep("'المجموعة قالت إنه معملوش — مفيش تلميح'", "'المجموعة قالت إنه معملوش — مفيش مساعدة'", 'no help 1')
rep("'مفيش تلميح المرة دي'", "'مفيش مساعدة المرة دي'", 'no help 2')

rep("'متوقف مؤقتًا'", "'العدّاد متوقف'", 'paused', 2)
rep("'اضغط ابدأ'", "'اضغط «ابدأ»'", 'press start')

rep("'خلصت اللفة ومحدش عرفها — الكلمة كانت: '", "'محدش عرفها في الجولة دي — الكلمة كانت: '", 'lap banner', 2)
rep("'كسبها ' + r.winner + ' — الكلمة: ' + r.word", "'كسبها ' + r.winner + ' — الكلمة كانت: ' + r.word", 'win banner', 2)
rep("btn.textContent = lapComplete() ? 'خلصت اللفة' : ('التالي: ' + (nx >= 0 ? S.players[nx] : ''));",
    "btn.textContent = lapComplete() ? 'الجولة خلصت' : ('التالي: ' + (nx >= 0 ? S.players[nx] : ''));", 'next btn')
rep("pb.textContent = lapComplete() ? 'مش هخمن · خلصت اللفة' : 'مش هخمن · الدور اللي بعده';",
    "pb.textContent = lapComplete() ? 'مش هخمن · الجولة خلصت' : 'مش هخمن · الدور اللي بعده';", 'pass btn')
rep("$('guess-msg').textContent = isOut(S.turn) ? 'الكلمة غلط، ' + figure + ' وخرجت من الجولة' : 'الكلمة غلط';",
    "$('guess-msg').textContent = isOut(S.turn) ? ('الكلمة غلط — ' + figure + ' وخرجت من الجولة') : 'الكلمة غلط';", 'wrong msg')

rep("$('vote-progress').textContent = 'صوّت ' + S.voter + ' من ' + ((S.players || []).length || 1);",
    "$('vote-progress').textContent = 'التصويت: ' + S.voter + ' من ' + ((S.players || []).length || 1);", 'vote progress')

rep("name:'طلة الكاوبوي'", "name:'طلة الكابوي'", 'look name')
rep("pr.textContent = isOwned ? (isEq ? 'ملبوس' : 'مشترى') : (it.price + ' فلوس');",
    "pr.textContent = isOwned ? (isEq ? 'متلبس' : 'معاك') : (it.price + ' فلوس');", 'price chip')
rep("act.textContent = isEq ? 'شيله' : (isOwned ? 'البس' : (bal >= it.price ? 'اشتري' : 'مش كفاية'));",
    "act.textContent = isEq ? 'شيله' : (isOwned ? 'البس' : (bal >= it.price ? 'اشتري' : 'فلوسك مش كفاية'));", 'shop action')
rep("else if (r === 'poor'){ toast('مش كفاية', true); sPlay('wrong'); }",
    "else if (r === 'poor'){ toast('فلوسك مش كفاية', true); sPlay('wrong'); }", 'poor toast')

rep("'الشبكة مش مساعدة على الاتصال هنا.'", "'الشبكة مش سامحة بالاتصال هنا.'", 'net hint')
rep("'الاتصال قطع'", "'الاتصال اتقطع'", 'net closed')
rep("'خلي كل تيم يصوّر الكود ده بكاميرا الموبايل.'", "'خلي كل فريق يصوّر الكود ده بكاميرا الموبايل.'", 'net host hint')
rep("'لو الكاميرا مش شغالة، افتح اللينك ده على موبايل التيم: '", "'لو الكاميرا مش شغالة، افتح اللينك ده على موبايل الفريق: '", 'net link hint')
rep("$('net-title').textContent = n ? ('الغرفة جاهزة — ' + n + ' تيم متصل') : 'غرفة جديدة';",
    "$('net-title').textContent = n ? ('الغرفة جاهزة — ' + n + ' فريق متصل') : 'غرفة جديدة';", 'room title')
rep("dc.__team = msg.team || ('تيم ' + Math.max(1, NET.peers.length));",
    "dc.__team = msg.team || ('فريق ' + Math.max(1, NET.peers.length));", 'team name')
rep("netStatus('تيم دخل: ' + dc.__team);", "netStatus('فريق دخل: ' + dc.__team);", 'team joined')
rep("$('guess-player').textContent = 'التيم بتاعك';", "$('guess-player').textContent = 'فريقك';", 'guest label')
rep("S.round.winner = dc.__team || 'تيم';", "S.round.winner = dc.__team || 'فريق';", 'guest winner')

io.open(p, 'w', encoding='utf-8').write(s)
print('written')
