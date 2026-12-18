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

# ---- 1) the duration reaches the title card: one measure, two places
rep("""function fmtClock(sec){""",
"""/* مقياس التحدي بالكلام: نفس الرقم اللي الساعة بتعدّه */
function measureText(p){
  if (!p) return '';
  if (p.kind === 'time'){
    var sec = p.seconds;
    if (sec === 90) return 'دقيقة ونص';
    if (sec === 30) return 'نص دقيقة';
    if (sec % 60 === 0){
      var m = sec / 60;
      if (m === 1) return 'دقيقة';
      if (m === 2) return 'دقيقتين';
      if (m <= 10) return m + ' دقايق';
      return m + ' دقيقة';
    }
    return sec + ' ثانية';
  }
  if (p.kind === 'reps'){
    var per = p.per === 'arm' ? ' لكل دراع' : (p.per === 'leg' ? ' لكل رجل' : '');
    return p.count + ' تكرار' + per;
  }
  return '';
}
function fmtClock(sec){""", 'measureText')

rep("""  } else if (type === 'physical'){
    parsed = parseChallenge(item.raw);
    text = item.ar;
    orig = item.raw;
  }""",
"""  } else if (type === 'physical'){
    parsed = parseChallenge(item.raw);
    var m = measureText(parsed);
    text = item.ar + (m ? ' — ' + m : '');
    orig = '';
  }""", 'physical card text')

# ---- 2) deck copy: Egyptian, same duration wording, no English
deck = [
    ('المجموعة تختار لك شخصية تمثلها لمدة 5 دقائق.', 'المجموعة تختار لك شخصية تمثلها لمدة 5 دقايق.'),
    ('اعمل خطاب انتخابي لإقناع أصحابك إنك لازم تبقى رئيس المجموعة.', 'اعمل خطاب انتخابي تقنع بيه أصحابك إنك تبقى رئيس المجموعة.'),
    ('ارتجل مشهد درامي مدته 3 دقائق باستخدام 5 كلمات عشوائية.', 'ارتجل مشهد درامي مدته 3 دقايق باستخدام 5 كلمات عشوائية.'),
    ('اعمل عرض مواهب مرتجل أمام الجميع.', 'اعمل عرض مواهب مرتجل قدام الكل.'),
    ('اختار ثلاث أشخاص وظبطوا رقصة وخلي حد يحكم ولو أعلى من 5 أنتوا كده فزت.', 'اختار 3 أشخاص وظبطوا رقصة، وخلي حد يحكم. لو جبتوا أعلى من 5 تبقوا كسبتوا.'),
    ('غني أغنية كاملة بصوت عالي أمام المجموعة.', 'غنّي أغنية كاملة بصوت عالي قدام الكل.'),
    ('اتكلم بلهجة مختلفة لمدة 5 دقائق.', 'اتكلم بلهجة مختلفة لمدة 5 دقايق.'),
    ('اعمل 60 ثانية Stand-up Comedy.', 'اعمل ستاند أب كوميدي لمدة 60 ثانية.'),
    ('اعمل عرض Stand-up Comedy لمدة 3 دقائق.', 'اعمل عرض ستاند أب كوميدي لمدة 3 دقايق.'),
    ('اتكلم بالفصحى لمدة 10 دقائق.', 'اتكلم بالفصحى لمدة 10 دقايق.'),
    ('قدم خطاب تحفيزي عن موضوع تافه لمدة 3 دقائق.', 'قدم خطاب تحفيزي عن موضوع تافه لمدة 3 دقايق.'),
    ('اعمل خطاب انتخابي لإقناع المجموعة إنك تستحق تكون رئيس الفصل.', 'اعمل خطاب انتخابي تقنع بيه المجموعة إنك تستاهل تبقى رئيس الفصل.'),
]
for old, new in deck:
    rep("'" + old + "'", "'" + new + "'", 'deck: ' + old[:24])

io.open(p, 'w', encoding='utf-8').write(s)
print('written')
