"""Gera a prancha técnica do topo: elevação de um edifício residencial com mapeamento de anomalias
e um balão de detalhe da sacada (armadura corroída). Saída: scratchpad/fachada2.svg"""
import math, random
random.seed(7)
S='/tmp/claude-0/-home-claude/c7d5fee8-640e-5493-a020-649302415794/scratchpad'
W,H=680,560
o=[]
a=o.append
def L(x1,y1,x2,y2,c='tr'): a(f'<line class="{c}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')
def R(x,y,w,h,c='tr'): a(f'<rect class="{c}" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"/>')
def T(x,y,t,anchor='start',c='txt'): a(f'<text class="{c}" x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}">{t}</text>')

a(f'<svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="sheetTitle"><title id="sheetTitle">Elevação técnica de um edifício residencial com quatro anomalias mapeadas e detalhe da armadura corroída na sacada</title>')
a('<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="tr-thin"/></pattern>'
  '<pattern id="conc" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" class="dot"/><circle cx="7" cy="7" r=".5" class="dot"/><circle cx="8" cy="2" r=".4" class="dot"/><path d="M4 8 l1.2 -1 l.8 1.3z" class="dot"/></pattern>'
  '<clipPath id="bubbleClip"><circle cx="560" cy="150" r="78"/></clipPath></defs>')

ground=470
x0,x1=170,450                  # torre
bays=5; bw=(x1-x0)/bays
pod_h=44; fh=25; floors=13
pod_top=ground-pod_h
top=pod_top-fh*floors

# --- contexto: terreno, vizinhos, árvores
L(30,ground,W-20,ground,'tr')
for i in range(30,W-20,9): L(i,ground,i-6,ground+6,'tr-thin')
a(f'<path class="ghost" d="M24 {ground} V{ground-170} H96 V{ground}"/>')
for f in range(1,7): L(24,ground-24*f,96,ground-24*f,'ghost')
a(f'<path class="ghost" d="M500 {ground} V{ground-120} H{W-30} V{ground}"/>')
for f in range(1,5): L(500,ground-26*f,W-30,ground-26*f,'ghost')
def tree(cx,h):
    L(cx,ground,cx,ground-h*.45,'tr-thin')
    a(f'<ellipse class="tree" cx="{cx}" cy="{ground-h*.62}" rx="{h*.26:.1f}" ry="{h*.3:.1f}"/>')
    a(f'<ellipse class="tree" cx="{cx-4}" cy="{ground-h*.55}" rx="{h*.18:.1f}" ry="{h*.2:.1f}"/>')
tree(112,58); tree(482,54); tree(512,40)
# pessoa na escala
px=300
a(f'<circle class="tr-thin" cx="{px}" cy="{ground-17}" r="2.2"/><path class="tr-thin" d="M{px} {ground-14.5} V{ground-6} M{px} {ground-6} l-2.5 6 M{px} {ground-6} l2.5 6 M{px-3} {ground-11} H{px+3}"/>')

# --- pódio (térreo com pé-direito duplo)
R(x0-10,pod_top,x1-x0+20,pod_h)
L(x0-16,pod_top,x1+16,pod_top)         # marquise
L(x0-16,pod_top+3,x1+16,pod_top+3,'tr-thin')
for b in range(bays):
    bx=x0+b*bw
    if b==2:  # acesso
        R(bx+8,pod_top+10,bw-16,pod_h-10,'glass')
        L(bx+bw/2,pod_top+10,bx+bw/2,ground,'tr-thin')
    else:
        R(bx+5,pod_top+9,bw-10,pod_h-16,'glass')
        for k in range(1,4): L(bx+5+k*(bw-10)/4,pod_top+9,bx+5+k*(bw-10)/4,pod_top+pod_h-7,'tr-thin')
for b in range(bays+1):
    bx=x0+b*bw
    R(bx-2.5,pod_top+3,5,pod_h-3,'tr')     # pilares

