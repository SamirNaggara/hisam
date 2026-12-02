#!/usr/bin/env python3
"""Genere assets/noel/characters.png + characters.json : les costumes de Noel,
pixel art 24x28 (plus grand et plus detaille que les personnages de tous les
jours), 4 directions x 3 frames, une ligne par costume.

    python3 tools/gen_noel.py                       # ecrit assets/noel/characters.{png,json}
    python3 tools/gen_noel.py --preview /tmp/n.png  # apercu agrandi

Chaque costume est dessine deux fois en ASCII : de face et de profil (gauche).
Le profil droit est le miroir. Le dos est deduit de la face : dans certaines
zones (le visage, le devant du costume), des couleurs sont remplacees par
celles des cheveux, du bonnet ou du dos (cle "back" de chaque costume). Le contour sombre est ajoute automatiquement autour de la
silhouette, les frames de marche sont deduites de la pose au repos.

Une ligne de 12 caracteres est la moitie gauche d'une ligne symetrique ; une
ligne de 24 caracteres est ecrite telle quelle. Licence CC0.
"""
import argparse
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "noel")
OUT_PNG = os.path.join(OUT_DIR, "characters.png")
OUT_JSON = os.path.join(OUT_DIR, "characters.json")

W, H = 24, 28
DIRS = ["down", "left", "right", "up"]
FRAMES_PER_DIR = 3
WALK_CYCLE = [1, 0, 2, 0]
FPS = 8
OUTLINE = (34, 22, 38, 255)

# Couleurs communes ; chaque costume peut en redefinir
BASE = {
    "R": "#d9293b", "r": "#9c1b2b",
    "W": "#fbfbff", "w": "#c5d3e8",
    "S": "#f7c9a3", "s": "#e2a47f", "c": "#f2777b",
    "E": "#2a1a2c", "e": "#ffffff",
    "Y": "#f6c945", "y": "#c48c1b",
    "G": "#2fa25a", "g": "#1b6c3b",
    "B": "#2b2735", "b": "#4d4859",
    "N": "#8b5a34", "n": "#5d391f",
    "O": "#f38b26", "o": "#c05f17",
    "P": "#f59ac0", "U": "#3c71d6", "u": "#244690",
    "L": "#a8dcff", "M": "#e6c79c", "V": "#8b55d6",
}


def rows(*lines):
    out = []
    for ln in lines:
        if len(ln) == 12:
            ln = ln + ln[::-1]
        assert len(ln) == W, (len(ln), ln)
        out.append(ln)
    assert len(out) == H, len(out)
    return out


# ---------------------------------------------------------------- costumes

