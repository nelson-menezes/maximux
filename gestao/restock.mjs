import {idOf} from './database.mjs?v=shop4'
import {listed} from './core.mjs?v=interest1'
import {samePrint} from './prints.mjs?v=shop4'
import {contacts} from './contact.mjs?v=interest1'
import {fitsRequest,interestOwner} from './operations.mjs?v=interest1'

export function restockRanking(s){
 const rows=new Map(),stock=new Map()
 for(const p of s.products){
  const dex=idOf(p)||'sku-'+p.id
  if(!idOf(p)&&!p.cat?.includes('Cartas Avulsas'))continue
  if(!stock.has(dex))stock.set(dex,[])
  stock.get(dex).push(p)
 }
 for(const v of s.interests||[]){
  if(v.contactedAt||!v.dex||(!v.watcher&&!v.buyer))continue
  const products=stock.get(v.dex)||[]
  if(v.dex.startsWith('sku-')&&!products.length)continue
  // A price ceiling alone is a pricing issue, not a stock shortage.
  if(products.some(p=>listed(s,p)&&fitsRequest(p,v)))continue
  const person=interestOwner(v)
  const row=rows.get(v.dex)||{dex:v.dex,name:v.name,edition:v.edition||products[0]?.edition,
   image:v.image||products[0]?.image,users:new Set(),versions:[],other:products.some(p=>listed(s,p))}
  row.users.add(person)
  const lang=v.lang||'',cond=v.cond||'',finish=v.finish||''
  let part=row.versions.find(x=>x.lang===lang&&x.cond===cond&&samePrint(x.finish,finish))
  if(!part){
   part={lang,cond,finish,users:new Set(),names:new Map()}
   row.versions.push(part)
  }
  part.users.add(person)
  part.names.set(person,v.buyer+(v.consent?' · WhatsApp autorizado':''))
  rows.set(v.dex,row)
 }
 const byCount=(a,b)=>b.users.size-a.users.size
 for(const row of rows.values())row.versions.sort(byCount)
 return [...rows.values()].sort((a,b)=>byCount(a,b)||a.name.localeCompare(b.name,'pt-BR'))
}

export function restockPanel(api,compact=false){
 const {e,b,heading}=api
 const rows=restockRanking(api.state())
 const people=n=>n===1?'1 pessoa':n+' pessoas'
 const title='Mais procuradas sem estoque'
 const open=b('Ver ranking','go','reposicao','bare')
 const head=compact?'<div class="between"><h2>'+title+'</h2>'+open+'</div>':
  heading('Reposição',b('Ver estoque','go','stock'),title+' · '+rows.length+(rows.length===1?' carta':' cartas'))
 function variant(row,v){
  const label=[v.lang,v.finish,v.cond].filter(Boolean).join(' · ')||'Qualquer versão desta edição'
  const action=row.dex.startsWith('sku-')?b('Ver produto','info',row.dex.slice(4),'tiny'):
   b('Dar entrada','dx-restock',JSON.stringify([row.dex,v.lang,v.finish,v.cond]),'tiny')
  return '<div class="waitVariant"><div><b>'+e(label)+'</b><small>'+people(v.users.size)+' em espera</small><small class="waitNames">'+[...v.names.values()].map(e).join(' / ')+'</small></div>'+action+'</div>'
 }
 function item(row,i){
  const n=row.users.size
  const image=row.image?'<img loading="lazy" src="'+e(row.image)+'" alt="">':''
  const label=row.name.split(' · ')[0]
  const number=row.edition&&row.name.match(/ · (\d+(?:\/\d+)?)$/)?.[1]
  const identity=[row.edition,number||row.dex.toUpperCase()].filter(Boolean).join(' · ')
  const inner='<span class="waitPos">'+(i+1)+'</span>'+image+
   '<span class="waitName"><b>'+e(label)+'</b><small>'+e(identity)+'</small>'+
   '<span class="waitTrack"><i style="width:'+Math.round(100*n/rows[0].users.size)+'%"></i></span></span>'+
   '<span class="waitCount"><b>'+people(n)+'</b><small>em espera</small></span>'
  if(compact)return '<div class="waitRow">'+inner+'</div>'
  return '<details class="waitEntry" data-dex="'+e(row.dex)+'"'+(i===0?' open':'')+'><summary class="waitRow">'+inner+'</summary>'+
   (row.other?'<small>Há outras versões à venda.</small>':'')+
   row.versions.map(v=>variant(row,v)).join('')+'</details>'
 }
 const body=rows.length?(compact?rows.slice(0,3):rows).map(item).join(''):'<p>Nenhuma carta sem estoque com gente esperando.</p>'
 if(compact)return '<section class="box waitList compactWait">'+head+body+contacts(api,true)+'</section>'
 return head+contacts(api,false)+'<section class="box waitList">'+body+'</section>'+
  '<p class="waitFoot">Cada pessoa conta uma vez por carta e edição, mesmo que peça várias cópias ou acompanhe mais de uma versão. A fila usa os interesses registrados neste navegador.</p>'+
  '<p class="waitFoot">Quando a versão entra na loja, quem autorizou o contato aparece na lista acima. O vendedor decide quando enviar a mensagem.</p>'+b('Ver indicadores','go','report','bare')
}
