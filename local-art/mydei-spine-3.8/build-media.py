"""Build Mydei's battle model from the supplied 1404 rig archive."""
import argparse
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile


def rotations(points):
    return {"rotate": [{"time": time, "angle": angle} for time, angle in points]}


def export(archive):
    root = Path(__file__).resolve().parents[2]
    dest = root / "plugins/hsr-mydei/assets/spine/mydei"
    dest.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive) as source:
        rig = json.loads(source.read("1404/1404_3.8/1404.json"))
        for ext in ("png", "atlas"):
            (dest / f"1404.{ext}").write_bytes(source.read(f"1404/1404.{ext}"))

    # The archive supplies a looping idle. Animate the torso and arm chains
    # on the same rig for a forward punch, a two-arm sweep and a knockdown.
    rig["animations"] = {
        "Idle": rig["animations"]["idel"],
        "Attack": {
            "bones": {
                "身体13": rotations([(0, 0), (0.12, -9), (0.24, 13), (0.52, 0)]),
                "身体14": rotations([(0, 0), (0.12, -24), (0.24, 36), (0.52, 0)]),
                "身体17": rotations([(0, 0), (0.12, 17), (0.24, -29), (0.52, 0)]),
            },
            "events": [{"time": 0.24, "name": "OnAttack"}],
        },
        "Skill_1": {"bones": {
            "身体13": rotations([(0, 0), (0.12, -15), (0.28, 18), (0.65, 0)]),
            "身体14": rotations([(0, 0), (0.12, -35), (0.28, 52), (0.65, 0)]),
            "身体15": rotations([(0, 0), (0.12, 22), (0.28, -46), (0.65, 0)]),
        }},
        "Die": {"bones": {
            "身体": rotations([(0, 0), (0.18, -9), (0.5, -58)]),
        }},
    }
    rig["events"] = {"OnAttack": {}}
    # Bounds of the setup pose in the 3.8 rig's coordinates.
    rig["bones"][0]["y"] += 61.66  # Align the feet with the tile origin.
    rig["skeleton"].update(x=-150, y=0, width=274, height=384)
    with TemporaryDirectory() as tmp:
        editable = Path(tmp) / "mydei.json"
        editable.write_text(json.dumps(rig), encoding="utf-8")
        subprocess.run(["node", root / "local-art/anaxa-spine-3.8/export-skeleton.mjs",
                        editable, dest / "1404.skel"], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    export(parser.parse_args().archive)