SANTA = dict(
    key="pere-noel", label="Père Noël", hands="#f7c9a3",
    back=[((8, 15), (0, 24), {"S": "W", "E": "W", "c": "W"}), ((15, 19), (0, 24), {"W": "R", "w": "r"}), ((19, 20), (0, 24), {"Y": "B"})],
    legs=22,
    down=rows(
        "........................",
        "..........RRRR..........",
        "........RRRRRRRRr.......",
        ".......RRRRRRRRRRrr.....",
        "......RRRRRRRRRRRRRrr...",
        "......RRRRRRRRRRRRR.rr..",
        ".....WWWWWWWWWWWWWW.WWW.",
        ".....wWWWWWWWWWWWWw.WWW.",
        "......SSSSSS",
        "......SSESSS",
        "......SSESSS",
        ".....WcSSSSc",
        ".....WWWWWWW",
        ".....WWWWWww",
        "......WWWWWW",
        "....RRRwWWWW",
        "...RRRRRwWWW",
        "...RRRRRRwWW",
        "...RRRRRRRRR",
        "...SBBBBBBYY",
        "...SRRRRRRRR",
        "....WWWWWWWW",
        ".......rrr..",
        ".......rrr..",
        ".......rrr..",
        "......BBBB..",
        ".....BBBBB..",
        "........................",
    ),
    left=rows(
        "........................",
        "...........RRRR.........",
        ".........RRRRRRRRr......",
        "........RRRRRRRRRRrr....",
        ".......RRRRRRRRRRRRRrr..",
        ".......RRRRRRRRRRRRR.rr.",
        "......WWWWWWWWWWWWWW.WW.",
        "......wWWWWWWWWWWWWw.WW.",
        ".......SSSSSSSSWWWW.....",
        ".......SESSSSSSSWWW.....",
        ".......SESSSSSSSWWW.....",
        "......cSSSSScSSWWW......",
        "......WWWWWWWSSWW.......",
        ".....WWWWWWWWWWW........",
        ".....WWWWWWWWWWRR.......",
        "......wWWWWWRRRRRR......",
        "......wWWWRRRrrRRRR.....",
        ".......RRRRRRrrRRRR.....",
        ".......RRRRRRrrRRRR.....",
        ".......BBYBBBSSBBBB.....",
        ".......RRRRRRRRRRRR.....",
        ".......WWWWWWWWWWWW.....",
        ".........rrr..rrr.......",
        ".........rrr..rrr.......",
        ".........rrr..rrr.......",
        "........BBBB.BBBB.......",
        ".......BBBBB.BBBB.......",
        "........................",
    ),
    split=13,
)

MERE_NOEL = dict(
    key="mere-noel", label="Mère Noël", hands="#f7c9a3",
    back=[((7, 14), (0, 24), {"S": "W", "E": "W", "Y": "W", "c": "W", "r": "W"}), ((16, 22), (6, 18), {"W": "R", "w": "r", "G": "R"})],
    legs=23,
    down=rows(
        "............",
        ".........WWW",
        "........WWww",
        ".........WWW",
        ".......WWWWW",
        "......WWWWWW",
        ".....WWWWWWW",
        ".....WWSSSSS",
        ".....WSYYYSS",
        ".....WSYEYSS",
        ".....WcSSSSS",
        ".....WSSSSrr",
        "......SSSSSS",
        "........SSSS",
        ".....WWWWWWW",
        "....RRWWWWWW",
        "...RRRRRRRRR",
        "...RRRRWWWWW",
        "...RRRRWWWGG",
        "...SRRRWWWWR",
        "...SRRRWWWWW",
        "...RRRRwwwww",
        "..RRRRRRRRRR",
        "..WWWWWWWWWW",
        "........................",
        "......BBB.....BBB.......".replace("......BBB.....BBB.......", ".......BBB....BBB......."),
        "......BBBB....BBBB......",
        "........................",
    ),
    left=rows(
        "........................",
        "..............WWW.......",
        ".............WWwwW......",
        "..............WWW.......",
        "..........WWWWWWW.......",
        "........WWWWWWWWWW......",
        ".......WWWWWWWWWWWW.....",
        ".......SSSSSSWWWWWW.....",
        "......YYYYYSSSWWWWW.....",
        "......YEYSSSSSWWWWW.....",
        ".......cSSSSSSSWWWW.....",
        ".......rSSSSSSWWWW......",
        "........SSSSSSWWW.......",
        "..........SSSS..........",
        ".........WWWWWWW........",
        "........RRWWWWWRR.......",
        ".......WRRRRRRRRRR......",
        ".......WWRRRRrrRRRR.....",
        ".......WWRRRRrrRRRR.....",
        ".......WWRRRRrrRRRR.....",
        ".......WWRRRRSSRRRR.....",
        ".......WWRRRRRRRRRRR....",
        "......RRRRRRRRRRRRRR....",
        "......WWWWWWWWWWWWWW....",
        "........................",
        ".........BBB...BBB......",
        "........BBBB..BBBB......",
        "........................",
    ),
    split=13,
)

