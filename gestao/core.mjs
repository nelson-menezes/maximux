import {corpusUrl} from './prints.mjs?v=real2'
import {operate,pre,expired} from './operations.mjs?v=real2'
export const initial=products=>({rev:0,products,orders:[],lots:[],log:[]})
export const product=(s,id)=>s.products.find(p=>p.id===Number(id))
export function reserved(s,id){
 return (s.breaks||[]).filter(x=>x.pid===id&&!x.status).length+s.lots.filter(l=>l.pid===id&&!l.status).reduce((n,l)=>n+l.qty,0)+s.orders.filter(o=>!o.status).reduce((n,o)=>n+o.lines.filter(l=>l.pid===id).reduce((m,l)=>m+l.qty,0),0)
}
export const free=(s,p)=>p.q==null?null:p.q-reserved(s,p.id)
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
function number(n,min=1,max=100000000){need(Number.isSafeInteger(n)&&n>=min&&n<=max,'Revise os valores e quantidades.');return n}
function text(t,max=150){need(typeof t==='string'&&t.trim()&&t.length<=max,'Preencha todos os campos obrigatórios.');return t.trim()}
export function apply(before,a,now=Date.now()){
 need(a.rev===before.rev,'Os dados mudaram. Atualize a página e confira novamente.')
 const s=structuredClone(before),id=++s.rev
 let p=product(s,a.pid)
 function log(type,p,delta=0,note=''){
  s.log.unshift({id,time:now,type,pid:p.id,name:p.name,delta,q:p.q,free:free(s,p),note})
 }
 function order(lines,buyer,channel,lot=null){
  for(const line of lines)line.cost=product(s,line.pid).cost??null
  s.orders.unshift({id,lines,buyer,channel,lot,time:now,payment:a.payment,expires:now+(s.rules?.hours??24)*3600000})
  for(const line of lines)log('Reserva',product(s,line.pid),0,'Pedido #'+id+' · '+line.qty+' un.')
 }
 const ops=cmd=>operate(s,cmd,{need,text,number,now,id,log,free,product})
 if(a.type.startsWith('ops-'))ops(a)
 else if(a.type==='offers'){
  number(a.lines.length,1,500)
  for(const [i,line] of a.lines.entries()){
   const o={id:id*10000+i,batch:id,time:now,qty:number(line.qty),buyer:text(a.buyer,60),price:number(line.price),image:line.image||''}
   for(const k of ['dex','name','edition','number','lang','finish','cond'])o[k]=text(line[k],210)
   ;(s.offers??=[]).unshift(o)
  }
 }else if(a.type==='offer'){
  const offer={id,time:now,qty:number(a.qty,1,9999),price:number(a.price),buyer:text(a.buyer,60)}
  for(const k of ['dex','name','edition','number','lang','finish','cond'])offer[k]=text(a[k],210)
  ;(s.offers??=[]).unshift(offer)
 }else if(a.type==='review'){
  const offer=s.offers?.find(o=>o.id===a.id)
  need(offer&&!offer.status,'Proposta já avaliada.')
  offer.status=a.approve?'A conferir':'Recusada'
 }else if(a.type==='variant'){
  const dex=text(a.dex),lang=text(a.lang),finish=text(a.finish),cond=text(a.cond)
  need(!s.products.some(x=>x.dex===dex&&x.lang===lang&&x.finish===finish&&x.cond===cond),'Versão já cadastrada. Use a entrada no estoque.')
  const cost=a.cost===null?null:number(a.cost,0)
  const image=String(a.image||'')
  need(!image||corpusUrl(image)||/^https:\/\/assets\.tcgdex\.net\/[a-zA-Z0-9./_%!~-]+\/low\.webp$/.test(image)||/^fotos\/\d+\.(jpg|png|avif|webp)$/.test(image),'Imagem inválida.')
  const sku='MX-V'+id
  need(!s.products.some(x=>x.sku.toUpperCase()===sku),'SKU reservado em uso.')
  p={id:1000000+id,dex,lang,finish,cond,image,sku,cat:['Cartas Avulsas'],stock:'Cadastro',name:text(a.name,210),edition:text(a.edition),number:text(a.number),rarity:String(a.rarity||'').slice(0,120),price:number(a.price),cost,q:number(a.qty,0,99999),location:String(a.location||'').slice(0,80)}
  s.products.unshift(p);log('Cadastro',p,p.q,sku+' · '+finish)
 }else if(a.type==='product'){
  let creating=!p
  if(creating){need(!a.pid,'Produto inválido');p={id:1000000+id,q:number(a.qty,0,9999999),stock:'Cadastro',cat:[],image:''};s.products.unshift(p)}
  let prev=p.price,sku=text(a.sku,55)
  need(!s.products.some(x=>x!==p&&x.sku.toLowerCase()===sku.toLowerCase()),'SKU já cadastrado.')
  if(a.image){need(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(a.image)&&a.image.length<350000,'Foto inválida.');p.image=a.image}
  for(const k of ['edition','number','lang','cond','location','rarity','finish'])p[k]=String(a[k]||'').slice(0,120)
  p.cat=[...new Set([text(a.category,90),...p.cat.slice(1)])]
  Object.assign(p,{name:text(a.name,210),sku,price:number(a.price),cost:a.cost===null?null:number(a.cost,0),min:number(a.min,0),hidden:!!a.hidden})
  if(p.dex)need(!s.products.some(x=>x!==p&&x.dex===p.dex&&x.lang===p.lang&&x.cond===p.cond&&x.finish===p.finish),'Versão já cadastrada.')
  if(a.checked)p.flag=''
  if(prev&&prev!==p.price)(p.history??=[]).unshift({time:now,amount:p.price,origin:'Venda · antes '+(prev/100).toFixed(2)})
  log(creating?'Cadastro':'Edição',p,creating?p.q:0,prev&&prev!==p.price?'R$ '+(prev/100).toFixed(2)+' → '+(p.price/100).toFixed(2):sku)
 }else if(a.type==='move'){
  need(p,'Produto não encontrado');let old=p.q
  need(old!=null||a.kind==='Contagem','Faça a primeira contagem antes de movimentar.')
  need(['Contagem','Entrada','Saída'].includes(a.kind),'Tipo inválido')
  const n=number(a.qty,a.kind==='Contagem'?0:1,9999999)
  p.q=a.kind==='Contagem'?n:old+(a.kind==='Entrada'?n:-n)
  need(free(s,p)>=0,'Saldo insuficiente ou reservado.')
  log(a.kind,p,old==null?null:p.q-old,text(a.note))
 }else if(a.type==='order'){
  need(a.lines.length>0&&new Set(a.lines.map(l=>l.pid)).size===a.lines.length,'Verifique o pedido.')
  order(a.lines.map(l=>{
   let item=product(s,number(l.pid));need(item&&!item.hidden&&free(s,item)>=number(l.qty),'Quantidade indisponível para '+item?.name)
   const base=l.qty*item.price
   return {pid:item.id,qty:l.qty,amount:a.payment==='Pix'?Math.round(base*(100-(s.rules?.pix??5))/100):base}
  }),text(a.buyer,60),text(a.channel,40))
 }else if(a.type==='settle'){
  let o=s.orders.find(o=>o.id===a.id)
  need(o&&!o.status,'Pedido já processado.')
  if(a.paid){need(!expired(o),'Reserva vencida. Libere o saldo e refaça o pedido.');ops({type:'ops-pay',id:o.id,amount:a.credit||0});o.stage='Em separação'}
  o.status=a.paid?'Pago':'Cancelado';o.updated=now
  for(const l of o.lines){
   let x=product(s,l.pid);if(a.paid){x.q-=l.qty;if(pre(x)){const n=Math.min(l.qty,x.received||0);x.received=(x.received||0)-n;l.wait=l.qty-n}}
   log(a.paid?'Venda':'Liberação',x,a.paid?-l.qty:0,'Pedido #'+o.id)
  }
 }else if(a.type==='lot'){
  need(p&&!pre(p)&&!p.hidden&&number(a.qty)<=free(s,p),'Sem saldo livre.')
  const start=now+number(a.delay,0,43200)*60000
  s.lots.unshift({id,pid:p.id,qty:a.qty,open:number(a.open),step:number(a.step),start,end:start+number(a.duration,1,43200)*60000,bids:[]})
  log('Lote reservado',p,0,'Leilão #'+id+' · '+a.qty+' un.')
 }else if(['bid','close','cancel'].includes(a.type)){
  const l=s.lots.find(x=>x.id===a.id)
  need(l&&!l.status,'Lote já encerrado.')
  p=product(s,l.pid)
  if(a.type==='bid'){
   need(l.start<=now&&now<l.end,'O lote não está aberto.')
   need(number(a.amount)>=(l.bids.length?l.bids[0].amount+l.step:l.open),'Lance abaixo do mínimo.')
   l.bids.unshift({buyer:text(a.buyer,60),amount:a.amount,time:now});l.end=Math.max(l.end,now+30000)
   log('Lance',p,0,'Lote #'+l.id+' · R$ '+(a.amount/100).toFixed(2))
  }else{
   if(a.type==='close')need(l.start<=now,'Lote agendado.')
   if(a.type==='cancel')need(!l.bids.length,'Há lances registrados.')
   l.status=a.type==='cancel'?'Cancelado':l.bids.length?'Arrematado':'Sem lances'
   l.closed=now
   if(l.status==='Arrematado')order([{pid:p.id,qty:l.qty,amount:l.bids[0].amount}],l.bids[0].buyer,'Leilão',l.id)
   log(l.status,p,0,'Leilão #'+l.id)
  }
 }else if(a.type==='quote'){
  need(p,'Produto inválido')
  p.quote={amount:number(a.amount),origin:text(a.origin),time:now}
  ;(p.history??=[]).unshift({...p.quote})
  log('Referência',p,0,p.quote.origin+' · R$ '+(a.amount/100).toFixed(2))
 }else throw Error('Ação inválida.')
 for(const item of s.products)need(item.q==null||free(s,item)>=0,'Quantidade comprometida.')
 return s
}
