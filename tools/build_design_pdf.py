#!/usr/bin/env python3
"""Build docs/Super-Over-Design.pdf from docs/DESIGN.md.

Usage: python3 tools/build_design_pdf.py
Needs reportlab, Pillow and the DejaVu Sans fonts. Edit the Markdown, never the PDF.
Supports what DESIGN.md uses: headings, paragraphs, lists, tables, quotes, images, bold, code, links.
"""
import html, io, os, re
from PIL import Image as Picture
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Flowable, Frame, Image, KeepTogether, NextPageTemplate,
                                PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOCS = os.path.join(ROOT, 'docs')
FONTS = '/usr/share/fonts/truetype/dejavu/'
W, H, M = 612, 842, 40
NAVY, GREEN, LIME, INK, PALE, ROW, OLIVE, TINT = map(HexColor, (
    '#0B2038', '#066552', '#D9FF39', '#1B2F45', '#F4F8FA', '#E7EFF3', '#92B51F', '#EEF5DF'))
GROUPS = [('Match and input', 1), ('Batting and scoring', 4), ('Bowling and captaincy', 7),
          ('Presentation and progress', 13), ('Implementation and review', 16), ('Unreleased work', 22)]
for name, file in (('Body', 'DejaVuSans.ttf'), ('Bold', 'DejaVuSans-Bold.ttf'), ('Mono', 'DejaVuSansMono.ttf')):
    pdfmetrics.registerFont(TTFont(name, FONTS + file))
pdfmetrics.registerFontFamily('Body', normal='Body', bold='Bold', italic='Body', boldItalic='Bold')


def style(name, font='Body', size=9.5, lead=14.3, color=INK, **k):
    return ParagraphStyle(name, fontName=font, fontSize=size, leading=lead, textColor=color, **k)


BODY = style('body', spaceAfter=7)
H2 = style('h2', 'Bold', 19.5, 24, NAVY, spaceAfter=10)
H3 = style('h3', 'Bold', 11.4, 15, GREEN, spaceBefore=7, spaceAfter=6, keepWithNext=1)
KICK = style('kick', 'Bold', 6.6, 9, GREEN, spaceAfter=8)
CELL, KEY, HEAD = style('cell', size=8, lead=11.2), style('key', 'Bold', 8, 11.2, GREEN), style('head', 'Bold', 8, 11, white)
QUOTE = style('quote', size=8.2, lead=12)


def inline(text):
    text = html.escape(text, quote=False)
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{m[2]}" color="#066552"><b>{m[1]}</b></a>' if m[2].startswith('http') else f'<b>{m[1]}</b>', text)
    text = re.sub(r'`([^`]+)`', r'<font name="Mono" size="8">\1</font>', text)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)


class Anchor(Flowable):
    """Marks a chapter start for links, the outline and the contents page."""
    def __init__(self, number, title): super().__init__(); self.number, self.title = number, title
    def wrap(self, *_): return 0, 0
    def draw(self):
        c = self.canv; c.bookmarkPage(f'ch{self.number}'); c.addOutlineEntry(f'{self.number:02d}  {self.title}', f'ch{self.number}', 0)
        PAGES[self.number] = c.getPageNumber()


def picture(path, width, height):
    im = Picture.open(path).convert('RGB'); im.thumbnail((1500, 1900)); data = io.BytesIO(); im.save(data, 'JPEG', quality=88)
    k = min(width / im.width, height / im.height); data.seek(0)
    return Image(data, im.width * k, im.height * k)


def table(rows):
    n = len(rows[0]); width = W - 2 * M
    if n == 2:
        first = max(pdfmetrics.stringWidth(re.sub(r'\*\*|`', '', r[0]), 'Bold', 8) for r in rows) + 18
        first = max(82, min(first, 136)); widths = [first, width - first]
    else:
        size = [max(11, min(46, max(len(r[i]) for r in rows))) for i in range(n)]; widths = [width * s / sum(size) for s in size]
    cells = [[Paragraph(inline(c), HEAD) for c in rows[0]]] + [[Paragraph(inline(c), CELL if i else KEY) for i, c in enumerate(r)] for r in rows[1:]]
    return Table(cells, widths, repeatRows=1, spaceBefore=3, spaceAfter=10, style=TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), NAVY), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [PALE, ROW]), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 7), ('RIGHTPADDING', (0, 0), (-1, -1), 7), ('TOPPADDING', (0, 0), (-1, -1), 4.5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5.5)]))


