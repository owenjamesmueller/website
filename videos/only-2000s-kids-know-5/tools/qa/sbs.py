import sys
from PIL import Image
a, b = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB'); H = 600
a = a.resize((round(a.width * H / a.height), H)); b = b.resize((round(b.width * H / b.height), H))
s = Image.new('RGB', (a.width + b.width + 8, H), (255, 255, 255)); s.paste(a, (0, 0)); s.paste(b, (a.width + 8, 0)); s.save(sys.argv[3], quality=85)
