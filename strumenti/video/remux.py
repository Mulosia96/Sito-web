# Trasforma l'MP4 "a frammenti" del registratore del browser in un MP4 classico
# (durata dichiarata, indice dei fotogrammi, fotogrammi chiave), senza ricodificare il video.
import struct, sys

def read_boxes(buf, off, end):
    while off + 8 <= end:
        size, typ = struct.unpack(">I4s", buf[off:off + 8]); hdr = 8
        if size == 1: size = struct.unpack(">Q", buf[off + 8:off + 16])[0]; hdr = 16
        if size == 0: size = end - off
        yield typ.decode("latin1"), off, off + hdr, off + size
        off += size

def child(buf, start, end, name):
    for t, o, c, e in read_boxes(buf, start, end):
        if t == name: return o, c, e
    raise KeyError(name)

def box(typ, payload): return struct.pack(">I4s", 8 + len(payload), typ.encode()) + payload
def full(typ, ver, flags, payload): return box(typ, bytes([ver]) + flags.to_bytes(3, "big") + payload)

src, dst = sys.argv[1], sys.argv[2]
d = open(src, "rb").read()
moov = child(d, 0, len(d), "moov")
trak = child(d, moov[1], moov[2], "trak")
mdia = child(d, trak[1], trak[2], "mdia")
mdhd = child(d, mdia[1], mdia[2], "mdhd")
timescale = struct.unpack(">I", d[mdhd[1] + (20 if d[mdhd[1]] == 1 else 12):][:4])[0]
minf = child(d, mdia[1], mdia[2], "minf")
stbl = child(d, minf[1], minf[2], "stbl")
stsd = d[slice(*child(d, stbl[1], stbl[2], "stsd")[0::2])]
tkhd = child(d, trak[1], trak[2], "tkhd")
tk = d[tkhd[1]:tkhd[2]]
width, height = struct.unpack(">II", tk[-8:])

# defaults da trex (dentro mvex)
trex_dur = trex_size = trex_flags = 0
for t, o, c, e in read_boxes(d, moov[1], moov[2]):
    if t == "mvex":
        tr = child(d, c, e, "trex")
        _, _, trex_dur, trex_size, trex_flags = struct.unpack(">IIIII", d[tr[1] + 4:tr[1] + 24])

samples = []  # (offset, size, duration, sync)
for t, o, c, e in read_boxes(d, 0, len(d)):
    if t != "moof": continue
    traf = child(d, c, e, "traf")
    tfhd = child(d, traf[1], traf[2], "tfhd")
    fl = int.from_bytes(d[tfhd[1] + 1:tfhd[1] + 4], "big"); r = tfhd[1] + 8
    base = o; ddur, dsize, dflags = trex_dur, trex_size, trex_flags
    if fl & 1: base = struct.unpack(">Q", d[r:r + 8])[0]; r += 8
    if fl & 2: r += 4
    if fl & 8: ddur = struct.unpack(">I", d[r:r + 4])[0]; r += 4
    if fl & 0x10: dsize = struct.unpack(">I", d[r:r + 4])[0]; r += 4
    if fl & 0x20: dflags = struct.unpack(">I", d[r:r + 4])[0]; r += 4
    for tt, to, tc, te in read_boxes(d, traf[1], traf[2]):
        if tt != "trun": continue
        tfl = int.from_bytes(d[tc + 1:tc + 4], "big"); cnt = struct.unpack(">I", d[tc + 4:tc + 8])[0]; r = tc + 8
        data = base
        if tfl & 1: data = base + struct.unpack(">i", d[r:r + 4])[0]; r += 4
        first = None
        if tfl & 4: first = struct.unpack(">I", d[r:r + 4])[0]; r += 4
        for i in range(cnt):
            dur, size, flg = ddur, dsize, dflags
            if tfl & 0x100: dur = struct.unpack(">I", d[r:r + 4])[0]; r += 4
            if tfl & 0x200: size = struct.unpack(">I", d[r:r + 4])[0]; r += 4
            if tfl & 0x400: flg = struct.unpack(">I", d[r:r + 4])[0]; r += 4
            if tfl & 0x800: r += 4
            if i == 0 and first is not None: flg = first
            sync = not (flg & 0x10000)
            samples.append((data, size, dur, sync)); data += size

