#!/usr/bin/env python3
"""Finds out what every pixel of the castle's 32x16 tiles is made of (planks, cobbles, grass...), for the Remake graphics.
Usage: materials.py <cells>, 16-bit pixels of all tiles. Writes web/materials.json, which is part of the repository.
A pixel belongs to a material when the 3x3 patches around it also occur in tiles that hold nothing else."""
import base64, json, os, sys
import numpy as np

# name: tiles that hold nothing else, tiles where it can be, smallest patch in pixels. The number of a material is its place here + 1.
INDOORS = list(range(56, 120)) + list(range(360, 480))
OUTDOORS = list(range(120, 358))
NOT_FLOOR = {1, 2, 3, 4, 5, 6, 7, 8, 61, 71, 87, 97, 118, 137, 175, 364, 434, 439, 453}
MATERIALS = [
    ("floor", [395, 80, 181, 180], [t for t in range(56, 480) if t not in NOT_FLOOR], 40),
    ("cobble_light", [33, 207], list(range(1, 358)), 24),
    ("cobble_dark", [34], list(range(1, 358)), 24),
    ("grass_light", [35], range(480), 12),
    ("grass_dark", [53], [t for t in range(480) if t < 390], 12),
    ("rubble_light", [196, 221, 222, 217, 167, 245], OUTDOORS, 14),
    ("rubble_dark", [220, 240, 178, 278, 293, 316, 313, 312, 248, 300], OUTDOORS, 14),
    ("roof", [336, 337, 346], range(150, 480), 40),
    ("paper", [406], INDOORS, 12),
    ("boards_dark", [172], [172, 182, 202, 212], 12),
    ("boards_light", [173], [173, 183, 202, 212], 12),
    ("planks", [193, 190, 191, 200, 201], [182, 183, 190, 191, 192, 193, 200, 201, 202, 210, 211, 212], 12),
    ("carpet", [91], range(90, 96), 12),
    ("dirt", [511, 512, 513, 481, 482, 500, 528, 490], range(480, 531), 12),
]
PLASTER = [375, 376]     # numbers 15 and 16: plain colours, so only large areas count


def patches(t):
    return [(y, x, t[y:y+3, x:x+3].tobytes()) for y in range(14) for x in range(30)]


def parts(mask):
    """Connected areas, as lists of pixels"""
    seen = np.zeros_like(mask)
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        area, todo = [], [(y, x)]
        seen[y, x] = True
        while todo:
            a, b = todo.pop()
            area.append((a, b))
            for c, d in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                if 0 <= c < 16 and 0 <= d < 32 and mask[c, d] and not seen[c, d]:
                    seen[c, d] = True
                    todo.append((c, d))
        yield area


cells = np.frombuffer(open(sys.argv[1], "rb").read(), "<u2")
cells = cells[:len(cells)//512*512].reshape(-1, 16, 32) & 0xFFF
known, colours = {}, []
for m, (_, tiles, _, _) in enumerate(MATERIALS):
    colours.append({int(v) for t in tiles for v in np.unique(cells[t])})
    for t in tiles:
        for _, _, p in patches(cells[t]):
            if len(set(p[i:i+2] for i in range(0, 18, 2))) > 1:
                known.setdefault(p, {}).setdefault(m, 0)
                known[p][m] += 1
result = np.zeros(cells.shape, "u1")
for i, cell in enumerate(cells):
    votes = np.zeros((len(MATERIALS), 16, 32))
    for y, x, p in patches(cell):
        near = {m: n for m, n in known.get(p, {}).items() if i in MATERIALS[m][2]}
        for m, n in near.items():
            votes[m, y:y+3, x:x+3] += n/sum(near.values())
    label = np.where(votes.max(0) >= .99, votes.argmax(0) + 1, 0)
    for m in range(len(MATERIALS)):
        for area in parts(label == m + 1):
            if len(area) < MATERIALS[m][3]:
                for a in area:
                    label[a] = 0
    # the last pixels along the edges, and small holes
    for _ in range(2):
        old = label.copy()
        for y in range(16):
            for x in range(32):
                if old[y, x]:
                    continue
                around = [old[c, d] for c, d in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)) if 0 <= c < 16 and 0 <= d < 32 and old[c, d]]
                for m in set(around):
                    if int(cell[y, x]) in colours[m-1] and (cell[y, x] or m >= 14) and around.count(m) >= (3 if m == 9 else 2 if m in (6, 7) else 1):
                        label[y, x] = m
    # specks that are left in the middle of a surface, such as where the light part meets the shade
    for _ in range(3):
        old = label.copy()
        for y in range(16):
            for x in range(32):
                around = [old[c, d] for c in range(max(0, y-1), min(16, y+2)) for d in range(max(0, x-1), min(32, x+2)) if (c, d) != (y, x)]
                filled = [int(v) for v in around if v]
                if not old[y, x] and cell[y, x] and len(filled) >= .74*len(around) and all(v in (2, 3, 4, 5, 6, 7) for v in filled):
                    label[y, x] = max(set(filled), key=filled.count)
    if i in INDOORS:
        for k, t in enumerate(PLASTER):
            for area in parts((cell == cells[t][8, 8]) & (label == 0)):
                if len(area) >= 36:
                    for a in area:
                        label[a] = 15 + k
    result[i] = label
runs = bytearray()     # pairs: material, how many pixels
for v in result.reshape(-1):
    if runs and runs[-2] == v and runs[-1] < 255:
        runs[-1] += 1
    else:
        runs += bytes((v, 1))
out = {"tones": [395, 33, 34, 35, 53, 221, 278, 336, 406, 172, 173, 193, 91, 512, 375, 376], "tiles": len(cells),
       "data": base64.b64encode(bytes(runs)).decode()}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "materials.json")
json.dump(out, open(path, "w"))
print(path, os.path.getsize(path), "bytes,", "%.0f%% of all pixels" % (100*(result > 0).mean()))