# --- torre
R(x0,top,x1-x0,pod_top-top)
for f in range(floors):
    yb=pod_top-fh*f; yt=yb-fh
    L(x0-1,yb,x1+1,yb,'slab');
    for b in range(bays):
        bx=x0+b*bw
        if b in (1,2,3):   # sacadas com guarda-corpo de vidro
            R(bx+6,yt+4,bw-12,fh-8,'glass')
            L(bx+bw/2,yt+4,bx+bw/2,yb-4,'tr-thin')
            R(bx+2,yb-9,bw-4,9,'rail')
            for k in range(1,8): L(bx+2+k*(bw-4)/8,yb-9,bx+2+k*(bw-4)/8,yb,'tr-thin')
        else:              # janelas com peitoril e brise
            R(bx+10,yt+6,bw-20,fh-13,'glass')
            L(bx+8,yb-6,bx+bw-8,yb-6,'tr-thin')
            for k in range(1,5): L(bx+10+k*(bw-20)/5,yt+6,bx+10+k*(bw-20)/5,yb-7,'tr-thin')
# brises verticais nas extremidades
for xx in (x0+3,x1-3): L(xx,top,xx,pod_top,'tr')
# eixos de pilares
for b in range(bays+1): L(x0+b*bw,top,x0+b*bw,pod_top,'tr-thin')

# --- cobertura: platibanda, casa de máquinas, reservatório, antena
R(x0-4,top-10,x1-x0+8,10)
R(x0+bw*1.2,top-40,bw*1.4,30)            # casa de máquinas
for k in range(1,4): L(x0+bw*1.2,top-40+k*7.5,x0+bw*2.6,top-40+k*7.5,'tr-thin')
R(x0+bw*3,top-52,bw*1.3,42)              # reservatório
L(x0+bw*3,top-44,x0+bw*4.3,top-44,'tr-thin')
L(x0+bw*.6,top-10,x0+bw*.6,top-62,'tr'); L(x0+bw*.6-6,top-50,x0+bw*.6+6,top-50,'tr-thin'); L(x0+bw*.6-4,top-56,x0+bw*.6+4,top-56,'tr-thin')

# --- eixos (balões)
for i in range(bays+1):
    bx=x0+i*bw
    a(f'<circle class="tr-dim" cx="{bx:.1f}" cy="{top-82}" r="7.5"/>'); T(bx,top-79,"ABCDEF"[i],'middle')
    a(f'<line class="tr-dim dash" x1="{bx:.1f}" y1="{top-74}" x2="{bx:.1f}" y2="{top-64}"/>')

# --- níveis à esquerda (símbolo de nível)
for f in [0]+list(range(1,floors+1,3))+[floors]:
    y=ground if f==0 else pod_top-fh*(f-1) if f>0 else ground
    if f==0: y=ground; val=0
    else: y=pod_top-fh*(f-1); val=4.5+(f-1)*2.9
    a(f'<path class="tr-dim" d="M140 {y} h18 M146 {y-6} l4 6 l4 -6 z"/>')
    T(138,y-2,('+'+f'{val:.2f}').replace('.',','),'end')
T(138,top-12,'+'+f'{4.5+(floors)*2.9+1.2:.2f}'.replace('.',','),'end'); a(f'<path class="tr-dim" d="M140 {top-10} h18 M146 {top-16} l4 6 l4 -6 z"/>')

# --- cotas
L(x1+26,top-10,x1+26,ground,'tr-dim');
for y in (top-10,ground): L(x1+20,y,x1+32,y,'tr-dim')
a(f'<text class="txt" transform="translate({x1+38} {(top+ground)/2}) rotate(-90)" text-anchor="middle">{(4.5+floors*2.9+1.2):.2f}'.replace('.',',')+' m</text>')
L(x0,ground+30,x1,ground+30,'tr-dim')
for b in range(bays+1): L(x0+b*bw,ground+25,x0+b*bw,ground+35,'tr-dim')
for b in range(bays): T(x0+b*bw+bw/2,ground+27,'5,60','middle')
T((x0+x1)/2,ground+46,'28,00 m','middle')

# --- escala e norte
sx,sy=40,ground+44
for i in range(4):
    a(f'<rect class="{"scale-on" if i%2==0 else "tr-thin"}" x="{sx+i*16}" y="{sy}" width="16" height="4"/>')
T(sx,sy+15,'0'); T(sx+64,sy+15,'10 m','middle')
a(f'<g transform="translate(626 {ground+46})"><circle class="tr-dim" r="11"/><path class="north" d="M0 -9 L4 4 L0 1 L-4 4z"/></g>'); T(626,ground+34,'N','middle')

