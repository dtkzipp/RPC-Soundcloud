"use strict";
// SoundCloud utilise une navigation dynamique. Ces sélecteurs pourraient changer.
let previous = "";
function find(...selectors) {
  for(const selector of selectors) {
    const result = document.querySelector(selector);
    if(result)return result;
  }
  return null;
}
function text(node) {return (node?.getAttribute?.("title")||node?.textContent||"").trim();}
function seconds() {
  const node=find(".playbackTimeline__timePassed span[aria-hidden=true]",
    ".playbackTimeline__timePassed","[class*=playbackTimeline__timePassed]");
  const matches=(node?.textContent||"0:00").match(/\d+/g)||[];
  return matches.map(Number).reduce((total,n)=>total*60+n,0);
}
function capture() {
  const titleElement=find(".playbackSoundBadge__titleLink",
    ".playbackSoundBadge__title a",".playbackSoundBadge__title");
  const artistElement=find(".playbackSoundBadge__lightLink",
    ".playbackSoundBadge__artistLink",
    ".playbackSoundBadge__titleContextContainer .sc-link-light");
  const play=find(".playControl",".playControls__play");
  const link=titleElement?.closest?.("a")?.href||titleElement?.href||"";
  const title=text(titleElement);
  const playing=Boolean(play?.classList.contains("playing")
    ||play?.getAttribute("aria-label")?.toLowerCase().includes("pause")
    ||play?.getAttribute("title")?.toLowerCase().includes("pause"));
  return {type:"track",title:title.slice(0,250),artist:text(artistElement).slice(0,250),
    url:link.startsWith("https://soundcloud.com/")?link:"",
    playing:playing&&Boolean(title),elapsed:seconds()};
}
function update() {
  const snapshot=capture();
  const value=JSON.stringify(snapshot);
  if(value===previous)return;
  previous=value;
  browser.runtime.sendMessage(snapshot).catch(()=>{});
}
const observer=new MutationObserver(()=>{
  if(document.visibilityState==="visible")update();
});
observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,
  attributeFilter:["class","title","aria-label","href"]});
setInterval(update,3000);
document.addEventListener("visibilitychange",update);
window.addEventListener("pagehide",()=>{
  browser.runtime.sendMessage({type:"track",title:"",artist:"",url:"",
    playing:false,elapsed:0}).catch(()=>{});
});
update();
