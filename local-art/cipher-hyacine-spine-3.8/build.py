"""Rebuild both combat rigs from the supplied 1406 and 1409 folders."""
import json
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
EXPORT = ROOT / 'local-art/anaxa-spine-3.8/export-skeleton.mjs'


def export(rig, directory, name):
    with TemporaryDirectory() as temp:
        source = Path(temp) / 'rig.json'
        source.write_text(json.dumps(rig), encoding='utf-8')
        subprocess.run(['node', EXPORT, source, directory / (name + '.skel')], check=True)


def rotate(*frames):
    return {'rotate': [{'time': time, 'angle': angle} for time, angle in frames]}


def build(folder, slug, number, gesture):
    directory = ROOT / ('plugins/hsr-' + slug) / 'assets/spine' / slug
    directory.mkdir(parents=True, exist_ok=True)
    src = folder / number
    rig = json.loads((src / (number + '_3.8') / (number + '.json')).read_bytes())
    bounds = json.loads((src / (number + '.json')).read_bytes())['skeleton']
    # The distributed atlas and its 3.8 rig use 18% of the source editor coordinates.
    rig['skeleton'].update({k: 0.18 * bounds[k] for k in ('width', 'height', 'x')})
    rig['bones'][0]['y'] -= 0.18 * bounds['y']
    rig['skeleton']['y'] = 0
    idle = rig['animations']['idel']
    rig['animations'] = {'Idle': idle, 'Attack': {
        'bones': {gesture: rotate((0, 0), (0.12, -8), (0.27, 14), (0.55, 0))},
        'events': [{'time': 0.27, 'name': 'OnAttack'}],
    }, 'Skill_1': {'bones': {gesture: rotate((0, 0), (0.24, -14), (0.5, 18), (0.85, 0))}},
        'Die': {'bones': {'root': rotate((0, 0), (0.2, -8), (0.55, -54))}}}
    rig['events'] = {'OnAttack': {}}
    for ext in ('atlas', 'png'):
        shutil.copyfile(src / f'{number}.{ext}', directory / f'{number}.{ext}')
    export(rig, directory, number)


def companion():
    plugin = ROOT / 'plugins/hsr-hyacine'
    directory = plugin / 'assets/spine/ica'
    directory.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(plugin / 'assets/art/hyacine/ica.png', directory / 'ica.png')
    (directory / 'ica.atlas').write_text('ica.png\nsize:128,128\nfilter:Linear,Linear\nica\nbounds:0,0,128,128\n')
    export({
        'skeleton': {'spine': '3.8.99', 'x': -64, 'y': 0, 'width': 128, 'height': 128},
        'bones': [{'name': 'root'}], 'slots': [{'name': 'ica', 'bone': 'root', 'attachment': 'ica'}],
        'skins': [{'name': 'default', 'attachments': {'ica': {'ica': {'width': 128, 'height': 128, 'y': 64}}}}],
        'animations': {'Idle': {'bones': {'root': {'translate': [
            {'y': 0}, {'time': 0.6, 'y': 7}, {'time': 1.2, 'y': 0}]}}}},
    }, directory, 'ica')


if __name__ == '__main__':
    for args in [('cipher', '1406', 'root'), ('hyacine', '1409', '上半身')]:
        build(Path(sys.argv[1]), *args)
    companion()
