import {sum,pre,sealed,digital,threshold,balance,total,pending,expired,day} from './operations.mjs'
import {idOf} from './database.mjs'
export function workspace(api){
 const {b,e,money,dt,modal,commit,toast,heading,metrics,tag,goods,avail,summary,number,fields,cash,select,submit,render,go,examples,demo}=api
 const state=api.state
 const button=(label,act,id='',cl='')=>b(label,'op-'+act,id,cl)
 const box=(name,body)=>'<section class="box"><h2>'+e(name)+'</h2>'+body+'</section>'
 const line=(label,right='')=>'<div class="line"><div class="grow">'+label+'</div>'+right+'</div>'
 const note=t=>'<p>'+e(t)+'</p>'
 const wrap=t=>'<div class="actions">'+t+'</div>'
 const form=(id,content,label,arg='')=>'<form id="op-'+id+'" data-id="'+e(arg)+'">'+content+submit(label)+'</form>'
 const byBuyer=buyer=>o=>o.buyer===buyer
 const names=()=>[...new Set(['orders','ledger','interests','offers'].flatMap(k=>(state()[k]||[]).map(o=>o.buyer)))]
 const buyerInput=(v='')=>fields('buyer','Cliente fictício',v,'text','required list="people" maxlength="60"','full')+'<datalist id="people">'+names().map(n=>'<option value="'+e(n)+'"></option>').join('')+'</datalist>'
 const paid=()=>state().orders.filter(o=>o.status==='Pago')
 const value=orders=>sum(orders.map(total))
 const cost=l=>l.box?l.costTotal:l.cost==null?null:l.cost*l.qty
 const profit=orders=>sum(orders.flatMap(o=>o.lines.map(l=>cost(l)==null?0:l.amount-cost(l))))
 const expense=since=>sum((state().expenses||[]).filter(x=>x.time>=since).map(x=>x.amount))
 const low=p=>avail(p)>0&&avail(p)<=threshold(state(),p)
 const qty=list=>sum(list.map(avail)).toLocaleString('pt-BR')
 const fmt=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})
 const skuSelect=ls=>'<label class="full">Produto<select name="pid" required>'+ls.map(p=>'<option value="'+p.id+'">'+e(p.sku+' · '+p.name)+'</option>').join('')+'</select></label>'
 const blank='<p>Nenhum registro nesta seleção.</p>'
 let tab='Pendentes'
 const demoLink=()=>button(demo?'Demo local · dados fictícios · opções':'Piloto local · abrir demonstração','demo','','testMode')
 function inventory(){
  const s=state(),a=s.products,known=a.filter(p=>p.q!=null)
  return metrics([['Físico livre',qty(known.filter(p=>!digital(p)&&!pre(p))),'Pronta entrega'],['Códigos',qty(known.filter(digital)),'Digitais livres'],['Pré-venda',qty(known.filter(pre)),'Cotas disponíveis'],['A receber',sum((s.purchases||[]).map(o=>o.qty-o.received)),'Compras em aberto']])+wrap(['Reservados','Baixo estoque','Saldo desconhecido','Revisar cadastro','Encomendas'].map((f,i)=>b(f+' · '+[sum(a.map(api.held)),a.filter(low).length,a.length-known.length,a.filter(x=>x.flag).length,a.filter(x=>x.stock==='Encomenda').length][i],'review',f,'tiny')).join(''))+'<br>'
 }
 function dashboard(){
  const s=state(),now=Date.now(),since=now-30*day,orders=paid().filter(o=>(o.updated||o.time)>=since),gross=value(orders),gain=profit(orders),open=s.orders.filter(o=>!o.status),packing=paid().filter(o=>o.stage!=='Concluído'),due=s.lots.filter(l=>!l.status&&l.end<=now)
  const bars=Array.from({length:6},(_,i)=>{
   const end=now-(5-i)*30*day,start=end-30*day,list=paid().filter(o=>(o.updated||o.time)>start&&(o.updated||o.time)<=end)
   return {end,sales:value(list),gain:profit(list)}
  }),max=Math.max(...bars.map(x=>x.sales),1)
  const chart='<div class="chart">'+bars.map(r=>'<div><small>'+money(r.sales).split(',')[0]+'</small><div class="column"><i style="height:'+r.sales/max*100+'%"></i><i style="height:'+Math.max(0,r.gain)/max*100+'%"></i></div><small>'+fmt(r.end)+'</small></div>').join('')+'</div>'
  const tasks=[
   [open.length,'Aguardando pagamento','orders',open.filter(expired).length+' vencidos'],
   [packing.length,'Expedição','shipping',packing.filter(pending).length+' em pré-venda'],
   [due.length,'Leilões para encerrar','lots','Conferir lances'],
   [(s.offers||[]).filter(o=>!['Concluída','Recusada'].includes(o.status)).length,'Cartas para avaliar','offers','Recompra'],
   [s.products.filter(low).length,'Estoque baixo','stock','Repor'],
   [s.products.filter(x=>x.flag||x.q==null).length,'Cadastros para conferir','audit','Saldo ou ficha']
  ]
  return heading('Visão geral',b('Escanear lote','go','scan')+b('+ Nova venda','go','shop','primary'),'Últimos 30 dias · '+orders.length+' pedidos pagos')+
   metrics([['Vendas',money(gross),'Inclui crédito da loja'],['Lucro bruto¹',money(gain),gross?'Margem de '+(gain/gross*100).toFixed(1).replace('.',',')+'%':'Sem vendas'],['Despesas',money(expense(since)),'Operacionais'],['A receber',money(value(open)),open.length+' reservas']])+
   '<div class="duo">'+box('Histórico de vendas','<p>Períodos de 30 dias até a data indicada</p>'+chart+'<div class="legend"><span>Vendas</span><span>Lucro bruto positivo</span></div><hr>'+line('Resultado estimado¹','<b>'+money(gain-expense(since))+'</b>')+b('Ver financeiro','go','finance','bare'))+
   box('Para resolver',tasks.map(([n,t,v,h])=>b('<strong>'+n+'</strong><span class="grow">'+t+'</span><small>'+h+' ›</small>',v==='stock'||v==='audit'?'review':'go',v==='stock'?t:v==='audit'?'A conferir':v,'task')).join(''))+'</div>'+
   box('Últimas reservas',open.slice(0,4).map(o=>line(e('#'+o.id+' · '+o.buyer)+'<br><small>'+e(o.channel)+' · '+dt(o.time)+'</small>',button(money(total(o)),'pay',o.id))).join('')||blank)+note('¹ Itens sem custo informado ficam fora do lucro. Resultado antes de taxas e impostos.')
 }
 function orders(){
  const statuses=['Pendentes','Pagos','Cancelados','Todos'],list=state().orders.filter(o=>[!o.status,o.status==='Pago',o.status==='Cancelado',true][statuses.indexOf(tab)])
  return heading('Pedidos',b('Expedição','go','shipping')+b('Nova venda','go','shop','primary'),'Uma reserva vence no prazo configurado. Libere manualmente as vencidas.')+wrap(statuses.map(t=>button(t,'tab',t,tab===t?'primary tiny':'tiny')).join(''))+'<br>'+(list.map(o=>box('#'+o.id+' · '+o.buyer,tag(o.status||(expired(o)?'Prazo vencido':'Reservado'),o.status?'':'warning')+'<p>'+dt(o.time)+' · '+e(o.channel)+' · '+e(o.payment||'A combinar')+(!o.status&&o.expires?'<br>Vencimento em '+dt(o.expires):'')+'</p>'+lines(o)+line('<b>Total '+money(total(o))+'</b>',o.credit?'Crédito usado '+money(o.credit):'')+(!o.status?wrap(b(expired(o)?'Liberar reserva':'Cancelar','cancelOrder',o.id)+(!expired(o)?button('Confirmar pagamento','pay',o.id,'primary'):'')):note(o.stage||'')))).join('')||blank)
 }
 function lines(o){return o.lines.map(l=>line(summary(goods(l.pid))+(l.box?note(l.cards):'')+(l.wait?note('Aguardando '+l.wait+' un.'):'') ,l.qty+' un.<br>'+money(l.amount))).join('')}
 function shipping(){
  const list=paid().filter(o=>o.stage!=='Concluído'),groups=new Map()
  for(const o of list){
   const key=JSON.stringify([o.buyer,pending(o)?'Pré-venda':o.stage||'Em separação',o.tracking||''])
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(o)
  }
  return heading('Expedição',b('Ver pedidos','go','orders'),'Pedidos do mesmo cliente e etapa podem seguir no mesmo pacote.')+([...groups.entries()].map(([key,rows])=>{
   const [buyer,stage,track]=JSON.parse(key)
   return box(buyer,tag(stage)+note(track)+form('ship',rows.map(o=>'<div class="full"><label><input type="checkbox" checked name="order" value="'+e(o.id)+'"> Pedido #'+e(o.id)+'</label>'+lines(o)+'</div>').join('')+(stage==='Separado'?select('stage','Destino',['Retirada','Enviado'])+fields('tracking','Rastreio para envio'):'<input type="hidden" name="stage" value="'+(stage==='Em separação'?'Separado':'Concluído')+'">'),stage==='Pré-venda'?'Ver recebimentos':stage==='Em separação'?'Marcar como separado':stage==='Separado'?'Confirmar destino':'Concluir entrega',buyer).replace('id="op-ship"','data-op="ship" data-stage="'+stage+'"'))
  }).join('')||blank)+box('Entregues',paid().filter(o=>o.stage==='Concluído').slice(0,10).map(o=>line(e('#'+o.id+' · '+o.buyer),e(o.tracking||'Concluído'))).join('')||blank)
 }
 function purchases(){
  const s=state(),list=s.purchases||[]
  return heading('Compras e pré-vendas',button('+ Nova compra','purchase','','primary'),'A compra registra a previsão. Só o recebimento dá entrada.')+box('Fornecedores',list.map(x=>line('<b>'+e(x.supplier)+'</b>'+note(goods(x.pid).name)+'<small>'+e(x.due.split('-').reverse().join('/'))+' · '+x.received+' de '+x.qty+' · '+money(x.qty*x.cost)+'</small>',x.status?tag(x.status):button('Receber','receive',x.id))).join('')||blank)+box('Pré-venda',note('A cota de venda é separada do físico. Entregas são alocadas aos pedidos pagos mais antigos primeiro. Edite a cota em Movimentar.')+s.products.filter(pre).map(p=>line(summary(p)+note((avail(p)??'—')+' cotas livres · '+(p.received||0)+' recebidas livres · '+sum(paid().flatMap(o=>o.lines.filter(l=>l.pid===p.id).map(l=>l.wait||0)))+' a entregar'),b('Cota','move',p.id,'tiny'))).join(''))+box('Sugestões de reposição',s.products.filter(p=>low(p)||avail(p)===0).map(p=>line(summary(p),button('Comprar','purchase',p.id))).join('')||blank)
 }
 function breaks(){
  return heading('Box Break',button('Reservar caixa','box','','primary'),'Uma caixa por evento. Ao distribuir, cada participante recebe um pedido pago com suas cartas.')+((state().breaks||[]).map(x=>box('Break #'+x.id,summary(goods(x.pid))+note(x.players.length+' de '+x.slots+' vagas · '+money(x.price)+' por vaga · '+money(x.price*x.players.filter(v=>v.paid).length)+' confirmados')+x.players.map((v,i)=>line(e((i+1)+' · '+v.buyer)+note(v.cards||'Sem cartas atribuídas'),x.status?tag(x.status):button(v.paid?'Pago · editar':'Pendente','slot',x.id+'-'+i))).join('')+(x.status?tag(x.status):wrap((x.players.length<x.slots?button('+ Vaga','slot',x.id+'-'+x.players.length):'')+button('Distribuir','finish',x.id,'primary')+button('Cancelar','abort',x.id))))).join('')||blank)
 }
 function clients(){
  const s=state()
  return heading('Clientes',button('Lançar crédito','credit','','primary'),'Use apenas apelidos fictícios. O crédito é vinculado ao nome exato.')+box('Carteiras',names().map(n=>line('<b>'+e(n)+'</b>'+note(s.orders.filter(byBuyer(n)).length+' pedidos · '+(s.interests||[]).filter(byBuyer(n)).length+' interesses'),button(money(balance(s,n))+' ›','client',n))).join('')||blank)
 }
 const entries=a=>a.map(v=>line(e(v.note)+'<br><small>'+dt(v.time)+'</small>',money(v.amount))).join('')||blank
 function finance(){
  const s=state(),list=paid(),gross=value(list),gain=profit(list),spent=expense(0),credits=sum(list.map(x=>x.credit||0))
  return heading('Financeiro',button('Lançar despesa','expense','','primary'),'Todo o período · valores simulados')+metrics([['Vendas',money(gross),list.length+' pedidos pagos'],['Custo das vendas',money(sum(list.flatMap(o=>o.lines.map(l=>cost(l)||0)))),'Custos conhecidos'],['Lucro bruto',money(gain),'Exclui itens sem custo'],['Resultado',money(gain-spent),'Antes de impostos e taxas']])+box('Conciliação',line('Pagamento externo',money(gross-credits))+line('Crédito utilizado',money(credits))+line('Crédito em aberto',money(sum((s.ledger||[]).map(x=>x.amount))))+line('Despesas',money(spent))+line('Compras recebidas',money(sum((s.purchases||[]).map(x=>x.cost*x.received))))+line('Vendas sem custo cadastrado',money(sum(list.flatMap(o=>o.lines.filter(l=>cost(l)==null).map(l=>l.amount))))))+box('Despesas operacionais',entries(s.expenses||[]))+box('Recompras em dinheiro',entries(s.outlays||[]))
 }
 function insights(){
  const s=state(),map=new Map(),wants=new Map()
  for(const o of paid())if((o.updated||o.time)>Date.now()-90*day)for(const l of o.lines){
   const r=map.get(l.pid)||{n:0,gain:0}
   r.n+=l.box?0:l.qty;r.gain+=cost(l)==null?0:l.amount-cost(l);map.set(l.pid,r)
  }
  for(const v of s.interests||[]){
   const key=JSON.stringify([v.dex,v.lang,v.cond,v.finish,v.budget])
   wants.set(key,{...v,qty:(wants.get(key)?.qty||0)+v.qty})
  }
  const cold=s.products.filter(p=>!map.has(p.id)&&avail(p)>0&&!pre(p)&&!digital(p)).sort((a,b)=>b.price*avail(b)-a.price*avail(a))
  return box('Demanda por carta',note('Interesses registrados, descontando as cópias disponíveis da edição.')+([...wants.values()].map(v=>({...v,need:Math.max(0,v.qty-sum(s.products.filter(p=>(idOf(p)===v.dex||'sku-'+p.id===v.dex)&&!p.hidden&&(!v.lang||v.lang===p.lang)&&(!v.cond||v.cond===p.cond)&&(!v.finish||v.finish===p.finish)&&(!v.budget||v.budget>=p.price)).map(avail)))})).sort((a,b)=>b.need-a.need).map(v=>line(e([v.name,v.lang,v.finish,v.cond,v.budget?'até '+money(v.budget):''].filter(Boolean).join(' · '))+note(v.qty+' solicitadas · faltam '+v.need),v.dex.startsWith('sku-')?b('Produto','info',v.dex.slice(4),'tiny'):b('Ver carta','dx-card',v.dex,'tiny'))).join('')||blank))+box('Saídas nos últimos 90 dias',[...map.entries()].sort((a,b)=>b[1].n-a[1].n).slice(0,10).map(([id,r])=>line(summary(goods(id)),r.n+' un. · lucro '+money(r.gain))).join('')||blank)+box('Sem vendas registradas em 90 dias',note(cold.length+' produtos · dez maiores saldos em valor de venda')+cold.slice(0,10).map(p=>line(summary(p),b(money(p.price*avail(p)),'info',p.id,'tiny'))).join(''))
 }
 function settings(){
  const r=state().rules||{}
  return heading('Preferências')+box('Regras da loja',form('rules',number('low','Mínimo geral',r.low??2,0)+number('card','Mínimo de avulsas',r.card??0,0)+number('hours','Reserva em horas',r.hours??24)+number('pix','Desconto Pix (%)',r.pix??5,0)+select('category','Mínimo específico',['',...new Set(state().products.map(p=>p.cat[0]))])+number('minimum','Mínimo da categoria',2,0)+ '<div class="full">'+Object.entries(r.categories||{}).map(([k,v])=>line(e(k),v+' un.')).join('')+'</div>','Salvar regras')+note('Valem para novas reservas. O mínimo da ficha individual tem prioridade.'))+box('Ambiente local',demoLink()+note('Troque o visual no topo. A demonstração é compartilhada pelos três visuais neste navegador.'))
 }
 function meta(){
  return heading('Meta & decks','','18 listas de 60 cartas · recorte do Limitless de 23/12/2026')+'<div class="cards">'+examples.decks.map((d,i)=>box(d.name,note(d.place+'º lugar · '+sum(Object.entries(d.cards).map(([id,n])=>Math.min(n,sum(state().products.filter(p=>idOf(p)===id&&!p.hidden).map(avail)))))+' de 60 disponíveis na edição exata')+wrap(button('Ver no álbum','deck',i,'primary')+'<a href="https://play.limitlesstcg.com/tournament/'+e(d.event)+'/standings" target="_blank" rel="noopener">Torneio ↗</a>'))).join('')+'</div>'
 }
 async function act(k,arg){
  const s=state(),id=Number(arg),[bid,i]=arg.split('-').map(Number)
  switch(k){
   case 'demo':
    return modal('Ambiente de teste',note('Nenhuma cobrança ou mensagem é enviada. As mudanças ficam neste navegador. Use apenas dados fictícios.')+wrap((demo?button('Exportar teste','backup')+button('Restaurar demonstração','reset','','primary'):'')+button(demo?'Voltar aos dados do piloto':'Iniciar demonstração','switch')))
   case 'backup':{
    const file=document.createElement('a')
    file.download='maximux-simulacao.json'
    file.href=URL.createObjectURL(new Blob([JSON.stringify(api.backup())],{type:'application/json'}))
    file.click();setTimeout(()=>URL.revokeObjectURL(file.href),2000);return
   }
   case 'reset':if(confirm('Restaurar o exemplo nas três versões? Só os testes da demonstração neste navegador serão apagados.'))api.reset();return
   case 'switch':location.href='?tema='+api.theme()+'&demo='+(demo?'0':'1')+'#dashboard';return
   case 'deck':sessionStorage.setItem(api.transfer,JSON.stringify(examples.decks[id]));go('album');return
   case 'tab':tab=arg;render();return
   case 'pay':{
    const o=s.orders.find(x=>x.id===id)
    if(expired(o))return modal('Reserva vencida',note('Libere a reserva e refaça o pedido.')+b('Liberar reserva','cancelOrder',id))
    return modal('Confirmar pagamento',note(o.buyer+' · '+money(total(o))+' · crédito disponível '+money(balance(s,o.buyer)))+form('pay',cash('credit','Usar crédito (R$)',0,false)+'<strong class="full" id="remain" data-total="'+total(o)+'">A pagar '+money(total(o))+'</strong>','Simular pagamento',id))
   }
   case 'purchase':return modal('Compra de fornecedor',form(k,skuSelect(s.products.filter(x=>!digital(x)).sort((a,b)=>(b.id===id)-(a.id===id)))+fields('supplier','Fornecedor','','text','required')+fields('due','Previsão','','date','required')+number('qty','Quantidade',1)+cash('cost','Custo unitário',goods(id)?.cost),'Registrar compra'))
   case 'receive':{
    const x=s.purchases.find(o=>o.id===id)
    return modal('Recebimento',summary(goods(x.pid))+form(k,number('qty','Recebidas agora',x.qty-x.received),'Dar entrada',id))
   }
   case 'box':return modal('Novo Box Break',form(k,skuSelect(s.products.filter(p=>sealed(p)&&avail(p)>0&&!p.hidden))+number('slots','Vagas',6)+cash('price','Preço por vaga'),'Reservar uma caixa'))
   case 'slot':{
    const v=s.breaks.find(x=>x.id===bid).players[i]
    return modal('Vaga '+(i+1),form(k,buyerInput(v?.buyer)+fields('cards','Cartas recebidas',v?.cards,'text','maxlength=500','full')+'<label class="full"><input type="checkbox" name="paid" '+(v?.paid?'checked':'')+'> Pagamento confirmado</label>','Salvar participante',arg))
   }
   case 'finish':case 'abort':if(confirm(k==='finish'?'Baixar uma caixa e gerar os pedidos?':'Cancelar, desfazer pagamentos simulados e liberar a caixa?'))await commit({type:'ops-finish',id,cancel:k==='abort'});return
   case 'client':return modal(arg,tag('Crédito '+money(balance(s,arg)))+button('Adicionar crédito','credit',arg)+'<h3>Extrato</h3>'+entries((s.ledger||[]).filter(byBuyer(arg)))+'<h3>Interesses</h3>'+((s.interests||[]).filter(byBuyer(arg)).map(x=>line(e([x.name,x.lang,x.finish,x.cond,x.budget?money(x.budget):''].filter(Boolean).join(' · ')),x.qty+' un.')).join('')||blank)+'<h3>Pedidos</h3>'+s.orders.filter(byBuyer(arg)).map(o=>line(e('#'+o.id+' · '+(o.status||'Aberto')),money(total(o)))).join(''))
   case 'credit':case 'expense':return modal(k==='credit'?'Crédito na loja':'Nova despesa',form(k,(k==='credit'?buyerInput(arg):'')+fields('note','Motivo','','text','required')+cash('amount','Valor (R$)'),'Registrar'))
   case 'copy':await navigator.clipboard.writeText(document.querySelector('#estimate').value);toast('Orçamento copiado');return
   case 'estimate':{
    const f=document.querySelector('#order'),pay=f.elements.payment.value
    api.keepCart(Object.fromEntries(new FormData(f)))
    const rows=Object.entries(api.bag()),pix=pay==='Pix',amount=([id,n])=>Math.round(goods(id).price*n*(pix?100-(s.rules?.pix??5):100)/100)
    const copy=['MaximuX TCG · SIMULAÇÃO',f.elements.buyer.value,...rows.map(([id,n])=>{const p=goods(id);return [n+' × '+p.name,p.edition,p.number,p.lang,p.cond,p.finish,money(amount([id,n])),p.image?new URL(p.image,location.href).href.replace(/^data:.*/,''):''].filter(Boolean).join(' · ')}),'Total '+money(sum(rows.map(amount)))+' · '+pay,'Válido até '+dt(Date.now()+(s.rules?.hours??24)*3600000)+' · sem reserva ou cobrança'].join('\n')
    return modal('Orçamento para WhatsApp','<textarea id="estimate" rows="10">'+e(copy)+'</textarea>'+wrap(button('Copiar texto','copy','','primary')+b('Voltar à sacola','cart'))+note('Revise o texto antes de copiar. Nada será enviado.'))
   }
  }
 }
 async function save(f,a){
  const k=f.dataset.op||f.id.slice(3),arg=f.dataset.id,id=Number(arg),cmd={...a,type:'ops-'+k,id}
  for(const key of ['qty','pid','slots','low','card','hours','pix','minimum'])if(key in a)cmd[key]=Number(a[key])
  for(const key of ['cost','price','amount','credit'])if(key in a)cmd[key]=Math.round(a[key]*100)
  if(k==='slot')[cmd.id,cmd.index]=arg.split('-').map(Number)
  if(k==='pay'){cmd.type='settle';cmd.paid=true}
  if(k==='ship'){
   if(f.dataset.stage==='Pré-venda')return go('purchases')
   cmd.buyer=arg
   cmd.ids=new FormData(f).getAll('order').map(x=>x.startsWith('B')?x:+x)
   if(!cmd.ids.length)throw Error('Marque um pedido.')
  }
  if(k==='rules'&&!cmd.category)delete cmd.category
  await commit(cmd)
 }
 document.addEventListener('input',ev=>{
  if(ev.target.name==='credit'&&document.querySelector('#remain')){
   const el=document.querySelector('#remain');el.textContent='A pagar '+money(Number(el.dataset.total)-Math.round(ev.target.value*100))
  }
 })
 return {dashboard,orders,inventory,purchases,shipping,breaks,clients,finance,insights,settings,meta,act,save,buyerInput,demoLink}
}
