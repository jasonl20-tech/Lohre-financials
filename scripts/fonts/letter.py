# Makes the two fonts of our letters from the Inter of the website (SIL Open Font License): fixed weights, and only the
# signs a PDF can write with WinAnsiEncoding. A PDF cannot hold the variable WOFF2 file itself.
# Needs fontTools and brotli:  python3 scripts/fonts/letter.py
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FOLDER = 'public/assets/fonts/'
signs = {ord(bytes([code]).decode('cp1252')) for code in range(32, 256) if code not in (0x7F, 0x81, 0x8D, 0x8F, 0x90, 0x9D)}
for weight in (400, 600):
    font = TTFont(FOLDER + 'InterVariable.woff2')
    axes = {axis.axisTag: axis.defaultValue for axis in font['fvar'].axes}
    font = instantiateVariableFont(font, {**axes, 'wght': weight})
    options = Options(layout_features=['kern'], hinting=False, name_IDs=[0, 1, 2, 3, 4, 6, 13, 14], notdef_outline=True)
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=signs)
    subsetter.subset(font)
    font.flavor = None
    font.save(f'{FOLDER}letter-{weight}.ttf')
    scale = 1000 / font['head'].unitsPerEm
    box = [round(getattr(font['head'], name) * scale) for name in ('xMin', 'yMin', 'xMax', 'yMax')]
    print(weight, axes, 'box', box, 'ascent', round(font['hhea'].ascent * scale), 'descent', round(font['hhea'].descent * scale), 'cap', round(font['OS/2'].sCapHeight * scale))