# Con --cfr ogni fotogramma dura esattamente 1/30 di secondo: i fotogrammi sono stati disegnati a quel ritmo,
# le piccole irregolarità erano solo negli orari annotati dal registratore
if "--cfr" in sys.argv:
    samples = [(o, s, timescale // 30, k) for o, s, _, k in samples]
total = sum(s[2] for s in samples)
mdat_payload = b"".join(d[o:o + s] for o, s, _, _ in samples)

def build(mdat_offset):
    durs = [s[2] for s in samples]
    runs = []
    for v in durs:
        if runs and runs[-1][1] == v: runs[-1][0] += 1
        else: runs.append([1, v])
    stts = full("stts", 0, 0, struct.pack(">I", len(runs)) + b"".join(struct.pack(">II", n, v) for n, v in runs))
    syncs = [i + 1 for i, s in enumerate(samples) if s[3]]
    stss = full("stss", 0, 0, struct.pack(">I", len(syncs)) + b"".join(struct.pack(">I", i) for i in syncs))
    stsz = full("stsz", 0, 0, struct.pack(">II", 0, len(samples)) + b"".join(struct.pack(">I", s[1]) for s in samples))
    stsc = full("stsc", 0, 0, struct.pack(">IIII", 1, 1, len(samples), 1))
    stco = full("co64", 0, 0, struct.pack(">IQ", 1, mdat_offset))
    stbl_b = box("stbl", stsd + stts + stss + stsc + stsz + stco)
    vmhd = full("vmhd", 0, 1, b"\0" * 8)
    dinf = box("dinf", full("dref", 0, 0, struct.pack(">I", 1) + full("url ", 0, 1, b"")))
    minf_b = box("minf", vmhd + dinf + stbl_b)
    hdlr = full("hdlr", 0, 0, b"\0" * 4 + b"vide" + b"\0" * 12 + b"VideoHandler\0")
    mdhd_b = full("mdhd", 0, 0, struct.pack(">IIIIHH", 0, 0, timescale, total, 0x55C4, 0))   # lingua "und"
    mdia_b = box("mdia", mdhd_b + hdlr + minf_b)
    dur_ms = round(total * 1000 / timescale)
    matrix = struct.pack(">9I", 0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000)
    tkhd_b = full("tkhd", 0, 3, struct.pack(">IIII", 0, 0, 1, 0) + struct.pack(">I", dur_ms) + b"\0" * 8 + struct.pack(">hhhH", 0, 0, 0, 0) + matrix + struct.pack(">II", width, height))
    trak_b = box("trak", tkhd_b + mdia_b)
    mvhd_b = full("mvhd", 0, 0, struct.pack(">IIII", 0, 0, 1000, dur_ms) + struct.pack(">IH", 0x10000, 0x100) + b"\0" * 10 + matrix + b"\0" * 24 + struct.pack(">I", 2))
    return box("moov", mvhd_b + trak_b)

ftyp = box("ftyp", b"isom" + struct.pack(">I", 512) + b"isomiso2avc1mp41")
moov_len = len(build(0))
mdat_header = struct.pack(">I4sQ", 1, b"mdat", 16 + len(mdat_payload))
offset = len(ftyp) + moov_len + 16
out = ftyp + build(offset) + mdat_header + mdat_payload
open(dst, "wb").write(out)
print(f"fotogrammi {len(samples)}, chiave {sum(s[3] for s in samples)}, durata {total / timescale:.2f} s, {width}x{height}, {len(out) / 1e6:.1f} MB")
