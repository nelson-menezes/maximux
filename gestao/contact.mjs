import {idOf} from './database.mjs?v=shop4'
import {listed,free} from './core.mjs?v=interest1'
import {fitsRequest,interestOwner} from './operations.mjs?v=interest1'

const authorized=v=>v.requestId&&v.consent&&(v.sample||/^55\d{10,11}$/.test(v.phone))
const print=p=>[p.lang,p.finish,p.cond].filter(Boolean).join(' · ')
export function availableCopy(s,v){
 return s.products.filter(p=>(v.dex===idOf(p)||v.dex==='sku-'+p.id)&&fitsRequest(p,v)&&listed(s,p)&&(!v.budget||p.price<=v.budget)).sort((a,b)=>a.price-b.price)[0]
}
// Combine overlapping requests for the same number and card in one conversation.
export function queue(s){
 const groups=new Map()
 for(const v of (s.interests||[]).filter(authorized).filter(v=>!v.contactedAt).sort((a,b)=>a.time-b.time)){
  const p=availableCopy(s,v)
  if(!p)continue
  const key=JSON.stringify([interestOwner(v),v.dex])
  if(!groups.has(key))groups.set(key,{v,ids:[],copies:[]})
  const group=groups.get(key)
  group.ids.push(v.requestId)
  if(!group.copies.some(x=>x.id===p.id))group.copies.push(p)
 }
 return [...groups.values()]
}
export function contacts(api,compact){
 const {e,b,dt,money,state}=api,s=state()
 const leads=(s.interests||[]).filter(authorized)
 const done=leads.filter(v=>v.contactedAt&&v.contactGroup===v.requestId).sort((a,b)=>b.contactedAt-a.contactedAt)
 const ready=queue(s)
 if(compact)return ready.length?b('Contatos pendentes · '+ready.length,'go','reposicao','contactCount'):''
 const rows=ready.map(({v,copies})=>'<div class="contactLine"><div><b>'+e(v.buyer)+'</b><small>'+e(v.name)+' · '+dt(v.time)+'</small>'+
  copies.map(p=>'<small>'+e(print(p))+' · '+money(p.price)+' · '+free(s,p)+(free(s,p)===1?' livre':' livres')+'</small>').join('')+'</div>'+
  b('Preparar mensagem','op-message',v.requestId,'tiny')+'</div>').join('')
 const history=done.length?'<details class="contactHistory"><summary>Contatos feitos · '+done.length+'</summary>'+done.map(v=>
  '<div class="contactLine"><div><b>'+e(v.buyer)+'</b><small>'+e(v.name)+' · '+e(print(v))+'</small><small>'+dt(v.contactedAt)+'</small></div>'+
  b('Desfazer','op-reopen',v.requestId,'tiny')+'</div>').join('')+'</details>':''
 return '<section class="box contactList"><h2>Clientes para contatar · '+ready.length+'</h2>'+
  (rows?'<p>Por ordem de interesse. Confira o saldo antes de cada conversa.</p>'+rows:'<p>Quando uma carta chegar, os clientes que autorizaram contato aparecerão aqui.</p>')+history+'</section>'
}
export function prepareMessage(api,id){
 const {state,e,b,money,modal,demo}=api,s=state()
 const group=queue(s).find(x=>x.v.requestId===id)
 if(!group)throw Error('Confira o estoque e a autorização de contato.')
 const {v,copies}=group
 const name=v.name.replace(' · '+v.dex,'')
 const message=(demo?'[Demonstração] ':'')+'Oi, '+v.buyer+'! Aqui é da MaximuX TCG. A carta '+name+
  (v.edition?' ('+v.edition+')':'')+' chegou!\n'+copies.map(p=>print(p)+' por '+money(p.price)+' a unidade.').join('\n')+'\nAinda tem interesse?'
 const phone=v.sample?'Exemplo · número fictício':v.phone.replace(/^55(\d{2})(\d+)(\d{4})$/,'+55 ($1) $2-$3')
 modal('Contato pelo WhatsApp','<div class="contactDraft"><b>'+e(v.buyer)+'</b><small>'+e(phone)+'</small>'+
  '<label>Mensagem<textarea id="contactText" rows="6" maxlength="1200">'+e(message)+'</textarea></label>'+
  '<p>'+(v.sample?'Simulação com número fictício. Copie o texto para testar.':'Revise a mensagem. Só você pode enviá-la no WhatsApp.')+'</p>'+
  '<div class="actions">'+(v.sample?'':b('Abrir WhatsApp','op-chat',id,'primary'))+b('Copiar mensagem','op-copyMessage',id)+'</div>'+
  '<hr>'+b(v.sample?'Simular contato feito':'Marcar como contatado','op-contacted',id,'bare')+'</div>')
}
export async function contactAction(api,k,id){
 if(k==='message')return prepareMessage(api,id)
 if(k==='reopen'||k==='contacted'){
  const ids=k==='reopen'?[]:queue(api.state()).find(x=>x.v.requestId===id)?.ids
  return api.commit({type:'ops-contacted',requestId:id,ids,undo:k==='reopen'})
 }
 const text=document.querySelector('#contactText').value.trim()
 if(!text)throw Error('Preencha a mensagem.')
 const s=await api.read(),v=s.interests?.find(x=>x.requestId===id)
 if(s.rev!==api.state().rev||!v||!authorized(v)||v.contactedAt||!availableCopy(s,v))throw Error('Os dados mudaram. Feche esta janela e confira novamente.')
 if(k==='copyMessage'){
  await navigator.clipboard.writeText(text)
  document.querySelector('[data-act="op-copyMessage"]').textContent='Copiado'
  return
 }
 if(k==='chat'&&!v.sample)window.open('https://wa.me/'+v.phone+'?text='+encodeURIComponent(text),'_blank','noopener,noreferrer')
}
