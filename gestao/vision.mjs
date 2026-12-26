import {locate,crop} from './recognition.mjs'
import {normalize,idOf} from './database.mjs?v=store3'
const resource=file=>new URL('./ocr/'+file,import.meta.url).href
let worker
async function ocr(){
 if(!window.Tesseract)await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=resource('tesseract.min.js')
  script.onload=resolve;script.onerror=reject
  document.head.appendChild(script)
 })
 return worker||=(window.Tesseract.createWorker('eng',1,{
  workerPath:resource('worker.min.js'),corePath:resource('tesseract-core-lstm.wasm.js'),langPath:resource(''),workerBlobURL:false
 }).catch(err=>{worker=null;throw err}))
}
async function image(url){
 const i=new Image();i.crossOrigin='anonymous';i.src=url;await i.decode();return i
}
function sample(i,width,height,top=0,portion=1){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 const ctx=c.getContext('2d')
 ctx.drawImage(i,0,i.height*top,i.width,i.height*portion,0,0,width,height)
 return c
}
function fingerprint(i){
 const data=sample(i,14,20).getContext('2d').getImageData(0,0,14,20).data
 const grey=[]
 for(let j=0;j<data.length;j+=4)grey.push((data[j]+data[j+1]*2+data[j+2])/4)
 const mean=grey.reduce((s,v)=>s+v,0)/grey.length
 const scale=Math.max(18,Math.sqrt(grey.reduce((s,v)=>s+(v-mean)**2,0)/grey.length))
 return grey.map(x=>(x-mean)/scale)
}
async function readText(i){
 const w=await ocr()
 await w.setParameters({tessedit_pageseg_mode:'11'})
 const result=[]
 const clipped=(x,y,w,h,inverse=false)=>{
  const area=document.createElement('canvas')
  area.width=950;area.height=Math.round(950*h*1.4/w)
  const ctx=area.getContext('2d')
  ctx.drawImage(i,x*i.width,y*i.height,w*i.width,h*i.height,0,0,area.width,area.height)
  const data=ctx.getImageData(0,0,area.width,area.height),p=data.data
  for(let j=0;j<p.length;j+=4){
   const v=(p[j]+p[j+1]+p[j+2])/3
   p[j]=p[j+1]=p[j+2]=inverse?(v>188?0:255):(v<100?0:255)
  }
  ctx.putImageData(data,0,0);return area
 }
 for(const [y,h] of [[0,.17],[.84,.16]]){
  const area=sample(i,1150,Math.round(h*1600),y,h)
  const {data}=await w.recognize(area)
  result.push(normalize(data.text))
 }
 await w.setParameters({tessedit_pageseg_mode:'7'})
 for(const [x,y,width,h,invert] of [[.14,.032,.6,.066,false],[.14,.032,.6,.066,true],[.04,.918,.36,.05,false],[.04,.918,.36,.05,true],[.78,.918,.185,.05,false]]){
  const {data}=await w.recognize(clipped(x,y,width,h,invert))
  result[y<.5?0:1]+=' '+normalize(data.text)
 }
 return result
}
const clean=n=>n.replace(/^0+(?=\d)/,'')
export async function identify(url,d,products,progress,subset){
 const i=typeof url==='string'?await image(url):url,v=fingerprint(i),scores=new Map()
 const matches=await locate(i,subset,progress).catch(()=>[])
 if(progress(null)===false)return []
 const best=matches[0],gap=best?best.score-(matches[1]?.score||0):0
 if(best?.score>=.73&&gap>.075&&d.cards.has(best.id)){
  return matches.filter(x=>d.cards.has(x.id)&&x.score>=best.score-.11).map(x=>({c:d.cards.get(x.id),score:100*x.score,visual:true}))
 }
 for(const entry of matches)if(entry.score>.66&&d.cards.has(entry.id)){
  scores.set(entry.id,{c:d.cards.get(entry.id),score:Math.min(53,30+(entry.score-.66)*140),visual:true})
 }
 const distance=async src=>{
  try{
   const other=fingerprint(await image(src))
   return other.reduce((s,x,k)=>s+Math.abs(x-v[k]),0)/other.length
  }catch{return 2}
 }
 const candidates=products.filter(p=>p.image&&d.cards.has(idOf(p))&&(!subset||subset===d.cards.get(idOf(p)).set.id))
 const loaded=new Map()
 for(let j=0;j<candidates.length;j+=8){
  await Promise.all(candidates.slice(j,j+8).map(async p=>{
   const diff=await Promise.race([distance(p.image),new Promise(r=>setTimeout(()=>r(2),2500))]),id=idOf(p)
   if(diff<(loaded.get(id)??2))loaded.set(id,diff)
  }))
 }
 const order=()=>[...scores.values()].sort((a,b)=>b.score-a.score).slice(0,5)
 for(const [id,diff] of loaded)if(diff<.81)scores.set(id,{c:d.cards.get(id),score:Math.max(1,95-115*diff),diff})
 if(order()[0]?.diff<.1)return order().filter(x=>x.diff<.5)
 progress('Lendo o nome e a numeração…')
 let name='',bottom=''
 try{
  ;[name,bottom]=await readText(i)
  if(best?.frame&&best.score>.65&&gap>.04&&progress(null)!==false){
   const extra=await readText(crop(i,best.frame))
   name+=' '+extra[0];bottom+=' '+extra[1]
  }
 }catch{progress('Leitura de texto indisponível. Comparando artes…')}
 name=name.split('\n').filter(line=>!(/evolv|from |put |evolui/.test(line))).join(' ')
 const pairs=[...bottom.matchAll(/([a-z]{0,5}\d{1,4})\s*[/|]\s*[a-z]{0,4}(\d{1,4})/g)]
 const tokens=new Set(bottom.match(/[a-z]{0,5}\d{1,4}/g)?.map(clean))
 const sources=subset?d.sets.get(subset).cards:d.all
 const words=name.match(/[a-z]{5,}/g)||[]
 const close=(a,b)=>{
  if(Math.abs(a.length-b.length)>1)return false
  if(a.length>b.length)return close(b,a)
  let misses=0
  for(let i=0;i<a.length;i++)if(a[i]!==b[i+(a.length===b.length?0:misses)]){
   if(++misses>1)return false
   if(a.length<b.length)i--
  }
  return true
 }
 const fuzzy=new Map()
 function approx(key){
  if(!fuzzy.has(key))fuzzy.set(key,key.split(/\s/).some(part=>part.length>=5&&words.some(w=>close(part,w)||close(part,w.slice(1)))))
  return fuzzy.get(key)
 }
 for(const c of sources){
  const no=clean(c.no.toLowerCase())
  const pair=pairs.some(m=>clean(m[1])===no&&+m[2]===c.set.total)
  let rating=pair?83:tokens.has(no)?no.length>3?59:14:0
  if(name){
   const title=[c.names.pt,c.names.en,c.name].filter(Boolean)
   let best=0
   for(const n of title){
    const key=normalize(n)
    const species=key.replace(/ (?:ex|vmax|v|gx|vstar)$/,'')
    if(species!==key&&name.includes(species)){
     const postfix=name.split(species).pop().slice(0,5)
     const badge=/vmax$/.test(key)?/vax|vmax|dynamax/.test(name):/ex$/.test(key)?/[=(%]|ex/.test(postfix):/v/.test(postfix)
     best=Math.max(best,badge?91:55)
    }
    if(key.length>=3&&name.includes(key))best=Math.max(best,60+Math.min(12,key.length))
    else if(approx(key))best=Math.max(best,35)
    else if(key.split(/\s/).some(word=>word.length>4&&!['mega','trainer','energia','energy'].includes(word)&&name.includes(word)))best=Math.max(best,39)
   }
   if(best&&c.set.id==='base1'&&/hp| lv/.test(name+bottom))best+=5
   if(best&&c.set.total&&bottom.includes(String(c.set.total))&&c.set.total>50)best+=8
   rating+=best
  }
  const old=scores.get(c.id)
  if(old||rating>=30||subset)scores.set(c.id,{c,score:(old?.score||0)+rating,diff:old?.diff})
 }
 progress('Conferindo as ilustrações…')
 const list=[...scores.values()].sort((a,b)=>b.score-a.score).slice(0,subset?Infinity:21)
 const fingerprints=await window.caches?.open('mx-arts-1').catch(()=>null)
 let exact=false
 for(let j=0;j<list.length&&!exact;j+=6){
 if(progress(null)===false)return []
 if(subset)progress('Comparando com a coleção · '+Math.min(j+6,list.length)+' / '+list.length)
 await Promise.all(list.slice(j,j+6).map(async entry=>{
  const c=entry.c,src=c.images.en||c.images.pt||Object.values(c.images)[0]
  if(!src)return
  async function compare(){
   const cached=await fingerprints?.match(src)
   let other
   if(cached)other=new Float32Array(await cached.arrayBuffer())
   else{
    other=new Float32Array(fingerprint(await image(src)))
    fingerprints?.put(src,new Response(other)).catch(()=>{})
   }
   return other.reduce((s,x,k)=>s+Math.abs(x-v[k]),0)/other.length
  }
  const diff=await Promise.race([compare().catch(()=>2),new Promise(r=>setTimeout(()=>r(2),4200))])
  if(diff<.09)exact=true
  if(diff<.55&&c.images.pt&&src!==c.images.pt){const pt=await Promise.race([distance(c.images.pt),new Promise(r=>setTimeout(()=>r(2),2700))]);if(pt<.08){exact=true;entry.score+=155}}
  entry.diff=Math.min(entry.diff??2,diff)
  entry.score+=Math.max(0,1-diff)*130+(diff<.1?170:0)
 }))
 }
 return order().filter(x=>x.score>25)
}
