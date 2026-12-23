let installEvent
const installBtn=document.getElementById('installApp')
const appMode=window.matchMedia('(display-mode: standalone)')
const isiOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
function checkMode(){installBtn.hidden=appMode.matches||navigator.standalone===true}
checkMode()
appMode.addEventListener?.('change',checkMode)
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;checkMode()})
window.addEventListener('appinstalled',()=>{installEvent=null;installBtn.hidden=true;dlg.close();toast('MaximuX instalada')})
installBtn.onclick=async()=>{
 if(installEvent){
   const e=installEvent;installEvent=null
   try{await e.prompt();await e.userChoice;return}catch{}
 }
 const iphone='<ol><li>Abra este link no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (quadrado com seta para cima). Se necessário, toque em <b>…</b> primeiro.</li><li>Escolha <b>Adicionar à Tela de Início</b>. Se aparecer, ative <b>Abrir como App da Web</b>.</li><li>Toque em <b>Adicionar</b>.</li></ol>'
 const android='<ol><li>Abra este link no <b>Chrome</b>, fora do WhatsApp.</li><li>Toque no menu <b>⋮</b> e escolha <b>Adicionar à tela inicial</b> ou <b>Instalar aplicativo</b>.</li><li>Confirme a instalação.</li></ol>'
 modal('Instalar MaximuX','<div class="row installLogo"><img src="img/app-180.png" width="60" height="60" alt=""><b>MaximuX TCG</b></div><details '+(isiOS?'open':'')+'><summary>iPhone e iPad</summary>'+iphone+'</details><details '+(isiOS?'':'open')+'><summary>Android</summary>'+android+'</details><p>Os dados desta demonstração ficam neste navegador. O app instalado pode iniciar com uma coleção separada.</p><button class="secondary wide" id="copyLink">Copiar link para abrir no navegador</button>')
 document.querySelector('#copyLink').onclick=async function(){try{await navigator.clipboard.writeText(new URL('./',location.href).href);this.textContent='Link copiado'}catch{this.textContent=new URL('./',location.href).href}}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(e=>console.warn('Cache offline indisponível',e))
