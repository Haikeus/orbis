'use strict';
/* ===== MQTT клиент (минимальный, встроенный) ===== */
function mqttEncodeStr(s){const b=new TextEncoder().encode(s);
 return [b.length>>8,b.length&255,...b]}
function mqttEncodeLen(n){const o=[];do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d)}while(n>0);return o}
function mqttPacket(type,payload){return new Uint8Array([type,...mqttEncodeLen(payload.length),...payload])}
class MiniMQTT{
 constructor(url,onMsg,onStatus){
  this.url=url;this.onMsg=onMsg;this.onStatus=onStatus;this.buf=new Uint8Array(0);this.connected=false;
 }
 connect(){
  return new Promise((resolve,reject)=>{
   let settled=false;
   try{this.ws=new WebSocket(this.url,'mqtt')}catch(e){reject(e);return}
   this.ws.binaryType='arraybuffer';
   const to=setTimeout(()=>{if(!settled){settled=true;try{this.ws.close()}catch(e){}reject(new Error('timeout'))}},9000);
   this.ws.onopen=()=>{
    const id='ef-'+Math.random().toString(36).slice(2,10);
    const vh=[...mqttEncodeStr('MQTT'),4,2,0,60];
    this.ws.send(mqttPacket(0x10,[...vh,...mqttEncodeStr(id)]));
   };
   this.ws.onmessage=ev=>{
    const data=new Uint8Array(ev.data);
    const merged=new Uint8Array(this.buf.length+data.length);
    merged.set(this.buf);merged.set(data,this.buf.length);this.buf=merged;
    this.parse();
    if(this.connected&&!settled){settled=true;clearTimeout(to);resolve()}
   };
   this.ws.onerror=()=>{if(!settled){settled=true;clearTimeout(to);reject(new Error('ws error'))}};
   this.ws.onclose=()=>{
    const was=this.connected;this.connected=false;
    clearInterval(this.pingTimer);
    if(this.onStatus)this.onStatus(false);
    if(!settled){settled=true;clearTimeout(to);reject(new Error('closed'))}
   };
  });
 }
 parse(){
  for(;;){
   if(this.buf.length<2)return;
   let mult=1,len=0,idx=1;
   for(;;){
    if(idx>=this.buf.length)return;
    const byte=this.buf[idx++];
    len+=(byte&127)*mult;mult*=128;
    if(!(byte&128))break;
    if(idx>5)return;
   }
   if(this.buf.length<idx+len)return;
   const type=this.buf[0]>>4;
   const payload=this.buf.slice(idx,idx+len);
   this.buf=this.buf.slice(idx+len);
   if(type===2){ // CONNACK
    this.connected=true;
    if(this.onStatus)this.onStatus(true);
    this.pingTimer=setInterval(()=>{try{this.ws.send(mqttPacket(0xC0,[]))}catch(e){}},25000);
   }else if(type===3){ // PUBLISH
    const tlen=(payload[0]<<8)|payload[1];
    const topic=new TextDecoder().decode(payload.slice(2,2+tlen));
    const msg=new TextDecoder().decode(payload.slice(2+tlen));
    this.onMsg(topic,msg);
   }
  }
 }
 subscribe(topic){
  this.ws.send(mqttPacket(0x82,[0,1,...mqttEncodeStr(topic),0]));
 }
 publish(topic,msg,retain){
  const payload=[...mqttEncodeStr(topic),...new TextEncoder().encode(msg)];
  this.ws.send(mqttPacket(retain?0x31:0x30,payload));
 }
 close(){try{this.ws.close()}catch(e){}}
}

