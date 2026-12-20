import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1280,720']});
const p = await b.newPage();
await p.setViewport({width:1280,height:720});
await p.setContent('<canvas id=c width=512 height=512></canvas><script>const gl=document.getElementById("c").getContext("webgl2"); document.title=gl?gl.getParameter(gl.VERSION):"NO WEBGL"; if(gl){gl.clearColor(0.2,0.1,0.3,1); gl.clear(gl.COLOR_BUFFER_BIT);}</script>');
console.log(await p.title());
await p.screenshot({path:'/tmp/opencode/webgl.png'});
await b.close();
