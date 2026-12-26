import {normalize,languages,variantsFor} from './database.mjs?v=store3'

const catalogs={pt:'portuguese',en:'english',es:'spanish',it:'italian',de:'german',fr:'french',ja:'japanese',ko:'korean','zh-cn':'zh-hans','zh-tw':'zh-hant'}
const clean=value=>normalize(value||'').replace(/[^\p{L}\p{N}]/gu,'')
const number=value=>String(value).replace(/^0+(?=\d)/,'').toLowerCase()
const cache=new Map()
const base='https://pokemon.cardcorpus.com/v1/sets/'
const standardSets={'sv08.5':'prismatic-evolutions',me05:'pitch-black',me01:'mega-evolution-base-set','sv03.5':'scarlet-violet-151'}
function get(path){
 const previous=cache.get(path)
 if(previous&&Date.now()-previous.time<3600000)return previous.data
 const data=fetch(base+path+'.json',{signal:AbortSignal.timeout(5200)}).then(r=>{
  if(!r.ok)throw Error('CardCorpus '+r.status)
  return r.json()
 }).catch(err=>{cache.delete(path);throw err})
 if(cache.size>=18)cache.delete(cache.keys().next().value)
 cache.set(path,{time:Date.now(),data})
 return data
}
async function findCard(c,code){
 const catalog=catalogs[code]
 if(!catalog||!c.names[code])return
 let id=['en','pt'].includes(code)&&standardSets[c.set.code]?catalog+'/'+standardSets[c.set.code]:null
 if(!id){
  const {sets}=await get(catalog)
  const matches=sets.filter(s=>s.catalog===catalog&&
   (!c.set.total||!s.printedTotal||Number(s.printedTotal)===c.set.total)&&
   ((s.name&&clean(s.name)===clean(c.set.names[code]))||
    (c.set.names.en&&s.englishName&&clean(s.englishName)===clean(c.set.names.en))))
  if(matches.length!==1)return
  id=matches[0].id
 }
 if(!id.startsWith(catalog+'/')||!/^[-a-z0-9]+\/[-a-z0-9]+$/i.test(id))return
 const set=await get(id)
 if(set.id!==id||set.catalog!==catalog||c.set.total&&set.printedTotal&&Number(set.printedTotal)!==c.set.total)return
 const matches=set.cards.filter(v=>number(v.number?.short)===number(c.no)&&
  (clean(v.name)===clean(c.names[code])||v.englishName&&c.names.en&&clean(v.englishName)===clean(c.names.en)))
 if(matches.length===1)return {card:matches[0],edition:set.code}
}
const labels={holo:'Holo',normal:'Normal','non-holo':'Normal','reverse-holo':'Reverse Holo','master-ball':'Reverse Holo · Master Bola','poke-ball':'Reverse Holo · Poké Bola','cosmos-holo':'Holo · Cosmos'}
function key(value){
 const compact=clean(value)
 return ({holo:'holo',normal:'normal',reverseholo:'reverse-holo',reverseholomasterbola:'master-ball',reverseholomasterball:'master-ball',reverseholopokebola:'poke-ball',reverseholopokeball:'poke-ball',holocosmos:'cosmos-holo'})[compact]
}
export function samePrint(a,b){return a===b||!!key(a)&&key(a)===key(b)}
export function printFromCorpus(card,finish){
 const id=key(finish)
 if(!id)return ''
 const matches=card.variants.filter(v=>v.id===id||id==='normal'&&v.id==='non-holo')
 if(matches.length!==1)return ''
 const variant=matches[0],front=variant.picture?.front
 // Some entries explicitly borrow the standard image. Never promote them to a version scan.
 if(!/^[0-9a-f]{32}$/.test(front?.image)||front.of)return ''
 if(card.variants.some(v=>v!==variant&&!v.picture?.front?.of&&v.picture?.front?.image===front.image))return ''
 return 'https://img.cardcorpus.com/s1/480/'+front.image+'.avif'
}
export function corpus(c,code){
 return findCard(c,code).catch(()=>null)
}
export function alternatives(result){
 return [...new Set((result?.card.variants||[]).map(v=>labels[v.id]).filter(Boolean))]
}
export const corpusUrl=s=>/^https:\/\/img\.cardcorpus\.com\/s1\/480\/[a-f0-9]{32}\.avif$/.test(s)
export function localPhoto(rows,code,finish){
 return rows.find(v=>v.lang===languages[code]&&samePrint(v.finish,finish)&&/^data:image\/jpeg;base64,/.test(v.photoRef||v.image))
}
function dexPhoto(data,code,c,finish){
 const v=data?.variants_detailed?.[variantsFor(data||{}).indexOf(finish)]
 const url=typeof v?.image==='string'?v.image:''
 const path=s=>s?.replace(/\/(low|high)\.(webp|png|jpg)$/i,'')
 if(!/^https:\/\/assets\.tcgdex\.net\//.test(url)||[data?.image,c.images[code]].some(s=>path(s)===path(url)))return ''
 return /\.(webp|png|jpg)$/i.test(url)?url:url+'/high.webp'
}
// Each choice creates a fresh image. A late response cannot overwrite another selection.
export function displayPrint({frame,caption,note,c,code,finish,data,lookup,personal=[],products=[],fallback}){
 const img=new Image()
 img.decoding='async'
 const valid=()=>frame.isConnected&&frame.firstChild===img
 frame.replaceChildren(img)
 delete frame.dataset.exact
 const title=c.names[code]||c.name
 img.alt=title
 const known=finish&&finish!=='A conferir'
 const set=(text,help)=>{
  caption.textContent=text
  note.textContent=help
 }
 function reference(){
  if(!valid())return
  delete frame.dataset.exact
  const src=c.images[code]||(!fallback?.startsWith('data:')&&fallback)
  const missing=()=>{if(valid()){frame.textContent='Sem imagem';set('Sem imagem','Confira a carta física antes de salvar.')}}
  if(!src)return missing()
  img.onload=null;img.onerror=missing
  img.src=src
  img.alt=title+' · imagem de referência'
  set(c.images[code]?'Imagem de referência':'Referência de outro idioma',known?'Sem foto específica de '+finish+' em '+languages[code]+'.':finish?'Impressão não confirmada. Confira a carta física.':data?'Escolha o acabamento.':'Consultando impressões…')
 }
 if(!known){reference();return}
 const mine=localPhoto(personal,code,finish),shop=localPhoto(products,code,finish)
 const file=mine?.photoRef||shop?.image
 if(file){
  img.onerror=reference;img.src=file
  set(mine?'Minha foto':'Foto da loja',finish+' · '+languages[code])
  return
 }
 if(c.images[code])img.src=c.images[code]
 set('Buscando imagem…',finish+' · '+languages[code])
 const show=(src,source,next)=>{
  if(!valid())return
  const candidate=new Image()
  candidate.onerror=()=>{if(valid())next()}
  candidate.onload=()=>{
   if(!valid())return
   frame.replaceChildren(candidate)
   frame.dataset.exact=src
   set(finish, 'Imagem da versão · ')
   const a=document.createElement('a')
   a.textContent=source;a.target='_blank';a.rel='noopener noreferrer'
   a.href=source==='CardCorpus'?'https://www.cardcorpus.com/':'https://tcgdex.dev/'
   note.append(a)
  }
  candidate.alt=title+' · '+finish+' · '+languages[code]
  candidate.src=src
 }
 const dex=dexPhoto(data,code,c,finish)
 const saved=[...personal,...products].find(v=>v.lang===languages[code]&&samePrint(v.finish,finish)&&corpusUrl(v.image))?.image
 const other=()=>dex?show(dex,'TCGdex',reference):reference()
 lookup.then(result=>{
  if(!valid())return
  const src=result&&printFromCorpus(result.card,finish)
  if(src||(!result&&saved))show(src||saved,'CardCorpus',other)
  else other()
 }).catch(other)
}
