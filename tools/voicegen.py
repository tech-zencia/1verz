"""Makes the recorded voice clips in voice/ and the list voice/pack.js that voice.js reads.

    pip install edge-tts        (free; it asks Microsoft Edge's online read-aloud voices, so it needs the internet)
    python tools/voicegen.py    (only fetches clips that are not there yet; add --all to fetch everything again)

Street lines come from the LINES table in voice.js, story lines from jobs.js, taxi lines from the templates below.
A clip is named by a hash of who says it and the text, so changing a line just needs another run. Old clips are removed."""
import asyncio, json, os, re, sys
import edge_tts

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(HERE, 'voice')
MAN, WOMAN = 'hi-IN-MadhurNeural', 'hi-IN-SwaraNeural'
# street: a little faster than reading speed
STREET = {'m': (MAN, '+14%', '+0Hz'), 'f': (WOMAN, '+12%', '+0Hz')}
# story speakers: voice, speed, pitch
WHO = {'Guddu': ('en-IN-PrabhatNeural', '+6%', '+0Hz'), 'Meena': ('en-IN-NeerjaNeural', '+4%', '+0Hz'), 'Zoya': ('en-IN-NeerjaExpressiveNeural', '+12%', '+12Hz'),
       'Nani': (WOMAN, '-10%', '-14Hz'), 'Bablu': (MAN, '+0%', '-12Hz'), 'You': ('en-IN-PrabhatNeural', '+4%', '-8Hz')}
PASSENGER = [('en-IN-NeerjaNeural', '+4%', '-4Hz'), ('en-IN-PrabhatNeural', '+4%', '+8Hz'), (WOMAN, '+2%', '+0Hz'), (MAN, '+2%', '+4Hz')]
LETTER = {'G': 'Guddu', 'M': 'Meena', 'Z': 'Zoya', 'N': 'Nani', 'B': 'Bablu'}
# where a taxi passenger may want to go: the stations and the named places of jobs.js (PLACES), read from the running game
PLACES = ["CCS Airport metro station", "Amausi metro station", "Transport Nagar metro station", "Krishna Nagar metro station", "Singar Nagar metro station", "Alambagh metro station", "Alambagh Bus Station", "Mawaiya metro station", "Durgapuri metro station", "Charbagh metro station", "Hussainganj metro station", "Sachivalaya metro station", "Hazratganj metro station", "KD Singh Babu Stadium metro station", "Vishwavidyalaya metro station", "IT College metro station", "Badshah Nagar metro station", "Lekhraj Market metro station", "Bhootnath Market metro station", "Indira Nagar metro station", "Munshipulia metro station", "Terminal 3", "Metro depot", "Phoenix United Mall", "Chandar Nagar Quila", "Charbagh railway station", "Akashvani", "Lok Bhawan", "Vidhan Sabha", "Raj Bhawan", "GPO", "Hindi Bhawan", "Canning College", "Isabella Thoubern Building", "IT Chapel", "Saumitra Van", "Jama Masjid, Munshipulia"]
ASK = ['{}, chalenge?', '{}, please.', 'Namaste. {}, and no hurry. Well, a small hurry.', 'Can you take me to {}?']   # as in jobs.js
EXTRA = [('Passenger', 'Careful, please!'), ('Passenger', 'Slowly! I have eggs in this bag.'), ('Passenger', 'Oh! Was that a wall?'), ('You', 'The box! Some of it spilled.')]


def key(s):                                   # the same hash as clipKey() in voice.js
    h = 2166136261
    for c in s:
        h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return '%08x' % h


def jobs():
    todo = []                                 # (key text, voice, rate, pitch, what to say)
    src = open(os.path.join(HERE, 'js', 'voice.js'), encoding='utf-8').read()
    for m in re.finditer(r"\{ hi: '([^']*)', en: '([^']*)'(?:, g: '([mf])')? \}", src):
        hi, en, g = m.groups()
        for k in ([g] if g else ['m', 'f']):
            todo.append(('s|%s|%s' % (k, en), *STREET[k], hi))
    src = open(os.path.join(HERE, 'js', 'jobs.js'), encoding='utf-8').read()
    for m in re.finditer(r"\[([GMZNB])_, '((?:[^'\\]|\\.)*)'\]", src):
        name, text = LETTER[m.group(1)], m.group(2).replace("\\'", "'")
        todo.append(('j|%s|%s' % (name, text), *WHO[name], text))
    for name, text in EXTRA + [('Passenger', a.format(p)) for p in PLACES for a in ASK]:
        k = 'j|%s|%s' % (name, text)
        v = WHO[name] if name in WHO else PASSENGER[int(key(k), 16) % len(PASSENGER)]
        todo.append((k, *v, text.replace('KD Singh', 'K D Singh').replace('GPO', 'G P O').replace('CCS', 'C C S')))
    seen, out = set(), []
    for t in todo:
        if t[0] not in seen:
            seen.add(t[0]); out.append(t)
    return out


async def main():
    os.makedirs(OUT, exist_ok=True)
    todo, fresh, bad = jobs(), '--all' in sys.argv, []
    sem = asyncio.Semaphore(3)

    async def one(k, voice, rate, pitch, text):
        f = os.path.join(OUT, key(k) + '.mp3')
        if os.path.exists(f) and os.path.getsize(f) > 1500 and not fresh:
            return
        async with sem:
            for go in range(3):
                try:
                    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(f)
                    if os.path.getsize(f) > 1500:
                        return
                except Exception as e:      # noqa
                    err = e
                await asyncio.sleep(1 + go * 2)
            bad.append(k)
            if os.path.exists(f):
                os.remove(f)

    await asyncio.gather(*(one(*t) for t in todo))
    have = [key(t[0]) for t in todo if os.path.exists(os.path.join(OUT, key(t[0]) + '.mp3'))]
    for f in os.listdir(OUT):                 # clips of lines that no longer exist
        if f.endswith('.mp3') and f[:-4] not in have:
            os.remove(os.path.join(OUT, f))
    with open(os.path.join(OUT, 'pack.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write("/* Made by tools/voicegen.py: the recorded clips that exist, by hash. Voices: Microsoft Edge online neural voices\n   (hi-IN Madhur and Swara, en-IN Prabhat and Neerja), fetched with the edge-tts package. */\n")
        f.write("if (typeof VOICE !== 'undefined') VOICE.clips('voice/', '%s');\n" % ' '.join(sorted(have)))
    size = sum(os.path.getsize(os.path.join(OUT, h + '.mp3')) for h in have)
    print(json.dumps({'lines': len(todo), 'clips': len(have), 'kB': round(size / 1024), 'failed': bad[:10]}))


asyncio.run(main())
