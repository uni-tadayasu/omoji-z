// The dial artwork is generated once per race. The needle, arc and digits
// are driven by the same engine speed as the audio oscillators.
const start=144,sweep=252,total=9000
const point=(deg,r)=>{
 const a=deg*Math.PI/180
 return [(120+Math.cos(a)*r).toFixed(2),(114+Math.sin(a)*r).toFixed(2)].join(' ')
}
const arc=(a,b,r)=>'M'+point(a,r)+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+point(b,r)
export function cockpit(){
 let ticks=''
 for(let i=0;i<=45;i++){
   const major=i%5===0,deg=start+sweep*i/45,hot=i>=37
   ticks+=`<path d="M${point(deg,98)} L${point(deg,major?87:92)}" stroke="${hot?'#ff685c':'#eef5ff'}" stroke-width="${major?2.8:1.25}"/>`
   if(major){
     const [x,y]=point(deg,75).split(' ')
     ticks+=`<text x="${x}" y="${y}" fill="${hot?'#ff776d':'#fff'}">${i/5}</text>`
   }
 }
 return `<div class="bottomHud">
  <div class="tach">
   <svg class="dial" viewBox="0 0 240 212" aria-hidden="true">
    <defs>
     <radialGradient id="dialBg"><stop stop-color="#1d2a39" stop-opacity=".78"/><stop offset=".87" stop-color="#070d17" stop-opacity=".87"/><stop offset="1" stop-color="#070c15" stop-opacity=".12"/></radialGradient>
    </defs>
    <path d="${arc(start-2,start+sweep+2,113)} L181 196 Q120 212 59 196Z" fill="url(#dialBg)"/>
    <g fill="none" stroke-width="6">
     <path d="${arc(start,start+sweep,105)}" stroke="#657387" opacity=".72"/>
     <path d="${arc(start+sweep*7.35/9,start+sweep,105)}" stroke="#f23e36"/>
     <path id="sweep" d="${arc(start,start+sweep,105)}" stroke="#ffcd0b" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    </g>
    <g text-anchor="middle" dominant-baseline="central" class="numerals">${ticks}</g>
    <path id="needle" d="M234 114 205 109 199 114 205 119Z" fill="white" stroke="#090e15" stroke-width="1.5"/>
   </svg>
   <div class="revText"><span id="rpm">850</span> RPM</div>
   <div class="velocity"><em id="kmh">0</em><i>km/h</i></div>
   <button data-act="transmission" class="transmission" title="AT / MT 切替（M）" aria-label="AT・MT切り替え"><span id="mode">AT</span><strong id="gear">1</strong><span id="shiftCue"></span></button>
  </div>
  <div class="tank"><small>BOOST</small><span class="meter"><i></i></span></div>
 </div>`
}

export function mountDial(root){
 const find=sel=>root.querySelector(sel)
 const gear=find('#gear'),rpm=find('#rpm'),swing=find('#sweep'),needle=find('#needle')
 const mode=find('#mode'),kmh=find('#kmh'),tank=find('.tank i'),cue=find('#shiftCue')
 const put=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
 return race=>{
   const revs=Math.round(race.rpm/10)*10
   const fraction=revs/total
   needle.setAttribute('transform','rotate('+(start+sweep*fraction)+' 120 114)')
   swing.setAttribute('stroke-dashoffset',1-fraction)
   put(rpm,revs);put(kmh,Math.round(race.speed*3.6))
   put(mode,race.manual?'MT':'AT');put(gear,race.gear)
   put(cue,race.manual?(race.upCue?'↑':race.downCue?'↓':''):'')
   root.classList.toggle('manual',race.manual)
   root.classList.toggle('rev-high',revs>=7350)
   root.classList.toggle('upshift',race.manual&&race.upCue)
   root.classList.toggle('downshift',race.manual&&race.downCue)
   tank.style.width=race.tank/race.spec.boost*100+'%'
 }
}