LUTIN = dict(
    key="lutin", label="Lutin", hands="#f7c9a3",
    back=[((9, 15), (6, 18), {"S": "N", "E": "N", "c": "N", "r": "N", "s": "N"}), ((18, 19), (0, 24), {"Y": "n"})],
    legs=22,
    down=rows(
        ".................YY.....",
        "................YyY.....",
        "...............gG.......",
        ".............GGGG.......",
        "...........GGGGGg.......",
        ".........GGGGGGGg.......",
        "........GGGGGGGGg.......",
        "......RWRWRW",
        "......NNNNNN",
        "...S..SNSSSS",
        "...sSSSSESSS",
        "....sSSSESSS",
        "......cSSSSS",
        "......SSSSrr",
        ".......SSSSS",
        ".....RWRWRWR",
        "....GGGGGGGG",
        "....GGGGGGGG",
        "....nnnnnnYY",
        "...SGGGGGGGG",
        "...SGgGgGgGg",
        "........................",
        "........RR......RR......".replace("........RR......RR......", ".......RRR....RRR......."),
        ".......WWW....WWW.......",
        ".......RRR....RRR.......",
        "........................",
        "........................",
        "........................",
    ),
    left=rows(
        "..YY....................",
        "..YyY...................",
        "....Gg..................",
        ".....GGGG...............",
        "......GGGGGG............",
        "........................",
        "........................",
        ".......RWRWRWRWRW.......",
        "........NNNNNNNNNN......",
        "........SSSSSSNNNN......",
        ".......SESSSSSNSSN......",
        ".......SESSSSSSSSs......",
        "......SSSSScSSSSN.......",
        ".......rSSSSSSSNN.......",
        ".........SSSSS..........",
        "........RWRWRWRW........",
        "........GGGGGgGGG.......",
        "........GGGGGgGGG.......",
        "........nnnnnnnnn.......",
        "........GGGGGSGGG.......",
        "........GgGgGgGgG.......",
        "........................",
        ".........RRR..RRR.......",
        ".........WWW..WWW.......",
        ".........RRR..RRR.......",
        "........GGGG.GGGG.......",
        ".......GGGGG.GGGG.......",
        "........................",
    ),
    split=13,
)

RENNE = dict(
    key="renne", label="Renne au nez rouge", hands="#8b5a34",
    back=[((8, 14), (5, 19), {"e": "N", "E": "N", "M": "N", "R": "N", "n": "N"}), ((15, 22), (0, 24), {"M": "N", "R": "G"})],
    legs=22, glow=[11.5, 11], glowColor="#ff3b3b",
    down=rows(
        "..n..n......",
        "..n.n..n....",
        "...nn.n.....",
        "....nnn.....",
        "......nn....",
        "......NNNNNN",
        "..NNnNNNNNNN",
        "...NNNNNNNNN",
        ".....NeENNNN",
        ".....NeENNNN",
        ".....NNNNMMR",
        "......NNMMRR",
        "......NMMMMR",
        ".......MMMnn",
        "....GGGGGGGG",
        "...NGGGGGRGG",
        "...NNNNNNMMM",
        "...NNNNNNMMM",
        "...NNNNNMMMM",
        "...BNNNNNMMM",
        "....NNNNNNNN",
        "....NNNNNNNN",
        ".......NNN..",
        ".......NNN..",
        ".......nnn..",
        "......BBBB..",
        "......BBBB..",
        "............",
    ),
    left=rows(
        "..............n..n......",
        "..........n...n.n.......",
        "...........n..nn........",
        "............nnn.........",
        "............nn..........",
        "..........NNNNNN........",
        "........NNNNNNNNNNN.....",
        "........NNNNNNNNNnN.....",
        "........NeENNNNNNNNn....",
        "........NeENNNNNNN......",
        "......MMMNNNNNNNN.......",
        "....RRMMMMNNNNNN........",
        "....RRMMMMMNNNNN........",
        "......MMMMMNNNN.........",
        "..........GGGGGGG.......",
        ".........GGGGGGGGR......",
        ".........MMNNNNNNNG.....",
        ".........MMNNNNNNNR.....",
        ".........MMNNnNNNNN.....",
        ".........MMNNnNNNNN.....",
        ".........MNNNBNNNNN.....",
        ".........NNNNNNNNNN.....",
        ".........NNN..NNN.......",
        ".........NNN..NNN.......",
        ".........nnn..nnn.......",
        "........BBBB..BBB.......",
        "........BBBB..BBB.......",
        "........................",
    ),
    split=13,
)

