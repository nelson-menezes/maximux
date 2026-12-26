const shopArea=document.documentElement.dataset.area==='loja'
const customerPages=new Set(['shop','camera','album','meta','auction'])
const home=shopArea?'shop':'dashboard'
const route=()=>location.hash.slice(1)||home
// Preserve storefront links sent before the two entry points were split.
if(!shopArea&&customerPages.has(route())){
 location.replace('../loja/'+location.search+location.hash)
 await new Promise(()=>{})
}
const workspace=shopArea?null:(await import('./workspace.mjs?v=real2')).workspace
import {demoState,personalSeed,threshold,pre,digital} from './operations.mjs?v=real2'
import {priceSearch,marketScope,importQuotes,clearPrices} from './market.mjs?v=real2'
import {binder} from './binder.mjs?v=real2'
import {idOf} from './database.mjs?v=real2'
import {apply,initial,free,reserved,product} from './core.mjs?v=real2'
const $=s=>document.querySelector(s),root=$('#app'),dlg=$('dialog'),params=new URLSearchParams(location.search)
const local=location.hostname==='127.0.0.1'&&location.port==='4377',demo=!local&&(params.has('demo')?params.get('demo')==='1':!localStorage.getItem('maximux-piloto-1'))
const key=demo?'mx-training-1':'maximux-piloto-1',personal=demo?'mx-training-album-1':'mx-binder-v1',transfer=demo?'mx-training-transfer':'mx-transfer'
marketScope(key)
const bagKey=key+(shopArea?'-bag':'-counter')
const examples=await (await fetch('examples.json')).json()
const seed=await (await fetch('catalog.json')).json()
function reset(){
 if(!demo)return
 clearPrices()
 localStorage.setItem(key,JSON.stringify(demoState(seed,examples)))
 localStorage.setItem(personal,JSON.stringify(personalSeed(examples)))
 for(const suffix of ['-bag','-counter','-customer','-store'])localStorage.removeItem(key+suffix)
 sessionStorage.removeItem(transfer)
 location.reload()
}
if(demo&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(demoState(seed,examples)))
if(demo&&!localStorage.getItem(personal))localStorage.setItem(personal,JSON.stringify(personalSeed(examples)))
const read=()=>local?fetch('/state',{cache:'no-store'}).then(r=>r.json()):JSON.parse(localStorage.getItem(key))||initial(seed)
let s=await read(),theme=params.get('tema')||localStorage.getItem('mx-theme')||'3',view=route(),query='',cat='',filter='',page=0,bag=JSON.parse(localStorage.getItem(bagKey)||"{}"),photo='',clock,quotes=[],selected,viewBefore='shop'
if(!['1','2','3'].includes(theme))theme='3'
localStorage.setItem('mx-theme',theme)
const money=v=>v==null?'—':(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),dt=v=>new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),val=v=>v==null?'':(v/100).toFixed(2),cents=n=>Math.round(100*Number(n)),sum=a=>a.reduce((x,y)=>x+y,0)
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'),norm=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const paths={stock:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M8 5l9 5',orders:'M4 7h16l1 14H3ZM8 9V6a4 4 0 0 1 8 0v3',lots:'M3 21 14 10M9 5l5-4 8 8-5 5ZM12 21h10',price:'M2 17l7-7 5 5 8-10M15 5h7v7',log:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 7v5l4 2',scan:'M3 8V4h5M16 4h5v4M3 16v4h5M21 16v4h-5M2 12h20M8 8h8v8H8z',shop:'M3 10h18L19 4H5ZM5 10v11h14V10M9 21v-6h6v6',plus:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19 19 5',menu:'M3 5h18M3 12h18M3 19h18',down:'M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5',right:'M4 12h16m-6-6 6 6-6 6',report:'M4 20V9h4v11M10 20V3h4v17M16 20v-7h4v7'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const b=(name,act,arg='',cl='')=>'<button type="button" class="'+cl+'" data-act="'+act+'" data-id="'+e(arg)+'">'+name+'</button>',pic=p=>'<img loading="lazy" alt="" src="'+e(p.image||'marca.png')+'">',tag=(v,c='')=>'<span class="status '+c+'">'+e(v)+'</span>',empty=t=>'<div class="empty">'+e(t)+'</div>'
const goods=id=>product(s,id),avail=p=>free(s,p),held=p=>reserved(s,p.id),cats=()=>[...new Set(s.products.flatMap(p=>p.cat))].sort(),summary=p=>'<div class="product">'+pic(p)+'<div><b>'+e(p.name)+'</b><small>'+e([p.sku,p.lang,p.finish||(idOf(p)?'Acabamento a conferir':''),p.cond,p.location].filter(Boolean).join(' · '))+'</small></div></div>'
const stockTag=p=>!p.hidden&&pre(p)&&avail(p)>0?tag('Pré-venda','warning'):p.hidden?tag('Oculto','neutral'):p.q==null?tag(p.stock==='Encomenda'?'Encomenda':'Conferir','warning'):avail(p)===0?tag(held(p)?'Reservado':'Esgotado','neutral'):avail(p)<=threshold(s,p)?tag('Estoque baixo','warning'):tag('Disponível')
const fields=(n,l,v='',type='text',extra='',wide='')=>'<label class="'+wide+'">'+l+'<input name="'+n+'" type="'+type+'" value="'+e(v)+'" '+extra+'></label>',opts=(ls,v)=>ls.map(k=>'<option '+(v===k?'selected':'')+'>'+e(k)+'</option>').join(''),select=(n,l,a,v='',c='')=>'<label class="'+c+'">'+l+'<select name="'+n+'">'+opts(a,v)+'</select></label>',submit=t=>'<button class="full primary">'+t+'</button>',cash=(k,l,v,required=true)=>fields(k,l,val(v),'number','min="'+(required?'0.01':'0')+'" step=".01" '+(required?'required':'')),number=(k,l,v,min=1)=>fields(k,l,v,'number','step="1" required min="'+min+'"')
function modal(title,body){dlg.innerHTML='<div class="between"><h2>'+e(title)+'</h2>'+b(icon('close'),'close','','bare')+'</div>'+body+'<div id="error" role="alert"></div>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function toast(t){clearTimeout(clock);$('#toast').hidden=false;$('#toast').textContent=t;clock=setTimeout(()=>$('#toast').hidden=true,3100)}
function error(err){if(dlg.open){$('#error').innerHTML='<div class="note warn">'+e(err.message)+'</div>';dlg.scrollTop=dlg.scrollHeight}else toast(err.message)}
async function commit(a){
 if(shopArea&&!['order','bid','offer','offers','ops-interest','ops-trade'].includes(a.type))throw Error('Operação indisponível na loja.')
 if(shopArea&&a.type==='ops-trade'&&(!['Recusada','A conferir'].includes(a.decision)||s.offers?.find(o=>o.id===a.id)?.status!=='Contraproposta'))throw Error('Proposta indisponível.')
 a.rev=s.rev
 if(local){const res=await fetch('/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)}),obj=await res.json();if(!res.ok)throw Error(obj.error);s=obj}
 else await navigator.locks.request(key,()=>{const next=apply(read(),a);localStorage.setItem(key,JSON.stringify(next));s=next})
 dlg.close();render();if(!a.silent)toast(demo?'Salvo na demonstração':'Salvo no piloto')
}
window.onstorage=ev=>{if(!local&&ev.key===key&&!dlg.open){s=read();render()}}
let installPrompt
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installPrompt=ev})
const installButton=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches?'':b(icon('down')+' Instalar app','install')
async function install(){
 if(installPrompt){const prompt=installPrompt;installPrompt=null;await prompt.prompt();return}
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 modal('Instalar MaximuX','<img width="64" alt="" src="../img/app-180.png"><p>'+(ios?'Abra o link no Safari. Toque em Compartilhar → Adicionar à Tela de Início → Adicionar.':'Abra o menu do navegador e escolha Instalar aplicativo ou Adicionar à tela inicial, se disponível.')+'</p><p>O piloto precisa de internet e pode abrir com dados separados do navegador.</p>'+b('Copiar link','copy'))
}
const persist=()=>localStorage.setItem(bagKey,JSON.stringify(bag))
const library=binder({local,initialCard:params.get('carta'),stockItem:p=>{go('stock');query=p.sku;render();info(p)},shopArea,personal,transfer,key,examples,persist,e,b,icon,go,money,dlg,modal,toast,error,commit,avail,render,fields,cash,number,select,submit,state:()=>s,view:()=>view,cart,stockTag,bag:()=>bag,compare})
paths.pos=paths.orders;paths.catalogue=paths.report;paths.offers=paths.orders
Object.assign(paths,{dashboard:paths.report,shipping:paths.stock,purchases:paths.orders,breaks:paths.stock,clients:'M6 21v-2a6 6 0 0 1 12 0v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',finance:paths.price,settings:'M3 6h18M3 12h18M3 18h18M7 3v6M16 9v6M10 15v6'})
const menu={dashboard:'Visão geral',pos:'Balcão',orders:'Pedidos',shipping:'Expedição',stock:'Estoque',scan:'Adicionar carta',catalogue:'Catálogo de cartas',purchases:'Compras e pré-venda',offers:'Recompra',lots:'Leilões',breaks:'Box Break',clients:'Clientes e créditos',price:'Preços',finance:'Financeiro',report:'Indicadores',log:'Movimentações',settings:'Preferências'}
const themePick=()=>'<select aria-label="Visual" class="theme" id="theme">'+['01 · Arena','02 · Original','03 · Atelier'].map((t,j)=>'<option value="'+(j+1)+'" '+(+theme===j+1?'selected':'')+'>'+t+'</option>').join('')+'</select>'
const brand=()=>'<div class="brand" data-act="go" data-id="'+home+'"><img src="marca.png" alt="">MaximuX<i>TCG</i></div>'
const heading=(t,a='',sub='')=>'<div class="pageTitle"><div><h1>'+t+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div><div class="actions">'+a+'</div></div>'
let orderDraft=null
const ops=shopArea?null:workspace({backup:()=>({store:s,album:JSON.parse(localStorage.getItem(personal),(k,v)=>k==='photoRef'?undefined:v),bag}),keepCart:v=>orderDraft=v,e,b,money,dt,modal,commit,toast,heading,metrics:(...args)=>metrics(...args),tag,goods,avail,held,summary,number,fields,cash,select,submit,render,go,examples,demo,state:()=>s,theme:()=>theme,bag:()=>bag,reset,transfer})
const valid=v=>shopArea?customerPages.has(v):Object.hasOwn(menu,v)
if(!valid(view))view=home
const preview=()=>'<a class="previewLink" href="../loja/?tema='+theme+'&amp;demo='+Number(demo)+'#shop" target="_blank" rel="noopener">'+icon('shop')+' Vitrine ↗</a>'
const url=()=>location.pathname+'?tema='+theme+'&demo='+Number(demo)+'#'+view
history.scrollRestoration='manual'
history.replaceState({},'',url())
function go(v){
 if(!valid(v))return
 history.replaceState({cat,filter,query,page,y:scrollY,album:library.snapshot()},'',url())
 view=v;cat=filter=query='';page=0;document.body.classList.remove('menuOpen');dlg.close();history.pushState({},'',url());render();scrollTo(0,0)
}
function render(){
 document.body.dataset.theme=theme
 if(shopArea){shop();return}
 root.innerHTML='<aside>'+brand()+b('Fechar menu','menu','','mob')+'<small>Operação</small>'+Object.entries(menu).map(([k,v])=>b(icon(k)+v,'go',k,k===view?'active':'')).join('')+'<div class="foot">'+installButton()+b(icon('down')+'Exportar CSV','csv')+preview()+'</div></aside><div class="workspace"><div class="toolbar between"><div class="flex">'+b(icon('menu'),'menu','','mob')+'<span class="hideMobile">'+tag(demo?'Demo':'Piloto')+'</span>'+'<span class="muted hideMobile">'+(local?'SQLite local':'Dados deste navegador')+' · Base de 26/12/2026</span></div><div class="flex">'+themePick()+preview()+'</div></div>'+ops.demoLink()+'<section id="main"></section></div>'
 $('#main').innerHTML=({...ops,pos:counter,stock:inventory,lots:()=>lots(false),log:journal,scan:library.panel,catalogue:library.panel,offers:library.panel,price:prices,report:()=>report()+ops.insights()})[view]()
 if(['stock','price','pos'].includes(view))results()
 document.querySelectorAll('table').forEach(t=>{const cols=[...t.querySelectorAll('th')];for(const row of t.tBodies[0].rows)[...row.cells].forEach((td,i)=>td.dataset.label=cols[i]?.textContent||'')})
 tick()
}
const metrics=rows=>'<div class="metrics">'+rows.map(([a,t,m])=>'<div><span class="muted">'+a+'</span><b>'+t+'</b><small>'+m+'</small></div>').join('')+'</div>'
const tools=()=>'<div class="tools"><input type="search" id="query" placeholder="Nome, SKU, edição ou número" value="'+e(query)+'"><select id="cat" aria-label="Categoria"><option value="">Categorias</option>'+opts(cats(),cat)+'</select><select id="filter" aria-label="Situação"><option value="">Todos os saldos</option>'+opts(view==='pos'?['Disponíveis','Físico livre','Códigos digitais','Cotas de pré-venda']:view==='shop'?['Disponíveis','Sem saldo']:['Disponíveis','Físico livre','Códigos digitais','Cotas de pré-venda','Encomendas','A conferir','Baixo estoque','Sem saldo','Saldo desconhecido','Reservados','Revisar cadastro','Com referência','Ocultos'],filter)+'</select></div>'
function inventory(){
 let a=s.products
 return heading('Estoque',b(icon('scan')+' Adicionar carta','go','scan')+b(icon('plus')+' Novo produto','edit',0,'primary'),'Catálogo da MaximuX · '+a.length+' produtos')+ops.inventory()+'<div class="panel">'+tools()+'<div id="rows" class="'+(view==="stock"?"stockTable":"priceTable")+'"></div></div>'+b(icon('down')+' Exportar seleção','csv')+'<p>Os saldos iniciais vêm da vitrine pública. Encomendas sem contagem ficam fora do disponível. Alterações não afetam a loja real.</p>'
}
function filtered(){return s.products.filter(p=>(!cat||p.cat.includes(cat))&&norm([p.name,p.sku,p.edition,p.number,p.lang,p.finish,p.cond,p.location,...p.cat].join(' ')).includes(norm(query))&&(!filter||({'Físico livre':!digital(p)&&!pre(p)&&avail(p)>0,'Códigos digitais':digital(p),'Cotas de pré-venda':pre(p),'Encomendas':p.stock==='Encomenda','A conferir':p.flag||p.q==null,'Disponíveis':avail(p)>0,'Baixo estoque':avail(p)>0&&avail(p)<=threshold(s,p),'Sem saldo':avail(p)===0,'Saldo desconhecido':p.q==null,'Reservados':held(p)>0,'Revisar cadastro':p.flag,'Com referência':p.quote,'Ocultos':p.hidden})[filter]))}
const table=(labels,rows)=>'<div class="table"><table><thead><tr>'+labels.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'
function counter(){
 return heading('Venda de balcão',b('Ver pedidos','go','orders')+b('Revisar venda · '+sum(Object.values(bag)),'cart','','primary'),'Adicione produtos ao pedido ou gere um orçamento.')+'<div class="panel">'+tools()+'<div id="rows"></div></div>'
}
function results(){
 if(view==='pos'){
  const list=filtered().filter(p=>!p.hidden&&avail(p)>0)
  $('#rows').innerHTML='<div class="counter">'+(list.slice(0,16*(page+1)).map(p=>'<div class="line"><div class="grow">'+summary(p)+'</div><strong>'+money(p.price)+'</strong>'+b(bag[p.id]?'Adicionar · '+bag[p.id]:'Adicionar','add',p.id,'tiny')+'</div>').join('')||empty('Nenhum produto disponível.'))+(list.length>16*(page+1)?b('Mostrar mais','page',page+1):'')+'</div>'
  return
 }
 let a=filtered(),pr=view==='price',n=15
 if(page*n>=a.length)page=0
 $('#rows').innerHTML=(a.length?table(pr?['Produto','Loja','Referência','Diferença','Consulta']:['Produto','Livre','Preço','Reserva','Saldo','Situação','Ações'],a.slice(page*n,page*n+n).map(p=>'<tr data-act="'+(pr?'quote':'info')+'" data-id="'+p.id+'"><td>'+summary(p)+'</td>'+(pr?'<td>'+money(p.price)+'</td><td>'+money(p.quote?.amount)+'</td><td>'+(p.quote?money(p.price-p.quote.amount):'—')+'</td><td>'+b('Comparar','quote',p.id,'tiny')+'</td>':'<td><b>'+(avail(p)??'—')+'</b></td><td>'+money(p.price)+'</td><td>'+held(p)+'</td><td>'+(p.q??'—')+'</td><td>'+stockTag(p)+'</td><td>'+b('Movimentar','move',p.id,'tiny')+'</td>')+'</tr>').join('')):empty('Nenhum produto encontrado.'))+'<div class="between pager"><small>'+a.length+' produtos · Página '+(page+1)+' de '+Math.max(1,Math.ceil(a.length/n))+'</small><div class="flex">'+(page?b('Anterior','page',page-1,'tiny'):'')+((page+1)*n<a.length?b('Próxima','page',page+1,'tiny'):'')+'</div></div>'
 document.querySelectorAll('.priceTable td').forEach((td,i)=>td.dataset.label=['Produto','Loja','Referência','Diferença','Consulta'][i%5])
}
function info(p){
 modal('Ficha do produto',pic(p).replace('<img','<img class="preview"')+'<h3>'+e(p.name)+'</h3><p>'+e([p.sku,...p.cat,p.number,p.edition,p.cond,p.lang,p.finish,p.rarity,p.location].filter(Boolean).join(' · '))+'</p><div class="between"><b class="big">'+money(p.price)+'</b>'+stockTag(p)+'</div><p>'+(pre(p)?'Cota ':'Saldo ')+(p.q??'não informado')+' · Reservas '+held(p)+' · Livre '+(avail(p)??'—')+'</p>'+(p.flag?'<p class="note warn">'+e(p.flag)+'</p>':'')+'<div class="actions">'+b('Editar','edit',p.id)+b('Movimentar','move',p.id,'primary')+b('Comparar preço','quote',p.id)+(idOf(p)?b('Ver variações','dx-card',idOf(p)):'')+(avail(p)>0&&!p.hidden?b('Vender','sell',p.id)+(pre(p)?'':b('Abrir leilão','lot',p.id)):'')+'</div><hr><p>'+e(p.desc)+'</p>'+(p.url?'<a target="_blank" rel="noopener" href="'+e(p.url)+'">Ficha original ↗</a>':''))
}
function edit(p={}){
 photo=''
 modal(p.id?'Editar produto':'Novo produto','<form id="product" data-id="'+(p.id||0)+'">'+fields('name','Produto',p.name,'text','required maxlength=210','full')+fields('sku','SKU',p.sku||'MX-N'+(s.rev+1),'text','required')+fields('category','Categoria',p.cat?.[0],'text','required list="cats"')+'<datalist id="cats">'+opts(cats())+'</datalist>'+cash('price','Venda (R$)',p.price)+cash('cost','Custo (R$)',p.cost,false)+(p.id?'':number('qty','Quantidade inicial',0,0))+number('min','Estoque mínimo',threshold(s,{...p,cat:p.cat||[]}),0)+fields('location','Localização',p.location)+fields('edition','Edição',p.edition)+fields('number','Nº da carta',p.number)+fields('lang','Idioma',p.lang)+fields('cond','Condição',p.cond)+fields('finish','Acabamento',p.finish)+fields('rarity','Raridade',p.rarity)+'<label class="full">Foto do produto<input type="file" accept="image/*" id="photo"></label><small id="photoState" class="full"></small><label class="full"><input type="checkbox" name="hidden" '+(p.hidden?'checked':'')+'> Ocultar da vitrine</label>'+(p.flag?'<label class="full"><input type="checkbox" name="checked"> Conferi e resolvi · '+e(p.flag)+'</label>':'')+submit('Salvar produto')+'</form>')
}
function move(p){modal('Movimentar estoque',summary(p)+'<p>'+(pre(p)?'Cota de pré-venda ':'Saldo ')+(p.q??'a conferir')+' · '+held(p)+' reservadas</p><form id="move" data-id="'+p.id+'">'+select('kind','Operação',p.q==null?['Contagem']:['Entrada','Saída','Contagem'])+number('qty','Quantidade',1,0)+fields('note','Motivo ou documento','','text','required','full')+'<small class="full">Contagem substitui o saldo total. Use Entrada para somar e Saída para baixar.</small>'+submit('Registrar movimento')+'</form>')}
function lotForm(pid){const choices=s.products.filter(p=>avail(p)>0&&!p.hidden&&!pre(p));if(!choices.length)return toast('Nenhum produto disponível.')
let p=goods(pid)||choices[0];modal('Abrir leilão','<form id="lot"><label class="full">Produto<select name="pid" id="pid">'+choices.map(x=>'<option value="'+x.id+'" '+(x===p?'selected':'')+'>'+e(x.name)+' · '+avail(x)+' livres</option>').join('')+'</select></label>'+number('qty','Unidades no lote',1)+cash('open','Lance inicial do lote',p.price)+cash('step','Incremento (R$)',500)+number('duration','Duração (min)',60)+number('delay','Começar em (min)',0,0)+'<p class="full">Reserva imediata. Lances nos 30 segundos finais renovam esse prazo. O encerramento gera um pedido para o vencedor.</p>'+submit('Reservar e abrir lote')+'</form>')}
const timer=l=>'<time data-start="'+l.start+'" data-end="'+l.end+'"></time>'
function tick(){document.querySelectorAll('time').forEach(t=>{let now=Date.now(),wait=now<+t.dataset.start,seconds=Math.ceil(((wait?t.dataset.start:t.dataset.end)-now)/1000);t.textContent=seconds<=0?'Prazo encerrado':(wait?'Começa em ':'')+[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':')})}
function lotStatus(l){
 if(shopArea&&l.status)return tag(l.status)
 const order=s.orders.find(o=>o.lot===l.id)
 if(order)return tag(order.status||'Aguardando pagamento',order.status?'':'warning')
 if(!l.status&&l.end<=Date.now())return tag('Encerrado · a apurar','warning')
 return l.status?tag(l.status):timer(l)
}
function lots(publicView){return heading('Leilões',publicView?'':b(icon('plus')+' Novo leilão','lot',0,'primary'),publicView?'Lances simulados, sem cobrança.':'Lances fictícios. Encerre os lotes vencidos para apurar o vencedor.')+(s.lots.length?'<div class="cards">'+s.lots.slice().sort((a,b)=>Number(!!a.status)-Number(!!b.status)||a.end-b.end).map(l=>'<article class="box lot"><div class="between"><b>Lote #'+l.id+'</b>'+lotStatus(l)+'</div>'+pic(goods(l.pid))+'<h3>'+e(goods(l.pid).name)+'</h3><p>'+l.qty+' un. · '+l.bids.length+' lances</p><b class="big">'+money(l.bids[0]?.amount??l.open)+'</b><hr>'+b(publicView?'Ver lote':'Gerenciar','lotInfo',l.id,'primary')+'</article>').join('')+'</div>':empty('Nenhum lote aberto. '+(publicView?'Acompanhe os próximos leilões.':'Selecione um produto para abrir o primeiro lote.')))}
function lotInfo(id){
 let l=s.lots.find(o=>o.id===id),m=l.bids.length?l.bids[0].amount+l.step:l.open
 const admin=view==='lots'
 modal('Lote #'+id,summary(goods(l.pid))+'<p>'+l.qty+' un. · '+dt(l.start)+' até '+dt(l.end)+'</p><div class="between"><b class="big">'+money(l.bids[0]?.amount??l.open)+'</b>'+lotStatus(l)+'</div>'+(!l.status&&l.start<=Date.now()&&l.end>Date.now()?'<hr><form id="bid" data-id="'+id+'">'+fields('buyer','Apelido','','text','required maxlength=60')+cash('amount','Lance (R$)',m)+submit('Simular lance de '+money(m)+' ou mais')+'</form>':'')+(admin&&!l.status?'<hr><div class="actions">'+(!l.bids.length?b('Cancelar lote','cancel',id):'')+(Date.now()>=l.start?b('Encerrar agora','closeLot',id,'primary'):'')+'</div>':'')+'<hr><h3>Histórico de lances</h3>'+l.bids.map(x=>'<div class="line"><b class="grow">'+e(x.buyer)+'</b><small>'+dt(x.time)+'</small>'+money(x.amount)+'</div>').join(''));tick()
}
function journal(){return heading('Movimentações',b(icon('down')+' Exportar histórico','history'),'Cada operação registra o saldo após a mudança.')+'<div class="panel">'+(s.log.length?table(['Data','Evento','Produto','Variação','Saldo','Livre','Observação'],s.log.map(t=>'<tr><td>'+dt(t.time)+'</td><td>'+tag(t.type)+'</td><td>'+e(t.name)+'</td><td>'+(t.delta??'—')+'</td><td>'+(t.q??'—')+'</td><td>'+(t.free??'—')+'</td><td>'+e(t.note)+'</td></tr>').join('')):empty('O histórico começa na primeira operação do piloto.'))+'</div>'}
function report(){
 const a=s.products,paid=s.orders.filter(o=>o.status==='Pago'),amount=l=>sum(l.flatMap(o=>o.lines.map(i=>i.amount))),value=sum(a.map(p=>p.price*avail(p)))
 return heading('Indicadores',b('Exportar estoque','csv'),'Após descontos, antes de taxas e frete. Os saldos livres abaixo incluem cotas e códigos.')+metrics([['Valor livre',money(value),'A preço de venda'],['Recebido',money(amount(paid)),paid.length+' pedidos pagos'],['A receber',money(amount(s.orders.filter(o=>!o.status))),'Pedidos abertos'],['Sem custo',a.filter(p=>p.cost==null).length,'Cadastros a completar']])+'<div class="duo"><div class="box"><h2>Valor por categoria</h2><p>Somente a categoria principal, sem duplicidade.</p>'+cats().map(c=>[c,sum(a.filter(p=>p.cat[0]===c).map(p=>avail(p)*p.price))]).sort((a,b)=>b[1]-a[1]).filter(t=>t[1]).map(([c,v])=>'<div class="between">'+e(c)+'<b>'+money(v)+'</b></div><div class="bar"><div style="width:'+v*100/value+'%"></div></div>').join('')+'</div><div><div class="box"><h2>Conferência</h2><p>Revise antes de colocar à venda.</p>'+['Saldo desconhecido','Revisar cadastro','Baixo estoque','Sem saldo','Reservados'].map(f=>'<div class="line"><b class="grow">'+f+'</b>'+b('Ver produtos','review',f)+'</div>').join('')+'</div><div class="box"><h2>Origem dos saldos</h2><p>132 produtos na captura de 26/12/2026. Os códigos MX são internos do piloto. Nenhum pedido histórico ou cadastro de cliente foi importado.</p><a href="https://maximuxtcg.com/produtos/" target="_blank" rel="noopener">Catálogo oficial ↗</a></div></div></div>'
}
function prices(){return heading('Preços',b('Exportar seleção','csv'),'Compare com uma referência manual ou consulte a fonte externa. Os preços da loja não mudam automaticamente.')+'<p>Fonte externa · <a href="https://mypcards.com" target="_blank" rel="noreferrer">MYP Cards</a>. Confira edição, idioma, condição e acabamento antes de comparar.</p><details class="priceImport"><summary>Usar preços de um arquivo do MYP Cards</summary><p>Importe um JSON de produtos Pokémon da <a href="https://mypcards.com/acesso-api" target="_blank" rel="noopener">API do MYP Cards</a>. Para as cartas importadas, o arquivo tem prioridade neste navegador até ser removido. As datas indicam a importação. Os preços da loja permanecem iguais.</p><label>Importar ofertas NM<input id="mypFile" type="file" accept=".json,application/json"></label><button type="button" data-act="clear-prices">Remover preços importados</button><p id="priceStatus" role="status"></p></details><div class="panel">'+tools()+'<div id="rows" class="'+(view==="stock"?"stockTable":"priceTable")+'"></div></div>'}
function quote(p){
 selected=p.id;quotes=[]
 modal('Comparar preço',summary(p)+'<p>Preço da loja · <b>'+money(p.price)+'</b></p>'+((p.history||[]).length?'<details><summary>Histórico de preços · '+p.history.length+'</summary>'+p.history.map(x=>'<p>'+dt(x.time)+' · '+e(x.origin)+' · '+money(x.amount)+'</p>').join('')+'</details>':'')+(p.quote?'<div class="note">Referência '+money(p.quote.amount)+' · '+e(p.quote.origin)+' · '+dt(p.quote.time)+'<br>Diferença '+money(p.price-p.quote.amount)+'</div>':'')+'<form id="search"><label class="full">Nome exato da carta<input required name="term" value="'+e(p.name.replace(/\s*\([^)]+\)$/,''))+'"></label>'+submit('Consultar MYP Cards')+'</form><p>Fonte · <a href="https://mypcards.com/" target="_blank" rel="noopener">MYP Cards ↗</a> · valores em reais, sujeitos à disponibilidade.</p><div id="matches"></div><hr><form id="quote" data-id="'+p.id+'">'+cash('amount','Referência manual (R$)')+fields('origin','Fonte','Cotação manual','text','required')+submit('Salvar referência')+'</form>')
}
async function compare(term,panel){
 const target=panel||$('#matches');target.textContent='Consultando…'
 try{
 const obj=await priceSearch(term,local)
 if(!target.isConnected)return
 quotes=[]
 target.innerHTML=obj.cards.map(c=>{
 let name=[c.imported?'Arquivo local de '+new Date(c.imported).toLocaleDateString('pt-BR'):'',c.name_pt||c.name_en,c.edition_code,c.card_code].filter(Boolean).join(' · ')
 let list=(c.prices||[]).map(t=>[t.min_price,'NM · '+t.language+' · '+t.printing])
 if(c.min_price)list.push([c.min_price,'Menor geral · '+(c.min_price_condition||'sem condição')])
 return '<h3>'+e(name)+'</h3>'+list.filter(([v])=>Number(v)>0).map(([v,label])=>{
 const j=quotes.push({amount:cents(v),origin:('MYP Cards · '+name+' · '+label).slice(0,149)})-1
 return '<div class="line"><span class="grow">'+e(label)+'<br>'+money(cents(v))+'</span>'+(panel?'':b('Usar referência','useQuote',j,'tiny'))+'</div>'}).join('')+(!list.length?'<p>Sem ofertas.</p>':'')
 }).join('')||'Nenhum resultado exato.'
 }catch(err){target.innerHTML='<p class="note warn">Consulta indisponível neste navegador. Confira a referência no site.</p>'}
 finally{if(panel)panel.insertAdjacentHTML('afterbegin','<p>Fonte · <a href="https://mypcards.com" target="_blank" rel="noopener">MYP Cards ↗</a></p>')}
}
async function imageFrom(url){
 let i=new Image();i.src=url;await i.decode();return i
}
 function meta(){
  const state=()=>s,box=(name,body)=>'<section class="box"><h2>'+e(name)+'</h2>'+body+'</section>',note=t=>'<p>'+e(t)+'</p>',wrap=t=>'<div class="actions">'+t+'</div>'
  return heading('Meta & decks','','18 listas de 60 cartas · recorte do Limitless de 23/12/2026')+'<div class="cards">'+examples.decks.map((d,i)=>box(d.name,note(d.place+'º lugar · '+sum(Object.entries(d.cards).map(([id,n])=>Math.min(n,sum(state().products.filter(p=>idOf(p)===id&&!p.hidden).map(avail)))))+' de 60 disponíveis na edição exata')+wrap(b('Ver no álbum','importDeck',i,'primary')+'<a href="https://play.limitlesstcg.com/tournament/'+e(d.event)+'/standings" target="_blank" rel="noopener">Torneio ↗</a>'))).join('')+'</div>'
 }
