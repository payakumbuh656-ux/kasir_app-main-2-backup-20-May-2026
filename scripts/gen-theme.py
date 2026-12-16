"""Generate src/styles/theme.css: stronger separators (light) + night theme.

Scans every class token used in src and writes override rules, so new screens
keep working as long as they use the same Tailwind colors.
"""
import re, subprocess, sys, os

root = sys.argv[1]
files = subprocess.run(["git", "ls-files", "src/*.tsx", "src/*.ts"], cwd=root, capture_output=True, text=True).stdout.split()
src = "".join(open(os.path.join(root, f), encoding="utf-8").read() for f in files)

FAMS = "white|black|slate|gray|zinc|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink"
VAR = r"(?:(?:sm|md|lg|xl|2xl|hover|focus|group-hover|active|disabled|placeholder|focus-within|focus-visible|peer-checked|checked):)*"
PROP = r"(?:bg|text|border|border-[tblrxy]|divide|ring|from|via|to|stroke|fill|placeholder|outline)"
tok_re = re.compile(rf"(?<![\w:/-])({VAR})({PROP})-({FAMS})(?:-(\d{{2,3}}))?(?:/(\d{{1,3}}))?(?![\w-])")
tokens = sorted(set(m.group(0) for m in tok_re.finditer(src)), key=lambda t: (":" in t, t))

def esc(c):
    return re.sub(r"([:/.\[\]#])", r"\\\1", c)

def alpha(v, a):
    return v if a is None else f"color-mix(in oklab, {v} {a}%, transparent)"

def tw(fam, shade):
    return "var(--color-white)" if fam == "white" else ("var(--color-black)" if fam == "black" else f"var(--color-{fam}-{shade})")

# ---------- light: stronger separators for bright / sRGB monitors ----------
L_BORDER = {"50": "#e6e9ef", "100": "#dfe3ea", "200": "#d2d8e2", "300": "#bcc4d1"}
L_BG = {"50": "#f3f5f8", "100": "#eaedf2"}
L_TEXT = {"400": "#7c879b"}

def light(prop, fam, shade):
    if fam != "slate":
        return None
    if prop in ("border", "divide") or prop.startswith("border-"):
        return L_BORDER.get(shade)
    if prop == "bg":
        return L_BG.get(shade)
    if prop in ("text", "placeholder"):
        return L_TEXT.get(shade)
    return None

# ---------- night: deep midnight + indigo ----------
N_BG = {"white": "#151a28", "50": "#191f2f", "100": "#1f2537", "200": "#283046", "300": "#353e57"}
N_TEXT = {"900": "#f2f4fa", "800": "#e3e7f0", "700": "#ccd2df", "600": "#b0b8c9", "500": "#959eb2", "400": "#7f889e"}
N_BORDER = {"white": "#252c40", "50": "#222839", "100": "#242b3e", "200": "#2d3549", "300": "#3b4459"}

def night(prop, fam, shade):
    border = prop in ("border", "divide", "outline") or prop.startswith("border-")
    if fam == "white":
        if prop in ("bg", "from", "via", "to"):
            return N_BG["white"]
        if border:
            return N_BORDER["white"]
        return None
    if fam == "black":
        return None
    if fam in ("slate", "gray", "zinc"):
        if prop in ("bg", "from", "via", "to"):
            return N_BG.get(shade)
        if prop in ("text", "placeholder", "fill", "stroke"):
            return N_TEXT.get(shade)
        if border or prop == "ring":
            return N_BORDER.get(shade)
        return None
    s = int(shade or 500)
    if prop in ("bg", "from", "via", "to"):
        return {50: f"color-mix(in oklab, var(--color-{fam}-500) 13%, transparent)",
                100: f"color-mix(in oklab, var(--color-{fam}-500) 20%, transparent)",
                200: f"color-mix(in oklab, var(--color-{fam}-500) 30%, transparent)"}.get(s)
    if prop in ("text", "placeholder", "fill", "stroke"):
        if s >= 700:
            return f"var(--color-{fam}-300)"
        if s == 600:
            return f"var(--color-{fam}-400)"
        return None
    if border or prop == "ring":
        if s <= 200:
            return f"color-mix(in oklab, var(--color-{fam}-500) 32%, transparent)"
        if s == 300:
            return f"color-mix(in oklab, var(--color-{fam}-500) 50%, transparent)"
    return None

