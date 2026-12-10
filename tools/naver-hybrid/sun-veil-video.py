# 선베일 네이버 최종판(2026-12-09 사용자 확정) = 영상 삽입판 — 본판 upload.html에서 32.jpg를 32a(데이터 카드) · 32b(How to Use 제목)로,
#   33.gif(How to Use GIF)를 「영상 삽입」 안내 줄로 바꾼다. 에디터에서 그 줄을 지우고 video/how-to-use-b1a9c15b.mp4를 넣는다.
#   이미지: sun-veil/naver/images/video-test/32a.jpg · 32b-how-to-use-title.jpg (주소는 아래 기본값)
# 사용: python3 tools/naver-hybrid/apply.py sun-veil  (본판 먼저) → python3 tools/naver-hybrid/sun-veil-video.py [32a 주소] [32b 주소]
#       → sun-veil/naver/sun-veil-design.video-test.upload.html + 클립보드
import re, sys, subprocess
R='/Volumes/Workspace/Development/GitHub/ayrow-product-detail/sun-veil/naver/'
s=open(R+'sun-veil-design.upload.html',encoding='utf-8').read()
D32A='https://shop-phinf.pstatic.net/20261209_234/1796823375890zI440_JPEG/32a.jpg'
D32B='https://shop-phinf.pstatic.net/20261209_19/1796802135681AlwmX_JPEG/32b-how-to-use-title.jpg'
D33S='https://shop-phinf.pstatic.net/20261209_297/1796808955404ORNCx_GIF/33-steps.gif'  # images/video-test/33-steps.gif(01 · 02 · 03 단계 활성 GIF) 주소 — 영상 아래(2026-12-09 사용자)
u32a,u32b=[u.split('?')[0] for u in (sys.argv[1:3] if len(sys.argv)>2 else (D32A,D32B))]
u33s=(sys.argv[3] if len(sys.argv)>3 else D33S).split('?')[0]
P='<p style="margin:0;line-height:0;text-align:center;"><img src="{}" alt="{}" style="display:block;width:100%;height:auto;margin:0 auto;"></p>'
m32=re.search(r'<p[^>]*><img src="[^"]*/32\.jpg" alt="([^"]*)"[^>]*></p>',s); m33=re.search(r'<p[^>]*><img src="[^"]*/33\.gif" alt="([^"]*)"[^>]*></p>',s)
alt=m32.group(1); t=' How to Use 사용 방법 세 단계로 끝나는 얇은 보호 레이어'
assert alt.endswith(t)
new=(P.format(u32a,alt[:-len(t)])+'\n'+P.format(u32b,t.strip())+'\n'
     '<p style="text-align:center;font-size:15px;color:#7C7C7C;">[여기에 How to Use 영상 삽입 — 이 줄은 지우기]</p>'
     +('\n'+P.format(u33s,m33.group(1)) if u33s else ''))
assert u33s, '33-steps.gif 주소 없음 — 올린 뒤 D33S 또는 셋째 인자로'
s=s[:m32.start()]+new+s[m33.end():]
open(R+'sun-veil-design.video-test.upload.html','w',encoding='utf-8').write(s)
subprocess.run(['pbcopy'],input=s.encode())
print('만듦 · 클립보드')
