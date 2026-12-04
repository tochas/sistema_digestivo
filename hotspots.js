/* Projected DOM controls keep the model explorable with touch and keyboard. */
class StructurePoints {
  constructor(holder) {
    this.holder=holder;
    this.layer=document.createElement('div');
    this.layer.className='structure-points';
    this.layer.setAttribute('role','group');
    this.layer.setAttribute('aria-label','Explorar las estructuras del modelo');
    this.card=document.createElement('aside');
    this.card.className='structure-card';
    this.card.hidden=true;
    this.card.id='structure-info';
    this.name=document.createElement('strong');
    this.detail=document.createElement('p');
    const close=document.createElement('button');
    close.textContent='×';
    close.setAttribute('aria-label','Cerrar información');
    close.onclick=()=>this.dismiss(true);
    this.card.append(close,this.name,this.detail);
    holder.append(this.layer,this.card);
    this.entries=[];
    this.point=new THREE.Vector3();
    this.card.onpointerenter=()=>clearTimeout(this.timer);
    this.card.onpointerleave=()=>this.leave();
    document.addEventListener('pointerdown',e=>{
      if(!this.layer.contains(e.target)&&!this.card.contains(e.target))this.dismiss();
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.active)this.dismiss(true)});
  }
  add(parent,name,detail,x=0,y=0,z=0){
    const anchor=new THREE.Object3D();anchor.position.set(x,y,z);parent.add(anchor);
    const button=document.createElement('button');button.type='button';button.className='structure-point';
    button.setAttribute('aria-label',name);button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',this.card.id);
    const entry={anchor,button,name,detail};
    button.onpointerenter=e=>{if(e.pointerType==='mouse'&&!this.pinned)this.show(entry,false)};
    button.onpointerleave=()=>this.leave();
    button.onfocus=()=>{if(button.matches(':focus-visible'))this.show(entry,false)};
    button.onblur=()=>this.leave();
    button.onclick=()=>{if(this.active===entry&&this.pinned)this.dismiss();else this.show(entry,true)};
    this.layer.append(button);this.entries.push(entry);
  }
  show(entry,pinned){
    this.dismiss();this.active=entry;this.pinned=pinned;
    entry.button.setAttribute('aria-expanded','true');
    entry.button.setAttribute('aria-describedby',this.card.id);
    this.name.textContent=entry.name;this.detail.textContent=entry.detail;
    this.card.hidden=false;this.placeCard();
  }
  leave(){clearTimeout(this.timer);if(!this.pinned)this.timer=setTimeout(()=>this.dismiss(),180)}
  dismiss(focus=false){
    clearTimeout(this.timer);
    if(this.active){
      if(focus)this.active.button.focus({preventScroll:true});
      this.active.button.setAttribute('aria-expanded','false');this.active.button.removeAttribute('aria-describedby');
    }
    this.active=null;this.pinned=false;this.card.hidden=true;
  }
  clear(){this.dismiss();this.entries=[];this.layer.replaceChildren()}
  placeCard(){
    const a=this.active;if(!a)return;
    const w=this.holder.clientWidth,h=this.holder.clientHeight;
    const left=a.x+14+this.card.offsetWidth<=w?a.x+14:a.x-this.card.offsetWidth-14;
    const x=Math.max(4,Math.min(w-this.card.offsetWidth-4,left));
    const y=Math.max(4,Math.min(h-this.card.offsetHeight-4,a.y-this.card.offsetHeight/2));
    this.card.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
  }
  project(camera){
    const w=this.holder.clientWidth,h=this.holder.clientHeight;
    for(const e of this.entries){
      let obj=e.anchor;while(obj&&obj.visible)obj=obj.parent;
      e.anchor.getWorldPosition(this.point).project(camera);
      const {x,y,z}=this.point;
      e.button.hidden=!!obj||z<0||z>1||Math.abs(x)>1||Math.abs(y)>1;
      if(e.button.hidden){if(this.active===e)this.dismiss();continue}
      e.x=(x+1)*w/2;e.y=(1-y)*h/2;
      e.button.style.left=e.x+'px';e.button.style.top=e.y+'px';
    }
    this.placeCard();
  }
}
