"""Build the local Hysilens media and editable combat skeleton from the two supplied ZIPs."""

import argparse
import io
import json
import shutil
import subprocess
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops, ImageDraw

AUTHORING = Path(__file__).resolve().parent
ROOT = AUTHORING.parents[1]
PLUGIN = ROOT / 'plugins' / 'hsr-hysilens'
CACHE = ROOT / '.cache' / 'plugin-authoring' / 'hsr-hysilens'

# (left, top, width, height) in the single additional Spine atlas page.
REGIONS = {
    'sword': (2, 2, 232, 58),
    'slash': (238, 2, 262, 224),
    'wave': (2, 62, 226, 162),
    'bow': (2, 230, 162, 16),
    'front-skirt-inner': (166, 230, 150, 104),
    'front-skirt': (318, 230, 108, 103),
}


def read_image(archive, name):
    return Image.open(io.BytesIO(archive.read(name))).convert('RGBA')


def reference_crop(image, box):
    # Coordinates use a 1500px-wide view of the supplied reference sheet.
    scale = image.width / 1500
    return image.crop(tuple(round(p * scale) for p in box))


def export_cards(archive, dest):
    icon = read_image(archive, '海瑟音/-/BTD Hysilens icon.png')
    icon = icon.crop(icon.getbbox()).resize((180, 180), Image.Resampling.LANCZOS)
    icon.save(dest / 'avatar.png')

    sheet = read_image(archive, '海瑟音/Hysilens model references by DragaliaArchive.png')
    figure = reference_crop(sheet, (715, 16, 962, 351))
    outline = [
        (822, 16), (863, 16), (884, 88), (919, 109), (966, 153), (945, 161),
        (922, 151), (894, 136), (889, 157), (917, 223), (934, 286), (928, 309),
        (870, 310), (878, 350), (803, 350), (808, 315), (745, 330), (730, 305),
        (765, 203), (785, 147), (771, 143), (721, 165), (715, 148), (747, 115), (796, 89),
    ]
    mask = Image.new('L', figure.size)
    sx, sy = figure.width / 247, figure.height / 335
    ImageDraw.Draw(mask).polygon([((x - 715) * sx, (y - 16) * sy) for x, y in outline], fill=255)
    red, green, blue, _ = figure.split()
    min_channel = ImageChops.darker(red, ImageChops.darker(green, blue))
    matte = min_channel.point([255 if v < 246 else round((255 - v) * 255 / 9) for v in range(256)])
    figure.putalpha(ImageChops.multiply(mask, matte))

    portrait_box = (797, 18, 881, 186)
    portrait = figure.crop(tuple(round((p - start) * scale) for p, start, scale in
                                 zip(portrait_box, (715, 16, 715, 16), (sx, sy, sx, sy))))
    portrait = portrait.resize((180, 360), Image.Resampling.LANCZOS)
    portrait.save(dest / 'shop-portrait.png')
    figure.resize((494, 670), Image.Resampling.LANCZOS).save(dest / 'illustration.png')


