"""FAQ 아코디언 HTML → FAQPage JSON-LD(<script>) 만들기.

화면의 문항 · 답변 원문을 그대로 옮긴다(구글: 구조화 데이터는 화면 글과 같아야 함).
  python3 tools/pdc-faq/faq_jsonld.py <상세 HTML> --section=<data-pdc-section> --id=<@id>
    → 상세 HTML의 해당 섹션 FAQ로 만든 <script data-pdc-faq-jsonld>를 루트 </div> 앞에 넣는다(있으면 바꾼다).
키트 상세는 build.py가 faq_jsonld()를 불러 키트 탭 문항만 넣는다.
"""
import html as H
import json
import re
import sys
from pathlib import Path


def _text(fragment):
    fragment = re.sub(r"<br\b[^>]*>", " ", fragment)
    fragment = re.sub(r"</(p|li)>", "\n", fragment)
    fragment = re.sub(r"<[^>]+>", "", fragment)
    lines = [re.sub(r"\s+", " ", H.unescape(line)).strip() for line in fragment.split("\n")]
    return " ".join(line for line in lines if line)


def faq_jsonld(fragment, faq_id):
    items = re.findall(r'<article class="pdc-(?:full-)?faq__item[^"]*" data-pdc-faq-item>(.*?)</article>', fragment, re.S)
    entities = []
    for item in items:
        q = re.search(r'<span class="pdc-(?:full-)?faq__text[^"]*">(.*?)</span>\s*<span class="pdc-(?:full-)?faq__icon', item, re.S)
        a = re.search(r'<div class="pdc-(?:full-)?faq__answer[^"]*">(.*)</div>\s*</div>\s*$', item, re.S)
        entities.append({"@type": "Question", "name": _text(q.group(1)),
                         "acceptedAnswer": {"@type": "Answer", "text": _text(a.group(1))}})
    assert entities, "FAQ 문항을 찾지 못함"
    data = {"@context": "https://schema.org", "@type": "FAQPage", "@id": faq_id, "mainEntity": entities}
    body = json.dumps(data, ensure_ascii=False, indent=2)
    return '  <script type="application/ld+json" data-pdc-faq-jsonld>\n' + "\n".join("  " + l for l in body.split("\n")) + "\n  </script>\n"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--"))
    path = Path(args[0])
    page = path.read_text(encoding="utf-8")
    sec = re.search(r'^  <section\b[^>]*data-pdc-section="%s"[^>]*>\n.*?^  </section>\n' % re.escape(flags["section"]), page, re.M | re.S).group(0)
    script = faq_jsonld(sec, flags["id"])
    page = re.sub(r'  <script type="application/ld\+json" data-pdc-faq-jsonld>\n.*?  </script>\n', "", page, flags=re.S)
    end = page.rindex("</div>")
    page = page[:end].rstrip("\n") + "\n" + script + page[end:]
    path.write_text(page, encoding="utf-8")
    print(path, "FAQPage", script.count('"@type": "Question"'), "문항")


if __name__ == "__main__":
    main()
