import uharfbuzz as hb,os
from shapely.geometry import Polygon
from shapely.ops import unary_union
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
F=os.path.dirname(os.path.abspath(__file__))+'/fonts/Amiri-Bold.ttf'
PHRASES=[("سبحان","الله"),("الحمد","لله"),("لا إله","إلا الله"),("والله","أكبر"),("أستغفر","الله")]
tt=TTFont(F);gs=tt.getGlyphSet();order=tt.getGlyphOrder();font=hb.Font(hb.Face(hb.Blob.from_file_path(F)))
def outline(s,seg=7):
    b=hb.Buffer();b.add_str(s);b.guess_segment_properties();hb.shape(font,b);x=0;C=[]
    for i,p in zip(b.glyph_infos,b.glyph_positions):
        pen=DecomposingRecordingPen(gs);gs[order[i.codepoint]].draw(pen);ox,oy=x+p.x_offset,p.y_offset;x+=p.x_advance;cur=[]
        for op,a in pen.value:
            if op=='moveTo':cur=[a[0]]
            elif op=='lineTo':cur.append(a[0])
            elif op=='curveTo':
                p0=cur[-1]
                for k in range(1,seg+1):t=k/seg;cur.append(tuple((1-t)**3*p0[j]+3*(1-t)**2*t*a[0][j]+3*(1-t)*t*t*a[1][j]+t**3*a[2][j] for j in(0,1)))
            elif op=='qCurveTo':
                pts=list(a)
                for n in range(len(pts)-1):
                    p0=cur[-1];c=pts[n];e=pts[n+1] if n==len(pts)-2 else tuple((c[j]+pts[n+1][j])/2 for j in(0,1))
                    for k in range(1,seg+1):t=k/seg;cur.append(tuple((1-t)**2*p0[j]+2*(1-t)*t*c[j]+t*t*e[j] for j in(0,1)))
            elif op in('closePath','endPath'):
                if len(cur)>2:C.append([(q[0]+ox,q[1]+oy) for q in (cur[:-1] if cur[0]==cur[-1] else cur)])
    return C
def stacked(ph,W=4.7,H=3.9,gap=.10):
    """two lines, centred, fitted in a W x H box"""
    A,B=(outline(s) for s in ph);bb=lambda C:(min(p[0] for c in C for p in c),min(p[1] for c in C for p in c),max(p[0] for c in C for p in c),max(p[1] for c in C for p in c))
    a,b=bb(A),bb(B);g=gap*1000;h=(a[3]-a[1])+(b[3]-b[1])+g;w=max(a[2]-a[0],b[2]-b[0]);k=min(W/w,H/h);out=[]
    for C,q,y0 in((A,a,h/2-(a[3]-a[1])),(B,b,-h/2)):
        out+=[[((x-(q[0]+q[2])/2)*k,(y-q[1]+y0)*k) for x,y in c] for c in C]
    return out

def solid(ph,W,H,bold=.03):
    """clean, slightly bolder shapes: true union of the letters, grown outwards; returns [(outer, [holes])]"""
    area=lambda c:sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(c,c[1:]+c[:1]))/2
    C=stacked(ph,W-2*bold,H-2*bold);o=[Polygon(c).buffer(0) for c in C if area(c)*SIGN>0];h=[Polygon(c).buffer(0) for c in C if area(c)*SIGN<0]
    g=unary_union(o).difference(unary_union(h)).buffer(bold,quad_segs=5).simplify(.004);g=[g] if g.geom_type=='Polygon' else g.geoms
    return [(list(p.exterior.coords)[:-1],[list(r.coords)[:-1] for r in p.interiors]) for p in g]
_a=max(outline("ا"),key=len);SIGN=1 if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(_a,_a[1:]+_a[:1]))>0 else -1