function shop(){
 const collection=['album','camera'].includes(view)
 const words=['','Arena MaximuX','MaximuX TCG','Atelier MaximuX']
 const titles=['','Mega Gengar <em>ex</em>','Sua coleção, <em>sua escolha.</em>','Cartas que <em>contam histórias.</em>']
 const featured=[1091,1021,1110,1106,1172,1011,899,1166].map(goods).filter(p=>p&&!p.hidden&&avail(p)>0)
 const f=featured.filter(p=>p.number).slice(0,3).reverse()

 root.innerHTML='<div class="shop"><header class="between">'+brand()+'<nav>'+b('Loja','go','shop',view==='shop'?'active':'')+b('Leilões','go','auction',view==='auction'?'active':'')+b('Meta & decks','go','meta')+b('Minhas cartas','go','album',collection?'active':'')+'</nav><div class="actions">'+themePick()+b(icon('orders')+' '+sum(Object.values(bag)),'cart')+'</div></header><div class="testMode shopNotice">Demo local · dados fictícios · sem cobrança</div>'+
 (collection?library.panel():view==='auction'?lots(true):view==='meta'?meta():'<div id="catalog">'+tools()+'</div>'+front(f,words,titles)+'<div class="categories">'+b(icon('scan')+' Escanear','go','camera')+['Todos','Cartas Avulsas','Booster Box','Box Colecionável','Acessórios','Pré Venda'].map(t=>b(t,'category',t,(cat||'Todos')===t?'active':'')).join('')+'</div><div id="show"></div>')+'<footer class="between"><small>Demonstração · sem cobrança real · Estoque do piloto · '+(local?'SQLite local':'Somente neste navegador')+'</small>'+installButton()+'</footer></div>'
 if(view!=='auction'&&view!=='meta'&&!collection)show()
 document.querySelectorAll('table').forEach(t=>{const cols=[...t.querySelectorAll('th')];for(const row of t.tBodies[0].rows)[...row.cells].forEach((td,i)=>td.dataset.label=cols[i]?.textContent||'')})
 tick()
}
function show(){
 for(const el of document.querySelectorAll('.banner,.classic,.original'))el.style.display=query||filter||cat?'none':''
 const priority=[1091,1110,1021,1106,1172,1011,1166,1104]
 const a=filtered().filter(x=>!x.hidden).sort((a,b)=>Number(avail(b)>0)-Number(avail(a)>0)||(priority.includes(a.id)?priority.indexOf(a.id):99)-(priority.includes(b.id)?priority.indexOf(b.id):99))
 $('#show').innerHTML='<div class="pageTitle"><h2>'+e(cat||'Catálogo')+'</h2><small>'+a.length+' produtos</small></div><div class="showcase">'+a.slice(0,16*(page+1)).map(p=>'<article class="tile">'+b(pic(p),'product',p.id,'art')+'<p>'+e([p.cat[0],p.lang,p.finish,p.cond].filter(Boolean).join(' · '))+'</p><h3>'+e(p.name)+'</h3><div class="between"><strong>'+money(p.price)+'</strong>'+(avail(p)>0?b(icon('plus'),'add',p.id,'primary tiny'):stockTag(p))+'</div></article>').join('')+'</div>'+(a.length>16*(page+1)?'<div class="pageTitle">'+b('Mostrar mais','more')+'</div>':'')+(!a.length?empty('Nenhum produto encontrado.'):'')
}
function switcher(i,n){
 const p=goods(i)
 if(!idOf(p))return ''
 const options=s.products.filter(x=>idOf(x)===idOf(p)&&!x.hidden&&(x===p||avail(x)>=(bag[x.id]||0)+n))
 return options.length>1?'<select aria-label="Versão" data-swap="'+i+'">'+options.map(x=>'<option value="'+x.id+'" '+(x===p?'selected':'')+'>'+e([x.cond,x.lang,x.finish,money(x.price)].filter(Boolean).join(' · '))+'</option>').join('')+'</select>':''
}
function cart(){
 const sale=!shopArea
 persist()
 const previous=dlg.open&&$('#order')?Object.fromEntries(new FormData($('#order'))):orderDraft

 const rows=Object.entries(bag).filter(([i,n])=>n>0&&goods(i))
 modal(sale?'Registrar venda':'Sacola',rows.length?rows.map(([i,n])=>'<div class="line">'+pic(goods(i))+'<div class="grow"><b>'+e(goods(i).name)+'</b><small>'+e([goods(i).edition,goods(i).lang,goods(i).cond,goods(i).finish].filter(Boolean).join(' · '))+'</small><p>'+money(n*goods(i).price)+' · '+avail(goods(i))+' livres</p>'+switcher(i,n)+'</div><div class="flex">'+b('−','minus',i,'tiny')+n+b('+','plus',i,'tiny')+'</div></div>').join('')+'<hr><form id="order">'+(sale?ops.buyerInput(previous?.buyer||'Cliente piloto')+select('channel','Canal',['Balcão','WhatsApp','MYP Cards'],previous?.channel||'Balcão'):fields('buyer','Seu apelido fictício',previous?.buyer||'Colecionador','text','required maxlength=60'))+select('payment','Pagamento',['Pix','Cartão 10x','Dinheiro'],previous?.payment||'Pix')+'<div class="full" id="payTotal"></div><small class="full">O pedido reserva por '+(s.rules?.hours??24)+'h. Use dados fictícios.</small>'+(sale?b('Orçamento para WhatsApp','op-estimate','','full'):'')+submit(sale?'Criar pedido e reservar':'Simular pedido')+'</form>':empty('Sua sacola está vazia.'))
 if(!rows.length)return
 const form=$('#order')
 if(previous)form.elements.buyer.value=previous.buyer
 const calc=()=>{
  const pay=form.elements.payment.value,pix=s.rules?.pix??5
  const value=sum(rows.map(([i,n])=>Math.round(n*goods(i).price*(pay==='Pix'?100-pix:100)/100)))
  $('#payTotal').innerHTML='<b class="big">'+money(value)+'</b> '+(pay==='Pix'?' · '+pix+'% no Pix':pay==='Cartão 10x'?' · 10x de aprox. '+money(value/10):'')
 }
 form.onchange=calc;calc()
}
function csv(history){
 const rows=history?[['Data','Operação','Produto','Variação','Saldo','Livre','Nota'],...s.log.map(t=>[dt(t.time),t.type,t.name,t.delta,t.q,t.free,t.note])]:[['SKU','Produto','Categoria','Condição','Idioma','Acabamento','Edição','Número','Local','Saldo','Reservado','Livre','Preço R$','Custo R$','Referência R$','Fonte','Alerta','URL'],...filtered().map(p=>[p.sku,p.name,p.cat.join(' | '),p.cond,p.lang,p.finish,p.edition,p.number,p.location,p.q,held(p),avail(p),...[p.price,p.cost,p.quote?.amount].map(v=>val(v).replace('.',',')),p.quote?.origin,p.flag,p.url])]
 const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(x=>'"'+(typeof x==='string'&&/^[\s]*[=+@-]/.test(x)?"'":'')+String(x??'').replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=history?'movimentos.csv':'estoque.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
document.addEventListener('click',async ev=>{
 const el=ev.target.closest('[data-act]');if(!el)return
 ev.preventDefault();const {act,id:arg}=el.dataset,id=Number(arg),p=goods(id)
 try{
 if(shopArea&&act.startsWith('op-'))return
 if(act.startsWith('op-'))return await ops.act(act.slice(3),arg)
 if(act.startsWith('dx-'))return await library.act(act.slice(3),arg)
 switch(act){
 case 'importDeck':sessionStorage.setItem(transfer,JSON.stringify(examples.decks[id]));go('album');break
 case 'install':await install();break
 case 'copy':await navigator.clipboard.writeText(location.href);el.textContent='Link copiado';break
 case 'close':dlg.close();break
 case 'go':go(arg);break
 case 'menu':document.body.classList.toggle('menuOpen');break
 case 'edit':edit(p);break
 case 'move':move(p);break
 case 'info':info(p);break
 case 'sell':if(Object.keys(bag).length&&!confirm('Substituir a sacola atual por esta venda?'))return;bag={[id]:1};cart();break
 case 'lot':lotForm(id);break
 case 'lotInfo':lotInfo(id);break
 case 'cancelOrder':case 'paid':if(confirm(act==='paid'?'Confirmar pagamento simulado e baixar saldo?':'Cancelar pedido e liberar reserva?'))await commit({type:'settle',id,paid:act==='paid'});break
 case 'closeLot':case 'cancel':if(confirm(act==='cancel'?'Cancelar lote e liberar reserva?':'Encerrar este lote agora? Se houver lance, um pedido será criado.'))await commit({type:act==='cancel'?'cancel':'close',id});break
 case 'quote':quote(p);break
 case 'useQuote':await commit({type:'quote',pid:selected,...quotes[id]});break
 case 'page':page=id;results();$('.tools').scrollIntoView();break
 case 'csv':case 'history':csv(act==='history');break
 case 'review':if(view!=='stock')go('stock');filter=arg;cat=query='';page=0;render();$('.tools').scrollIntoView();break
 case 'demo':await library.scan(seed.find(x=>x.id===1091).image);break
 case 'add':case 'minus':case 'plus':
 if(act!=='minus'&&(bag[id]||0)>=avail(p))throw Error('Não há mais unidades livres.')
 bag[id]=(bag[id]||0)+(act==='minus'?-1:1);if(!bag[id])delete bag[id]
 persist();if(shopArea||view==='pos')render()
 if(act==='add'){dlg.close();toast(shopArea?'Adicionado à sacola':'Adicionado à venda')}else cart()
 break
 case 'clear-prices':clearPrices();$('#priceStatus').textContent='Arquivo removido. Consulta on-line ativada.';break
 case 'cart':cart();break
 case 'product':modal(p.name,pic(p).replace('<img','<img class="preview"')+'<div class="between"><b class="big">'+money(p.price)+'</b>'+stockTag(p)+'</div><p>'+e([p.edition,p.lang,p.finish,p.cond,p.rarity].filter(Boolean).join(' · '))+'</p><p>'+e(p.desc)+'</p>'+(avail(p)>0?b('Adicionar à sacola','add',id,'primary'):'')+(idOf(p)?b('Ver versões e coleção','dx-card',idOf(p)):'')+(avail(p)>0?'':b('Registrar interesse','dx-wantProduct',p.id))+'<p>Operação simulada no piloto.</p>');break
 case 'category':cat=arg==='Todos'?'':arg;page=0;render();$('#show').scrollIntoView();break
 case 'explore':$('#catalog').scrollIntoView({behavior:'smooth'});break
 case 'more':page++;show();break
 case 'collection':go('album');break
 }
 }catch(err){error(err)}
})
document.addEventListener('submit',async ev=>{
 ev.preventDefault();const f=ev.target,a=Object.fromEntries(new FormData(f)),type=f.id,pid=Number(f.dataset.id||a.pid||0)
 const button=f.querySelector('button.primary');button.disabled=true
 try{
 if(type.startsWith('op-')||f.dataset.op)return await ops.save(f,a)
 if(type.startsWith('dex'))return await library.save(f,a)
 let cmd={type,pid}
 if(type==='product')cmd={...a,pid,type,photo:undefined,image:photo,qty:+a.qty,min:+a.min,price:cents(a.price),cost:a.cost===''?null:cents(a.cost)}
 if(type==='move')cmd={...cmd,qty:+a.qty,kind:a.kind,note:a.note}
 if(type==='lot')cmd={...cmd,qty:+a.qty,open:cents(a.open),step:cents(a.step),delay:+a.delay,duration:+a.duration}
 if(type==='order')cmd={...cmd,...a,channel:shopArea?'Vitrine':a.channel,lines:Object.entries(bag).map(([k,qty])=>({pid:+k,qty}))}
 if(type==='bid')cmd={type,id:pid,buyer:a.buyer,amount:cents(a.amount)}
 if(type==='quote')cmd={type,pid,origin:a.origin,amount:cents(a.amount)}
 if(type==='search')return await compare(a.term)
 await commit(cmd)
 if(type==='order'){orderDraft=null;bag={};persist();render();modal('Pedido #'+s.rev,shopArea?'<p>Reserva simulada. Nenhuma cobrança foi feita.</p>'+b('Continuar comprando','go','shop','primary'):'<p>Reserva registrada no balcão.</p>'+b('Ver pedidos','go','orders','primary'))}
 if(type==='bid')lotInfo(pid);if(type==='move'&&view==='scan')toast('Estoque atualizado')
 if(type==='lot')go('lots')
 }catch(err){error(err)}finally{button.disabled=false}
})
document.addEventListener('input',ev=>{if(ev.target.id==='query'){query=ev.target.value;page=0;view==='shop'?show():results()}})
document.addEventListener('change',async ev=>{
 let t=ev.target
 if(t.dataset.swap){const from=t.dataset.swap;if(t.value!==from){bag[t.value]=(bag[t.value]||0)+bag[from];delete bag[from];cart()}return}
 if(t.id==='theme'){theme=t.value;localStorage.setItem('mx-theme',theme);history.replaceState(history.state,'',url());render()}
 if(t.id==='cat'||t.id==='filter'){cat=$('#cat').value;filter=$('#filter').value;page=0;view==='shop'?show():results()}
 if(t.id==='pid')t.form.elements.open.value=val(goods(t.value).price)
 if(t.id==='mypFile'&&t.files?.length){
  const msg=$('#priceStatus')
  try{const n=await importQuotes(t.files[0]);msg.textContent=n+' registro(s) importado(s) neste navegador.'}
  catch(err){msg.textContent=err instanceof SyntaxError?'Arquivo JSON inválido.':err.message}
  t.value='';return
 }
 if(t.files?.length){
  const url=URL.createObjectURL(t.files[0])
  try{if(['scanFile','takePhoto','nextPhoto'].includes(t.id)){
   if(t.id==='nextPhoto')dlg.close()
   await library.scan(url);t.value=''
  }
  if(t.id==='photo'){let i=await imageFrom(url),c=document.createElement('canvas'),scale=Math.min(1,540/Math.max(i.width,i.height));c.width=i.width*scale;c.height=i.height*scale;c.getContext('2d').drawImage(i,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.8);$('#photoState').textContent='Foto pronta para salvar.'}
  }catch{error(Error('Não consegui ler a imagem. Use JPG ou PNG.'))}finally{URL.revokeObjectURL(url)}
 }
})
window.addEventListener('focus',async()=>{if(!dlg.open){const r=await read();if(r.rev!==s.rev){s=r;render()}}})
window.addEventListener('popstate',ev=>{
 const prev=ev.state||{},params=new URLSearchParams(location.search)
 if(params.has('demo')&&Number(params.get('demo'))!==Number(demo))return location.reload()
 theme=params.get('tema')||theme;view=valid(route())?route():home
 if(view!==route())history.replaceState({},'',url())
 cat=prev.cat||'';query=prev.query||'';filter=prev.filter||'';page=prev.page||0
 if(prev.album)library.restore(prev.album)
 document.body.classList.remove('menuOpen');dlg.close();render();requestAnimationFrame(()=>scrollTo(0,prev.y||0))
})
setInterval(tick,1000);render()

function front(f,words,titles){
 if(theme==='2')return '<div class="classic"><h2>'+(s.rules?.pix??5)+'% no Pix ou 10x sem juros</h2><a href="https://chat.whatsapp.com/HMnvm6DwDtaKkb7xUoBriB" target="_blank" rel="noreferrer">Grupo de Break no WhatsApp ↗</a></div><section class="original"><a class="clip" href="https://www.youtube.com/watch?v=1zkUQDXaklY" target="_blank" rel="noreferrer"><img src="../v2/img/11.jpg" alt="Reinado Delta"><b>Assistir ao trailer ↗</b></a><a href="#catalog" data-act="category" data-id="Pokemon 30 Anos"><img src="../v2/img/0.jpg" alt="Pokémon 30 anos"><b>Ver coleção de 30 anos</b></a></section>'
 const p=goods(1091)
 if(theme==='3'){
  const cards=s.products.filter(x=>idOf(x)?.startsWith('me02.5-')&&!x.hidden&&avail(x)>0)
  const ids=new Set((JSON.parse(localStorage.getItem(personal))?.owned||[]).filter(x=>x.id.startsWith('me02.5-')).map(x=>x.id))
  return '<section class="banner"><div class="copy"><span class="kicker">Coleção em foco</span><h1>Heróis <em>Excelsos</em></h1><div class="focus">'+ids.size+' no álbum · '+new Set(cards.map(idOf)).size+' na loja</div>'+b('Ver coleção','dx-openSet','me02.5')+'</div><div class="fan">'+cards.slice(0,3).map(pic).join('')+'</div></section>'
 }
 if(theme==='1'&&p&&!p.hidden&&avail(p)>0)return '<section class="banner arena"><div class="copy"><span class="kicker">Carta em destaque · '+e(p.number)+'</span><h1>'+e(p.name.replace(/\s*\([^)]*\)$/,''))+'</h1><strong class="big">'+money(p.price)+'</strong>'+b('Ver carta '+icon('right'),'product',p.id)+'</div><div class="fan">'+pic(p)+'</div></section>'
 return '<section class="banner"><div class="copy"><span class="kicker">'+words[theme]+'　/　Pokémon TCG</span><h1>'+(theme==='1'&&!f.some(x=>x.id===1091)?'Cartas <em>avulsas</em>':titles[theme])+'</h1>'+b('Explorar catálogo '+icon('right'),'explore')+'</div><div class="fan">'+f.map(pic).join('')+'</div></section>'
}
