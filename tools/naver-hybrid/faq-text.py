#!/usr/bin/env python3
"""자사몰 상세(cafe24-admin/*-pdc.html)의 FAQ를 네이버 하이브리드 아래 텍스트 블록 모양으로 뽑는다(2026-12-07).

모양은 엘릭서 se-one-design-text.html FAQ와 같음 — 분류마다 표 하나 · 질문 하나 = 한 칸 · 칸 위 테두리 1px #BFDDEF = 구분선 · 글 파랑
문구는 원본 그대로: <strong>만 남기고, 모바일에서 숨는 줄바꿈(<br class="sm--hide">)은 뺀다.
Quick FAQ(YES/NO 카드)는 「Q. 질문 — YES」 + 답으로.

실행: python3 tools/naver-hybrid/faq-text.py <pdc.html> [section 이름 ...]  → 표준 출력(텍스트 블록 파일에 붙여 넣어 씀)
      section 이름 기본값: full-faq
"""
import re
import sys


def clean(s):
    s = re.sub(r'<br class="sm--hide">\s*', '', s)
    s = re.sub(r'<br[^>]*>', '<br>', s)
    s = re.sub(r'<(?!/?strong\b|br>)[^>]+>', '', s)   # strong · br 말고 태그 제거
    s = re.sub(r'<strong[^>]*>', '<strong>', s)
    s = re.sub(r'\s+', ' ', s).strip()
    s = s.replace('</strong> <strong>', ' ').replace('</strong><strong>', '')
    return s


def paras(block):
    # 문단과 목록 항목을 원본 순서대로. 목록(<ul><li>)은 「• 」 붙인 문단으로(2026-12-08: 예전엔 목록 문장이 빠졌음)
    out = []
    for m in re.finditer(r'<p[^>]*>(.*?)</p>|<li[^>]*>(.*?)</li>', block, re.S):
        out.append(clean(m.group(1)) if m.group(1) is not None else '• ' + clean(m.group(2)))
    return out


Q = '<p style="font-size:19px;line-height:1.5;color:#0077BF;"><strong>Q. {}</strong></p>'
A = '<p style="font-size:15px;color:#0077BF;">{}</p>'
TD = '<tr><td style="padding:20px 0;text-align:left;vertical-align:top;border:0;border-top:1px solid #BFDDEF;">'


def table(rows):
    out = ['<table style="width:100%;border-collapse:collapse;">']
    for q, ans in rows:
        out.append(TD)
        out.append(Q.format(q))
        out += [A.format(a) for a in ans]
        out.append('</td></tr>')
    out.append('</table>')
    return out


def group_head(label):
    return f'<p style="font-size:13px;color:#7C7C7C;"><strong>{label}</strong></p>'  # 엘릭서 텍스트 블록 현재 모양(분류 이름 회색)


def main():
    src = open(sys.argv[1], encoding='utf-8').read()
    names = sys.argv[2:] or ['full-faq']
    out = ['<!-- FAQ — 원본 제목 그대로 · 글 파랑(엘릭서 텍스트 블록과 같게) -->',
           '<p style="text-align:center;font-size:30px;line-height:1.35;color:#0077BF;"><strong>FAQ</strong></p>', '<p><br></p>', '']
    for arg in names:
        name, _, tab = arg.partition('=')
        if tab:
            out += [f'<p style="text-align:center;font-size:19px;line-height:1.4;color:#0077BF;"><strong>{tab}</strong></p>', '<p><br></p>']
        m = re.search(rf'<section[^>]*data-pdc-section="{name}"[^>]*>(.*?)\n  </section>', src, re.S)
        if not m:
            sys.exit(f'구역 없음: {name}')
        sec = m.group(1)
        quick = re.findall(r'<article class="pdc-full-faq__quick-card[^"]*">(.*?)</article>', sec, re.S)
        if quick:
            rows = []
            for card in quick:
                q = clean(re.search(r'<h3[^>]*>(.*?)</h3>', card, re.S).group(1))
                yn = clean(re.search(r'quick-response[^>]*>(.*?)</p>', card, re.S).group(1))
                ans = paras(re.search(r'quick-answer[^>]*>(.*?)</div>', card, re.S).group(1))
                rows.append((f'{q} — {yn}', ans))
            out += table(rows)  # 원본 화면에 Quick FAQ 이름이 없어 분류 이름 없이(새 문구 만들지 않음)
            out += ['<p><br></p>', '<p><br></p>', '']
        # 분류(그룹 이름) → 질문들
        parts = re.split(r'<h3 class="pdc-faq-group">', sec)
        for part in parts[1:]:
            label = clean(re.search(r'pdc-faq-group__label[^>]*>(.*?)</span>', part, re.S).group(1))
            rows = []
            for item in re.findall(r'<article class="pdc-(?:full-)?faq__item[^"]*"[^>]*>(.*?)</article>', part, re.S):
                q = clean(re.search(r'pdc-(?:full-)?faq__text[^>]*>(.*?)</span>\s*<span class="pdc-(?:full-)?faq__icon', item, re.S).group(1))
                ans = paras(re.search(r'pdc-(?:full-)?faq__answer[^>]*>(.*?)</div>\s*</div>', item, re.S).group(1))
                rows.append((q, ans))
            out.append(group_head(label.replace('&', '&amp;') if '&amp;' not in label else label))
            out.append('<!-- 질문마다 칸 위 테두리 = 구분선 -->')
            out += table(rows)
            out += ['<p><br></p>', '<p><br></p>', '']
    print('\n'.join(out))


if __name__ == '__main__':
    main()
