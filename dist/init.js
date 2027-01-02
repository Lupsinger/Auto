'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),gl=canvas.getContext('webgl',{antialias:true,alpha:false});
if(!gl){$('err').classList.remove('hidden');$('err').textContent='Dein Browser unterstützt kein WebGL. Öffne das Spiel in einem Browser mit aktivierter Hardwarebeschleunigung.';throw Error('WebGL unavailable')}
window.addEventListener('error',e=>{if(e.filename&&/\/(graphics|game|init)\.js/.test(e.filename)){const box=$('err');box.classList.remove('hidden');box.textContent='Die Grafik konnte auf diesem Gerät nicht gestartet werden. Bitte lade die Seite neu oder verwende einen Browser mit WebGL-Unterstützung.'}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();const box=$('err');box.classList.remove('hidden');box.textContent='Die Grafikverbindung wurde unterbrochen. Bitte lade das Spiel neu.'});