BONHOMME = dict(
    key="bonhomme-de-neige", label="Bonhomme de neige", hands="#5d391f",
    back=[((8, 13), (0, 24), {"E": "W", "O": "W", "o": "w", "B": "W"}), ((16, 25), (9, 15), {"B": "W"})],
    legs=None,
    down=rows(
        "........BBBB",
        "........BBbB",
        "........BBBB",
        "........RRRR",
        "......BBBBBB",
        "........WWWW",
        ".......WWWWW",
        "......WWWWWW",
        "......WWEWWW",
        "......WWWWWO",
        "......wBWWWo",
        ".......WBWBW",
        "........wWWW",
        "......RRRRRR",
        ".....rRRRRRR",
        "......WWWWWW",
        "n...WWWWWWWW",
        ".n..WWWWWWBB",
        "..nnWWWWWWWW",
        "...WWWWWWWWW",
        "..WWWWWWWWBB",
        "..WWWWWWWWWW",
        "..wWWWWWWWWW",
        "..wWWWWWWWBB",
        "...wWWWWWWWW",
        "...wwWWWWWWW",
        "....wwwWWWWW",
        ".....wwwwwww",
    ),
    left=rows(
        "..........BBBB..........",
        "..........BbBB..........",
        "..........BBBB..........",
        "..........RRRR..........",
        "........BBBBBBBB........",
        ".........WWWWWW.........",
        "........WWWWWWWW........",
        "........WWWWWWWWW.......",
        "........WEWWWWWWW.......",
        "....OOOOOWWWWWWWw.......",
        "......ooWWWWWWWWw.......",
        "........BWBWWWWw........",
        ".........wWWWWw.........",
        "........RRRRRRRR........",
        "........RRRRRRRRRR......",
        "........WWWWWWWRRR......",
        "......WWWWWWWWWWRR......",
        ".....WWBWWWWWWWWWW......",
        ".....WWWWWnnWWWWWWw.....",
        "....WWWWWWWWnnWWWWw.....",
        "....WWBWWWWWWWnn.Ww.....",
        "....WWWWWWWWWWWWWww.....",
        "....wWWWWWWWWWWWWww.....",
        "....wWBWWWWWWWWWWw......",
        ".....wWWWWWWWWWWWw......",
        ".....wwWWWWWWWWWww......",
        "......wwwWWWWWwww.......",
        "........wwwwwww.........",
    ),
    split=None,
)

