/* Modelos didácticos intestinales. La progresión está normalizada entre 0 y 1. */
(() => {
  'use strict';
  const tau=2*Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
  function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
  const mix=(a,b,u)=>a+(b-a)*u;
  const c={tissue:0xe99992,peach:0xffc1a1,dark:0x944f69,nucleus:0x85518e,gold:0xffcd67,teal:0x61e9ce,fluid:0x378e9a,enzyme:0x7fa7e4,immune:0xba86e9,red:0xb94d61};
  function coat(k,color,opacity=1){return new k.THREE.MeshStandardMaterial({color,roughness:.54,side:k.THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity>.96})}
  function lathe(k,g,profile,color,x,y,z,opacity=1){
    const geo=new k.THREE.LatheGeometry(profile.map(([r,h])=>new k.THREE.Vector2(r,h)),28);
    const m=new k.THREE.Mesh(geo,coat(k,color,opacity));m.position.set(x,y,z);g.add(m);return m;
  }
  function many(k,g,count,color){
    const T=k.THREE, obj=new T.InstancedMesh(new T.SphereGeometry(1,12,8),coat(k,color),count), pose=new T.Object3D();
    obj.frustumCulled=false;g.add(obj);
    return {obj,put(i,x,y,z,rx,ry=rx,rz=rx,angle=0){
      pose.position.set(x,y,z);pose.scale.set(rx,ry,rz);pose.rotation.z=angle;pose.updateMatrix();obj.setMatrixAt(i,pose.matrix);
    },done(){obj.instanceMatrix.needsUpdate=true}};
  }
  function makePath(k,points){return new k.THREE.CatmullRomCurve3(points.map(p=>new k.THREE.Vector3(...p)))}
  function polySugar(k,p,x,y,z,r=.12){
    const g=k.group(p), T=k.THREE;
    const ring=new T.Mesh(new T.CylinderGeometry(r,r,.065,6),coat(k,c.gold));
    ring.rotation.x=Math.PI*.5;g.add(ring);g.position.set(x,y,z);return g;
  }
  function layer(k,g,x,y,z,rx,ry,rz,color,opacity=1){
    return k.sphere(g,x,y,z,rx,ry,rz,color,opacity);
  }
  function enterocyte(k){
    const g=k.group(), wall=lathe(k,g,[[0,-1.3],[.86,-1.3],[.94,-.75],[1.02,.6],[1,.92],[0,.92]],c.tissue,0,0,-.07,.35);wall.scale.set(1.43,1,.57);
    layer(k,g,-.72,-.59,.16,.38,.46,.23,c.nucleus);
    layer(k,g,-.68,-.59,.37,.11,.13,.06,0xcd8caf);
    const bristles=many(k,g,165,c.peach);
    for(let j=0;j<5;j++)for(let i=0;i<33;i++){const x=(i-16)*.083,z=(j-2)*.148-.09; bristles.put(j*33+i,x,.99+(i%3)*.018,z,.037,.145+.023*Math.cos(i),.045)}
    bristles.done();
    k.tube(g,[[-1.38,-1.3,.38],[-.8,-1.36,.48],[0,-1.36,.53],[.84,-1.36,.48],[1.3,-1.29,.38]],.052,c.peach);
    function carrier(x,y,col){
      const h=k.group(g);h.position.set(x,y,.56);
      for(const sign of [-1,1]){
        const m=layer(k,h,sign*.17,0,0,.14,.31,.17,col);m.rotation.z=-sign*.23;
        layer(k,h,sign*.24,-.035,-.065,.105,.25,.12,col);
      }return h;
    }
    const port=carrier(-.14,.93,c.teal), end=carrier(.58,-1.29,c.enzyme),pump=carrier(1.36,-.38,0xcd8bcf);pump.rotation.z=-Math.PI*.5;
    k.spot(g,"Núcleo","Contiene el ADN que proporciona las instrucciones para producir los transportadores y otras proteínas del enterocito.",-0.73,-0.59,0.38);
    k.spot(g,"Microvellosidades","Son prolongaciones de la membrana que aumentan la superficie disponible para absorber nutrientes.",0.72,1.03,0.19);
    k.spot(port,"SGLT1 · Cotransportador de sodio y glucosa","En la cara que mira a la luz intestinal, aprovecha el gradiente de sodio para introducir dos iones Na⁺ junto con una molécula de glucosa.",0,0,0.12);
    k.spot(pump,"Bomba de sodio y potasio","Utiliza ATP para expulsar tres iones Na⁺ e introducir dos K⁺. Así mantiene el gradiente de sodio que impulsa a SGLT1.",0,0,0.14);
    k.spot(end,"GLUT2 · Transportador de glucosa","Facilita la salida de glucosa hacia el líquido que rodea a los capilares cuando su concentración es mayor dentro de la célula.",0,0,0.14);
    k.spot(g,"Membrana basolateral","Esta cara de la célula intercambia sustancias con el medio interno. Aquí se encuentran GLUT2 y la bomba de sodio y potasio.",-0.54,-1.35,0.48);
    k.spot(g,"Citoplasma del enterocito","La glucosa liberada por SGLT1 se desplaza en el líquido intracelular hasta los transportadores de salida.",0.47,0.14,0.35);
    k.tag(g,'SGLT1 · entrada',-.83,1.48,.56);k.tag(g,'GLUT2 · salida',.32,-1.78,.52);
    k.tag(g,'Bomba Na⁺/K⁺',2.18,-.55,.52);k.tag(g,'Luz intestinal',.53,1.97,.05);
    const glucose=polySugar(k,g,0,0,0,.15), sodium=[0,1].map(()=>layer(k,g,0,0,0,.082,.082,.082,c.teal));
    k.spot(glucose,"Glucosa","Este monosacárido procede de la digestión de carbohidratos. Sigue su paso desde la luz intestinal hasta la cara basolateral.");
    const path=makePath(k,[[-2.02,1.81,.64],[-.76,1.47,.65],[-.14,1.22,.63],[-.14,.64,.63],[.12,.14,.55],[.50,-.72,.64],[.58,-1.27,.65],[.62,-1.62,.63],[1.67,-1.95,.52]]);
    const naPath=makePath(k,[[-1.63,1.88,.69],[-.55,1.45,.72],[-.14,1.2,.65],[-.13,.61,.65],[.47,.03,.68],[1.07,-.39,.66],[1.34,-.38,.66],[1.75,-.30,.65],[2.50,-.02,.49]]);
    const background=many(k,g,16,c.teal);
    for(let i=0;i<16;i++)background.put(i,-2.05+(i%8)*.52,1.72+.22*Math.sin(i*2),-.12+Math.sin(i)*.19,.047);background.done();
    return (t,alt)=>{
      const u=alt?t*.32:t;
      path.getPointAt(u,glucose.position);glucose.rotation.z=t*2.6;
      sodium.forEach((m,i)=>{naPath.getPointAt(u,m.position);m.position.x+=(i-.5)*.16;m.position.y+=(i-.5)*.09;});
      port.scale.x=1+.31*Math.sin(Math.PI*ramp(u,.18,.48));
      end.scale.x=1+.30*Math.sin(Math.PI*ramp(u,.64,.92));
      pump.scale.x=1+.25*Math.sin(Math.PI*ramp(u,.60,.93));
      background.obj.count=alt?4:16;
    };
  }
  function epithelium(k){
    const g=k.group(), secretory=[3,7],nuc=many(k,g,11,c.nucleus),br=many(k,g,220,c.peach);let id=0;
    for(let i=0;i<11;i++){
      const x=(i-5)*.48, gob=secretory.includes(i);
      const profile=gob?[[0,-.96],[.13,-.92],[.14,-.5],[.27,.08],[.22,.58],[.12,.74],[0,.72]]:[[0,-.96],[.15,-.96],[.22,-.56],[.235,.50],[.225,.78],[0,.78]];
      const cell=lathe(k,g,profile,gob?0x68c2b5:(i%2?c.peach:c.tissue),x,0,0);cell.scale.z=1.55;
      nuc.put(i,x,-.59,.26,.115,.20,.085,i%2?.10:-.1);
      if(!gob)for(let j=0;j<20;j++){const xx=x+((j%5)-2)*.085,zz=(Math.floor(j/5)-1.5)*.15;br.put(id++,xx,.83+Math.sin(j)*.012,zz,.033,.09,.035)}
      if(gob)for(let j=0;j<8;j++){const a=j*tau/8;layer(k,g,x+.094*Math.cos(a),.31+.18*Math.sin(a),.28,.059,.077,.047,0xb6fae7)}
    }
    nuc.done();br.obj.count=id;br.done();k.box(g,0,-1.05,0,5.33,.13,.82,c.dark);
    const threads=[],packets=[];
    for(let j=0;j<6;j++){
      const pts=[];for(let i=0;i<17;i++)pts.push([-2.7+i*.34,1.02+.095*Math.sin(i*.71+j),-.42+j*.15]);
      threads.push(k.tube(g,pts,.045,0x65dfc9,.68));
    }
    for(let j=0;j<2;j++)for(let i=0;i<7;i++)packets.push({g:layer(k,g,0,0,0,.065,.065,.065,0x95f5d8),x:(secretory[j]-5)*.48,i});
    const fine=many(k,g,21,0xe0bc8a);
    k.spot(g,"Célula caliciforme","Libera mucinas, proteínas que se hidratan y forman el gel protector del epitelio.",-0.96,0.37,0.28);
    k.spot(g,"Enterocito","Absorbe los productos de la digestión y contribuye a la barrera entre el contenido intestinal y el medio interno.",1.9,-0.2,0.32);
    k.spot(g,"Capa de moco","Su gel hidratado lubrica el paso del contenido intestinal y protege la superficie de las células.",0.12,1.05,0.27);
    k.tag(g,'Célula caliciforme',-.96,-.03,.34);k.tag(g,'Enterocitos',1.68,-.60,.37);k.tag(g,'Capa de moco',1.50,1.38,.14);k.tag(g,'Membrana basal',-1.34,-1.34,.27);
    return (t,alt)=>{
      for(const p of packets){const u=clamp((t-p.i*.048)/.63);p.g.visible=t<.87 || u<1;p.g.position.set(p.x+.50*ramp(u,.58,1)+.047*Math.sin(u*5+p.i),mix(.13,1.06,u),.25);p.g.scale.setScalar((alt?.112:.071)*(1-.40*u))}
      threads.forEach((m,j)=>{m.scale.y=1+.035*Math.sin(t*tau+j);m.material.opacity=alt?.98:.52+.22*ramp(t,.30,.75);m.position.y=.045*ramp(t,.38,.73)});
      for(let i=0;i<21;i++){const u=(i/21+t*.24)%1;fine.put(i,-2.6+5.2*u,1.12+.058*Math.sin(i*3+t*5),.19*Math.cos(i*1.9),.049,.035,.04)}
      fine.done();
    };
  }
  function amylase(k){
    const g=k.group(), enzymeParts=[],chains=[];
    const enzymeSite=(x,y,scale)=>{
      const glob=k.group(g);glob.position.set(x,y,-.23);glob.scale.setScalar(scale);
      for(let i=0;i<24;i++){
        const a=(-.19+i/23*1.38)*Math.PI;
        const rad=.56+.09*Math.sin(3*a);
        layer(k,glob,rad*Math.cos(a),-rad*Math.sin(a),.09*Math.sin(i*2),.27+.09*Math.sin(i*2)**2,.34,.29,i%3?c.enzyme:0xb499d5);
      }
      const pts=[];for(let i=0;i<=32;i++){const a=i*.12;pts.push([.58*Math.cos(a),-.6*Math.sin(a),.15+.18*Math.sin(a*4)])}
      k.tube(glob,pts,.042,0xd8c6ef);return glob;
    };
    for(const [y,sc] of [[.16,1.0],[-1.17,.68]]){const enzyme=enzymeSite(.08,y,sc);enzymeParts.push(enzyme);
      const sugar=k.group(g),pieces=[],bonds=[];
      for(let j=0;j<6;j++){const x=(j-2.5)*.38;pieces.push(polySugar(k,sugar,x,0,0,.185));
        if(j<5)bonds.push(k.tube(sugar,[[x+.11,.03,0],[x+.20,.065,.018],[x+.29,-.02,0]],.031,0xf9a06b))}
      chains.push({sugar,pieces,bonds,y,sc});}
    k.spot(enzymeParts[0],"α-amilasa pancreática","Acelera la hidrólisis de enlaces internos α(1→4) del almidón y genera fragmentos más cortos.",0.5,-0.25,0.2);
    k.spot(enzymeParts[0],"Sitio activo","Esta región sujeta un tramo del sustrato y facilita el corte de un enlace con participación de agua.",0,0.36,0.14);
    k.spot(chains[0].pieces[0],"Tramo del almidón","Cada unidad representa una glucosa. Tras el corte, este extremo se aleja como parte de un fragmento más corto.");
    k.tag(g,'α-amilasa pancreática',.14,-1.98,-.03);k.tag(g,'Fragmento de almidón',-2.09,1.83,0);
    k.tag(g,'Sitio activo',.31,.33,.35);
    const water=k.group(g);layer(k,water,0,0,0,.13,.13,.13,0x63cfe3);
    for(const side of [-1,1])layer(k,water,.105*side,.083,0,.070,.070,.070,0xdbf8f3);
    return (t,alt)=>{
      const dock=ramp(t,.04,.44),split=ramp(t,.5,.73),release=ramp(t,.67,1);
      chains.forEach(({sugar,pieces,bonds,y,sc},i)=>{
        const react=!alt||i===0, d=react?dock:.17*ramp(t,0,1),r=react?release:0;
        enzymeParts[i].visible=react;sugar.scale.setScalar(sc);sugar.position.set(mix(-1.9,.08,d),y+.46+mix(.93,0,d),.29);
        pieces.forEach((p,j)=>{const sign=j<3?-1:1;p.position.set((j-2.5)*.38+sign*r*.96,sign*.032*Math.sin(j)+.40*r,0)});
        bonds.forEach((m,j)=>{m.visible=j!==2||!react||split<.42;m.position.set((j<2?-1:1)*r*.96,.40*r,0)});
        enzymeParts[i].rotation.z=react?.12*Math.sin(Math.PI*ramp(t,.23,.77)):0;
      });
      water.visible=t>.26&&t<.69;water.position.set(mix(1.62,.08,ramp(t,.26,.57)),mix(1.57,.69,ramp(t,.26,.57)),.46);
    };
  }

  function brush(k,parent,scale=1){
    const g=k.group(parent);g.scale.setScalar(scale);
    const hairs=[];
    const base=layer(k,g,0,-.35,0,.76,.23,.57,c.tissue);
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){const x=(i-3.5)*.16,z=(j-1.5)*.23;
      const h=.31+.12*Math.cos(i*.7+j);const m=lathe(k,g,[[0,0],[.066,0],[.066,h],[.052,h+.04],[0,h+.085]],c.peach,x,-.25,z);hairs.push(m)}
    return {g,hairs,base};
  }
  function villi(k){
    const g=k.group(), fold=k.group(g),mid=k.group(g),cell=brush(k,g,1.28);
    fold.position.set(-2.45,-.55,0);mid.position.set(-.11,-.59,0);cell.g.position.set(2.37,-.12,0);
    // A cut segment with three circular folds projecting into its lumen.
    const T=k.THREE;
    const wall=new T.Mesh(new T.CylinderGeometry(.86,.86,1.6,42,1,true,.07*Math.PI,1.44*Math.PI),coat(k,c.tissue));
    wall.rotation.z=-Math.PI*.5;wall.rotation.y=-.30;fold.add(wall);
    const folds=[];
    for(let i=0;i<3;i++){
      const pts=[];for(let j=0;j<=32;j++){const a=(j/32*1.44+.07)*Math.PI;pts.push([-.62+i*.60,.67*Math.sin(a),.67*Math.cos(a)])}
      folds.push(k.tube(fold,pts,.13,c.peach));
    }
    const projections=[];
    layer(k,mid,0,-.36,0,.88,.23,.53,c.tissue);
    for(let j=0;j<2;j++)for(let i=0;i<3;i++){const x=(i-1)*.48+.06*j,z=j*.46-.30;
      const h=1.13+.23*Math.cos(i+j*2);
      const piece=lathe(k,mid,[[0,0],[.205,.01],[.184,.28],[.15,h*.70],[.09,h],[0,h+.05]],i%2?c.tissue:c.peach,x,-.34,z);projections.push(piece);}
    for(const [x0,x1] of [[-1.59,-1.07],[.87,1.39]])k.tube(g,[[x0,.01,-.37],[(x0+x1)/2,.12,-.37],[x1,.27,-.37]],.022,0x99b1a9);
    const nutrient=many(k,g,18,c.gold);
    k.spot(folds[1],"Pliegue circular","La mucosa y la submucosa forman este relieve que aumenta la superficie interna del intestino.",0,0.65,0.14);
    k.spot(projections[4],"Vellosidad intestinal","Proyecta el epitelio hacia la luz. En su interior hay vasos que recogen nutrientes absorbidos.",0,0.72,0.1);
    k.spot(cell.hairs[26],"Microvellosidad","Es una prolongación de un solo enterocito. Amplía el área de membrana donde actúan enzimas y transportadores.",0,0.2,0.03);
    k.tag(g,'Pliegue circular',-2.44,-1.80,.1);k.tag(g,'Vellosidades',-.09,-1.59,.1);k.tag(g,'Microvellosidades',2.36,-1.23,.1);
    return (t,alt)=>{
      const pulse=(a,b)=>Math.sin(Math.PI*ramp(t,a,b));
      fold.rotation.x=.14+.23*pulse(0,.27);fold.rotation.y=.23+.24*pulse(.02,.27);
      mid.scale.setScalar(1+.19*pulse(.22,.55));cell.g.scale.setScalar(1.28+.20*pulse(.48,.78));
      projections.forEach(p=>p.scale.y=alt?.51:1);
      cell.hairs.forEach(h=>h.scale.y=alt?.47:1);
      folds.forEach(m=>m.scale.y=alt?.70:1);
      for(let i=0;i<18;i++){const x=-.08+(i%6-2.5)*.175,phase=(i/18+t*(alt?.60:1.42))%1;
        nutrient.put(i,x+.055*Math.sin(phase*7+i),1.54-phase*(alt?1.07:1.53),.67+Math.sin(i)*.08,.053)}
      nutrient.obj.count=alt?8:18;nutrient.done();
    };
  }
  // A section of mucosa with a 3D surface, exposed front, epithelial lining and
  // basal crypts. Corresponding healthy and atrophic vertices interpolate in place.
  function tissueBlock(k,parent,width=5.3,number=6){
    const root=k.group(parent),T=k.THREE,depth=.95;
    const shape=(x,z,damage)=>{
      const angle=(x/width+.5)*number*tau+.22*Math.sin(4*z);
      const ridge=Math.pow(Math.max(0,Math.cos(angle)),1.6)*(.79+.18*Math.cos(z*3.4));
      const crypt=Math.pow(Math.max(0,-Math.cos(angle)),3.7);
      return .06+ridge*mix(1.46,.18,damage)-crypt*mix(.21,.69,damage);
    };
    const surfaces=[];
    function mesh(nx,nz,coord,mat){
      const normal=[],altered=[],indices=[];
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        const u=i/nx,v=j/nz;normal.push(...coord(u,v,0));altered.push(...coord(u,v,1));
      }
      const stride=nx+1;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*stride+i;indices.push(a,a+stride,a+1,a+1,a+stride,a+stride+1)}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(normal,3));geo.morphAttributes.position=[new T.Float32BufferAttribute(altered,3)];geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
      const obj=new T.Mesh(geo,coat(k,mat));root.add(obj);surfaces.push(obj);
    }
    const zf=depth/2,xx=u=>(u-.5)*width;
    mesh(number*24,8,(u,v,d)=>[xx(u),shape(xx(u),(v-.5)*depth,d),(v-.5)*depth],c.peach);
    for(const side of [-1,1]){
      const z=side*zf;
      mesh(number*24,1,(u,v,d)=>[xx(u),shape(xx(u),z,d)-.13*v,z],c.tissue);
      mesh(number*24,1,(u,v,d)=>[xx(u),mix(shape(xx(u),z,d)-.13,-.96,v),z-.008*side],0xb16680);
    }
    for(const side of [-1,1])mesh(10,1,(u,v,d)=>{const x=side*width/2,z=(u-.5)*depth;return [x,mix(shape(x,z,d),-.96,v),z]},c.tissue);
    k.box(root,0,-.96,0,width,.08,depth,0x8b5574);
    const nuclei=many(k,root,number*10,0x8b568a),count=number*10;
    function update(d){
      for(const m of surfaces)m.morphTargetInfluences[0]=d;
      for(let i=0;i<count;i++){
        const x=(i+.5)/count*width-width/2,y=shape(x,zf,d)-.082;
        nuclei.put(i,x,y,zf+.009,.031,.046,.023);
      }nuclei.done();
    }
    update(0);return {root,update,shape};
  }
  function celiac(k){
    const g=k.group(), tissue=tissueBlock(k,g), fragments=[],immune=[],signals=[];
    tissue.root.position.y=-.43;
    for(let i=0;i<4;i++){
      const group=k.group(g);for(let j=0;j<4;j++)layer(k,group,j*.084,.048*Math.sin(j*2),0,.064,.061,.052,j%2?c.gold:0xe59a5c);
      fragments.push(group);
    }
    const villusTip=k.group(tissue.root),cryptBase=k.group(tissue.root);
    k.spot(villusTip,"Vellosidad intestinal","Su superficie revestida de enterocitos absorbe nutrientes. Observa cómo pierde altura al avanzar la lesión.");
    k.spot(cryptBase,"Cripta intestinal","Esta depresión alberga células que renuevan el epitelio. En la celiaquía, las criptas pueden hacerse más profundas.");
    const apc=k.group(g);layer(k,apc,0,0,0,.2,.16,.11,0x9f8ce7);
    for(let j=0;j<6;j++){const a=j*tau/6;k.tube(apc,[[0,0,0],[.18*Math.cos(a),.16*Math.sin(a),.012],[.33*Math.cos(a+.20),.31*Math.sin(a+.20),0]],.033,0xb19cef)}
    apc.position.set(-.70,-.77,.57);
    for(let i=0;i<9;i++){
      const x=.13+Math.sin(i*2.4)*1.73,y=-.69-.30*Math.sin(i*1.9);
      const b=k.group(g);layer(k,b,0,0,0,.125,.13,.09,c.immune);layer(k,b,-.011,-.018,.052,.072,.073,.057,c.nucleus);immune.push({b,x,y,i});
    }
    for(let j=0;j<6;j++)signals.push(layer(k,g,0,0,0,.046,.046,.046,c.teal));
    k.spot(apc,"Célula presentadora de antígeno","Presenta fragmentos de gluten a linfocitos T mediante moléculas HLA. En personas predispuestas puede iniciarse una respuesta inflamatoria.",0,0,0.12);
    k.spot(fragments[0],"Péptido del gluten","Fragmento de una proteína del gluten. Algunos péptidos persisten tras la digestión y pueden participar en el reconocimiento inmunitario.");
    k.spot(immune[0].b,"Linfocito","Participa en la respuesta inmunitaria de la mucosa. La inflamación sostenida contribuye al daño de los enterocitos.",0,0,0.1);
    k.tag(g,'Péptidos del gluten',-1.84,1.65,.3);k.tag(g,'Vellosidades',1.23,1.30,.24);k.tag(g,'Respuesta inmunitaria',-.62,-1.75,.38);k.tag(g,'Criptas',2.09,-1.48,.26);
    return (t,alt)=>{
      const injury=alt?0:ramp(t,.44,.95);tissue.update(injury);
      villusTip.position.set(1.76,tissue.shape(1.76,.45,injury),.45);cryptBase.position.set(.44,tissue.shape(.44,.45,injury),.45);
      fragments.forEach((m,i)=>{const a=ramp(t,.03+i*.04,.51+i*.03);
        m.visible=t<.61+i*.04;m.position.set(mix(-2.13+i*.63,alt?-1.98+i*.65:-.75+.065*i,a),mix(1.43+.09*i,alt?.96+.05*Math.sin(i):-.72,a),.63);m.rotation.z=.25+.41*Math.sin(i+t*5)});
      immune.forEach(({b,x,y,i})=>{const u=alt?0:ramp(t,.31+i*.033,.71+i*.024);b.visible=i<2||u>.02;b.position.set(x,y+u*.30,.60);b.scale.setScalar(.72+.45*u)});
      signals.forEach((b,i)=>{const u=(i/6+t*2.2)%1;b.visible=!alt&&t>.22&&t<.91;b.position.set(mix(-.64,.42,u),-.74+.25*Math.sin(u*3.14),.76);});
      apc.scale.setScalar(1+.28*(alt?0:Math.sin(Math.PI*ramp(t,.23,.65))));
    };
  }

  function endoscopy(k){
    const g=k.group(),T=k.THREE,organ=k.group(g),detail=k.group(g);organ.position.set(-1.66,0,-.08);detail.position.set(1.78,-.24,0);
    const pathPts=[[.05,1.94,.11],[.05,1.54,.11],[.05,1.10,.11],[.06,.63,.11],[.20,.36,.09],[.51,.15,.07],[.48,-.21,.13],[.16,-.49,.17],[-.28,-.54,.17],[-.61,-.61,.15],[-.79,-.88,.18],[-.77,-1.14,.17],[-.53,-1.37,.18],[-.16,-1.38,.20]];
    k.tube(organ,[[.05,1.88,0],[.05,1.4,0],[.06,.91,0],[.08,.55,0]],.146,c.tissue,.42);
    // Curved gastric cavity, wider in the body and narrowed at the pyloric exit.
    const profile=[[.08,.44,0],[.42,.54,-.02],[.76,.41,0],[.91,.11,0],[.81,-.20,0],[.54,-.47,0],[.18,-.59,0],[-.23,-.55,0]];
    const spine=makePath(k,profile),stomach=[];
    for(let i=0;i<=30;i++){
      const u=i/30, center=spine.getPointAt(u),axis=spine.getTangentAt(u),r=.15+.30*Math.sin(Math.PI*u)**.7;
      for(let j=0;j<=24;j++){
        const a=j/24*tau;stomach.push(center.x-axis.y*Math.cos(a)*r,center.y+axis.x*Math.cos(a)*r,Math.sin(a)*r*.88);
      }
    }
    const indices=[];for(let i=0;i<30;i++)for(let j=0;j<24;j++){const a=i*25+j;indices.push(a,a+25,a+1,a+1,a+25,a+26)}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(stomach,3));geo.setIndex(indices);geo.computeVertexNormals();
    organ.add(new T.Mesh(geo,coat(k,c.peach,.42)));
    const duod=[[-.22,-.55,0],[-.51,-.55,0],[-.77,-.70,0],[-.89,-.98,0],[-.78,-1.25,0],[-.48,-1.42,0],[-.07,-1.42,0],[.29,-1.30,0]];
    k.tube(organ,duod,.205,c.tissue,.48);
    const path=makePath(k,pathPts),n=90,r=9;
    const cordGeom=new T.TubeGeometry(path,n,.059,r,false),cord=new T.Mesh(cordGeom,coat(k,0x455a75));
    organ.add(cord);const tip=layer(k,organ,0,0,0,.081,.081,.078,0xb5cfdc);
    const flash=layer(k,organ,0,0,0,.045,.045,.031,c.gold);
    const specimen=layer(k,g,0,0,0,.13,.075,.07,c.tissue);
    const clip=k.group(organ);clip.position.set(-.28,-1.38,.22);
    const jaws=[-1,1].map(s=>k.tube(clip,[[0,0,0],[.11,.047*s,.015],[.20,.047*s,.026]],.018,0xd7e4e0));
    const slide=k.box(detail,0,-.09,-.24,2.91,2.42,.05,0x91c6c9,.13);
    const section=tissueBlock(k,detail,2.52,4);section.root.position.set(0,-.03,0);section.root.scale.set(.94,.76,.57);
    k.spot(tip,"Extremo del endoscopio","La cámara y la iluminación permiten explorar la superficie del tubo digestivo hasta el duodeno.");
    k.spot(organ,"Duodeno","En esta porción del intestino delgado se toman muestras para estudiar la arquitectura de su mucosa.",-0.77,-1.14,0.2);
    k.spot(specimen,"Muestra de biopsia","La pinza obtiene un fragmento de mucosa que después se orienta, se corta y se tiñe para estudiarlo al microscopio.");
    k.spot(section.root,"Corte histológico","Permite examinar vellosidades, criptas y células inflamatorias. Estos hallazgos se interpretan junto con la serología y la historia clínica.",0.15,-0.28,0.42);
    k.tag(organ,'Endoscopio',-.42,1.40,.25);k.tag(organ,'Duodeno',-.33,-1.86,.23);
    k.tag(detail,'Corte de mucosa',.05,1.5,0);
    return (t,alt)=>{
      const advance=.035+.965*ramp(t,0,.35), withdraw=.18*ramp(t,.55,.84),f=advance-withdraw;
      cordGeom.setDrawRange(0,Math.max(1,Math.floor(n*f))*r*6);
      path.getPointAt(f,tip.position);flash.position.copy(tip.position);flash.position.z+=.066;
      clip.visible=t>.29&&t<.62;jaws.forEach((m,i)=>m.rotation.z=(i?1:-1)*.42*(1-ramp(t,.35,.47)));
      const sample=ramp(t,.46,.74);specimen.visible=t>.37&&t<.78;specimen.position.set(mix(-1.75,1.75,sample),mix(-1.38,.06,sample)+.5*Math.sin(Math.PI*sample),.42);
      const zoom=.69+.37*ramp(t,.51,.82);detail.scale.setScalar(zoom);
      section.update(alt?0:1);
      section.root.visible=t>=.50;slide.material.opacity=.13+.13*ramp(t,.50,.79);
    };
  }
  const scenes={3:enterocyte,4:epithelium,5:amylase,6:villi,9:celiac,10:endoscopy};
  window.microScene=(n,k)=>scenes[n](k);
})();

