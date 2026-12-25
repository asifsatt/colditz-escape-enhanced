#!/usr/bin/env python3
"""Puts the pictures that make.js has drawn into web/art/art.webp, and what goes where into web/art/art.json.
Usage: pack.py <folder with the pictures> <cells> [fit <folder with rooms.bin, sprites.bin>]: with "fit", it draws them over the original instead."""
import base64, json, os, struct, sys
import numpy as np
from PIL import Image

U = 8     # atlas pixels for one of the castle
# model: where its anchor is, from the corner of the first tile. Then the tiles, in rows; tiles in brackets are alternatives.
# "+": the picture goes on top of what earlier lines put on that tile
BED = [[(423, 393), 394], [(433, 403), 404], [(443, 413), (414, 478)], [0, (224, 424)]]
TILES = [
    ("windowL", (0, 48), [[398], [(408, 83)]]), ("windowR", (32, 48), [[397], [(407, 84)]]),
    ("windowF", (15.7, 50), [[416], [(426, 442)], [(436, 452)]]),
    ("pictureL", (9.3, 23.5), [[56], [66]]), ("darkL", (9.3, 23.5), [[57], [67]]),
    ("pictureR", (22.7, 23.5), [[58], [68]]), ("darkR", (22.7, 23.5), [[59], [69]]),
    ("panelsL", (0, 31.5), [[(83, 77, 66, 67)], [87]]), ("panelsR", (0, 15.5), [[(84, 76, 68, 69)], [86]]), ("panelsF", (0, 14.5), [[(74, 85)]]),
    ("panelsDL", (0, 31.5), [[79], [89]]), ("panelsDR", (0, 15.5), [[78], [88]]), ("panelsDF", (0, 14.5), [[75]]),
    ("frameL", (0, 48.5), [[368], [(378, 79)], [(388, 89)]]), ("frameR", (32, 48.5), [[367], [(377, 78)], [(387, 88)]]),
    ("frameF", (15.7, 47.5), [[415], [425], [(435, 75)]]),
    ("sconceL", (6.3, 20), [[62]]), ("sconceR", (25.7, 20), [[64]]), ("sconceF", (16, 25), [[63], [73]]),
    ("notices", (25, 32), [[420], [430]]), ("banner", (16, 46.5), [[437], [447], [457]]), ("officer", (16, 28), [[417], [427]]),
    ("arch", (0, 64.5), [[(71, 61)], [81], [72], [82]]),
    ("bed", (17.5, 41.5), BED), ("bed", (17.5, 41.5), [[0, 0], [0, 0], [0, 0], [0, 479]]), ("bed", (17.5, 41.5), [[0], [0], [479]]),
    ("cupboardL", (11, 48), [[364], [374], [384]]), ("cupboardR", (21, 48), [[97], [107], [117]]),
    ("bookcase", (9, 47.5), [[453], [463], [473]]),
    ("fire0", (16, 59.5), [[429, 434], [439, 444], [449, 454], [459, 0]]),
    ("altar", (7.5, 37), [[440, 441], [450, 451], [460, 461], [0, 471]]),
    ("toilet", (3.7, 46), [[96], [106], [116]]), ("shower", (18, 29), [[105], [115]]),
    ("tableF", (0, 13.5), [[70], [80]]),
    ("tableB", (0, 32), [[422, 448], [(432, 164), (469, 165)], [470, 0]]), ("tableA", (16, 23), [[98, 99], [(108, 113), (104, 109)], [0, 119]]),
    ("tableS", (0, 8), [[65]]), ("safe", (0, 8), [[349]]), ("chair", (8, 5), [[358]]),
    ("stairsA", (32, 79), [[360, 361], [370, 371], [380, 381], [390, 391], [400, 401], [410, (411, 421)]]),
    ("stairsB", (32, 79), [[0, 0], [0, 0], [0, 0], [0, 0], [0, 383]]),
    ("stairsC", (32, 79), [[362, 363], [372, 373], [382, 0], [392, 0], [402, 0], [412, 0]]),
    ("frameL", (0, 48.5), [[399], [409], [419]]), ("passR", (32, 48.5), [[369], [379], [389]]), ("passF", (15.7, 47.5), [[418], [428], [438]]),
    ("outSW", (0, 0), [[465]]), ("outSE", (0, 0), [[466]]), ("outNW", (0, 0), [[455]]), ("outW", (0, 0), [[458]]), ("outE", (0, 0), [[468]]), ("outS", (0, 0), [[467]]),
    ("outTower", (0, 0), [[411]]),
    ("duckA", (0, 0), [[102, 0, 0]]), ("duck", (0, 0), [[0, 93, 0], [112, 103, 0]]), ("duckZ", (0, 0), [[0, 0, 0], [0, 0, 0], [0, 0, 114]]),
    ("steps", (0, 0), [[118]]), ("pit", (16, 8), [[(162, 163, 194, 195)]]), ("pitW", (16, 8), [[205]]),
    ("desk", (14, 20), [[174, 175], [184, 185]]),
]
# sprite: model, and its anchor from the sprite's corner
SPRITES = {
    113: ("doorF", 8.7, 34.5), 114: ("doorF2", 8.7, 34.5), 118: ("doorL", -8, 39.5), 119: ("doorL2", -8, 39.5), 120: ("doorR", 19, 40.5), 121: ("doorR2", 19, 40.5),
    117: ("desk", 0, 28), 122: ("chair", 8, 23), 123: ("bed", 1.5, 41.5, -9, 16), 124: ("bed", -14.5, 41.5, 0, 99), 125: ("altar", 7.5, 37, 0, 32, 0, 37),
    127: ("pillar", 16, 66), 128: ("tableS", 0, 21), 129: ("tableB", 0, 30, -9, 32), 130: ("tableB", -32, 30, 0, 99), 131: ("tableA", 0, 21, -9, 16), 132: ("tableA", -16, 21, 0, 99),
    145: ("safe", 0, 35), 162: ("fire0", 0, 48.5, 0, 32, 0, 36), 163: ("fire1", 0, 48.5, 0, 32, 0, 36), 164: ("fire2", 0, 48.5, 0, 32, 0, 36),
}
SPRITES.update({
    133: ("hatch", 16, 8), 1123: ("bedTop", 1.5, 41.5, -9, 16), 1124: ("bedTop", -14.5, 41.5, 0, 99),
    150: ("f_papers", 8, 4.5), 151: ("f_key1", 3.5, 2.5), 152: ("f_saw", 6, 3), 153: ("f_pickaxe", 8, 4.5), 154: ("f_shovel", 8, 4.5), 156: ("f_stethoscope", 6, 5.5),
    157: ("f_lockpick", 6, 2.5), 158: ("f_stone", 1.5, 2.5), 159: ("f_pass", 7, 3.5), 161: ("f_rifle", 3, 15), 165: ("f_guard", 6.5, 6.5), 166: ("f_prisoner", 6.5, 6.5),
    167: ("f_key2", 3.5, 2.5), 168: ("f_candle", 2.5, 7.5),
})
# sprites 231 to 245, on the buttons
ICONS = ["i_" + n for n in "empty lockpick key1 key2 prisoner guard pass shovel pickaxe saw rifle stone candle papers stethoscope".split()]
FACES = ["face0", "face1", "face2", "face3"]     # sprites 213 to 216


