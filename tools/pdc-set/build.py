"""키트(세트) 상세 조립 — 키트 전용 섹션(sections/)과 두 제품 상세의 섹션을 차례로 놓는다.

제품 섹션은 원본에서 그대로 꺼낸다(카피 · 마크업을 고치지 않는다). 키트 전용 섹션은 sections/*.html을 직접 고친다.
set-pdc.html은 직접 고치지 않고 이 스크립트로 다시 만든다.

  읽기  bio-elixir/cafe24-admin/bio-elixir-pdc.html · sun-veil/cafe24-admin/sun-veil-pdc.html · tools/pdc-set/sections/*.html
  쓰기  set/cafe24-admin/set-pdc.html

Run:  python3 tools/pdc-set/build.py [--variant=b] [--full] [--no-launch] [--out=<파일>] [--ver=<버전>]
      --variant=b  B안 — 임상 넓은 카드를 기획안 배치(사진 두 장 나란히 · 비교 슬라이더 없음)로. sections/clinical-b.html을 쓰고
                   set-pdc-b.html로 쓴다(A안 set-pdc.html과 별도 상품으로 올려 비교 · 2026-11-26)
      --no-launch  런칭 배너(sections/launch.html)를 뺀 판 — 런칭 기간이 끝난 뒤
      --full  기획안이 뺀 제품 섹션까지 모두 실은 판(길이 비교용)

구성 (2026-11-14 — docs/enhancement/skin-longevity-kit/brief.md)
  1 KIT HERO · 2 TWO FORMS      sections/concept.html (1은 2026-11-26 Figma Hero로 바꿈 — 이전 KIT CONCEPT)
    LAUNCH SPECIAL              sections/launch.html (런칭 기간 한정 — 1과 2 사이에 놓는다 · 2026-11-15)
  3 CLINICAL PROOF              sections/clinical.html
  4 엘릭서      hero(구간 표지) · concentrate(2026-11-15에 되살림) · clinical · origin · botanical · ltve · harmony
  5 선베일      hero(구간 표지) · film-membrane · film-membrane-standard · how-it-works · how-it-bonds ·
                reverse-ag-code-formula · proven-data · makeup-routine
                (제품별 사용방법 usage · how-to-use는 2026-11-14에 뺌 — 키트 사용 순서는 6이 맡는다)
  6 THE KIT RITUAL              (2026-11-26 뺌 · sections/ritual.html은 남김)
    WHEREABLE BEAUTY            sections/whereable.html (2026-11-26 Figma 시안 — 이전: 선베일 at-a-glance + 엘릭서 ritual)
  7 FAQ         탭 3개 — 키트(sections/faq-kit.html) / 엘릭서 faq / 선베일 full-faq
                (엘릭서 · 선베일 FAQ도 키트와 같은 머리말 세 개로 묶고 문항 순서를 바꿈 — FAQ_ORDER · 2026-11-27)

제품 섹션에서 고친 것은 목차 제목(제품 이름을 앞에 붙임 — NAV) · 엘릭서 Hero의 섹션 키 · 두 FAQ의 묶음과 문항 순서(FAQ_ORDER)뿐이다(선베일 at-a-glance 머리말 교체는 2026-11-26 Whereable 시안으로 쓰지 않음).
뺀 것: 선베일 banner(웰니스 기프팅 배너) · JSON-LD(키트 상품용은 따로 써야 한다) · 위 목록에 없는 제품 섹션(--full로 되살림)
이력: docs/changelog/2026-11-13.md(주제별 섞기 · 공통 요소 구간 폐기) · 2026-11-14.md(키트 기획안 반영)
"""
import re
import sys
from pathlib import Path

PLANNING = Path(__file__).resolve().parent.parent.parent
flags = dict(a[2:].split("=", 1) if "=" in a else (a[2:], "1") for a in sys.argv[1:] if a.startswith("--"))
VER = flags.get("ver", "20261127000017")
FULL = "full" in flags
IMG = "https://ecimg.cafe24img.com/pg2475b11771033004/ayrow/web/src/set"
SECTIONS = Path(__file__).resolve().parent / "sections"
VARIANT = flags.get("variant", "a")
assert VARIANT in ("a", "b"), VARIANT
OUT = Path(flags["out"]) if "out" in flags else PLANNING / ("set/cafe24-admin/set-pdc%s.html" % ("" if VARIANT == "a" else "-b"))

SRC = {
    "elixir": (PLANNING / "bio-elixir/cafe24-admin/bio-elixir-pdc.html").read_text(encoding="utf-8"),
    "sun-veil": (PLANNING / "sun-veil/cafe24-admin/sun-veil-pdc.html").read_text(encoding="utf-8"),
}


def section(product, key):
    """원본에서 섹션 하나를 그대로 꺼낸다. 목차 제목만 뗀다(장 제목은 아래에서 다시 붙인다)."""
    found = re.findall(r'^  <section\b[^>]*data-pdc-section="%s"[^>]*>\n.*?^  </section>\n' % re.escape(key), SRC[product], re.M | re.S)
    assert len(found) == 1, (product, key, len(found))
    return found[0]