PAIN_EPICE = dict(
    key="pain-d-epice", label="Pain d'épice", hands="#c4773a",
    back=[((7, 12), (0, 24), {"E": "T", "W": "T", "c": "T"}), ((15, 20), (0, 24), {"R": "T", "G": "T"})],
    legs=22,
    colors={"T": "#c4773a", "t": "#94531f"},
    down=rows(
        "............",
        "............",
        "............",
        "............",
        "........TTTT",
        "......TTTTTT",
        ".....TTTTTTT",
        ".....TTEETTT",
        ".....TTEETTT",
        ".....TcTTTTT",
        ".....TTTWTTT",
        "......TTTWWW",
        "........TTTT",
        ".........TTT",
        "..TTTTTTTTTT",
        ".TWTTTTTTTRR",
        "..TTTTTTTTRR",
        "...TTTTTTTTT",
        ".....TTTTTGG",
        ".....TTTTTGG",
        ".....TTTTTTT",
        ".....TTTTTTT",
        ".....TTTTT..",
        ".....TTTTT..",
        ".....WTWTW..",
        ".....TTTTT..",
        "......TTT...",
        "............",
    ),
    left=rows(
        "........................",
        "........................",
        "........................",
        "........................",
        "..........TTTTTT........",
        ".........TTTTTTTT.......",
        "........TTTTTTTTTT......",
        "........TEETTTTTTT......",
        "........TEETTTTTTT......",
        "........cTTTTTTTTT......",
        "........WTTTTTTTTT......",
        ".........WWWTTTTT.......",
        "..........TTTTTT........",
        "...........TTTT.........",
        "..........TTTTTTT.......",
        ".........RTTTtTTTT......",
        "..........TTTtTTTT......",
        "..........GTTtTTTT......",
        "..........TTTWTTT.......",
        "..........YTTTTTT.......",
        "..........TTTTTTT.......",
        "..........TTTTTTT.......",
        ".........TTTT.TTT.......",
        ".........TTTT.TTT.......",
        ".........WTWT.WTW.......",
        ".........TTTT.TTT.......",
        "..........TT...TT.......",
        "........................",
    ),
    split=13,
)

CASSE_NOISETTE = dict(
    key="casse-noisette", label="Casse-noisette", hands="#f7c9a3",
    back=[((7, 14), (0, 24), {"S": "W", "E": "W", "c": "W", "B": "W"}), ((4, 6), (0, 24), {"Y": "B"}), ((14, 20), (0, 24), {"Y": "R"})],
    legs=21,
    down=rows(
        "...........R",
        "..........RR",
        "........BBBB",
        "........BBBB",
        "........BBYY",
        "........BbYY",
        "......YYYYYY",
        "......WSSSSS",
        "......WSESSS",
        "......WScSSS",
        "......WBBBBB",
        "......WBWWWW",
        "......WWSSSS",
        ".......WWWWW",
        "....YYRRRRRR",
        "...YYRRRRYRR",
        "...RRRRRRRRR",
        "...RRRRRRYRR",
        "...SRRRRRRRR",
        "...SBBBBBBYY",
        "....RRRRRRRR",
        ".......WWW..",
        ".......WWW..",
        ".......WWW..",
        ".......BBB..",
        "......BBBB..",
        ".....BBBBB..",
        "............",
    ),
    left=rows(
        "..............R.........",
        ".............RR.........",
        "..........BBBBBB........",
        "..........BBBBBB........",
        "..........YYBBBB........",
        "..........YYBbBB........",
        ".........YYYYYYYY.......",
        ".........SSSSSWWWW......",
        "........SESSSSWWWW......",
        "........ScSSSSSWWW......",
        "........BBBBBSSWW.......",
        "........BWWWBSWW........",
        "........WWWWWWW.........",
        ".........WWWWW..........",
        ".........RRRRYYR........",
        "........YRRRRYYRR.......",
        "........RRRRRRRRR.......",
        "........YRRRRRRRR.......",
        "........RRRRRSRRR.......",
        "........BBYBBBBBB.......",
        "........RRRRRRRRR.......",
        ".........WWW..WWW.......",
        ".........WWW..WWW.......",
        ".........WWW..WWW.......",
        ".........BBB..BBB.......",
        "........BBBB..BBB.......",
        ".......BBBBB.BBBB.......",
        "........................",
    ),
    split=13,
)

