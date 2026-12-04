/* Interactive Three.js viewport and helpers shared by the ten teaching models. */
class AtlasViewport {
  constructor(holder, labels) {
    this.holder=holder; this.labels=labels; this.tags=[]; this.labelsOn=true;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
    this.renderer.setClearColor(0x000000,0);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.35;
    this.renderer.domElement.setAttribute('aria-label','Modelo tridimensional. Arrastra para girar o usa los controles de cámara.');
    this.holder.prepend(this.renderer.domElement);
    this.scene=new THREE.Scene(); this.camera=new THREE.PerspectiveCamera(34,1,.08,100);
    this.scene.add(new THREE.HemisphereLight(0xe9fff8,0x7f5e7c,1.65));
    for (const [x,y,z,color,intensity] of [[-4,6,7,0xffdcc9,2.4],[5,2,-4,0x69e4da,2],[-3,-1,-3,0xedb5c1,1.2]]) {
      const light=new THREE.DirectionalLight(color,intensity); light.position.set(x,y,z);this.scene.add(light);
    }
    this.spots=new StructurePoints(holder);
    this.root=new THREE.Group();this.scene.add(this.root);
    this.point=new THREE.Vector3();this.pointers=new Map();
    this.reset();this.bindCamera();
    this.observer=new ResizeObserver(()=>{this.resize();this.render()});this.observer.observe(holder);
    this.resize();
  }
  resize() {
    const w=this.holder.clientWidth,h=this.holder.clientHeight;if(!w||!h)return;
    this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    this.placeCamera();
  }
  reset(){this.yaw=0;this.pitch=.065;this.zoom=1;this.placeCamera()}
  placeCamera(){
    if(!this.camera)return;
    const d=Math.max(8.7,14.0/this.camera.aspect)/this.zoom;
    this.camera.position.set(d*Math.sin(this.yaw)*Math.cos(this.pitch),d*Math.sin(this.pitch),d*Math.cos(this.yaw)*Math.cos(this.pitch));
    this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld();
  }
  changeZoom(factor){this.zoom=THREE.MathUtils.clamp(this.zoom*factor,.64,2.8);this.placeCamera();this.render()}
  rotate(dx,dy){this.yaw-=dx*.008;this.pitch=THREE.MathUtils.clamp(this.pitch+dy*.008,-1.2,1.2);this.placeCamera();this.render()}
  bindCamera(){
    const c=this.renderer.domElement;
    const span=()=>{const [a,b]=[...this.pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
    c.addEventListener('pointerdown',e=>{this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId)});
    c.addEventListener('pointermove',e=>{
      const old=this.pointers.get(e.pointerId);if(!old)return; const before=span();
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.pointers.size===1)this.rotate(e.clientX-old.x,e.clientY-old.y);
      else if(before>2)this.changeZoom(span()/before);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,e=>this.pointers.delete(e.pointerId));
    c.addEventListener('wheel',e=>{e.preventDefault();this.changeZoom(Math.exp(-Math.sign(e.deltaY)*.09))},{passive:false});
    c.addEventListener('dblclick',()=>{this.reset();this.render()});
  }
  clear(){
    const geos=new Set(), mats=new Set(), textures=new Set();
    this.root.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material||[])){mats.add(m);if(m.map)textures.add(m.map)}});
    for(const set of [geos,mats,textures])for(const obj of set)obj.dispose();
    this.spots.clear();this.root.clear();this.labels.replaceChildren();this.tags=[];this.reset();
  }
  kit(){
    const THREE=window.THREE, root=this.root, tags=this.tags, labels=this.labels;
    const ball=new THREE.SphereGeometry(1,24,16), cube=new THREE.BoxGeometry(1,1,1);
    const add=(parent,obj,x=0,y=0,z=0)=>{obj.position.set(x,y,z);(parent||root).add(obj);return obj};
    const material=(color,opacity)=>new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.035,transparent:opacity<1,opacity,depthWrite:opacity>=.95,side:THREE.DoubleSide});
    const group=parent=>add(parent,new THREE.Group());
    const sphere=(p,x,y,z,rx,ry,rz,c,o=1)=>{const obj=add(p,new THREE.Mesh(ball,material(c,o)),x,y,z);obj.scale.set(rx,ry,rz);return obj};
    const box=(p,x,y,z,w,h,d,c,o=1)=>{const obj=add(p,new THREE.Mesh(cube,material(c,o)),x,y,z);obj.scale.set(w,h,d);return obj};
    const curve=pts=>new THREE.CatmullRomCurve3(pts.map(v=>v.isVector3?v:new THREE.Vector3(...v)));
    const tube=(p,pts,r,c,o=1)=>add(p,new THREE.Mesh(new THREE.TubeGeometry(curve(pts),Math.max(8,pts.length*4),r,8,false),material(c,o)));
    const ring=(p,x,y,z,major,minor,c)=>add(p,new THREE.Mesh(new THREE.TorusGeometry(major,minor,10,40),material(c,1)),x,y,z);
    const tag=(p,str,x,y,z)=>{
      const anchor=add(p,new THREE.Object3D(),x,y,z), el=document.createElement('span');el.className='model-label';el.textContent=str;labels.append(el);tags.push({anchor,el});return anchor;
    };
    const flow=(p,pts,count,r,c)=>{
      const path=curve(pts),parent=group(p),mat=material(c,1);mat.emissive.set(c);mat.emissiveIntensity=.34;
      const dots=Array.from({length:count},()=>{const dot=add(parent,new THREE.Mesh(ball,mat));dot.scale.setScalar(r);return dot});
      return {path,dots,group:parent};
    };
    const setFlow=(flow,time,amount=1)=>flow.dots.forEach((dot,i)=>{dot.visible=i<Math.ceil(flow.dots.length*amount);const u=THREE.MathUtils.euclideanModulo(time+i/flow.dots.length,1);flow.path.getPointAt(u,dot.position)});
    return {THREE,group,sphere,box,ring,tube,tag,flow,setFlow,spot:this.spots.add.bind(this.spots)};
  }
  render(){
    this.renderer.render(this.scene,this.camera);
    this.spots.project(this.camera);
    if(!this.labelsOn)return;
    const w=this.holder.clientWidth,h=this.holder.clientHeight;
    const used=this.spots.entries.filter(e=>!e.button.hidden).map(e=>({x:e.x-7,y:e.y-7,w:14,h:14}));
    for(const {anchor,el} of this.tags){
      let obj=anchor;while(obj&&obj.visible)obj=obj.parent;
      if(obj){el.hidden=true;continue}
      anchor.getWorldPosition(this.point).project(this.camera);
      if(this.point.z<0||this.point.z>1||Math.abs(this.point.x)>1.03||Math.abs(this.point.y)>.99){el.hidden=true;continue}
      el.hidden=false;
      const width=el.offsetWidth||72,height=el.offsetHeight||20;
      let x=Math.max(4,Math.min(w-width-4,(this.point.x+1)*w/2-width/2)),y=Math.max(5,Math.min(h-height-5,(1-this.point.y)*h/2-height/2));
      for(let j=0;j<5 && used.some(q=>x<q.x+q.w+2&&x+width>q.x-2&&y<q.y+q.h+2&&y+height>q.y-2);j++)y+=height+3;
      if(y>h-height-3){el.hidden=true;continue}
      el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';used.push({x,y,w:width,h:height});
    }
  }
}
