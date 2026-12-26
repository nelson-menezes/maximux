import {samePrint,displayPrint,corpus,alternatives,corpusUrl} from './prints.mjs?v=shop4'
import {details,languages,numberOf,variantsFor} from './database.mjs?v=shop4'

const glyphs={
 gallery:'M3 4h18v16H3z M3 17l5-5 4 4 4-5 5 6 M15 8a1 1 0 1 0-2 0 1 1 0 1 0 2 0',
 check:'M5 12l4 4 10-10',back:'M20 12H4m7-7-7 7 7 7',
 scan:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M2 12h20',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0m-2 5 6 6'
}
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+glyphs[k]+'"/></svg>'
const $=selector=>document.querySelector(selector)
const conditions={NM:'Quase nova',SP:'Pouco usada','SP-':'Uso leve','MP+':'Uso moderado +',MP:'Uso moderado',HP:'Muito usada',DMG:'Danificada'}
const pending='A conferir'
const steps=n=>'<ol class="scanSteps">'+['Escanear','Conferir','Adicionar'].map((v,i)=>'<li class="'+(i<n?'done':i===n?'now':'')+'"><i>'+(i<n?glyph('check'):i+1)+'</i>'+v+'</li>').join('')+'</ol>'

export function createCapture(api){
 const {admin,action,b,e,modal,dlg,option,products,owned,art,sets,tray,commit,addOwned,showSaved,queue}=api
 let batch=false,last,source
 const returnTo=admin?'catalogue':'album'
 const start=admin?'scan':'camera'
 const destination=admin?'Adicionar ao estoque':'Adicionar à coleção'
 const photo=()=>'<label class="pickPhoto">'+glyph('gallery')+'Escolher foto<input id="scanFile" type="file" accept="image/*"></label>'
 const camera=()=>'<label class="pickPhoto primary">'+glyph('camera')+'Escanear carta<input id="takePhoto" type="file" accept="image/*" capture="environment"></label>'
 function entry(scope){

  const items=tray().reduce((sum,x)=>sum+x.qty,0)
  return '<div class="scanHome"><div class="scanTop">'+b(glyph('back')+(admin?'Catálogo':'Minhas cartas'),'go',returnTo,'bare')+
    (items?action('Ver lote · '+items,'tray','','tiny'):'')+'</div>'+
    steps(0)+'<div class="scanBody">'+
    '<div class="scanArt"><div class="finder"><div id="sample"><img src="fotos/1091.jpg" alt="Exemplo de enquadramento"></div></div><div class="sweep"></div><div id="scanStatus" role="status"></div></div>'+
    '<div class="scanOptions"><h1>'+destination+'</h1><p>Enquadre a carta inteira e evite reflexos.</p>'+
    '<div class="scanButtons">'+camera()+photo()+'</div>'+
    '<div id="matches" aria-live="polite"></div>'+
    '<div class="scanDivider">ou</div><div class="scanSearch">'+glyph('search')+'<input type="search" id="lookupCard" placeholder="Buscar nome ou número" aria-label="Buscar nome ou número"></div><div id="lookupList"></div>'+
    '<div class="scanMore">'+b('Testar com Mega Gengar','demo','','bare')+
    '<details '+(batch||scope?'open':'')+'><summary>Opções</summary><label>Filtrar por coleção'+sets('scanSet',scope)+'</label><label><input id="batchMode" type="checkbox" '+(batch?'checked':'')+'> Montar lote antes de salvar</label></details></div></div></div>'+
    '<p class="scanFoot">Sua foto fica neste dispositivo.</p></div>'
 }
 function loading(text){
  const zone=$('.scanHome')
  if(!zone)return
  zone.classList.toggle('isReading',!!text)
  $('#scanStatus').textContent=text||''
 }
 function suggestions(items){
  return items.map(c=>action('<span class="pickArt">'+image(c)+'</span><span><b>'+e(c.name)+'</b><small>'+e(c.set.name)+' · '+e(numberOf(c))+'</small></span><strong>›</strong>','quick',c.id,'pickMatch')).join('')
 }
 function image(c,lang){
  const src=products(c.id).find(p=>p.image?.startsWith('fotos/')&&(!lang||languages[lang]===p.lang))?.image||art(c,lang)
  return src?'<img src="'+e(src)+'" alt="'+e(c.name)+'">':'<span class="noArt">Sem imagem</span>'
 }
 function found(items){
  loading('')
  const el=$('#matches')
  if(!el)return
  const adjust=action('Ajustar foto','adjust','','bare')
  if(!items.length){
   el.innerHTML='<p>Tente recortar a carta ou busque pelo nome abaixo.</p>'+adjust
   return
  }
  el.innerHTML='<div class="between"><b>Resultado da leitura</b>'+adjust+'</div>'+suggestions(items.map(x=>x.c))
  if(items[0].score>=55)review(items[0].c,true)
  else{el.insertAdjacentHTML('afterbegin','<p>Leitura incerta. Qual destas é a sua carta?</p>');el.scrollIntoView({block:'nearest'})}
 }
 function chooseOther(){
  dlg.close()
  const el=$('#lookupCard')
  if(el){el.focus({preventScroll:true});$('#matches').scrollIntoView({block:'start'})}
 }
 function review(c,fromScan=false,preferred='',request=null){
  if(!c)throw Error('Escolha uma carta no catálogo.')
  const versions=()=>admin?products(c.id):owned(c.id)
  const codes=Object.keys(c.names)
  const first=versions()[0],defaultLang=c.names[preferred]?preferred:(Object.keys(c.names).find(k=>languages[k]===first?.lang)||codes[0])
  const fromScanner=!!$('.scanHome')
  const toBatch=fromScanner&&batch
  const headline=fromScanner?'Conferir carta':destination
  const usePhoto=fromScan&&$('#sample canvas')&&$('#sample')?.dataset.original==='yes'
  const input=(name,label,options)=>'<label>'+label+'<select name="'+name+'">'+options+'</select></label>'
  modal(headline,'<div class="quickReview">'+(fromScanner?steps(1):'')+
   '<form id="dexQuick"><div class="scanID full">'+
   '<div class="scanReference"><div class="focusCard" id="referenceArt"></div><span class="finishCaption" id="artTitle" aria-live="polite"></span></div><div class="scanName"><h3>'+e(c.name)+'</h3><p>'+e(c.set.name)+'</p><strong>'+e(numberOf(c))+'</strong>'+
   '<div class="scanCount"><button type="button" aria-label="Diminuir quantidade" data-count="-1">−</button><input aria-label="Quantidade" type="number" name="qty" step="1" min="1" max="9999" inputmode="numeric" value="1" required><button type="button" aria-label="Aumentar quantidade" data-count="1">+</button></div>'+
   '<small id="stockNow"></small></div></div>'+
   (fromScan?'<div class="full scanCorrection">'+action('Não é essa carta?','correct','','bare')+action('Ajustar foto','adjust','','bare')+'</div>':'')+
   input('language','Idioma',codes.map(k=>option(k,languages[k],defaultLang)).join(''))+
   input('finish','Acabamento','')+

   input('cond','Estado',Object.entries(conditions).map(([k,v])=>option(k,k+' · '+v,request?.cond||first?.cond||'NM')).join(''))+
   (admin?'<label id="saleLabel">Venda (R$)<input type="number" inputmode="decimal" name="price" min="0.01" step="0.01" placeholder="Definir depois"></label><small class="full" id="saleHelp"></small>':'')+
   '<div class="full priceAndSource"><div id="printNote" aria-live="polite"></div><div id="versionPrice" class="versionPrice" aria-live="polite" hidden></div></div>'+
   (usePhoto?'<label id="saveRef" class="full" hidden><input type="checkbox" name="photoRef"> '+(admin?'Usar esta foto no estoque e na vitrine':'Guardar minha foto nesta coleção')+'</label>':'')+
   '<div class="full quickCTA"><button type="submit" class="primary" disabled>'+glyph('check')+(toBatch?'Incluir no lote':destination)+'</button></div>'+
   (admin?'<details class="full moreStock"><summary>Custo e localização</summary><div><label>Custo unitário (R$)<input type="number" inputmode="decimal" name="cost" min="0" step="0.01"></label><label>Localização<input name="location" maxlength="80"></label></div></details>':'')+
   '</form></div>')
  const form=$('#dexQuick'),f=form.elements
  const choice=()=>({lang:languages[f.language.value],cond:f.cond.value,finish:f.finish.value})
  const matching=()=>versions().find(x=>{
   const v=choice()
   return x.lang===v.lang&&x.cond===v.cond&&(x.finish||pending)===v.finish
  })
  const refresh=()=>{
   api.showStorePrice($('#versionPrice'),c,f.language.value,f.finish.value,f.cond.value)
   const item=matching(),n=item?(admin?item.q:item.qty):0
   $('#stockNow').textContent=n==null?'Saldo a conferir':(admin?'Em estoque · ':'Tenho · ')+n
   if(admin){
    const fixed=!!item
    if(fixed&&!f.price.readOnly)form.dataset.draft=f.price.value
    if(fixed)f.price.value=item.price?(item.price/100).toFixed(2):''
    else if(f.price.readOnly)f.price.value=form.dataset.draft||''
    f.price.readOnly=fixed
    f.location.disabled=fixed
    f.location.placeholder=fixed?(item.location||'Mesmo local'):'Ex. Pasta A'
    $('#saleHelp').textContent=fixed?'As cópias serão somadas ao cadastro existente.':(!f.price.value||choice().finish===pending?'Fica fora da vitrine até definir preço e acabamento.':'Esta versão ficará disponível na vitrine.')
   }
  }
  let fetchId=0,data=null,lookup
  const button=form.querySelector('button[type=submit]')
  const artbox=$('#referenceArt')
  const info=$('#printNote')
  const photo=fromScan?$('#sample canvas'):null
  if(photo){
   artbox.parentElement.remove()
   const pair=document.createElement('div')
   pair.className='photoPair full'
   const original=document.createElement('canvas')
   original.width=photo.width;original.height=photo.height
   original.getContext('2d').drawImage(photo,0,0)
   pair.innerHTML='<figure><figcaption>Sua foto</figcaption></figure><figure><figcaption id="artTitle" aria-live="polite">Referência</figcaption></figure>'
   pair.firstElementChild.prepend(original)
   pair.lastElementChild.prepend(artbox)
   form.prepend(pair)
   for(const figure of pair.querySelectorAll('figure')){
    figure.tabIndex=0;figure.role='button';figure.setAttribute('aria-expanded','false')
    figure.onclick=()=>{
     const expand=!figure.classList.contains('enlarged')
     for(const other of pair.children){
      other.classList.toggle('enlarged',other===figure&&expand)
      other.setAttribute('aria-expanded',String(other===figure&&expand))
     }
     if(expand)figure.scrollIntoView({block:'nearest'})
    }
    figure.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();figure.click()}}
   }
   form.querySelector('.scanID').classList.add('hasPhoto')
  }
  if(!photo){
   artbox.setAttribute('role','button');artbox.tabIndex=0
   artbox.setAttribute('aria-label','Ampliar ou reduzir carta')
   artbox.onclick=()=>{
    const expand=artbox.closest('.scanID').classList.toggle('expanded')
    artbox.setAttribute('aria-expanded',String(expand))
    artbox.scrollIntoView({block:'nearest'})
   }
   artbox.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();artbox.click()}}
  }
  const explicit=document.createElement('div')
  explicit.className='printChoices full'
  f.finish.parentElement.after(explicit)
  const drawVariant=()=>{
   const code=f.language.value,finish=f.finish.value
   displayPrint({frame:artbox,caption:$('#artTitle'),note:info,c,code,finish,data,lookup,
    products:products(c.id),personal:admin?[]:owned(c.id),fallback:art(c,code)})
   if(usePhoto){
    f.photoRef.checked=false
    $('#saveRef').hidden=!finish||finish===pending
   }
   for(const btn of explicit.children)btn.setAttribute('aria-pressed',String(btn.dataset.value===finish))
   const mismatch=request&&((request.language&&request.language!==languages[code])||(request.finish&&finish&&!samePrint(finish,request.finish)))
   if(mismatch)info.textContent='Confira a versão solicitada ('+[request.language,request.finish,request.cond].filter(Boolean).join(' · ')+').'
   button.disabled=!finish||!!form.dataset.saving
   refresh()
  }
  async function changeLang(){
   const code=f.language.value,seq=++fetchId
   data=null;lookup=corpus(c,code)
   f.finish.innerHTML='<option value="">Consultando…</option>'
   f.finish.disabled=true
   explicit.replaceChildren()
   drawVariant()
   const answer=await details(c,code).catch(()=>null)
   if(!form.isConnected||seq!==fetchId)return
   data=answer
   let choices=[...new Set(variantsFor(data||{}).filter(Boolean))]
   if(!choices.length)choices=alternatives(await lookup)
   if(!form.isConnected||seq!==fetchId)return
   f.finish.innerHTML=choices.length===0?option(pending,pending,pending):
    (choices.length>1?'<option value="">Escolher…</option>':'')+choices.map(v=>option(v,v,'')).join('')
   if(request?.finish&&seq===1){
    const found=choices.find(v=>samePrint(v,request.finish))
    if(found)f.finish.value=found
   }
   f.finish.disabled=false
   if(choices.length>1){
    for(const v of choices){
     const btn=document.createElement('button')
     btn.type='button';btn.dataset.value=v
     btn.textContent=v.replace(/^Reverse Holo · (Master Bola|Poké Bola)$/,'$1').replace(/^Reverse Holo · masterball$/i,'Master Ball').replace(/^Reverse Holo · pokeball$/i,'Poké Ball')
     btn.setAttribute('aria-label',v)
     btn.onclick=()=>{f.finish.value=v;drawVariant()}
     explicit.append(btn)
    }
   }
   f.finish.closest('label').classList.toggle('hasChoices',choices.length>1)
   drawVariant()
  }
  f.language.onchange=changeLang
  f.finish.onchange=drawVariant
  f.cond.onchange=refresh
  if(admin)f.price.oninput=refresh
  for(const el of form.querySelectorAll('[data-count]'))el.onclick=()=>{f.qty.value=Math.max(1,Math.min(9999,Number(f.qty.value)+Number(el.dataset.count)))}
  changeLang()
  source={form,c,toBatch,choice,matching,fromScanner,photo}
 }
 async function save(form){
  if(form!==source?.form||form.dataset.saving)return
  const {c,toBatch,choice,matching,fromScanner}=source
  const f=form.elements,v=choice(),qty=Number(f.qty.value),existing=matching()
  if(!v.finish)throw Error('Informe o acabamento.')
  if(!Number.isInteger(qty)||qty<1||qty>9999)throw Error('Revise a quantidade.')
  const code=f.language.value
  const entry={dex:c.id,qty,...v,name:c.name+' ('+numberOf(c)+')',number:numberOf(c),edition:c.set.name,image:art(c,code),price:admin?Math.round(Number(f.price.value)*100):null,cost:admin&&f.cost.value!==''?Math.round(Number(f.cost.value)*100):null,location:admin?f.location.value.trim():'',intake:true}
  const exact=$('#referenceArt').dataset.exact
  if(corpusUrl(exact))entry.image=exact
  if(f.photoRef?.checked&&v.finish!==pending){
   const jpeg=source.photo.toDataURL('image/jpeg',.77)
   if(jpeg.length>350000)throw Error('Foto grande demais. Desmarque a opção de usar como referência.')
   entry.photoRef=jpeg
  }
  form.dataset.saving='1'
  try{
   if(toBatch){queue(entry);dlg.close();api.go(start);return}
   if(admin){
    if(existing&&existing.q==null)throw Error('Confira o saldo desta versão no estoque antes de somar.')
    await commit({type:'ops-batch',silent:true,lines:[entry]})
   }else await addOwned(entry)
   const item=matching()
   last={c,item,entry,fromScanner}
   const total=admin?item.q:item.qty
   const name=qty===1?'1 carta adicionada':qty+' cartas adicionadas'
   modal(name,'<div class="quickReview scanSuccess" role="status">'+(fromScanner?steps(3):'')+
    '<div class="addedArt"><img alt="" src="'+e(entry.photoRef||item.photoRef||item.image||entry.image||'marca.png')+'"><i>'+glyph('check')+'</i></div><h3>'+e(c.name)+'</h3><p>'+e(c.set.name)+' · '+e(numberOf(c))+'</p>'+
    '<b>'+total+(total===1?' cópia':' cópias')+(admin?' no estoque':' na coleção')+'</b>'+
    '<small>'+e([v.lang,v.finish,v.cond].join(' · '))+'</small>'+
    (admin&&item.hidden?'<p>Salva no estoque, oculta na vitrine.</p>':'')+
    '<div class="scanButtons">'+(fromScanner?'<label class="pickPhoto primary">'+glyph('camera')+'Escanear próxima<input id="nextPhoto" type="file" accept="image/*" capture="environment"></label>':action(api.inRestock()?'Voltar à reposição':'Continuar no catálogo','continue','','primary'))+
    action(admin?'Ver no estoque':'Ver na coleção','saved')+'</div>'+
    (fromScanner?action('Concluir','continue','','bare'):'')+'</div>')
  }catch(err){delete form.dataset.saving;throw err}
 }
 function finished(show){
  dlg.close()
  if(!last)return
  if(show)return showSaved(last.c,last.item)
  if(last.fromScanner)api.go(returnTo)
  else api.redraw()
 }
 return {entry,review,loading,found,chooseOther,suggestions,save,finished,setBatch:value=>{batch=value}}
}