def quote(text):
    return Table([[Paragraph(inline(text), QUOTE)]], [W - 2 * M], spaceBefore=5, spaceAfter=8, style=TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), TINT), ('LINEBEFORE', (0, 0), (0, -1), 3, OLIVE), ('LEFTPADDING', (0, 0), (-1, -1), 12),
        ('RIGHTPADDING', (0, 0), (-1, -1), 12), ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 8)]))


def parse(text):
    """Return the chapters as (number, title, flowables)."""
    chapters = []
    for part in re.split(r'^## ', text, flags=re.M)[1:]:
        title, body = part.split('\n', 1); number, title = title.split(' · ', 1); out = []
        for block in re.split(r'\n\s*\n', body.strip()):
            lines = block.split('\n')
            if block.startswith('### '): out.append(Paragraph(inline(block[4:]), H3))
            elif block.startswith('|'):
                out.append(table([[c.strip() for c in l.strip().strip('|').split('|')] for i, l in enumerate(lines) if i != 1]))
            elif block.startswith('>'): out.append(quote(' '.join(l.lstrip('> ') for l in lines)))
            elif block.startswith('!['):
                out.append(picture(os.path.join(DOCS, re.search(r'\(([^)]+)\)', block)[1]), W - 2 * M, 540)); out.append(Spacer(1, 10))
            elif re.match(r'(- |\d+\. )', block):
                for l in lines:
                    mark, item = l.split(' ', 1)
                    out.append(Paragraph(inline(item), style('li', leftIndent=20, bulletIndent=5, spaceAfter=4),
                                         bulletText='•' if mark == '-' else mark))
                out.append(Spacer(1, 4))
            else: out.append(Paragraph(inline(' '.join(lines)), BODY))
        # Keep a heading with whatever follows it.
        kept, i = [], 0
        while i < len(out):
            if isinstance(out[i], Paragraph) and out[i].style is H3 and i + 1 < len(out): kept.append(KeepTogether(out[i:i + 2])); i += 2
            else: kept.append(out[i]); i += 1
        chapters.append((int(number), title, kept))
    return chapters


def cover(c, doc):
    c.setFillColor(NAVY); c.rect(0, 0, W, H, 0, 1); c.setFillColor(LIME); c.rect(M, H - 66, 54, 5, 0, 1)
    c.setFont('Bold', 7); c.drawString(M, H - 95, 'PRODUCT   /   GAMEPLAY   /   ENGINEERING')
    c.setFillColor(white); c.setFont('Bold', 38); c.drawString(M, H - 160, 'Super Over')
    c.setFont('Body', 18); c.drawString(M, H - 203, 'Game design and decision record')
    c.drawImage(ImageReader(Picture.open(os.path.join(ROOT, 'dist', 'cover.webp')).convert('RGB')), M, H - 545, W - 2 * M, (W - 2 * M) * 941 / 1672)
    c.setFillColor(LIME); c.setFont('Bold', 7); c.drawString(M, H - 590, 'WEB RELEASE 42    /    WITH UNRELEASED MODELS AND SHOTS')
    c.setFillColor(white); c.setFont('Bold', 16); c.drawString(M, H - 632, 'One over. Two wickets. Six decisions.')
    c.setFont('Body', 9.5); c.drawString(M, H - 657, 'From a batting challenge to a complete two-innings match.')
    c.setFillColor(LIME); c.setFont('Bold', 8.5)
    for x, label, url in ((M, 'Play Super Over', PLAY), (M + 186, 'View repository', 'https://github.com/adi2d2-sg/super-over')):
        c.drawString(x, 82, label); c.linkURL(url, (x, 76, x + 110, 94))


