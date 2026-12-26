// Descritores locais de contraste e cor. Nenhum pixel da captura é enviado.
const W=9,H=12,N=W*H,features=N*3
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function descriptor(ctx){
 const pixels=ctx.getImageData(0,0,W*4,H*4).data
 const v=new Float32Array(features)
 for(let y=0,j=0;y<H*4;y++)for(let x=0;x<W*4;x++,j+=4){
  const k=(y>>2)*W+(x>>2),r=pixels[j],g=pixels[j+1],b=pixels[j+2]
  v[k]+=(r+2*g+b)/64
  v[k+N]+=(r-g)/16
  v[k+N*2]+=(b-g)/16
 }
 for(let offset=0;offset<features;offset+=N){
  let mean=0,sd=0
  for(let i=offset;i<offset+N;i++)mean+=v[i]/N
  for(let i=offset;i<offset+N;i++)sd+=(v[i]-mean)**2/N
  sd=Math.max(offset?9:15,Math.sqrt(sd))
  for(let i=offset;i<offset+N;i++)v[i]=Math.min(2.2,Math.max(-2.2,(v[i]-mean)/sd))*(offset ? .63 : 1)
 }
 let norm=0
 for(const x of v)norm+=x*x
 norm=Math.sqrt(norm)||1
 for(let i=0;i<features;i++)v[i]/=norm
 return v
}
function draw(ctx,i,frame){
 const {x,y,w,h,angle}=frame
 const {width,height}=ctx.canvas
 ctx.resetTransform();ctx.fillStyle='#777';ctx.fillRect(0,0,width,height)
 ctx.translate(width/2,height/2)
 ctx.scale(width/w,height/h);ctx.rotate(-angle*Math.PI/180)
 ctx.drawImage(i,-x,-y);ctx.resetTransform()
}
export function crop(i,frame){
 const c=canvas(720,1000)
 draw(c.getContext('2d'),i,frame)
 return c
}
export function reference(i){
 const ctx=canvas(W*4,H*4).getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(i,0,0,W*4,H*4)
 return btoa(String.fromCharCode(...descriptor(ctx).map(x=>128+Math.round(420*x)).map(x=>Math.min(255,Math.max(0,x)))))
}
let ready
async function index(){
 const response=await fetch(new URL('visual-index.json',import.meta.url))
 if(!response.ok)throw Error('Índice indisponível')
 return Object.entries(await response.json()).map(([id,key])=>({id,v:Float32Array.from(atob(key),c=>(c.charCodeAt(0)-128)/420)}))
}
export async function locate(i,subset,progress){
 const entries=(await (ready??=index())).filter(x=>!subset||x.id.startsWith(subset+'-')).map(x=>({...x,score:0}))
 if(!entries.length)return []
 const ctx=canvas(W*4,H*4).getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 const factor=Math.min(1,520/Math.max(i.width,i.height))
 if(factor<1){
  const reduced=canvas(Math.round(i.width*factor),Math.round(i.height*factor))
  reduced.getContext('2d').drawImage(i,0,0,reduced.width,reduced.height)
  i=reduced
 }
 const {width,height}=i
 const max=Math.min(width/.72,height)
 function measure(frame,items){
  draw(ctx,i,frame)
  const a=descriptor(ctx)
  for(const entry of items){
   let score=0
   for(let j=0;j<features;j++)score+=entry.v[j]*a[j]
   if(score>entry.score){entry.score=score;entry.frame=frame}
  }
 }
 measure({x:width/2,y:height/2,w:width,h:height,angle:0},entries)
 for(const scale of [1,.9,.8,.7,.6,.5,.4]){
  if(progress(null)===false)return []
  const h=max*scale,w=h*.72
  const nx=Math.min(7,Math.ceil((width-w)/(.11*w))),ny=Math.min(7,Math.ceil((height-h)/(.1*h)))
  for(let j=0;j<=nx;j++)for(let k=0;k<=ny;k++)for(const angle of [-8,0,8]){
   const x=w/2+j*(width-w)/(nx||1),y=h/2+k*(height-h)/(ny||1)
   measure({x,y,w,h,angle},entries)
  }
  await new Promise(r=>setTimeout(r,0))
 }
 const top=entries.sort((a,b)=>b.score-a.score).slice(0,8)
 for(const entry of top){
  for(const step of [.05,.025]){
   for(const key of ['x','y','w','h','angle']){
    const f=entry.frame
    if(!f)continue
    const delta=key==='angle'?step*90:step*(['x','w'].includes(key)?f.w:f.h)
    for(const sign of [-1,1])measure({...f,[key]:f[key]+delta*sign},[entry])
   }
  }
 }
 for(const {frame} of top)if(frame)for(const k of ['x','y','w','h'])frame[k]/=factor
 return top.sort((a,b)=>b.score-a.score)
}