def no_nav(html):
    return re.sub(r' data-pdc-nav-title="[^"]*"', "", html, count=1)


def swap(text, old, new):
    assert text.count(old) == 1, old
    return text.replace(old, new)


def group(product, *sections, attrs=""):
    return '  <div class="pdc--%s pdc-set__group"%s>\n%s  </div>\n' % (product, attrs, "".join(sections))


def part(name):
    """키트 전용 섹션 조각. {{IMG}}는 키트 이미지 폴더 주소로 바꾼다."""
    return (SECTIONS / name).read_text(encoding="utf-8").replace("{{IMG}}", IMG)


def only_full(*keys):
    return keys if FULL else ()


# ---- FAQ 탭 ----
faq_tabs = """  <section class="pdc__section pdc__section--contained pdc-set-faq" data-pdc-nav-title="자주 묻는 질문" data-pdc-section="set-faq">
    <div class="container container--md">
      <h2 class="pdc-set-faq__title heading-xxxl">FAQ</h2>
      <div class="pdc-set-tabs" role="tablist" aria-label="제품별 자주 묻는 질문" data-pdc-set-tabs>
        <button class="pdc-set-tabs__tab heading-s" type="button" role="tab" data-pdc-set-tab="kit">레디 키트</button>
        <button class="pdc-set-tabs__tab heading-s" type="button" role="tab" data-pdc-set-tab="elixir">바이오 엘릭서</button>
        <button class="pdc-set-tabs__tab heading-s" type="button" role="tab" data-pdc-set-tab="sun-veil">선베일</button>
      </div>
    </div>
  </section>
"""

E, S = "elixir", "sun-veil"

# ---- 목차 제목 — 제품 이름이 없는 제목 앞에 제품 이름을 붙인다(두 제품에 같은 제목이 있다) ----
NAV = {E: "엘릭서", S: "선베일"}


def named(product, html):
    def add(match):
        title = match.group(1)
        return match.group(0) if ("엘릭서" in title or "선베일" in title) else ' data-pdc-nav-title="%s · %s"' % (NAV[product], title)
    return re.sub(r' data-pdc-nav-title="([^"]*)"', add, html, count=1)


def sections(product, *keys):
    return [named(product, section(product, k)) for k in keys]


# 제품 Hero는 구간 표지로 쓴다(2026-11-13 결정). 구간 첫 목차 제목은 원래 그 제목을 갖던 섹션에서 Hero로 넘긴다
# (엘릭서 concentrate "바이오 엘릭서는 무엇인가요?" · 선베일 membrane-intro "선베일은 무엇인가요?").
def cover(product, hero_key, nav_from, new_key=None):
    nav = re.search(r' data-pdc-nav-title="[^"]*"', section(product, nav_from)).group(0)
    key = ' data-pdc-section="%s"' % hero_key
    return swap(section(product, hero_key), key, ' data-pdc-section="%s"%s' % (new_key or hero_key, nav))


elixir_hero = cover(E, "hero", "concentrate", "elixir-hero")  # 선베일 hero와 키가 겹친다
sun_veil_hero = cover(S, "hero", "membrane-intro")


# ---- 엘릭서 · 선베일 FAQ 묶음(2026-11-27 클라이언트 요청) — 키트 FAQ와 같은 머리말 세 개로 묶고 문항 순서를 바꾼다 ----
# 키트 상세 안에서만 바꾼다(판매 중인 제품 상세 원본은 그대로). 숫자는 원본 문항 순서(1부터)
FAQ_GROUPS = ("01 — CONCEPT", "02 — SCIENCE &amp; PROOF", "03 — HOW TO USE &amp; SAFETY")
FAQ_ORDER = {
    # 미스트인가요 | 74%와 4% · Reverse AG Code | 단계 · 메이크업 위 · 하루 몇 번 · 민감성 · 향
    E: ("pdc-faq", ((1,), (7, 8), (2, 3, 4, 5, 6))),
    # 어떤 제품 · 필름형과 차이 · 왜 사용 | 투명한데 차단 · 무점착 밀착 · 왜 점착제 없음 · UPF와 SPF | 시술 후 · 촉감 · 표정 · 거울 없이
    S: ("pdc-full-faq", ((1, 3, 11), (2, 4, 5, 7), (6, 8, 9, 10))),
}


