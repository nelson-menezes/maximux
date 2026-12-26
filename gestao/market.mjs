import {normalize,numberOf} from './database.mjs?v=real2'
const api='https://mypcards.com/api/v1/pokemon/carta/'
const shop='https://mypcards.com/'
const pages={'me05-047':'361988/koraidon','me05-093':'362034/bastiodon','sv08.5-025':'260331/glaceon','me02.5-269':'310506/mega-gengar-ex'}
const languages={pt:'Portuguese',en:'English',fr:'French',de:'German',it:'Italian',es:'Spanish',ja:'Japanese',ko:'Korean'}
const prints={'Holo':'Foil','Normal':'Normal','Reverse Holo':'Reverse Foil'}
const cache=new Map()
const clean=v=>normalize(v).replace(/[^a-z0-9]/g,'')
const url=name=>api+encodeURIComponent(name.trim())
const validPrice=v=>/^\d+(\.\d{1,2})?$/.test(v)&&Number(v)>0&&Number(v)<1e8
let shelf
export function marketScope(storeKey){shelf=storeKey+'-myp-prices'}
export function clearPrices(){localStorage.removeItem(shelf);cache.clear()}
// Keep only the public quote fields, never embed code or credentials from a file.
export async function importQuotes(file){
 if(file.size>4e6)throw Error('Escolha um arquivo JSON menor que 4 MB.')
 const source=JSON.parse(await file.text())
 const rows=Array.isArray(source.cards)?source.cards:[source]
 const saved=JSON.parse(localStorage.getItem(shelf)||'{}')
 const copy=(value,fields)=>Object.fromEntries(fields.map(k=>[k,String(value[k]??'').slice(0,180)]))
 let added=0
 for(const row of rows){
  if(Number(row?.id_marca)!==2||!/^\d+$/.test(row.internal_code)||!row.card_code||!Array.isArray(row.prices))continue
  const data=copy(row,['internal_code','card_code','edition_code','name_pt','name_en','edition_en','edition_pt'])
  data.prices=row.prices.filter(q=>q&&q.language&&q.printing&&validPrice(q.min_price)).map(q=>copy(q,['language','printing','min_price']))
  if(!data.prices.length)continue
  data.imported=Date.now()
  saved[row.internal_code]=data;added++
 }
 if(!added)throw Error('Nenhuma oferta NM de Pokémon no formato da API MYP Cards.')
 localStorage.setItem(shelf,JSON.stringify(saved))
 cache.clear()
 return added
}
export function priceSearch(name,local=false){
 const imported=Object.values(JSON.parse(localStorage.getItem(shelf)||'{}')).filter(v=>
  [v.name_pt,v.name_en].some(n=>n&&clean(n.split(' (')[0])===clean(name)))
 if(imported.length)return Promise.resolve({cards:imported})
 const key=name.trim().toLowerCase()
 const saved=cache.get(key)
 if(saved&&Date.now()-saved.time<300000)return saved.data
 const elapsed=Date.now()-Number(localStorage.getItem('lastMyp')||0)
 if(elapsed<6200)throw Error('Aguarde '+Math.ceil((6200-elapsed)/1000)+' s para consultar outra carta.')
 localStorage.setItem('lastMyp',Date.now())
 const data=fetch(local?'/myp/'+encodeURIComponent(name.trim()):url(name),{signal:AbortSignal.timeout(8500)})
  .then(async r=>{
   if(!r.ok)throw Error('HTTP '+r.status)
   const obj=await r.json()
   if(!Array.isArray(obj.cards))throw Error('Resposta inválida')
   return obj
  }).catch(err=>{cache.delete(key);throw err})
 cache.set(key,{time:Date.now(),data})
 return data
}
function productLink(c){
 return pages[c.id]?shop+'pokemon/produto/'+pages[c.id]:shop+'pokemon'
}
function exactProduct(c,record,edition){
 if(record.id_marca&&Number(record.id_marca)!==2)return false
 const code=clean(record.edition_code||'')
 const number=String(record.card_code||'').split('_').pop().trim()
 const codeMatch=code&&edition&&code===clean(edition)
 const titleMatch=['pt','en'].some(k=>c.set.names[k]&&clean(record['edition_'+k]||'').endsWith(clean(c.set.names[k])))
 const known=pages[c.id]?.split('/')[0]
 return (known&&String(record.internal_code)===known)||
   ((codeMatch||titleMatch)&&number===numberOf(c)&&['pt','en'].some(k=>c.names[k]&&clean(c.names[k])===clean((record['name_'+k]||'').split(' (')[0])))
}
export function marketPanel(panel,c,local){
 const name=c.names.pt||c.names.en||c.name
 let current,requested=false,token=0
 const trigger=document.createElement('button'),result=document.createElement('div')
 trigger.type='button';trigger.className='bare'
 trigger.textContent='Preço no MYP Cards'
 result.setAttribute('aria-live','polite')
 panel.replaceChildren(trigger,result)
 const anchor=(href,label)=>{
  const a=document.createElement('a')
  a.href=href;a.textContent=label+' ↗';a.rel='noopener noreferrer';a.target='_blank'
  result.append(' ',a)
 }
 async function show(){
  const seq=++token
  const {code,finish,lookup}=current
  trigger.disabled=true
  result.textContent='Consultando…'
  try{
   const [{cards},set]=await Promise.all([priceSearch(name,local),lookup])
   if(seq!==token||!panel.isConnected)return
   const list=cards.filter(v=>exactProduct(c,v,set?.edition))
   const record=list.length===1?list[0]:null
   const offers=(record?.prices||[]).filter(p=>validPrice(p.min_price)&&languages[code]&&p.language===languages[code]&&
    (prints[finish]?p.printing===prints[finish]:finish&&clean(p.printing)===clean(finish)))
   const value=Math.min(...offers.map(p=>Number(p.min_price)))
   result.textContent=offers.length?'Menor NM · '+finish+' · '+value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'Sem cotação NM confirmada para esta versão.'
   if(record?.imported)result.append(' · Arquivo local de '+new Date(record.imported).toLocaleDateString('pt-BR'))
   anchor(/^https:\/\/mypcards\.com\/pokemon\//.test(record?.link)?record.link:productLink(c),'MYP Cards')
  }catch(err){
   if(seq!==token||!panel.isConnected)return
   result.textContent=err.message.startsWith('Aguarde')?err.message:'Preço indisponível no momento.'
   anchor(productLink(c),pages[c.id]?'Abrir carta no MYP Cards':'Ver MYP Cards')
   if(!pages[c.id])anchor(url(name),'Consultar API')
  }finally{if(seq===token)trigger.disabled=false}
 }
 trigger.onclick=()=>{requested=true;show()}
 return (code,finish,lookup)=>{
  token++;current={code,finish,lookup}
  const ready=finish&&finish!=='A conferir'
  panel.hidden=!ready
  result.replaceChildren()
  trigger.disabled=false
  if(ready&&requested)show()
 }
}
