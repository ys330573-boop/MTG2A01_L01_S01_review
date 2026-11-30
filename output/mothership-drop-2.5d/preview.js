/* Fixed world coordinates, depth-aware camera, and transform-only sprite playback. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = {x:0,y:-60,z:1.2}, shake = {x:0,y:0};
  const layers = [], sprites = [], drops = [], puffs = [];
  let timeline, manifest, scrubbing = false, finished = false, reduced = reducedQuery.matches, clock = 0;
  const path = name => `assets/${name}.webp`;
  function node(className, parent, style={}) {const e=document.createElement('div');e.className=className;Object.assign(e.style,style);parent.append(e);return e;}
  function layer(depth) {const e=node('layer',world);layers.push({e,depth});return e;}
  function piece(name,parent,x,y,w,h,extra='') {const e=new Image();e.className=`piece ${extra}`;e.src=path(name);e.alt='';Object.assign(e.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`});parent.append(e);return e;}
  function sprite(name,parent,x,y,w,h,frames,fps,mode='loop') {const e=node('sprite',parent,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`});const img=new Image();img.src=path(name);img.alt='';img.style.width=`${frames*w}px`;e.append(img);const s={e,img,w,frames,fps,mode,frame:-1,offset:0};sprites.push(s);return s;}
  function setFrame(s,f){f=Math.max(0,Math.min(s.frames-1,f));if(f!==s.frame){s.img.style.transform=`translate3d(${-f*s.w}px,0,0)`;s.frame=f;}}
  function tile(name,parent,size,opacity=1){node('tile',parent,{backgroundImage:`url("${path(name)}")`,backgroundSize:`${size}px`,opacity});}
  function resize(){const r=$('viewport').clientWidth/1333;stage.style.transform=`scale(${r})`;}
  new ResizeObserver(resize).observe($('viewport'));
  function render(){
    for(const {e,depth:d} of layers){const s=1+(camera.z-1)*d;e.style.transform=`translate3d(${666.5+shake.x}px,${375+shake.y}px,0) scale(${s}) translate(${-camera.x*d}px,${-camera.y*d}px)`;}
    const t=timeline?.time()||0;
    for(const s of sprites){
      let frame=0;
      if(!reduced){
        if(s.mode==='blink'){const cycle=(clock+s.offset)%3.25;frame=cycle<2.75?0:Math.min(3,Math.floor((cycle-2.75)*8));}
        else if(s.mode==='puff'){frame=Math.floor((t-s.offset)*s.fps);s.e.style.opacity=t>=s.offset&&frame<s.frames?'1':'0';}
        else frame=Math.floor(clock*s.fps)%s.frames;
      }else if(s.mode==='puff')s.e.style.opacity='0';
      setFrame(s,frame);
    }
    if(!scrubbing){$('scrub').value=t;$('time').value=`${t.toFixed(1)} / 8.2 s`;}
    const phases=t<2?'Mothership arrival':t<4?'Tractor beam active':t<5.65?'Racers descending':t<7.6?'Ready to race':'Launch ready';
    $('phase').textContent=phases;
    const count=t>=7.1?'GO!':t>=6.6?'1':t>=6.1?'2':t>=5.6?'3':'';
    $('countdown').textContent=count;
  }
  async function prepare(){
    manifest=window.MOTHERSHIP_ASSETS || await fetch('manifest.json').then(r=>{if(!r.ok)throw Error('Asset manifest unavailable');return r.json();});
    await Promise.all(manifest.assets.map(a=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(Error(`Missing asset: ${a.file}`));i.src=path(a.name);})));
    const stars=layer(.08);tile('l1_stars_far',stars,1500,.85);
    const nebula=layer(.28);
    piece('l2_nebula_purple',nebula,-1400,-650,1600,800);
    piece('l2_nebula_teal',nebula,100,-350,1400,700);
    piece('l2_nebula_magenta',nebula,-650,500,1800,600);
    tile('l2_stars_warm',nebula,1800,.65);
    const planet=layer(.55);piece('l3_planet_blue',planet,420,0,220,220);
    const action=layer(1);
    // The visible top of the moon lands at approximately world y=2020.
    piece('l4_moon_surface',action,-2048,1700,4096,1024);
    for(const x of [-215,215])node('lane',action,{left:`${x}px`,top:'2070px'});
    node('start-line',action);
    const beam=node('group beam',action,{left:'-640px',top:'-100px',width:'1280px',height:'2250px'});
    piece('l4_ship_beam',beam,0,0,1280,2250);
    sprite('sp_beam_shimmer',beam,0,0,1280,2250,4,10);
    const ship=node('group ship',action,{left:'-400px',top:'-270px'});
    piece('l4_ship_belly_glow',ship,0,0,800,240);
    piece('l4_ship_hull',ship,0,0,800,240);
    piece('l4_ship_canopy',ship,0,0,800,240);
    sprite('l4_ship_lights',ship,0,0,800,240,4,8);
    ['dino','alien','dragon'].forEach((creature,i)=>{
      const x=[-430,0,430][i];
      piece('l4_launch_pad',action,x-128,1988,256,80);
      const g=node('group pod',action,{left:`${x-80}px`,top:'1824px',width:'160px',height:'240px'});
      const flame=sprite('sp_flame',g,52,200,56,96,6,12);
      const blink=sprite(`sp_pod_blink_${creature}`,g,0,0,160,240,4,8,'blink');blink.offset=i*.8;
      const puff=sprite('sp_land_puff',action,x-150,1950,300,150,6,18,'puff');puff.offset=5.3+i*.18;
      drops.push({g,flame:flame.e});puffs.push(puff);
    });
    const dust=layer(1.35);tile('l5_dust',dust,1700,.45);
    timeline=gsap.timeline({paused:true,onUpdate:render,onComplete:()=>{finished=true;$('pause').textContent='Play';}});
    timeline.set(camera,{x:0,y:-60,z:1.2},0).set(shake,{x:0,y:0},0)
      .set(ship,{y:-1050},0).set(beam,{opacity:0,scaleY:.75},0).set($('countdown'),{opacity:0,scale:1.8},0)
      .to(camera,{y:-150,duration:1.8,ease:'power2.out'},0)
      .to(ship,{y:0,duration:1.7,ease:'power3.out'},.2)
      .to(shake,{keyframes:[{x:12},{x:-10},{x:7},{x:-3},{x:0}],duration:.45,ease:'none'},1.75)
      .to(beam,{opacity:.85,scaleY:1,duration:.4,ease:'power2.out'},2)
      .to(camera,{x:0,y:900,z:.30,duration:1.4,ease:'power2.inOut'},2.6)
      .to(camera,{x:0,y:1770,z:1,duration:1.5,ease:'power3.inOut'},4)
      .to(beam,{opacity:.16,duration:.6,ease:'power2.out'},5.5);
    drops.forEach(({g,flame},i)=>{
      timeline.set(g,{y:-700,opacity:0},0).set(flame,{opacity:1},0)
        .to(g,{y:0,duration:.8,ease:'bounce.out'},4.5+i*.18)
        .to(g,{opacity:1,duration:.18,ease:'power1.out'},4.5+i*.18)
        .to(flame,{opacity:0,duration:.25},5.3+i*.18);
    });
    for(const t of [5.6,6.1,6.6,7.1])timeline.fromTo($('countdown'),{scale:1.8,opacity:0},{scale:1,opacity:1,duration:.42,ease:'back.out(2)',immediateRender:false},t);
    timeline.to({}, {duration:.68},7.52);
    $('loading').style.display='none';for(const id of ['replay','pause','scrub'])$(id).disabled=false;
    $('reduced').checked=reduced;
    $('scrub').disabled=reduced;
    if(reduced)finalFrame();else timeline.play(0);
    gsap.ticker.add((_,delta)=>{if(!document.hidden&&!timeline.paused()&&!reduced)clock+=Math.min(delta,50)/1000;render();});
    for(const a of manifest.assets){
      const link=document.createElement('a');link.className='asset';link.href=`assets/${a.file}`;link.target='_blank';link.rel='noopener';
      const visual=node('asset-visual',link);const img=new Image();img.src=path(a.name);img.loading='lazy';img.alt=a.label;visual.append(img);
      const info=node('asset-info',link);const name=node('asset-name',info);name.textContent=a.file;const meta=node('asset-meta',info);meta.textContent=`${a.width} × ${a.height} · ${a.frames>1?`${a.frames} frames · ${a.fps} fps`:'RGBA PNG'}`;$('gallery').append(link);
    }
    window.mothership={timeline,camera,seek(t){timeline.pause().seek(t);clock=t;render();},get reduced(){return reduced;}};
    window.dispatchEvent(new Event('mothership-ready'));
  }
  function finalFrame(){timeline.pause().seek(8.2);gsap.set(stage,{opacity:0});gsap.to(stage,{opacity:1,duration:.3,ease:'none'});$('pause').textContent='Play';render();}
  $('replay').onclick=()=>{finished=false;clock=0;if(reduced)finalFrame();else{timeline.restart();$('pause').textContent='Pause';}};
  $('pause').onclick=()=>{if(reduced)return finalFrame();if(finished){finished=false;timeline.restart();}else timeline.paused(!timeline.paused());$('pause').textContent=timeline.paused()?'Play':'Pause';};
  $('scrub').addEventListener('input',()=>{if(reduced)return;finished=false;scrubbing=true;timeline.pause().seek(Number($('scrub').value));clock=timeline.time();$('time').value=`${clock.toFixed(1)} / 8.2 s`;$('pause').textContent='Play';render();scrubbing=false;});
  function setReduced(value){reduced=value;$('reduced').checked=value;$('scrub').disabled=value;if(timeline){if(value)finalFrame();else{timeline.restart();$('pause').textContent='Pause';}}}
  $('reduced').onchange=e=>setReduced(e.target.checked);reducedQuery.addEventListener('change',e=>setReduced(e.matches));
  let resume=false;document.addEventListener('visibilitychange',()=>{if(!timeline)return;if(document.hidden){resume=!timeline.paused();timeline.pause();}else if(resume&&!reduced)timeline.play();});
  prepare().catch(e=>{$('loading').textContent=`Unable to load: ${e.message}. Serve this folder with python -m http.server 8000.`;console.error(e);});
})();
