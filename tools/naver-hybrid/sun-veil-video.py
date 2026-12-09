# 선베일 네이버 최종판(2026-12-09 사용자 확정) = 영상 삽입판 — 본판 upload.html에서 32.jpg를 32a(데이터 카드) · 32b(How to Use 제목)로,
#   33.gif(How to Use GIF)를 「영상 삽입」 안내 줄로 바꾼다. 에디터에서 그 줄을 지우고 video/how-to-use-b1a9c15b.mp4를 넣는다.
#   이미지: sun-veil/naver/images/video-test/32a.jpg · 32b-how-to-use-title.jpg (주소는 아래 기본값)
# 사용: python3 tools/naver-hybrid/apply.py sun-veil  (본판 먼저) → python3 tools/naver-hybrid/sun-veil-video.py [32a 주소] [32b 주소]
#       → sun-veil/naver/sun-veil-design.video-test.upload.html + 클립보드
import re, sys, subprocess
R='/Volumes/Workspace/Development/GitHub/ayrow-product-detail/sun-veil/naver/'
s=open(R+'sun-veil-design.upload.html',encoding='utf-8').read()
D32A='https://shop-phinf.pstatic.net/20261209_254/1796807023209HH6YF_JPEG/32a.jpg'
D32B='https://shop-phinf.pstatic.net/20261209_19/1796802135681AlwmX_JPEG/32b-how-to-use-title.jpg'
u32a,u32b=[u.split('?')[0] for u in (sys.argv[1:3] if len(sys.argv)>2 else (D32A,D32B))]
P='<p style="margin:0;line-height:0;text-align:center;"><img src="{}" alt="{}" style="display:block;width:100%;height:auto;margin:0 auto;"></p>'
m32=re.search(r'<p[^>]*><img src="[^"]*/32\.jpg" alt="([^"]*)"[^>]*></p>',s); m33=re.search(r'<p[^>]*><img src="[^"]*/33\.gif"[^>]*></p>',s)
alt=m32.group(1); t=' How to Use 사용 방법 세 단계로 끝나는 얇은 보호 레이어'
assert alt.endswith(t)
new=(P.format(u32a,alt[:-len(t)])+'\n'+P.format(u32b,t.strip())+'\n'
     '<p style="text-align:center;font-size:15px;color:#7C7C7C;">[여기에 How to Use 영상 삽입 — 이 줄은 지우기]</p>')
s=s[:m32.start()]+new+s[m33.end():]
open(R+'sun-veil-design.video-test.upload.html','w',encoding='utf-8').write(s)
subprocess.run(['pbcopy'],input=s.encode())
print('만듦 · 클립보드')