def frame(c, doc):
    c.setFillColor(NAVY); c.rect(0, H - 50, W, 50, 0, 1); c.setFont('Bold', 10)
    c.setFillColor(white); c.drawString(M, H - 30, 'SUPER'); c.setFillColor(LIME); c.drawString(M + 45, H - 30, 'OVER')
    c.setFillColor(white); c.setFont('Bold', 6.5)
    c.drawRightString(W - M, H - 29, 'GAME DESIGN    /    ' + ('UNRELEASED' if (doc.chapter or 0) >= 22 else 'WEB 42'))
    c.setStrokeColor(ROW); c.line(M, 40, W - M, 40); c.setFillColor(INK); c.setFont('Bold', 6)
    c.drawString(M, 25, 'SUPER OVER    /    DESIGN RECORD'); c.drawRightString(W - M, 25, f'{c.getPageNumber():02d}    /    {TOTAL[0]:02d}')
    if c.getPageNumber() > 2: c.setFillColor(GREEN); c.drawString(W / 2 - 28, 25, 'Return to contents'); c.linkRect('', 'contents', (W / 2 - 30, 18, W / 2 + 44, 36), Border='[0 0 0]')
    else: c.bookmarkPage('contents')


class Document(BaseDocTemplate):
    chapter = None


def contents(chapters):
    out = [Paragraph('Contents', style('c', 'Bold', 22, 28, NAVY)), Paragraph('Select a chapter to jump to it. Page numbers include the cover.', style('cs', size=8, lead=12, spaceAfter=8))]
    rows, looks = [], []
    starts = {n: (i + 1, g) for i, (g, n) in enumerate(GROUPS)}
    for number, title, _ in chapters:
        if number in starts:
            i, g = starts[number]; rows.append([Paragraph(f'{i:02d}&nbsp;&nbsp;&nbsp;&nbsp;{g.upper()}', KICK), '']); looks.append(('TOPPADDING', (0, len(rows) - 1), (-1, len(rows) - 1), 9))
        rows.append([Paragraph(f'<a href="#ch{number}" color="#1B2F45">{title}</a>', style('t', size=8.6, lead=11, leftIndent=15)),
                     Paragraph(f'<b>{PAGES.get(number, 0):02d}</b>', style('p', size=7.6, lead=11, color=GREEN, alignment=2))])
    out.append(Table(rows, [W - 2 * M - 40, 40], style=TableStyle([('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                                                                 ('TOPPADDING', (0, 0), (-1, -1), 2.6), ('BOTTOMPADDING', (0, 0), (-1, -1), 2.6)] + looks)))
    note = re.search(r'^> (.+)$', source.split('## 01')[0], re.M)
    return out + ([Spacer(1, 10), quote(note[1])] if note else [])


def build(text, target):
    doc = Document(target, pagesize=(W, H), title='Super Over | Game design and decision record | Web release 42 with unreleased work', author='Super Over')
    area = Frame(M, 48, W - 2 * M, H - 50 - 48 - 22, 0, 0, 0, 0, id='main')
    chapters = parse(text)
    pages = [PageTemplate('cover', [Frame(0, 0, W, H)], onPage=cover), PageTemplate('page', [area], onPage=frame)]

    def tagged(number):
        def draw(c, d): d.chapter = number; frame(c, d)
        return draw
    pages += [PageTemplate(f'c{n}', [Frame(M, 48, W - 2 * M, H - 120, 0, 0, 0, 0)], onPage=tagged(n)) for n, _, _ in chapters]
    doc.addPageTemplates(pages)
    story = [NextPageTemplate('page'), PageBreak()] + contents(chapters)
    for number, title, body in chapters:
        story += [NextPageTemplate(f'c{number}'), PageBreak(), Anchor(number, title), Paragraph(f'CHAPTER&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;{number:02d}', KICK), Paragraph(inline(title), H2)] + body
    doc.build(story); TOTAL[0] = doc.page


PAGES, TOTAL = {}, [0]
source = open(os.path.join(DOCS, 'DESIGN.md'), encoding='utf-8').read()
PLAY = re.search(r'\[Play the game\]\(([^)]+)\)', source)[1]
build(source, io.BytesIO())  # First pass finds the page numbers.
build(source, os.path.join(DOCS, 'Super-Over-Design.pdf'))
print(TOTAL[0], 'pages')
