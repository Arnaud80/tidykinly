"""Regenerate browser icons from the favicon's simple vector geometry (Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent

def render(size):
    scale = 8
    image = Image.new('RGBA', (64 * scale, 64 * scale), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    points = lambda values: [(int(x * scale), int(y * scale)) for x, y in values]
    draw.rounded_rectangle((0, 0, 64 * scale - 1, 64 * scale - 1), radius=14 * scale, fill='#f7f3eb')
    draw.line(points([(17, 23), (32, 9), (47, 23)]), fill='#df8c49', width=6 * scale, joint='curve')
    draw.polygon(points([(27, 27), (35, 27), (35, 34), (45, 34), (45, 41), (35, 41), (35, 49), (36, 52), (39, 53), (44, 51), (44, 58), (38, 60), (32, 58), (28, 54), (27, 49), (27, 41), (21, 41), (21, 34), (27, 34)]), fill='#183c29')
    return image.resize((size, size), Image.Resampling.LANCZOS)

render(32).save(ROOT / 'public/favicon-32.png')
render(180).save(ROOT / 'public/apple-touch-icon.png')
render(64).save(ROOT / 'public/favicon.ico', sizes=[(16,16), (32,32), (48,48), (64,64)])