PINGOUIN = dict(
    key="pingouin", label="Pingouin", hands="#2b2735",
    back=[((5, 25), (4, 20), {"W": "B", "E": "B", "O": "B", "o": "B", "c": "B"})],
    legs=25,
    down=rows(
        "..........WW",
        "..........WW",
        "........RRRR",
        ".......RRRRR",
        "......WWWWWW",
        "......BBBBBB",
        ".....BBWWWWW",
        ".....BWWEWWW",
        ".....BWWEWWW",
        ".....BcWWWOO",
        ".....BBWWWoo",
        "......BBWWWW",
        ".....RRRRRRR",
        "....BRRRRRRR",
        "...BBWWWWWWW",
        "..BBBWWWWWWW",
        "..BB.BWWWWWW",
        "..B..BWWWWWW",
        ".....BWWWWWW",
        ".....BWWWWWW",
        ".....BBWWWWW",
        "......BBWWWW",
        ".......BBBBB",
        "........BBBB",
        "............",
        "......OOOO..",
        ".....OOOOO..",
        "............",
    ),
    left=rows(
        ".............WW.........",
        ".............WW.........",
        "...........RRRR.........",
        "..........RRRRRR........",
        ".........WWWWWWWW.......",
        ".........BBBBBBBBB......",
        "........WWWWBBBBBB......",
        "........WEWWWBBBBB......",
        "......OOWEWWBBBBBB......",
        ".....OOOWWWWBBBBBB......",
        "......ooWcWBBBBBB.......",
        "........WWWBBBBBB.......",
        "........RRRRRRRRRR......",
        "........RRRRRRRRRRR.....",
        "........WWWBBBBBBRR.....",
        "........WWWBBBbBBB......",
        "........WWWWBBbBBB......",
        "........WWWWBBBbBB......",
        "........WWWWBBBBbB......",
        "........WWWWBBBBBB......",
        "........WWWWWBBBBB......",
        ".........WWWWBBBB.......",
        "..........BBBBBB........",
        "...........BBBB.........",
        "........................",
        ".........OOO..OOO.......",
        "........OOOO.OOOO.......",
        "........................",
    ),
    split=13,
)

GRINCHEUX = dict(
    key="grincheux", label="Le Grincheux", hands="#79b53a",
    back=[((7, 14), (0, 24), {"K": "F", "E": "F", "W": "F", "f": "F"}), ((15, 18), (0, 24), {"W": "R"}), ((19, 20), (0, 24), {"Y": "B"})],
    legs=22,
    colors={"F": "#79b53a", "f": "#4f8524", "K": "#ffe14a"},
    down=rows(
        "........................",
        ".........RRRRRr.........",
        "........RRRRRRRRr.......",
        ".......RRRRRRRRRRr......",
        "......RRRRRRRRRRRRr.....",
        ".....WWWWWWWWWWWWWWrr...",
        ".....wWWWWWWWWWWWWw.rWW.",
        "......FffFFF",
        "......FFffFF",
        "......FKKEFF",
        "......FFFFFF",
        "......FEFFFF",
        "......FFEWWW",
        ".......FFFFF",
        ".....RRRRRRR",
        "....RRRRWWWW",
        "...FRRRRRWWW",
        "...FRRRRRRWW",
        "....RRRRRRRR",
        "....BBBBBBYY",
        "....WWWWWWWW",
        ".......fff..",
        ".......FFF..",
        ".......FFF..",
        ".......fff..",
        "......BBBB..",
        ".....BBBBB..",
        "........................",
    ),
    left=rows(
        "........................",
        "..........RRRRRr........",
        ".........RRRRRRRRr......",
        "........RRRRRRRRRRrr....",
        ".......RRRRRRRRRRRRRr...",
        "......WWWWWWWWWWWWWW.rr.",
        "......wWWWWWWWWWWWWw..WW",
        ".......FFFFFFFFFFFF...WW",
        ".......fFFFFFFFFFFF.....",
        "......FKEFFFFFFFFFF.....",
        ".....FFFFFFFFFFFFf......",
        "......FFfFFFFFFFF.......",
        "......EEEFFFFFFF........",
        "........FFFFFF..........",
        "........RRRRRRRR........",
        ".......WWWRRRRRRR.......",
        ".......WWRRRRFFRRR......",
        "........WRRRRRRRRR......",
        "........RRRRRRRRR.......",
        "........BBYBBBBBB.......",
        "........WWWWWWWWW.......",
        ".........fff..fff.......",
        ".........FFF..FFF.......",
        ".........FFF..FFF.......",
        ".........fff..fff.......",
        "........BBBB..BBB.......",
        ".......BBBBB.BBBB.......",
        "........................",
    ),
    split=13,
)