# --- anomalias
y_f10=pod_top-fh*10
y_f6=pod_top-fh*6
y_f3=pod_top-fh*3
marks=[]
# 1 fissura em viga de borda (10º pav)
cx=x0+bw*.5
a(f'<path class="crack" style="--i:0" d="M{cx-10} {y_f10-1} l3 4 -2 4 4 4 -1 4 3 5"/>')
marks.append((1,cx-20,y_f10-16))
# 2 desplacamento de revestimento (6º-7º, eixo E-F)
zx=x0+bw*4+4; zy=y_f6-fh*2+3
a(f'<rect class="zone" style="--i:1" x="{zx}" y="{zy}" width="{bw-8:.1f}" height="{fh*2-6}"/>')
a(f'<rect class="spall" style="--i:1" x="{zx+6}" y="{zy+12}" width="14" height="10"/><rect class="spall" style="--i:1" x="{zx+24}" y="{zy+26}" width="10" height="8"/>')
marks.append((2,zx+bw-8,zy-2))
# 3 corrosão de armadura na sacada (3º pav, eixo C-D)
sx3=x0+bw*2+2; sy3=y_f3-10
a(f'<rect class="zone" style="--i:2" x="{sx3}" y="{sy3}" width="{bw-4:.1f}" height="14"/>')
marks.append((3,sx3+bw/2,sy3+28))
# 4 infiltração na cobertura e reservatório
a(f'<rect class="zone" style="--i:3" x="{x0+bw*3-5}" y="{top-57}" width="{bw*1.3+10:.1f}" height="50"/>')
marks.append((4,x0+bw*4.3+14,top-58))

# --- balão de detalhe A (sacada do 3º pavimento)
bx,by,br=560,150,78
a('<g class="detail" style="--i:4">')
a(f'<line class="leader" x1="{sx3+bw-4:.1f}" y1="{sy3+4}" x2="{bx-br*.72:.1f}" y2="{by+br*.7:.1f}"/>')
a(f'<circle class="bubble" cx="{bx}" cy="{by}" r="{br}"/>')
a('<g clip-path="url(#bubbleClip)">')
# corte da laje em balanço
a(f'<rect class="conc" x="{bx-90}" y="{by-14}" width="150" height="30"/>')
a(f'<rect class="conc" x="{bx-90}" y="{by-50}" width="20" height="36"/>')
a(f'<rect x="{bx-90}" y="{by-14}" width="150" height="30" fill="url(#conc)"/>')
a(f'<path class="tr" d="M{bx+60} {by-14} V{by+16}"/>')
# guarda-corpo
a(f'<path class="tr" d="M{bx+46} {by-14} V{by-60} M{bx+38} {by-60} H{bx+54}"/>')
# armaduras: superior (corroída) e inferior
for i,xx in enumerate(range(bx-80,bx+56,16)):
    cls='bar rust' if bx-30<xx<bx+40 else 'bar'
    a(f'<circle class="{cls}" cx="{xx}" cy="{by-6}" r="3.2"/>')
    a(f'<circle class="bar" cx="{xx+8}" cy="{by+9}" r="2.4"/>')
# desplacamento do cobrimento na borda superior
a(f'<path class="spallcut" d="M{bx-28} {by-14} l8 6 l10 -2 l9 7 l12 -4 l9 5 l12 -12 z"/>')
a(f'<path class="crack" d="M{bx-10} {by-8} l4 9 -3 6 5 8"/>')
a('</g>')
T(bx,by+br+16,'Detalhe A','middle','txt strong')
T(bx,by+br+28,'Armadura exposta na sacada','middle')
T(bx-56,by+34,'cobrimento perdido','start')
a(f'<line class="leader" x1="{bx-20}" y1="{by+26}" x2="{bx-8}" y2="{by-8}"/>')
a('</g>')

for n,x,y in marks:
    a(f'<g class="pin" style="--i:{n-1}"><circle cx="{x:.1f}" cy="{y:.1f}" r="11"/><text x="{x:.1f}" y="{y+.5:.1f}">{n}</text></g>')
a('</svg>')
open(S+'/fachada2.svg','w').write(''.join(o))
print(len(''.join(o)))
