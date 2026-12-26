import {idOf,languages,numberOf} from './database.mjs?v=shop4'
import {samePrint} from './prints.mjs?v=shop4'

import {fitsRequest} from './operations.mjs?v=restock1'

const bell='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 3 8H3c1-2 3-3 3-8M10 21h4"/></svg>'

export function availability(api){
 const {state,forSale,b,icon,money,e,commit,modal,dlg,personal,shopArea}=api
 const sessionKey=personal+'-alerts'
 const owner=()=>localStorage.getItem(sessionKey)
 const identity=()=>{
  const saved=owner()
  if(saved)return saved
  const key=crypto.randomUUID()
  localStorage.setItem(sessionKey,key)
  return key
 }
 const watches=()=>{
  const key=owner()
  return key?(state().interests||[]).filter(v=>v.watcher===key):[]
 }
 const match=(p,v)=>idOf(p)===v.dex&&forSale(p)&&fitsRequest(p,v)
 const offers=v=>state().products.filter(p=>match(p,v)).sort((a,b)=>a.price-b.price)
 const active=v=>watches().find(w=>w.dex===v.dex&&w.lang===v.lang&&w.cond===v.cond&&samePrint(w.finish,v.finish))
 const spec=(c,code='',finish='',cond='')=>({dex:c.id,name:c.name+' · '+numberOf(c),lang:languages[code]||'',finish,cond})
 const description=v=>[v.lang,v.finish,v.cond].filter(Boolean).join(' · ')||'Qualquer versão'
 const buy=p=>b(api.bag()[p.id]?'Ver sacola':'Comprar','buy',p.id,'purchase')
 function watch(v,compact=false){
  const on=active(v)
  const label=on?'Cancelar aviso':'Avisar quando chegar'
  return (on&&!compact?'<small>Aviso ativo neste navegador</small>':'')+
   b(bell+label,on?'dx-unwatch':'dx-watch',on?on.id:JSON.stringify(v),'watchButton'+(on?' enabled':''))
 }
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
   (active(v)?'':'<small>Sem estoque</small>')+watch(v)
 }
 function tile(c,code){
  if(!shopArea)return ''
  const v=spec(c,code),list=offers(v)
  if(!list.length)return '<div class="tileOffer">'+watch(v,true)+'</div>'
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
  if(!list.length)return '<div class="customerOffer"><small>Sem estoque · '+e(description(v))+'</small>'+watch(v,true)+'</div>'
  return '<h3>Na MaximuX</h3>'+list.map(p=>'<div class="customerOffer"><span>'+e(description(p))+'<strong>'+money(p.price)+'</strong></span>'+buy(p)+'</div>').join('')
 }
 function notice(){
  if(!shopArea)return ''
  const list=watches()
  if(!list.length)return ''
  const ready=list.filter(v=>offers(v).length)
  const title=ready.length===1?'Voltou ao estoque · '+e(ready[0].name):ready.length?ready.length+' cartas voltaram ao estoque':'Meus avisos · '+list.length
  return b(bell+'<span>'+title+'</span>'+icon('right'),'dx-alerts','','alertNotice'+(ready.length?' ready':''))
 }
 function alerts(){
  const rows=watches().map(v=>({v,p:offers(v)[0]})).sort((x,y)=>Number(!!y.p)-Number(!!x.p))
  modal('Meus avisos','<div id="myAlerts"><p>Os avisos aparecem aqui, neste navegador, enquanto houver estoque. Nenhuma mensagem é enviada fora do piloto.</p>'+
   (rows.map(({v,p})=>'<div class="alertItem"><b>'+e(v.name)+'</b>'+(p?'':'<small>'+e(description(v))+'</small>')+
     (p?'<div class="customerOffer"><span>'+e(description(p))+'<strong>'+money(p.price)+'</strong></span>'+buy(p)+'</div>':'<p>Aguardando reposição</p>')+
     b('Cancelar aviso','dx-unwatch',v.id,'bare tiny')+'</div>').join('')||'<p>Nenhum aviso ativo.</p>')+'</div>')
 }
 function refresh(){
  if(!shopArea)return
  const banner=document.querySelector('#alertNotice')
  if(banner)banner.innerHTML=notice()
  if(document.querySelector('#dexGrid'))api.redraw()
  if(dlg.open&&dlg.querySelector('#myAlerts'))return alerts()
  for(const el of dlg.querySelectorAll('[data-offer]')){
   const v=JSON.parse(el.dataset.offer)
   selection(el,v,offers(v)[0])
  }
  for(const el of dlg.querySelectorAll('[data-versions]')){
   const v=JSON.parse(el.dataset.versions)
   el.innerHTML=versions(v,offers(v))
  }
 }
 async function act(k,id){
  if(!shopArea)return
  if(k==='alerts')return alerts()
  const watcher=identity()
  const v=k==='watch'?JSON.parse(id):watches().find(w=>w.id===Number(id))
  if(!v)return refresh()
  if(k==='watch'&&offers(v).length)return refresh()
  const c=api.card(v.dex)
  await commit({type:'ops-watch',edition:c?.set.name,image:c?.images.pt||c?.images.en,watcher,remove:k==='unwatch',dex:v.dex,name:v.name,lang:v.lang,cond:v.cond,finish:v.finish})
  refresh()
  if(!dlg.open)api.toast(k==='watch'?'Aviso ativado neste navegador.':'Aviso cancelado.')
 }
 return {identity,showStorePrice,detail,tile,notice,refresh,act}
}
