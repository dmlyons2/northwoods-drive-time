import json, math
U='site/public/data/'
T=json.load(open(U+'tracts.topojson')); C=json.load(open(U+'context.topojson'))
R1=json.load(open(U+'route-beat1.geojson')); R2=json.load(open(U+'route-beat2.geojson'))
LAT0=44.75; K=math.cos(math.radians(LAT0))
def decode(topo):
    sx,sy=topo['transform']['scale']; tx,ty=topo['transform']['translate']; out=[]
    for arc in topo['arcs']:
        x=y=0; pts=[]
        for dx,dy in arc: x+=dx;y+=dy; pts.append((x*sx+tx,y*sy+ty))
        out.append(pts)
    return out
def ring(arcs,idx):
    pts=[]
    for i in idx:
        a=arcs[i] if i>=0 else arcs[~i][::-1]
        pts.extend(a if not pts else a[1:])
    return pts
def geoms(topo,obj):
    arcs=decode(topo); res=[]
    for g in topo['objects'][obj]['geometries']:
        t=g['type']; rings=[]
        if t=='Polygon': polys=[g['arcs']]
        elif t=='MultiPolygon': polys=g['arcs']
        elif t=='LineString': polys=[[g['arcs']]]
        elif t=='MultiLineString': polys=[[l] for l in g['arcs']]
        elif t=='Point': res.append((g.get('properties',{}),'pt',[g['coordinates']])); continue
        else: continue
        for p in polys:
            for r in p: rings.append(ring(arcs,r))
        res.append((g.get('properties',{}),t,rings))
    return res
tracts=geoms(T,'cb_2020_55_tract_500k'); counties=geoms(C,'counties'); state=geoms(C,'state'); roads=geoms(C,'roads'); clinics=geoms(C,'clinics')
# fix clinic point coords if quantized
if 'transform' in C:
    sx,sy=C['transform']['scale']; tx,ty=C['transform']['translate']
    clinics=[(p,t,[(c[0]*sx+tx,c[1]*sy+ty)]) for p,t,cs in clinics for c in cs]
# bounds from state
allp=[pt for _,_,rs in state for r in rs for pt in r]
minx=min(p[0] for p in allp); maxx=max(p[0] for p in allp); miny=min(p[1] for p in allp); maxy=max(p[1] for p in allp)
def mk(W,pad,bounds=None):
    bx0,bx1,by0,by1=bounds or (minx,maxx,miny,maxy)
    w=(bx1-bx0)*K; h=(by1-by0); s=(W-2*pad)/w; H=h*s+2*pad
    f=lambda lon,lat: (pad+(lon-bx0)*K*s, pad+(by1-lat)*s)
    return f,W,H
def path(rings,f,close=True):
    out=[]
    for r in rings:
        if len(r)<2: continue
        pts=[f(*p) for p in r]; s='M'+' '.join('%.1f %.1f'%p for p in pts)
        out.append(s+('Z' if close else ''))
    return ''.join(out)
