class SessionsChart extends HTMLElement {
  constructor(){
    super()
    const root=this.attachShadow({mode:'open'})
    root.innerHTML=`<style>
    :host{display:block;container-type:inline-size;--lime:#9ae600;--sky:#2b90ff;--muted:#737373}
    *{box-sizing:border-box}
    section{position:relative;height:365px;border-radius:16px;background:#f7f7f7;color:#0a0a0a;font:500 14px/20px Inter,Arial,sans-serif;padding:16px;letter-spacing:0}
    header,footer,.value,button{display:flex;align-items:center;gap:8px}
    header{align-items:flex-start;justify-content:space-between}
    .caption,.label{color:var(--muted)}
    .value{font-size:24px;line-height:30px;margin-top:4px;letter-spacing:0}
    em{font:500 14px/24px Inter,Arial,sans-serif;color:#426712;background:#d9f99d;padding:0 6px;border-radius:6px}
    button{color:inherit;cursor:pointer;border:0;font:inherit;letter-spacing:inherit;background:white;border-radius:10px;padding:6px 8px;white-space:nowrap}
    button:focus-visible{outline:2px solid #1665bc;outline-offset:1px}
    .picker,aside{border:1px solid #eaeaea;box-shadow:0 1px 2px #0000000d,0 2px 5px #00000004}
    .picker{height:32px;min-width:122px;justify-content:space-between;gap:6px}
    button svg{color:#737373;width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
    .picker[aria-expanded=true] svg:last-child{transform:rotate(180deg)}
    aside{background:white;position:absolute;z-index:2;right:16px;top:52px;width:188px;border-radius:16px;padding:8px}
    aside button{width:100%;justify-content:space-between;height:32px}
    aside button+button{margin-top:4px}
    aside button:hover,aside button[aria-pressed=true]{background:#f7f7f7}
    .plot{position:absolute;top:92px;left:60px;right:56px;height:198px}
    .plot>svg,.hits{position:absolute;inset:0;overflow:visible;width:100%;height:100%}
    .hits{display:flex}
    .hits button{-webkit-tap-highlight-color:transparent;background:none;flex:1;padding:0;min-width:0;border-radius:5px}
    .axis{fill:#a3a3a3;font-size:12px}
    .month{font-size:13px}
    footer{position:absolute;bottom:8px;left:8px;right:8px}
    footer>div{flex:1;min-width:0;background:white;border-radius:11px;padding:8px 10px;height:57px}
    .label{display:flex;align-items:center;gap:6px;font-weight:440;margin-bottom:1px}
    .label:before{content:'';width:12px;height:12px;border-radius:4px;background:var(--lime);flex:none}
    footer>div+div .label:before{background:var(--sky)}
    @container(max-width:480px){section{font-size:12px;padding:14px 10px}.plot{left:44px;right:34px}.month{font-size:11px}.axis{font-size:10px}.picker{min-width:0;gap:4px;padding:5px}aside{right:10px}.label{font-size:11px;gap:4px}footer>div{padding:8px 6px}.label:before{width:9px;height:9px}.value{font-size:21px}}
    @container(max-width:350px){.label{font-size:10px}.picker svg:first-child{display:none}.caption{font-size:11px}}
    </style>
    <section aria-label="Sessions and conversion">
      <header><div><div class="caption"></div><div class="value"><span></span><em></em></div></div>
      <button class="picker" aria-expanded="false" aria-controls="ranges"><svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="1"/><path d="M5 1.5v3M11 1.5v3M2 7h12"/></svg><span></span><svg viewBox="0 0 16 16"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg></button></header>
      <aside id="ranges" hidden></aside>
      <div class="plot"><svg aria-hidden="true"></svg><div class="hits"></div></div>
      <footer><div><div class="label">Sessions · total</div><span></span></div><div><div class="label"></div><span></span></div></footer>
    </section>`
    this.el=q=>root.querySelector(q)
    const picker=this.el('.picker'), menu=this.el('aside')
    this.toggle=open=>{
      menu.hidden=!open
      picker.setAttribute('aria-expanded',String(open))
      if(open)this.highlight(-1)
    }
    picker.onclick=()=>this.toggle(menu.hidden)
    this.outside=e=>{if(!e.composedPath().includes(this)){this.toggle(false);this.highlight(-1)}}
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'){this.toggle(false);this.highlight(-1);picker.focus()}
      if(e.key==='ArrowDown'&&e.target===picker){e.preventDefault();this.toggle(true);menu.querySelector('[aria-pressed=true]').focus()}
      if(e.target.parentNode===menu&&['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault()
        const delta=e.key==='ArrowDown'?1:-1
        menu.children[([...menu.children].indexOf(e.target)+delta+menu.children.length)%menu.children.length].focus()
      }
    })
    this.el('section').addEventListener('pointerdown', e=>{
      if(!e.target.closest('.hits,aside,.picker')){this.highlight(-1);this.toggle(false)}
    })
    this.el('.hits').onpointerleave=e=>{if(e.pointerType==='mouse')this.highlight(-1)}
    this.observer=new ResizeObserver(()=>this.draw())
  }
  connectedCallback(){
    this.observer.observe(this.el('.plot'))
    for(const event of ['pointerdown','focusin'])document.addEventListener(event,this.outside)
  }
  disconnectedCallback(){
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    for(const event of ['pointerdown','focusin'])document.removeEventListener(event,this.outside)
  }
  set periods(data){
    this.data=data
    this.choose(0)
  }
  choose(index){
    const range=this.range=this.data[index], menu=this.el('aside')
    this.el('.picker span').textContent=range.label
    menu.replaceChildren(...this.data.map(({label},i)=>{
      const btn=document.createElement('button')
      btn.textContent=label
      btn.setAttribute('aria-pressed',String(i===index))
      if(i===index)btn.insertAdjacentHTML('beforeend','<svg viewBox="0 0 16 16"><path d="m3.5 8 3 3 6-6"/></svg>')
      btn.onclick=()=>{this.choose(i);this.el('.picker').focus()}
      return btn
    }))
    this.toggle(false)
    const hits=this.el('.hits')
    hits.replaceChildren(...range.rows.map(({label,value,rate},i)=>{
      const btn=document.createElement('button')
      btn.setAttribute('aria-label',label+', '+value+' sessions, '+rate+'% conversion')
      btn.onpointerenter=e=>{if(e.pointerType==='mouse'&&menu.hidden)this.highlight(i)}
      btn.onfocus=()=>{if(btn.matches(':focus-visible'))this.highlight(i)}
      btn.onblur=()=>{if(this.active===i)this.highlight(-1)}
      btn.onclick=()=>{this.toggle(false);this.highlight(i)}
      btn.onkeydown=e=>{
        if(['ArrowRight','ArrowLeft'].includes(e.key)){
          e.preventDefault()
          hits.children[(i+(e.key==='ArrowRight'?1:-1)+range.rows.length)%range.rows.length].focus()
        }
      }
      return btn
    }))
    this.highlight(-1)
  }
  highlight(index){
    const {rows,growth}=this.range, item=rows[index]
    this.active=index
    const total=item?item.value:rows.reduce((a,b)=>a+b.value,0)
    const rate=item?item.rate:rows.reduce((a,b)=>a+b.rate,0)/rows.length
    this.animateNumbers(total,rate,item?.label ?? 'Sessions')
    this.el('em').hidden=!!item||growth==null
    this.el('em').textContent=(growth>0?'+':'')+growth+'%'
    this.el('footer div+div .label').textContent='Conversion · '+(item?'this month':'average')
    this.draw()
  }
  animateNumbers(total,rate,label){
    cancelAnimationFrame(this.frame)
    const from=this.visibleNumbers
    const paint=(count,percent)=>{
      this.visibleNumbers={count,percent}
      const value=Math.round(count).toLocaleString('en-US')
      const pct=percent.toFixed(1)+'%'
      this.el('.caption').textContent=label+' · Conversion '+pct
      this.el('.value span').textContent=this.el('footer span').textContent=value
      this.el('footer div+div span').textContent=pct
    }
    if(!from || !this.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches ||
       (from.count===total && from.percent===rate)){
      paint(total,rate)
      return
    }
    const start=performance.now()
    const tick=now=>{
      const t=Math.max(0,(now-start)/260)
      if(t>=1){paint(total,rate);return}
      const progress=1-(1-t)**2
      paint(from.count+(total-from.count)*progress,from.percent+(rate-from.percent)*progress)
      this.frame=requestAnimationFrame(tick)
    }
    paint(from.count,from.percent)
    this.frame=requestAnimationFrame(tick)
  }
  draw(){
    if(!this.range)return
    const {rows}=this.range,w=this.el('.plot').getBoundingClientRect().width
    const step=w/rows.length,bar=Math.min(21,step*.55)
    const max=Math.max(10500,...rows.map(d=>Math.ceil(d.value/1500)*1500))
    const top=Math.max(6,...rows.map(d=>Math.ceil(d.rate/3)*3))
    const point=rows.map((d,i)=>[(i+.5)*step,162-d.rate*162/top])
    let grid='',bars='',marks='',line='M'+point[0].join(' ')
    for(let j=0;j<=3;j++){
      const y=j*54, v=max*(3-j)/3000
      grid+='<path stroke="#e9e9e9" stroke-dasharray="4 4" d="M0 '+y+'H'+w+'"/><g class="axis"><text x="-8" y="'+(y+(j?4:9))+'" text-anchor="end">'+(v?v+'K':0)+'</text><text x="'+(w+8)+'" y="'+(y+(j?4:9))+'">'+top*(3-j)/3+'%</text></g>'
    }
    rows.forEach(({value},i)=>{
      const [x,y]=point[i],height=value*162/max,selected=i===this.active
      const color=this.active<0?'var(--lime)':selected?'#80cc00':'#d9f3ac'
      bars+='<rect x="'+(x-bar/2)+'" y="'+(162-height)+'" width="'+bar+'" height="'+height+'" rx="'+Math.min(8,bar/2)+'" fill="'+color+'"/><text class="axis month" text-anchor="middle" x="'+x+'" y="189"></text>'
      if(i){
        const [px,py]=point[i-1],d=step/3
        const slope=k=>{
          if(k===0 || k===point.length-1)return (y-py)*.8
          const a=point[k][1]-point[k-1][1],b=point[k+1][1]-point[k][1]
          return a*b>0 ? 2*a*b/(a+b) : 0
        }
        line+=' C'+(px+d)+' '+(py+slope(i-1)/3)+' '+(x-d)+' '+(y-slope(i)/3)+' '+x+' '+y
      }
      marks+='<circle cx="'+x+'" cy="'+y+'" r="'+(selected?5:3)+'" stroke-width="'+(selected?3:2)+'" stroke="white" fill="var(--sky)"/>'
    })
    const svg=this.el('.plot svg')
    svg.innerHTML=grid+bars+'<path d="'+line+'" fill="none" stroke="white" stroke-width="4"/><path d="'+line+'" fill="none" stroke="var(--sky)" stroke-width="2"/>'+marks
    svg.querySelectorAll('.month').forEach((el,i)=>el.textContent=step<23?rows[i].label.slice(0,1):rows[i].label)
  }
}
customElements.define('sessions-chart',SessionsChart)