SAPIN = dict(
    key="sapin", label="Sapin", hands="#1b6c3b",
    back=[((0, 28), (0, 24), {"E": "G"})],
    legs=24, twinkle=True,
    down=rows(
        "...........Y",
        "..........YY",
        "..........YG",
        ".........GGG",
        "........GGGG",
        ".......GRGGW",
        "......GGGWGG",
        ".......GGGGG",
        "......GGGGGG",
        ".....GUGEGGY",
        "....GGGGEGWG",
        "......GGGGWG",
        ".....GGWWGGG",
        "....GGWGGGPG",
        "...GYGGGGGGG",
        "..GGGGGGRGGG",
        ".....GGGGGGG",
        "....GGGGGGGW",
        "...GGGGPGGWG",
        "..GRGGGGWWGG",
        ".GGGGGWWGGUG",
        "gggggggggggg",
        "..........NN",
        "..........NN",
        "......RRRRRR",
        "......rRRRRR",
        ".......rrrrr",
        "............",
    ),
    left=rows(
        "...........Y............",
        "..........YYY...........",
        "...........Y.G..........",
        "..........GGGG..........",
        ".........GGGGGG.........",
        "........GRGGGWGG........",
        ".......GGGGWGGGG........",
        "........GGGGGGGG........",
        ".......GGGGGGGGGG.......",
        "......GEGGGGGGYGG.......",
        "........................",
        ".......GGWGGGGGGG.......",
        "......GGWGGGGGRGGG......",
        ".....GPGGGGGGGGGGGG.....",
        "........................",
        "......GGGGGGGGWGGG......",
        "........................",
        "........................",
        "........................",
        "..GGGGWWWGGGGUGGGGRGGG..",
        "..gggggggggggggggggggg..",
        "...........NN...........",
        "...........NN...........",
        "........................",
        ".........RRR.RRR........",
        ".........rRR.rRR........",
        "..........rr..rr........",
        "........................",
    ),
    split=12,
)

COSTUMES = [SANTA, MERE_NOEL, LUTIN, RENNE, BONHOMME, PAIN_EPICE, CASSE_NOISETTE, PINGOUIN, GRINCHEUX, SAPIN]


# ---------------------------------------------------------------- rendu

