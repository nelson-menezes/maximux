// Illustrative finish only. Never write this rendering to stock or the album.
function texture(kind,finish){
 const layer=document.createElement('canvas')
 const w=layer.width=490,h=layer.height=674
 const g=layer.getContext('2d')
 g.scale(2,2)
 g.save()
 g.beginPath()
 if(kind!=='holo')g.roundRect(0,0,245,337,10)
 if(kind!=='full')g.rect(19,33,208,127)
 g.clip('evenodd')
 g.globalAlpha=.78
 const spectrum=g.createLinearGradient(0,0,296,192)
 const colors=['#611ebb44','#ee63ff87','#8bd3ffb0','#ffffffe0','#77fbea96','#f2fb6b4a','#ffbf7f14','#ff369b64','#7b55fe88']
 for(let i=0;i<3;i++)colors.forEach((col,j)=>spectrum.addColorStop((i*colors.length+j)/(colors.length*3-1),col))
 g.fillStyle=spectrum
 g.fillRect(0,0,w,h)
 for(let x=-180;x<490;x+=71){
  g.fillStyle='#ffffff72'
  g.beginPath();g.moveTo(x,0);g.lineTo(x+2,0);g.lineTo(x-210,337);g.lineTo(x-224,337);g.fill()
 }
 if(/Bola|Ball|Cosmos/i.test(finish)){
  const master=/Master/i.test(finish),cosmos=/Cosmos/i.test(finish)
  for(let row=0;row<10;row++)for(let col=0;col<8;col++){
   const x=col*36+18*(row%2),y=row*36+12
   g.strokeStyle='#ffffffa8'
   g.lineWidth=1.7
   g.beginPath();g.arc(x,y,cosmos?2+(row+col)%5:13,0,Math.PI*2);g.stroke()
   if(cosmos)continue
   g.beginPath();g.moveTo(x-13,y);g.lineTo(x-4,y);g.moveTo(x+4,y);g.lineTo(x+13,y);g.stroke()
   g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.stroke()
   if(master){g.font='bold 9px sans-serif';g.fillStyle='white';g.fillText('M',x-4,y-4)}
  }
 }
 g.restore()
 return layer
}

export function preview(frame,card,finish,specific){
 const img=frame.querySelector('img')
 frame.removeAttribute('data-foil')
 frame.style.removeProperty('--foil')
 if(!img)return 'Sem imagem'
 if(specific)return 'Foto da versão'
 const kind=/^Reverse/i.test(finish)?'reverse':/^Holo/i.test(finish)?
  (card.set.total&&Number(card.no)>card.set.total?'full':'holo'):''
 if(!kind)return 'Arte de referência'
 const layer=texture(kind,finish)
 // The transparent layer also works when an external host blocks canvas reads.
 frame.dataset.foil=kind
 frame.style.setProperty('--foil','url('+layer.toDataURL()+')')
 img.alt=card.name+' · Simulação de '+finish
 const source=new Image()
 source.crossOrigin='anonymous'
 source.onload=()=>{
  if(!img.isConnected||!frame.contains(img))return
  const ctx=layer.getContext('2d')
  ctx.globalCompositeOperation='destination-over'
  ctx.drawImage(source,0,0,245,337)
  img.src=layer.toDataURL('image/png')
  frame.removeAttribute('data-foil')
  frame.style.removeProperty('--foil')
 }
 source.src=img.src
 return 'Simulação · '+finish
}