SIDES = {"border-t": "border-top-color", "border-b": "border-bottom-color", "border-l": "border-left-color",
         "border-r": "border-right-color", "border-x": "border-inline-color", "border-y": "border-block-color"}

def decl(prop, value):
    if prop == "bg": return f"background-color:{value}"
    if prop in ("text",): return f"color:{value}"
    if prop == "placeholder": return f"color:{value}"
    if prop in ("border", "divide"): return f"border-color:{value}"
    if prop in SIDES: return f"{SIDES[prop]}:{value}"
    if prop == "ring": return f"--tw-ring-color:{value}"
    if prop == "outline": return f"outline-color:{value}"
    if prop in ("from", "via", "to"): return f"--tw-gradient-{prop}:{value}"
    return f"{prop}:{value}"

def selector(prefix, token, variants, prop):
    cls = "." + esc(token)
    pseudo, pre = "", ""
    for v in variants:
        if v == "hover": pseudo += ":hover"
        elif v == "focus": pseudo += ":focus"
        elif v == "focus-visible": pseudo += ":focus-visible"
        elif v == "focus-within": pseudo += ":focus-within"
        elif v == "active": pseudo += ":active"
        elif v == "disabled": pseudo += ":disabled"
        elif v == "checked": pseudo += ":checked"
        elif v == "group-hover": pre += ".group:hover "
        elif v == "peer-checked": pre += ".peer:checked ~ "
    tail = ""
    if prop == "divide": tail = " > :not(:last-child)"
    if prop == "placeholder" or "placeholder" in variants: tail = "::placeholder"
    if pre.endswith("~ "):
        return f"{prefix} {pre}{cls}{pseudo}{tail}"
    return f"{prefix} {pre}{cls}{pseudo}{tail}"

def build(prefix, mapper, paper_safe):
    out = []
    for t in tokens:
        m = tok_re.fullmatch(t)
        vstr, prop, fam, shade, a = m.groups()
        variants = [v for v in vstr.split(":") if v]
        # translucent white sits on coloured/dark surfaces already: leave it
        # translucent white sits on coloured/dark surfaces already: leave it,
        # except strong white edges (border-white/60+), which glow on dark pages
        if fam == "white" and a is not None:
            strong_edge = prop.startswith("border") and int(a) >= 60
            value = mapper(prop, fam, shade) if (strong_edge and mapper is night) else None
            if value is not None:
                a = None
        else:
            value = mapper(prop, fam, shade)
        if value is None:
            if not variants:
                continue
            value = tw(fam, shade)  # keep state colors winning over our base overrides
        value = alpha(value, a)
        sel = selector(prefix, t, variants, prop)
        if paper_safe and not variants and "::" not in sel and ">" not in sel:
            sel += ":not(.theme-paper, .theme-paper *)"
        out.append(f"{sel}{{{decl(prop, value)}}}")
    return out

light_rules = build("html", light, False)
night_rules = build("html.theme-night", night, True)

css = f"""/* GENERATED by gen_theme.py — do not edit by hand.
 * 1) Light: stronger borders/dividers/soft backgrounds so separators stay visible on bright monitors.
 * 2) Night: "Midnight" dark theme (html.theme-night). Receipt paper (.theme-paper) stays white. */
@layer utilities {{
{chr(10).join(light_rules)}
}}
@media screen {{
@layer utilities {{
{chr(10).join(night_rules)}
}}
}}
"""
open(os.path.join(root, "src/styles/theme.generated.css"), "w").write(css)
print(len(tokens), "tokens", len(light_rules), "light", len(night_rules), "night")
