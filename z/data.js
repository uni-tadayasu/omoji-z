// OMOJI Z · All distances in metres. The same centreline drives simulation, scenery and maps.
export const paints=['#e1e6ea','#cc2331','#125bd0','#30363e']
export const paintNames=['パールホワイト','クリムゾン','コバルトブルー','グラファイト']
export const families=[
  ['カザハヤ','KAZAHAYA','日本','スポーツクーペ',238,8.7,8.2],
  ['ヒバリ','HIBARI','日本','コンパクト',207,9.1,8.9],
  ['アラシオ','ARASHIO','日本','ラリーセダン',232,9.4,8.6],
  ['ハクヨウ','HAKUYO','日本','グランドツアラー',249,8.1,7.8],
  ['キリサメ','KIRISAME','日本','ファストバック',218,8.4,7.7],
  ['サザナギ','SAZANAGI','日本','スポーツワゴン',227,8.2,8.4],
  ['セキレイ','SEKIREI','日本','ロードスター',214,8.6,9.6],
  ['エンシン','ENSHIN','日本','トラッククーペ',260,9.4,8.9],
  ['セラヴィオ','SERAVIO','イタリア','スーパーカー',283,9.5,8.7],
  ['ヴァルガン','VALGUN','アメリカ','マッスルカー',261,10.2,7.2],
  ['アイゼル','EISEL','ドイツ','スポーツセダン',246,8.8,8.2],
  ['ラングレア','LANGREA','イギリス','グランドツアラー',272,8.4,8.1],
  ['リヴェール','RIVELLE','フランス','ホットハッチ',220,9.3,9.2],
  ['ストラヴィス','STRAVIS','アメリカ','ミッドシップ',273,9.4,8.8],
  ['ノルディカ','NORDICA','スウェーデン','シューティングブレーク',240,8.8,7.9],
  ['オルゼノ','ORZENO','イタリア','ハイパーカー',301,10.5,9.1]
]
const trims=['R','S','RS','XR','GTS','TX','Aero','GT','RR','Veloce','S-R','GTX','Proto','Z-R','Spec X','Zero']
export function rand(seed){
  let n=seed|0
  return ()=>{n=Math.imul(1664525,n)+1013904223|0;return (n>>>0)/4294967296}
}
export const cars=Array.from({length:256},(_,id)=>{
  const f=id>>4,v=id%16, [label,code,origin,body,top,acc,grip]=families[f], r=rand(id*110351+77)
  let power=top+Math.round(v*1.65+r()*7)-2
  return {id,name:label+' '+trims[v],code:code+' '+trims[v],origin,body,top:power,
    sports:[0,2,3,6,7,8,9,10,11,12,13,15].includes(f),acc:acc+r()*.64+v*.072,grip:grip+r()*.45+v*.033,
    price:id===0?0:1000*Math.round(7+(power-200)**1.35*.24+v*1.8),grade:power>=290?'S':power>=260?'A':power>=235?'B':'C'}
})
export const special={id:256,name:'黒曜 Z',code:'KOKUYO Z',origin:'運営専用',body:'グランドサルーン',top:358,acc:12,grip:10.4,grade:'Z'}
export const carAt=i=>+i===256?special:cars[i]
export const regions=['霧峰峠','星環都市','汐見海岸','白嶺高原','花野丘陵','暁埠頭','赤砂渓谷','月影樹海','天霧峠','水鏡都心','碧波岬','銀雪連峰','茜野台地','南雲工業区','夕凪砂丘','常葉の森']
const types=['pass','city','coast','alpine','country','industrial','desert','forest']
const sections=['','南ルート','北ルート','東ルート','西ルート','折り返し','外周','最終区間']
export const times={dusk:'夕暮れ',day:'昼',night:'夜',dawn:'早朝'}
export const courses=Array.from({length:192},(_,id)=>{
  const bonus=id>=128,idx=id%128,area=idx%16,v=idx>>4,r=rand(id*58337+314)
  const name=regions[area]+(bonus?'・'+['黄昏','蒼天','宵闇','朝霧'][v]:v?'・'+sections[v]:'')
  const length=id===0?3200:Math.round((bonus?1800:2480)+r()*(bonus?1300:2020)+v*157)
  const time=['dusk','night','day','dawn'][(area+v*3+Math.floor(area/4))%4]
  return {id,bonus,num:idx+1,name,area,length,type:types[area%8],time:bonus?['dusk','day','night','dawn'][v]:time,
    wet:id===0||(area%8!==6&&r()>.68),level:1+Math.min(4,Math.floor((idx+(bonus?13:0))/(bonus?16:26)))}
})
export function createRoad(c){
  const random=rand(8712+c.id*23747),step=2,n=Math.ceil((c.length+640)/step)
  const x=new Float64Array(n),z=new Float64Array(n),y=new Float64Array(n),yaw=new Float64Array(n),slope=new Float64Array(n)
  const amp=[1,.6,.78,1,.7,.65,.88,.93][c.area%8], phases=Array.from({length:5},()=>random()*6.283)
  const freqs=[.0065,.013,.024,.009,.017].map(f=>f*(.77+.51*random())*(.86+c.level*.055))
  const knots=[{s:0,a:0}]
  let last=0
  while(last<c.length+900){
    last+=110+random()*192
    knots.push({s:last,a:(random()*2-1)*1.13})
  }
  let seg=0
  for(let i=1;i<n;i++){
    const s=i*step,t=Math.min(1,Math.max(0,(s-70)/110)),blend=t*t*(3-2*t)
    const wave=j=>Math.sin(phases[j]+freqs[j]*s)
    while(knots[seg+1].s<s)seg++
    const left=knots[seg],right=knots[seg+1],k=(s-left.s)/(right.s-left.s)
    const bend=left.a+(right.a-left.a)*k*k*(3-2*k)
    yaw[i]=blend*amp*(.56*bend+.32*wave(0)+.27*wave(1)+.15*wave(2))
    slope[i]=amp*blend*(.049*wave(3)+.026*wave(4))
    const a=(yaw[i]+yaw[i-1])*.5
    x[i]=x[i-1]+step*Math.sin(a);z[i]=z[i-1]-step*Math.cos(a)
    y[i]=y[i-1]+step*(slope[i]+slope[i-1])*.5
  }
  return s=>{
    if(s<=0)return {x:0,y:0,z:-s,slope:0,yaw:0,curve:0}
    const i=Math.min(n-2,Math.floor(s/step)), t=s/step-i, lerp=a=>a[i]+t*(a[i+1]-a[i])
    return {x:lerp(x),y:lerp(y),z:lerp(z),yaw:lerp(yaw),slope:lerp(slope),curve:(yaw[i+1]-yaw[i])/step}
  }
}
export function courseMap(c,detail=120){
  const at=createRoad(c),points=Array.from({length:detail+1},(_,i)=>at(i/detail*c.length))
  const xx=points.map(p=>-p.z),yy=points.map(p=>p.x),xmin=Math.min(...xx),ymin=Math.min(...yy)
  const dx=Math.max(...xx)-xmin,dy=Math.max(...yy)-ymin
  return points.map((_,i)=>[+(7+146*(xx[i]-xmin)/dx).toFixed(2),+(8+58*(yy[i]-ymin)/Math.max(1,dy)).toFixed(2)])
}
export const upgrades=[
 ['エンジン','ピストン','カムシャフト','吸排気系','ターボ','インタークーラー','燃料噴射','制御コンピュータ'],
 ['駆動系','クラッチ','ギア比','フライホイール','軽量化','デフ','ドライブシャフト','発進制御'],
 ['タイヤ','サスペンション','スタビライザー','ステアリング','ダンパー','ボディ剛性','ブレーキ','空力パーツ'],
 ['ブーストタンク','噴射ノズル','圧力制御','冷却系','回生ユニット','蓄圧装置','点火時期','流量調整']
].flat()
export const attributes=['最高速度','加速力','グリップ','ブースト']
export const fresh=()=>({star:0,lv:Array(32).fill(0),color:0})
export const cost=(t,i)=>Math.round((35+10*t.lv[i])*(1+t.star*.2))
export function tune(t,i,state){
  const price=cost(t,i)
  if(t.lv[i]>=16||state.z<price)return false
  state.z-=price;t.lv[i]++;return true
}
export function ascend(t){
  if(t.star>=5||!t.lv.every(l=>l===16))return false
  t.star++
  // At five stars the final build stays at its cap.
  if(t.star<5)t.lv.fill(0)
  return true
}
export function stats(car,t=fresh()){
  const level=i=>Math.min(5,t.star+t.lv[i]/16)
  const p=attributes.map((_,i)=>Math.min(5,t.star+t.lv.slice(i*8,i*8+8).reduce((a,b)=>a+b,0)/128))
  return {top:car.top+17*p[0],acc:car.acc+1.22*p[1],grip:car.grip+.83*p[2],boost:4.8+1.05*p[3],
    launch:(level(8)+level(15))*.13,agility:(level(19)+level(20))*.115,brakes:level(22)*1.45,
    recharge:(level(28)+level(29))*.011,jet:(level(25)+level(31))*.4,
    drag:(level(4)+level(23))*.006,wetGrip:(level(16)+level(17))*.15}
}
