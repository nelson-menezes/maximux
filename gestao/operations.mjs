import {corpusUrl,samePrint} from './prints.mjs?v=shop4'
import {idOf} from './database.mjs?v=shop4'
export const interestOwner=v=>v.phone?'tel:'+v.phone:v.watcher||v.aliasId?'local:'+(v.watcher||v.aliasId):'buyer:'+v.buyer.trim().toLocaleLowerCase('pt-BR')
export const fitsRequest=(p,v)=>(!v.lang||p.lang===v.lang)&&(!v.cond||p.cond===v.cond)&&(!v.finish||samePrint(p.finish,v.finish))
export const day=86400000
export const pre=p=>p.cat.includes('Pré Venda')
export const digital=p=>p.id===122||p.cat.some(c=>/código/i.test(c))
export const sealed=p=>!pre(p)&&!digital(p)&&p.cat.some(c=>/box|display|blister|booster|lacrado/i.test(c))
export const threshold=(s,p)=>p.min??s.rules?.categories?.[p.cat[0]]??(idOf(p)||p.cat.includes('Cartas Avulsas')?s.rules?.card??0:s.rules?.low??2)
export const sum=a=>a.reduce((x,y)=>x+y,0)
export const total=o=>sum(o.lines.map(l=>l.amount))
export const balance=(s,buyer)=>sum((s.ledger||[]).filter(x=>x.buyer===buyer).map(x=>x.amount))
export const pending=o=>o.lines.some(l=>l.wait>0)
export const expired=o=>!o.status&&o.expires&&o.expires<=Date.now()
export const variant=(p,v)=>idOf(p)===v.dex&&p.lang===v.lang&&p.cond===v.cond&&(p.finish||'A conferir')===v.finish
export const personalSeed=({album,samples,decks})=>({rev:0,active:0,decks:[decks[0]],owned:[...album,...samples.slice(0,5)].map((c,i)=>({id:c.dex,lang:c.lang,qty:i%7===0?3:1,cond:'NM',finish:i>=29?'Holo':'Normal'})).filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i)})
// Upgrade only the original sample demand. User-entered records are retained.
export function sampleDemand(s){
 const original=s.interests?.find(v=>v.dex==='me01-119'&&v.buyer==='Lia Costa'&&!v.watcher)
 if(!original||s.demandExample)return false
 s.demandExample=true
 const art=path=>'https://assets.tcgdex.net/pt/'+path+'/low.webp'
 for(const v of s.interests)if(v.dex==='me01-119'){
  v.edition='Megaevolução';v.image=art('me/me01/119')
 }
 const buyers=['Lia Costa','Bia Prado','Caio Reis','Theo Silva','Ana Lima']
 for(const [i,buyer] of buyers.entries()){
  const sample={buyer,qty:1,cond:'NM',lang:'Português',time:original.time-i*day}
  s.interests.push({...sample,dex:'sv08.5-025',name:'Glaceon · 025/131',edition:'Evoluções Prismáticas',image:art('sv/sv08.5/025'),finish:i<3?'Reverse Holo':'Holo'})
  if(i<2)s.interests.push({...sample,dex:'sv03.5-199',name:'Charizard ex · 199/165',edition:'151',image:art('sv/sv03.5/199'),finish:'Holo'})
 }
 return true
}
export function demoState(products,{samples},now=Date.now()){
 const s={rev:500,products:structuredClone(products),orders:[],lots:[],log:[],offers:[],breaks:[],purchases:[],ledger:[],interests:[],expenses:[]}
 const get=id=>s.products.find(x=>x.id===id)
 for(const p of s.products){p.cost=Math.round(p.price*(.52+.04*(p.id%6)));if(idOf(p))p.finish='Holo'}
 for(const [i,c] of samples.entries()){
  const price=190+i%5*220
  s.products.push({...c,id:8000+i,sku:'JOGO-'+(i+1),q:c.qty+1,cat:['Cartas Avulsas',c.edition],cond:'NM',finish:i===2?'Holo':'Normal',price,cost:Math.round(price*.56),location:'Pasta B · '+(i+1)})
 }
 const alt=structuredClone(get(1091))
 Object.assign(alt,{id:8500,sku:'MX-GEN-SP',price:32990,q:2,cost:21500,cond:'SP',dex:idOf(alt)})
 s.products.push(alt)
 const people=['Lia Costa','Bia Prado','Caio Reis','Theo Silva','Ana Lima','João Luz']
 const items=[1152,1091,1132,949,843,815,8001,8002,8003]
 const t=i=>now-i*day
 function sale(id,pid,age,buyer,status,stage,channel='Vitrine',qty=1){
  const p=get(pid),time=t(age)
  s.orders.unshift({id,buyer,time,updated:time,expires:time+day,channel,status,stage,lines:[{pid,qty,cost:p.cost,amount:p.price*qty,wait:pre(p)&&status?qty:0}]})
 }
 for(let i=0;i<52;i++)sale(100+i,items[(i*7)%9],174-i*3-(i%3),people[i%6],'Pago','Concluído',['Vitrine','WhatsApp','Balcão','MYP Cards'][i%4],1+i%2)
 for(let i=0;i<6;i++){
  s.ledger.push({buyer:people[i],amount:2500+i*1400,time:t(i+7),note:'Crédito inicial fictício'})
  s.expenses.push({time:t(1+i*30),amount:22000+2300*i,note:'Embalagens e transporte'})
 }
 for(let i=0;i<4;i++)sale(201+i,items[i],3-i,people[i%2],'Pago',i===1?'Separado':'Em separação')
 sale(210,1172,.7,people[2],'Pago','Em separação')
 get(1172).q--
 sale(211,843,1.3,people[3],null,null,'WhatsApp')
 sale(212,8001,.1,people[4])
 sale(213,815,.03,people[5])
 for(let i=0;i<3;i++){
  const pid=[1091,1132,949][i],open=Math.round(get(pid).price*.7)
  s.lots.push({id:301+i,pid,qty:1,open,step:500,start:now-3600000,end:now+[5400000,21200000,-120000][i],bids:[2,1,0].map(j=>({buyer:people[j+i],time:now-(5-j)*60000,amount:open+j*500}))})
 }
 s.purchases.push({id:320,pid:1172,supplier:'Distribuidora Norte',qty:12,received:0,cost:get(1172).cost,due:new Date(t(-8)).toISOString().slice(0,10)})
 s.breaks.push({id:321,pid:1152,slots:6,price:Math.ceil(get(1152).price/5),players:[{buyer:people[0],paid:true,cards:''},{buyer:people[1],paid:false,cards:''}]})
 for(const [i,c] of samples.slice(0,3).entries()){
  s.offers.push({...c,id:350+i,batch:350,buyer:people[1],qty:3,price:120+i*50,cond:'NM',finish:'Normal',time:t(1)})
  s.interests.push({buyer:people[i],dex:'me01-119',name:'Determinação da Lílian · 119',qty:2,time:t(i)})
 }
 for(const pid of [1091,843,1152]){
  const p=get(pid)
  s.log.push({time:now,type:'Reserva',name:p.name,pid,delta:0,q:p.q,free:p.q-1,note:'Cenário inicial'})
 }
 sampleDemand(s)
 return s
}
export function operate(s,a,{need,text,number,now,id,log,free,product}){
 const get=pid=>product(s,pid)
 const p=get(a.pid)
 function receive(v,qty,cost,price){
  number(qty,1,9999);number(price,v.intake?0:1);if(cost!=null)number(cost,0)
  let item=s.products.find(x=>variant(x,v))
  if(!item){
   const pid=2000000+id*10000+s.products.length,sku='MX-C'+pid
   need(!s.products.some(x=>x.sku===sku),'SKU em uso.')
   const image=String(v.image||'')
   need(!image||corpusUrl(image)||/^(https:\/\/assets\.tcgdex\.net\/|fotos\/)/.test(image),'Imagem inválida')
   item={id:pid,cat:['Cartas Avulsas'],price,cost,sku,q:0,image,hidden:!price||v.finish==='A conferir',location:String(v.location||''),rarity:String(v.rarity||'')}
   for(const k of ['dex','lang','finish','cond','name','edition','number'])item[k]=text(v[k],210)
   s.products.unshift(item)
  }
  if(v.intake&&v.photoRef){
   need(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(v.photoRef)&&v.photoRef.length<350000,'Foto de referência inválida.')
   item.image=v.photoRef
  }
  need(item.q!=null,'Conte primeiro o saldo de '+item.name)
  if(cost!=null)item.cost=item.q&&item.cost!=null?Math.round((item.cost*item.q+qty*cost)/(item.q+qty)):cost
  item.q+=qty;log('Entrada',item,qty,'Lote #'+id)
 }
 function ledger(buyer,amount,note){
  need(balance(s,buyer)+amount>=0,'Crédito insuficiente.')
  ;(s.ledger??=[]).unshift({buyer,amount,time:now,note})
 }
 function expense(amount,note){(s.expenses??=[]).unshift({amount,time:now,note})}
 const box=s.breaks?.find(x=>x.id===a.id&&!x.status)
 const po=s.purchases?.find(x=>x.id===a.id&&!x.status)
 const offer=s.offers?.find(x=>x.id===a.id)
 switch(a.type){
 case 'ops-rules':s.rules={categories:{...s.rules?.categories,...(a.category?{[text(a.category)]:number(a.minimum,0)}:{})},card:number(a.card,0),low:number(a.low,0),hours:number(a.hours,1,720),pix:number(a.pix,0,90)};break
 case 'ops-batch':
  number(a.lines.length,1,500)
  for(const v of a.lines)receive(v,v.qty,v.cost,v.price)
  break
 case 'ops-interest':{
  const buyer=text(a.buyer,60),consent=a.consent===true,sample=consent&&a.sample===true
  let phone=''
  if(consent&&!sample){
   const raw=String(a.phone||'').trim()
   need(/^[+()0-9 .-]+$/.test(raw),'Informe o WhatsApp com DDD.')
   phone=raw.replace(/\D/g,'')
   if(phone.length>11&&phone.startsWith('55'))phone=phone.slice(2)
   need(/^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(phone),'Confira o número brasileiro e o DDD.')
   phone='55'+phone
  }
  const list=s.interests??=[]
  const cond=String(a.cond||''),lang=String(a.lang||''),finish=String(a.finish||''),budget=a.budget?number(a.budget):null
  for(const [i,v] of a.lines.entries()){
   const dex=text(v.dex),name=text(v.name,210),qty=number(v.qty)
   const row={buyer,dex,name,qty,cond,lang,finish,budget,phone,sample,consent,
    edition:String(v.edition||'').slice(0,160),image:String(v.image||'').startsWith('https://assets.tcgdex.net/')?v.image:'',
    time:now,requestId:id+'-'+i}
   const prior=list.find(x=>!x.watcher&&!x.contactedAt&&interestOwner(x)===interestOwner(row)&&x.dex===dex&&(x.cond||'')===cond&&(x.lang||'')===lang&&samePrint(x.finish||'',finish))
   if(prior)Object.assign(prior,row,{time:prior.time});else list.unshift(row)
  }
  break
 }
 case 'ops-contacted':{
  const v=s.interests?.find(x=>x.requestId===a.requestId)
  need(v?.consent&&(v.phone||v.sample),'Contato não autorizado.')
  need(!!v.contactedAt===!!a.undo,'Esta fila já foi atualizada.')
  const group=a.undo?s.interests.filter(x=>x.contactGroup===v.requestId):s.interests.filter(x=>a.ids?.includes(x.requestId))
  need(group.includes(v),'Confira a lista de contatos.')
  for(const x of group){
   need(x.consent&&x.dex===v.dex&&interestOwner(x)===interestOwner(v)&&!!x.contactedAt===!!a.undo,'Confira a lista de contatos.')
   if(a.undo){delete x.contactedAt;delete x.contactGroup}
   else {x.contactedAt=now;x.contactGroup=v.requestId}
  }
  break
 }
 case 'ops-credit':ledger(text(a.buyer,60),number(a.amount),text(a.note));break
 case 'ops-expense':expense(number(a.amount),text(a.note));break
 case 'ops-purchase':
  need(p&&!digital(p),'Produto inválido.')
  ;(s.purchases??=[]).unshift({id,pid:p.id,supplier:text(a.supplier),qty:number(a.qty),received:0,cost:number(a.cost),due:text(a.due)})
  log('Compra',p,0,a.supplier+' · '+a.qty+' previstas');break
 case 'ops-receive':{
  need(po&&number(a.qty)<=po.qty-po.received,'Quantidade acima do saldo da compra.')
  const item=get(po.pid)
  need(item.q!=null,'Faça a primeira contagem antes de receber.')
  po.received+=a.qty;if(po.received===po.qty)po.status='Recebida'
  if(pre(item)){
   item.received=(item.received||0)+a.qty
   for(const o of s.orders.slice().reverse())for(const line of o.lines)if(line.pid===item.id&&line.wait){
    const n=Math.min(line.wait,item.received)
    line.wait-=n;item.received-=n
   }
  }else{item.cost=Math.round(((item.cost??po.cost)*item.q+po.cost*a.qty)/(item.q+a.qty));item.q+=a.qty}
  log('Recebimento',item,pre(item)?0:a.qty,po.supplier+' · '+a.qty+' recebidas');break
 }
 case 'ops-trade':
  need(offer&&(!offer.status||['A conferir','Contraproposta'].includes(offer.status)),'Proposta encerrada.')
  if(a.decision==='Recusada'){offer.status='Recusada';break}
  if(a.decision==='Contraproposta'){offer.price=number(a.price);offer.status=a.decision;break}
  if(a.decision==='A conferir'){offer.status=a.decision;break}
  need(offer.status==='A conferir'&&number(a.qty)<=offer.qty,'Confira a quantidade aceita.')
  offer.accepted=a.qty;offer.price=number(a.price);offer.checked=text(a.cond)
  receive({...offer,cond:offer.checked},a.qty,a.price,a.sale)
  offer.status='Concluída';offer.payment=a.credit?'Crédito':'Dinheiro'
  if(a.credit)ledger(offer.buyer,a.qty*a.price,'Recompra #'+a.id)
  else (s.outlays??=[]).unshift({time:now,amount:a.qty*a.price,note:'Recompra #'+a.id})
  break
 case 'ops-pay':{
  const o=s.orders.find(x=>x.id===a.id&&!x.status)
  need(o,'Pedido inválido.')
  need(number(a.amount,0)<=total(o),'Crédito maior que o pedido.')
  if(a.amount)ledger(o.buyer,-a.amount,'Pedido #'+o.id)
  o.credit=a.amount;break
 }
 case 'ops-ship':
  for(const i of a.ids){
   const o=s.orders.find(x=>x.id===i&&x.status==='Pago')
   need(o&&!pending(o)&&o.buyer===a.buyer,'Pedido indisponível.')
   const prev=o.stage||'Em separação'
   need(({'Em separação':['Separado'],Separado:['Enviado','Retirada'],Retirada:['Concluído'],Enviado:['Concluído']})[prev]?.includes(a.stage),'Etapa inválida.')
   o.stage=a.stage;o.package=id
   if(a.stage==='Enviado')o.tracking=text(a.tracking)
  }
  break
 case 'ops-box':
  need(p&&sealed(p)&&!p.hidden&&free(s,p)>0,'Selecione um lacrado disponível.')
  ;(s.breaks??=[]).unshift({id,pid:p.id,price:number(a.price),slots:number(a.slots,1,100),players:[]})
  log('Reserva',p,0,'Box Break #'+id);break
 case 'ops-slot':
  need(box&&a.index>=0&&a.index<box.slots&&a.index<=box.players.length,'Vaga indisponível.')
  box.players[a.index]={buyer:text(a.buyer,60),paid:!!a.paid,cards:String(a.cards||'').trim().slice(0,500)}
  break
 case 'ops-finish':{
  need(box,'Break encerrado.')
  const item=get(box.pid)
  if(!a.cancel){
   need(box.players.length===box.slots&&box.players.every(v=>v.paid&&v.cards),'Confirme os pagamentos e registre as cartas de cada vaga.')
   item.q--;box.status='Distribuído'
   const groups=Map.groupBy?Map.groupBy(box.players,v=>v.buyer):new Map([...new Set(box.players.map(v=>v.buyer))].map(n=>[n,box.players.filter(v=>v.buyer===n)]))
   let i=0
   for(const [buyer,rows] of groups){
    const cost=item.cost==null?null:Math.floor(item.cost/box.slots)*rows.length+(i===0?item.cost%box.slots:0)
    s.orders.unshift({id:'B'+id+'-'+(++i),buyer,channel:'Box Break',status:'Pago',time:now,stage:'Em separação',lines:[{pid:item.id,qty:rows.length,amount:box.price*rows.length,box:true,costTotal:cost,cards:rows.map(r=>r.cards).join(' · ')}]})
   }
  }else box.status='Cancelado'
  log(box.status,item,a.cancel?0:-1,'Box Break #'+box.id);break
 }
 default:throw Error('Operação inválida.')
 }
}
