"""Reuse the existing app identity instead of shipping Capacitor starter artwork."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "ios/App/App/Assets.xcassets"

with Image.open(ROOT / "public/pwa-icon-512.png") as original:
    icon = original.convert("RGB")
    icon.resize((1024, 1024), Image.Resampling.LANCZOS).save(
        ASSETS / "AppIcon.appiconset/AppIcon-512@2x.png"
    )
    splash = Image.new("RGB", (2732, 2732), icon.getpixel((0, 0)))
    mark = icon.resize((512, 512), Image.Resampling.LANCZOS)
    splash.paste(mark, ((2732 - 512) // 2, (2732 - 512) // 2))
    for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
        splash.save(ASSETS / "Splash.imageset" / name)