def sword(archive, size):
    # Isolate the supplied blade from its effect sheet before straightening it.
    sheet = read_image(archive, '海瑟音/-/BTD Hysilens 3.png')
    scale = sheet.width / 750
    bounds = tuple(round(v * scale) for v in (0, 303, 298, 405))
    blade = sheet.crop(bounds)
    mask = Image.new('L', blade.size)
    points = [(0, 101), (4, 91), (91, 59), (174, 32), (223, 16), (297, 0),
              (297, 8), (259, 25), (215, 43), (132, 65), (61, 87), (0, 102)]
    ImageDraw.Draw(mask).polygon([(round(x * scale), round(y * scale)) for x, y in points], fill=255)
    blank = Image.new('RGBA', blade.size)
    blade = Image.composite(blade, blank, mask).rotate(163, expand=True, resample=Image.Resampling.BICUBIC)
    blade = blade.crop(blade.getbbox())
    blade.thumbnail((size[0] - 4, size[1] - 4), Image.Resampling.LANCZOS)
    blade = blade.resize((blade.width, min(size[1] - 4, round(blade.height * 1.6))), Image.Resampling.LANCZOS)
    result = Image.new('RGBA', size)
    result.alpha_composite(blade, ((size[0] - blade.width) // 2, (size[1] - blade.height) // 2))
    return result


def energy(size, is_slash):
    image = Image.new('RGBA', size)
    d = ImageDraw.Draw(image)
    if is_slash:
        # A tapered crescent with a bright advancing edge.
        d.polygon([(0, 9), (53, 17), (121, 48), (177, 89), (226, 142), (252, 193),
                   (259, 223), (237, 191), (204, 160), (155, 123), (99, 86), (38, 42)],
                  fill=(92, 116, 246, 110))
        d.line([(3, 9), (55, 21), (119, 51), (174, 91), (220, 140), (254, 203)],
               fill=(151, 228, 255, 226), width=6, joint='curve')
        d.line([(70, 44), (120, 69), (166, 102), (208, 142)], fill=(237, 249, 255, 245), width=3)
        dots = [(58, 41, 5), (135, 82, 6), (215, 183, 5), (178, 133, 4)]
    else:
        for i in range(3):
            d.arc((i * 18, i * 12, 192 - i * 28, 156 - i * 14), -76, 76,
                  fill=(101 + i * 38, 215, 255, 185 - i * 24), width=5 - i)
        for x, y in [(147, 52), (114, 82), (161, 105)]:
            d.ellipse((x - 6, y + 17, x + 6, y + 25), fill=(229, 198, 255, 180))
            d.line([(x + 5, y + 19), (x + 5, y), (x + 15, y + 5)], fill=(229, 198, 255, 180), width=3)
        dots = [(66, 33, 3), (165, 52, 4), (197, 70, 5), (200, 118, 4), (215, 93, 2)]
    for x, y, radius in dots:
        d.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(189, 241, 255, 220))
    return image


def export_spine(rig_archive, art_archive, dest):
    source = CACHE / 'source.json'
    editable = CACHE / 'hysilens.json'
    source.write_bytes(rig_archive.read('1410/1410_3.8/1410.json'))
    subprocess.run(['node', str(AUTHORING / 'author-combat.mjs'), str(source), str(editable)], check=True)
    subprocess.run(['node', str(AUTHORING.parent / 'anaxa-spine-3.8' / 'export-skeleton.mjs'),
                    str(editable), str(dest / 'hysilens.skel')], check=True)

    (dest / '1410.png').write_bytes(rig_archive.read('1410/1410.png'))
    atlas = rig_archive.read('1410/1410.atlas').decode().rstrip()
    atlas += '\n\nprops.png\nsize:512,336\nfilter:Linear,Linear\n'
    sprites = Image.new('RGBA', (512, 336))
    meshes = json.loads(source.read_text())['skins'][0]['attachments']
    for name, (x, y, width, height) in REGIONS.items():
        atlas += f'{name}\nbounds:{x},{y},{width},{height}\n'
        size = width, height
        if name == 'sword':
            art = sword(art_archive, size)
        elif name.startswith('front-skirt'):
            panel = '裙瓣 上' if name == 'front-skirt-inner' else '裙瓣 下'
            art = read_image(rig_archive, '1410/' + panel + '.png')
            mesh = meshes[panel][panel]
            # The original packed region includes neighboring pieces outside its mesh.
            # Keep only the triangles that actually render as skirt fabric.
            mask = Image.new('L', size)
            pen = ImageDraw.Draw(mask)
            uv = list(zip(mesh['uvs'][::2], mesh['uvs'][1::2]))
            indices = mesh['triangles']
            for i in range(0, len(indices), 3):
                pen.polygon([(round(uv[j][0] * width), round(uv[j][1] * height))
                             for j in indices[i:i + 3]], fill=255)
            art.putalpha(ImageChops.multiply(art.getchannel('A'), mask))
        elif name == 'bow':
            art = Image.new('RGBA', size)
            pen = ImageDraw.Draw(art)
            pen.line([(3, 11), (45, 4), (130, 3), (158, 5), (158, 11)],
                     fill=(198, 154, 230, 255), width=5)
            pen.line([(8, 12), (158, 10)], fill=(238, 231, 253, 255), width=3)
            pen.rectangle((9, 7, 25, 12), fill=(78, 53, 98, 255))
        else:
            art = energy(size, is_slash=name == 'slash')
        sprites.alpha_composite(art, (x, y))
    (dest / 'hysilens.atlas').write_text(atlas, encoding='utf-8')
    sprites.save(dest / 'props.png')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('rig_zip', type=Path, help='Downloaded 1410 Spine ZIP')
    parser.add_argument('art_zip', type=Path, help='Downloaded Hysilens references ZIP')
    parser.add_argument('--voices', type=Path, help='Directory containing the eight downloaded Chinese MP3s')
    args = parser.parse_args()
    if args.voices:
        dest = PLUGIN / 'voice'
        dest.mkdir(exist_ok=True)
        for source, target in [
            ('ryy6h4xb46v2crs48qouf0l4rvuiz09.mp3', 'select.mp3'),
            ('oek6oiy0d7ozdgytgkmwj6cabmpzwz2.mp3', 'place.mp3'),
            ('hbfc9yi5br1sgd6fjc1vckd4an4k2dw.mp3', 'start.mp3'),
            ('5aubcy62t75xf6h7vdde7cwphajsmvx.mp3', 'face-enemy.mp3'),
            ('cfmdyj9s012spgzo33jj7wtncioh9pj.mp3', 'downed.mp3'),
            ('rk2nfryaflksaa9rlsxtea67ki5twry.mp3', 'basic-attack.mp3'),
            ('9vob68sy7vfjwg56u3j0bcaatflzp9a.mp3', 'tide-strings-01.mp3'),
            ('d864ywk6swv4v3770nhyselpjc5w9pu.mp3', 'tide-strings-02.mp3'),
        ]:
            shutil.copyfile(args.voices / source, dest / target)

    spine = PLUGIN / 'assets' / 'spine' / 'hysilens'
    art = PLUGIN / 'assets' / 'art' / 'hysilens'
    for folder in [CACHE, spine, art]:
        folder.mkdir(parents=True, exist_ok=True)

    with ZipFile(args.rig_zip) as rig_archive, ZipFile(args.art_zip) as art_archive:
        export_spine(rig_archive, art_archive, spine)
        export_cards(art_archive, art)
    print(f'Exported local media to {PLUGIN / "assets"} and editable Spine JSON to {CACHE}')


if __name__ == '__main__':
    main()
