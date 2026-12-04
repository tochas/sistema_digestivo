/* Digestive physiology models. Geometry is schematic; coordinates and timing are illustrative. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const colors = {
    gut: 0xdd817b, pink: 0xffada0, mucosa: 0xd76172, folds: 0xf6afa0,
    liver: 0x934d59, pancreas: 0xe6b373, bile: 0xb5e66e, lymph: 0x78dac1,
    portal: 0x7398db, vein: 0x918bc3, food: 0xffce72, acid: 0xff867e, base: 0x70d4ea,
    hormone: 0xefb2ed, water: 0xb7eeee
  };
  const sat = v => Math.max(0, Math.min(1,v));
  const phase = (t,a,b) => sat((t-a)/(b-a));
  const smooth = (t,a,b) => {const u=phase(t,a,b);return u*u*(3-2*u)};
  const lerp=(a,b,p)=>a+(b-a)*p;
  const clampTime=v=>((v%1)+1)%1;
  const cv=(k,p)=>new k.THREE.CatmullRomCurve3(p.map(v=>new k.THREE.Vector3(...v)));
  function marker(k,parent,r,c){
    const m=k.sphere(parent,0,0,0,r,r,r,c);
    m.material.emissive.setHex(c);m.material.emissiveIntensity=.23;
    return m;
  }
  function slugFlow(k,p,path,count,r,c,start,end,passes=1){
    const route=cv(k,path);
    const dots=Array.from({length:count},()=>marker(k,p,r,c));
    return (t,strength=1)=>{
      const u=phase(t,start,end);
      dots.forEach((m,i)=>{
        const progress=u*(passes+.78)-.78*i/Math.max(1,count-1);
        m.visible=t>=start&&t<=end&&i<count*strength&&progress>=0&&progress<passes;
        if(!m.visible)return;
        const f=clampTime(progress);
        route.getPointAt(f,m.position);
        const radius=r*(.38+.62*Math.min(1,f*11,(1-f)*11));
        m.scale.setScalar(radius);
      });
    };
  }
  function sheath(k,parent,points,profile,c,opacity=1,cut=0,sections=60){
    const T=k.THREE,path=cv(k,points),pos=[],idx=[],stride=29;
    const zaxis=new T.Vector3(0,0,1),center=new T.Vector3(),normal=new T.Vector3(),front=new T.Vector3();
    for(let i=0;i<=sections;i++){
      const u=i/sections, tangent=path.getTangentAt(u);
      path.getPointAt(u,center);
      normal.crossVectors(zaxis,tangent).normalize();front.crossVectors(tangent,normal).normalize();
      const radii=profile(u);
      for(let j=0;j<stride;j++){
        const a=cut+(TAU-2*cut)*j/(stride-1);
        pos.push(center.x+normal.x*radii[0]*Math.sin(a)+front.x*radii[1]*Math.cos(a),
          center.y+normal.y*radii[0]*Math.sin(a)+front.y*radii[1]*Math.cos(a),
          center.z+normal.z*radii[0]*Math.sin(a)+front.z*radii[1]*Math.cos(a));
        if(i&&j){const d=i*stride+j;idx.push(d-stride-1,d-stride,d,d-stride-1,d,d-1)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.51,transparent:true,opacity,depthWrite:opacity>=.97}));
    parent.add(mesh);return mesh;
  }
  function profile(table,u){
    const p=sat(u)*(table.length-1), i=Math.min(table.length-2,Math.floor(p));
    const f=p-i;return lerp(table[i],table[i+1],f*f*(3-2*f));
  }
  function liver(k,p,x,y,z,scale){
    const g=k.group(p);g.position.set(x,y,z);g.scale.setScalar(scale);
    const T=k.THREE, geo=new T.SphereGeometry(1,48,32),v=geo.attributes.position;
    for(let i=0;i<v.count;i++){
      const xx=v.getX(i),yy=v.getY(i),zz=v.getZ(i);
      const size=1-.56*smooth(xx,-.45,1),groove=.09*Math.exp(-((xx-.16)**2)/.012);
      v.setXYZ(i,xx*1.28,yy*.73*size+.19*xx+.11*(1-xx*xx),zz*.52*size-groove*Math.max(0,zz));
    }
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:colors.liver,roughness:.47,transparent:true}));g.add(mesh);
    k.tube(g,[[.16,.64,.13],[.18,.48,.29],[.18,.30,.38],[.21,.10,.35],[.22,-.19,.20]],.022,0xe2a795,.72);
    return g;
  }
  const stomachTrack=[[.04,.91,.03],[.25,.68,.045],[.58,.79,.04],[.83,.64,.03],[.83,.34,.02],[.61,.10,.01],[.30,.03,.03],[.06,.14,.04],[-.19,.13,.05]];
  const bowelTrack=[[-.20,.13,.05],[-.41,.10,.04],[-.56,-.03,.04],[-.54,-.24,.04],[-.37,-.33,.04],[.04,-.31,.04],[.40,-.40,.04],[.38,-.52,.10],[-.19,-.54,.08],[-.58,-.58,.08],[-.62,-.73,.16],[-.37,-.83,.16],[.23,-.74,.13],[.61,-.77,.04],[.60,-.96,.02],[.29,-1.02,.12],[-.20,-.97,.16],[-.60,-1.03,.06],[-.57,-1.19,.10],[-.31,-1.27,.12],[.15,-1.19,.16],[.44,-1.27,.07],[.31,-1.41,.10],[.02,-1.41,.12],[-.27,-1.38,.10],[-.67,-1.38,.12]];
  function stomach(k,p){
    const shell=sheath(k,p,stomachTrack,u=>{const a=profile([.11,.17,.34,.45,.45,.38,.25,.14,.115],u);return [a,a*.86]},colors.gut,.81,.70);
    for(let i=0;i<5;i++){
      const o=(i-2)*.063;
      k.tube(p,[[.28+o,.66,-.02],[.55+o,.67+o,-.10],[.72+o,.48,-.14],[.65+o,.27,-.12],[.43+o,.15+o,-.07],[.18,.12+o,-.025]],.012,colors.folds,.78);
    }
    return shell;
  }
  function colon(k,p){
    const path=[[-.69,-1.43,.045],[-.83,-1.36,0],[-.89,-1.06,-.035],[-.90,-.67,-.045],[-.88,-.37,-.025],[-.72,-.23,-.01],[-.42,-.22,.0],[0,-.32,-.01],[.44,-.27,-.01],[.80,-.17,0],[.94,-.29,-.01],[.93,-.71,-.02],[.88,-1.15,-.03],[.82,-1.43,-.02],[.66,-1.58,-.025],[.30,-1.60,-.025],[.14,-1.72,-.005],[.07,-1.98,-.015]];
    const rpath=cv(k,path);
    sheath(k,p,path,u=>{const r=(.116+.025*Math.sin(u*TAU*30))*(1-.30*smooth(u,.86,1));return [r,r*.8]},0xca7b79,.85);
    const ribbon=Array.from({length:38},(_,i)=>{const q=rpath.getPointAt(i/37);return [q.x+.014,q.y,q.z+.076]});k.tube(p,ribbon,.013,0xe9a7a1,.95);
    k.tube(p,[[-.77,-1.45,.02],[-.81,-1.58,.025],[-.91,-1.66,.05]],.039,0xc57e82);
  }
  function oral(k,p){
    const g=k.group(p);g.position.set(-.24,1.82,.03);
    k.sphere(g,0,.04,0,.29,.095,.175,0xb95565);
    k.sphere(g,.005,-.075,.06,.25,.075,.14,0xdf7481);
    const top=k.group(g),bottom=k.group(g);
    for(let j=0;j<7;j++){
      const x=(j-3)*.059,z=.11+.045*Math.cos(j*.56-1.67);
      k.sphere(top,x,.023,z,.031,.050,.036,0xf7dfc2);
      k.sphere(bottom,x,-.046,z,.031,.036,.036,0xf9e3c8);
    }
    k.sphere(g,.02,-.048,.055,.19,.046,.12,0xd88987);
    return bottom;
  }
  function tract(k,p){
    const jaw=oral(k,p),eso=[[0,1.84,.02],[.05,1.65,.008],[.015,1.36,0],[.04,1.11,.01],[.04,.91,.03]];
    const esophagus=k.tube(p,eso,.102,colors.pink,.58);
    const stomachGroup=k.group(p),s=stomach(k,stomachGroup);
    const bowl=sheath(k,p,bowelTrack,()=>[.091,.091],colors.pink,.82,.23,128);
    const esCurve=cv(k,eso);
    const rings=Array.from({length:12},(_,i)=>{
      const point=esCurve.getPointAt((i+.5)/12);
      const m=k.ring(p,point.x,point.y,point.z,.105,.010,0xd69589);m.rotation.x=Math.PI*.5;return m;
    });
    colon(k,p);
    return {jaw,esophagus,s,bowl,rings,stomachGroup};
  }
  function bolusOverview(k){
    const all=k.group(),g=k.group(all);g.position.set(-1.67,.0,0);g.scale.setScalar(1.04);
    const tractView=tract(k,g),inset=k.group(all);inset.position.set(1.45,.05,-.04);
    const gastro=[[ -1.04,1.05,0],[-.71,.86,0],[-.35,.51,0],[.00,.12,0],[.31,-.24,0],[.69,-.67,0],[1.03,-1.04,0]];
    const pipe=sheath(k,inset,gastro,()=>[.39,.35],colors.gut,.97,.98);
    const inner=sheath(k,inset,gastro,()=>[.345,.31],colors.folds,.96,1.00);
    const path=cv(k,gastro),front=new k.THREE.Vector3(0,0,1),rings=[];
    for(let i=0;i<24;i++){
      const f=(i+.5)/24,pt=path.getPointAt(f),tang=path.getTangentAt(f);
      const side=front.clone().cross(tang).normalize(),rim=[];
      for(let j=0;j<=26;j++){
        const a=1.02+(TAU-2.04)*j/26;
        rim.push([side.x*.375*Math.sin(a),side.y*.375*Math.sin(a),.337*Math.cos(a)]);
      }
      const rib=k.tube(inset,rim,.019,i%2?0xe99488:0xd77573,.9);rib.position.copy(pt);rings.push(rib);
    }
    const bolus=k.group(inset),pieces=[];
    for(let i=0;i<14;i++){
      const a=i*2.40,r=.126*Math.sqrt(i/14),x=r*Math.cos(a),y=r*Math.sin(a);
      const m=marker(k,bolus,.073,i%3?colors.food:0xb78341);
      pieces.push({m,x,y,z:.06*Math.sin(i*2)});
    }
    const overviewMarker=marker(k,g,.094,colors.food);
    const stages=[cv(k,[[-.24,1.78,.20],[-.12,1.78,.13],[0,1.83,.08]]),
      cv(k,[[0,1.83,.08],[.05,1.59,.085],[.02,1.24,.088],[.05,.92,.09]]),
      cv(k,[[.05,.92,.09],[.36,.65,.14],[.80,.54,.16],[.58,.19,.15],[.34,.48,.13],[.55,.56,.17],[.60,.26,.13],[.29,.10,.13],[-.19,.13,.15]]),
      cv(k,bowelTrack.slice(0,17).map(([x,y,z])=>[x,y,z+.08]))];
    k.spot(g,"Boca","Los dientes fragmentan el alimento y la lengua lo mezcla con saliva para formar el bolo.",-0.24,1.81,0.17);
    k.spot(tractView.stomachGroup,"Estómago","Sus contracciones mezclan el alimento con el jugo gástrico para formar el quimo.",0.56,0.54,0.22);
    k.spot(bolus,"Bolo alimenticio","Esta porción de alimento avanza cuando la pared muscular se contrae detrás de ella y se relaja por delante.",0,0,0.1);
    k.tag(g,'Boca',-.43,2.06,.13);k.tag(g,'Estómago',.91,.51,.15);k.tag(g,'Intestino delgado',-.14,-1.60,.2);
    k.tag(inset,'Onda muscular',.38,.68,.09);k.tag(inset,'Contenido del tubo',-.29,-.74,.20);
    return (t,alt)=>{
      const quarter=Math.min(3,Math.floor(t*4)),local=sat(t*4-quarter);
      stages[quarter].getPointAt(local,overviewMarker.position);
      tractView.jaw.position.y=quarter===0?-.07*Math.abs(Math.sin(local*4*Math.PI)):0;
      const amplitude=.5+.5*Math.sin(t*TAU*5);
      tractView.stomachGroup.scale.set(1+.04*amplitude,1-.07*amplitude,1+.04*amplitude);
      tractView.rings.forEach((m,i)=>{const squeeze=quarter===1?Math.exp(-(((i+.5)/12-local+.09)**2)/.016):0;m.scale.setScalar(1-.40*squeeze)});
      tractView.s.material.opacity=alt?.32:.81;tractView.esophagus.material.opacity=alt?.25:.58;tractView.bowl.material.opacity=alt?.35:.82;
      pipe.material.opacity=alt?.33:.97;inner.material.opacity=alt?.56:.96;
      const f=clampTime(t*1.75+.12),point=path.getPointAt(f);
      bolus.position.copy(point);bolus.position.z+=.08;
      for(let i=0;i<pieces.length;i++){const {m,x,y,z}=pieces[i],s=.85+.19*Math.sin(t*TAU*3+i*.2);m.position.set(x*s,y*s,z+.01*Math.sin(t*18+i));m.scale.setScalar(.083-.026*t)}
      rings.forEach((ring,i)=>{const d=(i+.5)/24-f+.08,squeeze=Math.exp(-d*d/.015);ring.scale.setScalar(1-.33*squeeze)});
    };
  }
  function gland(k,p,x,y,z,scale){
    const g=k.group(p);g.position.set(x,y,z);g.scale.setScalar(scale);
    const axis=[[-.91,-.18,0],[-.75,-.10,0],[-.51,.005,.01],[-.12,.04,.015],[.33,.08,0],[.7,.14,-.04],[1.07,.28,-.08]];
    const body=sheath(k,g,axis,u=>{const r=profile([.05,.32,.37,.27,.24,.21,.15,.03],u);return[r,r*.7]},colors.pancreas,.91);
    const c=cv(k,axis);
    for(let i=0;i<35;i++){
      const f=.08+.85*(i/34),q=c.getPointAt(f),sign=i%2?1:-1,rad=(.9-.5*f)*(.092+.035*(.5+.5*Math.sin(i*7.4)));
      k.sphere(g,q.x,q.y+sign*(.14-.070*f),q.z+.065+.046*Math.cos(i*2.41),rad*1.11,rad*.87,rad*.72, i%3?0xefbc80:0xd6a36c,.91);
    }
    return {g,body};
  }
  function accessory(k){
    const whole=k.group(),g=k.group(whole);g.scale.setScalar(1.25);g.position.set(.13,-.08,0);
    const li=liver(k,g,-.94,.86,-.18,.96),pan=gland(k,g,.53,-.24,-.015,1.21);
    const gall=k.group(g);gall.position.set(-1.25,.45,.35);gall.rotation.z=-.37;
    const gb=k.sphere(gall,0,-.20,0,.15,.35,.14,0x82a653);
    k.sphere(gall,.0,-.015,0,.095,.18,.10,0x93b05f);
    const gut=[[-.06,.12,.21],[-.38,.20,.24],[-.69,.15,.24],[-.83,-.03,.23],[-.87,-.43,.24],[-.76,-.69,.20],[-.50,-.79,.13],[-.12,-.80,.10],[.31,-.72,.07]];
    const d=sheath(k,g,gut,u=>[.145+.016*Math.sin(TAU*u*10),.13],colors.gut,.80,.71);
    const intra=[[[-1.66,1.07,.26],[-1.39,1.06,.29],[-1.07,.95,.30],[-.77,.79,.30]],[[-1.59,.76,.24],[-1.34,.86,.32],[-1.06,.91,.32],[-.77,.79,.30]],[[-.34,1.11,.19],[-.50,.95,.25],[-.77,.79,.30]]];
    const common=[[-.77,.79,.30],[-.84,.59,.33],[-.78,.39,.35],[-.74,.16,.38],[-.74,-.15,.40],[-.77,-.37,.43]];
    const cystic=[[-1.32,.49,.35],[-1.15,.61,.40],[-1.02,.49,.40],[-.88,.47,.39],[-.80,.45,.36]];
    const mainPancreas=[[1.72,.095,.13],[1.33,.012,.16],[.94,-.102,.21],[.42,-.15,.25],[-.025,-.18,.28],[-.37,-.22,.31],[-.60,-.30,.36],[-.77,-.37,.43]];
    const drain=[[-.77,-.37,.43],[-.85,-.44,.36],[-.78,-.62,.32],[-.55,-.68,.25],[-.19,-.70,.19],[.25,-.66,.16]];
    const ducts=[...intra.map(p=>k.tube(g,p,.029,0xb7cf77)),k.tube(g,common,.046,0xa3c875),k.tube(g,cystic,.036,0xa3c875),k.tube(g,mainPancreas,.044,0xe7d6a6)];
    const main=cv(k,mainPancreas);
    for(let i=1;i<11;i++){
      const a=main.getPointAt(i/13),f=i/13,s=i%2?1:-1;
      ducts.push(k.tube(g,[[a.x+.13,a.y+s*(.14+.05*f),a.z-.035],[a.x+.08,a.y+s*.08,a.z],[a.x,a.y,a.z]],.014,0xf2d59b));
    }
    const flows=[ ...intra.map(path=>slugFlow(k,g,path,5,.030,colors.bile,0,.39,1.7)),
      slugFlow(k,g,cystic,5,.037,colors.bile,.25,.67,1.5),slugFlow(k,g,common,6,.039,colors.bile,.20,.97,2.0),
      slugFlow(k,g,mainPancreas,10,.042,colors.base,.5,.985,1.5),slugFlow(k,g,drain,8,.043,colors.bile,.74,1,.9)];
    k.spot(li,"Hígado","Produce bilis. Sus sales ayudan a dispersar la grasa y facilitan su digestión.",0,0.05,0.25);
    k.spot(gb,"Vesícula biliar","Almacena y concentra la bilis y la libera hacia el duodeno durante la digestión.",0,0,1);
    k.spot(g,"Páncreas","Aporta enzimas digestivas y un líquido rico en bicarbonato que llega al duodeno.",1,-0.18,0.23);
    k.spot(g,"Desembocadura en el duodeno","Aquí llegan las secreciones biliar y pancreática para mezclarse con el quimo.",-0.77,-0.37,0.43);
    k.tag(g,'Hígado',-.53,1.59,.1);k.tag(g,'Vesícula biliar',-1.84,.09,.4);
    k.tag(g,'Páncreas',1.05,-.54,.22);k.tag(g,'Duodeno',-.60,-1.02,.26);
    k.tag(g,'Salida al duodeno',-.97,-.41,.43);
    return(t,alt)=>{
      flows.forEach(fn=>fn(t));
      ducts.forEach(m=>{m.material.emissive.setHex(alt?0xb6b656:0x000000);m.material.emissiveIntensity=alt?.60:0});
      li.children[0].material.opacity=alt?.42:1;pan.body.material.opacity=alt?.31:.91;d.material.opacity=alt?.39:.80;
      gb.scale.set(.15*(1-.13*smooth(t,.25,.52)),.35*(1-.17*smooth(t,.25,.52)),.14);
    };
  }
  function phControl(k){
    const g=k.group();g.position.set(0,.10,0);
    const lumen=[[-2.70,.58,-.04],[-2.0,.52,-.05],[-1.20,.32,-.05],[-.55,.22,-.045],[.10,.29,-.05],[.86,.53,-.06],[1.58,.79,-.08],[2.43,.86,-.05]];
    const lin=cv(k,lumen);
    sheath(k,g,lumen,()=>[.40,.34],colors.gut,.95,1.14);
    sheath(k,g,lumen,()=>[.357,.298],0xf7ae9c,.95,1.165);
    for(let i=0;i<23;i++){
      const f=(i+.5)/23,pt=lin.getPointAt(f),dir=lin.getTangentAt(f);
      const normal=new k.THREE.Vector3(0,0,1).cross(dir).normalize(),rim=[];
      for(let j=0;j<23;j++){
        const a=1.18+(TAU-2.36)*j/22;
        rim.push([pt.x+normal.x*.34*Math.sin(a),pt.y+normal.y*.34*Math.sin(a),pt.z+.30*Math.cos(a)]);
      }
      k.tube(g,rim,.017,0xd78781);
    }
    const p=gland(k,g,1.44,-.76,-.015,.91);
    const duct=[[2.33,-.53,.12],[1.94,-.62,.17],[1.47,-.64,.19],[1.0,-.68,.20],[.69,-.72,.20],[.48,-.49,.23],[.40,-.29,.23],[.32,.26,.21]];
    k.tube(g,duct,.067,0x8aaca9,.72);
    const acidCells=k.group(g),sCell=k.sphere(g,-1.18,-.04,.19,.135,.21,.10,0xc79ce3);
    k.sphere(g,-1.18,-.088,.29,.049,.055,.018,0x81558f);
    const vessel=[[-1.35,-.45,-.02],[-1.13,-.84,.02],[-.75,-1.09,.10],[-.16,-1.14,.14],[.33,-1.06,.15],[.69,-.86,.15]];
    k.tube(g,vessel,.088,0x997bad,.59);
    const hPath=[[-1.18,-.15,.19],[-1.20,-.48,.14],[-1.09,-.79,.10],[-.75,-1.05,.13],[-.20,-1.10,.16],[.25,-1.04,.18],[.65,-.86,.20]];
    const hormone=slugFlow(k,g,hPath,7,.052,colors.hormone,.25,.70,1.35);
    const bases=slugFlow(k,g,duct,9,.055,colors.base,.5,.96,1.4);
    const acids=[],basesLumen=[],product=[];
    for(let i=0;i<12;i++){
      acids.push(marker(k,acidCells,.060,colors.acid));
      basesLumen.push(marker(k,g,.054,colors.base));
      product.push(marker(k,g,.052,colors.water));
    }
    const note=k.group(g);k.tag(note,'CO₂ y agua',1.83,1.27,.20);
    k.spot(sCell,"Célula S","La acidez en el duodeno estimula a esta célula para que libere secretina a la sangre.",0,0,1);
    k.spot(g,"Vaso sanguíneo","Transporta secretina desde la mucosa intestinal. La hormona estimula la secreción pancreática de bicarbonato.",-0.3,-1.11,0.16);
    k.spot(g,"Conducto pancreático","Sus células secretan líquido rico en bicarbonato. El conducto lo lleva hacia el duodeno para neutralizar parte de la acidez.",1.47,-0.64,0.19);
    k.tag(g,'Luz duodenal',-1.81,1.06,.06);k.tag(g,'Célula S',-1.53,-.20,.22);
    k.tag(g,'Secretina en sangre',-.43,-1.52,.10);k.tag(g,'Conducto pancreático',1.45,-1.19,.12);
    return(t,alt)=>{
      const response=alt?.31:1;
      const act=smooth(t,.23,.43)*(1-.8*response*smooth(t,.76,1));
      sCell.material.emissive.setHex(0xc970ba);sCell.material.emissiveIntensity=.49*act;
      hormone(t);bases(t,response);p.body.material.emissive.setHex(0xd2aa50);p.body.material.emissiveIntensity=.22*response*smooth(t,.47,.62);
      note.visible=t>.79;
      for(let i=0;i<acids.length;i++){
        const seed=(i+.5)/acids.length;
        const first=.04+.41*smooth(t-i*.004,0,.30)+.30*smooth(t,.32,.82);
        const x=first+.14*seed,f=lin.getPointAt(Math.min(.99,x));
        const mix=phase(t,.74+.011*i,.85+.009*i);
        const lost=(alt&&i%3!==0)?0:mix;
        acids[i].position.set(f.x,f.y+.088*Math.cos(i*2.7+t*7),f.z+.24+.08*Math.sin(i*2.4+t*8));
        acids[i].visible=t>=i*.002&&lost<.97;acids[i].scale.setScalar(.060*(1-lost));
        const b=basesLumen[i];b.visible=t>.58&&(!alt||i%3===0)&&mix<.99;
        const frac=smooth(t,.59+i*.003,.81+i*.007);
        b.position.set(lerp(.32,f.x,frac),lerp(.26,f.y+.05*Math.sin(i*2),frac),.18+.035*Math.cos(i));
        b.scale.setScalar(.055*(1-mix));
        const pr=product[i];pr.visible=mix>0&&(!alt||i%3===0);
        const exit=lin.getPointAt(Math.min(.994,x+.14*mix));
        pr.position.set(exit.x,exit.y+.072*Math.sin(i+.9*t),.18+.04*Math.sin(i*2.3));
        pr.scale.setScalar((.036+.022*Math.abs(Math.sin(i*3)))*mix);
      }
    };
  }
  function villusRoutes(k){
    const g=k.group(),v=k.group(g);v.position.set(-1.64,-.08,0);
    const T=k.THREE;
    const outer=[[0,-1.23,0],[-.11,-.76,0],[-.06,-.22,0],[.04,.31,0],[.02,.81,0],[-.09,1.15,0]];
    const wall=sheath(k,v,outer,u=>{const w=profile([.50,.54,.43,.34,.33,.24,.04],u);return[w,w*.84]},colors.gut,.71,1.04);
    for(let side of [-1,1]){
      const edge=[];
      for(let j=0;j<=17;j++){
        const u=j/17,path=cv(k,outer).getPointAt(u),w=profile([.50,.54,.43,.34,.33,.24,.04],u);
        edge.push([path.x+side*w*.9,path.y,.16+.05*Math.sin(u*Math.PI)]);
        const cell=k.sphere(v,path.x+side*w*.89,path.y,.13,w*.22+.031,.118,.128,j%2?0xe3a899:0xeeb4a2,.84);
        cell.rotation.z=side*(.25-.2*u);
        k.sphere(v,path.x+side*w*.91,path.y-.01,.237,.022,.052,.018,0x956d87,.88);
      }
      k.tube(v,edge,.017,0xfbd4b3);
    }
    const cap=[[-.28,-1.18,.2],[-.35,-.81,.20],[-.27,-.34,.18],[-.20,.15,.17],[-.12,.66,.16],[-.02,.95,.15],[.13,.78,.15],[.19,.37,.17],[.24,-.03,.19],[.27,-.57,.21],[.29,-1.18,.20]];
    k.tube(v,cap,.053,colors.portal,.89);
    for(let i=0;i<6;i++){const y=-.95+i*.29,w=.27-.07*(i/5);k.tube(v,[[-w,y,.16],[-w*.4,y+.054,.21],[.06,y-.025,.25],[w,y+.03,.18]],.022,colors.portal,.73)}
    const lacteal=[[.015,.78,.135],[.045,.48,.14],[-.005,.15,.15],[-.07,-.20,.17],[-.065,-.53,.20],[.012,-.82,.22],[.028,-1.22,.22]];
    const lact=k.tube(v,lacteal,.083,colors.lymph,.84);
    k.sphere(v,.015,.78,.135,.084,.10,.08,colors.lymph);
    const port=[[-1.35,-1.25,.22],[-1.12,-1.41,.23],[-.63,-1.36,.23],[-.27,-.98,.23],[.18,-.49,.21],[.59,-.12,.19],[.98,.07,.20],[1.29,.15,.21]];
    const duct=[[-1.61,-1.28,.22],[-1.45,-1.63,.24],[-1.10,-1.75,.22],[-.50,-1.72,.21],[.03,-1.39,.22],[.45,-1.05,.22],[1.04,-.89,.22],[1.73,-.84,.22],[2.14,-.55,.20],[2.28,-.24,.19],[2.31,.13,.19],[2.32,.56,.19],[2.20,.86,.20],[2.08,.99,.20]];
    const portal=k.tube(g,port,.091,colors.portal,.72),thor=k.tube(g,duct,.089,colors.lymph,.66);
    const ven=[[1.76,1.43,.12],[1.94,1.16,.13],[2.08,.99,.16],[2.36,1.04,.16],[2.66,1.19,.14]];
    k.tube(g,ven,.13,colors.vein,.77);const drain=[[2.08,.99,.16],[2.09,.70,.09],[2.04,.45,.03]];k.tube(g,drain,.115,colors.vein,.68);
    const li=liver(k,g,1.11,.21,-.20,.62);
    const lymphCap=lacteal.map(([x,y,z])=>[x-1.64,y-.08,z+.075]);const blueCap=cap.slice(5).map(([x,y,z])=>[x-1.64,y-.08,z+.073]);
    const sugar=slugFlow(k,g,[[-2.43,.75,.24],[-2.24,.70,.25],[-1.99,.63,.25],[-1.85,.62,.27],[-1.69,.63,.26],...blueCap.slice(1),...port.slice(1)],11,.047,colors.food,0,.58,1.06);
    const microDroplets=slugFlow(k,g,[[-2.39,.32,.29],[-2.22,.22,.30],[-2.07,.18,.30],[-1.99,.19,.30]],6,.041,0xf6cba2,.02,.45,1.26);
    const chylos=slugFlow(k,g,[[-2.0,.22,.26],[-1.83,.26,.27],[-1.66,.30,.24],...lymphCap.slice(2),...duct.slice(1)],10,.065,0xfbc7a8,.34,.96,1.16);
    const systemic=slugFlow(k,g,drain,4,.062,0xfbc7a8,.78,1,1.10);
    k.spot(v,"Vaso quilífero","Este capilar linfático recibe quilomicrones que transportan lípidos absorbidos por los enterocitos.",0.015,0.62,0.15);
    k.spot(g,"Vena porta","Lleva sangre con glucosa y otros nutrientes absorbidos desde el intestino hasta el hígado.",0.18,-0.49,0.21);
    k.spot(g,"Conducto torácico","Conduce linfa con quilomicrones hacia la unión con la circulación venosa.",1.04,-0.89,0.22);
    k.spot(g,"Unión venosa","Aquí la linfa desemboca en la sangre. Los lípidos transportados pueden distribuirse a los tejidos.",2.08,0.99,0.17);
    k.tag(v,'Vellosidad',-.01,1.43,.12);k.tag(g,'Vena porta',-.16,-.57,.20);
    k.tag(g,'Hígado',1.10,.84,.10);k.tag(g,'Conducto torácico',1.17,-1.18,.14);
    k.tag(g,'Unión venosa',2.24,1.59,.13);
    return(t,alt)=>{
      sugar(t,alt?.38:1);microDroplets(t);chylos(t);systemic(t);
      lact.material.emissive.setHex(colors.lymph);lact.material.emissiveIntensity=alt?.48:0;
      thor.material.emissive.setHex(colors.lymph);thor.material.emissiveIntensity=alt?.43:0;
      wall.material.opacity=alt?.38:.71;portal.material.opacity=alt?.31:.72;li.children[0].material.opacity=alt?.59:1;
    };
  }
  const builders={1:bolusOverview,2:accessory,7:phControl,8:villusRoutes};
  window.macroScene=(n,k)=>builders[n](k);
})();
