"""Generate bundled platform assets from the approved, full-resolution app logo."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"


def square(icon, size, fraction=1.0):
    canvas = Image.new("RGB", (size, size), "black")
    mark = ImageOps.contain(icon, (round(size * fraction), round(size * fraction)), Image.Resampling.LANCZOS)
    canvas.paste(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    return canvas


def generate():
    with Image.open(ROOT / "resources/app-logo.png") as source:
        icon = source.convert("RGB")
    for name, size, fraction in [
        ("favicon.png", 64, 1.0),
        ("apple-touch-icon.png", 180, 1.0),
        ("pwa-icon-192.png", 192, 1.0),
        ("pwa-icon-512.png", 512, 1.0),
        ("pwa-icon-maskable-512.png", 512, 0.8),
    ]:
        square(icon, size, fraction).save(ROOT / "public" / name, optimize=True)

    square(icon, 512).save(ROOT / "electron/icon.png", optimize=True)
    square(icon, 256).save(ROOT / "electron/icon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    square(icon, 1024).save(ROOT / "electron/icon.icns")

    for density, size, foreground in [
        ("mdpi", 48, 108), ("hdpi", 72, 162), ("xhdpi", 96, 216),
        ("xxhdpi", 144, 324), ("xxxhdpi", 192, 432),
    ]:
        folder = RES / f"mipmap-{density}"
        square(icon, size, 0.9).save(folder / "ic_launcher.png", optimize=True)
        round_icon = square(icon, size, 0.9).convert("RGBA")
        mask = Image.new("L", (size, size))
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        round_icon.putalpha(mask)
        round_icon.save(folder / "ic_launcher_round.png", optimize=True)
        # Android adaptive layers are 108dp, with a 66dp central safe region.
        # Fit the complete circular logo inside 64dp; the launcher applies its mask.
        square(icon, foreground, 64 / 108).save(folder / "ic_launcher_foreground.png", optimize=True)

    for splash_path in RES.glob("drawable*/splash.png"):
        with Image.open(splash_path) as existing:
            width, height = existing.size
        splash = Image.new("RGB", (width, height), "black")
        mark = square(icon, round(min(width, height) * 0.3))
        splash.paste(mark, ((width - mark.width) // 2, (height - mark.height) // 2))
        splash.save(splash_path, optimize=True)
    print("Generated web, Windows/macOS and Android app artwork from resources/app-logo.png.")


if __name__ == "__main__":
    generate()