def hex_rgba(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def palette(costume, twinkle_phase=0):
    pal = {k: hex_rgba(v) for k, v in BASE.items()}
    for k, v in costume.get("colors", {}).items():
        pal[k] = hex_rgba(v)
    if costume.get("twinkle") and twinkle_phase:
        # Le sapin clignote en marchant : les boules echangent leurs couleurs
        pal["R"], pal["U"], pal["Y"], pal["P"] = pal["Y"], pal["R"], pal["P"], pal["U"]
        pal["W"] = hex_rgba("#fff6b0")
    return pal


def shift_rows(grid, y0, x_from, x_to, dx=0, dy=0):
    """Deplace le bloc [y0..H) x [x_from..x_to) de (dx, dy)."""
    src = [list(r) for r in grid]
    out = [list(r) for r in grid]
    for y in range(y0, H):
        for x in range(x_from, x_to):
            out[y][x] = "."
    for y in range(y0, H):
        for x in range(x_from, x_to):
            ch = src[y][x]
            if ch == ".":
                continue
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and y0 <= ny < H:
                out[ny][nx] = ch
    return ["".join(r) for r in out]


def bob(grid, dy=-1, dx=0):
    out = [["."] * W for _ in range(H)]
    for y, r in enumerate(grid):
        for x, ch in enumerate(r):
            if ch != "." and 0 <= y + dy < H and 0 <= x + dx < W:
                out[y + dy][x + dx] = ch
    return ["".join(r) for r in out]


def walk_frames(costume, view):
    idle = costume[view]
    legs = costume.get("legs")
    if legs is None:
        # Pas de jambes : on se dandine (petit saut, leger balancement)
        return [idle, bob(idle, -1, -1 if view == "down" else 0), bob(idle, -1, 1 if view == "down" else 0)]
    if view == "down":
        # Une jambe remonte, l'autre reste au sol
        a = shift_rows(idle, legs, 0, 12, dy=-1)
        b = shift_rows(idle, legs, 12, W, dy=-1)
        return [idle, a, b]
    split = costume.get("split") or 12
    # Profil : jambes ecartees, puis l'inverse
    a = shift_rows(shift_rows(idle, legs, 0, split, dx=-1), legs, split, W, dx=1)
    b = shift_rows(shift_rows(idle, legs, 0, split, dx=1), legs, split, W, dx=-1)
    return [idle, bob(a, -1) if False else a, b]


def render(grid, pal):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != ".":
                px[x, y] = pal[ch]
    # Contour automatique autour de la silhouette
    solid = [[px[x, y][3] > 0 for x in range(W)] for y in range(H)]
    for y in range(H):
        for x in range(W):
            if solid[y][x]:
                continue
            if any(0 <= x + dx < W and 0 <= y + dy < H and solid[y + dy][x + dx]
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = OUTLINE
    return im


def mirror(grid):
    return [r[::-1] for r in grid]


def back_view(costume):
    """Le dos : la face, ou le visage et le devant prennent la couleur du dos."""
    grid = [list(r) for r in costume["down"]]
    for (y0, y1), (x0, x1), mapping in costume.get("back", []):
        for y in range(y0, min(y1, H)):
            for x in range(x0, min(x1, W)):
                grid[y][x] = mapping.get(grid[y][x], grid[y][x])
    return ["".join(r) for r in grid]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", help="ecrit un apercu agrandi a ce chemin")
    args = ap.parse_args()

    cols = len(DIRS) * FRAMES_PER_DIR
    sheet = Image.new("RGBA", (W * cols, H * len(COSTUMES)), (0, 0, 0, 0))
    meta = []
    for ci, costume in enumerate(COSTUMES):
        down = walk_frames(costume, "down")
        left = walk_frames(costume, "left")
        up = walk_frames(dict(costume, down=back_view(costume)), "down")
        frames = {"down": down, "left": left, "right": [mirror(f) for f in left], "up": up}
        for di, d in enumerate(DIRS):
            for fi in range(FRAMES_PER_DIR):
                pal = palette(costume, fi)
                sheet.paste(render(frames[d][fi], pal), ((di * FRAMES_PER_DIR + fi) * W, ci * H))
        entry = {"key": costume["key"], "label": costume["label"], "skin": costume["hands"]}
        if "glow" in costume:
            entry["glow"] = costume["glow"]
            entry["glowColor"] = costume["glowColor"]
        meta.append(entry)

    os.makedirs(OUT_DIR, exist_ok=True)
    sheet.save(OUT_PNG, optimize=True)
    with open(OUT_JSON, "w") as f:
        json.dump({
            "frameW": W, "frameH": H,
            "dirs": DIRS, "framesPerDir": FRAMES_PER_DIR,
            "walkCycle": WALK_CYCLE, "fps": FPS,
            "variants": meta,
        }, f, indent=2, ensure_ascii=False)
    print(f"{OUT_PNG} {sheet.size[0]}x{sheet.size[1]}, {len(COSTUMES)} costumes")

    if args.preview:
        s = 6
        big = sheet.resize((sheet.width * s, sheet.height * s), Image.NEAREST)
        bg = Image.new("RGBA", big.size, (58, 74, 110, 255))
        bg.alpha_composite(big)
        bg.save(args.preview)
        print("apercu :", args.preview)


if __name__ == "__main__":
    main()
