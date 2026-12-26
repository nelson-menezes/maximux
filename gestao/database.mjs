export const languages={pt:'Português',en:'Inglês',ja:'Japonês','zh-tw':'Chinês tradicional','zh-cn':'Chinês simplificado',ko:'Coreano',es:'Espanhol',fr:'Francês',it:'Italiano',de:'Alemão'}
export const normalize=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'\-]/g,'')
const asset='https://assets.tcgdex.net/'
export const base='https://api.tcgdex.net/v2/'
export const numberOf=c=>c.no+(c.set.total&&/^\d+$/.test(c.no)?'/'+String(c.set.total).padStart(Math.min(3,c.no.length),'0'):'')
export const shopIds={1112:'me05-114',1110:'me02.5-226',1108:'me03-120',1106:'swshp-SWSH183',1104:'swshp-SWSH180',1102:'swshp-SWSH179',1100:'swshp-SWSH184',1098:'me02.5-293',1093:'me02.5-291',1091:'me02.5-269',1089:'g1-RC28',1087:'smp-SM201',1085:'smp-SM191',1081:'cel25cc-CC015',1079:'sv03.5-205',1077:'swsh1-200',1075:'me02.5-273',1071:'me02.5-279',1052:'me01-184',1050:'swsh12.5gg-GG36',1048:'swsh12.5gg-GG40',1046:'me02.5-282',1044:'sv10-193',1042:'sv05-206',1040:'me02.5-274',1036:'sv10-229',1034:'me05-120',1032:'me05-116',1028:'me02.5-281',1025:'swsh8-271',1023:'me02.5-284',1021:'me02.5-276'}
export const idOf=p=>p.dex||shopIds[p.id]
export function compact(sets,cards){
 if(!Array.isArray(sets)||!Array.isArray(cards)||!sets.length||!cards.length)throw Error('Catálogo incompleto')
 const validate=v=>{if(typeof v!=='string'||!v||v.length>250)throw Error('Cadastro inválido');return v}
 return {sets:sets.map(x=>[validate(x.id),validate(x.name),Number(x.cardCount?.official)||0,x.logo?.includes('/tcgp/')||x.symbol?.includes('/tcgp/')||false]),
 cards:cards.map(x=>[validate(x.id),validate(x.localId),validate(x.name),x.image?.startsWith(asset)?x.image.slice(asset.length):''])}
}
function build(parts){
 const cards=new Map(),sets=new Map()
 for(const lang of Object.keys(languages)){
  const region=['ja','ko','zh-tw','zh-cn'].includes(lang)?lang+':':''
  const part=parts[lang]
  for(const [code,name,total,digital] of part.sets){
   const id=region+code
   if(!sets.has(id))sets.set(id,{id,code,name,total,digital:digital||(!region&&/^(P-[A-Z]|[A-Z]\d+[a-z]?)$/.test(code)),names:{},cards:[]})
   const st=sets.get(id);st.names[lang]=name;st.digital||=digital
  }
  for(const [raw,no,name,img] of part.cards){
   const id=region+raw,code=raw.slice(0,-no.length-1),key=region+code
   if(!sets.has(key))sets.set(key,{id:key,code,name:code,names:{},cards:[],digital:false})
   const set=sets.get(key)
   if(!cards.has(id)){const c={id,raw,set,no,name,names:{},images:{}};cards.set(id,c);set.cards.push(c)}
   const c=cards.get(id)
   c.names[lang]=name
   if(img)c.images[lang]=asset+img+'/low.webp'
  }
 }
 const all=[...cards.values()].filter(c=>!c.set.digital)
 for(const c of all)c.search=normalize([c.raw,numberOf(c),c.set.name,...new Set(Object.values(c.names))].join(' '))
 for(const st of sets.values())st.cards.sort((a,b)=>parseInt(a.no)-parseInt(b.no))
 const collection=[...sets.values()].filter(st=>!st.digital&&st.cards.length)
 const priority=new Map(parts.en.sets.map(([id],i)=>[id,i]))
 collection.sort((a,b)=>(priority.get(b.id)??-1)-(priority.get(a.id)??-1))
 return {cards,all,collection,sets}
}
const cacheName='mx-dex-2'
let installed,checking
async function openCache(){try{return await caches.open(cacheName)}catch{return null}}
export function loadDex(){
 return installed||=(async()=>{
  const cache=await openCache()
  const response=await cache?.match('dex-snapshot.json')||await fetch('dex-snapshot.json')
  const source=await response.json()
  return {...build(source.data),dates:source.dates}
 })().catch(err=>{installed=null;throw err})
}
// Atomically promote a validated snapshot. Only catalog metadata is stored here.
export async function refresh(force=false){
 if(checking)return checking
 checking=(async()=>{
  const cache=await openCache()
  if(!cache)throw Error('O navegador bloqueou o armazenamento local.')
  const previous=await cache.match('dex-snapshot.json')||await fetch('dex-snapshot.json')
  const snapshot=await previous.json()
  let changed=0,failed=0,visited=0
  const json=async path=>{
   const r=await fetch(base+path,{signal:AbortSignal.timeout(22000),cache:'no-cache'})
   if(!r.ok)throw Error('TCGdex '+r.status)
   return r.json()
  }
  const todo=Object.keys(languages).filter(l=>force||Date.now()-snapshot.dates[l]>86400000)
  async function next(){
   while(todo.length){
    const lang=todo.shift()
    try{
     const part=compact(...await Promise.all(['sets','cards'].map(k=>json(lang+'/'+k))))
     const old=snapshot.data[lang]
     if(part.cards.length<old.cards.length*.95||part.sets.length<old.sets.length*.95)throw Error('Resposta parcial')
     for(const type of ['sets','cards']){
      const oldIds=new Set(old[type].map(o=>o[0])),ids=new Set(part[type].map(o=>o[0]))
      if(type==='cards')changed+=part.cards.filter(c=>!oldIds.has(c[0])).length
      // Retain references to previously collected prints.
      for(const item of old[type])if(!ids.has(item[0]))part[type].push(item)
     }
     snapshot.data[lang]=part;snapshot.dates[lang]=Date.now();visited++
    }catch{failed++}
   }
  }
  await Promise.all([next(),next()])
  if(visited){
   await cache.put('dex-snapshot.json',new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json'}}))
   installed=null
  }
  return {changed,failed,visited}
 })().finally(()=>checking=null)
 return checking
}
// Details must always belong to the selected language and printing.
const memo=new Map()
let sample
export async function details(c,lang){
 if(!Object.hasOwn(c.names,lang))throw Error('Idioma não catalogado')
 const url=base+lang+'/cards/'+encodeURIComponent(c.raw)
 const cached=memo.get(url)
 if(cached&&Date.now()-cached.time<3600000)return cached.data
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(5000)})
  if(!r.ok)throw Error('Sem ficha detalhada')
  const data=await r.json()
  if(data.id!==c.raw)throw Error('Ficha incorreta')
  memo.set(url,{time:Date.now(),data})
  return data
 }catch(err){
  if(lang==='pt'){
   const backup=await (sample??=fetch(new URL('print-sample.json?v=foil1',import.meta.url)).then(r=>r.json()))
   if(backup[c.raw])return {...backup[c.raw],id:c.raw,offline:true}
  }
  throw err
 }
}
export function variantsFor(data){
 const labels={normal:'Normal',holo:'Holo',reverse:'Reverse Holo','reverse holo':'Reverse Holo',firstedition:'1ª edição',wpromo:'W Promo'}
 const list=(data.variants_detailed||[]).map(v=>[
  labels[v.type?.toLowerCase()]||v.type,v.subtype,v.foil,v.pattern,
  ...(Array.isArray(v.stamp)?v.stamp:[v.stamp]),/^(standard|padrão)$/i.test(v.size)?'':v.size
 ].filter(t=>typeof t==='string'&&t).join(' · '))
 if(!list.some(Boolean)){
  for(const [key,on] of Object.entries(data.variants||{}))if(on===true&&labels[key.toLowerCase()])list.push(labels[key.toLowerCase()])
 }
 return list
}
export function versionPhoto(c,code,finish,data,rows){
 const v=data?.variants_detailed?.[variantsFor(data||{}).indexOf(finish)]
 const url=typeof v?.image==='string'?v.image:''
 if(/^https:\/\/assets\.tcgdex\.net\//.test(url)&&url!==data?.image&&url+'/low.webp'!==c.images[code]){
  return /\.(webp|png|jpg)$/i.test(url)?url:url+'/high.webp'
 }
 return rows.find(x=>x.lang===languages[code]&&x.finish===finish&&x.image?.startsWith('data:image/jpeg;base64,'))?.image
}
