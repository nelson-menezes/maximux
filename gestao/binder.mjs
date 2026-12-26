import {availability} from './availability.mjs?v=interest1'
import {displayPrint,corpus,alternatives,corpusUrl} from './prints.mjs?v=shop4'
import {createCapture} from './capture.mjs?v=restock1'
import {loadDex,refresh,details,variantsFor,languages,normalize,numberOf,idOf} from './database.mjs?v=shop4'
import {crop} from './recognition.mjs'
import {identify} from './vision.mjs?v=shop4'

export function binder(api){
 const {e,b,icon,go,money,dlg,modal,toast,error,commit,avail,render,fields,cash,number,select,submit,state,view,cart}=api
 const $=s=>document.querySelector(s)
 const personal=api.personal
 const read=()=>JSON.parse(localStorage.getItem(personal))||{rev:0,owned:[],decks:[{name:'Meu primeiro deck',cards:{}}],active:0}
 let mine=read(),d,mode='sets',edition='',lang='',search='',limit=30,scope='',selected,activeSet='',token=0,scanToken=0,rarity='',notice=''
 const admin=()=>!api.shopArea
 const owned=id=>mine.owned.filter(x=>x.id===id)
 const count=id=>owned(id).reduce((a,x)=>a+x.qty,0)
 const products=id=>state().products.filter(p=>idOf(p)===id&&(admin()||!p.hidden))
 const forSale=api.forSale
 const store=availability({...api,redraw:()=>grid()})
 const {showStorePrice}=store
 const deck=()=>mine.decks[mine.active]
 const sum=list=>list.reduce((a,x)=>a+x,0)
 const fmt=n=>n.toLocaleString('pt-BR')
 const title=c=>c.names[lang]||c.name
 const art=(c,l=lang)=>c.images[l]||c.images.pt||c.images.en||Object.values(c.images)[0]||state().products.find(p=>idOf(p)===c.id)?.image||''
 const thumb=c=>{
  const item=mode==='stock'?products(c.id).find(v=>!lang||v.lang===languages[lang]):
   ['owned','extra'].includes(mode)?owned(c.id).find(v=>!lang||v.lang===languages[lang]):null
  const src=item?.photoRef||item?.image||art(c)
  return src?'<img class="dexPhoto" loading="lazy" alt="'+e(title(c))+'" src="'+e(src)+'">':'<span class="noArt">Sem imagem</span>'
 }
 const mini=c=>'<div class="dexMini">'+thumb(c)+'<div><b>'+e(title(c))+'</b><small>'+e(c.set.name)+' · '+e(numberOf(c))+'</small></div></div>'
 const action=(text,act,id='',css='')=>b(text,'dx-'+act,id,css)
 const option=(v,t,a)=>'<option value="'+e(v)+'" '+(String(v)===String(a)?'selected':'')+'>'+e(t)+'</option>'
 const langs=()=>'<select aria-label="Idioma" id="dexLang">'+option('','Idiomas',lang)+Object.entries(languages).map(([k,n])=>option(k,n,lang)).join('')+'</select>'
 const sets=(id,val)=>'<select aria-label="Coleção" id="'+id+'">'+option('','Todas as coleções',val)+d.collection.map(t=>option(t.id,t.name+' · '+t.id,val)).join('')+'</select>'
 const priced=p=>[p.lang,p.finish||'Acabamento a conferir',p.cond].filter(Boolean).join(' · ')
 const status=()=>'<div class="dexSource"><span>Catálogo <a href="https://tcgdex.dev" target="_blank" rel="noopener">TCGdex ↗</a> e <a href="https://www.cardcorpus.com/" target="_blank" rel="noopener">CardCorpus ↗</a> · '+fmt(d.all.length)+' cartas · '+d.collection.length+' coleções · '+new Date(Math.min(...Object.values(d.dates))).toLocaleDateString('pt-BR')+'</span>'+action('Atualizar catálogo','sync','','tiny')+'<small role="status" id="syncNote">'+e(notice||'Verificação diária ao abrir. A cobertura varia por idioma.')+'</small></div>'
 async function sync(force){
  const label=$('#syncNote')
  if(label)label.textContent='Verificando novas coleções…'
  try{
   const result=await refresh(force)
   notice=result.failed?'Falha em '+result.failed+' idioma(s). Base anterior preservada para esses idiomas.':result.visited?'Catálogo atualizado · '+result.changed+' novos registros por idioma.':'Base verificada nas últimas 24 horas.'
   if(result.visited){
    d=await loadDex()
    if(!dlg.open&&$('#dexGrid'))draw()
   }
  }catch{notice='Atualização indisponível. Usando a última cópia disponível.'}
  if($('#syncNote'))$('#syncNote').textContent=notice
 }
 let attempted=false,initialCard=api.initialCard
 async function receiveDeck(){
  const incoming=sessionStorage.getItem(api.transfer)
  if(!incoming||view()!=='album')return
  sessionStorage.removeItem(api.transfer)
  const source=JSON.parse(incoming)
  if(source.cards){
   if(sum(Object.values(source.cards))!==60||Object.keys(source.cards).some(k=>!d.cards.has(k)))throw Error('Lista incompleta.')
   return update(n=>{const i=n.decks.findIndex(v=>v.name===source.name&&JSON.stringify(v.cards)===JSON.stringify(source.cards));n.active=i<0?n.decks.push(source)-1:i},()=>mode='deck')
  }
  const setIds={'30C':'30th',ASC:'me02.5',BLK:'sv10.5b',CRI:'me04',DLR:'me06',DRI:'sv10',JTG:'sv09',MEE:'mee',MEG:'me01',PBL:'me05',PFL:'me02',POR:'me03',PRE:'sv08.5',SCR:'sv07',SFA:'sv06.5',SSP:'sv08',SVI:'sv01',TEF:'sv05',TWM:'sv06',WHT:'sv10.5w'}
  const cards={},unmatched=[]
  for(const [code,num,name,qty] of source.list){
   const card=d.sets.get(setIds[code])?.cards.find(c=>String(c.no)===String(num)||Number(c.no)===Number(num))
   if(!card||!Number.isInteger(qty)||qty<1){unmatched.push(name);continue}
   cards[card.id]=(cards[card.id]||0)+qty
  }
  if(unmatched.length||sum(Object.values(cards))!==60){toast('Não foi possível identificar todas as 60 cartas. A lista original foi preservada.');return}
  await update(n=>{
   const old=n.decks.findIndex(t=>t.name===source.name&&JSON.stringify(t.cards)===JSON.stringify(cards))
   n.active=old===-1?n.decks.push({name:source.name,cards})-1:old
  },()=>{mode='deck';toast('Lista competitiva conferida com sua coleção.')})
 }
 function panel(){
  photoSource=currentSource=null
  const stamp=++token
  Promise.resolve().then(async()=>{
   try{
    mine=read();d=await loadDex();await reconcile();await receiveDeck().catch(error)
    if(stamp!==token||!$('#dex'))return
    draw()
    if(initialCard&&['camera','scan'].includes(view())){
     const c=d.cards.get(initialCard)
     initialCard=null
     if(c&&!c.set.digital)quick.review(c,false,'pt')
    }
    if(!attempted){attempted=true;sync(false)}
   }catch(err){if($('#dex'))$('#dex').innerHTML='<p>Falha ao abrir catálogo.</p>'+action('Tentar novamente','reload')}
  })
  return '<section id="dex"><p>Abrindo o catálogo de cartas…</p></section>'
 }
 function draw(){
  const root=$('#dex')
  if(!root)return
  const a=admin(),scan=['scan','camera'].includes(view())
  if(scan){root.innerHTML=quick.entry(scope);return}
  const tabs=a?[['sets','Coleções'],['all','Todas as cartas'],['stock','Em estoque']]:[['sets','Coleções'],['all','Catálogo'],['owned','Tenho'],['missing','Faltantes'],['extra','Repetidas'],['deck','Decks'],['offers','Ofertas'],['goals','Metas']]
  if(!tabs.some(x=>x[0]===mode))mode='sets'
  root.innerHTML='<div class="pageTitle"><div><h1>'+(view()==='offers'?'Recompra':a?'Catálogo de cartas':'Minhas cartas')+'</h1><p>'+(a?'Gestão da loja · '+fmt(d.all.length)+' cartas físicas':fmt(sum(mine.owned.map(x=>x.qty)))+' cópias · '+new Set(mine.owned.map(x=>x.id)).size+' cartas diferentes · '+new Set(mine.owned.map(x=>d.cards.get(x.id)?.set.id)).size+' coleções')+'</p></div><div class="actions">'+
   (tray().length?action('Conferir lote · '+sum(tray().map(x=>x.qty)),'tray'):'')+b(icon('scan')+' Adicionar carta','go',a?'scan':'camera','primary')+
   (!a?action('Exportar','export'):'')+'</div></div>'+
   (view()==='offers'?offers():('<div class="dexTabs">'+tabs.map(([k,t])=>action(t,'mode',k,k===mode?'on':'')).join('')+'</div>'+
   (mode==='goals'?goals():mode==='deck'?deckView():mode==='offers'?offers():'<div class="dexSearch"><input id="dexQuery" type="search" placeholder="Nome, número ou coleção" value="'+e(search)+'">'+sets('dexSet',edition)+langs()+'</div><div id="dexGrid"></div>')))+status()
  if($('#dexGrid'))grid()
 }
 function grid(){
  const el=$('#dexGrid'),q=normalize(search.trim()),bySet=d.sets.get(edition)
  const countMap=new Map()
  for(const item of mine.owned)if(!lang||item.lang===languages[lang])countMap.set(item.id,(countMap.get(item.id)||0)+item.qty)
  const stocked=new Set(state().products.filter(p=>forSale(p)&&(!lang||p.lang===languages[lang])).map(idOf))
  const filter=c=>(!lang||c.names[lang])&&(!q||q.split(/\s+/).every(w=>c.search.includes(w)))&&
    (mode==='owned'?countMap.has(c.id):mode==='extra'?owned(c.id).some(x=>(!lang||x.lang===languages[lang])&&x.qty>1):mode==='missing'?!countMap.has(c.id):mode==='stock'?stocked.has(c.id):true)
  const paging=n=>n>limit?'<div class="dexNext">'+action('Mostrar mais','next')+'</div>':''
  const summary=(n,t)=>'<div class="between dexCount"><h3>'+fmt(n)+' '+t+'</h3>'+((edition||lang||search)?action('Limpar filtros','clear','','bare'):'')+'</div>'
  if(mode==='sets'&&!bySet){
   const series=d.collection.filter(st=>(!lang||st.cards.some(c=>c.names[lang]))&&(!q||normalize([st.id,...Object.values(st.names)].join(' ')).includes(q)))
   if(series.length){
    el.innerHTML=summary(series.length,'coleções')+'<div class="albums">'+series.slice(0,limit).map(st=>{
     const cards=st.cards.filter(c=>!lang||c.names[lang]),n=cards.filter(c=>admin()?stocked.has(c.id):countMap.has(c.id)).length
     const cover=cards.filter(c=>Object.keys(c.images).length).slice(-3)
     return action('<span class="spread" data-code="'+e(st.code.toUpperCase())+'">'+cover.map(thumb).join('')+'</span><span class="dexAlbumBody"><small>'+e(st.id.toUpperCase())+' · '+cards.length+' cartas</small><strong>'+e(st.names[lang]||st.name)+'</strong><progress max="'+cards.length+'" value="'+n+'"></progress><small>'+n+' de '+cards.length+(admin()?' em estoque':' na coleção')+'</small></span>','set',st.id,'albumTile')
    }).join('')+'</div>'+paging(series.length)
    return
   }
  }
  const matched=(bySet?bySet.cards:d.collection.flatMap(st=>st.cards)).filter(filter)
  el.innerHTML=summary(matched.length,matched.length===1?'carta':'cartas')+(bySet?'<div class="dexSetHead"><h2>'+e(bySet.names[lang]||bySet.name)+'</h2>'+action('Ver coleções','mode','sets')+'</div>':'')+
   (mode==='extra'?action('Oferecer repetidas em lote','bulk','','primary'):'')+
   (mode==='missing'&&matched.length>600?'<p>Escolha uma coleção ou refine a busca para conferir preços e faltantes.</p>':mode==='missing'&&matched.length?coverage(matched.map(c=>[c.id,1]))+action('Conferir faltantes','buySet','','primary'):'')+
   '<div class="dexCards">'+matched.slice(0,limit).map(c=>{
    const n=countMap.get(c.id)||0
    return '<div class="cardActions">'+action('<div class="dexArt">'+thumb(c)+(n&&!admin()?'<strong>×'+n+'</strong>':'')+'</div><span>'+e(title(c))+'</span><small>'+e(c.set.name)+' · '+e(numberOf(c))+'</small>'+(admin()&&stocked.has(c.id)?'<small class="inStore">Disponível na loja</small>':''),'card',c.id,'dexTile')+store.tile(c,lang)+action(icon('plus')+(admin()?'Estoque':'Adicionar'),'quick',c.id,'tileAdd')+'</div>'
   }).join('')+'</div>'+(!matched.length?'<div class="empty">Nenhuma carta com estes filtros.</div>':'')+paging(matched.length)
  activeSet=matched
 }
 function deckView(){
  lang='';const cards=Object.entries(deck().cards),total=sum(cards.map(x=>x[1])),missing=sum(cards.map(([id,q])=>Math.max(0,q-count(id))))
  return '<div class="box"><div class="between"><select aria-label="Deck" id="dexDeck">'+mine.decks.map((n,i)=>option(i,n.name,mine.active)).join('')+'</select>'+action('Novo deck','newDeck')+'</div><h2 class="dexCount">'+total+' / 60 cartas</h2><p>'+missing+' cópias faltantes · Rascunho sem validação de torneio</p>'+coverage(cards.map(([id,n])=>[id,Math.max(0,n-count(id))]))+'<div class="actions">'+b('Meta & decks','go','meta')+''+action('Adicionar cartas','mode','all','primary')+(missing?action('Comprar faltantes','buyDeck'):'')+'</div>'+cards.map(([id,n])=>{
   const c=d.cards.get(id)
   return '<div class="line">'+(c?action(mini(c),'card',id,'bare'):e(id))+'<div class="grow"></div><small>Tenho '+count(id)+'</small>'+action('−','decDeck',id,'tiny')+n+action('+','incDeck',id,'tiny')+'</div>'
  }).join('')+'</div>'
 }
 const trayKey=()=>api.key+(admin()?'-store':'-customer')
 const tray=()=>JSON.parse(localStorage.getItem(trayKey())||'[]')
 const storeTray=rows=>localStorage.setItem(trayKey(),JSON.stringify(rows))
 let preset={},staging=false
 const label=v=>[v.lang,v.finish,v.cond].join(' · ')
 const same=(v,x)=>x.id===v.dex&&label(v)===label(x)
 const ourOffers=()=> (state().offers||[]).filter(o=>mine.offers?.includes(o.id))
 const pledged=x=>sum(ourOffers().filter(o=>same(o,x)&&!['Recusada','Concluída'].includes(o.status)).map(o=>o.qty))
 const record=(n,v)=>{
  let x=n.owned.find(x=>same(v,x))
  if(!x){x={id:v.dex,lang:v.lang,cond:v.cond,finish:v.finish,qty:0};n.owned.unshift(x)}
  x.qty+=v.qty
  if(corpusUrl(v.image))x.image=v.image
  if(v.photoRef)x.photoRef=v.photoRef
 }
 function showTray(){
  const rows=tray()
  modal('Conferir lote',rows.map((v,i)=>'<div class="line"><div class="grow"><b>'+e(v.name)+'</b><p>'+e(label(v))+(admin()?' · '+money(v.price):'')+'</p></div>'+action('−','trayMinus',i,'tiny')+v.qty+action('+','trayPlus',i,'tiny')+'</div>').join('')+'<p>Reduza a zero para remover. '+(admin()?'Versões existentes mantêm o preço de venda e recebem o novo saldo.':'As cópias serão somadas à coleção.')+'</p><div class="actions">'+b('Mais cartas','go',admin()?'scan':'camera')+(rows.length?action('Salvar '+sum(rows.map(x=>x.qty))+' cópias','publish','','primary'):'')+'</div>')
 }
 function offerBatch(){
  const items=mine.owned.map((x,i)=>({i,x,n:x.qty-pledged(x)-1})).filter(v=>v.n>0)
  modal('Vender repetidas',items.length?'<p>Preserve uma cópia por versão. Zere as que não deseja oferecer. Ajuste o preço por carta.</p><form id="dexLot">'+fields('buyer','Apelido fictício','Colecionador','text','required maxlength=60','full')+items.map(({i,x,n})=>'<div class="full">'+mini(d.cards.get(x.id))+'<small>'+e(label(x))+'</small></div>'+number('q'+i,'Quantidade',n,0)+cash('v'+i,'Preço unitário',100)).join('')+submit('Enviar lote para avaliação')+'</form>':'<p>Não há cópias repetidas livres nesta versão.</p>')
 }
 function offers(){
  const list=admin()?state().offers||[]:ourOffers()
  return '<div class="box"><h2>Ofertas à loja</h2><p>Confira quantidade, estado e valor antes da entrada. Pagamentos e créditos são simulados.</p>'+(!admin()?action('Vender repetidas em lote','bulk'):'')+(list.map(o=>'<div class="line"><div class="grow"><b>'+e(o.name)+'</b><p>'+e([o.buyer,o.lang,o.finish,o.checked||o.cond,o.batch?'Lote #'+o.batch:''].filter(Boolean).join(' · '))+'</p>'+(o.accepted||o.qty)+' × '+money(o.price)+' · '+e(o.status||'Aguardando avaliação')+' '+e(o.payment)+'</div>'+(!['Recusada','Concluída'].includes(o.status)&&(admin()||o.status==='Contraproposta')?action('Avaliar','review',o.id):action('Ver carta','card',o.dex))+'</div>').join('')||'<div class="empty">Nenhuma proposta recebida.</div>')+'</div>'
 }
 function review(id){
  const o=state().offers.find(x=>x.id===id),inspect=o.status==='A conferir'
  const counter=o.status==='Contraproposta'
  modal('Avaliar recompra',mini(d.cards.get(o.dex))+'<p>'+o.qty+' × '+money(o.price)+' · '+e(priced(o))+'</p><form id="dexReview" data-id="'+id+'">'+(inspect?number('qty','Aceitas',o.qty)+select('cond','Condição verificada',conditions,o.cond)+cash('sale','Venda sugerida',2*o.price)+select('payment','Pagamento',['Crédito','Dinheiro']):'')+cash('price','Custo por unidade',o.price)+select('decision','Decisão',inspect?['Dar entrada','Recusada']:counter?['Aceitar contraproposta','Recusada']:['A conferir','Contraproposta','Recusada'])+submit(inspect?'Concluir avaliação':'Confirmar decisão')+'</form>')
 }
 function goals(){
  const targets=mine.goals||[],done=targets.filter(v=>mine.owned.some(x=>x.id===v.dex&&x.lang===v.lang&&x.finish===v.finish))
  const pokemon=mine.pokemon||'',arts=pokemon?d.all.filter(c=>Object.values(c.names).some(t=>normalize(t).includes(normalize(pokemon)))):[]
  const set=d.sets.get(edition)
  return '<section class="box"><h2>Master set pessoal</h2><p>Selecione a coleção e o idioma para acompanhar por número. Na ficha, marque os acabamentos que também deseja completar.</p><div class="dexSearch">'+sets('dexSet',edition)+langs()+'</div>'+(set?'<p>'+set.cards.filter(c=>(!lang||c.names[lang])&&owned(c.id).some(x=>!lang||x.lang===languages[lang])).length+' de '+set.cards.filter(c=>!lang||c.names[lang]).length+' números</p>'+action('Ver faltantes','mode','missing'):'')+'<h3>Variantes · '+done.length+' / '+targets.length+'</h3>'+targets.map((v,i)=>'<div class="line"><div class="grow">'+action(e(v.name),'card',v.dex,'bare')+'<br>'+e(v.lang+' · '+v.finish)+' · '+(done.includes(v)?'Tenho':'Falta')+'</div>'+action('Remover','dropGoal',i,'tiny')+'</div>').join('')+'</section><section class="box"><h2>Por Pokémon</h2><form id="dexGoal">'+fields('name','Nome na carta',pokemon,'text','required maxlength=60','full')+submit('Acompanhar impressões')+'</form>'+(pokemon?'<p>'+arts.filter(c=>count(c.id)).length+' / '+arts.length+' impressões com o nome pesquisado, incluindo reimpressões.</p>'+action('Ver cartas','artSearch'):'')+'</section>'
 }
 function plan(list,l='',cond='',budget=Infinity){
  const rows=[],lost=[],covered=[]
  const cheapest=([id])=>Math.min(Infinity,...products(id).filter(p=>forSale(p)&&(!l||p.lang===l)&&(!cond||p.cond===cond)).map(p=>p.price))
  const ordered=list.map(v=>[v,cheapest(v)]).sort((a,b)=>a[1]-b[1])
  for(const [[id,qty]] of ordered){
   const choices=products(id).filter(p=>forSale(p)&&(!l||p.lang===l)&&(!cond||p.cond===cond)).sort((a,b)=>a.price-b.price)
   let left=qty
   for(const p of choices){
    const n=Math.min(left,api.bag()[p.id]||0)
    left-=n;if(n)covered.push(n)
   }
   for(const p of choices){
    const n=Math.min(left,Math.max(0,avail(p)-(api.bag()[p.id]||0)),Math.floor(budget/p.price))
    if(n){rows.push({p,n});left-=n;budget-=n*p.price}
    if(!left)break
   }
   if(left)lost.push({dex:id,qty:left,name:(d.cards.get(id)?.name||id)+' · '+id})
  }
  return {rows,lost,covered:sum(covered)}
 }
 const coverage=list=>{
  const {rows,covered}=plan(list,languages[lang]||'')
  return '<p>'+sum(rows.map(x=>x.n))+' disponíveis na edição exata'+(rows.length?' · '+money(sum(rows.map(x=>x.n*x.p.price))):'')+(covered?' · '+covered+' na sacola':'')+'</p>'
 }
 function addMissing(list){
  modal('Conferir faltantes','<p>Mais baratas primeiro por número e edição. O limite prioriza o menor preço e não inclui a sacola.</p><div class="actions">'+select('ml','Idioma',['Todos',...Object.values(languages)],languages[lang])+select('mc','Estado',['Todos',...conditions])+cash('mb','Limite (R$)',null,false)+'</div><div id="choices"></div>')
  const el=$('#choices')
  function paint(){
   const read=k=>$('dialog [name="'+k+'"]').value.replace(/^Todos$/,'')
   const {rows,lost,covered}=plan(list,read('ml'),read('mc'),read('mb')===''?Infinity:Math.round(+read('mb')*100))
   const alt=lost.map(v=>[v,state().products.find(p=>forSale(p)&&idOf(p)!==v.dex&&d.cards.get(idOf(p))?.name===d.cards.get(v.dex)?.name)]).filter(x=>x[1])
   el.innerHTML=rows.map(({p,n},i)=>'<label class="line"><input type="checkbox" checked value="'+i+'"><span class="grow">'+n+' × '+e(p.name)+'<br><small>'+e(priced(p))+'</small></span>'+money(n*p.price)+'</label>').join('')+'<p>'+covered+' já na sacola · '+sum(lost.map(x=>x.qty))+' fora da seleção por saldo ou filtros.</p>'+(rows.length?action('Adicionar','confirmBag','','primary'):'')+(lost.length?'<hr>'+action('Registrar interesse','wish')+action('Copiar faltantes','copyMissing'):'')+(alt.length?'<p>Outras impressões com o mesmo nome. Confira o texto e a legalidade antes de comprar separadamente.</p>'+alt.map(([v,p])=>'<div class="line"><div class="grow">'+e(v.name)+' → '+e(p.name)+' · '+money(p.price)+'</div>'+b('Ver opção','product',p.id,'tiny')+'</div>').join(''):'')
   const checked=()=>[...el.querySelectorAll('input:checked')].map(x=>rows[+x.value])
   const confirm=$('[data-act="dx-confirmBag"]')
   if(confirm){
    el.onchange=()=>{confirm.textContent='Adicionar · '+money(sum(checked().map(x=>x.n*x.p.price)));confirm.disabled=!checked().length}
    el.onchange()
    confirm.onclick=()=>{for(const {p,n} of checked())api.bag()[p.id]=(api.bag()[p.id]||0)+n;api.persist();render();cart()}
   }
   if(lost.length){
    $('[data-act="dx-wish"]').onclick=()=>interest(lost)
    $('[data-act="dx-copyMissing"]').onclick=()=>navigator.clipboard.writeText(lost.map(x=>x.qty+' × '+x.name).join('\n')).then(()=>toast('Lista copiada')).catch(error)
   }
  }
  for(const input of dlg.querySelectorAll('select,input'))input.oninput=paint
  paint()
 }
 let wants=[],requested
 function interest(lines,choice=null){
  wants=lines.map(v=>{
   const c=d?.cards.get(v.dex)
   return c?{...v,name:c.name+' · '+numberOf(c),edition:c.set.name,image:c.images.pt||c.images.en}:v
  })
  requested=choice
  const first=wants[0]
  const card=d?.cards.get(first.dex)
  const label=choice?[choice.lang,choice.finish,choice.cond].filter(Boolean).join(' · ')||'Qualquer versão desta edição':''
  const prefs=choice?'<small class="full">'+e(label)+'</small>':
   select('lang','Idioma',['Todos',...Object.values(languages)],languages[lang])+select('cond','Estado',['Todos',...conditions])+fields('finish','Acabamento desejado')+cash('budget','Máximo por carta',null,false)
  const header=wants.length===1?(card?mini(card):'<b>'+e(first.name)+'</b>'):'<b>'+wants.length+' cartas da sua lista</b>'
  modal('Tenho interesse',header+'<form id="dexWish">'+prefs+
   fields('buyer','Nome ou apelido','','text','required maxlength="60" autocomplete="off"','full')+
   '<label class="full contactChoice"><input type="checkbox" name="consent"> A loja pode me chamar pelo WhatsApp quando houver estoque.</label>'+
   '<label class="full" id="wishPhone" hidden>WhatsApp com DDD<input name="phone" type="tel" autocomplete="off" maxlength="22" placeholder="(16) 9XXXX-XXXX" disabled></label>'+
   '<small class="full">O WhatsApp é opcional. Seu interesse ajuda a loja a repor o estoque. Não há reserva nem envio automático.</small>'+
   (api.demo?'<div class="full wishTest"><small>Teste local · use dados fictícios</small>'+action('Usar exemplo','wishSample','','bare tiny')+'</div>':'')+
   submit('Registrar interesse')+'</form>')
  const f=$('#dexWish').elements
  f.consent.onchange=()=>{
   $('#wishPhone').hidden=f.phone.disabled=!f.consent.checked
   f.phone.required=f.consent.checked
  }
 }
 async function reconcile(){
  const rows=ourOffers().filter(o=>o.status==='Concluída'&&!mine.settled?.includes(o.id))
  if(!rows.length)return
  await update(n=>{
   for(const o of rows){
    const x=n.owned.find(x=>same(o,x))
    if(x)x.qty-=o.accepted
    ;(n.settled??=[]).push(o.id)
   }
   n.owned=n.owned.filter(x=>x.qty>0)
  })
 }
 const quick=createCapture({
  showStorePrice,inRestock:()=>view()==='reposicao',admin:admin(),action,b,e,modal,dlg,money,option,products,owned,art,sets,tray,go,commit,
  addOwned:v=>update(n=>record(n,v)),
  queue:v=>{
   const rows=tray(),existing=rows.find(x=>!v.photoRef&&x.dex===v.dex&&label(x)===label(v)&&x.price===v.price&&x.cost===v.cost)
   if(existing)existing.qty+=v.qty;else rows.push(v)
   storeTray(rows);toast('No lote · '+sum(rows.map(x=>x.qty))+' cópias para salvar')
  },
  redraw:()=>{if($('#dexGrid'))grid()},
  showSaved:(c,item)=>{
   if(admin())return api.stockItem(item)
   mode='owned';edition=c.set.id;lang='';search=c.no;limit=30;go('album')
  }
 })
 let photoSource,currentSource
 function adjustPhoto(){
  const i=photoSource
  if(!i)return
  const slider=(label,key,min,max,value)=>'<label>'+label+'<input type="range" min="'+min+'" max="'+max+'" value="'+value+'" id="'+key+'"></label>'
  modal('Ajustar enquadramento','<p>Centralize a carta e deixe as quatro bordas visíveis.</p><div id="cropPreview"></div><div id="cropTools">'+slider('Zoom','zoom',100,400,145)+slider('Inclinação','angle',-30,30,0)+slider('Horizontal','horizontal',0,100,50)+slider('Vertical','vertical',0,100,50)+'</div>'+action('Ler recorte','rescan','','primary'))
  function preview(){
   const h=Math.min(i.width/.72,i.height)*100/Number($('#zoom').value)
   const frame={w:h*.72,h,x:i.width*$('#horizontal').value/100,y:i.height*$('#vertical').value/100,angle:Number($('#angle').value)}
   $('#cropPreview').replaceChildren(crop(i,frame))
  }
  $('#cropTools').oninput=preview;preview()
 }
 const suggestions=quick.suggestions
 async function scan(url){
  const m=$('#matches'),seq=++scanToken
  if(!m)return
  const progress=t=>{if(!m.isConnected||seq!==scanToken)return false;if(t)quick.loading(t);return true}
  m.replaceChildren()
  $('#lookupCard').value='';$('#lookupList').replaceChildren()
  progress('Localizando a carta…')
  try{
   let i=url
   if(typeof url==='string'){
    i=new Image();i.src=url;await i.decode()
    if(!progress(null))return
    photoSource=i
   }
   const sample=$('#sample')
   if(typeof url==='string')sample.dataset.original=url.startsWith('blob:')?'yes':'no'
   currentSource=i
   const preview=document.createElement('canvas')
   const ratio=Math.min(1,520/Math.max(i.width,i.height))
   preview.width=Math.round(i.width*ratio);preview.height=Math.round(i.height*ratio)
   preview.getContext('2d').drawImage(i,0,0,preview.width,preview.height)
   sample.replaceChildren(preview)

   const result=await identify(i,d,state().products,progress,scope)
   if(!progress(null))return
   quick.found(result)
  }catch{
   if(progress(null)){quick.loading('');m.textContent='Não foi possível ler a imagem. Tente outra foto ou busque pelo nome.'}
  }
 }
 const conditions=['NM','SP','SP-','MP+','MP','HP','DMG']
 function openCard(c,choice){
  if(!c)throw Error('Carta indisponível.')
  const codes=[...new Set(Object.keys(c.names))]
  const code=choice||(c.names[lang]?lang:c.names[preset.code]?preset.code:codes[0])
  selected=c;rarity=''
  const rows=products(c.id)
  const offers=rows
  const variants=owned(c.id)
  const image=art(c,code)
  modal(c.names[code]||c.name,'<div class="cardIdentity">'+'<div class="detailArt">'+(image?'<img alt="" src="'+e(image)+'">':'')+'</div>'+'<div><b>'+e(c.set.names[code]||c.set.name)+'</b><p>'+e(c.set.code)+' · '+e(numberOf(c))+'</p><small id="detailCaption" aria-live="polite"></small><small id="rarity">Consultando variantes…</small>'+(!c.images[code]?'<small>Imagem ilustrativa de referência</small>':'')+'</div></div>'+
   (['catalogue','album'].includes(view())?action(icon('plus')+(admin()?'Adicionar ao estoque':'Adicionar à coleção'),'quick',c.id,'primary quickOpen'):'')+
   (!admin()&&variants.length?'<h3>Na minha coleção</h3>'+variants.map(x=>'<div class="line"><span class="grow">'+e([x.lang,x.finish,x.cond].join(' · '))+'</span>'+action('−','reduce',mine.owned.indexOf(x),'tiny')+x.qty+action('+','increase',mine.owned.indexOf(x),'tiny')+action('Oferecer','sell',mine.owned.indexOf(x),'tiny')+'</div>').join(''):'')+
   (!admin()?store.detail(c,lang):offers.length?'<section class="storeVersions"><h3>Versões cadastradas</h3>'+offers.map(p=>'<div class="line"><span class="grow">'+e(priced(p))+'<br>'+(forSale(p)?'<b>'+money(p.price)+'</b> · ':'')+(avail(p)??'—')+(avail(p)===1?' livre':' livres')+(p.flag?'<small> Conferir cadastro</small>':'')+'</span>'+b('Entrada','move',p.id,'tiny')+b('Ficha','info',p.id,'tiny')+'</div>').join('')+'</section>':'')+
   '<hr><details class="fullCardForm"><summary>Outras opções de cadastro</summary><h3>'+(admin()?'Cadastrar nova versão':'Adicionar à coleção')+'</h3><form id="dexVariant"><label>Idioma<select id="dxLanguage" name="language">'+codes.map(k=>option(k,languages[k]+(!c.names[k]?' · manual':''),code)).join('')+'</select></label><label>Acabamento<select name="finish" id="dxFinish" required><option value="">Consultar…</option></select></label><label class="full" id="customWrap" hidden>Acabamento impresso<input name="custom" maxlength="100"></label>'+select('cond','Conservação',conditions,preset.cond||'NM')+number('qty','Quantidade',1)+(admin()?cash('price','Preço de venda (R$)')+cash('cost','Custo (R$)',null,false)+'<small class="full" id="marginPreview">Preencha preço e custo para calcular a margem bruta.</small>'+fields('location','Localização','','text','','full'):'')+
   '<small class="full" id="variantSource">Confira a carta física antes de salvar.</small><div id="detailPrice" class="full versionPrice" aria-live="polite" hidden></div>'+action('Incluir no lote','stage','','full')+(!admin()?action('Marcar no master set','goal','','full'):'')+submit(admin()?'Cadastrar e dar entrada':'Adicionar à coleção')+'</form></details><div class="dexExtras">'+
   (!admin()?action('Adicionar ao deck','incDeck',c.id):'')+'</div>')
  const finish=$('#dxFinish'),label=$('#variantSource')
  const lookup=corpus(c,code)
  function fill(choices,source){
   if(!finish.isConnected)return
   finish.innerHTML=(choices.length===1?'':'<option value="">Selecione</option>')+choices.map(t=>option(t,t,'')).join('')
   const own=(admin()?rows:variants).find(x=>x.lang===languages[code]&&choices.includes(x.finish))
   if(own)finish.value=own.finish
   else if(choices.includes(preset.finish))finish.value=preset.finish
   label.textContent=source
  }
  const fallback=()=>{
   if(!finish.isConnected)return
   $('#rarity').textContent='Variante a confirmar'
   fill(['A conferir'],'Sem acabamentos documentados disponíveis. Confira a carta física.')
  }
  if(!c.names[code])return fallback()
  details(c,code).catch(()=>({})).then(async data=>{
   if(!finish.isConnected)return
   rarity=data.rarity||''
   $('#rarity').textContent=[rarity,data.illustrator].filter(Boolean).join(' · ')||'Raridade não informada'
   let list=variantsFor(data)
   if(!list.some(Boolean))list=alternatives(await lookup)
   if(!finish.isConnected)return
   if(!list.some(Boolean))return fallback()
   const renderVersion=()=>{
    displayPrint({frame:$('.detailArt'),caption:$('#detailCaption'),note:label,c,code,finish:finish.value,data,lookup,
     personal:admin()?[]:variants,products:rows,fallback:image})
    updatePrice()
   }
   const condition=finish.form.elements.cond
   const updatePrice=()=>showStorePrice($('#detailPrice'),c,code,finish.value,condition.value)
   condition.onchange=updatePrice
   finish.onchange=renderVersion
   fill([...new Set(list.filter(Boolean))],'TCGdex');renderVersion()
  }).catch(fallback)
 }
 async function update(fn,after){
  await navigator.locks.request(personal,()=>{
   const next=read()
   if(next.rev!==mine.rev){mine=next;throw Error('Coleção alterada em outra aba. Reabra a ficha.')}
   fn(next);next.rev++
   localStorage.setItem(personal,JSON.stringify(next));mine=next
  })
  if(after)after()
 }
 function saveCsv(){
  const rows=[['Carta','Edição','Nº','Idioma','Acabamento','Estado','Qtd.','ID'],...mine.owned.map(o=>{const c=d.cards.get(o.id);return [c?.name,c?.set.name,c?.no,o.lang,o.finish,o.cond,o.qty,o.id]})]
  const csv=rows.map(r=>r.map(x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+String(x??'').replaceAll('"','""')+'"').join(';')).join('\r\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));a.download='minhas-cartas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 async function act(k,id){
  if(k==='interest'&&!admin()){
   const v=JSON.parse(id),c=d.cards.get(v.dex)
   if(!c)return
   return interest([{dex:c.id,name:c.name,qty:1}],v)
  }
  if(k==='wishSample'&&api.demo){
   const f=$('#dexWish').elements
   f.buyer.value='Dani Teste';f.consent.checked=true;f.consent.onchange()
   f.phone.value='(00) 90000-0000'
   return
  }
  if(k==='restock'&&admin()){
   const [dex,language,finish,cond]=JSON.parse(id)
   const code=Object.keys(languages).find(k=>languages[k]===language)
   d||=await loadDex()
   if(view()==='reposicao')return quick.review(d.cards.get(dex),false,code,{finish,cond,language})
   return
  }
  if(k==='quick'){mine=read();return quick.review(d.cards.get(id),!!$('#sample canvas'),$('#dxLanguage')?.value||lang)}
  if(k==='correct')return quick.chooseOther()
  if(k==='saved'||k==='continue')return quick.finished(k==='saved')
  if(k==='adjust')return adjustPhoto()
  if(k==='rescan'){
   const img=$('#cropPreview canvas')
   dlg.close();return scan(img)
  }
  if(k==='openSet'){edition=id;mode='all';search=lang='';go('album');return}
  if(k==='wantProduct'){
   const p=state().products.find(x=>x.id===+id)
   return interest([{dex:idOf(p)||'sku-'+id,name:p.name,qty:1,edition:p.edition}],{lang:p.lang,finish:p.finish,cond:p.cond})
  }
  if(k==='tray')return showTray()
  if(k==='trayMinus'||k==='trayPlus'){
   const rows=tray();rows[+id].qty+=k==='trayPlus'?1:-1
   storeTray(rows.filter(x=>x.qty>0));draw();return showTray()
  }
  if(k==='bulk')return offerBatch()
  if(k==='stage'||k==='goal'){
   const f=$('#dexVariant')
   if(!f.reportValidity())return
   staging=k
   try{return await save(f,Object.fromEntries(new FormData(f)))}finally{staging=false}
  }
  if(k==='dropGoal')return update(n=>n.goals.splice(+id,1),draw)
  if(k==='artSearch'){mode='all';edition=lang='';search=mine.pokemon;draw();return}
  if(k==='publish'){
   const publish=$('[data-act="dx-publish"]')
   if(publish?.disabled)return
   if(publish)publish.disabled=true
   try{
   const rows=tray()
   if(!rows.length)return
   if(admin())await commit({type:'ops-batch',lines:rows})
   else await update(n=>rows.forEach(v=>record(n,v)))
   storeTray([]);dlg.close();mode=admin()?'stock':'owned';go(admin()?'catalogue':'album');toast('Lote salvo');return
   }finally{if(publish)publish.disabled=false}
  }
  if(k==='sync')return sync(true)
  if(k==='reload')return render()
  if(k==='export')return saveCsv()
  if(k==='manual'){mode='all';edition=scope;lang=search='';go(admin()?'catalogue':'album');return}
  if(k==='card'){d||=await loadDex();mine=read();return openCard(d.cards.get(id))}
  if(k==='mode'||k==='clear'||k==='set'){
   if(k==='mode'){mode=id;if(mode==='sets')edition=''}
   if(k==='set'){mode='all';edition=id;$('#dex')?.scrollIntoView({block:'start'})}
   if(k==='clear')lang=edition=''
   search='';limit=30;draw();return
  }
  if(k==='next'){limit+=30;grid();return}
  if(k==='incDeck'||k==='decDeck')return update(n=>{
   const cards=n.decks[n.active].cards
   if(k==='incDeck'&&sum(Object.values(cards))>=60)throw Error('O deck já tem 60 cartas.')
   cards[id]=(cards[id]||0)+(k==='incDeck'?1:-1)
   if(cards[id]<=0)delete cards[id]
  },()=>{dlg.close();if($('#dex'))draw();toast('Deck atualizado · '+deck().name)})
  if(k==='newDeck')return modal('Novo deck','<form id="dexNew">'+fields('name','Nome','','text','required maxlength=40','full')+submit('Criar deck')+'</form>')
  if(k==='reduce'&&mine.owned[+id].qty<=pledged(mine.owned[+id]))throw Error('Cópias comprometidas em oferta.')
  if(k==='increase'||k==='reduce')return update(n=>{
   const x=n.owned[+id];x.qty+=k==='increase'?1:-1
   if(!x.qty)n.owned.splice(+id,1)
  },()=>{if($('#dex')&&!['scan','camera'].includes(view()))draw();openCard(selected)})
  if(k==='sell'){
   const x=mine.owned[+id]
   return modal('Oferecer à loja',mini(selected)+'<p>'+e([x.lang,x.finish,x.cond].join(' · '))+' · '+x.qty+' na coleção</p><form id="dexOffer" data-row="'+id+'">'+number('qty','Quantidade',1)+cash('price','Valor por carta (R$)')+fields('buyer','Apelido fictício','Colecionador','text','required maxlength=60','full')+'<small class="full">Simulação. As cópias continuam na coleção até a negociação presencial.</small>'+submit('Enviar proposta no piloto')+'</form>')
  }
  if(k==='review')return review(+id)
  if(k==='buySet')return addMissing(activeSet.map(c=>[c.id,1]))
  if(k==='buyDeck')return addMissing(Object.entries(deck().cards).map(([id,q])=>[id,Math.max(0,q-count(id))]).filter(x=>x[1]))
 }
 async function save(f,a){
  if(f.id==='dexQuick')return quick.save(f)
  if(f.id==='dexWish'){
   const choice=requested||{lang:a.lang==='Todos'?'':a.lang,cond:a.cond==='Todos'?'':a.cond,finish:a.finish?.trim()||''}
   const sample=api.demo&&a.phone?.replace(/\D/g,'')==='00900000000'
   await commit({type:'ops-interest',silent:true,buyer:a.buyer,...choice,consent:a.consent==='on',phone:sample?'':a.phone,sample,budget:Math.round(100*(a.budget||0)),lines:wants})
   toast(a.consent?'Interesse salvo com autorização de contato.':'Interesse registrado para reposição.')
   return
  }
  if(f.id==='dexGoal')return update(n=>{n.pokemon=a.name.trim()},draw)
  if(f.id==='dexReview'){
   const id=Number(f.dataset.id)
   const o=state().offers.find(x=>x.id===id)
   const decision=a.decision==='Aceitar contraproposta'?'A conferir':a.decision
   await commit({type:'ops-trade',id,qty:+a.qty,price:decision==='A conferir'?o.price:Math.round(+a.price*100),sale:Math.round(a.sale*100),cond:a.cond,decision,credit:a.payment==='Crédito'})
   return
  }
  if(f.id==='dexLot'){
   const lines=[]
   mine.owned.forEach((x,i)=>{
    const qty=Number(a['q'+i])
    if(!qty)return
    if(qty>x.qty-pledged(x)-1)throw Error('Quantidade acima das repetidas livres.')
    const c=d.cards.get(x.id)
    lines.push({lang:x.lang,cond:x.cond,finish:x.finish,dex:c.id,image:art(c),name:c.name,edition:c.set.name,number:numberOf(c),qty,price:Math.round(+a['v'+i]*100)})
   })
   if(!lines.length)throw Error('Selecione ao menos uma carta.')
   await commit({type:'offers',buyer:a.buyer,lines})
   const batch=state().rev
   return update(n=>{(n.offers??=[]).push(...state().offers.filter(o=>o.batch===batch).map(o=>o.id))},()=>{mode='offers';draw()})
  }
  if(f.id==='dexNew')return update(n=>{
   if(!a.name.trim())throw Error('Informe um nome.')
   n.active=n.decks.push({name:a.name.trim(),cards:{}})-1
  },()=>{dlg.close();draw()})
  const c=selected,qty=Number(a.qty)
  if(!Number.isSafeInteger(qty)||qty<1||qty>9999)throw Error('Revise a quantidade.')
  const info={dex:c.id,name:c.name+' ('+numberOf(c)+')',edition:c.set.name,number:numberOf(c)}
  if(f.id==='dexOffer'){
   const x=mine.owned[Number(f.dataset.row)]
   if(qty>x.qty)throw Error('Quantidade superior à coleção.')
   const open=(state().offers||[]).filter(o=>mine.offers?.includes(o.id)&&o.dex===x.id&&o.lang===x.lang&&o.cond===x.cond&&o.finish===x.finish&&!['Recusada','Concluída'].includes(o.status))
   if(sum(open.map(o=>o.qty))+qty>x.qty)throw Error('Cópias já oferecidas à loja.')
   if(qty===x.qty&&!confirm('Esta é a última cópia dessa versão. Oferecer mesmo assim?'))return
   await commit({type:'offer',...info,qty,buyer:a.buyer,price:Math.round(+a.price*100),lang:x.lang,finish:x.finish,cond:x.cond})
   const key=state().rev
   return update(n=>{(n.offers??=[]).push(key)},()=>{mode='offers';go('album');toast('Proposta registrada no piloto')})
  }
  const version={lang:languages[a.language],cond:a.cond,finish:a.finish==='*'?a.custom.trim():a.finish}
  if(!version.finish)throw Error('Informe o acabamento.')
  const exact=$('.detailArt')?.dataset.exact
  const chosen=corpusUrl(exact)?exact:art(c,a.language)
  if(staging==='goal')return update(n=>{
   const goals=n.goals??=[]
   if(!goals.some(v=>v.dex===c.id&&v.lang===version.lang&&v.finish===version.finish))goals.push({...info,...version})
  },()=>{mode='goals';dlg.close();go('album')})
  if(staging==='stage'){
   preset={code:a.language,cond:a.cond,finish:version.finish}
   const rows=tray()
   const entry={...info,...version,qty,rarity,location:a.location,price:Math.round(+a.price*100),cost:a.cost?Math.round(+a.cost*100):null,image:chosen}
   const existing=rows.find(v=>v.dex===c.id&&label(v)===label(entry)&&(!admin()||v.price===entry.price&&v.cost===entry.cost))
   if(existing)existing.qty+=qty;else rows.push(entry)
   storeTray(rows);dlg.close();go(admin()?'scan':'camera');toast('Incluída no lote · '+sum(rows.map(x=>x.qty))+' cópias');return
  }
  if(admin()){
   const current=products(c.id).find(p=>p.lang===version.lang&&p.cond===version.cond&&p.finish===version.finish)
   if(current)throw Error('Versão já cadastrada. Use Entrada na linha correspondente.')
   return commit({type:'variant',...info,...version,qty,rarity,location:a.location,price:Math.round(+a.price*100),cost:a.cost===''?null:Math.round(+a.cost*100),image:chosen})
  }
  return update(n=>record(n,{dex:c.id,...version,qty,image:chosen}),()=>{dlg.close();mode='owned';edition=search=lang='';go('album');toast('Adicionada à sua coleção')})
 }
 document.addEventListener('input',ev=>{
  if(ev.target.form?.id==='dexVariant'&&$('#marginPreview')){
   const f=ev.target.form.elements,price=Number(f.price.value),cost=Number(f.cost.value)
   $('#marginPreview').textContent=price>0&&f.cost.value!==''?'Margem bruta '+((price-cost)/price*100).toFixed(1).replace('.',',')+'% · '+money(Math.round(100*(price-cost)))+' por unidade antes das taxas.':'Preencha preço e custo para calcular a margem bruta.'
  }
  if(ev.target.id==='lookupCard'){
   const q=normalize(ev.target.value.trim())
   const matches=q?(scope?d.sets.get(scope).cards:d.all).filter(c=>q.split(/\s+/).every(w=>c.search.includes(w))).slice(0,10):[]
   if(q){scanToken++;quick.loading('');$('#matches').replaceChildren()}
   $('#lookupList').innerHTML=suggestions(matches)||(!q?'':'<p>Nenhuma carta com esses dados.</p>')
  }
  if(ev.target.id==='dexQuery'){search=ev.target.value;limit=30;grid()}})
 document.addEventListener('change',ev=>{
  const t=ev.target
  if(t.id==='dexSet'||t.id==='dexLang'){if(t.id==='dexSet')edition=t.value;else lang=t.value;limit=30;mode==='goals'?draw():grid()}
  if(t.id==='batchMode')quick.setBatch(t.checked)
  if(t.id==='scanSet'){
   scope=t.value;scanToken++;$('#lookupCard').value='';$('#lookupList').replaceChildren()
   if(currentSource)scan(currentSource)
   else $('#matches').textContent=''
  }
  if(t.id==='dexDeck')update(n=>{n.active=+t.value},draw).catch(error)
  if(t.id==='dxLanguage'){openCard(selected,t.value);$('.fullCardForm').open=true}
  if(t.id==='dxFinish'){$('#customWrap').hidden=t.value!=='*';$('#customWrap input').required=t.value==='*'}
 })
 document.addEventListener('error',ev=>{
  const img=ev.target
  if(img instanceof HTMLImageElement&&img.closest('#referenceArt,.detailArt'))return
  if(img instanceof HTMLImageElement&&corpusUrl(img.src)){img.src='marca.png';return}
  if(img instanceof HTMLImageElement&&img.src.includes('assets.tcgdex.net/')){
   if(img.src.includes('/pt/'))img.src=img.src.replace('/pt/','/en/')
   else if(img.closest('.spread'))img.remove()
   else{const note=document.createElement('span');note.className='noArt';note.textContent='Sem imagem';img.replaceWith(note)}
  }
 },true)
 window.addEventListener('storage',ev=>{if(ev.key===personal&&$('#dex')&&!dlg.open)render()})
 setInterval(()=>{if(document.visibilityState==='visible'&&d)sync(false)},3600000)
 return {panel,act,save,scan,refreshShop:store.refresh,snapshot:()=>({mode,edition,lang,search,limit}),restore:t=>{({mode,edition,lang,search,limit}=t)}}
}
