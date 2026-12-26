const $$=s=>[...document.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const press=(b,all)=>all.forEach(x=>x.setAttribute('aria-pressed',x===b));
function route(){const views=$$('main>section'),v=views.find(s=>'#'+s.id===location.hash)||views[0];
 const swap=()=>{views.forEach(s=>s.hidden=s!==v);$$('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+v.id?'page':'false'));scrollTo({top:0,behavior:'instant'})};
 document.startViewTransition&&!still?document.startViewTransition(swap):swap()}
addEventListener('hashchange',route);route();
const hero=document.querySelector('.hero');
if(!still)hero.onpointermove=e=>{const r=hero.getBoundingClientRect();hero.style.setProperty('--x',e.clientX-r.left+'px');hero.style.setProperty('--y',e.clientY-r.top+'px')};
$$('.cost button').forEach(b=>b.onclick=()=>{press(b,$$('.cost button'));price.textContent=b.dataset.v});
$$('.tech button').forEach(b=>b.onclick=()=>{press(b,$$('.tech button'));$$('.use li').forEach(li=>li.classList.toggle('dim',!li.dataset.t.split(' ').includes(b.dataset.k)))});
const nodes=$$('.flow button');let timers=[];
const light=i=>{nodes.forEach((n,j)=>n.classList.toggle('on',i===j));note.textContent=nodes[i].dataset.t};
const stop=()=>timers.forEach(clearTimeout);
nodes.forEach((n,i)=>n.onclick=()=>{stop();light(i)});
send.onclick=()=>{stop();timers=[0,1,2,3,2,1,0].map((n,i)=>setTimeout(()=>light(n),i*900))};

function build(el){
 const key=el.dataset.model;el.innerHTML='<div class="parts"></div><div class="stage">Loading 3D parts…</div><div class="bar"></div>';
 const [list,stage,bar]=el.children,s=document.createElement('script');
 const fail=()=>stage.textContent='The 3D viewer could not load. Check your connection and that WebGL is enabled, then reload.';
 s.src='assets/'+key+'.js';s.onerror=fail;
 s.onload=()=>{try{
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));
  stage.innerHTML='<div class="info" aria-live="polite"></div>';stage.prepend(r.domElement);const info=stage.lastChild;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,50000),ctl=new THREE.OrbitControls(cam,r.domElement);
  const sun=new THREE.DirectionalLight(0xffffff,.8);sun.position.set(1,2,3);cam.add(sun);scene.add(cam,new THREE.HemisphereLight(0xffffff,0x222428,.6));
  const finishes=[['Real colors',null],['Silver',0xb9c0c7],['Graphite',0x565c63]];let finish=key==='nova'?0:1,current=null,goal=null,dirty=true;
  const meshes=MODELS[key].map(([name,data])=>{const g=new THREE.STLLoader().parse(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
   g.computeBoundingBox();const d=g.boundingBox.getSize(new THREE.Vector3());g.center();g.rotateX(-Math.PI/2);g.computeBoundingSphere();
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({roughness:.45,metalness:.2}));m.name=name;
   m.info=`${name}: ${d.x.toFixed(1)} × ${d.y.toFixed(1)} × ${d.z.toFixed(1)} mm, ${(g.attributes.position.count/3).toLocaleString()} triangles`;
   m.to=new THREE.Vector3();scene.add(m);return m});
  const paint=()=>{meshes.forEach(m=>m.material.color.set(finishes[finish][1]??(/stand/i.test(m.name)?0x8e2038:/head/i.test(m.name)?0x17181a:0xe4e6e8)));dirty=true};
  const cell=Math.max(...meshes.map(m=>m.geometry.boundingSphere.radius))*1.7,cols=Math.ceil(Math.sqrt(meshes.length)),rows=Math.ceil(meshes.length/cols);
  function show(one){current=one;meshes.forEach((m,i)=>{m.visible=!one||m===one;m.to.set(one?0:(i%cols-(cols-1)/2)*cell,one?0:((rows-1)/2-Math.floor(i/cols))*cell,0)});
   const rad=one?one.geometry.boundingSphere.radius:cell*Math.max(cols/Math.max(cam.aspect,.1),rows)/2;
   ctl.target.set(0,0,0);goal=new THREE.Vector3(one?rad*2:0,one?rad*1.5:0,rad*(one?3:3.8));dirty=true;
   info.textContent=one?one.info:meshes.length+' printed parts';press(btns.find(b=>b.mesh===one),btns)}
  const add=(box,text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=()=>fn(b);box.appendChild(b);return b};
  const btns=[null,...meshes].map(m=>{const b=add(list,m?m.name:'All parts',()=>show(m));b.mesh=m;return b});
  add(bar,'Auto-rotate',b=>{ctl.autoRotate=!ctl.autoRotate;b.classList.toggle('on')});
  add(bar,'Wireframe',b=>{meshes.forEach(m=>m.material.wireframe=!m.material.wireframe);b.classList.toggle('on');dirty=true});
  add(bar,'Finish: '+finishes[finish][0],b=>{finish=(finish+1)%3;if(key!=='nova'&&!finish)finish=1;b.textContent='Finish: '+finishes[finish][0];paint()});
  add(bar,'Reset view',()=>show(current));
  add(bar,'Save image',()=>{r.render(scene,cam);const a=document.createElement('a');a.href=r.domElement.toDataURL();a.download=(current?current.name:key)+'.png';a.click()});
  if(el.requestFullscreen)add(bar,'Full screen',()=>document.fullscreenElement?document.exitFullscreen():el.requestFullscreen());
  ctl.addEventListener('change',()=>dirty=true);ctl.addEventListener('start',()=>goal=null);
  let down;r.domElement.onpointerdown=e=>down=[e.clientX,e.clientY];
  r.domElement.onpointerup=e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const b=r.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
   ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);const hit=ray.intersectObjects(meshes.filter(m=>m.visible))[0];if(hit)show(hit.object)};
  new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;r.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();show(current)}).observe(stage);
  paint();
  (function tick(){requestAnimationFrame(tick);if(!stage.offsetParent)return;const k=still?1:.12;
   meshes.forEach(m=>{if(m.position.distanceTo(m.to)>.1){m.position.lerp(m.to,k);dirty=true}});
   if(goal){cam.position.lerp(goal,k);if(cam.position.distanceTo(goal)<.5)goal=null;dirty=true}
   ctl.update();if(dirty){r.render(scene,cam);dirty=false}})();
 }catch(e){console.error(e);fail()}};
 document.body.appendChild(s);
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);build(e.target)}}));
$$('.viewer').forEach(v=>io.observe(v));