def grouped_faq(product, html):
    block, order = FAQ_ORDER[product]
    items = re.findall(r'^        <article class="%s__item[^"]*" data-pdc-faq-item>\n.*?^        </article>\n' % block, html, re.M | re.S)
    assert sorted(n for g in order for n in g) == list(range(1, len(items) + 1)), (product, len(items))
    # 문항 제목은 묶음 머리말(h3) 아래로 한 단계 내린다(키트 FAQ와 같음)
    items = [re.sub(r"(<|</)h3\b", r"\1h4", item) for item in items]
    body = "".join(
        '        <h3 class="pdc-set-faq-group">\n          <span class="pdc-set-faq-group__label pdc__eyebrow">%s</span>\n        </h3>\n' % label
        + "".join(items[n - 1] for n in numbers)
        for label, numbers in zip(FAQ_GROUPS, order))
    start = re.search(r'^        <article class="%s__item' % block, html, re.M).start()
    end = html.rindex("        </article>\n") + len("        </article>\n")
    html = html[:start] + body + html[end:]
    # 디스클레이머 * 뒤 띄어쓰기(2026-11-27 클라이언트 요청 — 선베일 FAQ UPF 문항)
    return re.sub(r'(<p class="pdc-note body-xs">\*)(?=\S)', r"\1 ", html)


def rest(product, *keys):
    """--full에서만 싣는 섹션. 목차 제목은 Hero로 넘긴 것이 있어 겹치지 않게 뗀다."""
    return [no_nav(section(product, k)) if k in ("concentrate", "membrane-intro") else named(product, section(product, k)) for k in only_full(*keys)]


chapters = [
    ("3. CLINICAL PROOF", [part("clinical.html" if VARIANT == "a" else "clinical-b.html")]),
    ("4. 엘릭서", [
        group(E, elixir_hero, no_nav(section(E, "concentrate")), *sections(E, "clinical", "origin", "botanical", "ltve", "harmony"), *rest(E, "usage")),
    ]),
    ("5. 선베일", [
        group(S, sun_veil_hero, *rest(S, "membrane-intro", "problem", "film-membrane-pain", "film-membrane-choice"), *sections(S, "film-membrane"),
              *rest(S, "why-intro", "why-highlight"),
              *sections(S, "film-membrane-standard", "how-it-works", "how-it-bonds", "reverse-ag-code-formula", "proven-data"), *rest(S, "how-to-use"), *sections(S, "makeup-routine")),
    ]),
    # 6. THE KIT RITUAL(sections/ritual.html)은 2026-11-26 요청으로 뺌 — 파일은 남겨 둔다
    # Whereable Beauty — 2026-11-26 Figma 시안(장면 세 개)으로 바꿈(sections/whereable.html).
    # 이전(2026-11-16): 선베일 At a Glance(머리말을 sections/whereable-head.html로 바꿈) + 엘릭서 Daily ritual — 판매 중인 판에 남아 있다
    ("6-1. WHEREABLE BEAUTY", [part("whereable.html")]),
    ("7. FAQ — 탭", [
        faq_tabs,
        # 키트 FAQ는 엘릭서 FAQ 블록(pdc-faq)을 쓰므로 엘릭서 범위 안에 둔다
        group(E, part("faq-kit.html"), attrs=' role="tabpanel" data-pdc-set-panel="kit"'),
        group(E, grouped_faq(E, no_nav(section(E, "faq"))), attrs=' role="tabpanel" data-pdc-set-panel="elixir"'),
        group(S, grouped_faq(S, no_nav(section(S, "full-faq"))), attrs=' role="tabpanel" data-pdc-set-panel="sun-veil"'),
    ]),
]

head = f"""<!-- SKIN LONGEVITY READY KIT 상세 — tools/pdc-set/build.py로 만든다 -->
<link rel="stylesheet" href="/css/module/product/pdc-elixir.css?ver={VER}">
<link rel="stylesheet" href="/css/module/product/pdc-sun-veil.css?ver={VER}">
<link rel="stylesheet" href="/css/module/product/pdc-set.css?ver={VER}">
<div class="pdc pdc--set" data-pdc data-pdc-product="elixir sun-veil set" data-pdc-ver="{VER}">
"""
# 런칭 배너는 01 KIT HERO 아래 · 02 TWO FORMS 위에 놓는다(2026-11-15)
concept, forms = part("concept.html").split("  <!-- 02. TWO FORMS -->\n")
launch = "" if "no-launch" in flags else part("launch.html") + "\n"


def bare(html):
    """올리는 HTML에서는 설명 주석을 뺀다(2026-11-27 요청) — 구간 이름 주석만 남긴다. 설명은 sections/*.html · 제품 원본에 그대로 있다"""
    return re.sub(r"[ \t]*<!--.*?-->[ \t]*\n?", "", html, flags=re.S)


body = bare(concept) + bare(launch) + "  <!-- 02. TWO FORMS -->\n" + bare(forms) + "".join("\n  <!-- %s -->\n%s" % (label, bare("".join(parts))) for label, parts in chapters)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(head + body + "</div>\n", encoding="utf-8")

keys = re.findall(r'data-pdc-section="([^"]+)"', body)
assert len(keys) == len(set(keys)), "섹션 키가 겹침"
ids = re.findall(r'\sid="([^"]+)"', body)
assert len(ids) == len(set(ids)), "id가 겹침"
print(OUT.name, len((head + body).splitlines()), "줄 · 섹션", len(keys), "· 목차", len(re.findall("data-pdc-nav-title", body)))
