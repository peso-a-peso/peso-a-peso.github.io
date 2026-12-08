import json
BG = json.load(open("logos.json"))["A · Actual"].split("<path")[0].replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">', '')
C, K, B = "#f3e4cc", "#e2b293", "#5c1524"
def stacks(cols, x0=21, w=16, gap=5, base=75, step=8.6, h=6.6):
    out = ""
    for i, n in enumerate(cols):
        for j in range(n):
            out += f'<rect x="{x0 + i*(w+gap)}" y="{base - j*step:.1f}" width="{w}" height="{h}" rx="{h/2}" fill="{C if j % 2 == 0 else K}"/>'
    return out
dollar = lambda cx, cy, s, col, sw: f'<g transform="translate({cx} {cy}) scale({s})"><path d="M7 -9.5c-1.6-2-4.2-3.3-7-3.3-4.2 0-7.2 2.2-7.2 5.4 0 7.2 14.4 4.2 14.4 11.8 0 3.3-3.2 5.7-7.4 5.7-3.1 0-5.9-1.2-7.7-3.5" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round"/><path d="M0 -17v4M0 13v4" stroke="{col}" stroke-width="{sw}" stroke-linecap="round"/></g>'
M = {
 "A · Actual": json.load(open("logos.json"))["A · Actual"],
 "B · Pilas que crecen": stacks([2, 4, 6]),
 "B2 · Pilas + moneda que llega": stacks([2, 4, 6], base=77) + f'<circle cx="71" cy="23" r="7.5" fill="{K}"/>' ,
 "C · Moneda con $": f'<circle cx="50" cy="50" r="30" fill="{C}"/><circle cx="50" cy="50" r="24.5" fill="none" stroke="{K}" stroke-width="2.5"/>' + dollar(50, 50, 1.45, B, 4.2),
 "D · Dos monedas": f'<circle cx="39" cy="58" r="20" fill="{K}"/><circle cx="61" cy="43" r="21" fill="{C}"/><circle cx="61" cy="43" r="15.5" fill="none" stroke="{K}" stroke-width="2.2"/>' + dollar(61, 43, 1, B, 3.6),
}
out = {}
for k, v in M.items():
    out[k] = v if v.startswith("<svg") else f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{BG}{v}</svg>'
json.dump(out, open("logos2.json", "w"), ensure_ascii=False)