BAND={'lt30':'#DCE6E1','30to60':'#9DBBB7','60to90':'#4F7C82','ge90':'#244238'}
CREAM='#F5EFE6'; PINE='#244238'; RED='#B83A2D'; OCHRE='#D98A2B'; TEAL='#4F7C82'
NW={'Forest','Vilas','Oneida'}
meta={}
def bands_svg(name,W,pad,ground=CREAM,clinic=True,fade=False,stroke=CREAM):
    f,W,H=mk(W,pad); g=[]
    g.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" width="{W:.0f}" height="{H:.0f}">')
    for band in ['lt30','30to60','60to90','ge90','none']:
        d=''.join(path(rs,f) for p,t,rs in tracts if p.get('band',None)==band or (band=='none' and p.get('band') not in BAND))
        if d: g.append(f'<path d="{d}" fill="{BAND.get(band,"#E6DFD3")}" stroke="{stroke}" stroke-width="0.35" fill-rule="evenodd"{" opacity=\"0.55\"" if fade else ""}/>')
    d=''.join(path(rs,f) for p,t,rs in counties); g.append(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-opacity="0.9" stroke-width="0.9"/>')
    d=''.join(path(rs,f) for p,t,rs in state); g.append(f'<path d="{d}" fill="none" stroke="{PINE}" stroke-width="1.6"/>')
    if clinic:
        for p,t,cs in clinics:
            x,y=f(*cs[0]); g.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{W/170:.1f}" fill="{OCHRE}" stroke="{PINE}" stroke-width="{W/520:.1f}"/>')
    g.append('</svg>'); open(name,'w').write('\n'.join(g)); return f,W,H
def county_svg(name,W,pad,bounds=None,route=None,nwfill=PINE,others='#EAE1D3',line='#C8BCA8',showroads=False,lake=None):
    f,W,H=mk(W,pad,bounds); g=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" width="{W:.0f}" height="{H:.0f}">']
    if lake: g.append(f'<rect width="{W:.0f}" height="{H:.0f}" fill="{lake}"/>')
    for p,t,rs in counties:
        fill=nwfill if p.get('NAME') in NW else others
        g.append(f'<path d="{path(rs,f)}" fill="{fill}" stroke="{line}" stroke-width="{max(0.6,W/900):.1f}" fill-rule="evenodd"/>')
    if showroads:
        d=''.join(path(rs,f,False) for p,t,rs in roads if p.get('RTTYP') in ('I','U'))
        g.append(f'<path d="{d}" fill="none" stroke="#C8BCA8" stroke-width="{W/700:.1f}"/>')
    d=''.join(path(rs,f) for p,t,rs in state); g.append(f'<path d="{d}" fill="none" stroke="{PINE}" stroke-width="{max(1.2,W/450):.1f}"/>')
    if route:
        for feat in route['features']:
            gm=feat['geometry']; ls=[gm['coordinates']] if gm['type']=='LineString' else gm['coordinates']
            for l in ls:
                g.append(f'<path d="{path([l],f,False)}" fill="none" stroke="{RED}" stroke-width="{W/150:.1f}" stroke-linecap="round" stroke-linejoin="round"/>')
    g.append('</svg>'); open(name,'w').write('\n'.join(g)); return f,W,H
# statewide bands map
f,W,H=bands_svg('wi-bands.svg',900,8); meta['bands']=dict(W=W,H=H)
pts={'Crandon':(-88.9725,45.5596),'Madison':(-89.384,43.074),'GreenBay':None,'Rhinelander':(-89.4255,45.6361),'Eagle River':(-89.2578,45.9247),'Minocqua':(-89.8868,45.8246)}
# route endpoints
c1=R1['features'][0]['geometry']['coordinates']; c1=c1 if isinstance(c1[0][0],float) else c1[0]
pts['Crandon']=tuple(c1[0]); pts['GreenBay']=tuple(c1[-1])
c2=R2['features'][0]['geometry']['coordinates']; c2=c2 if isinstance(c2[0][0],float) else c2[0]
pts['Madison']=tuple(c2[0])
meta['bands_pts']={k:[round(v/(W if i==0 else H)*100,2) for i,v in enumerate(f(*p))] for k,p in pts.items()}
f,W,H=bands_svg('wi-bands-faded.svg',900,8,fade=True); meta['faded']=dict(W=W,H=H)
# locator
f,W,H=county_svg('wi-locator.svg',420,6); meta['locator']=dict(W=W,H=H, pts={k:[round(v/(W if i==0 else H)*100,2) for i,v in enumerate(f(*p))] for k,p in pts.items()})
# locator with route
f,W,H=county_svg('wi-locator-route.svg',420,6,route=R1); meta['locroute']=dict(W=W,H=H, pts={k:[round(v/(W if i==0 else H)*100,2) for i,v in enumerate(f(*p))] for k,p in pts.items()})
# route zoom NE Wisconsin
b=(-89.6,-87.2,44.25,46.05)
f,W,H=county_svg('ne-route.svg',700,0,bounds=b,route=R1,nwfill='#DCE6E1',others='#EAE1D3',line='#C8BCA8',showroads=True,lake='#E9E2D6')
meta['route']=dict(W=W,H=H, pts={k:[round(v/(W if i==0 else H)*100,2) for i,v in enumerate(f(*p))] for k,p in pts.items() if k in('Crandon','GreenBay')})
json.dump(meta,open('meta.json','w'),indent=1); print(json.dumps(meta,indent=1))
print('clinics',len(clinics))
