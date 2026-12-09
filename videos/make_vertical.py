s = open('largo.html', encoding='utf-8').read()
css = """
html,body,#stage{width:1080px!important;height:1920px!important}
.slab{height:1920px!important}
.tl,.vl{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
.tl{transform:translate(20px,120px) scale(.82)}
.vl{transform:translate(-828px,723px) scale(1.05)}
#s7 .vl{transform:translate(-931px,723px) scale(1.05)}
#s8 .tl{transform:translate(-324px,515px) scale(.9)}
"""
s = s.replace("</style>", css + "</style>", 1)
wrap = """
$$('.scene').forEach(sc=>{
  const tl=document.createElement('div');tl.className='tl';const vl=document.createElement('div');vl.className='vl';
  [...sc.children].forEach(c=>{if(c.classList.contains('grid'))return;
    const toText=c.matches('.w,#bar3,#tooth3b,#s8a,#s8b');(toText?tl:vl).appendChild(c)});
  sc.appendChild(tl);sc.appendChild(vl);
});
"""
s = s.replace("window.ready=", wrap + "window.ready=", 1)
s=s.replace("left:720px;top:350px;font-size:160px','cuidados'","left:680px;top:350px;font-size:160px','cuidados'")
s=s.replace("top:130px;font-size:80px','y esas mismas notificaciones'","top:130px;font-size:68px','y esas mismas notificaciones'").replace("top:250px;font-size:100px','hacen que tus pacientes'","top:250px;font-size:86px','hacen que tus pacientes'")
open('largo_v.html', 'w', encoding='utf-8').write(s)