def picture(d, name):
    b = open(os.path.join(d, name + ".raw"), "rb").read()
    w, h = struct.unpack("2i", b[:8])
    return np.frombuffer(b[8:], "u1").reshape(h, w, 4)[::-1].astype("f4")


def boxes():
    import re, subprocess
    return json.loads(subprocess.run(["node", "-e", "const{MODELS}=require(process.argv[1]);console.log(JSON.stringify(Object.fromEntries(Object.entries(MODELS).map(([k,v])=>[k,v.slice(1,5)]))))",
                                      os.path.join(os.path.dirname(os.path.abspath(__file__)), "models.js")], capture_output=True, text=True, check=True).stdout)


def tiles():
    """tile, model, anchor from this tile's corner"""
    for name, (ax, ay), rows in TILES:
        for j, row in enumerate(rows):
            for i, t in enumerate(row):
                for t in (t if isinstance(t, tuple) else (t,)):
                    if t:
                        yield t, name, ax - 32*i, ay - 16*j


def fit(d, cells, folder):
    c = np.fromfile(cells, "<u2")
    c = c[:len(c)//512*512].reshape(-1, 16, 32)
    rgb = np.stack([(c & 15)*17, (c >> 4 & 15)*17, (c >> 8 & 15)*17], -1).astype("u1")
    b, p, sprites, box = open(os.path.join(folder, "sprites.bin"), "rb").read(), 0, {}, boxes()
    while p < len(b):
        i, w, h, _ = struct.unpack("4i", b[p:p+16])
        sprites[i] = Image.frombytes("RGBA", (w, h), b[p+16:p+16+4*w*h])
        p += 16 + 4*w*h
    todo = []
    for name, a, rows in TILES:
        n = max(len(r) for r in rows)
        im = Image.new("RGB", (n*32, len(rows)*16))
        for j, row in enumerate(rows):
            for i, t in enumerate(row):
                t = t[0] if isinstance(t, tuple) else t
                im.paste(Image.fromarray(rgb[t]), (i*32, j*16))
        todo.append((name, a, im, str(rows[0][0])))
    for i, v in ((i, v) for i, v in SPRITES.items() if i < 1000):
        im = Image.new("RGB", sprites[i].size, (60, 90, 130))
        im.paste(sprites[i], (0, 0), sprites[i])
        todo.append((v[0], v[1:3], im, "s%d" % i))
    out, x, y, tall, Z, page = Image.new("RGB", (2000, 2000), (90, 60, 110)), 0, 0, 0, 5, 0
    from PIL import ImageDraw
    for name, (ax, ay), im, text in todo:
        w, h = im.width*Z, im.height*Z
        if x + 2*w > 2000:
            x, y, tall = 0, y + tall + 14, 0
        if y + h > 1990:
            out.save(os.path.join(d, "fit%d.png" % page))
            out, page, x, y = Image.new("RGB", (2000, 2000), (90, 60, 110)), page + 1, 0, 0
        big = im.resize((w, h), 0)
        out.paste(big, (x, y + 12))
        ImageDraw.Draw(out).text((x, y), name + " " + text, fill=(255, 255, 0))
        art, (bx, by, bw, bh) = picture(d, name), box[name]
        q = Image.fromarray(art.astype("u1"), "RGBA").resize((bw*Z, bh*Z), Image.BOX)
        a, at = np.zeros((h, w, 4), "f4"), (round((ax + bx)*Z), round((ay + by)*Z))
        layer = Image.new("RGBA", (w, h))
        layer.paste(q, at)
        a = np.asarray(layer).astype("f4")
        base = np.asarray(big).astype("f4")*.75 + 40
        out.paste(Image.fromarray((a[..., :3] + base*(1 - a[..., 3:]/255)).clip(0, 255).astype("u1")), (x + w + 2, y + 12))
        x, tall = x + 2*w + 12, max(tall, h)
    out.save(os.path.join(d, "fit%d.png" % page))


def nearest(label, solid):
    """Fills what has no label with the nearest one. solid: pixels to leave as they are"""
    label, todo = label.copy(), [(y, x) for y, x in zip(*np.nonzero(label))]
    for y, x in todo:
        for c, d in ((y, x+1), (y, x-1), (y+1, x), (y-1, x)):
            if 0 <= c < label.shape[0] and 0 <= d < label.shape[1] and not label[c, d] and not solid[c, d]:
                label[c, d] = label[y, x]
                todo.append((c, d))
    return label


def straight(label, solid):
    """Where a wall meets the floor behind the furniture: on a line that fits what can be seen of them"""
    walls = [w for w in (15, 16) if (label == w).sum() >= 20]
    if len(walls) == 2:     # a corner of the room
        middle = int(round((np.nonzero(label == 15)[1].max() + np.nonzero(label == 16)[1].min() + 1)/2))
        if 0 < middle < label.shape[1] and not (label[:, :middle] == 16).any() and not (label[:, middle:] == 15).any():
            return np.hstack([straight(label[:, :middle], solid[:, :middle]), straight(label[:, middle:], solid[:, middle:])])
    if len(walls) != 1 or (label == 1).sum() < 20:
        return label
    y, x = np.mgrid[:label.shape[0], :label.shape[1]]
    h = y + .5 + (x + .5)*(.5 if walls[0] == 15 else -.5)
    best = min(np.arange(h.min(), h.max(), .5), key=lambda c: ((label == 1) & (h < c)).sum() + ((label == walls[0]) & (h >= c)).sum())
    wrong = ((label == 1) & (h < best)).sum() + ((label == walls[0]) & (h >= best)).sum()
    if wrong > .06*(label > 0).sum():
        return label
    return np.where((label == 0) & ~solid | (label == 1) | (label == walls[0]), np.where(h < best, walls[0], 1), label)


def areas(mask, size):
    """The connected areas that have at least that many pixels"""
    out, seen = np.zeros_like(mask), np.zeros_like(mask)
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        area = [(y, x)]
        seen[y, x] = True
        for a, b in area:
            for c, d in ((a, b+1), (a, b-1), (a+1, b), (a-1, b)):
                if 0 <= c < mask.shape[0] and 0 <= d < mask.shape[1] and mask[c, d] and not seen[c, d]:
                    seen[c, d] = True
                    area.append((c, d))
        if len(area) >= size:
            for a in area:
                out[a] = True
    return out


def behind(cells):
    """What is behind the furniture: the materials of materials.json, continued across those tiles"""
    here = os.path.dirname(os.path.abspath(__file__))
    m = json.load(open(os.path.join(here, "..", "materials.json")))
    runs = base64.b64decode(m["data"])
    stuff = np.repeat(np.frombuffer(runs[::2], "u1"), np.frombuffer(runs[1::2], "u1")).reshape(-1, 16, 32)
    # materials.py leaves the floor out of this one
    for x in range(32):
        stuff[87, max(0, 17 - (x + 1)//2):, x] = 1
    out = {}
    for _, _, rows in TILES:
        for alternative in range(4):
            n = max(len(r) for r in rows)
            label, black, ids = np.zeros((len(rows)*16, n*32), "u1"), np.zeros((len(rows)*16, n*32), bool), {}
            for j, row in enumerate(rows):
                for i, t in enumerate(row):
                    t = t[min(alternative, len(t) - 1)] if isinstance(t, tuple) else t
                    if t:
                        ids[j, i] = t
                        label[j*16:j*16+16, i*32:i*32+32] = stuff[t]
                        black[j*16:j*16+16, i*32:i*32+32] = cells[t] == 0
            void = areas(black & (label == 0), 60)
            label = nearest(straight(label, void), void)
            for (j, i), t in ids.items():
                own = set(np.unique(stuff[t])) - {0}
                if own == {1} and (stuff[t] == 1).sum() > 200:     # nothing but floor
                    part = label[j*16:j*16+16, i*32:i*32+32]
                    part[(part == 15) | (part == 16)] = 1
                out.setdefault(t, label[j*16:j*16+16, i*32:i*32+32])
    # the floor of a tower is round; beyond it, the way out and the dark stay as they were
    y, x = np.mgrid[80.5:96, .5:32]
    for t, left in ((410, 0), (412, 0), (411, 32), (421, 32)):
        out[t] = np.where(((x + left - 32)/32)**2 + ((y - 79)/16.6)**2 > 1, 0, out[t])
    # the bookcase covers so much that only floor is left around it, but it stands against the wall
    y, x = np.mgrid[.5:48, .5:32]
    for i, t in enumerate((453, 463, 473)):
        out[t] = np.where((y + x/2 < 51.5)[i*16:i*16+16] & (stuff[t] != 1), 15, out[t])
    # the old arrows on the way out turn black
    for t in (411, 455, 458, 465, 466, 467, 468):
        out[t] = np.where(areas((stuff[t] == 0) & (cells[t] != 0) & (out[t] != 1) | (stuff[t] == 0) & (cells[t] != 0) & np.isin(t, (458, 467, 468)), 25), 255, stuff[t] if t != 411 else out[t])
    return out


def pack(d, cells):
    c = np.fromfile(cells, "<u2")
    c = c[:len(c)//512*512].reshape(-1, 16, 32) & 0xFFF
    box, used = boxes(), {}
    for name in [t[0] for t in TILES] + [s[0] for s in SPRITES.values()] + ICONS:
        used[name] = None
    WIDE, x, y, tall, place = 256, 0, 0, 0, {}
    for name in sorted(used, key=lambda n: (-box[n][3], n)):
        w, h = box[name][2:]
        if x + w > WIDE:
            x, y, tall = 0, y + tall + 1, 0
        place[name] = (x, y)
        x, tall = x + w + 1, max(tall, h)
    high = y + tall + 1
    faces, high = high, high + 32
    atlas = np.zeros((high*U, WIDE*U, 4), "f4")
    for name, (x, y) in place.items():
        w, h = box[name][2:]
        p = picture(d, name).reshape(h*U, 2, w*U, 2, 4).mean((1, 3))
        atlas[y*U:y*U+h*U, x*U:x*U+w*U] = p
    for i, name in enumerate(FACES):
        p = Image.fromarray(picture(d, name).astype("u1"), "RGBA").resize((32*U, 32*U), Image.LANCZOS)
        atlas[faces*U:, i*32*U:(i+1)*32*U] = np.asarray(p)
    alpha = atlas[..., 3:]
    atlas[..., :3] = np.where(alpha > 0, atlas[..., :3]*255/np.maximum(alpha, 1), 0)
    here = os.path.dirname(os.path.abspath(__file__))
    Image.fromarray(atlas.round().clip(0, 255).astype("u1"), "RGBA").save(os.path.join(here, "art.webp"), quality=82, alpha_quality=88, method=6)
    # model number, then where in the atlas the tile or sprite's own corner is
    names, on, sprites = list(place), {}, {}
    for t, name, ax, ay in tiles():
        (x, y), (bx, by, bw, bh) = place[name], box[name]
        on.setdefault(t, []).append([names.index(name), round(x - ax - bx, 3), round(y - ay - by, 3)])
    for i, (name, ax, ay, *cut) in SPRITES.items():
        (x, y), (bx, by, bw, bh) = place[name], box[name]
        x0, x1, y0, y1 = ax + bx, ax + bx + bw, ay + by, ay + by + bh
        if cut:
            x0, x1 = max(x0, cut[0]), min(x1, cut[1])
        if len(cut) > 2:
            y0, y1 = max(y0, cut[2]), min(y1, cut[3])
        sprites[i] = [names.index(name)] + [round(v, 3) for v in (x - ax - bx, y - ay - by, x0, y0, x1, y1)]
    runs, below = bytearray(), behind(c)
    for t in sorted(below):
        for v in below[t].reshape(-1):
            if len(runs) and runs[-2] == v and runs[-1] < 255:
                runs[-1] += 1
            else:
                runs += bytes((v, 1))
    out = {"unit": U, "faces": faces, "icons": [place[n] for n in ICONS], "boxes": [[*place[n], *box[n][2:]] for n in names], "tiles": on, "sprites": sprites,
           "behind": sorted(below), "data": base64.b64encode(bytes(runs)).decode()}
    json.dump(out, open(os.path.join(here, "art.json"), "w"), separators=(",", ":"))
    print(atlas.shape, [(f, os.path.getsize(os.path.join(here, f))) for f in ("art.webp", "art.json")])


if __name__ == "__main__":
    if len(sys.argv) > 3 and sys.argv[3] == "fit":
        fit(sys.argv[1], sys.argv[2], sys.argv[4])
    else:
        pack(*sys.argv[1:3])
