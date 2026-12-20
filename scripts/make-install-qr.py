"""Render the guest "install the app" QR code and a printable desk card.

One-off marketing asset generator (not part of the app build). Run with the
helper venv that has qrcode + pillow + opencv installed:

    /tmp/qrvenv/bin/python scripts/make-install-qr.py

Outputs to artifacts/:
    install-qr.png       bare QR, transparent-friendly, for Messenger/FB posts
    install-qr-card.png  A6 portrait card to print and put on the desk
"""

from pathlib import Path

import qrcode
from PIL import Image, ImageDraw, ImageFont

SITE = "https://cosmos-compass-adventures-ag1lcy.freebuff.site/install"
HOST = "cosmos-compass-adventures-ag1lcy.freebuff.site/install"

MAROON = (139, 15, 32)
INK = (31, 26, 27)
MUTED = (107, 100, 101)
CREAM = (253, 248, 246)
WHITE = (255, 255, 255)

JAKARTA = "/tmp/fonts/PlusJakarta.ttf"
SERIF = "/tmp/fonts/InstrumentSerif.ttf"
ICON = Path("public/icons/icon-512.png")

OUT = Path("artifacts")


def font(path: str, size: int, weight: int | None = None) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(path, size)
    if weight is not None:
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
    return f


def make_qr(size: int, border: int) -> Image.Image:
    qr = qrcode.QRCode(
        error_correction=qrcode.constants.ERROR_CORRECT_H,  # most forgiving
        box_size=10,
        border=border,
    )
    qr.add_data(SITE)
    qr.make(fit=True)
    img = qr.make_image(fill_color=MAROON, back_color=WHITE).convert("RGB")
    return img.resize((size, size), Image.NEAREST)


def centered(draw: ImageDraw.ImageDraw, y: int, text: str, f, fill, width: int) -> int:
    w = draw.textlength(text, font=f)
    draw.text(((width - w) / 2, y), text, font=f, fill=fill)
    return int(w)


def build_card() -> Image.Image:
    W, H = 1240, 1754  # A6-ish portrait at ~300 dpi
    card = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(card)

    # Header band with the company icon + lockup.
    band_h = 330
    d.rectangle([0, 0, W, band_h], fill=MAROON)
    icon = Image.open(ICON).convert("RGBA").resize((150, 150), Image.LANCZOS)
    card.paste(icon, (90, 92), icon)

    brand = font(JAKARTA, 34, 700)
    d.text((272, 108), "COSMOS COMPASS", font=brand, fill=WHITE)
    d.text((272, 152), "ADVENTURE PHILIPPINES", font=font(JAKARTA, 24, 500), fill=(255, 219, 214))
    d.line([272, 200, 500, 200], fill=(255, 219, 214), width=2)
    d.text((272, 218), "Cebu day tours · island escapes", font=font(JAKARTA, 24, 400), fill=(255, 235, 232))

    # Headline
    centered(d, 392, "Scan to install our app", font(SERIF, 82), INK, W)
    centered(d, 494, "Your tours, bookings and alerts — one tap away.", font(JAKARTA, 30, 400), MUTED, W)

    # QR framed on a soft card
    qr_size = 720
    qr = make_qr(qr_size, border=2)
    frame = 40
    box_w = qr_size + frame * 2
    x0 = (W - box_w) // 2
    y0 = 566
    d.rounded_rectangle(
        [x0 - 6, y0 - 6, x0 + box_w + 6, y0 + box_w + 6],
        radius=36,
        fill=CREAM,
        outline=(233, 214, 213),
        width=3,
    )
    card.paste(qr, (x0 + frame, y0 + frame))

    # Steps
    step_f = font(JAKARTA, 28, 500)
    num_f = font(JAKARTA, 26, 700)
    steps = [
        "Open your phone camera and point it here.",
        "Tap the link that pops up.",
        'Tap "Install app" — or Share → "Add to Home Screen".',
    ]
    y = y0 + box_w + 66
    for i, text in enumerate(steps, start=1):
        d.ellipse([88, y + 2, 128, y + 42], fill=MAROON)
        tw = d.textlength(str(i), font=num_f)
        d.text((108 - tw / 2, y + 8), str(i), font=num_f, fill=WHITE)
        d.text((150, y + 6), text, font=step_f, fill=INK)
        y += 66

    # Footer
    d.rectangle([0, H - 108, W, H], fill=MAROON)
    centered(d, H - 84, "Works on Android and iPhone", font(JAKARTA, 26, 600), WHITE, W)
    centered(d, H - 46, HOST, font(JAKARTA, 17, 400), (255, 214, 208), W)

    return card


def main() -> None:
    OUT.mkdir(exist_ok=True)

    plain = make_qr(1200, border=3)
    plain.save(OUT / "install-qr.png")
    print("wrote", OUT / "install-qr.png", plain.size)

    card = build_card()
    card.save(OUT / "install-qr-card.png")
    print("wrote", OUT / "install-qr-card.png", card.size)


if __name__ == "__main__":
    main()
