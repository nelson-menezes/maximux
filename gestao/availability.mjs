import {idOf,languages} from './database.mjs?v=shop4'
import {fitsRequest} from './operations.mjs?v=interest1'

export function availability(api){
 const {state,forSale,b,money,e,dlg,shopArea}=api
 const match=(p,v)=>idOf(p)===v.dex&&forSale(p)&&fitsRequest(p,v)
 const offers=v=>state().products.filter(p=>match(p,v)).sort((a,b)=>a.price-b.price)
 const spec=(c,code='',finish='',cond='')=>({dex:c.id,lang:languages[code]||'',finish,cond})
 const description=v=>[v.lang,v.finish,v.cond].filter(Boolean).join(' · ')||'Qualquer versão'
 const buy=p=>b(api.bag()[p.id]?'Ver sacola':'Comprar','buy',p.id,'purchase')
 const interest=v=>b('Tenho interesse','dx-interest',JSON.stringify(v),'requestCard')
 function showStorePrice(el,c,code,finish,cond){
  el.replaceChildren()
  el.hidden=true
  delete el.dataset.offer
  if(!finish||finish==='A conferir')return
  const v=spec(c,code,finish,cond)
  const p=offers(v)[0]
  if(!shopArea){
   if(p){el.hidden=false;el.textContent='Na MaximuX · '+money(p.price)}
   return
  }
  el.dataset.offer=JSON.stringify(v)
  selection(el,v,p)
 }
 function selection(el,v,p){
  el.hidden=false
  el.classList.add('customerOffer')
  el.innerHTML=p?'<span>Na MaximuX <strong>'+money(p.price)+'</strong></span>'+buy(p):
   '<small>Sem estoque</small>'+interest(v)
 }
 function tile(c,code){
  if(!shopArea)return ''
  const v=spec(c,code),list=offers(v)
  if(!list.length)return '<div class="tileOffer">'+interest(v)+'</div>'
  if(list.length>1)return '<div class="tileOffer">'+b('Ver '+list.length+' versões','dx-card',c.id,'showOptions')+'</div>'
  const p=list[0]
  return '<div class="tileOffer"><small>'+e(description(p))+'</small><div><strong>'+money(p.price)+'</strong>'+buy(p)+'</div></div>'
 }
 function detail(c,code){
  const v=spec(c,code)
  const list=offers(v)
  return '<section class="storeVersions" data-versions="'+e(JSON.stringify(v))+'">'+versions(v,list)+'</section>'
 }
 function versions(v,list){
  if(!list.length)return '<div class="customerOffer"><small>Sem estoque · '+e(description(v))+'</small>'+interest(v)+'</div>'
  return '<h3>Na MaximuX</h3>'+list.map(p=>'<div class="customerOffer"><span>'+e(description(p))+'<strong>'+money(p.price)+'</strong></span>'+buy(p)+'</div>').join('')
 }
 function refresh(){
  if(!shopArea)return
  if(document.querySelector('#dexGrid'))api.redraw()
  for(const el of dlg.querySelectorAll('[data-offer]')){
   const v=JSON.parse(el.dataset.offer)
   selection(el,v,offers(v)[0])
  }
  for(const el of dlg.querySelectorAll('[data-versions]')){
   const v=JSON.parse(el.dataset.versions)
   el.innerHTML=versions(v,offers(v))
  }
 }
 return {showStorePrice,detail,tile,refresh}
}
