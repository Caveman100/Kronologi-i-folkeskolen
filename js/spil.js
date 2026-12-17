/* ==========================================================================
   SPILLETS KODE  (js/spil.js)
   ==========================================================================

   Denne fil er selve spillet: regler, skærme, online-spil, lyd og musik.

   Det meste af filen er "minificeret": den er oprindeligt skrevet som flere
   filer og derefter presset sammen af værktøjet esbuild, så navne er
   forkortet til ét-to bogstaver og alt står på få, meget lange linjer.
   Den oprindelige kildekode findes ikke i repoet. Senere tilføjelser er
   skrevet i hånden og er læsbare (se overskrifterne nedenfor).

   Vil du ændre tider, antal kort, lydstyrke eller relay-adresse, så brug
   indstillinger.js. Farver og udseende: css/. Kort: sets/.
   Ret helst kun i de læsbare dele. Små, præcise rettelser i de minificerede
   linjer er mulige, men test bagefter (se LÆS-MIG.md).

   INDHOLD (søg efter overskrifterne):
     - Starten (minificeret): esbuild-hjælpere og PeerJS-biblioteket (gammel
       online-forbindelse via WebRTC; tredjepartskode, rør den ikke). Midt i
       ligger spillets regler: funktionen Ne(tilstand, handling) med
       case "show", "select", "place", "discard", "next", "skip" ...
     - ONLINE-SPIL: FORBINDELSEN TIL RELAYEN
     - SKÆRME, OPSÆTNING, LOBBY OG TEGNING AF SPILLET
     - TURENS GANG
     - GÆT ÅRSTAL
     - TRÆK OG SLIP AF KORT
     - TIDSLINJEN, "DIN TUR"-OVERLAY OG SLUTSKÆRMEN
     - TILFØJELSER SKREVET I HÅNDEN (forlad spillet, lyde, (?)-knap, Læs mere,
       kortstørrelser, årstal på kortet, Overlevelse)
     - QUIZ: SPIL (TILSTAND A) OG ØV FEJL  (læsbar; skærmene og de gemte
       scorer ligger i js/quiz.js)
     - MUSIK
     - TIL TEST

   ORDLISTE over de vigtigste forkortede navne:
     k            spillets tilstand: spillere, hænder, tidslinje, hvis tur, fase
                  (k.phase er "turn", "play", "reveal", "discard" eller "end")
     B(handling)  udfør en handling, fx B({a:"place", slot:2}) = læg kortet på plads 2
     Ne(k, h)     spillets regler: giver den nye tilstand efter handlingen h
     I()          tegn hele spilskærmen igen ud fra k
     Fe(R, spl)   start et nyt spil med indstillingerne R og spillerne spl
     R            standardindstillinger for et nyt spil (fra indstillinger.js)
     y            spiltype: "local" (én skærm), "host" (vært) eller "guest" (deltager)
     O()          er det min tur på denne skærm?
     x[id]        kortet med dette id (title, year, desc ...)
     u("#id")     find et element på siden (som document.querySelector)
     v(tekst)     gør tekst sikker at sætte ind i HTML
     K("game")    vis en skærm (home, local, host, join, wait, game)
     me("home")   gå til en skærm og ryd op (fx forlad spillet)
     Ie(kort)     HTML for ét spillekort
     ne(boks)     tilpas teksten på kortene, så den kan være der
     Be(år)       skriv et årstal pænt, fx "500 f.Kr."
     A("ok")      afspil en lyd (flip, tick, turn, join, ok, bad, exact, win)
     pe(tekst)    vis en kort besked nederst på skærmen
     E.get/E.set  gem og hent indstillinger i browseren (localStorage, navne "htl-...")
     ee           er lyden slået til?
     H            det årstal, spilleren har skrevet ({guess, bc})
     C            igangværende byt af kort (null, når man ikke bytter)
     INDST        indstillingerne fra indstillinger.js
   ========================================================================== */

(()=>{const INDST=window.EPOKE_INDSTILLINGER||{};var or=Object.create;var ht=Object.defineProperty;var ar=Object.getOwnPropertyDescriptor;var lr=Object.getOwnPropertyNames;var cr=Object.getPrototypeOf,dr=Object.prototype.hasOwnProperty;var pr=t=>{throw TypeError(t)};var fr=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(n){throw e=0,n}},Ae=(t,e)=>{for(var n in e)ht(t,n,{get:e[n],enumerable:!0})},ur=(t,e,n,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of lr(e))!dr.call(t,s)&&s!==n&&ht(t,s,{get:()=>e[s],enumerable:!(r=ar(e,s))||r.enumerable});return t};var _n=(t,e,n)=>(n=t!=null?or(cr(t)):{},ur(e||!t||!t.__esModule?ht(n,"default",{value:t,enumerable:!0}):n,t));var ge=(t,e,n)=>e.has(t)?pr("Cannot add the same private member more than once"):e instanceof WeakSet?e.add(t):e.set(t,n);var Yt=fr((Zr,Wt)=>{"use strict";var f={};f.generateIdentifier=function(){return Math.random().toString(36).substring(2,12)};f.localCName=f.generateIdentifier();f.splitLines=function(t){return t.trim().split(`
`).map(e=>e.trim())};f.splitSections=function(t){return t.split(`
m=`).map((n,r)=>(r>0?"m="+n:n).trim()+`\r
`)};f.getDescription=function(t){let e=f.splitSections(t);return e&&e[0]};f.getMediaSections=function(t){let e=f.splitSections(t);return e.shift(),e};f.matchPrefix=function(t,e){return f.splitLines(t).filter(n=>n.indexOf(e)===0)};f.parseCandidate=function(t){let e;t.indexOf("a=candidate:")===0?e=t.substring(12).split(" "):e=t.substring(10).split(" ");let n={foundation:e[0],component:{1:"rtp",2:"rtcp"}[e[1]]||e[1],protocol:e[2].toLowerCase(),priority:parseInt(e[3],10),ip:e[4],address:e[4],port:parseInt(e[5],10),type:e[7]};for(let r=8;r<e.length;r+=2)switch(e[r]){case"raddr":n.relatedAddress=e[r+1];break;case"rport":n.relatedPort=parseInt(e[r+1],10);break;case"tcptype":n.tcpType=e[r+1];break;case"ufrag":n.ufrag=e[r+1],n.usernameFragment=e[r+1];break;default:n[e[r]]===void 0&&(n[e[r]]=e[r+1]);break}return n};f.writeCandidate=function(t){let e=[];e.push(t.foundation);let n=t.component;n==="rtp"?e.push(1):n==="rtcp"?e.push(2):e.push(n),e.push(t.protocol.toUpperCase()),e.push(t.priority),e.push(t.address||t.ip),e.push(t.port);let r=t.type;return e.push("typ"),e.push(r),r!=="host"&&t.relatedAddress&&t.relatedPort!==void 0&&(e.push("raddr"),e.push(t.relatedAddress),e.push("rport"),e.push(t.relatedPort)),t.tcpType&&t.protocol.toLowerCase()==="tcp"&&(e.push("tcptype"),e.push(t.tcpType)),(t.usernameFragment||t.ufrag)&&(e.push("ufrag"),e.push(t.usernameFragment||t.ufrag)),"candidate:"+e.join(" ")};f.parseIceOptions=function(t){return t.substring(14).split(" ")};f.parseRtpMap=function(t){let e=t.substring(9).split(" "),n={payloadType:parseInt(e.shift(),10)};return e=e[0].split("/"),n.name=e[0],n.clockRate=parseInt(e[1],10),n.channels=e.length===3?parseInt(e[2],10):1,n.numChannels=n.channels,n};f.writeRtpMap=function(t){let e=t.payloadType;t.preferredPayloadType!==void 0&&(e=t.preferredPayloadType);let n=t.channels||t.numChannels||1;return"a=rtpmap:"+e+" "+t.name+"/"+t.clockRate+(n!==1?"/"+n:"")+`\r
`};f.parseExtmap=function(t){let e=t.substring(9).split(" ");return{id:parseInt(e[0],10),direction:e[0].indexOf("/")>0?e[0].split("/")[1]:"sendrecv",uri:e[1],attributes:e.slice(2).join(" ")}};f.writeExtmap=function(t){return"a=extmap:"+(t.id||t.preferredId)+(t.direction&&t.direction!=="sendrecv"?"/"+t.direction:"")+" "+t.uri+(t.attributes?" "+t.attributes:"")+`\r
`};f.parseFmtp=function(t){let e={},n=t.substring(t.indexOf(" ")+1).split(";");for(let r=0;r<n.length;r++){let[s,...i]=n[r].trim().split("=");e[s.trim()]=i.length?i.join("="):void 0}return e};f.writeFmtp=function(t){let e="",n=t.payloadType;if(t.preferredPayloadType!==void 0&&(n=t.preferredPayloadType),t.parameters&&Object.keys(t.parameters).length){let r=[];Object.keys(t.parameters).forEach(s=>{t.parameters[s]!==void 0?r.push(s+"="+t.parameters[s]):r.push(s)}),e+="a=fmtp:"+n+" "+r.join(";")+`\r
`}return e};f.parseRtcpFb=function(t){let e=t.substring(t.indexOf(" ")+1).split(" ");return{type:e.shift(),parameter:e.join(" ")}};f.writeRtcpFb=function(t){let e="",n=t.payloadType;return t.preferredPayloadType!==void 0&&(n=t.preferredPayloadType),t.rtcpFeedback&&t.rtcpFeedback.length&&t.rtcpFeedback.forEach(r=>{e+="a=rtcp-fb:"+n+" "+r.type+(r.parameter&&r.parameter.length?" "+r.parameter:"")+`\r
`}),e};f.parseSsrcMedia=function(t){let e=t.indexOf(" "),n={ssrc:parseInt(t.substring(7,e),10)},r=t.indexOf(":",e);return r>-1?(n.attribute=t.substring(e+1,r),n.value=t.substring(r+1)):n.attribute=t.substring(e+1),n};f.parseSsrcGroup=function(t){let e=t.substring(13).split(" ");return{semantics:e.shift(),ssrcs:e.map(n=>parseInt(n,10))}};f.getMid=function(t){let e=f.matchPrefix(t,"a=mid:")[0];if(e)return e.substring(6)};f.parseFingerprint=function(t){let e=t.substring(14).split(" ");return{algorithm:e[0].toLowerCase(),value:e[1].toUpperCase()}};f.getDtlsParameters=function(t,e){return{role:"auto",fingerprints:f.matchPrefix(t+e,"a=fingerprint:").map(f.parseFingerprint)}};f.writeDtlsParameters=function(t,e){let n="a=setup:"+e+`\r
`;return t.fingerprints.forEach(r=>{n+="a=fingerprint:"+r.algorithm+" "+r.value+`\r
`}),n};f.parseCryptoLine=function(t){let e=t.substring(9).split(" ");return{tag:parseInt(e[0],10),cryptoSuite:e[1],keyParams:e[2],sessionParams:e.slice(3)}};f.writeCryptoLine=function(t){return"a=crypto:"+t.tag+" "+t.cryptoSuite+" "+(typeof t.keyParams=="object"?f.writeCryptoKeyParams(t.keyParams):t.keyParams)+(t.sessionParams?" "+t.sessionParams.join(" "):"")+`\r
`};f.parseCryptoKeyParams=function(t){if(t.indexOf("inline:")!==0)return null;let e=t.substring(7).split("|");return{keyMethod:"inline",keySalt:e[0],lifeTime:e[1],mkiValue:e[2]?e[2].split(":")[0]:void 0,mkiLength:e[2]?e[2].split(":")[1]:void 0}};f.writeCryptoKeyParams=function(t){return t.keyMethod+":"+t.keySalt+(t.lifeTime?"|"+t.lifeTime:"")+(t.mkiValue&&t.mkiLength?"|"+t.mkiValue+":"+t.mkiLength:"")};f.getCryptoParameters=function(t,e){return f.matchPrefix(t+e,"a=crypto:").map(f.parseCryptoLine)};f.getIceParameters=function(t,e){let n=f.matchPrefix(t+e,"a=ice-ufrag:")[0],r=f.matchPrefix(t+e,"a=ice-pwd:")[0];return n&&r?{usernameFragment:n.substring(12),password:r.substring(10)}:null};f.writeIceParameters=function(t){let e="a=ice-ufrag:"+t.usernameFragment+`\r
a=ice-pwd:`+t.password+`\r
`;return t.iceLite&&(e+=`a=ice-lite\r
`),e};f.parseRtpParameters=function(t){let e={codecs:[],headerExtensions:[],fecMechanisms:[],rtcp:[]},r=f.splitLines(t)[0].split(" ");e.profile=r[2];for(let i=3;i<r.length;i++){let a=r[i],o=f.matchPrefix(t,"a=rtpmap:"+a+" ")[0];if(o){let l=f.parseRtpMap(o),d=f.matchPrefix(t,"a=fmtp:"+a+" ");switch(l.parameters=d.length?f.parseFmtp(d[0]):{},l.rtcpFeedback=f.matchPrefix(t,"a=rtcp-fb:"+a+" ").map(f.parseRtcpFb),e.codecs.push(l),l.name.toUpperCase()){case"RED":case"ULPFEC":e.fecMechanisms.push(l.name.toUpperCase());break;default:break}}}f.matchPrefix(t,"a=extmap:").forEach(i=>{e.headerExtensions.push(f.parseExtmap(i))});let s=f.matchPrefix(t,"a=rtcp-fb:* ").map(f.parseRtcpFb);return e.codecs.forEach(i=>{s.forEach(a=>{i.rtcpFeedback.find(l=>l.type===a.type&&l.parameter===a.parameter)||i.rtcpFeedback.push(a)})}),e};f.writeRtpDescription=function(t,e){let n="";n+="m="+t+" ",n+=e.codecs.length>0?"9":"0",n+=" "+(e.profile||"UDP/TLS/RTP/SAVPF")+" ",n+=e.codecs.map(s=>s.preferredPayloadType!==void 0?s.preferredPayloadType:s.payloadType).join(" ")+`\r
`,n+=`c=IN IP4 0.0.0.0\r
`,n+=`a=rtcp:9 IN IP4 0.0.0.0\r
`,e.codecs.forEach(s=>{n+=f.writeRtpMap(s),n+=f.writeFmtp(s),n+=f.writeRtcpFb(s)});let r=0;return e.codecs.forEach(s=>{s.maxptime>r&&(r=s.maxptime)}),r>0&&(n+="a=maxptime:"+r+`\r
`),e.headerExtensions&&e.headerExtensions.forEach(s=>{n+=f.writeExtmap(s)}),n};f.parseRtpEncodingParameters=function(t){let e=[],n=f.parseRtpParameters(t),r=n.fecMechanisms.indexOf("RED")!==-1,s=n.fecMechanisms.indexOf("ULPFEC")!==-1,i=f.matchPrefix(t,"a=ssrc:").map(c=>f.parseSsrcMedia(c)).filter(c=>c.attribute==="cname"),a=i.length>0&&i[0].ssrc,o,l=f.matchPrefix(t,"a=ssrc-group:FID").map(c=>c.substring(17).split(" ").map(h=>parseInt(h,10)));l.length>0&&l[0].length>1&&l[0][0]===a&&(o=l[0][1]),n.codecs.forEach(c=>{if(c.name.toUpperCase()==="RTX"&&c.parameters.apt){let p={ssrc:a,codecPayloadType:parseInt(c.parameters.apt,10)};a&&o&&(p.rtx={ssrc:o}),e.push(p),r&&(p=JSON.parse(JSON.stringify(p)),p.fec={ssrc:a,mechanism:s?"red+ulpfec":"red"},e.push(p))}}),e.length===0&&a&&e.push({ssrc:a});let d=f.matchPrefix(t,"b=");return d.length&&(d[0].indexOf("b=TIAS:")===0?d=parseInt(d[0].substring(7),10):d[0].indexOf("b=AS:")===0?d=parseInt(d[0].substring(5),10)*1e3*.95-2e3*8:d=void 0,e.forEach(c=>{c.maxBitrate=d})),e};f.parseRtcpParameters=function(t){let e={},n=f.matchPrefix(t,"a=ssrc:").map(i=>f.parseSsrcMedia(i)).filter(i=>i.attribute==="cname")[0];n&&(e.cname=n.value,e.ssrc=n.ssrc);let r=f.matchPrefix(t,"a=rtcp-rsize");e.reducedSize=r.length>0,e.compound=r.length===0;let s=f.matchPrefix(t,"a=rtcp-mux");return e.mux=s.length>0,e};f.writeRtcpParameters=function(t){let e="";return t.reducedSize&&(e+=`a=rtcp-rsize\r
`),t.mux&&(e+=`a=rtcp-mux\r
`),t.ssrc!==void 0&&t.cname&&(e+="a=ssrc:"+t.ssrc+" cname:"+t.cname+`\r
`),e};f.parseMsid=function(t){let e,n=f.matchPrefix(t,"a=msid:");if(n.length===1)return e=n[0].substring(7).split(" "),{stream:e[0],track:e[1]};let r=f.matchPrefix(t,"a=ssrc:").map(s=>f.parseSsrcMedia(s)).filter(s=>s.attribute==="msid");if(r.length>0)return e=r[0].value.split(" "),{stream:e[0],track:e[1]}};f.parseSctpDescription=function(t){let e=f.parseMLine(t),n=f.matchPrefix(t,"a=max-message-size:"),r;n.length>0&&(r=parseInt(n[0].substring(19),10)),isNaN(r)&&(r=65536);let s=f.matchPrefix(t,"a=sctp-port:");if(s.length>0)return{port:parseInt(s[0].substring(12),10),protocol:e.fmt,maxMessageSize:r};let i=f.matchPrefix(t,"a=sctpmap:");if(i.length>0){let a=i[0].substring(10).split(" ");return{port:parseInt(a[0],10),protocol:a[1],maxMessageSize:r}}};f.writeSctpDescription=function(t,e){let n=[];return t.protocol!=="DTLS/SCTP"?n=["m="+t.kind+" 9 "+t.protocol+" "+e.protocol+`\r
`,`c=IN IP4 0.0.0.0\r
`,"a=sctp-port:"+e.port+`\r
`]:n=["m="+t.kind+" 9 "+t.protocol+" "+e.port+`\r
`,`c=IN IP4 0.0.0.0\r
`,"a=sctpmap:"+e.port+" "+e.protocol+` 65535\r
`],e.maxMessageSize!==void 0&&n.push("a=max-message-size:"+e.maxMessageSize+`\r
`),n.join("")};f.generateSessionId=function(){return Math.random().toString().substr(2,22)};f.writeSessionBoilerplate=function(t,e,n){let r,s=e!==void 0?e:2;return t?r=t:r=f.generateSessionId(),`v=0\r
o=`+(n||"thisisadapterortc")+" "+r+" "+s+` IN IP4 127.0.0.1\r
s=-\r
t=0 0\r
`};f.getDirection=function(t,e){let n=f.splitLines(t);for(let r=0;r<n.length;r++)switch(n[r]){case"a=sendrecv":case"a=sendonly":case"a=recvonly":case"a=inactive":return n[r].substring(2);default:}return e?f.getDirection(e):"sendrecv"};f.getKind=function(t){return f.splitLines(t)[0].split(" ")[0].substring(2)};f.isRejected=function(t){return t.split(" ",2)[1]==="0"};f.parseMLine=function(t){let n=f.splitLines(t)[0].substring(2).split(" ");return{kind:n[0],port:parseInt(n[1],10),protocol:n[2],fmt:n.slice(3).join(" ")}};f.parseOLine=function(t){let n=f.matchPrefix(t,"o=")[0].substring(2).split(" ");return{username:n[0],sessionId:n[1],sessionVersion:parseInt(n[2],10),netType:n[3],addressType:n[4],address:n[5]}};f.isValidSDP=function(t){if(typeof t!="string"||t.length===0)return!1;let e=f.splitLines(t);for(let n=0;n<e.length;n++)if(e[n].length<2||e[n].charAt(1)!=="=")return!1;return!0};typeof Wt=="object"&&(Wt.exports=f)});var U=TimelineSets.allCards(),Sn=[];var x=Object.fromEntries(U.map(t=>[t.id,t])),hr=["augustus","kalmarunionen","genforeningen"],w=["#e0564a","#4a90d9","#4cb878","#e8a33a","#a66bd6","#36c0c0"],mr=10;function gr(t){for(let e=t.length-1;e>0;e--){let n=Math.floor(Math.random()*(e+1));[t[e],t[n]]=[t[n],t[e]]}return t}function Be(t){let e=Math.abs(t).toLocaleString("da-DK");return t<0?(t<-3e3?"ca. ":"")+e+" f.Kr.":t<1e3?"år "+e:String(t)}function xn(set){return TimelineSets.deckCards(set)}
    function Rn(set,avoid){const ids=new Set(xn(set).map(card=>card.id));return TimelineSets.pickStartCards(set,avoid).filter(id=>ids.has(id))}
    function mt(t,e){let n=xn(t).length-TimelineSets.startCards(t).length;return Math.max(1,Math.min(mr,Math.floor(n/Math.max(1,e))))}function Fe(t,e){let n=t.anchors||Rn(t.set,t.avoidStart),r=gr(xn(t.set).filter(o=>!n.includes(o.id)).map(o=>o.id)),s=e.length,i=Math.min(t.hand,mt(t.set,s)),a=n.map(o=>({id:o,by:-1,ok:!0})).sort((o,l)=>x[o.id].year-x[l.id].year);return{v:Date.now()+Math.random(),draw:r.slice(i*s),discards:[],phase:"play",settings:{...t,hand:i},players:e.map((o,l)=>({id:o.id,name:o.name,avatar:o.avatar,color:w[l%w.length],hand:r.slice(l*i,(l+1)*i),swaps:s>1?t.swaps:0,right:0,wrong:0,exact:0,connected:o.connected!==!1})),timeline:a,cur:0,turnNo:1,total:i*s,ui:{sel:null,tip:!1,slot:-1},last:null,lastSwap:null}}function kr(t,e,n){let r=t[e-1],s=t[e];return(!r||x[r.id].year<=n)&&(!s||x[s.id].year>=n)}function vr(t,e){let n=0;for(;n<t.length&&x[t[n].id].year<=e;)n++;return n}function Tn(t,e){for(let n=1;n<=t.players.length;n++){let r=(e+n)%t.players.length;if(t.players[r].hand.length&&t.players[r].connected!==false)return r}return-1}var Oe=()=>({sel:null,tip:!1,slot:-1});function Ne(t,e,n,r){let s=structuredClone(t),i=s.players[s.cur],a=n==null||n===i.id;switch(e.a){case"show":return s.phase!=="turn"||!a?t:(s.phase="play",s.ui=Oe(),s);case"select":return s.phase!=="play"||!a||!i.hand.includes(e.id)?t:(s.ui={sel:e.id,tip:!1,slot:-1},s);case"tip":return s.phase!=="play"||!a||!s.ui.sel?t:(s.ui.tip=!s.ui.tip,s);case"hover":return s.phase!=="play"||!a?t:(s.ui.slot=e.slot,s);case"swap":{if(s.phase!=="play"||!a||i.swaps<1)return t;let o=s.players[e.other];return!o||e.other===s.cur||!i.hand.includes(e.mine)||!o.hand.includes(e.theirs)?t:(i.hand[i.hand.indexOf(e.mine)]=e.theirs,o.hand[o.hand.indexOf(e.theirs)]=e.mine,i.swaps--,s.ui={sel:e.theirs,tip:!1,slot:-1},s.lastSwap={by:s.cur,other:e.other,gave:e.mine,got:e.theirs,n:(s.lastSwap?.n||0)+1},s)}case"place":{if(e.id!=null){if(!i.hand.includes(e.id))return t;s.ui.sel=e.id;}if(s.phase!=="play"||!a||!s.ui.sel||!i.hand.includes(s.ui.sel))return t;let o=x[s.ui.sel],l=Math.max(0,Math.min(s.timeline.length,e.slot|0)),d=kr(s.timeline,l,o.year),c=s.settings.bonus&&Number.isFinite(e.guess)?Math.round(e.guess):null,p=c!==null&&c===o.year;if(c!==null)d=p;d?i.right++:i.wrong++,p&&d&&i.exact++,i.hand.splice(i.hand.indexOf(o.id),1);if(!d){let fresh=takeReplacement(s);if(!fresh){fresh=o.id;}i.hand.push(fresh);if(fresh===o.id){s.last={id:o.id,player:s.cur,slot:l,ok:false,correctAt:vr(s.timeline,o.year),guess:c,exact:false};s.phase="reveal";s.ui=Oe();return s;}}let g=vr(s.timeline,o.year);return s.timeline.splice(g,0,{id:o.id,by:s.cur,ok:d}),s.last={id:o.id,player:s.cur,slot:l,ok:d,correctAt:g,guess:c,exact:p,fresh:d?null:i.hand[i.hand.length-1]},s.phase=d&&p&&i.hand.length?"discard":"reveal",s.ui=Oe(),s}
 case"discard":{
 if(s.phase!=="discard"||!a || (e.id!==null && !i.hand.includes(e.id)))return t;
 if(e.id!==null){i.hand.splice(i.hand.indexOf(e.id),1);s.discards.push(e.id);}
 s.phase="reveal";s.last.rewardDone=true;return s;
 }case"next":{if(s.phase!=="reveal"||!r)return t;if(!i.hand.length){s.phase="end";return s;}let o=Tn(s,s.cur);return o<0?(s.phase="end",s):(s.cur=o,s.turnNo++,s.phase="play",s.last=null,s.ui=Oe(),s)}case"skip":{if(!r||!["turn","play","discard"].includes(s.phase))return t;let o=Tn(s,s.cur);return o<0||o===s.cur?t:(s.cur=o,s.phase="play",s.turnNo++,s.last=null,s.ui=Oe(),s)}default:return t}}function En(t){return t.players.map((e,n)=>({...e,i:n})).sort((e,n)=>e.hand.length-n.hand.length)}var gt=class{constructor(){this.encoder=new TextEncoder,this._pieces=[],this._parts=[]}append_buffer(e){this.flush(),this._parts.push(e)}append(e){this._pieces.push(e)}flush(){if(this._pieces.length>0){let e=new Uint8Array(this._pieces);this._parts.push(e),this._pieces=[]}}toArrayBuffer(){let e=[];for(let n of this._parts)e.push(n);return yr(e).buffer}};function yr(t){let e=0;for(let s of t)e+=s.byteLength;let n=new Uint8Array(e),r=0;for(let s of t){let i=new Uint8Array(s.buffer,s.byteOffset,s.byteLength);n.set(i,r),r+=s.byteLength}return n}function yt(t){return new kt(t).unpack()}function bt(t){let e=new vt,n=e.pack(t);return n instanceof Promise?n.then(()=>e.getBuffer()):e.getBuffer()}var kt=class{constructor(e){this.index=0,this.dataBuffer=e,this.dataView=new Uint8Array(this.dataBuffer),this.length=this.dataBuffer.byteLength}unpack(){let e=this.unpack_uint8();if(e<128)return e;if((e^224)<32)return(e^224)-32;let n;if((n=e^160)<=15)return this.unpack_raw(n);if((n=e^176)<=15)return this.unpack_string(n);if((n=e^144)<=15)return this.unpack_array(n);if((n=e^128)<=15)return this.unpack_map(n);switch(e){case 192:return null;case 193:return;case 194:return!1;case 195:return!0;case 202:return this.unpack_float();case 203:return this.unpack_double();case 204:return this.unpack_uint8();case 205:return this.unpack_uint16();case 206:return this.unpack_uint32();case 207:return this.unpack_uint64();case 208:return this.unpack_int8();case 209:return this.unpack_int16();case 210:return this.unpack_int32();case 211:return this.unpack_int64();case 212:return;case 213:return;case 214:return;case 215:return;case 216:return n=this.unpack_uint16(),this.unpack_string(n);case 217:return n=this.unpack_uint32(),this.unpack_string(n);case 218:return n=this.unpack_uint16(),this.unpack_raw(n);case 219:return n=this.unpack_uint32(),this.unpack_raw(n);case 220:return n=this.unpack_uint16(),this.unpack_array(n);case 221:return n=this.unpack_uint32(),this.unpack_array(n);case 222:return n=this.unpack_uint16(),this.unpack_map(n);case 223:return n=this.unpack_uint32(),this.unpack_map(n)}}unpack_uint8(){let e=this.dataView[this.index]&255;return this.index++,e}unpack_uint16(){let e=this.read(2),n=(e[0]&255)*256+(e[1]&255);return this.index+=2,n}unpack_uint32(){let e=this.read(4),n=((e[0]*256+e[1])*256+e[2])*256+e[3];return this.index+=4,n}unpack_uint64(){let e=this.read(8),n=((((((e[0]*256+e[1])*256+e[2])*256+e[3])*256+e[4])*256+e[5])*256+e[6])*256+e[7];return this.index+=8,n}unpack_int8(){let e=this.unpack_uint8();return e<128?e:e-256}unpack_int16(){let e=this.unpack_uint16();return e<32768?e:e-65536}unpack_int32(){let e=this.unpack_uint32();return e<2**31?e:e-2**32}unpack_int64(){let e=this.unpack_uint64();return e<2**63?e:e-2**64}unpack_raw(e){if(this.length<this.index+e)throw new Error(`BinaryPackFailure: index is out of range ${this.index} ${e} ${this.length}`);let n=this.dataBuffer.slice(this.index,this.index+e);return this.index+=e,n}unpack_string(e){let n=this.read(e),r=0,s="",i,a;for(;r<e;)i=n[r],i<160?(a=i,r++):(i^192)<32?(a=(i&31)<<6|n[r+1]&63,r+=2):(i^224)<16?(a=(i&15)<<12|(n[r+1]&63)<<6|n[r+2]&63,r+=3):(a=(i&7)<<18|(n[r+1]&63)<<12|(n[r+2]&63)<<6|n[r+3]&63,r+=4),s+=String.fromCodePoint(a);return this.index+=e,s}unpack_array(e){let n=new Array(e);for(let r=0;r<e;r++)n[r]=this.unpack();return n}unpack_map(e){let n={};for(let r=0;r<e;r++){let s=this.unpack();n[s]=this.unpack()}return n}unpack_float(){let e=this.unpack_uint32(),n=e>>31,r=(e>>23&255)-127,s=e&8388607|8388608;return(n===0?1:-1)*s*2**(r-23)}unpack_double(){let e=this.unpack_uint32(),n=this.unpack_uint32(),r=e>>31,s=(e>>20&2047)-1023,a=(e&1048575|1048576)*2**(s-20)+n*2**(s-52);return(r===0?1:-1)*a}read(e){let n=this.index;if(n+e<=this.length)return this.dataView.subarray(n,n+e);throw new Error("BinaryPackFailure: read index out of range")}},vt=class{getBuffer(){return this._bufferBuilder.toArrayBuffer()}pack(e){if(typeof e=="string")this.pack_string(e);else if(typeof e=="number")Math.floor(e)===e?this.pack_integer(e):this.pack_double(e);else if(typeof e=="boolean")e===!0?this._bufferBuilder.append(195):e===!1&&this._bufferBuilder.append(194);else if(e===void 0)this._bufferBuilder.append(192);else if(typeof e=="object")if(e===null)this._bufferBuilder.append(192);else{let n=e.constructor;if(e instanceof Array){let r=this.pack_array(e);if(r instanceof Promise)return r.then(()=>this._bufferBuilder.flush())}else if(e instanceof ArrayBuffer)this.pack_bin(new Uint8Array(e));else if("BYTES_PER_ELEMENT"in e){let r=e;this.pack_bin(new Uint8Array(r.buffer,r.byteOffset,r.byteLength))}else if(e instanceof Date)this.pack_string(e.toString());else{if(e instanceof Blob)return e.arrayBuffer().then(r=>{this.pack_bin(new Uint8Array(r)),this._bufferBuilder.flush()});if(n==Object||n.toString().startsWith("class")){let r=this.pack_object(e);if(r instanceof Promise)return r.then(()=>this._bufferBuilder.flush())}else throw new Error(`Type "${n.toString()}" not yet supported`)}}else throw new Error(`Type "${typeof e}" not yet supported`);this._bufferBuilder.flush()}pack_bin(e){let n=e.length;if(n<=15)this.pack_uint8(160+n);else if(n<=65535)this._bufferBuilder.append(218),this.pack_uint16(n);else if(n<=4294967295)this._bufferBuilder.append(219),this.pack_uint32(n);else throw new Error("Invalid length");this._bufferBuilder.append_buffer(e)}pack_string(e){let n=this._textEncoder.encode(e),r=n.length;if(r<=15)this.pack_uint8(176+r);else if(r<=65535)this._bufferBuilder.append(216),this.pack_uint16(r);else if(r<=4294967295)this._bufferBuilder.append(217),this.pack_uint32(r);else throw new Error("Invalid length");this._bufferBuilder.append_buffer(n)}pack_array(e){let n=e.length;if(n<=15)this.pack_uint8(144+n);else if(n<=65535)this._bufferBuilder.append(220),this.pack_uint16(n);else if(n<=4294967295)this._bufferBuilder.append(221),this.pack_uint32(n);else throw new Error("Invalid length");let r=s=>{if(s<n){let i=this.pack(e[s]);return i instanceof Promise?i.then(()=>r(s+1)):r(s+1)}};return r(0)}pack_integer(e){if(e>=-32&&e<=127)this._bufferBuilder.append(e&255);else if(e>=0&&e<=255)this._bufferBuilder.append(204),this.pack_uint8(e);else if(e>=-128&&e<=127)this._bufferBuilder.append(208),this.pack_int8(e);else if(e>=0&&e<=65535)this._bufferBuilder.append(205),this.pack_uint16(e);else if(e>=-32768&&e<=32767)this._bufferBuilder.append(209),this.pack_int16(e);else if(e>=0&&e<=4294967295)this._bufferBuilder.append(206),this.pack_uint32(e);else if(e>=-2147483648&&e<=2147483647)this._bufferBuilder.append(210),this.pack_int32(e);else if(e>=-9223372036854776e3&&e<=9223372036854776e3)this._bufferBuilder.append(211),this.pack_int64(e);else if(e>=0&&e<=18446744073709552e3)this._bufferBuilder.append(207),this.pack_uint64(e);else throw new Error("Invalid integer")}pack_double(e){let n=0;e<0&&(n=1,e=-e);let r=Math.floor(Math.log(e)/Math.LN2),s=e/2**r-1,i=Math.floor(s*2**52),a=2**32,o=n<<31|r+1023<<20|i/a&1048575,l=i%a;this._bufferBuilder.append(203),this.pack_int32(o),this.pack_int32(l)}pack_object(e){let n=Object.keys(e),r=n.length;if(r<=15)this.pack_uint8(128+r);else if(r<=65535)this._bufferBuilder.append(222),this.pack_uint16(r);else if(r<=4294967295)this._bufferBuilder.append(223),this.pack_uint32(r);else throw new Error("Invalid length");let s=i=>{if(i<n.length){let a=n[i];if(e.hasOwnProperty(a)){this.pack(a);let o=this.pack(e[a]);if(o instanceof Promise)return o.then(()=>s(i+1))}return s(i+1)}};return s(0)}pack_uint8(e){this._bufferBuilder.append(e)}pack_uint16(e){this._bufferBuilder.append(e>>8),this._bufferBuilder.append(e&255)}pack_uint32(e){let n=e&4294967295;this._bufferBuilder.append((n&4278190080)>>>24),this._bufferBuilder.append((n&16711680)>>>16),this._bufferBuilder.append((n&65280)>>>8),this._bufferBuilder.append(n&255)}pack_uint64(e){let n=e/4294967296,r=e%2**32;this._bufferBuilder.append((n&4278190080)>>>24),this._bufferBuilder.append((n&16711680)>>>16),this._bufferBuilder.append((n&65280)>>>8),this._bufferBuilder.append(n&255),this._bufferBuilder.append((r&4278190080)>>>24),this._bufferBuilder.append((r&16711680)>>>16),this._bufferBuilder.append((r&65280)>>>8),this._bufferBuilder.append(r&255)}pack_int8(e){this._bufferBuilder.append(e&255)}pack_int16(e){this._bufferBuilder.append((e&65280)>>8),this._bufferBuilder.append(e&255)}pack_int32(e){this._bufferBuilder.append(e>>>24&255),this._bufferBuilder.append((e&16711680)>>>16),this._bufferBuilder.append((e&65280)>>>8),this._bufferBuilder.append(e&255)}pack_int64(e){let n=Math.floor(e/4294967296),r=e%2**32;this._bufferBuilder.append((n&4278190080)>>>24),this._bufferBuilder.append((n&16711680)>>>16),this._bufferBuilder.append((n&65280)>>>8),this._bufferBuilder.append(n&255),this._bufferBuilder.append((r&4278190080)>>>24),this._bufferBuilder.append((r&16711680)>>>16),this._bufferBuilder.append((r&65280)>>>8),this._bufferBuilder.append(r&255)}constructor(){this._bufferBuilder=new gt,this._textEncoder=new TextEncoder}};var Dn=!0,Mn=!0;function se(t,e,n){let r=t.match(e);return r&&r.length>=n&&parseFloat(r[n],10)}function N(t,e,n){if(!t.RTCPeerConnection)return;if(!Object.getOwnPropertyDescriptor(EventTarget.prototype,"addEventListener").writable){ke("Unable to polyfill events");return}let s=t.RTCPeerConnection.prototype,i=s.addEventListener;s.addEventListener=function(o,l){if(o!==e)return i.apply(this,arguments);let d=c=>{let p=n(c);p&&(l.handleEvent?l.handleEvent(p):l(p))};return this._eventMap=this._eventMap||{},this._eventMap[e]||(this._eventMap[e]=new Map),this._eventMap[e].set(l,d),i.apply(this,[o,d])};let a=s.removeEventListener;s.removeEventListener=function(o,l){if(o!==e||!this._eventMap||!this._eventMap[e])return a.apply(this,arguments);if(!this._eventMap[e].has(l))return a.apply(this,arguments);let d=this._eventMap[e].get(l);return this._eventMap[e].delete(l),this._eventMap[e].size===0&&delete this._eventMap[e],Object.keys(this._eventMap).length===0&&delete this._eventMap,a.apply(this,[o,d])},Object.defineProperty(s,"on"+e,{get(){return this["_on"+e]},set(o){this["_on"+e]&&(this.removeEventListener(e,this["_on"+e]),delete this["_on"+e]),o&&this.addEventListener(e,this["_on"+e]=o)},enumerable:!0,configurable:!0})}function jn(t){return typeof t!="boolean"?new Error("Argument type: "+typeof t+". Please use a boolean."):(Dn=t,t?"adapter.js logging disabled":"adapter.js logging enabled")}function $n(t){return typeof t!="boolean"?new Error("Argument type: "+typeof t+". Please use a boolean."):(Mn=!t,"adapter.js deprecation warnings "+(t?"disabled":"enabled"))}function ke(){if(typeof window=="object"){if(Dn)return;typeof console<"u"&&typeof console.log=="function"&&console.log.apply(console,arguments)}}function ie(t,e){Mn&&console.warn(t+" is deprecated, please use "+e+" instead.")}function In(t){let e={browser:null,version:null};if(typeof t>"u"||!t.navigator||!t.navigator.userAgent)return e.browser="Not a browser.",e;let{navigator:n}=t;if(n.userAgentData&&n.userAgentData.brands){let r=n.userAgentData.brands.find(s=>s.brand==="Chromium");if(r){let s=parseInt(r.version,10);if(s>=90)return{browser:"chrome",version:s}}}if(n.mozGetUserMedia)e.browser="firefox",e.version=parseInt(se(n.userAgent,/Firefox\/(\d+)\./,1));else if(n.webkitGetUserMedia||t.isSecureContext===!1&&t.webkitRTCPeerConnection)e.browser="chrome",e.version=parseInt(se(n.userAgent,/Chrom(e|ium)\/(\d+)\./,2))||null;else if(t.RTCPeerConnection&&n.userAgent.match(/AppleWebKit\/(\d+)\./))e.browser="safari",e.version=parseInt(se(n.userAgent,/AppleWebKit\/(\d+)\./,1)),e.supportsUnifiedPlan=t.RTCRtpTransceiver&&"currentDirection"in t.RTCRtpTransceiver.prototype,e._safariVersion=se(n.userAgent,/Version\/(\d+(\.?\d+))/,1);else return e.browser="Not a supported browser.",e;return e}function Pn(t){return Object.prototype.toString.call(t)==="[object Object]"}function _t(t){return Pn(t)?Object.keys(t).reduce(function(e,n){let r=Pn(t[n]),s=r?_t(t[n]):t[n],i=r&&!Object.keys(s).length;return s===void 0||i?e:Object.assign(e,{[n]:s})},{}):t}function Ct(t,e,n){!e||n.has(e.id)||(n.set(e.id,e),Object.keys(e).forEach(r=>{r.endsWith("Id")?Ct(t,t.get(e[r]),n):r.endsWith("Ids")&&e[r].forEach(s=>{Ct(t,t.get(s),n)})}))}function St(t,e,n){let r=n?"outbound-rtp":"inbound-rtp",s=new Map;if(e===null)return s;let i=[];return t.forEach(a=>{a.type==="track"&&a.trackIdentifier===e.id&&i.push(a)}),i.forEach(a=>{t.forEach(o=>{o.type===r&&o.trackId===a.id&&Ct(t,o,s)})}),s}var ze={};Ae(ze,{fixNegotiationNeeded:()=>Dt,shimAddTrackRemoveTrack:()=>Pt,shimAddTrackRemoveTrackWithNative:()=>An,shimGetSendersWithDtmf:()=>Rt,shimGetUserMedia:()=>Ue,shimMediaStream:()=>Tt,shimOnTrack:()=>xt,shimPeerConnection:()=>He,shimSenderReceiverGetStats:()=>Et});var Ln=ke;function Ue(t,e){if(e.version>=64)return;let n=t&&t.navigator;if(!n.mediaDevices)return;let r=function(o){if(typeof o!="object"||o.mandatory||o.optional)return o;let l={};return Object.keys(o).forEach(d=>{if(d==="require"||d==="advanced"||d==="mediaSource")return;let c=typeof o[d]=="object"?o[d]:{ideal:o[d]};c.exact!==void 0&&typeof c.exact=="number"&&(c.min=c.max=c.exact);let p=function(h,g){return h?h+g.charAt(0).toUpperCase()+g.slice(1):g==="deviceId"?"sourceId":g};if(c.ideal!==void 0){l.optional=l.optional||[];let h={};typeof c.ideal=="number"?(h[p("min",d)]=c.ideal,l.optional.push(h),h={},h[p("max",d)]=c.ideal,l.optional.push(h)):(h[p("",d)]=c.ideal,l.optional.push(h))}c.exact!==void 0&&typeof c.exact!="number"?(l.mandatory=l.mandatory||{},l.mandatory[p("",d)]=c.exact):["min","max"].forEach(h=>{c[h]!==void 0&&(l.mandatory=l.mandatory||{},l.mandatory[p(h,d)]=c[h])})}),o.advanced&&(l.optional=(l.optional||[]).concat(o.advanced)),l},s=function(o,l){if(e.version>=61)return l(o);if(o=JSON.parse(JSON.stringify(o)),o&&typeof o.audio=="object"){let d=function(c,p,h){p in c&&!(h in c)&&(c[h]=c[p],delete c[p])};o=JSON.parse(JSON.stringify(o)),d(o.audio,"autoGainControl","googAutoGainControl"),d(o.audio,"noiseSuppression","googNoiseSuppression"),o.audio=r(o.audio)}if(o&&typeof o.video=="object"){let d=o.video.facingMode;d=d&&(typeof d=="object"?d:{ideal:d});let c=e.version<66;if(d&&(d.exact==="user"||d.exact==="environment"||d.ideal==="user"||d.ideal==="environment")&&!(n.mediaDevices.getSupportedConstraints&&n.mediaDevices.getSupportedConstraints().facingMode&&!c)){delete o.video.facingMode;let p;if(d.exact==="environment"||d.ideal==="environment"?p=["back","rear"]:(d.exact==="user"||d.ideal==="user")&&(p=["front"]),p)return n.mediaDevices.enumerateDevices().then(h=>{h=h.filter(b=>b.kind==="videoinput");let g=h.find(b=>p.some(_=>b.label.toLowerCase().includes(_)));return!g&&h.length&&p.includes("back")&&(g=h[h.length-1]),g&&(o.video.deviceId=d.exact?{exact:g.deviceId}:{ideal:g.deviceId}),o.video=r(o.video),Ln("chrome: "+JSON.stringify(o)),l(o)})}o.video=r(o.video)}return Ln("chrome: "+JSON.stringify(o)),l(o)},i=function(o){return e.version>=64?o:{name:{PermissionDeniedError:"NotAllowedError",PermissionDismissedError:"NotAllowedError",InvalidStateError:"NotAllowedError",DevicesNotFoundError:"NotFoundError",ConstraintNotSatisfiedError:"OverconstrainedError",TrackStartError:"NotReadableError",MediaDeviceFailedDueToShutdown:"NotAllowedError",MediaDeviceKillSwitchOn:"NotAllowedError",TabCaptureError:"AbortError",ScreenCaptureError:"AbortError",DeviceCaptureError:"AbortError"}[o.name]||o.name,message:o.message,constraint:o.constraint||o.constraintName,toString(){return this.name+(this.message&&": ")+this.message}}},a=function(o,l,d){s(o,c=>{n.webkitGetUserMedia(c,l,p=>{d&&d(i(p))})})};if(n.getUserMedia=a.bind(n),n.mediaDevices.getUserMedia){let o=n.mediaDevices.getUserMedia.bind(n.mediaDevices);n.mediaDevices.getUserMedia=function(l){return s(l,d=>o(d).then(c=>{if(d.audio&&!c.getAudioTracks().length||d.video&&!c.getVideoTracks().length)throw c.getTracks().forEach(p=>{p.stop()}),new DOMException("","NotFoundError");return c},c=>Promise.reject(i(c))))}}}function Tt(t){t.MediaStream=t.MediaStream||t.webkitMediaStream}function xt(t,e){if(!(e.version>102))if(typeof t=="object"&&t.RTCPeerConnection&&!("ontrack"in t.RTCPeerConnection.prototype)){Object.defineProperty(t.RTCPeerConnection.prototype,"ontrack",{get(){return this._ontrack},set(r){this._ontrack&&this.removeEventListener("track",this._ontrack),this.addEventListener("track",this._ontrack=r)},enumerable:!0,configurable:!0});let n=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(){return this._ontrackpoly||(this._ontrackpoly=s=>{s.stream.addEventListener("addtrack",i=>{let a;t.RTCPeerConnection.prototype.getReceivers?a=this.getReceivers().find(l=>l.track&&l.track.id===i.track.id):a={track:i.track};let o=new Event("track");o.track=i.track,o.receiver=a,o.transceiver={receiver:a},o.streams=[s.stream],this.dispatchEvent(o)}),s.stream.getTracks().forEach(i=>{let a;t.RTCPeerConnection.prototype.getReceivers?a=this.getReceivers().find(l=>l.track&&l.track.id===i.id):a={track:i};let o=new Event("track");o.track=i,o.receiver=a,o.transceiver={receiver:a},o.streams=[s.stream],this.dispatchEvent(o)})},this.addEventListener("addstream",this._ontrackpoly)),n.apply(this,arguments)}}else N(t,"track",n=>(n.transceiver||Object.defineProperty(n,"transceiver",{value:{receiver:n.receiver}}),n))}function Rt(t){if(typeof t=="object"&&t.RTCPeerConnection&&!("getSenders"in t.RTCPeerConnection.prototype)&&"createDTMFSender"in t.RTCPeerConnection.prototype){let e=function(s,i){return{track:i,get dtmf(){return this._dtmf===void 0&&(i.kind==="audio"?this._dtmf=s.createDTMFSender(i):this._dtmf=null),this._dtmf},_pc:s}};if(!t.RTCPeerConnection.prototype.getSenders){t.RTCPeerConnection.prototype.getSenders=function(){return this._senders=this._senders||[],this._senders.slice()};let s=t.RTCPeerConnection.prototype.addTrack;t.RTCPeerConnection.prototype.addTrack=function(o,l){let d=s.apply(this,arguments);return d||(d=e(this,o),this._senders.push(d)),d};let i=t.RTCPeerConnection.prototype.removeTrack;t.RTCPeerConnection.prototype.removeTrack=function(o){i.apply(this,arguments);let l=this._senders.indexOf(o);l!==-1&&this._senders.splice(l,1)}}let n=t.RTCPeerConnection.prototype.addStream;t.RTCPeerConnection.prototype.addStream=function(i){this._senders=this._senders||[],n.apply(this,[i]),i.getTracks().forEach(a=>{this._senders.push(e(this,a))})};let r=t.RTCPeerConnection.prototype.removeStream;t.RTCPeerConnection.prototype.removeStream=function(i){this._senders=this._senders||[],r.apply(this,[i]),i.getTracks().forEach(a=>{let o=this._senders.find(l=>l.track===a);o&&this._senders.splice(this._senders.indexOf(o),1)})}}else if(typeof t=="object"&&t.RTCPeerConnection&&"getSenders"in t.RTCPeerConnection.prototype&&"createDTMFSender"in t.RTCPeerConnection.prototype&&t.RTCRtpSender&&!("dtmf"in t.RTCRtpSender.prototype)){let e=t.RTCPeerConnection.prototype.getSenders;t.RTCPeerConnection.prototype.getSenders=function(){let r=e.apply(this,[]);return r.forEach(s=>s._pc=this),r},Object.defineProperty(t.RTCRtpSender.prototype,"dtmf",{get(){return this._dtmf===void 0&&(this.track.kind==="audio"?this._dtmf=this._pc.createDTMFSender(this.track):this._dtmf=null),this._dtmf}})}}function Et(t,e){if(e.version>=67||!(typeof t=="object"&&t.RTCPeerConnection&&t.RTCRtpSender&&t.RTCRtpReceiver))return;if(!("getStats"in t.RTCRtpSender.prototype)){let r=t.RTCPeerConnection.prototype.getSenders;r&&(t.RTCPeerConnection.prototype.getSenders=function(){let a=r.apply(this,[]);return a.forEach(o=>o._pc=this),a});let s=t.RTCPeerConnection.prototype.addTrack;s&&(t.RTCPeerConnection.prototype.addTrack=function(){let a=s.apply(this,arguments);return a._pc=this,a}),t.RTCRtpSender.prototype.getStats=function(){let a=this;return this._pc.getStats().then(o=>St(o,a.track,!0))}}if(!("getStats"in t.RTCRtpReceiver.prototype)){let r=t.RTCPeerConnection.prototype.getReceivers;r&&(t.RTCPeerConnection.prototype.getReceivers=function(){let i=r.apply(this,[]);return i.forEach(a=>a._pc=this),i}),N(t,"track",s=>(s.receiver._pc=s.srcElement,s)),t.RTCRtpReceiver.prototype.getStats=function(){let i=this;return this._pc.getStats().then(a=>St(a,i.track,!1))}}if(!("getStats"in t.RTCRtpSender.prototype&&"getStats"in t.RTCRtpReceiver.prototype))return;let n=t.RTCPeerConnection.prototype.getStats;t.RTCPeerConnection.prototype.getStats=function(){if(arguments.length>0&&arguments[0]instanceof t.MediaStreamTrack){let s=arguments[0],i,a,o;return this.getSenders().forEach(l=>{l.track===s&&(i?o=!0:i=l)}),this.getReceivers().forEach(l=>(l.track===s&&(a?o=!0:a=l),l.track===s)),o||i&&a?Promise.reject(new DOMException("There are more than one sender or receiver for the track.","InvalidAccessError")):i?i.getStats():a?a.getStats():Promise.reject(new DOMException("There is no sender or receiver for the track.","InvalidAccessError"))}return n.apply(this,arguments)}}function An(t){t.RTCPeerConnection.prototype.getLocalStreams=function(){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},Object.keys(this._shimmedLocalStreams).map(a=>this._shimmedLocalStreams[a][0])};let e=t.RTCPeerConnection.prototype.addTrack;t.RTCPeerConnection.prototype.addTrack=function(a,o){if(!o)return e.apply(this,arguments);this._shimmedLocalStreams=this._shimmedLocalStreams||{};let l=e.apply(this,arguments);return this._shimmedLocalStreams[o.id]?this._shimmedLocalStreams[o.id].indexOf(l)===-1&&this._shimmedLocalStreams[o.id].push(l):this._shimmedLocalStreams[o.id]=[o,l],l};let n=t.RTCPeerConnection.prototype.addStream;t.RTCPeerConnection.prototype.addStream=function(a){this._shimmedLocalStreams=this._shimmedLocalStreams||{},a.getTracks().forEach(d=>{if(this.getSenders().find(p=>p.track===d))throw new DOMException("Track already exists.","InvalidAccessError")});let o=this.getSenders();n.apply(this,arguments);let l=this.getSenders().filter(d=>o.indexOf(d)===-1);this._shimmedLocalStreams[a.id]=[a].concat(l)};let r=t.RTCPeerConnection.prototype.removeStream;t.RTCPeerConnection.prototype.removeStream=function(a){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},delete this._shimmedLocalStreams[a.id],r.apply(this,arguments)};let s=t.RTCPeerConnection.prototype.removeTrack;t.RTCPeerConnection.prototype.removeTrack=function(a){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},a&&Object.keys(this._shimmedLocalStreams).forEach(o=>{let l=this._shimmedLocalStreams[o].indexOf(a);l!==-1&&this._shimmedLocalStreams[o].splice(l,1),this._shimmedLocalStreams[o].length===1&&delete this._shimmedLocalStreams[o]}),s.apply(this,arguments)}}function Pt(t,e){if(!t.RTCPeerConnection)return;if(t.RTCPeerConnection.prototype.addTrack&&e.version>=65)return An(t);let n=t.RTCPeerConnection.prototype.getLocalStreams;t.RTCPeerConnection.prototype.getLocalStreams=function(){let c=n.apply(this);return this._reverseStreams=this._reverseStreams||{},c.map(p=>this._reverseStreams[p.id])};let r=t.RTCPeerConnection.prototype.addStream;t.RTCPeerConnection.prototype.addStream=function(c){if(this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{},c.getTracks().forEach(p=>{if(this.getSenders().find(g=>g.track===p))throw new DOMException("Track already exists.","InvalidAccessError")}),!this._reverseStreams[c.id]){let p=new t.MediaStream(c.getTracks());this._streams[c.id]=p,this._reverseStreams[p.id]=c,c=p}r.apply(this,[c])};let s=t.RTCPeerConnection.prototype.removeStream;t.RTCPeerConnection.prototype.removeStream=function(c){this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{},s.apply(this,[this._streams[c.id]||c]),delete this._reverseStreams[this._streams[c.id]?this._streams[c.id].id:c.id],delete this._streams[c.id]},t.RTCPeerConnection.prototype.addTrack=function(c,p){if(this.signalingState==="closed")throw new DOMException("The RTCPeerConnection's signalingState is 'closed'.","InvalidStateError");let h=[].slice.call(arguments,1);if(h.length!==1||!h[0].getTracks().find(_=>_===c))throw new DOMException("The adapter.js addTrack polyfill only supports a single  stream which is associated with the specified track.","NotSupportedError");if(this.getSenders().find(_=>_.track===c))throw new DOMException("Track already exists.","InvalidAccessError");this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{};let b=this._streams[p.id];if(b)b.addTrack(c),Promise.resolve().then(()=>{this.dispatchEvent(new Event("negotiationneeded"))});else{let _=new t.MediaStream([c]);this._streams[p.id]=_,this._reverseStreams[_.id]=p,this.addStream(_)}return this.getSenders().find(_=>_.track===c)};function i(d,c){let p=c.sdp;return Object.keys(d._reverseStreams||[]).forEach(h=>{let g=d._reverseStreams[h],b=d._streams[g.id];p=p.replace(new RegExp(b.id,"g"),g.id)}),new RTCSessionDescription({type:c.type,sdp:p})}function a(d,c){let p=c.sdp;return Object.keys(d._reverseStreams||[]).forEach(h=>{let g=d._reverseStreams[h],b=d._streams[g.id];p=p.replace(new RegExp(g.id,"g"),b.id)}),new RTCSessionDescription({type:c.type,sdp:p})}["createOffer","createAnswer"].forEach(function(d){let c=t.RTCPeerConnection.prototype[d],p={[d](){let h=arguments;return arguments.length&&typeof arguments[0]=="function"?c.apply(this,[b=>{let _=i(this,b);h[0].apply(null,[_])},b=>{h[1]&&h[1].apply(null,b)},arguments[2]]):c.apply(this,arguments).then(b=>i(this,b))}};t.RTCPeerConnection.prototype[d]=p[d]});let o=t.RTCPeerConnection.prototype.setLocalDescription;t.RTCPeerConnection.prototype.setLocalDescription=function(){return!arguments.length||!arguments[0].type?o.apply(this,arguments):(arguments[0]=a(this,arguments[0]),o.apply(this,arguments))};let l=Object.getOwnPropertyDescriptor(t.RTCPeerConnection.prototype,"localDescription");Object.defineProperty(t.RTCPeerConnection.prototype,"localDescription",{get(){let d=l.get.apply(this);return d.type===""?d:i(this,d)}}),t.RTCPeerConnection.prototype.removeTrack=function(c){if(this.signalingState==="closed")throw new DOMException("The RTCPeerConnection's signalingState is 'closed'.","InvalidStateError");if(!c._pc)throw new DOMException("Argument 1 of RTCPeerConnection.removeTrack does not implement interface RTCRtpSender.","TypeError");if(!(c._pc===this))throw new DOMException("Sender was not created by this connection.","InvalidAccessError");this._streams=this._streams||{};let h;Object.keys(this._streams).forEach(g=>{this._streams[g].getTracks().find(_=>c.track===_)&&(h=this._streams[g])}),h&&(h.getTracks().length===1?this.removeStream(this._reverseStreams[h.id]):h.removeTrack(c.track),this.dispatchEvent(new Event("negotiationneeded")))}}function He(t,e){!t.RTCPeerConnection&&t.webkitRTCPeerConnection&&(t.RTCPeerConnection=t.webkitRTCPeerConnection),t.RTCPeerConnection&&e.version<53&&["setLocalDescription","setRemoteDescription","addIceCandidate"].forEach(function(n){let r=t.RTCPeerConnection.prototype[n],s={[n](){return arguments[0]=new(n==="addIceCandidate"?t.RTCIceCandidate:t.RTCSessionDescription)(arguments[0]),r.apply(this,arguments)}};t.RTCPeerConnection.prototype[n]=s[n]})}function Dt(t,e){e.version>102||N(t,"negotiationneeded",n=>{let r=n.target;if(!((e.version<72||r.getConfiguration&&r.getConfiguration().sdpSemantics==="plan-b")&&r.signalingState!=="stable"))return n})}var Ke={};Ae(Ke,{shimAddTransceiver:()=>Ot,shimCreateAnswer:()=>Nt,shimCreateOffer:()=>Ft,shimGetDisplayMedia:()=>On,shimGetParameters:()=>Bt,shimGetStats:()=>jt,shimGetUserMedia:()=>Ve,shimOnTrack:()=>Mt,shimPeerConnection:()=>Ge,shimRTCDataChannel:()=>At,shimReceiverGetStats:()=>It,shimRemoveStream:()=>Lt,shimSenderGetStats:()=>$t});function Ve(t,e){let n=t&&t.navigator;if(!n.mediaDevices)return;let r=t&&t.MediaStreamTrack;if(n.getUserMedia=function(s,i,a){ie("navigator.getUserMedia","navigator.mediaDevices.getUserMedia"),n.mediaDevices.getUserMedia(s).then(i,a)},!(e.version>55&&"autoGainControl"in n.mediaDevices.getSupportedConstraints())){let s=function(a,o,l){o in a&&!(l in a)&&(a[l]=a[o],delete a[o])},i=n.mediaDevices.getUserMedia.bind(n.mediaDevices);if(n.mediaDevices.getUserMedia=function(a){return typeof a=="object"&&typeof a.audio=="object"&&(a=JSON.parse(JSON.stringify(a)),s(a.audio,"autoGainControl","mozAutoGainControl"),s(a.audio,"noiseSuppression","mozNoiseSuppression")),i(a)},r&&r.prototype.getSettings){let a=r.prototype.getSettings;r.prototype.getSettings=function(){let o=a.apply(this,arguments);return s(o,"mozAutoGainControl","autoGainControl"),s(o,"mozNoiseSuppression","noiseSuppression"),o}}if(r&&r.prototype.applyConstraints){let a=r.prototype.applyConstraints;r.prototype.applyConstraints=function(o){return this.kind==="audio"&&typeof o=="object"&&(o=JSON.parse(JSON.stringify(o)),s(o,"autoGainControl","mozAutoGainControl"),s(o,"noiseSuppression","mozNoiseSuppression")),a.apply(this,[o])}}}}function On(t,e){t.navigator.mediaDevices&&(t.navigator.mediaDevices&&"getDisplayMedia"in t.navigator.mediaDevices||(t.navigator.mediaDevices.getDisplayMedia=function(r){if(!(r&&r.video)){let s=new DOMException("getDisplayMedia without video constraints is undefined");return s.name="NotFoundError",s.code=8,Promise.reject(s)}return r.video===!0?r.video={mediaSource:e}:r.video.mediaSource=e,t.navigator.mediaDevices.getUserMedia(r)}))}function Mt(t){typeof t=="object"&&t.RTCTrackEvent&&"receiver"in t.RTCTrackEvent.prototype&&!("transceiver"in t.RTCTrackEvent.prototype)&&Object.defineProperty(t.RTCTrackEvent.prototype,"transceiver",{get(){return{receiver:this.receiver}}})}function Ge(t,e){typeof t!="object"||!(t.RTCPeerConnection||t.mozRTCPeerConnection)||(!t.RTCPeerConnection&&t.mozRTCPeerConnection&&(t.RTCPeerConnection=t.mozRTCPeerConnection),e.version<53&&["setLocalDescription","setRemoteDescription","addIceCandidate"].forEach(function(n){let r=t.RTCPeerConnection.prototype[n],s={[n](){return arguments[0]=new(n==="addIceCandidate"?t.RTCIceCandidate:t.RTCSessionDescription)(arguments[0]),r.apply(this,arguments)}};t.RTCPeerConnection.prototype[n]=s[n]}))}function jt(t,e){if(typeof t!="object"||!(t.RTCPeerConnection||t.mozRTCPeerConnection)||e.version>=151)return;let n={inboundrtp:"inbound-rtp",outboundrtp:"outbound-rtp",candidatepair:"candidate-pair",localcandidate:"local-candidate",remotecandidate:"remote-candidate"},r=t.RTCPeerConnection.prototype.getStats;t.RTCPeerConnection.prototype.getStats=function(){let[i,a,o]=arguments;return this.signalingState==="closed"?Promise.resolve(new Map):r.apply(this,[i||null]).then(l=>{if(e.version<53&&!a)try{l.forEach(d=>{d.type=n[d.type]||d.type})}catch(d){if(d.name!=="TypeError")throw d;l.forEach((c,p)=>{l.set(p,Object.assign({},c,{type:n[c.type]||c.type}))})}return l}).then(a,o)}}function $t(t){if(!(typeof t=="object"&&t.RTCPeerConnection&&t.RTCRtpSender)||t.RTCRtpSender&&"getStats"in t.RTCRtpSender.prototype)return;let e=t.RTCPeerConnection.prototype.getSenders;e&&(t.RTCPeerConnection.prototype.getSenders=function(){let s=e.apply(this,[]);return s.forEach(i=>i._pc=this),s});let n=t.RTCPeerConnection.prototype.addTrack;n&&(t.RTCPeerConnection.prototype.addTrack=function(){let s=n.apply(this,arguments);return s._pc=this,s}),t.RTCRtpSender.prototype.getStats=function(){return this.track?this._pc.getStats(this.track):Promise.resolve(new Map)}}function It(t){if(!(typeof t=="object"&&t.RTCPeerConnection&&t.RTCRtpSender)||t.RTCRtpSender&&"getStats"in t.RTCRtpReceiver.prototype)return;let e=t.RTCPeerConnection.prototype.getReceivers;e&&(t.RTCPeerConnection.prototype.getReceivers=function(){let r=e.apply(this,[]);return r.forEach(s=>s._pc=this),r}),N(t,"track",n=>(n.receiver._pc=n.srcElement,n)),t.RTCRtpReceiver.prototype.getStats=function(){return this._pc.getStats(this.track)}}function Lt(t){!t.RTCPeerConnection||"removeStream"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.removeStream=function(n){ie("removeStream","removeTrack"),this.getSenders().forEach(r=>{r.track&&n.getTracks().includes(r.track)&&this.removeTrack(r)})})}function At(t){t.DataChannel&&!t.RTCDataChannel&&(t.RTCDataChannel=t.DataChannel)}function Ot(t,e){if(!(typeof t=="object"&&t.RTCPeerConnection)||e.version>=110)return;let n=t.RTCPeerConnection.prototype.addTransceiver;n&&(t.RTCPeerConnection.prototype.addTransceiver=function(){this.setParametersPromises=[];let s=arguments[1]&&arguments[1].sendEncodings;s===void 0&&(s=[]),s=[...s];let i=s.length>0;i&&s.forEach(o=>{if("rid"in o&&!/^[a-z0-9]{0,16}$/i.test(o.rid))throw new TypeError("Invalid RID value provided.");if("scaleResolutionDownBy"in o&&!(parseFloat(o.scaleResolutionDownBy)>=1))throw new RangeError("scale_resolution_down_by must be >= 1.0");if("maxFramerate"in o&&!(parseFloat(o.maxFramerate)>=0))throw new RangeError("max_framerate must be >= 0.0")});let a=n.apply(this,arguments);if(i){let{sender:o}=a,l=o.getParameters();(!("encodings"in l)||l.encodings.length===1&&Object.keys(l.encodings[0]).length===0)&&(l.encodings=s,o.sendEncodings=s,this.setParametersPromises.push(o.setParameters(l).then(()=>{delete o.sendEncodings}).catch(()=>{delete o.sendEncodings})))}return a})}function Bt(t,e){if(!(typeof t=="object"&&t.RTCRtpSender)||e.version>=110)return;let n=t.RTCRtpSender.prototype.getParameters;n&&(t.RTCRtpSender.prototype.getParameters=function(){let s=n.apply(this,arguments);return"encodings"in s||(s.encodings=[].concat(this.sendEncodings||[{}])),s})}function Ft(t,e){if(!(typeof t=="object"&&t.RTCPeerConnection)||e.version>=110)return;let n=t.RTCPeerConnection.prototype.createOffer;t.RTCPeerConnection.prototype.createOffer=function(){return this.setParametersPromises&&this.setParametersPromises.length?Promise.all(this.setParametersPromises).then(()=>n.apply(this,arguments)).finally(()=>{this.setParametersPromises=[]}):n.apply(this,arguments)}}function Nt(t,e){if(!(typeof t=="object"&&t.RTCPeerConnection)||e.version>=110)return;let n=t.RTCPeerConnection.prototype.createAnswer;t.RTCPeerConnection.prototype.createAnswer=function(){return this.setParametersPromises&&this.setParametersPromises.length?Promise.all(this.setParametersPromises).then(()=>n.apply(this,arguments)).finally(()=>{this.setParametersPromises=[]}):n.apply(this,arguments)}}var we={};Ae(we,{shimAudioContext:()=>Jt,shimCallbacksAPI:()=>zt,shimConstraints:()=>Bn,shimCreateOfferLegacy:()=>wt,shimGetUserMedia:()=>Vt,shimLocalStreamsAPI:()=>Ut,shimRTCIceServerUrls:()=>Gt,shimRemoteStreamsAPI:()=>Ht,shimTrackEventTransceiver:()=>Kt});function Ut(t){if(!(typeof t!="object"||!t.RTCPeerConnection)){if("getLocalStreams"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.getLocalStreams=function(){return this._localStreams||(this._localStreams=[]),this._localStreams}),!("addStream"in t.RTCPeerConnection.prototype)){let e=t.RTCPeerConnection.prototype.addTrack;t.RTCPeerConnection.prototype.addStream=function(r){this._localStreams||(this._localStreams=[]),this._localStreams.includes(r)||this._localStreams.push(r),r.getAudioTracks().forEach(s=>e.call(this,s,r)),r.getVideoTracks().forEach(s=>e.call(this,s,r))},t.RTCPeerConnection.prototype.addTrack=function(r,...s){return s&&s.forEach(i=>{this._localStreams?this._localStreams.includes(i)||this._localStreams.push(i):this._localStreams=[i]}),e.apply(this,arguments)}}"removeStream"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.removeStream=function(n){this._localStreams||(this._localStreams=[]);let r=this._localStreams.indexOf(n);if(r===-1)return;this._localStreams.splice(r,1);let s=n.getTracks();this.getSenders().forEach(i=>{s.includes(i.track)&&this.removeTrack(i)})})}}function Ht(t){if(!(typeof t!="object"||!t.RTCPeerConnection)&&("getRemoteStreams"in t.RTCPeerConnection.prototype||(t.RTCPeerConnection.prototype.getRemoteStreams=function(){return this._remoteStreams?this._remoteStreams:[]}),!("onaddstream"in t.RTCPeerConnection.prototype))){Object.defineProperty(t.RTCPeerConnection.prototype,"onaddstream",{get(){return this._onaddstream},set(n){this._onaddstream&&(this.removeEventListener("addstream",this._onaddstream),this.removeEventListener("track",this._onaddstreampoly)),this.addEventListener("addstream",this._onaddstream=n),this.addEventListener("track",this._onaddstreampoly=r=>{r.streams.forEach(s=>{if(this._remoteStreams||(this._remoteStreams=[]),this._remoteStreams.includes(s))return;this._remoteStreams.push(s);let i=new Event("addstream");i.stream=s,this.dispatchEvent(i)})})}});let e=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(){let r=this;return this._onaddstreampoly||this.addEventListener("track",this._onaddstreampoly=function(s){s.streams.forEach(i=>{if(r._remoteStreams||(r._remoteStreams=[]),r._remoteStreams.indexOf(i)>=0)return;r._remoteStreams.push(i);let a=new Event("addstream");a.stream=i,r.dispatchEvent(a)})}),e.apply(r,arguments)}}}function zt(t){if(typeof t!="object"||!t.RTCPeerConnection)return;let e=t.RTCPeerConnection.prototype,n=e.createOffer,r=e.createAnswer,s=e.setLocalDescription,i=e.setRemoteDescription,a=e.addIceCandidate;e.createOffer=function(d,c){let p=arguments.length>=2?arguments[2]:arguments[0],h=n.apply(this,[p]);return c?(h.then(d,c),Promise.resolve()):h},e.createAnswer=function(d,c){let p=arguments.length>=2?arguments[2]:arguments[0],h=r.apply(this,[p]);return c?(h.then(d,c),Promise.resolve()):h};let o=function(l,d,c){let p=s.apply(this,[l]);return c?(p.then(d,c),Promise.resolve()):p};e.setLocalDescription=o,o=function(l,d,c){let p=i.apply(this,[l]);return c?(p.then(d,c),Promise.resolve()):p},e.setRemoteDescription=o,o=function(l,d,c){let p=a.apply(this,[l]);return c?(p.then(d,c),Promise.resolve()):p},e.addIceCandidate=o}function Vt(t){let e=t&&t.navigator;if(e.mediaDevices&&e.mediaDevices.getUserMedia){let n=e.mediaDevices,r=n.getUserMedia.bind(n);e.mediaDevices.getUserMedia=s=>r(Bn(s))}!e.getUserMedia&&e.mediaDevices&&e.mediaDevices.getUserMedia&&(e.getUserMedia=function(r,s,i){e.mediaDevices.getUserMedia(r).then(s,i)}.bind(e))}function Bn(t){return t&&t.video!==void 0?Object.assign({},t,{video:_t(t.video)}):t}function Gt(t){if(!t.RTCPeerConnection)return;let e=t.RTCPeerConnection;t.RTCPeerConnection=function(r,s){if(r&&r.iceServers){let i=[];for(let a=0;a<r.iceServers.length;a++){let o=r.iceServers[a];o.urls===void 0&&o.url?(ie("RTCIceServer.url","RTCIceServer.urls"),o=JSON.parse(JSON.stringify(o)),o.urls=o.url,delete o.url,i.push(o)):i.push(r.iceServers[a])}r.iceServers=i}return new e(r,s)},t.RTCPeerConnection.prototype=e.prototype,"generateCertificate"in e&&Object.defineProperty(t.RTCPeerConnection,"generateCertificate",{get(){return e.generateCertificate}})}function Kt(t){typeof t=="object"&&t.RTCTrackEvent&&"receiver"in t.RTCTrackEvent.prototype&&!("transceiver"in t.RTCTrackEvent.prototype)&&Object.defineProperty(t.RTCTrackEvent.prototype,"transceiver",{get(){return{receiver:this.receiver}}})}function wt(t){let e=t.RTCPeerConnection.prototype.createOffer;t.RTCPeerConnection.prototype.createOffer=function(r){if(r){typeof r.offerToReceiveAudio<"u"&&(r.offerToReceiveAudio=!!r.offerToReceiveAudio);let s=this.getTransceivers().find(a=>a.receiver.track.kind==="audio");r.offerToReceiveAudio===!1&&s?s.direction==="sendrecv"?s.setDirection?s.setDirection("sendonly"):s.direction="sendonly":s.direction==="recvonly"&&(s.setDirection?s.setDirection("inactive"):s.direction="inactive"):r.offerToReceiveAudio===!0&&!s&&this.addTransceiver("audio",{direction:"recvonly"}),typeof r.offerToReceiveVideo<"u"&&(r.offerToReceiveVideo=!!r.offerToReceiveVideo);let i=this.getTransceivers().find(a=>a.receiver.track.kind==="video");r.offerToReceiveVideo===!1&&i?i.direction==="sendrecv"?i.setDirection?i.setDirection("sendonly"):i.direction="sendonly":i.direction==="recvonly"&&(i.setDirection?i.setDirection("inactive"):i.direction="inactive"):r.offerToReceiveVideo===!0&&!i&&this.addTransceiver("video",{direction:"recvonly"})}return e.apply(this,arguments)}}function Jt(t){typeof t!="object"||t.AudioContext||(t.AudioContext=t.webkitAudioContext)}var Xt={};Ae(Xt,{removeExtmapAllowMixed:()=>Ye,shimAddIceCandidateNullOrEmpty:()=>Ce,shimConnectionState:()=>We,shimMaxMessageSize:()=>ye,shimParameterlessSetLocalDescription:()=>_e,shimRTCIceCandidate:()=>ve,shimRTCIceCandidateRelayProtocol:()=>Je,shimSendThrowTypeError:()=>be});var oe=_n(Yt());function ve(t){if(!t.RTCIceCandidate||t.RTCIceCandidate&&"foundation"in t.RTCIceCandidate.prototype)return;let e=t.RTCIceCandidate;t.RTCIceCandidate=function(r){if(typeof r=="object"&&r.candidate&&r.candidate.indexOf("a=")===0&&(r=JSON.parse(JSON.stringify(r)),r.candidate=r.candidate.substring(2)),r.candidate&&r.candidate.length){let s=new e(r),i=oe.default.parseCandidate(r.candidate);for(let a in i)a in s||Object.defineProperty(s,a,{value:i[a]});return s.toJSON=function(){return{candidate:s.candidate,sdpMid:s.sdpMid,sdpMLineIndex:s.sdpMLineIndex,usernameFragment:s.usernameFragment}},s}return new e(r)},t.RTCIceCandidate.prototype=e.prototype,N(t,"icecandidate",n=>(n.candidate&&Object.defineProperty(n,"candidate",{value:new t.RTCIceCandidate(n.candidate),writable:"false"}),n))}function Je(t){!t.RTCIceCandidate||t.RTCIceCandidate&&"relayProtocol"in t.RTCIceCandidate.prototype||N(t,"icecandidate",e=>{if(e.candidate){let n=oe.default.parseCandidate(e.candidate.candidate);n.type==="relay"&&(e.candidate.relayProtocol={0:"tls",1:"tcp",2:"udp"}[n.priority>>24])}return e})}function ye(t,e){if(!t.RTCPeerConnection||e.browser==="chrome"&&e.version>102||e.browser==="firefox"&&e.version>=113)return;"sctp"in t.RTCPeerConnection.prototype||Object.defineProperty(t.RTCPeerConnection.prototype,"sctp",{get(){return typeof this._sctp>"u"?null:this._sctp}});let n=function(o){if(!o||!o.sdp)return!1;let l=oe.default.splitSections(o.sdp);return l.shift(),l.some(d=>{let c=oe.default.parseMLine(d);return c&&c.kind==="application"&&c.protocol.indexOf("SCTP")!==-1})},r=function(o){let l=o.sdp.match(/mozilla...THIS_IS_SDPARTA-(\d+)/);if(l===null||l.length<2)return-1;let d=parseInt(l[1],10);return d!==d?-1:d},s=function(o){let l=65536;return e.browser==="firefox"&&(e.version<57?o===-1?l=16384:l=2147483637:e.version<60?l=e.version===57?65535:65536:l=2147483637),l},i=function(o,l){let d=65536;e.browser==="firefox"&&e.version===57&&(d=65535);let c=oe.default.matchPrefix(o.sdp,"a=max-message-size:");return c.length>0?d=parseInt(c[0].substring(19),10):e.browser==="firefox"&&l!==-1&&(d=2147483637),d},a=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(){if(this._sctp=null,e.browser==="chrome"&&e.version>=76){let{sdpSemantics:l}=this.getConfiguration();l==="plan-b"&&Object.defineProperty(this,"sctp",{get(){return typeof this._sctp>"u"?null:this._sctp},enumerable:!0,configurable:!0})}if(n(arguments[0])){let l=r(arguments[0]),d=s(l),c=i(arguments[0],l),p;d===0&&c===0?p=Number.POSITIVE_INFINITY:d===0||c===0?p=Math.max(d,c):p=Math.min(d,c);let h={};Object.defineProperty(h,"maxMessageSize",{get(){return p}}),this._sctp=h}return a.apply(this,arguments)}}function be(t,e){if(!(t.RTCPeerConnection&&"createDataChannel"in t.RTCPeerConnection.prototype)||e.browser==="chrome"&&e.version>=149||e.browser==="firefox"&&e.version>60)return;function n(s,i){let a=s.send;s.send=function(){let l=arguments[0],d=l.length||l.size||l.byteLength;if(s.readyState==="open"&&i.sctp&&d>i.sctp.maxMessageSize)throw new TypeError("Message too large (can send a maximum of "+i.sctp.maxMessageSize+" bytes)");return a.apply(s,arguments)}}let r=t.RTCPeerConnection.prototype.createDataChannel;t.RTCPeerConnection.prototype.createDataChannel=function(){let i=r.apply(this,arguments);return n(i,this),i},N(t,"datachannel",s=>(n(s.channel,s.target),s))}function We(t){if(!t.RTCPeerConnection||"connectionState"in t.RTCPeerConnection.prototype)return;let e=t.RTCPeerConnection.prototype;Object.defineProperty(e,"connectionState",{get(){return{completed:"connected",checking:"connecting"}[this.iceConnectionState]||this.iceConnectionState},enumerable:!0,configurable:!0}),Object.defineProperty(e,"onconnectionstatechange",{get(){return this._onconnectionstatechange||null},set(n){this._onconnectionstatechange&&(this.removeEventListener("connectionstatechange",this._onconnectionstatechange),delete this._onconnectionstatechange),n&&this.addEventListener("connectionstatechange",this._onconnectionstatechange=n)},enumerable:!0,configurable:!0}),["setLocalDescription","setRemoteDescription"].forEach(n=>{let r=e[n];e[n]=function(){return this._connectionstatechangepoly||(this._connectionstatechangepoly=s=>{let i=s.target;if(i._lastConnectionState!==i.connectionState){i._lastConnectionState=i.connectionState;let a=new Event("connectionstatechange",s);i.dispatchEvent(a)}return s},this.addEventListener("iceconnectionstatechange",this._connectionstatechangepoly)),r.apply(this,arguments)}})}function Ye(t,e){if(!t.RTCPeerConnection||e.browser==="chrome"&&e.version>=71||e.browser==="safari"&&e._safariVersion>=13.1)return;let n=t.RTCPeerConnection.prototype.setRemoteDescription;t.RTCPeerConnection.prototype.setRemoteDescription=function(s){if(s&&s.sdp&&s.sdp.indexOf(`
a=extmap-allow-mixed`)!==-1){let i=s.sdp.split(`
`).filter(a=>a.trim()!=="a=extmap-allow-mixed").join(`
`);t.RTCSessionDescription&&s instanceof t.RTCSessionDescription?arguments[0]=new t.RTCSessionDescription({type:s.type,sdp:i}):s.sdp=i}return n.apply(this,arguments)}}function Ce(t,e){if(!(t.RTCPeerConnection&&t.RTCPeerConnection.prototype))return;let n=t.RTCPeerConnection.prototype.addIceCandidate;!n||n.length===0||(t.RTCPeerConnection.prototype.addIceCandidate=function(){return arguments[0]?(e.browser==="chrome"&&e.version<78||e.browser==="firefox"&&e.version<68||e.browser==="safari")&&arguments[0]&&arguments[0].candidate===""?Promise.resolve():n.apply(this,arguments):(arguments[1]&&arguments[1].apply(null),Promise.resolve())})}function _e(t,e){if(!(t.RTCPeerConnection&&t.RTCPeerConnection.prototype))return;let n=t.RTCPeerConnection.prototype.setLocalDescription;!n||n.length===0||(t.RTCPeerConnection.prototype.setLocalDescription=function(){let s=arguments[0]||{};if(typeof s!="object"||s.type&&s.sdp)return n.apply(this,arguments);if(s={type:s.type,sdp:s.sdp},!s.type)switch(this.signalingState){case"stable":case"have-local-offer":case"have-remote-pranswer":s.type="offer";break;default:s.type="answer";break}return s.sdp||s.type!=="offer"&&s.type!=="answer"?n.apply(this,[s]):(s.type==="offer"?this.createOffer:this.createAnswer).apply(this).then(a=>n.apply(this,[a]))})}var br=_n(Yt());function Fn({window:t}={},e={shimChrome:!0,shimFirefox:!0,shimSafari:!0}){let n=ke,r=In(t),s={browserDetails:r,commonShim:Xt,extractVersion:se,disableLog:jn,disableWarnings:$n,sdp:br};switch(r.browser){case"chrome":if(!ze||!He||!e.shimChrome)return n("Chrome shim is not included in this adapter release."),s;if(r.version===null)return n("Chrome shim can not determine version, not shimming."),s;n("adapter.js shimming chrome."),s.browserShim=ze,Ce(t,r),_e(t,r),Ue(t,r),Tt(t,r),He(t,r),xt(t,r),Pt(t,r),Rt(t,r),Et(t,r),Dt(t,r),ve(t,r),Je(t,r),We(t,r),ye(t,r),be(t,r),Ye(t,r);break;case"firefox":if(!Ke||!Ge||!e.shimFirefox)return n("Firefox shim is not included in this adapter release."),s;n("adapter.js shimming firefox."),s.browserShim=Ke,Ce(t,r),_e(t,r),Ve(t,r),Ge(t,r),jt(t,r),Mt(t,r),Lt(t,r),$t(t,r),It(t,r),At(t,r),Ot(t,r),Bt(t,r),Ft(t,r),Nt(t,r),ve(t,r),We(t,r),ye(t,r),be(t,r);break;case"safari":if(!we||!e.shimSafari)return n("Safari shim is not included in this adapter release."),s;n("adapter.js shimming safari."),s.browserShim=we,Ce(t,r),_e(t,r),Gt(t,r),wt(t,r),zt(t,r),Ut(t,r),Ht(t,r),Kt(t,r),Vt(t,r),Jt(t,r),ve(t,r),Je(t,r),ye(t,r),be(t,r),Ye(t,r);break;default:n("Unsupported browser!");break}return s}var Cr=Fn({window:typeof window>"u"?void 0:window}),qt=Cr;function Y(t,e,n,r){Object.defineProperty(t,e,{get:n,set:r,enumerable:!0,configurable:!0})}var qe=class{constructor(){this.chunkedMTU=16300,this._dataCount=1,this.chunk=e=>{let n=[],r=e.byteLength,s=Math.ceil(r/this.chunkedMTU),i=0,a=0;for(;a<r;){let o=Math.min(r,a+this.chunkedMTU),l=e.slice(a,o),d={__peerData:this._dataCount,n:i,data:l,total:s};n.push(d),a=o,i++}return this._dataCount++,n}}};function _r(t){let e=0;for(let s of t)e+=s.byteLength;let n=new Uint8Array(e),r=0;for(let s of t)n.set(s,r),r+=s.byteLength;return n}var Qt=qt.default||qt,Se=new class{isWebRTCSupported(){return typeof RTCPeerConnection<"u"}isBrowserSupported(){let t=this.getBrowser(),e=this.getVersion();return this.supportedBrowsers.includes(t)?t==="chrome"?e>=this.minChromeVersion:t==="firefox"?e>=this.minFirefoxVersion:t==="safari"?!this.isIOS&&e>=this.minSafariVersion:!1:!1}getBrowser(){return Qt.browserDetails.browser}getVersion(){return Qt.browserDetails.version||0}isUnifiedPlanSupported(){let t=this.getBrowser(),e=Qt.browserDetails.version||0;if(t==="chrome"&&e<this.minChromeVersion)return!1;if(t==="firefox"&&e>=this.minFirefoxVersion)return!0;if(!window.RTCRtpTransceiver||!("currentDirection"in RTCRtpTransceiver.prototype))return!1;let n,r=!1;try{n=new RTCPeerConnection,n.addTransceiver("audio"),r=!0}catch{}finally{n&&n.close()}return r}toString(){return`Supports:
    browser:${this.getBrowser()}
    version:${this.getVersion()}
    isIOS:${this.isIOS}
    isWebRTCSupported:${this.isWebRTCSupported()}
    isBrowserSupported:${this.isBrowserSupported()}
    isUnifiedPlanSupported:${this.isUnifiedPlanSupported()}`}constructor(){this.isIOS=typeof navigator<"u"?["iPad","iPhone","iPod"].includes(navigator.platform):!1,this.supportedBrowsers=["firefox","chrome","safari"],this.minFirefoxVersion=59,this.minChromeVersion=72,this.minSafariVersion=605}},Sr=t=>!t||/^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/.test(t),Un=()=>Math.random().toString(36).slice(2),Nn={iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:["turn:eu-0.turn.peerjs.com:3478","turn:us-0.turn.peerjs.com:3478"],username:"peerjs",credential:"peerjsp"}],sdpSemantics:"unified-plan"},Zt=class extends qe{noop(){}blobToArrayBuffer(e,n){let r=new FileReader;return r.onload=function(s){s.target&&n(s.target.result)},r.readAsArrayBuffer(e),r}binaryStringToArrayBuffer(e){let n=new Uint8Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r)&255;return n.buffer}isSecure(){return location.protocol==="https:"}constructor(...e){super(...e),this.CLOUD_HOST="0.peerjs.com",this.CLOUD_PORT=443,this.chunkedBrowsers={Chrome:1,chrome:1},this.defaultConfig=Nn,this.browser=Se.getBrowser(),this.browserVersion=Se.getVersion(),this.pack=bt,this.unpack=yt,this.supports=(function(){let n={browser:Se.isBrowserSupported(),webRTC:Se.isWebRTCSupported(),audioVideo:!1,data:!1,binaryBlob:!1,reliable:!1};if(!n.webRTC)return n;let r;try{r=new RTCPeerConnection(Nn),n.audioVideo=!0;let s;try{s=r.createDataChannel("_PEERJSTEST",{ordered:!0}),n.data=!0,n.reliable=!!s.ordered;try{s.binaryType="blob",n.binaryBlob=!Se.isIOS}catch{}}catch{}finally{s&&s.close()}}catch{}finally{r&&r.close()}return n})(),this.validateId=Sr,this.randomToken=Un}},$=new Zt,Tr="PeerJS: ";var en=class{get logLevel(){return this._logLevel}set logLevel(e){this._logLevel=e}log(...e){this._logLevel>=3&&this._print(3,...e)}warn(...e){this._logLevel>=2&&this._print(2,...e)}error(...e){this._logLevel>=1&&this._print(1,...e)}setLogFunction(e){this._print=e}_print(e,...n){let r=[Tr,...n];for(let s in r)r[s]instanceof Error&&(r[s]="("+r[s].name+") "+r[s].message);e>=3?console.log(...r):e>=2?console.warn("WARNING",...r):e>=1&&console.error("ERROR",...r)}constructor(){this._logLevel=0}},m=new en,fn={},xr=Object.prototype.hasOwnProperty,j="~";function Ee(){}Object.create&&(Ee.prototype=Object.create(null),new Ee().__proto__||(j=!1));function Rr(t,e,n){this.fn=t,this.context=e,this.once=n||!1}function Hn(t,e,n,r,s){if(typeof n!="function")throw new TypeError("The listener must be a function");var i=new Rr(n,r||t,s),a=j?j+e:e;return t._events[a]?t._events[a].fn?t._events[a]=[t._events[a],i]:t._events[a].push(i):(t._events[a]=i,t._eventsCount++),t}function Xe(t,e){--t._eventsCount===0?t._events=new Ee:delete t._events[e]}function D(){this._events=new Ee,this._eventsCount=0}D.prototype.eventNames=function(){var e=[],n,r;if(this._eventsCount===0)return e;for(r in n=this._events)xr.call(n,r)&&e.push(j?r.slice(1):r);return Object.getOwnPropertySymbols?e.concat(Object.getOwnPropertySymbols(n)):e};D.prototype.listeners=function(e){var n=j?j+e:e,r=this._events[n];if(!r)return[];if(r.fn)return[r.fn];for(var s=0,i=r.length,a=new Array(i);s<i;s++)a[s]=r[s].fn;return a};D.prototype.listenerCount=function(e){var n=j?j+e:e,r=this._events[n];return r?r.fn?1:r.length:0};D.prototype.emit=function(e,n,r,s,i,a){var o=j?j+e:e;if(!this._events[o])return!1;var l=this._events[o],d=arguments.length,c,p;if(l.fn){switch(l.once&&this.removeListener(e,l.fn,void 0,!0),d){case 1:return l.fn.call(l.context),!0;case 2:return l.fn.call(l.context,n),!0;case 3:return l.fn.call(l.context,n,r),!0;case 4:return l.fn.call(l.context,n,r,s),!0;case 5:return l.fn.call(l.context,n,r,s,i),!0;case 6:return l.fn.call(l.context,n,r,s,i,a),!0}for(p=1,c=new Array(d-1);p<d;p++)c[p-1]=arguments[p];l.fn.apply(l.context,c)}else{var h=l.length,g;for(p=0;p<h;p++)switch(l[p].once&&this.removeListener(e,l[p].fn,void 0,!0),d){case 1:l[p].fn.call(l[p].context);break;case 2:l[p].fn.call(l[p].context,n);break;case 3:l[p].fn.call(l[p].context,n,r);break;case 4:l[p].fn.call(l[p].context,n,r,s);break;default:if(!c)for(g=1,c=new Array(d-1);g<d;g++)c[g-1]=arguments[g];l[p].fn.apply(l[p].context,c)}}return!0};D.prototype.on=function(e,n,r){return Hn(this,e,n,r,!1)};D.prototype.once=function(e,n,r){return Hn(this,e,n,r,!0)};D.prototype.removeListener=function(e,n,r,s){var i=j?j+e:e;if(!this._events[i])return this;if(!n)return Xe(this,i),this;var a=this._events[i];if(a.fn)a.fn===n&&(!s||a.once)&&(!r||a.context===r)&&Xe(this,i);else{for(var o=0,l=[],d=a.length;o<d;o++)(a[o].fn!==n||s&&!a[o].once||r&&a[o].context!==r)&&l.push(a[o]);l.length?this._events[i]=l.length===1?l[0]:l:Xe(this,i)}return this};D.prototype.removeAllListeners=function(e){var n;return e?(n=j?j+e:e,this._events[n]&&Xe(this,n)):(this._events=new Ee,this._eventsCount=0),this};D.prototype.off=D.prototype.removeListener;D.prototype.addListener=D.prototype.on;D.prefixed=j;D.EventEmitter=D;fn=D;var X={};Y(X,"ConnectionType",()=>G);Y(X,"PeerErrorType",()=>S);Y(X,"BaseConnectionErrorType",()=>tn);Y(X,"DataConnectionErrorType",()=>un);Y(X,"SerializationType",()=>rt);Y(X,"SocketEventType",()=>V);Y(X,"ServerMessageType",()=>P);var G=(function(t){return t.Data="data",t.Media="media",t})({}),S=(function(t){return t.BrowserIncompatible="browser-incompatible",t.Disconnected="disconnected",t.InvalidID="invalid-id",t.InvalidKey="invalid-key",t.Network="network",t.PeerUnavailable="peer-unavailable",t.SslUnavailable="ssl-unavailable",t.ServerError="server-error",t.SocketError="socket-error",t.SocketClosed="socket-closed",t.UnavailableID="unavailable-id",t.WebRTC="webrtc",t})({}),tn=(function(t){return t.NegotiationFailed="negotiation-failed",t.ConnectionClosed="connection-closed",t})({}),un=(function(t){return t.NotOpenYet="not-open-yet",t.MessageToBig="message-too-big",t})({}),rt=(function(t){return t.Binary="binary",t.BinaryUTF8="binary-utf8",t.JSON="json",t.None="raw",t})({}),V=(function(t){return t.Message="message",t.Disconnected="disconnected",t.Error="error",t.Close="close",t})({}),P=(function(t){return t.Heartbeat="HEARTBEAT",t.Candidate="CANDIDATE",t.Offer="OFFER",t.Answer="ANSWER",t.Open="OPEN",t.Error="ERROR",t.IdTaken="ID-TAKEN",t.InvalidKey="INVALID-KEY",t.Leave="LEAVE",t.Expire="EXPIRE",t})({}),zn="1.5.5",nn=class extends fn.EventEmitter{constructor(e,n,r,s,i,a=5e3){super(),this.pingInterval=a,this._disconnected=!0,this._messagesQueue=[];let o=e?"wss://":"ws://";this._baseUrl=o+n+":"+r+s+"peerjs?key="+i}start(e,n){this._id=e;let r=`${this._baseUrl}&id=${e}&token=${n}`;this._socket||!this._disconnected||(this._socket=new WebSocket(r+"&version="+zn),this._disconnected=!1,this._socket.onmessage=s=>{let i;try{i=JSON.parse(s.data),m.log("Server message received:",i)}catch{m.log("Invalid server message",s.data);return}this.emit(V.Message,i)},this._socket.onclose=s=>{this._disconnected||(m.log("Socket closed.",s),this._cleanup(),this._disconnected=!0,this.emit(V.Disconnected))},this._socket.onopen=()=>{this._disconnected||(this._sendQueuedMessages(),m.log("Socket open"),this._scheduleHeartbeat())})}_scheduleHeartbeat(){this._wsPingTimer=setTimeout(()=>{this._sendHeartbeat()},this.pingInterval)}_sendHeartbeat(){if(!this._wsOpen()){m.log("Cannot send heartbeat, because socket closed");return}let e=JSON.stringify({type:P.Heartbeat});this._socket.send(e),this._scheduleHeartbeat()}_wsOpen(){return!!this._socket&&this._socket.readyState===1}_sendQueuedMessages(){let e=[...this._messagesQueue];this._messagesQueue=[];for(let n of e)this.send(n)}send(e){if(this._disconnected)return;if(!this._id){this._messagesQueue.push(e);return}if(!e.type){this.emit(V.Error,"Invalid message");return}if(!this._wsOpen())return;let n=JSON.stringify(e);this._socket.send(n)}close(){this._disconnected||(this._cleanup(),this._disconnected=!0)}_cleanup(){this._socket&&(this._socket.onopen=this._socket.onmessage=this._socket.onclose=null,this._socket.close(),this._socket=void 0),clearTimeout(this._wsPingTimer)}},Qe=class{constructor(e){this.connection=e}startConnection(e){let n=this._startPeerConnection();if(this.connection.peerConnection=n,this.connection.type===G.Media&&e._stream&&this._addTracksToConnection(e._stream,n),e.originator){let r=this.connection,s={ordered:!!e.reliable},i=n.createDataChannel(r.label,s);r._initializeDataChannel(i),this._makeOffer()}else this.handleSDP("OFFER",e.sdp)}_startPeerConnection(){m.log("Creating RTCPeerConnection.");let e=new RTCPeerConnection(this.connection.provider.options.config);return this._setupListeners(e),e}_setupListeners(e){let n=this.connection.peer,r=this.connection.connectionId,s=this.connection.type,i=this.connection.provider;m.log("Listening for ICE candidates."),e.onicecandidate=a=>{!a.candidate||!a.candidate.candidate||(m.log(`Received ICE candidates for ${n}:`,a.candidate),i.socket.send({type:P.Candidate,payload:{candidate:a.candidate,type:s,connectionId:r},dst:n}))},e.oniceconnectionstatechange=()=>{switch(e.iceConnectionState){case"failed":m.log("iceConnectionState is failed, closing connections to "+n),this.connection.emitError(tn.NegotiationFailed,"Negotiation of connection to "+n+" failed."),this.connection.close();break;case"closed":m.log("iceConnectionState is closed, closing connections to "+n),this.connection.emitError(tn.ConnectionClosed,"Connection to "+n+" closed."),this.connection.close();break;case"disconnected":m.log("iceConnectionState changed to disconnected on the connection with "+n);break;case"completed":e.onicecandidate=()=>{};break}this.connection.emit("iceStateChanged",e.iceConnectionState)},m.log("Listening for data channel"),e.ondatachannel=a=>{m.log("Received data channel");let o=a.channel;i.getConnection(n,r)._initializeDataChannel(o)},m.log("Listening for remote stream"),e.ontrack=a=>{m.log("Received remote stream");let o=a.streams[0],l=i.getConnection(n,r);if(l.type===G.Media){let d=l;this._addStreamToMediaConnection(o,d)}}}cleanup(){m.log("Cleaning up PeerConnection to "+this.connection.peer);let e=this.connection.peerConnection;if(!e)return;this.connection.peerConnection=null,e.onicecandidate=e.oniceconnectionstatechange=e.ondatachannel=e.ontrack=()=>{};let n=e.signalingState!=="closed",r=!1,s=this.connection.dataChannel;s&&(r=!!s.readyState&&s.readyState!=="closed"),(n||r)&&e.close()}async _makeOffer(){let e=this.connection.peerConnection,n=this.connection.provider;try{let r=await e.createOffer(this.connection.options.constraints);m.log("Created offer."),this.connection.options.sdpTransform&&typeof this.connection.options.sdpTransform=="function"&&(r.sdp=this.connection.options.sdpTransform(r.sdp)||r.sdp);try{await e.setLocalDescription(r),m.log("Set localDescription:",r,`for:${this.connection.peer}`);let s={sdp:r,type:this.connection.type,connectionId:this.connection.connectionId,metadata:this.connection.metadata};if(this.connection.type===G.Data){let i=this.connection;s={...s,label:i.label,reliable:i.reliable,serialization:i.serialization}}n.socket.send({type:P.Offer,payload:s,dst:this.connection.peer})}catch(s){s!="OperationError: Failed to set local offer sdp: Called in wrong state: kHaveRemoteOffer"&&(n.emitError(S.WebRTC,s),m.log("Failed to setLocalDescription, ",s))}}catch(r){n.emitError(S.WebRTC,r),m.log("Failed to createOffer, ",r)}}async _makeAnswer(){let e=this.connection.peerConnection,n=this.connection.provider;try{let r=await e.createAnswer();m.log("Created answer."),this.connection.options.sdpTransform&&typeof this.connection.options.sdpTransform=="function"&&(r.sdp=this.connection.options.sdpTransform(r.sdp)||r.sdp);try{await e.setLocalDescription(r),m.log("Set localDescription:",r,`for:${this.connection.peer}`),n.socket.send({type:P.Answer,payload:{sdp:r,type:this.connection.type,connectionId:this.connection.connectionId},dst:this.connection.peer})}catch(s){n.emitError(S.WebRTC,s),m.log("Failed to setLocalDescription, ",s)}}catch(r){n.emitError(S.WebRTC,r),m.log("Failed to create answer, ",r)}}async handleSDP(e,n){n=new RTCSessionDescription(n);let r=this.connection.peerConnection,s=this.connection.provider;m.log("Setting remote description",n);let i=this;try{await r.setRemoteDescription(n),m.log(`Set remoteDescription:${e} for:${this.connection.peer}`),e==="OFFER"&&await i._makeAnswer()}catch(a){s.emitError(S.WebRTC,a),m.log("Failed to setRemoteDescription, ",a)}}async handleCandidate(e){m.log("handleCandidate:",e);try{await this.connection.peerConnection.addIceCandidate(e),m.log(`Added ICE candidate for:${this.connection.peer}`)}catch(n){this.connection.provider.emitError(S.WebRTC,n),m.log("Failed to handleCandidate, ",n)}}_addTracksToConnection(e,n){if(m.log(`add tracks from stream ${e.id} to peer connection`),!n.addTrack)return m.error("Your browser does't support RTCPeerConnection#addTrack. Ignored.");e.getTracks().forEach(r=>{n.addTrack(r,e)})}_addStreamToMediaConnection(e,n){m.log(`add stream ${e.id} to media connection ${n.connectionId}`),n.addStream(e)}},Ze=class extends fn.EventEmitter{emitError(e,n){m.error("Error:",n),this.emit("error",new rn(`${e}`,n))}},rn=class extends Error{constructor(e,n){typeof n=="string"?super(n):(super(),Object.assign(this,n)),this.type=e}},et=class extends Ze{get open(){return this._open}constructor(e,n,r){super(),this.peer=e,this.provider=n,this.options=r,this._open=!1,this.metadata=r.metadata}},ln,xe=class xe extends et{get type(){return G.Media}get localStream(){return this._localStream}get remoteStream(){return this._remoteStream}constructor(e,n,r){super(e,n,r),this._localStream=this.options._stream,this.connectionId=this.options.connectionId||xe.ID_PREFIX+$.randomToken(),this._negotiator=new Qe(this),this._localStream&&this._negotiator.startConnection({_stream:this._localStream,originator:!0})}_initializeDataChannel(e){this.dataChannel=e,this.dataChannel.onopen=()=>{m.log(`DC#${this.connectionId} dc connection success`),this.emit("willCloseOnRemote")},this.dataChannel.onclose=()=>{m.log(`DC#${this.connectionId} dc closed for:`,this.peer),this.close()}}addStream(e){m.log("Receiving stream",e),this._remoteStream=e,super.emit("stream",e)}handleMessage(e){let n=e.type,r=e.payload;switch(e.type){case P.Answer:this._negotiator.handleSDP(n,r.sdp),this._open=!0;break;case P.Candidate:this._negotiator.handleCandidate(r.candidate);break;default:m.warn(`Unrecognized message type:${n} from peer:${this.peer}`);break}}answer(e,n={}){if(this._localStream){m.warn("Local stream already exists on this MediaConnection. Are you answering a call twice?");return}this._localStream=e,n&&n.sdpTransform&&(this.options.sdpTransform=n.sdpTransform),this._negotiator.startConnection({...this.options._payload,_stream:e});let r=this.provider._getMessages(this.connectionId);for(let s of r)this.handleMessage(s);this._open=!0}close(){this._negotiator&&(this._negotiator.cleanup(),this._negotiator=null),this._localStream=null,this._remoteStream=null,this.provider&&(this.provider._removeConnection(this),this.provider=null),this.options&&this.options._stream&&(this.options._stream=null),this.open&&(this._open=!1,super.emit("close"))}};ln=new WeakMap,ge(xe,ln,xe.ID_PREFIX="mc_");var tt=xe,sn=class{constructor(e){this._options=e}_buildRequest(e){let n=this._options.secure?"https":"http",{host:r,port:s,path:i,key:a}=this._options,o=new URL(`${n}://${r}:${s}${i}${a}/${e}`);return o.searchParams.set("ts",`${Date.now()}${Math.random()}`),o.searchParams.set("version",zn),fetch(o.href,{referrerPolicy:this._options.referrerPolicy})}async retrieveId(){try{let e=await this._buildRequest("id");if(e.status!==200)throw new Error(`Error. Status:${e.status}`);return e.text()}catch(e){m.error("Error retrieving ID",e);let n="";throw this._options.path==="/"&&this._options.host!==$.CLOUD_HOST&&(n=" If you passed in a `path` to your self-hosted PeerServer, you'll also need to pass in that same path when creating a new Peer."),new Error("Could not get an ID from the server."+n)}}async listAllPeers(){try{let e=await this._buildRequest("peers");if(e.status!==200){if(e.status===401){let n="";throw this._options.host===$.CLOUD_HOST?n="It looks like you're using the cloud server. You can email team@peerjs.com to enable peer listing for your API key.":n="You need to enable `allow_discovery` on your self-hosted PeerServer to use this feature.",new Error("It doesn't look like you have permission to list peers IDs. "+n)}throw new Error(`Error. Status:${e.status}`)}return e.json()}catch(e){throw m.error("Error retrieving list peers",e),new Error("Could not get list peers from the server."+e)}}},cn,dn,W=class W extends et{get type(){return G.Data}constructor(e,n,r){super(e,n,r),this.connectionId=this.options.connectionId||W.ID_PREFIX+Un(),this.label=this.options.label||this.connectionId,this.reliable=!!this.options.reliable,this._negotiator=new Qe(this),this._negotiator.startConnection(this.options._payload||{originator:!0,reliable:this.reliable})}_initializeDataChannel(e){this.dataChannel=e,this.dataChannel.onopen=()=>{m.log(`DC#${this.connectionId} dc connection success`),this._open=!0,this.emit("open")},this.dataChannel.onmessage=n=>{m.log(`DC#${this.connectionId} dc onmessage:`,n.data)},this.dataChannel.onclose=()=>{m.log(`DC#${this.connectionId} dc closed for:`,this.peer),this.close()}}close(e){if(e?.flush){this.send({__peerData:{type:"close"}});return}this._negotiator&&(this._negotiator.cleanup(),this._negotiator=null),this.provider&&(this.provider._removeConnection(this),this.provider=null),this.dataChannel&&(this.dataChannel.onopen=null,this.dataChannel.onmessage=null,this.dataChannel.onclose=null,this.dataChannel=null),this.open&&(this._open=!1,super.emit("close"))}send(e,n=!1){if(!this.open){this.emitError(un.NotOpenYet,"Connection is not open. You should listen for the `open` event before sending messages.");return}return this._send(e,n)}async handleMessage(e){let n=e.payload;switch(e.type){case P.Answer:await this._negotiator.handleSDP(e.type,n.sdp);break;case P.Candidate:await this._negotiator.handleCandidate(n.candidate);break;default:m.warn("Unrecognized message type:",e.type,"from peer:",this.peer);break}}};cn=new WeakMap,dn=new WeakMap,ge(W,cn,W.ID_PREFIX="dc_"),ge(W,dn,W.MAX_BUFFERED_AMOUNT=8388608);var nt=W,Pe=class extends nt{get bufferSize(){return this._bufferSize}_initializeDataChannel(e){super._initializeDataChannel(e),this.dataChannel.binaryType="arraybuffer",this.dataChannel.addEventListener("message",n=>this._handleDataMessage(n))}_bufferedSend(e){(this._buffering||!this._trySend(e))&&(this._buffer.push(e),this._bufferSize=this._buffer.length)}_trySend(e){if(!this.open)return!1;if(this.dataChannel.bufferedAmount>nt.MAX_BUFFERED_AMOUNT)return this._buffering=!0,setTimeout(()=>{this._buffering=!1,this._tryBuffer()},50),!1;try{this.dataChannel.send(e)}catch(n){return m.error(`DC#:${this.connectionId} Error when sending:`,n),this._buffering=!0,this.close(),!1}return!0}_tryBuffer(){if(!this.open||this._buffer.length===0)return;let e=this._buffer[0];this._trySend(e)&&(this._buffer.shift(),this._bufferSize=this._buffer.length,this._tryBuffer())}close(e){if(e?.flush){this.send({__peerData:{type:"close"}});return}this._buffer=[],this._bufferSize=0,super.close()}constructor(...e){super(...e),this._buffer=[],this._bufferSize=0,this._buffering=!1}},Te=class extends Pe{close(e){super.close(e),this._chunkedData={}}constructor(e,n,r){super(e,n,r),this.chunker=new qe,this.serialization=rt.Binary,this._chunkedData={}}_handleDataMessage({data:e}){let n=yt(e),r=n.__peerData;if(r){if(r.type==="close"){this.close();return}this._handleChunk(n);return}this.emit("data",n)}_handleChunk(e){let n=e.__peerData,r=this._chunkedData[n]||{data:[],count:0,total:e.total};if(r.data[e.n]=new Uint8Array(e.data),r.count++,this._chunkedData[n]=r,r.total===r.count){delete this._chunkedData[n];let s=_r(r.data);this._handleDataMessage({data:s})}}_send(e,n){let r=bt(e);if(r instanceof Promise)return this._send_blob(r);if(!n&&r.byteLength>this.chunker.chunkedMTU){this._sendChunks(r);return}this._bufferedSend(r)}async _send_blob(e){let n=await e;if(n.byteLength>this.chunker.chunkedMTU){this._sendChunks(n);return}this._bufferedSend(n)}_sendChunks(e){let n=this.chunker.chunk(e);m.log(`DC#${this.connectionId} Try to send ${n.length} chunks...`);for(let r of n)this.send(r,!0)}},on=class extends Pe{_handleDataMessage({data:e}){super.emit("data",e)}_send(e,n){this._bufferedSend(e)}constructor(...e){super(...e),this.serialization=rt.None}},an=class extends Pe{_handleDataMessage({data:e}){let n=this.parse(this.decoder.decode(e)),r=n.__peerData;if(r&&r.type==="close"){this.close();return}this.emit("data",n)}_send(e,n){let r=this.encoder.encode(this.stringify(e));if(r.byteLength>=$.chunkedMTU){this.emitError(un.MessageToBig,"Message too big for JSON channel");return}this._bufferedSend(r)}constructor(...e){super(...e),this.serialization=rt.JSON,this.encoder=new TextEncoder,this.decoder=new TextDecoder,this.stringify=JSON.stringify,this.parse=JSON.parse}};var pn,Re=class Re extends Ze{get id(){return this._id}get options(){return this._options}get open(){return this._open}get socket(){return this._socket}get connections(){let e=Object.create(null);for(let[n,r]of this._connections)e[n]=r;return e}get destroyed(){return this._destroyed}get disconnected(){return this._disconnected}constructor(e,n){super(),this._serializers={raw:on,json:an,binary:Te,"binary-utf8":Te,default:Te},this._id=null,this._lastServerId=null,this._destroyed=!1,this._disconnected=!1,this._open=!1,this._connections=new Map,this._lostMessages=new Map;let r;if(e&&e.constructor==Object?n=e:e&&(r=e.toString()),n={debug:0,host:$.CLOUD_HOST,port:$.CLOUD_PORT,path:"/",key:Re.DEFAULT_KEY,token:$.randomToken(),config:$.defaultConfig,referrerPolicy:"strict-origin-when-cross-origin",serializers:{},...n},this._options=n,this._serializers={...this._serializers,...this.options.serializers},this._options.host==="/"&&(this._options.host=window.location.hostname),this._options.path&&(this._options.path[0]!=="/"&&(this._options.path="/"+this._options.path),this._options.path[this._options.path.length-1]!=="/"&&(this._options.path+="/")),this._options.secure===void 0&&this._options.host!==$.CLOUD_HOST?this._options.secure=$.isSecure():this._options.host==$.CLOUD_HOST&&(this._options.secure=!0),this._options.logFunction&&m.setLogFunction(this._options.logFunction),m.logLevel=this._options.debug||0,this._api=new sn(n),this._socket=this._createServerConnection(),!$.supports.audioVideo&&!$.supports.data){this._delayedAbort(S.BrowserIncompatible,"The current browser does not support WebRTC");return}if(r&&!$.validateId(r)){this._delayedAbort(S.InvalidID,`ID "${r}" is invalid`);return}r?this._initialize(r):this._api.retrieveId().then(s=>this._initialize(s)).catch(s=>this._abort(S.ServerError,s))}_createServerConnection(){let e=new nn(this._options.secure,this._options.host,this._options.port,this._options.path,this._options.key,this._options.pingInterval);return e.on(V.Message,n=>{this._handleMessage(n)}),e.on(V.Error,n=>{this._abort(S.SocketError,n)}),e.on(V.Disconnected,()=>{this.disconnected||(this.emitError(S.Network,"Lost connection to server."),this.disconnect())}),e.on(V.Close,()=>{this.disconnected||this._abort(S.SocketClosed,"Underlying socket is already closed.")}),e}_initialize(e){this._id=e,this.socket.start(e,this._options.token)}_handleMessage(e){let n=e.type,r=e.payload,s=e.src;switch(n){case P.Open:this._lastServerId=this.id,this._open=!0,this.emit("open",this.id);break;case P.Error:this._abort(S.ServerError,r.msg);break;case P.IdTaken:this._abort(S.UnavailableID,`ID "${this.id}" is taken`);break;case P.InvalidKey:this._abort(S.InvalidKey,`API KEY "${this._options.key}" is invalid`);break;case P.Leave:m.log(`Received leave message from ${s}`),this._cleanupPeer(s),this._connections.delete(s);break;case P.Expire:this.emitError(S.PeerUnavailable,`Could not connect to peer ${s}`);break;case P.Offer:{let i=r.connectionId,a=this.getConnection(s,i);if(a&&(a.close(),m.warn(`Offer received for existing Connection ID:${i}`)),r.type===G.Media){let l=new tt(s,this,{connectionId:i,_payload:r,metadata:r.metadata});a=l,this._addConnection(s,a),this.emit("call",l)}else if(r.type===G.Data){let l=new this._serializers[r.serialization](s,this,{connectionId:i,_payload:r,metadata:r.metadata,label:r.label,serialization:r.serialization,reliable:r.reliable});a=l,this._addConnection(s,a),this.emit("connection",l)}else{m.warn(`Received malformed connection type:${r.type}`);return}let o=this._getMessages(i);for(let l of o)a.handleMessage(l);break}default:{if(!r){m.warn(`You received a malformed message from ${s} of type ${n}`);return}let i=r.connectionId,a=this.getConnection(s,i);a&&a.peerConnection?a.handleMessage(e):i?this._storeMessage(i,e):m.warn("You received an unrecognized message:",e);break}}}_storeMessage(e,n){this._lostMessages.has(e)||this._lostMessages.set(e,[]),this._lostMessages.get(e).push(n)}_getMessages(e){let n=this._lostMessages.get(e);return n?(this._lostMessages.delete(e),n):[]}connect(e,n={}){if(n={serialization:"default",...n},this.disconnected){m.warn("You cannot connect to a new Peer because you called .disconnect() on this Peer and ended your connection with the server. You can create a new Peer to reconnect, or call reconnect on this peer if you believe its ID to still be available."),this.emitError(S.Disconnected,"Cannot connect to new Peer after disconnecting from server.");return}let r=new this._serializers[n.serialization](e,this,n);return this._addConnection(e,r),r}call(e,n,r={}){if(this.disconnected){m.warn("You cannot connect to a new Peer because you called .disconnect() on this Peer and ended your connection with the server. You can create a new Peer to reconnect."),this.emitError(S.Disconnected,"Cannot connect to new Peer after disconnecting from server.");return}if(!n){m.error("To call a peer, you must provide a stream from your browser's `getUserMedia`.");return}let s=new tt(e,this,{...r,_stream:n});return this._addConnection(e,s),s}_addConnection(e,n){m.log(`add connection ${n.type}:${n.connectionId} to peerId:${e}`),this._connections.has(e)||this._connections.set(e,[]),this._connections.get(e).push(n)}_removeConnection(e){let n=this._connections.get(e.peer);if(n){let r=n.indexOf(e);r!==-1&&n.splice(r,1)}this._lostMessages.delete(e.connectionId)}getConnection(e,n){let r=this._connections.get(e);if(!r)return null;for(let s of r)if(s.connectionId===n)return s;return null}_delayedAbort(e,n){setTimeout(()=>{this._abort(e,n)},0)}_abort(e,n){m.error("Aborting!"),this.emitError(e,n),this._lastServerId?this.disconnect():this.destroy()}destroy(){this.destroyed||(m.log(`Destroy peer with ID:${this.id}`),this.disconnect(),this._cleanup(),this._destroyed=!0,this.emit("close"))}_cleanup(){for(let e of this._connections.keys())this._cleanupPeer(e),this._connections.delete(e);this.socket.removeAllListeners()}_cleanupPeer(e){let n=this._connections.get(e);if(n)for(let r of n)r.close()}disconnect(){if(this.disconnected)return;let e=this.id;m.log(`Disconnect peer with ID:${e}`),this._disconnected=!0,this._open=!1,this.socket.close(),this._lastServerId=e,this._id=null,this.emit("disconnected",e)}reconnect(){if(this.disconnected&&!this.destroyed)m.log(`Attempting reconnection to server with ID ${this._lastServerId}`),this._disconnected=!1,this._initialize(this._lastServerId);else{if(this.destroyed)throw new Error("This peer cannot reconnect to the server. It has already been destroyed.");if(!this.disconnected&&!this.open)m.error("In a hurry? We're still trying to make the initial connection!");else throw new Error(`Peer ${this.id} cannot reconnect because it is not disconnected from the server!`)}}listAllPeers(e=n=>{}){this._api.listAllPeers().then(n=>e(n)).catch(n=>this._abort(S.ServerError,n))}};pn=new WeakMap,ge(Re,pn,Re.DEFAULT_KEY="peerjs");var De=Re;var Gn="v3-historiens-tidslinje-dk-",Vn="ABCDEFGHJKLMNPQRSTUVWXYZ";
/* ========================================================================
   ONLINE-SPIL: FORBINDELSEN TIL RELAYEN (læsbar kode)
   roomSocket åbner en WebSocket til relayen (adressen står i indstillinger.js).
   RelayHost = værtens side, RelayGuest = deltagerens side. Ændres beskederne her,
   skal relay/src/index.js ændres tilsvarende, og relayen deployes først.
   ======================================================================== */
function roomSocket(query) {
  return new WebSocket(window.EPOKE_RELAY_URL + "?" + query);
}
function keepAlive(ws) {
  const t = setInterval(() => {if (ws.readyState === 1) ws.send("ping"); else if (ws.readyState > 1) clearInterval(t);}, 25000);
}
class RelayHost {
  constructor(hooks) {
    this.clients = new Set();
    this.socket = roomSocket("role=host");
    keepAlive(this.socket);
    this.socket.onopen = () => this.socket.send(JSON.stringify({role:"host"}));
    this.socket.onmessage = ({data}) => {
      if (data === "pong") return;
      const msg = JSON.parse(data);
      if (msg.type === "ready") {this.code = msg.code; hooks.onOpen(msg.code);}
      if (msg.type === "hello") {this.clients.add(msg.id); hooks.onHello(msg.id,msg.name,msg.avatar);}
      if (msg.type === "action") hooks.onAction(msg.id,msg.act);
      if (msg.type === "leave") {this.clients.delete(msg.id); hooks.onLeave(msg.id);}
    };
    this.socket.onclose = () => {if (!this.closed) {hooks.onError({type:"forbindelse afbrudt"});pe("Forbindelsen til spilserveren blev afbrudt.");}};
  }
  send(id,value,kick=false) {if(this.socket.readyState===1)this.socket.send(JSON.stringify({id,value,kick}));}
  broadcast(build) {for(const id of this.clients)this.send(id,build(id));}
  kick(id,value) {this.send(id,value,true);}
  close() {this.closed=true;this.socket.close();}
}
// Kun felter fra online Duel må nå gæstens visning.
function readGuestMessage(msg) {
  if (!msg || typeof msg !== "object") return null;
  if (msg.t === "full" || msg.t === "kicked") return {t: msg.t};
  const lobby = msg.t === "lobby";
  if (!lobby && msg.t !== "state") return null;
  const state = lobby ? msg : msg.s;
  const roster = state?.players;
  if (!Array.isArray(roster) || roster.length < 1 || roster.length > w.length) return null;
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const playerIndex = value => count(value) && value < roster.length;
  const card = id => typeof id === "string" && Object.hasOwn(x, id);
  const cards = ids => Array.isArray(ids) && ids.length <= U.length && ids.every(card);
  const players = [];
  for (const p of roster) {
    if (!p || typeof p.id !== "string" || typeof p.name !== "string") return null;
    const player = {id: p.id, name: p.name, avatar: kn.find(a => a.id === p.avatar)?.id,
      color: w[players.length], connected: p.connected !== false, host: p.host === true};
    if (!lobby) {
      if (!cards(p.hand) || ![p.swaps, p.right, p.wrong, p.exact].every(count)) return null;
      Object.assign(player, {hand: p.hand, swaps: p.swaps, right: p.right, wrong: p.wrong, exact: p.exact});
    }
    players.push(player);
  }
  if (lobby) return typeof msg.code === "string" ? {t: "lobby", players, code: msg.code} : null;
  const {v, phase, settings, cur, turnNo, total, ui, timeline, last, lastSwap, draw, discards} = state;
  if (!Number.isFinite(v) || !["play", "turn", "discard", "reveal", "end"].includes(phase) ||
      !playerIndex(cur) || !count(turnNo) || !count(total) || !cards(draw) || !cards(discards)) return null;
  if (!settings || settings.mode != null || !TimelineSets.list().some(set => set.id === settings.set) ||
      !count(settings.hand) || !count(settings.swaps)) return null;
  if (!Array.isArray(timeline) || timeline.length > U.length ||
      !timeline.every(row => row && card(row.id) && (row.by === -1 || playerIndex(row.by)))) return null;
  if (!ui || !(ui.sel === null || card(ui.sel)) || !Number.isSafeInteger(ui.slot)) return null;
  if ((phase === "discard" || phase === "reveal") && !last) return null;
  if (last != null && (!card(last.id) || !playerIndex(last.player) ||
      !count(last.slot) || !count(last.correctAt) || !(last.guess == null || Number.isFinite(last.guess)))) return null;
  if (lastSwap != null && (!playerIndex(lastSwap.by) || !playerIndex(lastSwap.other) ||
      !card(lastSwap.gave) || !card(lastSwap.got) || !count(lastSwap.n))) return null;
  return {t: "state", spectator: msg.spectator === true, s: {
    v, phase, cur, turnNo, total, players, draw, discards,
    settings: {set: settings.set, hand: settings.hand, swaps: settings.swaps,
      bonus: settings.bonus === true, showTips: settings.showTips === true},
    timeline: timeline.map(row => ({id: row.id, by: row.by, ok: row.ok === true, exact: row.exact === true})),
    ui: {sel: ui.sel, slot: ui.slot, tip: ui.tip === true},
    last: last && {id: last.id, player: last.player, slot: last.slot, correctAt: last.correctAt,
      ok: last.ok === true, exact: last.exact === true, guess: last.guess, rewardDone: last.rewardDone === true},
    lastSwap: lastSwap && {by: lastSwap.by, other: lastSwap.other, gave: lastSwap.gave,
      got: lastSwap.got, n: lastSwap.n}
  }};
}
// Værten: tjek en handling fra en gæst, FØR spillet kopierer tilstanden (billigt, så spam ikke koster).
// Kun spilleren, der har turen, må handle, og kun med felter af den rigtige type.
// (Værtens egne handlinger går ikke herigennem.)
const GUEST_ACTIONS = new Set(["show", "select", "tip", "hover", "swap", "place", "discard"]);
function guestActionOk(id, act) {
  if (!k || !act || typeof act !== "object" || !GUEST_ACTIONS.has(act.a)) return false;
  if (k.players[k.cur]?.id !== id) return false;
  const card = value => value == null || (typeof value === "string" && Object.hasOwn(x, value));
  const slot = value => Number.isSafeInteger(value) && value >= -1 && value <= k.timeline.length;
  if (act.a === "hover") return slot(act.slot);
  if (act.a === "select" || act.a === "discard") return card(act.id);
  if (act.a === "place") return card(act.id) && (act.slot == null || slot(act.slot)) && (act.guess == null || typeof act.guess === "number");
  if (act.a === "swap") return Number.isSafeInteger(act.other) && act.other >= 0 && act.other < k.players.length &&
    card(act.mine) && card(act.theirs);
  return true;
}
// Værten: rens id, navn og avatar fra en gæsts hilsen. id'et må ikke være værtens eget.
function cleanHello(id, name, avatar) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id) || id === je) return null;
  return {id, name: String(name || "Gæst").slice(0, 18), avatar: kn.some(a => a.id === avatar) ? avatar : "viking"};
}
class RelayGuest {
  constructor(code,hello,hooks) {
    this.code=code; this.hello=hello; this.hooks=hooks;
    // Hemmelig nøgle, som kun denne browser og relayen kender. Relayen laver spillerens offentlige id
    // ud fra nøglen og rumkoden, så ingen andre kan overtage pladsen ved at kende id'et fra spillerlisten.
    // Nøglen gemmes i localStorage, så man beholder sin plads, også hvis fanen lukkes og åbnes igen.
    try{this.key=localStorage.getItem("htl-relaynoegle")}catch{}
    if(!/^[A-Za-z0-9_-]{20,64}$/.test(this.key||"")){this.key=crypto.randomUUID();try{localStorage.setItem("htl-relaynoegle",this.key)}catch{}}

    this.connect();
  }
  connect() {
    const ws=this.socket=roomSocket("code="+encodeURIComponent(this.code.toUpperCase()));
    keepAlive(ws);
    ws.onopen=()=>ws.send(JSON.stringify({...this.hello,role:"guest",code:this.code,key:this.key}));
    ws.onmessage=({data})=>{
      if(data==="pong")return;
      let msg;
      try {msg=JSON.parse(data);} catch {return;}
      if(!msg || typeof msg!=="object")return;
      if(msg.type==="ready"){re=msg.id;this.tries=0;this.hooks.onStatus("open");}
      if(msg.type==="unavailable"){this.closed=true;this.hooks.onStatus("notfound");}
      if(msg.type==="message"){if(["full","kicked"].includes(msg.value?.t))this.closed=true;this.hooks.onMsg(msg.value);}
    };
    ws.onclose=()=>{if(!this.closed){this.hooks.onStatus("lost");this.tries=(this.tries||0)+1;if(this.tries<8)this.timer=setTimeout(()=>this.connect(),1500);}};
  }
  act(act){if(this.socket.readyState===1)this.socket.send(JSON.stringify({act}));}
  close(){this.closed=true;clearTimeout(this.timer);this.socket.close();}
}


/* ========================================================================
   SKÆRME, OPSÆTNING, LOBBY OG TEGNING AF SPILLET (minificeret)
   Her bygges skærmene til lokalt og online spil, spillerlisterne og selve
   spillebordet (I() tegner alt forfra, når tilstanden k ændrer sig).
   R = standardindstillinger for et nyt spil (hentes fra indstillinger.js).
   ======================================================================== */
function Kn(){let t=new URLSearchParams(location.search);return t.get("peerhost")?{host:t.get("peerhost"),port:+t.get("peerport")||9e3,path:t.get("peerpath")||"/",secure:!1,debug:1}:{secure:true,debug:1}}function Er(){let t="";for(let e=0;e<4;e++)t+=Vn[Math.floor(Math.random()*Vn.length)];return t}var st=class{constructor({onOpen:e,onHello:n,onAction:r,onLeave:s,onError:i}){this.h={onOpen:e,onHello:n,onAction:r,onLeave:s,onError:i},this.conns=new Map,this.tries=0,this.open()}open(){this.code=Er(),this.peer=new De(Gn+this.code,Kn()),this.peer.on("open",()=>this.h.onOpen(this.code)),this.peer.on("error",e=>{if(e.type==="unavailable-id"&&this.tries++<5){this.peer.destroy(),this.open();return}e.type!=="peer-unavailable"&&this.h.onError(e)}),this.peer.on("disconnected",()=>{try{this.peer.reconnect()}catch{}}),this.peer.on("connection",e=>{e.on("data",n=>{if(!(!n||typeof n!="object"))if(n.t==="hello"){let r=String(n.pid||e.peer),s=this.conns.get(r);if(s&&s!==e)try{s.close()}catch{}e._pid=r,this.conns.set(r,e),this.h.onHello(r,String(n.name||"G\xE6st").slice(0,18),String(n.avatar||"viking"),e)}else n.t==="act"&&e._pid&&this.h.onAction(e._pid,n.act)}),e.on("close",()=>{e._pid&&this.conns.get(e._pid)===e&&(this.conns.delete(e._pid),this.h.onLeave(e._pid))}),e.on("error",()=>{})})}send(e,n){let r=this.conns.get(e);r&&r.open&&r.send(n)}broadcast(e){for(let[n,r]of this.conns)r.open&&r.send(e(n))}kick(e,n){let r=this.conns.get(e);r&&(r.open&&r.send(n),setTimeout(()=>r.close(),300),this.conns.delete(e))}close(){try{this.peer.destroy()}catch{}}},it=class{constructor(e,n,{onMsg:r,onStatus:s}){this.code=e.toUpperCase(),this.hello=n,this.h={onMsg:r,onStatus:s},this.closed=!1,this.retries=0,this.peer=new De(Kn()),this.peer.on("open",()=>this.connect()),this.peer.on("error",i=>{if(i.type==="peer-unavailable"){this.h.onStatus(this.everOpen?"lost":"notfound"),this.retry();return}this.h.onStatus("error",i)}),this.peer.on("disconnected",()=>{if(!this.closed)try{this.peer.reconnect()}catch{}})}connect(){if(this.closed)return;let e=this.peer.connect(Gn+this.code,{reliable:!0});this.conn=e,e.on("open",()=>{this.everOpen=!0,this.retries=0,e.send({t:"hello",...this.hello}),this.h.onStatus("open")}),e.on("data",n=>this.h.onMsg(n)),e.on("close",()=>{this.closed||(this.h.onStatus("lost"),this.retry())})}retry(){this.closed||this.retries>40||!this.everOpen&&this.retries>=2||(clearTimeout(this.t),this.t=setTimeout(()=>{this.retries++,this.connect()},2e3))}act(e){this.conn&&this.conn.open&&this.conn.send({t:"act",act:e})}close(){this.closed=!0;try{this.peer.destroy()}catch{}}};var te=window.EMBED||{},ot=["jpg","png","webp","jpeg"],pt=new Map;window.__imgOk=t=>pt.set(t.dataset.base,t.dataset.ext);window.__imgErr=t=>{let e=ot.indexOf(t.dataset.ext)+1;e>0&&e<ot.length&&!te[t.dataset.base]?(t.dataset.ext=ot[e],t.src="images/"+t.dataset.base+"."+ot[e]):(pt.set(t.dataset.base,!1),t.remove())};function lt(t,e=""){if(te[t])return`<img class="${e}" alt="" src="${te[t]}">`;let n=pt.get(t);if(n===!1)return"";let r=n||"jpg";return`<img class="${e}" alt="" data-base="${t}" data-ext="${r}" src="images/${t}.${r}" onload="__imgOk(this)" onerror="__imgErr(this)">`}for(let t of["julbaggrund","baggrund","titel","kortbagside","bord","bordplade","sejr","lobby"])te[t]&&document.documentElement.style.setProperty("--img-"+t,`url("${te[t]}")`);var kn=[{id:"viking",e:"\u2694\uFE0F",n:"Viking"},{id:"romer",e:"\u{1F3DB}\uFE0F",n:"Romer"},{id:"farao",e:"\u{1F42A}",n:"Farao"},{id:"ridder",e:"\u{1F6E1}\uFE0F",n:"Ridder"},{id:"opdager",e:"\u{1F9ED}",n:"Opdagelsesrejsende"},{id:"astronaut",e:"\u{1F680}",n:"Astronaut"}],Pr=Object.fromEntries(kn.map(t=>[t.id,t])),Dr=TimelineSets.emojis(),Mr={"Forhistorisk tid":["#3e3020","#9c7a4c"],"Oldtidens Egypten":["#5e4512","#d6ae58"],Antikken:["#4e1f1f","#bf8a5c"],Middelalderen:["#22304e","#7d6d9c"],Ren\u00E6ssancen:["#3c2350","#b37f50"],"Opdagelsernes tid":["#163c58","#5aa3b4"],"Videnskabernes tid":["#18223e","#5a7fb4"],Oplysningstiden:["#30254f","#c4a35c"],"1800-tallet":["#33331f","#9d8d5b"],"1900-tallet":["#1f3434","#7aa0a0"],"2000-tallet":["#152341","#4e8dd4"]},u=t=>document.querySelector(t),v=t=>String(t).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),E={get:(t,e)=>{try{let n=localStorage.getItem("htl-"+t);return n==null?e:JSON.parse(n)}catch{return e}},set:(t,e)=>{try{localStorage.setItem("htl-"+t,JSON.stringify(e))}catch{}}},je=E.get("pid")||(()=>{let t="p"+Math.random().toString(36).slice(2,10);return E.set("pid",t),t})();function z(t,e,n=""){return`<span class="pdot ${n}" style="--c:${e||"#888"}" aria-hidden="true"></span>`}function pe(t,e=INDST.beskedMs??2600){let n=u("#toast");n.textContent=t,n.classList.add("show"),clearTimeout(n._t),n._t=setTimeout(()=>n.classList.remove("show"),e)}(()=>{let t=new Image;t.onload=()=>document.body.classList.add("has-titel"),t.src=te.titel||"images/titel.jpg"})();(()=>{let t=new Image;t.onload=()=>{pt.set("kortbagside","jpg"),document.querySelectorAll(".cardback").forEach(e=>e.classList.add("hasimg"))},t.src=te.kortbagside||"images/kortbagside.jpg"})();var Me=null,ee=E.get("sound",INDST.lydTilSomStandard??!1);function ft(){return Me||(Me=new(window.AudioContext||window.webkitAudioContext)),Me.state==="suspended"&&Me.resume(),Me}function L(t,e,n,r="sine",s=.18,i){let a=ft(),o=a.createOscillator(),l=a.createGain();o.type=r,o.frequency.setValueAtTime(t,a.currentTime+e),i&&o.frequency.exponentialRampToValueAtTime(i,a.currentTime+e+n),l.gain.setValueAtTime(0,a.currentTime+e),l.gain.linearRampToValueAtTime(s,a.currentTime+e+.015),l.gain.exponentialRampToValueAtTime(1e-4,a.currentTime+e+n),o.connect(l).connect(a.destination),o.start(a.currentTime+e),o.stop(a.currentTime+e+n+.05)}function A(t){if(ee&&playFile(t))return;if(ee)try{t==="flip"?L(500,0,.12,"triangle",.12,900):t==="ok"?(L(523,0,.18,"triangle"),L(659,.1,.18,"triangle"),L(784,.2,.35,"triangle")):t==="exact"?[523,659,784,1047,1319].forEach((e,n)=>L(e,n*.08,.4,"triangle",.16)):t==="bad"?(L(220,0,.35,"sawtooth",.08,140),L(165,.12,.4,"sine",.14,110)):t==="turn"?(L(392,0,.2,"sine",.12),L(587,.12,.3,"sine",.12)):t==="join"?(L(660,0,.12,"sine",.12),L(880,.1,.18,"sine",.12)):t==="win"?[392,523,659,784,659,784,1047].forEach((e,n)=>L(e,n*.14,.5,"triangle",.15)):t==="tick"&&L(1200,0,.04,"square",.03)}catch{}}function wn(t=90){let e=u("#confetti"),n=["#f3d27e","#d9a842","#e0564a","#4a90d9","#4cb878","#fff","#a66bd6"];for(let r=0;r<t;r++){let s=document.createElement("div");s.className="cf";let i=6+Math.random()*8;s.style.cssText=`left:${Math.random()*100}vw;width:${i}px;height:${i*1.6}px;background:${n[r%n.length]};border-radius:${Math.random()>.5?"50%":"2px"};animation-duration:${2.2+Math.random()*2.2}s;animation-delay:${Math.random()*.6}s`,e.appendChild(s),s.addEventListener("animationend",()=>s.remove())}}function K(t){document.querySelectorAll(".screen").forEach(e=>e.classList.toggle("show",e.id==="scr-"+t))}document.addEventListener("click",t=>{let e=t.target.closest("[data-go]");if(e){me(e.dataset.go);return}let n=t.target.closest("[data-open]");if(n){u("#ov-"+n.dataset.open).classList.add("show");return}let r=t.target.closest("[data-close]");if(r){u("#ov-"+r.dataset.close).classList.remove("show");return}t.target.classList.contains("overlay")&&t.target.id==="ov-rules"&&t.target.classList.remove("show")});function me(t){if(t==="home"){leaveTable(),de(),y=null,k=null,K("home");return}t==="local"&&(qn(),K("local")),t==="host"&&(jr(),K("host")),t==="join"&&($r(),K("join"))}
var R={get hand(){return window.EpokeQuiz?EpokeQuiz.handSize("duel"):INDST.kortPaaHaanden??5},swaps:INDST.byttekort??1,set:TimelineSets.firstId(),bonus:INDST.gaetAarstal??true,showTips:false};
const deckMenu=u("#deck-menu");
function chooseDeck(start, rootView = "duel"){
    const options = deckMenu.querySelector("#deck-options");
    const title = deckMenu.querySelector("#deck-title");
    const play = deckMenu.querySelector('button[value="play"]');
    let view;
    function renderMenu(nextView){
        view = nextView;
        title.textContent = view === "alinea" ? "Alinea" : "Vælg kortsæt";
        TimelineSets.buildMenu(options, view);
        play.disabled = !options.querySelector("input:checked");
        deckMenu.scrollTop = 0;
    }
    renderMenu(rootView);
    options.onclick = event=>{
        if(!event.target.closest("[data-deck-alinea]"))return;
        renderMenu("alinea");
        options.querySelector("input")?.focus();
    };
    options.onchange = ()=>{play.disabled = !options.querySelector("input:checked")};
    deckMenu.querySelector("form").onsubmit = event=>{
        if(view !== "alinea" || event.submitter?.value !== "back")return;
        event.preventDefault();
        renderMenu(rootView);
        options.querySelector("[data-deck-alinea]")?.focus();
    };
    deckMenu.returnValue="";
    deckMenu.onclose=()=>{
        if(deckMenu.returnValue!=="play")return;
        const selected = options.querySelector("input:checked");
        if(!selected)return;
        R.set=selected.value;
        start();
    };
    deckMenu.showModal();
}
function bn(t,e,n){t.innerHTML=kn.map(r=>`<button class="av ${r.id===e?"on":""}" data-a="${r.id}" title="${r.n}"><span>${r.e}</span>${lt("avatarer/"+r.id)}</button>`).join(""),t.querySelectorAll("button").forEach(r=>r.onclick=()=>{t.querySelectorAll("button").forEach(s=>s.classList.toggle("on",s===r)),n(r.dataset.a)})}var q=E.get("localPlayers",[{name:"",avatar:"viking"},{name:"",avatar:"romer"},{name:"",avatar:"farao"},{name:"",avatar:"ridder"},{name:"",avatar:"opdager"},{name:"",avatar:"astronaut"}]),Q=E.get("localCount",2);function playerSummary(){const t=Q===1?"Solo på samme skærm":Q+" spillere på samme skærm";u("#home-count").textContent=t;const sc=u("#settings-count");if(sc)sc.textContent=t}
    playerSummary();
    u("#home-play").onclick=()=>u("#local-start").click();
    function qn(){playerSummary();u("#local-count").innerHTML=[1,2,3,4,5,6].map(n=>`<button class="${n===Q?"on":""}" data-n="${n}">${n===1?"1 (solo)":n}</button>`).join(""),u("#local-count").querySelectorAll("button").forEach(n=>n.onclick=()=>{Q=+n.dataset.n,E.set("localCount",Q),qn()});let t=u("#local-players");t.innerHTML=q.slice(0,Q).map((n,r)=>`<div class="prow"><span class="dot" style="color:${w[r]};background:${w[r]}"></span>
    <input data-i="${r}" maxlength="18" placeholder="Spiller ${r+1}" value="${v(n.name)}"><div class="avatar-pick" data-i="${r}"></div></div>`).join(""),t.querySelectorAll("input").forEach(n=>n.oninput=()=>{q[n.dataset.i].name=n.value,E.set("localPlayers",q)}),t.querySelectorAll(".avatar-pick").forEach(n=>bn(n,q[n.dataset.i].avatar,r=>{q[n.dataset.i].avatar=r,E.set("localPlayers",q)}));}u("#local-start").onclick=()=>chooseDeck(()=>{ft();let t=q.slice(0,Q).map((e,n)=>({id:"L"+n,name:e.name.trim()||"Spiller "+(n+1),avatar:e.avatar}));y="local",re=null,k=Fe(R,t),fe=null,K("game"),I()});var y=null,re=null,k=null,fe=null,M=null,T=[],le=null,$e=!1,Jn=null,F=E.get("name",""),ce=E.get("avatar","viking");function de(){M&&(M.close(),M=null),le&&(le.close(),le=null),$e=!1}function jr(){de(),y="host",re=je,k=null,T=[{id:je,name:F||"V\xE6rt",avatar:ce,connected:!0,host:!0}],u("#host-code").textContent="\xB7\xB7\xB7\xB7",u("#host-status").textContent="Forbinder til server\u2026",u("#host-name").value=F,u("#host-name").oninput=e=>{F=e.target.value,E.set("name",F),T[0].name=F.trim()||"V\xE6rt",Z()},bn(u("#host-avatar"),ce,e=>{ce=e,E.set("avatar",e),T[0].avatar=e,Z()});M=new (window.HIST_RELAY?RelayHost:st)({onOpen:e=>{u("#host-code").textContent=e,u("#host-status").textContent="Klar \u2013 venter p\xE5 spillere",Z()},onError:e=>{u("#host-status").textContent="Kunne ikke forbinde til server ("+(e.type||"fejl")+"). Tjek internettet og pr\xF8v igen."},onHello:(e,n,r)=>{let h=cleanHello(e,n,r);if(!h)return;e=h.id,n=h.name,r=h.avatar;if(k){let i=k.players.find(a=>a.id===e);i&&(i.connected=!0,i.name=n,pe(n+" er tilbage")),M.send(e,{t:"state",s:k,spectator:!i}),i&&(ue(),I());return}let s=T.find(i=>i.id===e);if(s)s.name=n,s.avatar=r,s.connected=!0;else{if(T.length>=6){M.kick(e,{t:"full"});return}T.push({id:e,name:n,avatar:r,connected:!0}),A("join")}Z()},onAction:(e,n)=>Lr(e,n),onLeave:e=>{if(k){let n=k.players.find(r=>r.id===e);n&&(n.connected=!1,pe(n.name+" mistede forbindelsen"),ue(),I())}else T=T.filter(n=>n.id!==e),Z()}})}function Z(){u("#host-count").textContent=`(${T.length}/6)`,u("#host-list").innerHTML=T.map((t,e)=>`<div class="lobby-item">${z(t.avatar,w[e])}<span class="nm">${v(t.name)}</span>
    ${t.host?'<span class="tag">V\xE6rt</span>':`<button class="kick" data-k="${t.id}">Fjern</button>`}</div>`).join(""),u("#host-list").querySelectorAll("[data-k]").forEach(t=>t.onclick=()=>{M.kick(t.dataset.k,{t:"kicked"}),T=T.filter(e=>e.id!==t.dataset.k),Z()}),u("#host-start").disabled=!M||!M.code||u("#host-code").textContent.includes("\xB7"),u("#host-start").textContent=T.length<2?"Start alene \u25B6":`Start spillet med ${T.length} spillere \u25B6`,M&&M.broadcast(()=>({t:"lobby",players:T,settings:R,code:M.code}))}u("#host-start").onclick=()=>chooseDeck(()=>{ft(),T[0].name=(F||"").trim()||"V\xE6rt",k=Fe(R,T),fe=null,K("game"),ue(),I()},"online");u("#copy-code").onclick=()=>{navigator.clipboard?.writeText(M?.code||""),pe("Koden er kopieret")};function ue(){M&&M.broadcast(t=>({t:"state",s:k,spectator:!k.players.some(e=>e.id===t)}))}function $r(){de();let t=new URLSearchParams(location.search).get("kode");t&&(u("#join-code").value=t.toUpperCase()),u("#join-name").value=F,u("#join-msg").textContent="",u("#join-msg").className="join-msg",bn(u("#join-avatar"),ce,e=>{ce=e,E.set("avatar",e)})}u("#join-code").oninput=t=>{t.target.value=t.target.value.toUpperCase().replace(/[^A-Z]/g,"")};u("#join-go").onclick=()=>{ft();let t=u("#join-code").value.trim();F=u("#join-name").value.trim(),E.set("name",F);let e=u("#join-msg");if(t.length!==4){e.textContent="Koden skal v\xE6re 4 bogstaver.",e.className="join-msg err";return}if(!F){e.textContent="Skriv dit navn.",e.className="join-msg err",u("#join-name").focus();return}e.textContent="Forbinder\u2026",e.className="join-msg",de(),y="guest",re=je,k=null,le=new (window.HIST_RELAY?RelayGuest:it)(t,{pid:je,name:F,avatar:ce},{onStatus:(n,r)=>{n==="notfound"?!k&&!Jn&&(e.textContent="Fandt ikke et spil med koden "+t+".",e.className="join-msg err"):n==="error"?(e.textContent="Forbindelsesfejl ("+(r?.type||"")+").",e.className="join-msg err"):n==="lost"?(hn("Forbindelsen tabt \u2013 pr\xF8ver igen\u2026",!0),k||(u("#wait-text").textContent="Forbindelsen tabt \u2013 pr\xF8ver igen\u2026")):n==="open"&&hn(null)},onMsg:raw=>{const n=readGuestMessage(raw);if(!n)return;if(n.t==="lobby")Jn=n,Ir(n),document.querySelector("#scr-wait.show")||K("wait");else if(n.t==="state"){$e=!!n.spectator;let r=!k;k=n.s,r&&(fe=null,K("game"),$e&&pe("Spillet er i gang \u2013 du ser med som tilskuer")),I()}else n.t==="full"?(e.textContent="Rummet er fuldt (6 spillere).",e.className="join-msg err",de()):n.t==="kicked"&&(de(),me("home"),pe("V\xE6rten fjernede dig fra spillet"))}})};function Ir(t){u("#wait-text").textContent="Venter p\xE5 at v\xE6rten starter spillet\u2026",u("#wait-list").innerHTML=t.players.map((r,s)=>`<div class="lobby-item">${z(r.avatar,w[s])}<span class="nm">${v(r.name)}${r.id===re?" (dig)":""}</span>${r.host?'<span class="tag">V\xE6rt</span>':""}</div>`).join("");u("#wait-settings").textContent="Kode "+t.code;}u("#wait-leave").onclick=()=>me("home");function hn(t,e){let n=u("#net-pill");if(y==="local"||!y){n.hidden=!0;return}if(n.hidden=!1,t){n.textContent=t,n.classList.toggle("bad",!!e);return}n.classList.remove("bad");let r=y==="host"?M?.code:le?.code,s=k?k.players.filter(i=>i.connected).length:0;n.textContent=`\u25CF Online \xB7 ${r}`+(k?` \xB7 ${s} forbundet`:"")+($e?" \xB7 tilskuer":"")}function B(t){if(y==="local")k=Ne(k,t,null,!0),I();else if(y==="host"){let e=Ne(k,t,re,!0);e!==k&&(k=e,ue(),I())}else y==="guest"&&le.act(t)}function Lr(t,e){if(!k||!guestActionOk(t,e))return;let n=Ne(k,e,t,!1);n!==k&&(k=n,ue(),I())}function O(){return k?y==="local"?!0:$e?!1:k.players[k.cur].id===re:!1}function Qn(){return y==="local"||y==="host"||O()}var H={guess:"",bc:!1},he=-1,Wn=-1,C=null,Zn=0,er=new Set,Yn=null,Xn={};var SWAP_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>';function swapBtnHtml(t,n,h,r){if(!r||n!==t.cur||t.players.length<2||!t.settings.swaps||t.players[n].swaps<1)return"";return'<button type="button" class="pc-swap'+(C&&C.mine===h?" on":"")+'" data-swap="'+h+'" title="Byt dette kort med et af modspillerens kort ('+t.players[n].swaps+' tilbage)" aria-label="Byt dette kort">'+SWAP_SVG+"</button>"}var SWAP_SYM='<div class="pc-swapsym" aria-hidden="true"><i>'+SWAP_SVG+"</i><b>Byt</b></div>";function cardSetName(t){return t.set!=null?t.set:(t.canon?"Historiekanon":t.category==="Maleri"||t.category==="Arkitektur"?"Art":"Classic")}function Ie(t,e={}){let[n,r]=Mr[t.era]||["#333","#777"],s=["pc",e.face==="year"?"pc-year":"pc-front",t.canon?"canon":"",e.cls||""].join(" "),i=`<div class="pc-img" style="--a:${n};--b:${r}${t.billedPosition?";--kort-billedposition:"+v(t.billedPosition):""}"><span class="emo">${Dr[t.id]||"\u{1F4DC}"}</span>${lt("kort/"+t.id,t.category==="Maleri"?"art-original":"")}</div>`,a=t.canon?`<div class="pc-seal" title="Historiekanon">\u{1F4DC}${lt("segl")}</div>`:"",o=`data-zoom="${t.id}" data-face="${e.face||"front"}" ${e.attrs||""} style="${e.style||""}"`;if(e.face==="year"){let l=Be(t.year);if((t.approx||["buddha","pyramiderne","solvognen","harald-blaatand","jesus","tutankhamon"].includes(t.id))&&!l.startsWith("ca."))l="ca. "+l;return`<div class="${s}" ${o}><div class="pc-in">${i}<div class="pc-title"><span>${v(t.title)}</span></div><div class="pc-rule"></div>
      <div class="pc-yr ${l.length>7?"long":""}">${l}</div><div class="pc-era pc-set${t.canon?"":" plain"}">${v(cardSetName(t))}</div></div>${a}${e.extra||""}</div>`}return`<div class="${s}" ${o}><div class="pc-in"><div class="pc-title"><span>${v(t.title)}</span></div>${i}
    <div class="pc-tip"><span>${v(t.tip)}</span></div>
    <div class="pc-canon pc-set${t.canon?"":" plain"}">${v(cardSetName(t))}</div></div>${a}${e.extra||""}</div>`}function Ar(t){return y==="local"?t.cur:t.players.findIndex(e=>e.id===re)}function at(t,e,n){return Xn[e]!==n?(t.innerHTML=n,Xn[e]=n,ne(t),!0):!1}function ne(container){
 for(const card of container.querySelectorAll(".pc")){
   const inner=card.querySelector(".pc-in"),picture=card.querySelector(".pc-img");
   if(!inner||!picture||!inner.clientWidth)continue;
   card.style.setProperty("--type-fit","1");
   const minPicture=inner.clientWidth*.29;
   for(let step=1;step<=12 && (picture.clientHeight<minPicture || inner.scrollHeight>inner.clientHeight+1);step++)
     card.style.setProperty("--type-fit",String(1-step*.025));
 }
}document.fonts&&document.fonts.ready.then(()=>{ne(document),setTimeout(()=>ne(document),300)});function I(){let t=k;TimelineSets.applyLook(t&&t.settings&&t.settings.set);if(!t)return;window.epokeStatistik?.(t,y,$e);advanceWhenReady(t);let e=t.players[t.cur],n=fe;if(n&&n.phase!=="end"&&t.phase!=="end"&&n.cur!==t.cur&&t.turnNo===n.turnNo+1&&t.players.length>1&&window.showTurnBox&&window.showTurnBox(e,O()),fe=t,Yn!==t.v&&(Yn=t.v,er=new Set),n&&n.phase!==t.phase){if(t.phase==="play"&&A("flip"),t.phase==="turn"&&A("turn"),t.phase==="reveal"){let r=t.last;r.exact&&r.ok?(A("exact"),wn(60)):A(r.ok||r.quiz?"ok":"bad")}t.phase==="end"&&(A("win"),wn(160))}if(n&&n.ui.sel!==t.ui.sel&&t.phase==="play"&&t.ui.sel&&A("tick"),(!n||n.turnNo!==t.turnNo||n.cur!==t.cur)&&(H={guess:"",bc:!1},he=-1,C=null),n&&t.lastSwap&&(!n.lastSwap||n.lastSwap.n!==t.lastSwap.n)){let r=t.lastSwap;Zn=Date.now(),A("join"),pe(`\u{1F504} ${t.players[r.by].name} byttede \u201E${x[r.gave].title}\u201C for \u201E${x[r.got].title}\u201C fra ${t.players[r.other].name}`,INDST.byttebeskedMs??4200)}u("#scores").innerHTML=t.players.map((r,s)=>`<div class="chip ${s===t.cur&&t.phase!=="end"?"active":""} ${r.connected?"":"off"} " style="--c:${r.color}">
    ${z(r.avatar,r.color)}<span class="nm">${v(r.name)}${r.id===re&&y!=="local"?" (dig)":""}</span>
    <span class="cnt" title="Kort p\xE5 h\xE5nden">\u{1F0A0}${r.hand.length}</span>${t.players.length>1&&t.settings.swaps?`<span class="cnt" title="Byttekort tilbage">\u{1F504}${r.swaps}</span>`:""}</div>`).join(""),u("#deck-count").textContent=t.draw.length,u("#btn-sound").textContent=ee?"\u{1F50A}":"\u{1F507}",hn(null),Or(t,e),nr(t),Ur(t,e),Hr(t);updateYearButton()}function Or(t,e){let n=Ar(t),r=O()&&t.phase==="play",s=t.lastSwap&&Date.now()-Zn<1500?[t.lastSwap.gave,t.lastSwap.got]:[],i=t.players.map((c,p)=>({q:c,i:p})).filter(c=>c.i!==n);at(u("#opps"),"opps",i.map(({q:c,i:p})=>`<div class="opp ${p===t.cur&&t.phase!=="end"?"turn":""}" style="--c:${c.color}">
      <div class="oh">${z(c.avatar,c.color)}<span class="nm">${v(c.name)}</span><small>\u{1F0A0}${c.hand.length}${t.players.length>1&&t.settings.swaps?" \xB7 \u{1F504}"+c.swaps:""}</small>${p===t.cur&&t.phase!=="end"?"<em>har turen</em>":""}</div>
      <div class="ocards">${c.hand.map(h=>{let g=[C&&C.mine?"click swaptarget":"",p===t.cur&&t.ui.sel===h&&t.phase==="play"?"watchsel":"",s.includes(h)?"flash":""].join(" ");return Ie(x[h],{cls:g,attrs:`data-owner="${p}" data-hid="${h}"`,style:`--c:${c.color}`,extra:C&&C.mine?SWAP_SYM:""})}).join("")||'<div class="empty">Ingen kort</div>'}</div></div>`).join("")),u("#opps").hidden=!i.length;let a=u("#hand-label"),o=u("#myhand");if(n>=0){let c=t.players[n];a.innerHTML=`${z(c.avatar,c.color)}<span>${y==="local"?"H\xE5nden til "+v(c.name):"Din h\xE5nd"}</span><small>${c.hand.length} kort</small>`,a.style.setProperty("--c",c.color),at(o,"hand",c.hand.map(h=>{let g=[r?"click":"",t.ui.sel===h&&!C&&n===t.cur?"sel":"",C&&C.mine===h?"give":"",s.includes(h)?"flash":""].join(" ");return Ie(x[h],{cls:g,attrs:`data-owner="${n}" data-hid="${h}"`,extra:swapBtnHtml(t,n,h,r)})}).join("")||'<div class="empty">Ingen kort tilbage p\xE5 h\xE5nden</div>')&&tr()}else a.innerHTML="<span>Du ser med som tilskuer</span>",at(o,"hand","");let l=`<div class="whos" style="--c:${e.color}">${z(e.avatar,e.color)}<div><div class="t1">${t.phase==="end"?"Spillet er slut":y!=="local"&&O()?"Din tur":"Det er turen til"}</div><div class="t2">${v(e.name)}</div></div></div>`;if(t.phase==="play"){let c=t.ui.sel?x[t.ui.sel]:null;if(C){let p=C.mine?x[C.mine].title:null,h=C.theirs?x[C.theirs].title:null;l+=`<div class="swapbox"><div class="sh">\u{1F504} Du giver \u201E${p?v(p):""}\u201C</div><div class="sl">Tryk p\xE5 et af modspillerens kort for at bytte.</div><div class="sb"><button class="btn" id="swap-cancel">Fortryd</button></div></div>`}else if(r){l+=`<div class="instr">${c?`<b>${v(c.title)}</b> \u2013 tryk p\xE5 pladsen p\xE5 tidslinjen, hvor kortet h\xF8rer til.`:"Træk <b>et kort fra din hånd</b> ind mellem to begivenheder. Du kan også trykke på et kort og derefter på en plads."}</div>`,void 0;let p=t.players[t.cur];void 0}else l+=`<div class="watch">${c?v(e.name)+" har valgt \u201E"+v(c.title)+"\u201C og overvejer pladsen\u2026":v(e.name)+" v\xE6lger et kort\u2026"}</div>`}else t.phase==="turn"?l+=`<div class="watch">${O()?"G\xF8r dig klar\u2026":"Venter p\xE5 "+v(e.name)+"\u2026"}</div>`:(t.phase==="reveal"||t.phase==="discard")&&(l=resultBox(t));if(y==="host"&&!e.connected&&["play","discard"].includes(t.phase))l+=`<button class="btn" id="skip-offline">Spring den frakoblede spiller over</button>`;let d=u("#controls");at(d,"ctl",l)&&Br()}function tr(){let t=u("#myhand"),e=t.querySelectorAll(".pc");e.length&&requestAnimationFrame(()=>{let n=e[0].offsetWidth,r=e.length,s=t.clientWidth-24,i=r>1?Math.min(8,(s-r*n)/(r-1)):8;t.style.setProperty("--ov",Math.max(-n*.62,i)+"px")})}window.addEventListener("resize",()=>{k&&(tr(),clearTimeout(window.__rt),window.__rt=setTimeout(()=>ne(document),200))});function Br(){const offline=u("#skip-offline");if(offline)offline.onclick=()=>B({a:"skip"});let t=u("#guess");t&&(t.value=H.guess,H.bc&&u("#bc").querySelectorAll("button").forEach(i=>i.classList.toggle("on",i.dataset.bc==="1")),t.oninput=()=>{t.value=t.value.replace(/[^\d]/g,"").slice(0,5),H.guess=t.value},u("#bc").querySelectorAll("button").forEach(i=>i.onclick=()=>{H.bc=i.dataset.bc==="1",u("#bc").querySelectorAll("button").forEach(a=>a.classList.toggle("on",a===i))}));let e=u("#btn-next");e&&(e.onclick=()=>B({a:"next"}));let n=u("#swap-start");n&&(n.onclick=()=>{C={mine:null,other:null,theirs:null},I()});let r=u("#swap-cancel");r&&(r.onclick=()=>{C=null,I()});let s=u("#swap-ok");s&&(s.onclick=()=>{let i=C;C=null,B({a:"swap",mine:i.mine,other:i.other,theirs:i.theirs})})}document.addEventListener("click",t=>{if(!k||!document.querySelector("#scr-game.show"))return;let e=t.target.closest(".pc-tipbtn");if(e){t.stopPropagation();let i=e.dataset.tip;er.add(i),A("tick"),O()&&k.ui.sel===i&&!k.ui.tip?B({a:"tip"}):I();return}let sw=t.target.closest(".pc-swap");if(sw){t.stopPropagation();let id=sw.dataset.swap;C=C&&C.mine===id?null:{mine:id,other:null,theirs:null};A("tick");I();return}let n=t.target.closest(".pc.click");if(!n)return;let r=n.dataset.hid,s=+n.dataset.owner;if(C){if(s===k.cur){C.mine=r;A("tick");I();return}if(C.mine){let m=C.mine;C=null;B({a:"swap",mine:m,other:s,theirs:r})}return}s===k.cur&&O()&&k.phase==="play"&&B({a:"select",id:r})});let revealTimeout, scheduledKey;

/* ========================================================================
   TURENS GANG (læsbar kode)
   advanceWhenReady: går automatisk videre, når resultatet har været vist i
     visResultatMs millisekunder (indstillinger.js). Spiller man alene, er det
     visResultatAleneMs; er klikVidereAlene slået til, går en tast eller et
     klik også videre med det samme.
   takeReplacement: trækker et nyt kort (blander kasserede kort, når bunken er tom).
   resultBox: teksten i resultatboksen ("Rigtigt!", "Forkert plads" ...).
   ======================================================================== */
function advanceWhenReady(state) {
  const key=[state.v,state.turnNo,state.phase].join("/");
  if(key===scheduledKey)return;
  scheduledKey=key;
  clearTimeout(revealTimeout);
  if(state.phase==="reveal" && y!=="guest") {
    const alone=isSoloGame(state);
    revealTimeout=setTimeout(()=>{if(k===null || k.v!==state.v || k.turnNo!==state.turnNo || k.phase!=="reveal")return; B({a:"next"});},alone?(INDST.visResultatAleneMs??10000):(INDST.visResultatMs??2800));
    /* alene: en tast eller et klik går videre med det samme.
       Lyttes der først lidt efter, så klikket/tasten der lagde kortet ikke tæller. */
    if(alone && INDST.klikVidereAlene)setTimeout(()=>{if(scheduledKey===key)skipKey=key},250);
  }
}
/* spiller man alene? (Quiz, Overlevelse, Øv fejl: én spiller på denne maskine) */
function isSoloGame(state) {
  return y==="local" && state.players.length===1;
}
/* tast eller klik under resultatet, når man spiller alene: gå videre */
let skipKey=null;
function skipReveal(event) {
  if(skipKey===null || skipKey!==scheduledKey || !k || k.phase!=="reveal")return;
  if(event.type==="keydown" && (event.repeat || ["Shift","Control","Alt","Meta","Tab"].includes(event.key)))return;
  /* knapper, links, felter, åbne dialoger og menuer skal virke som normalt.
     Ved taster: kun tekstfelter, og Enter/mellemrum på en knap (der trykker på knappen) */
  const el=event.target.closest?event.target:document.body;
  if(event.type==="keydown"){
    if(el.closest("input,select,textarea,dialog,.overlay"))return;
    if((event.key==="Enter"||event.key===" ") && el.closest("button,a"))return;
  } else if(el.closest("button,a,input,select,textarea,dialog,.overlay"))return;
  if(document.querySelector("dialog[open],.overlay.show"))return;
  if(!document.querySelector("#scr-game.show"))return;
  skipKey=null;
  clearTimeout(revealTimeout);
  B({a:"next"});
}
window.addEventListener("keydown",skipReveal);
window.addEventListener("pointerdown",skipReveal);
function takeReplacement(state) {
  if(!state.draw.length) {
    state.draw=gr(state.discards.splice(0));
    if(!state.draw.length) {
      // tag det ældst lagte kort, som ikke var et startkort (startkort har by:-1)
      const old=state.timeline.findIndex(entry=>entry.by!==-1);
      if(state.timeline.length)state.draw.push(state.timeline.splice(old>=0?old:0,1)[0].id);
    }
  }
  return state.draw.pop();
}
/* Resultatboksen viser kun overskriften: "Rigtigt!", "Præcist årstal!" eller "Forkert".
   Skal man kassere et kort, står vejledningen og knappen "Behold mine kort" der også. */
function resultBox(state) {
  const last=state.last, discard=state.phase==="discard";
  const head=last.ok?(last.exact?'Præcist årstal!':'Rigtigt!'):'Forkert';
  const help=discard?(state.settings.mode==="infinite"?"Tryk på et kort på hånden for at fjerne det og få et nyt i stedet.":"Vælg et kort fra hånden at kassere, eller behold det."):"";
  return '<div class="verdict '+(last.ok?'ok':'bad')+'">'+head+'</div>'+(help?'<p>'+help+'</p>':'')+(discard && O()?'<button class="link-btn" id="keep-card">Behold mine kort</button>':'');
}
document.addEventListener("click", event=>{
  if(k?.phase!=="discard" || !O())return;
  if(event.target.closest("#keep-card"))B({a:"discard",id:null});
  const card=event.target.closest("#myhand [data-hid]");
  if(card)B({a:"discard",id:card.dataset.hid});
});

/* ========================================================================
   GÆT ÅRSTAL (dialogen)
   ======================================================================== */
function updateYearButton(){
 const btn=u("#year-open");btn.hidden=!(k?.phase==="play"&&O()&&k.settings.bonus&&!C);
 btn.textContent=H.guess?H.guess+" "+(H.bc?"f.Kr.":"e.Kr.")+" · Ret gæt":"Gæt årstal";
 }
 const yearDialog=u("#year-dialog");
 u("#year-open").onclick=()=>{u("#year-input").value=H.guess;u("#year-era").selectedIndex=H.bc?1:0;yearDialog.returnValue="";yearDialog.showModal();u("#year-input").focus();};
 // Minus foran tallet betyder f.Kr.: "-27" bliver til 27 f.Kr.
 u("#year-input").oninput=e=>{const i=e.target;if(i.value.includes("-")){i.value=i.value.replace(/-/g,"");u("#year-era").selectedIndex=1;}};
 yearDialog.onclose=()=>{if(yearDialog.returnValue==="save")H={guess:u("#year-input").value,bc:!!u("#year-era").selectedIndex};else if(yearDialog.returnValue==="clear")H={guess:"",bc:false};updateYearButton();};
 
/* ========================================================================
   TRÆK OG SLIP AF KORT (læsbar kode)
   raiseCard/lowerCard løfter et kort op over bordet, mens musen er over det.
   pointerdown/pointermove/pointerup flytter kortet; dropSlot finder pladsen på tidslinjen.
   ======================================================================== */
let drag=null, lifted=null, suppressClick=false;
function lowerCard() {
  if(!lifted)return;
  const {card,space}=lifted;
  lifted=null;
  if(card.matches(':popover-open'))card.hidePopover();
  card.removeAttribute('popover');card.classList.remove('raised');
  for(const prop of ['--lift-x','--lift-y','--lift-w','--lift-h','translate'])card.style.removeProperty(prop);
  space.remove();
}
function raiseCard(card) {
  if(lifted?.card===card)return lifted;
  lowerCard();
  const space=document.createElement('span'), css=getComputedStyle(card);
  const width=card.offsetWidth,height=card.offsetHeight;
  space.className='card-space';space.setAttribute('aria-hidden','true');
  space.style.cssText='display:block;flex:0 0 '+width+'px;height:'+height+'px;margin:'+css.margin;
  card.before(space);
  card.style.setProperty('--lift-w',width+'px');card.style.setProperty('--lift-h',height+'px');
  card.classList.add('raised');card.setAttribute('popover','manual');card.showPopover();
  const rect=space.getBoundingClientRect();
  const left=Math.max(width*.25,Math.min(innerWidth-width*1.25,rect.left));
  const top=Math.max(height*.25,Math.min(innerHeight-height*1.25,rect.top));
  card.style.setProperty('--lift-x',left+'px');card.style.setProperty('--lift-y',top+'px');
  return lifted={card,space,left,top};
}
document.addEventListener('pointerover',e=>{
  if(drag||e.pointerType==='touch'||e.buttons)return;
  const card=e.target.closest('#scr-game .pc[data-zoom]');
  if(card&&card!==lifted?.card)raiseCard(card);
});
// Et løftet kort kan være skubbet lidt op for at blive på skærmen. Står musen så
// på kortets gamle plads (pladsholderen), skal kortet blive løftet; ellers hopper
// det op og ned i ét væk, når man peger helt nede ved kanten.
function inLifted(el){return !!el&&!!lifted&&(lifted.card.contains(el)||lifted.space.contains(el));}
document.addEventListener('pointerout',e=>{
  if(!drag&&lifted&&inLifted(e.target)&&!inLifted(e.relatedTarget))lowerCard();
});
document.addEventListener('dragstart',e=>{if(e.target.closest('#scr-game .pc'))e.preventDefault();});
function dropSlot(px,py) {
  const zone=u('.tl-zone').getBoundingClientRect();
  if(px<zone.left||px>zone.right||py<zone.top||py>zone.bottom)return null;
  const slots=Array.from(u('#timeline').querySelectorAll('[data-slot]'));
  return slots.reduce((best,slot)=>{
    const b=slot.getBoundingClientRect(), distance=Math.abs(px-b.left-b.width/2);
    return !best||distance<best.distance?{slot,distance}:best;
  },null)?.slot;
}
function moveHeld() {
  if(!drag?.moving)return;
  const d=drag, strip=u('#tl-scroll'), rect=strip.getBoundingClientRect();
  // translate i stedet for left/top: grafikkortet flytter kortet, uden at siden skal regnes om (hurtigere på langsomme enheder)
  const tr=(d.x-d.x0)+'px '+(d.y-d.y0)+'px';if(tr!==d.tr){d.card.style.translate=d.tr=tr;}
  if(d.y>=rect.top && d.y<=rect.bottom && d.x>=rect.left && d.x<=rect.right){
    // holdes kortet ude ved kanten, ruller tidslinjen (fart: tidslinjeRulPx i indstillinger.js).
    // "instant": ellers gør CSS'ens bløde rulning (scroll-behavior: smooth) det meget langsomt.
    const speed=INDST.tidslinjeRulPx??5;
    if(d.x>rect.right-40)strip.scrollBy({left:speed,behavior:"instant"});
    if(d.x<rect.left+40)strip.scrollBy({left:-speed,behavior:"instant"});
  }
  const slot=dropSlot(d.x,d.y);
  if(slot!==d.slot){d.slot?.classList.remove('targeted');slot?.classList.add('targeted');d.slot=slot;}
  d.frame=requestAnimationFrame(moveHeld);
}
function releaseDrag(e,drop) {
  const d=drag;if(!d||(e.pointerId!=null&&e.pointerId!==d.pointer))return;
  const slot=drop&&d.moving&&dropSlot(e.clientX,e.clientY);
  drag=null;cancelAnimationFrame(d.frame);d.slot?.classList.remove('targeted');
  if(d.moving){suppressClick=true;setTimeout(()=>suppressClick=false,100);lowerCard();}
  document.body.classList.remove('dragging');
  if(slot&&O()&&k?.phase==='play'&&d.turn===k.turnNo&&k.players[k.cur].hand.includes(d.id))
    B({a:'place',id:d.id,slot:Number(slot.dataset.slot),guess:H.guess===''?null:Number(H.guess)*(H.bc?-1:1)});
}
document.addEventListener('click',e=>{if(suppressClick){e.stopImmediatePropagation();e.preventDefault();}},true);
document.addEventListener('pointerdown',e=>{
  const card=e.target.closest('#myhand [data-hid]');
  if(!card||e.target.closest('.pc-swap')||e.button!==0||!e.isPrimary||k?.phase!=='play'||!O()||C)return;
  const plate=raiseCard(card);
  drag={card,id:card.dataset.hid,pointer:e.pointerId,x0:e.clientX,y0:e.clientY,left:plate.left,top:plate.top,turn:k.turnNo};
  card.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove',e=>{
  const d=drag;if(!d||e.pointerId!==d.pointer)return;
  d.x=e.clientX;d.y=e.clientY;const dx=d.x-d.x0,dy=d.y-d.y0;
  if(!d.moving&&Math.hypot(dx,dy)<(e.pointerType==='touch'?20:5))return; // finger: lidt slør, så et langt tryk kan vise infoboksen
  // Med en finger er et swipe til siden rulning af hånden (browseren tager over), ikke et træk
  if(!d.moving&&e.pointerType==='touch'&&Math.abs(dx)>Math.abs(dy)&&d.card.closest('.myhand.kan-rulle'))return;
  if(!d.moving){d.moving=true;document.body.classList.add('dragging');moveHeld();}
  e.preventDefault(); // selve flytningen sker i moveHeld, én gang pr. billede
},{passive:false});
document.addEventListener('pointerup',e=>releaseDrag(e,true));
document.addEventListener('pointercancel',e=>releaseDrag(e,false));
document.addEventListener('lostpointercapture',e=>releaseDrag(e,false));
window.addEventListener('blur',e=>{releaseDrag(e,false);lowerCard();});
document.addEventListener('scroll',()=>{if(!drag)lowerCard();},true);

/* ========================================================================
   TIDSLINJEN, "DIN TUR"-OVERLAY OG SLUTSKÆRMEN (minificeret)
   nr(t) tegner tidslinjen, Ur(...) boksen før en tur, Hr(t) slutskærmen.
   ======================================================================== */
function nr(t){let e=u("#timeline"),n=t.phase==="play"&&O()&&!!t.ui.sel&&!C,r=["reveal","discard"].includes(t.phase)?t.last:null,s=-1;r&&!r.ok&&r.slot!==r.correctAt&&(s=r.slot<=r.correctAt?r.slot:r.slot+1);let i=t.players[t.cur],a=t.phase==="play"&&!O()?t.ui.slot:-1,o=t.timeline.length,l=g=>g===0?"F\xF8r alle":g===o?"Efter alle":"L\xE6g her",d="",c=g=>{let b="slot",_="";return n&&(b+=" live"+(he===g?" hot":""),_=`<span>\uFF0B<small>${he===g?"Tryk igen \u2713":l(g)}</small></span>`),g===a&&(b+=" watch-hot"),g===s&&(b+=" wrongpick",_="<span>\u2715</span>"),`<div class="${b}" data-slot="${g}" style="--c:${i.color}"><div class="pl">${_}</div></div>`},p=r&&Wn!==t.turnNo;if(t.timeline.forEach((g,b)=>{d+=c(b);let _=x[g.id],ut=g.by>=0?t.players[g.by]:null,sr=r&&r.id===g.id,ir=ut?`<span class="by" style="background:${ut.color}" title="Lagt af ${v(ut.name)}"></span><span class="mk ${g.exact?"exact":g.ok?"ok":"bad"}">${g.exact?"✓":g.ok?"✓":"✕"}</span>`:"";d+=Ie(_,{face:"year",cls:sr?(p?"flipin ":"")+(r.ok?"okc":"badc"):"",extra:ir})}),d+=c(o),e._h!==d){let g=u("#tl-scroll"),b=g.scrollLeft;if(e.innerHTML=d,e._h=d,g.scrollLeft=b,ne(e),p){Wn=t.turnNo;let _=e.querySelector(".pc.okc,.pc.badc");_&&setTimeout(()=>_.scrollIntoView({behavior:"smooth",inline:"center",block:"nearest"}),60)}}let h=u("#tl-hint");n?h.innerHTML="Tryk p\xE5 <b>\uFF0B</b> der, hvor kortet h\xF8rer til":t.phase==="play"&&O()&&!C?h.innerHTML="Træk et kort til tidslinjen":h.textContent=`${o} kort p\xE5 tidslinjen`}var Cn="mouse",mn=-2;u("#timeline").addEventListener("pointerdown",t=>{Cn=t.pointerType});u("#timeline").addEventListener("click",t=>{let e=t.target.closest(".slot.live");if(!e)return;let n=+e.dataset.slot;if(Cn==="touch"&&he!==n){he=n,A("tick"),u("#timeline")._h="",nr(k),y!=="local"&&B({a:"hover",slot:n});return}Nr(n)});u("#timeline").addEventListener("pointerover",t=>{if(Cn==="touch"||y==="local"||!O()||k.phase!=="play")return;let e=t.target.closest(".slot.live"),n=e?+e.dataset.slot:-1;n!==mn&&(mn=n,B({a:"hover",slot:n}))});function Nr(t){let e=null;if(k.settings.bonus&&H.guess!==""){let n=parseInt(H.guess,10);Number.isFinite(n)&&(e=H.bc?-n:n)}he=-1,mn=-2,B({a:"place",slot:t,guess:e})}u("#tl-scroll").addEventListener("wheel",t=>{Math.abs(t.deltaY)>Math.abs(t.deltaX)&&(t.currentTarget.scrollLeft+=t.deltaY,t.preventDefault())},{passive:!1});var ae=u("#zoom"),gn=null,ct=null,dt=null;function rr(t){return;let e=t.dataset.zoom,n=t.dataset.face,r=x[e];if(!r)return;let s=t.getBoundingClientRect(),i=Math.round(Math.min(300,innerHeight*.62/1.4,innerWidth*.7)),a=i*1.4;ae.innerHTML=Ie(r,{face:n,style:`--w:${i}px`,cls:""}),ne(ae);let o=s.left+s.width/2-i/2,l=s.top+s.height/2>innerHeight/2?s.top-a-12:s.bottom+12;(l<8||l+a>innerHeight-8)&&(l=(innerHeight-a)/2),s.right+i+16<innerWidth&&l===(innerHeight-a)/2&&(o=s.right+14),o=Math.max(8,Math.min(innerWidth-i-8,o)),l=Math.max(8,Math.min(innerHeight-a-8,l)),ae.style.left=o+"px",ae.style.top=l+"px",ae.classList.add("show"),ct=t}function Le(){clearTimeout(gn),clearTimeout(dt),ae.classList.remove("show"),ct=null}document.addEventListener("scroll",Le,!0);function Ur(t,e){let n=u("#ov-turn");if(t.phase!=="turn"){n.classList.remove("show");return}let r=O(),s=y==="local"&&t.players.length===1,i;y==="local"?i=s?`Runde ${t.turnNo} af ${t.total}`:t.turnNo===1?"Den f\xF8rste tur g\xE5r til":"Send sk\xE6rmen videre til":i=r?"Det er din tur":"Det er turen til";let a=`${e.hand.length} kort p\xE5 h\xE5nden`+(t.players.length>1&&t.settings.swaps?` \xB7 ${e.swaps} byttekort`:""),o=r?`<button class="btn gold" id="btn-show">${y==="local"&&!s?"Vis mine kort \u25B6":"Start turen \u25B6"}</button>`:`<div class="watch">${e.connected?"Venter p\xE5 "+v(e.name)+"\u2026":v(e.name)+" har mistet forbindelsen."}</div>`;y==="host"&&!r&&(o+=`<button class="link-btn host-skip" id="btn-skip">Spring ${v(e.name)}s tur over</button>`);let l=u("#turn-box"),d=`${z(e.avatar,e.color)}<div class="t1">${i}</div><div class="t2">${v(e.name)}</div><div class="t3">${a}</div>${o}`;if(l._h!==d){l.innerHTML=d,l._h=d,l.className="turn-box",l.style.setProperty("--c",e.color);let c=u("#btn-show");c&&(c.onclick=()=>B({a:"show"}));let p=u("#btn-skip");p&&(p.onclick=()=>B({a:"skip"}))}n.classList.add("show")}function Hr(t){let e=u("#ov-end");if(t.phase!=="end"){e.classList.remove("show");return}if(e.classList.contains("show")&&e._v===t.v)return;e._v=t.v;let n=En(t),i=n.length===1?"Du har tømt hånden!":v(n[0].name)+" vinder!",a=n.length===1?"Du brugte "+t.turnNo+" ture.":"Først med tom hånd.",o="";y==="local"?o='<button class="btn gold" id="end-again">Spil igen \u21BB</button><button class="btn" id="end-home">Til forsiden</button>':y==="host"?o='<button class="btn gold" id="end-again">Nyt spil med samme hold \u21BB</button><button class="btn" id="end-home">Afslut</button>':o='<div class="watch" style="width:100%">V\xE6rten kan starte et nyt spil\u2026</div><button class="btn" id="end-home">Forlad spillet</button>',u("#end-box").innerHTML=`<div style="font-size:2.4rem">\u{1F3C6}</div><h2>${i}</h2><div class="muted">${a}</div>
    <div class="ranks">${n.map(d=>`<div class="rank">${z(d.avatar,d.color)}<span class="nm">${v(d.name)}</span><b>${d.hand.length} kort tilbage</b></div>`).join("")}</div>
    <div class="end-actions">${o}</div>`;let l=u("#end-again");l&&(l.onclick=()=>{let d=t.players.filter(c=>y==="local"||c.connected).map(c=>({id:c.id,name:c.name,avatar:c.avatar}));k=Fe(t.settings,d),fe=null,y==="host"&&ue(),I()}),u("#end-home").onclick=()=>me("home"),e.classList.add("show")}u("#btn-sound").onclick=()=>{ee=!ee,E.set("sound",ee),u("#btn-sound").textContent=ee?"\u{1F50A}":"\u{1F507}",ee&&A("tick")};const quitDialog=u("#quit-dialog");u("#btn-quit").onclick=()=>{u("#quit-detail").textContent=y==="host"?"Spillet slutter for alle spillere i rummet.":"Du forlader det igangværende spil.";quitDialog.returnValue="stay";quitDialog.showModal()};quitDialog.onclose=()=>{if(quitDialog.returnValue==="leave")me("home");else tilForsiden=false};window.addEventListener("keydown",t=>{t.key==="Escape"&&(document.querySelectorAll("#ov-rules.show").forEach(e=>e.classList.remove("show")),Le(),C&&(C=null,I())),t.key==="Enter"&&k&&(k.phase==="turn"&&O()&&u("#ov-turn").classList.contains("show")?B({a:"show"}):false&&document.activeElement?.tagName!=="INPUT"&&B({a:"next"}))});window.addEventListener("beforeunload",t=>{k&&k.phase!=="end"&&u("#scr-game").classList.contains("show")&&(t.preventDefault(),t.returnValue="")});new URLSearchParams(location.search).get("kode")&&me("join");

/* ========================================================================
   TILFØJELSER SKREVET I HÅNDEN (læsbar kode)
   Resten af filen er skrevet direkte (ikke minificeret) og bygger oven på
   koden ovenfor: forlad spillet, lyde, (?)-knappen og Læs mere, kortstørrelser,
   årstal på kortet, Overlevelse, musik og test-adgang.
   ======================================================================== */
function leaveTable(){
  try{clearTimeout(revealTimeout);scheduledKey=null;}catch(e){}
  try{if(drag){cancelAnimationFrame(drag.frame);drag=null;}document.body.classList.remove("dragging");lowerCard();}catch(e){}
  document.querySelectorAll(".overlay.show").forEach(o=>o.classList.remove("show"));
  document.querySelectorAll("dialog[open]").forEach(d=>{d.returnValue="";d.close();});
  C=null;try{hidePeek()}catch(e){}
  const toastEl=document.getElementById("toast");toastEl&&toastEl.classList.remove("show");
}
// Hjem-knappen (forside=true) går helt til forsiden; Esc og tilbage-swipe går ét trin op (fx til quizsiden)
let tilForsiden=false;
function askLeave(forside){
  tilForsiden=forside===true;
  if(!k||k.phase==="end"){me("home");return}
  if(quitDialog.open)return;
  const quizside=!tilForsiden&&k.settings&&k.settings.fromQuiz;
  u("#quit-detail").textContent=(y==="host"?"Spillet slutter for alle spillere i rummet. ":y==="guest"?"Du forlader det online spil. ":"Spillet bliver ikke gemt. ")+(quizside?"Du kommer tilbage til quizsiden.":"Du kommer tilbage til forsiden.");
  const igen=u("#quit-again");if(igen)igen.hidden=y==="guest"; // kun værten kan starte forfra online; knappen mangler i en gammel, cachet index.html
  quitDialog.returnValue="stay";quitDialog.showModal();
}
/* "Spil igen" i dialogen: samme spil forfra (samme kortsæt, tilstand og spillere) */
function spilIgen(){
  const s=k.settings;leaveTable();
  if(s.mode==="quiz"){
    // Øv fejl: de samme kort igen (dem på hånden, i bunken og dem, der allerede er lagt)
    const kort=s.practice?[...k.players[0].hand,...k.draw,...Object.keys(k.quiz.results)]:null;
    startQuiz(s.set,kort?{only:kort}:undefined);return;
  }
  if(s.mode==="infinite"){s.fromQuiz?startSurvival(s.set):startInfinite();return}
  const spillere=k.players.filter(p=>y==="local"||p.connected).map(p=>({id:p.id,name:p.name,avatar:p.avatar}));
  k=Fe(s,spillere);fe=null;if(y==="host")ue();I();
}
{const lukBase=quitDialog.onclose;quitDialog.onclose=()=>{if(quitDialog.returnValue==="again"){tilForsiden=false;spilIgen();return}lukBase()}}
u("#btn-quit").onclick=()=>askLeave(true);
{const br=document.querySelector(".topbar .brand");if(br){br.onclick=()=>askLeave(true);br.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();askLeave(true)}}}}
/* Browserens/telefonens tilbage-knap (også swipe fra kanten) virker som Esc.
   Historikken følger menustien: ét trin pr. skærm (fx forside → Quiz → sæt → spil),
   lagt, når man trykker sig ind. Så går flere hurtige tilbage-swipes ét niveau op ad
   gangen, og først et swipe på forsiden forlader siden. Selve Esc-reglerne står i
   js/escape-tilbage.js. */
let popGuard=false,venter=null,maal=null;
const stak=["home"];// stak[i] = skærmen på historiktrin nr. i
try{history.replaceState({tl:"home",i:0},"")}catch(e){}
const trinNu=()=>history.state&&history.state.i>0?history.state.i:0;
// Gør historikken enig med skærmen t: gå tilbage, hvis t ligger længere nede i stien, ellers læg et trin til
function placer(t){
  const i=trinNu();
  if(stak[i]===t)return;
  const j=i>0?stak.lastIndexOf(t,i-1):-1;
  if(j>=0){popGuard=true;history.go(j-i);return}
  stak.length=i+1;stak.push(t);
  history.pushState({tl:t,i:i+1},"");
}
const showScreen=K;
K=function(t){
  showScreen(t);if(t==="game")setTimeout(()=>{try{fitBoard()}catch(e){}},60);
  // Kun den sidste skærm i samme omgang tæller (forlader man en quiz, vises forsiden og straks quizsiden).
  // Er vi midt i et history.go(), venter skiftet, til browseren er færdig.
  const foer=maal;maal=t;
  if(foer===null)queueMicrotask(()=>{const m=maal;maal=null;try{if(popGuard)venter=m;else placer(m)}catch(e){}});
};
window.addEventListener("popstate",()=>{
  if(popGuard){
    popGuard=false;const v=venter;venter=null;
    try{if(v)placer(v)}catch(e){}
    return;
  }
  const skaerm=document.querySelector(".screen.show");
  const dialog=[...document.querySelectorAll("dialog[open]")].pop();
  if(dialog)dialog.close();
  // Sendes fra document (som et rigtigt tastetryk), så lytterne kører i den rigtige rækkefølge
  else document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
  // Blev vi på samme skærm (en dialog blev lukket, eller spillet spørger "Forlad spillet?"), lægges trinnet tilbage
  if(skaerm&&skaerm.id!=="scr-home"&&document.querySelector(".screen.show")===skaerm)try{placer(skaerm.id.slice(4))}catch(e){}
});

/* ---- Lydfiler: lyde/<navn>.mp3 bruges, hvis den findes; ellers de indbyggede toner ---- */
var SFX={};
["flip","tick","turn","join","ok","bad","exact","win"].forEach(n=>{try{const a=new Audio();a.preload="auto";a.oncanplaythrough=()=>{SFX[n]=a};a.onerror=()=>{};a.src=te["lyde/"+n]||("lyde/"+n+".mp3")}catch(e){}});
function playFile(n){const a=SFX&&SFX[n];if(!a)return false;try{const c=a.cloneNode();c.volume=INDST.lydeffektStyrke??.8;c.play().catch(()=>{})}catch(e){return false}return true}
/* ---- Baggrund: images/bordplade.jpg bruges, hvis den findes ---- */
(()=>{const i=new Image;i.onload=()=>document.body.classList.add("has-bordplade");i.src=te.bordplade||"images/bordplade.jpg"})();
/* ---- Læs mere (?) og Wikipedia ---- */
var WIKI=TimelineSets.wikiTitles();
function wikiUrl(id){if(x[id]&&x[id].wiki)return x[id].wiki;return "https://da.wikipedia.org/w/index.php?search="+encodeURIComponent(WIKI[id]||x[id].title.replace(/\u00AD/g,""))+"&go=G%C3%A5"}
function isRevealed(id){if(!k||k.phase==="end")return true;return !!(k.timeline&&k.timeline.some(e=>e.id===id))}
document.body.insertAdjacentHTML("beforeend",'<div id="card-peek" popover="manual" role="dialog" aria-live="polite"><div class="cp-title"></div><div class="cp-tip"></div><div class="cp-desc"></div><button type="button" class="cp-more"><span class="q">?</span> Læs mere</button></div><dialog id="info-dialog" aria-labelledby="info-title"><div class="info-wrap"><div class="info-card"></div><div class="info-text"><h2 id="info-title"></h2><div class="info-meta"></div><p class="info-desc"></p><p class="info-tip"></p><p class="info-wiki"></p></div></div><form method="dialog" class="info-actions"><button class="btn gold">Luk</button></form></dialog>');
const peek=u("#card-peek"),infoDlg=u("#info-dialog");let peekId=null;
function hidePeek(){peekId=null;try{peek.matches(":popover-open")&&peek.hidePopover()}catch(e){}}
function showPeek(id){
  const c=x[id];if(!c)return;peekId=id;
  peek.querySelector(".cp-title").textContent=c.title;
  peek.querySelector(".cp-tip").textContent=c.tip||"";peek.querySelector(".cp-desc").textContent=c.desc;
  try{peek.matches(":popover-open")&&peek.hidePopover();peek.showPopover()}catch(e){return}
  requestAnimationFrame(()=>{
    const el=document.querySelector('#scr-game .pc[data-zoom="'+id+'"]');if(!el){hidePeek();return}
    const r=el.getBoundingClientRect(),w=peek.offsetWidth,h=peek.offsetHeight;
    let top=r.top-h-10;if(top<8)top=r.bottom+10;if(top+h>innerHeight-8)top=Math.max(8,innerHeight-h-8);
    const left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2));
    peek.style.left=left+"px";peek.style.top=top+"px";
  });
}
function openInfo(id){
  const c=x[id];if(!c)return;const rev=isRevealed(id);hidePeek();
  const box=infoDlg.querySelector(".info-card");box.innerHTML=Ie(c,{face:rev?"year":"front",style:"--w:190px"});
  box.querySelectorAll(".pc-q").forEach(b=>b.remove());
  infoDlg.querySelector("h2").textContent=c.title;
  const billede=u('#wiki-credits a[data-billedkilde="'+CSS.escape(id)+'"]');
  const tip=c.tip||"",ki=tip.indexOf("Kilder:");
  const note=infoDlg.querySelector(".info-tip");
  infoDlg.querySelector(".info-desc").textContent=billede?c.desc:"";
  note.textContent=billede?(ki<0?"":tip.slice(0,ki).trim()):(rev&&c.more)?c.more:(ki<0?tip:tip.slice(ki));
  note.hidden=!!billede&&!note.textContent;
  const wl=infoDlg.querySelector(".info-wiki");
  const kildeLink=(url,titel)=>'<a href="'+v(url)+'" target="_blank" rel="noopener">'+v(titel)+' ↗</a>';
  const src=Array.isArray(c.sources)?c.sources.filter(s=>s&&/^https?:\/\//.test(s.url)):[];
  const links=(billede?src:src.slice(0,2)).map(s=>kildeLink(s.url,s.title||s.url)).join(" · ");
  if(billede){
    wl.innerHTML='<strong>Kilder:</strong><br>Billede: '+kildeLink(billede.href,"Wikimedia Commons")+'<br>Information: '+links;
  }else{
    wl.innerHTML=links?"Læs mere: "+links:kildeLink(wikiUrl(id),"Læs mere på Wikipedia");
  }
  if(window.epokeFeedbackKort)window.epokeFeedbackKort(box,c); // "Ændringsforslag" under kortet (js/feedback.js)
  if(window.epokeVideo)window.epokeVideo(infoDlg,c,rev); // video øverst i boksen; titlen først, når kortet er lagt (js/video.js)
  if(!infoDlg.open)infoDlg.showModal();
  requestAnimationFrame(()=>ne(box));
}
function kortKildeTekst(kort){
  return window.epokeKortVideo?.(kort)?"Se kilder og video":"Se kilder";
}
function addInfoButtons(){
  document.querySelectorAll("#scr-game .pc[data-zoom]").forEach(pc=>{
    if(pc.querySelector(":scope > .pc-q"))return;
    const id=pc.dataset.zoom,kort=x[id];
    const b=document.createElement("button");
    b.type="button";
    b.className="pc-q";
    b.dataset.q=id;
    b.title=kortKildeTekst(kort);
    b.setAttribute("aria-label",b.title+" om "+(kort?.title||"kortet"));
    b.setAttribute("aria-haspopup","dialog");
    b.textContent="i";
    pc.appendChild(b);
  });
}
new MutationObserver(addInfoButtons).observe(u("#scr-game"),{childList:true,subtree:true});addInfoButtons();
window.addEventListener("pointerdown",e=>{if(e.target.closest&&e.target.closest(".pc-q,#card-peek"))e.stopPropagation()},true);
window.addEventListener("click",e=>{const q=e.target.closest&&e.target.closest(".pc-q");if(q){e.stopPropagation();e.preventDefault();openInfo(q.dataset.q)}},true);
document.addEventListener("click",e=>{
  if(e.target.closest("#card-peek")){if(e.target.closest(".cp-more")&&peekId)openInfo(peekId);return}
  if(e.target.closest("#info-dialog"))return;
  const pc=e.target.closest(".pc[data-zoom]");
  if(!pc||!(u("#scr-game").contains(pc)||!pc.isConnected)){hidePeek();return}
  if(k&&(k.phase==="discard"||C))return;
  const id=pc.dataset.zoom;
  hidePeek();
});
window.addEventListener("keydown",e=>{if(e.key==="Escape")hidePeek()});
window.addEventListener("resize",hidePeek);
document.addEventListener("scroll",e=>{if(peekId&&!(e.target.closest&&e.target.closest("#card-peek")))hidePeek()},true);

/* ---- Gør kortene så store som muligt, uden at tidslinjen bliver skåret over ---- */
function fitBoard(){
  const scr=u("#scr-game");if(!scr||!scr.classList.contains("show"))return;
  try{if(!drag)lowerCard()}catch(e){}
  const st=document.documentElement.style;["--tw","--hw","--ow"].forEach(v=>st.removeProperty(v));
  const sc=u("#tl-scroll"),tc=()=>u("#timeline .pc"),hc=()=>u("#myhand .pc"),oc=()=>u("#opps .pc");
  if(!sc||!tc())return;
  let tw=tc().offsetWidth,hw=hc()?hc().offsetWidth:tw,ow=oc()?oc().offsetWidth:0;
  const set=()=>{st.setProperty("--tw",tw+"px");st.setProperty("--hw",hw+"px");if(ow)st.setProperty("--ow",ow+"px")};
  /* modspillernes kort skal kunne stå på én række uden at rulle og uden at
     ramme knapperne øverst til højre (på store skærme ligger de oven på rækken) */
  const opps=u("#opps"),bar=u("#scr-game .topbar");
  const crowded=()=>{
    if(opps.scrollWidth>opps.clientWidth+1)return true;
    if(!bar||getComputedStyle(bar).position!=="absolute")return false;
    const cards=opps.querySelectorAll(".pc");if(!cards.length)return false;
    const last=cards[cards.length-1].getBoundingClientRect(),b=bar.getBoundingClientRect();
    return last.top<b.bottom&&last.right>b.left-8;
  };
  for(let i=0;ow&&opps&&i<30&&ow>44&&crowded();i++){ow=Math.max(44,ow*.95);set()}
  /* bliver tidslinjens kort skåret over, krympes alle kort i samme forhold
     (håndkortene dog aldrig under --hw-min; sættes i css/spil.css, standard 80px) */
  const hwMin=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hw-min"))||80;
  for(let i=0;i<30;i++){
    const clip=tc().getBoundingClientRect().bottom-(sc.getBoundingClientRect().bottom-parseFloat(getComputedStyle(sc).paddingBottom)+1);
    if(clip<=0)break;
    tw=Math.max(70,tw*.96);hw=Math.max(hwMin,hw*.96);if(ow)ow=Math.max(44,ow*.96);
    set();
  }
  /* op til 3 kort på hånden skal kunne ses helt uden at rulle (fx på en telefon på højkant) */
  const hand=u("#myhand"),hk=hand?hand.querySelectorAll(".pc"):[];
  if(hk.length){
    const n=Math.min(3,hk.length),hs=getComputedStyle(hand);
    const mellem=hk.length>1?parseFloat(getComputedStyle(hk[1]).marginLeft)||0:0;
    const plads=(hand.clientWidth-parseFloat(hs.paddingLeft)-parseFloat(hs.paddingRight)-(n-1)*mellem)/n;
    if(hw>plads){hw=Math.max(60,Math.floor(plads));set()}
  }
  const zone=u(".tl-zone"),head=u(".tl-head");
  const free=()=>zone.clientHeight-(head?head.offsetHeight:0)-sc.offsetHeight;
  while(free()<0&&tw>70){tw*=.97;st.setProperty("--tw",tw+"px")}
  ne(document);
  haandRulning();
}
/* Hånden kan rulles (swipe til siden), kun når der er flere kort, end der er plads til; se css/spil.css */
function haandRulning(){const h=u("#myhand");if(h)h.classList.toggle("kan-rulle",h.scrollWidth>h.clientWidth+1)}
new MutationObserver(haandRulning).observe(u("#myhand"),{childList:true});
window.addEventListener("resize",haandRulning);
let fitT;function refit(){clearTimeout(fitT);fitT=setTimeout(fitBoard,120)}
window.addEventListener("resize",refit);
document.fonts&&document.fonts.ready.then(refit);

/* ---- Årstal direkte på kortet + rødt kryds, når man må smide et kort væk ---- */
function canGuess(){return !!(k&&k.phase==="play"&&O()&&k.settings.bonus&&!C)}
function syncCards(){
  const can=canGuess(),disc=!!(k&&k.phase==="discard"&&O());
  document.body.classList.toggle("discarding",disc);
  if(k&&(k.phase==="reveal"||k.phase==="discard")){const tt=document.getElementById("toast");tt&&tt.classList.remove("show")}
  document.querySelectorAll("#myhand .pc[data-hid]").forEach(pc=>{
    const id=pc.dataset.hid;let g=pc.querySelector(":scope > .pc-in > .pc-guess");
    if(can&&!g){
      g=document.createElement("div");g.className="pc-guess";
      const mine=H.id===id&&H.guess!=="";
      g.innerHTML='<input type="text" inputmode="numeric" enterkeyhint="go" maxlength="6" placeholder="Årstal" autocomplete="off" aria-label="Gæt årstallet for '+v((x[id]||{}).title||"")+'"><button type="button" class="bc">'+(mine&&H.bc?"f.Kr.":"e.Kr.")+'</button><button type="button" class="ok" title="Læg kortet efter årstallet (Enter)" aria-label="Læg kortet efter årstallet">✓</button>';
      if(mine){g.querySelector("input").value=(H.bc?"-":"")+H.guess;g.classList.add("saved")}
      const inn=pc.querySelector(":scope > .pc-in");(inn||pc).appendChild(g);
    }else if(!can&&g)g.remove();
    let xm=pc.querySelector(":scope > .pc-x");
    if(disc&&!xm){xm=document.createElement("span");xm.className="pc-x";xm.setAttribute("aria-hidden","true");xm.textContent="✕";pc.appendChild(xm)}
    else if(!disc&&xm)xm.remove();
  });
}
function saveGuess(g){
  /* Enter = årstallet er dit svar, og turen bruges med det samme */
  const pc=g.closest(".pc[data-hid]");if(!pc||!canGuess())return;const id=pc.dataset.hid,val=g.querySelector("input").value.replace(/\D/g,"").slice(0,5),bc=g.querySelector(".bc").textContent==="f.Kr.";
  if(!val||!k.players[k.cur].hand.includes(id))return;
  H={guess:"",bc:false};
  B({a:"place",id,slot:vr(k.timeline,x[id].year),guess:Number(val)*(bc?-1:1),byYear:true});
}
window.addEventListener("pointerdown",e=>{if(e.target.closest&&e.target.closest(".pc-guess"))e.stopPropagation()},true);
window.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest(".pc-guess");if(!g)return;e.stopPropagation();
  /* ✓-knappen gør det samme som Enter (telefonens talttastatur har ingen Enter) */
  if(e.target.closest(".ok")){saveGuess(g);return}
  const b=e.target.closest(".bc");if(b){b.textContent=b.textContent==="e.Kr."?"f.Kr.":"e.Kr.";const i=g.querySelector("input");i.value=(b.textContent==="f.Kr."?"-":"")+i.value.replace(/\D/g,""); /* knappen sætter/fjerner minus i feltet (telefoner uden minustast) */if(g.classList.contains("saved"))saveGuess(g)}},true);
document.addEventListener("keydown",e=>{const g=e.target.closest&&e.target.closest(".pc-guess");if(!g)return;e.stopPropagation();
  if(e.key==="Enter"){e.preventDefault();saveGuess(g);e.target.blur()}},true);
document.addEventListener("input",e=>{const g=e.target.closest&&e.target.closest(".pc-guess");if(!g)return;const t=e.target,bc=t.value.includes("-"); /* minus foran tallet = f.Kr. og bliver stående i feltet */g.querySelector(".bc").textContent=bc?"f.Kr.":"e.Kr.";const c=(bc?"-":"")+t.value.replace(/\D/g,"").slice(0,5);if(c!==t.value)t.value=c;g.classList.remove("saved")});
/* gættet hører kun til det kort, det blev skrevet på */
const actBase=B;B=function(t){if(t&&t.a==="place"){const cid=t.id||(k&&k.ui.sel);if(H.id&&cid!==H.id)t={...t,guess:null};else if(H.id&&cid===H.id&&H.guess!=="")t={...t,guess:Number(H.guess)*(H.bc?-1:1)}}return actBase(t)};
const renderBase=I;I=function(){renderBase();try{syncCards()}catch(e){}};
new MutationObserver(()=>{try{syncCards()}catch(e){}}).observe(u("#myhand"),{childList:true});

/* Krymp forsiden, hvis den stadig er højere end skærmen */
function fitHero(){const h=document.querySelector("#scr-home .hero");if(!h)return;h.style.zoom="";const avail=innerHeight-32,hh=h.offsetHeight;if(hh>avail)h.style.zoom=String(Math.max(.6,avail/hh))}
window.addEventListener("resize",fitHero);fitHero();document.fonts&&document.fonts.ready.then(fitHero);

/* ---- Uendelig: læg så mange kort som muligt uden fejl ---- */
const applyBase=Ne;
Ne=function(t,e,n,r){
  if(!t||!t.settings||t.settings.mode!=="infinite")return applyBase(t,e,n,r);
  if(e.a==="swap")return t;
  /* Et kort, man fjerner fra hånden efter et præcist årstal, tæller som korrekt (right),
     men hverken som præcist eller upræcist årstal (se quizLive) */
  if(e.a==="discard"){if(t.phase!=="discard")return t;const s=applyBase(t,e,n,r);if(s!==t&&e.id!=null)s.players[0].right++;if(s!==t&&e.id!=null&&s.draw.length){const got=s.draw.pop();s.players[0].hand.push(got);s.last.traded={gave:e.id,got}}return s}
  if(e.a==="next"&&t.phase==="reveal"&&t.over){const s=structuredClone(t);s.phase="end";return s}
  const s=applyBase(t,e,n,r);
  if(e.a==="place"&&s!==t&&s.last){
    const i=s.players[0];
    if(s.last.ok){if(s.draw.length)i.hand.push(s.draw.pop());if(s.phase==="discard"&&!s.draw.length)s.phase="reveal";if(!i.hand.length)s.cleared=true}
    else s.over=true;
  }
  return s;
};
function soloPlayer(){const p0=q[0]||{name:"",avatar:"viking"};return [{id:"L0",name:(p0.name||"").trim()||"Spiller 1",avatar:p0.avatar}]}
function startInfinite(){
  ft();y="local";re=null;k=Fe({...R,mode:"infinite",hand:quizHand(),swaps:0,bonus:true},soloPlayer());fe=null;K("game");I();
}
/* Overlevelse startet fra en quizside: kortsættet er givet, og rekorden gemmes pr. sæt.
   anchors: sættets ankerkort (ankre i sætfilen) ligger på bordet i stedet for de almindelige startkort */
function startSurvival(setId){
  ft();y="local";re=null;k=Fe({...R,set:setId,mode:"infinite",hand:quizHand(),swaps:0,bonus:true,fromQuiz:true,anchors:TimelineSets.anchors(setId)},soloPlayer());fe=null;K("game");I();
}
if(u("#home-infinite"))u("#home-infinite").onclick=()=>chooseDeck(startInfinite);
function survivalBest(t){const b=t.settings.fromQuiz&&window.EpokeQuiz?window.EpokeQuiz.getScore(t.settings.set).b:null;return b?b.placed:t.settings.fromQuiz?0:E.get("infiniteBest",0)}
/* Knappen "Se tidslinjen" på slutskærmen i Mestring, Øv fejl og Overlevelse (fra Quiz):
   åbner hele tidslinjen for kortsættet (skærmen scr-learn i js/quiz.js) */
function timelineButton(){return window.EpokeQuiz?'<button class="btn" id="end-timeline">Se tidslinjen</button>':''}
function timelineButtonOn(set){const b=u("#end-timeline");if(!b)return;b.onclick=()=>{u("#ov-end").classList.remove("show");me("home");window.EpokeQuiz.openSet(set);window.EpokeQuiz.show("learn")}}
function survivalTotal(t){return window.EpokeQuiz?window.EpokeQuiz.cardCount(t.settings.set):0}
const endBase=Hr;
Hr=function(t){
  if(!t||!t.settings||t.settings.mode!=="infinite")return endBase(t);
  const ov=u("#ov-end");if(t.phase!=="end"){ov.classList.remove("show");return}
  if(ov.classList.contains("show")&&ov._v===t.v)return;ov._v=t.v;
  const n=t.players[0].right,ex=t.players[0].exact,best=survivalBest(t),total=survivalTotal(t);
  let rec;
  if(t.settings.fromQuiz)rec=window.EpokeQuiz.saveB(t.settings.set,{placed:n,total,exact:ex})&&n>0;
  else{rec=n>best;if(rec)E.set("infiniteBest",n)}
  const frac=t.settings.fromQuiz?'<div class="quiz-end-frac"><b>'+n+'</b>/'+total+'</div>':'';
  u("#end-box").innerHTML='<div style="font-size:2.4rem">'+(t.cleared?"🏆":"∞")+'</div><h2>'+(t.cleared?"Du lagde alle kortene!":"Du lagde "+n+" kort i træk")+'</h2>'+frac+'<div class="muted">'+(rec?"Ny rekord!":(t.settings.fromQuiz&&window.EpokeQuiz.lastRank()?"Nr. "+window.EpokeQuiz.lastRank()+" på din top 5 · ":"")+"Rekord: "+Math.max(best,n)+(t.settings.fromQuiz?"/"+total:"")+" kort")+(ex?" · "+ex+" præcise årstal":"")+'</div><div class="end-actions"><button class="btn gold" id="inf-again">Prøv igen ↻</button>'+(t.settings.fromQuiz?timelineButton():'')+'<button class="btn" id="inf-home">'+(t.settings.fromQuiz?"Til quizsiden":"Til forsiden")+'</button></div>';
  u("#inf-again").onclick=()=>{ov.classList.remove("show");t.settings.fromQuiz?startSurvival(t.settings.set):startInfinite()};
  if(t.settings.fromQuiz)timelineButtonOn(t.settings.set);
  u("#inf-home").onclick=()=>me("home");
  if(t.settings.fromQuiz&&window.EpokeQuiz.nameField)window.EpokeQuiz.nameField(u("#end-box"));
  ov.classList.add("show");
  if(rec){try{wn(120);A("win")}catch(e){}}
};
function infiniteInfo(){
  const lab=u("#hand-label");if(!lab)return;let b=lab.querySelector(".inf-streak");
  if(!(k&&k.settings&&k.settings.mode==="infinite")){b&&b.remove();return}
  if(!b){b=document.createElement("span");b.className="inf-streak";lab.appendChild(b)}
  const n=k.players[0].right;
  b.textContent=k.settings.fromQuiz?"∞ "+n+"/"+survivalTotal(k)+" i træk · rekord "+Math.max(survivalBest(k),n):"∞ "+n+" i træk · rekord "+Math.max(survivalBest(k),n);
}
const renderInf=I;I=function(){renderInf();try{infiniteInfo()}catch(e){}};

/* ========================================================================
   QUIZ: SPIL (TILSTAND A) OG ØV FEJL (læsbar kode)
   Hvert kort har 3 forsøg, og årstallet vises ikke efter et forkert forsøg.
   Efter et forkert forsøg må man gerne spille et andet kort i stedet; hvert kort
   husker sine egne forsøg, røde krydser og grønne felt (k.quiz.cards).
   Efter 3. fejl lyser den rigtige plads grønt, og spilleren
   lægger selv kortet der. Kun kort, der er rigtige i første forsøg, tæller
   som rigtige; et præcist årstal tæller kun på sådan et kort.
   Et gæt med Enter i årstalsfeltet lægger kortet der, hvor det gættede år
   hører hjemme på tidslinjen.
   Tilstanden ligger i k.quiz: {cards, card, results, start, end, total, misses}.
   cards[id] = {tries, tried, force}: antal forsøg, prøvede pladser og om det grønne felt vises.
   card = det kort, der sidst blev prøvet (krydserne vises for det, når intet kort er valgt).
   Øv fejl = samme regler med kun de kort, man fejlede (settings.practice),
   og resultatet gemmes ikke som rekord. Skærmene og de gemte scorer: js/quiz.js.
   ======================================================================== */
const QUIZ_TRIES=INDST.quizForsoeg??3;
/* antal kort på hånden i Quiz (Mestring og Overlevelse): valgt under Indstillinger */
function quizHand(){return window.EpokeQuiz?EpokeQuiz.handSize("quiz"):INDST.quizKortPaaHaanden??3}
function startQuiz(setId,opts){
  opts=opts||{};ft();y="local";re=null;
  let s=Fe({...R,set:setId,mode:"quiz",hand:1,swaps:0,bonus:true,fromQuiz:true,practice:!!opts.only,avoidStart:opts.only,anchors:TimelineSets.anchors(setId)},soloPlayer());
  let ids=[...s.players[0].hand,...s.draw];
  if(opts.only){const keep=new Set(opts.only);ids=gr(ids.filter(id=>keep.has(id)));if(!ids.length)return false}
  const total=ids.length;
  s.players[0].hand=ids.splice(-Math.min(quizHand(),ids.length));s.draw=ids;s.settings.hand=s.players[0].hand.length;
  s.quiz={cards:{},card:null,results:{},start:Date.now(),end:null,total,note:null,noteNo:0,misses:0};
  k=s;fe=null;K("game");I();return true;
}
/* Et korts egne forsøg (oprettes første gang kortet prøves) */
function quizCardState(Q,id){if(!Q.cards)Q.cards={};return Q.cards[id]||(Q.cards[id]={tries:0,tried:[],force:false})}
/* En prøvet plads gemmes som kortene på hver side af den: {l: id til venstre, r: id til højre}
   (null = tidslinjens start/slut). Lægges andre kort ind imellem dem bagefter, er alle de nye
   pladser imellem stadig prøvet, for kortet hører jo ikke til nogen af dem. */
function quizGap(tl,slot){return {l:slot>0?tl[slot-1].id:null,r:slot<tl.length?tl[slot].id:null}}
function quizGapTried(tl,slot,g){
  const li=g.l==null?-1:tl.findIndex(o=>o.id===g.l),ri=g.r==null?tl.length:tl.findIndex(o=>o.id===g.r);
  return slot>li&&slot<=ri;
}
/* Det kort, krydser, grønt felt og forsøgsprikker vises for: det valgte kort, ellers det sidst prøvede */
function quizCurrent(t){const h=t.players[0].hand,Q=t.quiz;return t.ui.sel&&h.includes(t.ui.sel)?t.ui.sel:Q.card&&h.includes(Q.card)?Q.card:null}
function quizPlace(t,e){
  if(t.phase!=="play")return t;
  const id=e.id!=null?e.id:t.ui.sel,p=t.players[0];if(!id||!p.hand.includes(id))return t;
  const s=structuredClone(t),Q=s.quiz,P=s.players[0],c=x[id],C=quizCardState(Q,id);
  const guess=Number.isFinite(e.guess)?Math.round(e.guess):null;
  /* Mestring: skriver man et årstal, er det årstallet, der bestemmer pladsen. Kortet er rigtigt,
     hvis årstallet hører til på den rigtige plads på tidslinjen; det behøver ikke være præcist.
     Et helt præcist årstal giver desuden en stjerne. (I Duel og Overlevelse skal årstallet være præcist.)
     Efter sidste forsøg skal kortet bare lægges i det grønne felt. */
  const slot=guess!==null&&(e.byYear||!C.force)?vr(s.timeline,guess):Math.max(0,Math.min(s.timeline.length,e.slot|0));
  const ok=kr(s.timeline,slot,c.year);
  Q.card=id;
  if(C.force&&!ok){Q.note={kind:"force",n:++Q.noteNo};s.ui=Oe();return s}
  if(!ok){
    if(C.tried.some(g=>quizGapTried(s.timeline,slot,g))){Q.note={kind:"same",n:++Q.noteNo};s.ui=Oe();return s}
    C.tries++;Q.misses++;C.tried.push(quizGap(s.timeline,slot));
    if(C.tries>=QUIZ_TRIES)C.force=true;
    Q.note={kind:C.force?"force":"retry",left:QUIZ_TRIES-C.tries,guess,n:++Q.noteNo};
    s.ui=Oe();return s;
  }
  const first=C.tries===0,exact=first&&guess!==null&&guess===c.year,result=first?"first":C.force?"miss":"late";
  delete Q.cards[id];Q.card=null;
  Q.results[id]=result;if(first)P.right++;else P.wrong++;if(exact)P.exact++;
  P.hand.splice(P.hand.indexOf(id),1);
  const g=vr(s.timeline,c.year);s.timeline.splice(g,0,{id,by:0,ok:first,exact});
  s.last={id,player:0,slot:g,ok:first,correctAt:g,guess:first?guess:null,exact,quiz:result};
  Q.note=null;s.phase="reveal";s.ui=Oe();return s;
}
function quizNext(t){
  if(t.phase!=="reveal")return t;
  const s=structuredClone(t),Q=s.quiz,P=s.players[0];
  Q.note=null;   /* de andre korts forsøg (Q.cards) gemmes, til kortene er lagt */
  if(P.hand.length<(s.settings.hand||1)&&s.draw.length)P.hand.push(s.draw.pop());
  if(!P.hand.length){s.phase="end";Q.end=Date.now();return s}
  s.turnNo++;s.phase="play";s.last=null;s.ui=Oe();return s;
}
const quizRulesBase=Ne;
Ne=function(t,e,n,r){
  if(!t||!t.settings||t.settings.mode!=="quiz")return quizRulesBase(t,e,n,r);
  if(e.a==="place")return quizPlace(t,e);
  if(e.a==="next")return quizNext(t);
  if(["swap","discard","skip"].includes(e.a))return t;
  return quizRulesBase(t,e,n,r);
};
/* resultatboksen efter et kort i quizzen */
const resultBase=resultBox;
resultBox=function(state){
  if(state.settings.mode!=="quiz"||!state.last)return resultBase(state);
  const last=state.last,c=x[last.id];
  const head=last.quiz==="first"?(last.exact?"Præcist årstal!":"Rigtigt!"):last.quiz==="late"?"Rigtig plads":"Her hører kortet til";
  return '<div class="verdict '+(last.ok?'ok':'bad')+'">'+head+'</div>';   /* kun overskriften */
};
function quizTime(ms){const s=Math.round(ms/1000);return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
let quizNoteSeen=0,quizNoteGame=null;
function quizInfo(){
  const lab=u("#hand-label");if(!lab)return;let b=lab.querySelector(".quiz-hud");
  const on=k&&k.settings&&k.settings.mode==="quiz";
  document.body.classList.toggle("quiz-mode",!!on);
  /* solo-mode: Mestring, Øv fejl og Overlevelse (ingen ✕ på lagte kort; css/spil.css ved .pc .mk) */
  document.body.classList.toggle("solo-mode",!!(k&&k.settings&&(k.settings.mode==="quiz"||k.settings.mode==="infinite")));
  if(!on){b&&b.remove();return}
  const Q=k.quiz,P=k.players[0],done=Object.keys(Q.results).length;
  if(!b){b=document.createElement("span");b.className="quiz-hud";lab.appendChild(b)}
  /* forsøg, krydser og grønt felt for det valgte (ellers sidst prøvede) kort */
  const cur=k.phase==="play"?quizCurrent(k):null,C=cur&&Q.cards&&Q.cards[cur]||{tries:0,tried:[],force:false};
  const tl=u("#timeline"),force=cur&&C.force?vr(k.timeline,x[cur].year):null;
  const dots=k.phase==="play"?'<span class="qh-tries" title="Forsøg">'+Array.from({length:QUIZ_TRIES},(_,i)=>'<i class="'+(i<C.tries?"used":"")+'"></i>').join("")+'</span>':"";
  b.innerHTML=(k.settings.practice?'<span class="qh-practice">Øv fejl</span>':'')+'<span>Kort '+Math.min(done+1,Q.total)+'/'+Q.total+'</span><span>✓ '+P.right+'</span><span>★ '+P.exact+'</span><span class="qh-time">⏱ '+quizTime((Q.end||Date.now())-Q.start)+'</span>'+dots;
  /* prøvede pladser får et rødt kryds; efter sidste forsøg lyser den rigtige plads grønt */
  tl.querySelectorAll(".slot.quiz-tried,.slot.quiz-green").forEach(el=>{el.classList.remove("quiz-tried","quiz-green");const pl=el.querySelector(".pl");if(pl&&pl.dataset.quiz){pl.innerHTML="";delete pl.dataset.quiz}});
  if(k.phase==="play"&&cur){
    for(let i=0;i<=k.timeline.length;i++){if(force===i||!C.tried.some(g=>quizGapTried(k.timeline,i,g)))continue;
      const el=tl.querySelector('.slot[data-slot="'+i+'"]');if(el){el.classList.add("quiz-tried");const pl=el.querySelector(".pl");if(pl&&!pl.innerHTML){pl.innerHTML="<span>✕</span>";pl.dataset.quiz=1}}}
    if(force!=null){const el=tl.querySelector('.slot[data-slot="'+force+'"]');if(el){el.classList.add("quiz-green");const pl=el.querySelector(".pl");if(pl&&!pl.innerHTML){pl.innerHTML="<span>Her</span>";pl.dataset.quiz=1}if(Q.note&&Q.note.n!==quizNoteSeen)setTimeout(()=>el.scrollIntoView({behavior:"smooth",inline:"center",block:"nearest"}),60)}}
  }
  if(quizNoteGame!==k.v){quizNoteGame=k.v;quizNoteSeen=0}
  if(Q.note&&Q.note.n!==quizNoteSeen){
    quizNoteSeen=Q.note.n;
    const n=Q.note;
    if(n.kind==="retry"){A("bad");pe((n.guess!=null?"Forkert årstal. ":"Forkert plads. ")+"Prøv igen – "+n.left+(n.left===1?" forsøg":" forsøg")+" tilbage.")}
    else if(n.kind==="force"){A("bad");pe("Kortet hører til i det grønne felt. Læg det der.",3600)}
    else if(n.kind==="same")pe("Den plads har du allerede prøvet.");
  }
}
const renderQuiz=I;I=function(){renderQuiz();try{quizInfo()}catch(e){console.error(e)}};
/* Live-tal i et spil startet fra Quiz (ikke i Øv fejl). CSS: css/quiz.css.
   Øverst til venstre to mærkede tal: rigtige (farven går fra rød over gul til grøn) og præcise årstal (guld,
   som i Quiz-menuerne). Bjælken "Hånden til ..." skjules (body.quiz-solo), og tiden står nederst til højre.
   Overlevelse: kort lagt ud af alle kortene i quizzen (stiger; fjernede kort tæller med); præcise årstal ud af
   de kort, man selv har lagt (fjernede kort tæller hverken med over eller under brøkstregen).
   Mestring (som Seterra): rigtige i første forsøg ud af alle forsøg indtil nu, så tallet falder
   ved hvert forkert forsøg (Q.misses). Når kortet bagefter lægges rigtigt (eller i det grønne felt),
   tæller det ikke som et ekstra forsøg, så procenten falder ikke igen. Præcise årstal ud af de samme forsøg. Før første svar står der "–". */
function quizLive(){
  let el=u("#quiz-live"),tm=u("#quiz-time");
  const st=k&&k.settings,on=!!(st&&st.fromQuiz&&!st.practice&&(st.mode==="quiz"||st.mode==="infinite"));
  document.body.classList.toggle("quiz-solo",on);
  if(!on){if(el)el.hidden=true;if(tm)tm.hidden=true;return}
  const P=k.players[0];let n=0;
  if(st.mode==="infinite")n=survivalTotal(k);
  if(st.mode==="quiz")n=P.right+(k.quiz.misses||0);
  const pct=(x,m=n)=>m?Math.floor(x/m*100+1e-9):null,right=pct(P.right);
  const lagtSelv=P.right-((k.discards||[]).length),exact=st.mode==="infinite"?pct(P.exact,lagtSelv):pct(P.exact);
  if(!el){el=document.createElement("div");el.id="quiz-live";el.setAttribute("aria-live","polite");u("#scr-game").appendChild(el)}
  el.hidden=false;
  const stat=(cls,icon,val,label,title)=>'<div class="ql-stat '+cls+'" title="'+title+'"><b><span aria-hidden="true">'+icon+'</span> '+(val==null?"–":val+" %")+'</b><small>'+label+'</small></div>';
  el.innerHTML=stat("ql-right","✓",right,st.mode==="quiz"?"rigtige":"kort lagt",st.mode==="quiz"?"Rigtige ud af alle forsøg indtil nu":"Kort lagt uden fejl (og kort fjernet efter et præcist årstal) ud af alle kortene")+
    stat("ql-exact","★",exact,"præcise årstal",st.mode==="quiz"?"Præcise årstal ud af alle forsøg indtil nu":"Præcise årstal ud af de kort, du selv har lagt")+
    /* lille kort ved siden af: kort lagt (øverst) ud af alle kortene i quizzen (nederst) */
    (()=>{const ialt=survivalTotal(k),lagt=Math.max(0,Math.min(ialt,ialt-k.draw.length-P.hand.length));
      return '<div class="ql-count" title="Kort lagt ud af alle kortene i quizzen" aria-label="'+lagt+' af '+ialt+' kort lagt"><b>'+lagt+'</b><i aria-hidden="true"></i><span>'+ialt+'</span></div>'})();
  /* --p styrer farven på "rigtige" (rød 0 %, gul 50 %, grøn 100 %) i css/quiz.css */
  const r=el.querySelector(".ql-right");r.style.setProperty("--p",right||0);r.classList.toggle("high",(right||0)>=50);r.classList.toggle("none",right==null);
  /* tiden nederst til højre (kun Mestring måler tid) */
  if(st.mode==="quiz"){
    /* ligger i rækken over hånden: på pc fast nederst til højre, på mobil i selve rækken (css/quiz.css) */
    if(!tm){tm=document.createElement("div");tm.id="quiz-time";(u(".hand-bar")||u("#scr-game")).appendChild(tm)}
    tm.hidden=false;tm.innerHTML='<span aria-hidden="true">⏱</span> '+quizTime((k.quiz.end||Date.now())-k.quiz.start);tm.title="Tid";
  }else if(tm)tm.hidden=true;
}
const renderLive=I;I=function(){renderLive();try{quizLive()}catch(e){console.error(e)}};
setInterval(()=>{const tm=document.querySelector("#quiz-time");if(tm&&!tm.hidden&&k&&k.quiz&&k.settings.mode==="quiz"&&k.phase!=="end")tm.innerHTML='<span aria-hidden="true">⏱</span> '+quizTime(Date.now()-k.quiz.start)},1000);
setInterval(()=>{if(k&&k.settings&&k.settings.mode==="quiz"&&k.phase!=="end"){const t=document.querySelector(".quiz-hud .qh-time");if(t)t.textContent="⏱ "+quizTime(Date.now()-k.quiz.start)}},1000);
/* slutskærmen efter en quiz */
const endQuizBase=Hr;
Hr=function(t){
  if(!t||!t.settings||t.settings.mode!=="quiz")return endQuizBase(t);
  const ov=u("#ov-end");if(t.phase!=="end"){ov.classList.remove("show");return}
  if(ov.classList.contains("show")&&ov._v===t.v)return;ov._v=t.v;
  const Q=t.quiz,P=t.players[0],total=Q.total,ms=Q.end-Q.start,set=t.settings.set,practice=t.settings.practice;
  const misses=Object.keys(Q.results).filter(id=>Q.results[id]!=="first");
  const EQ=window.EpokeQuiz;let rec=false;
  if(EQ){if(!practice)rec=EQ.saveA(set,{right:P.right,exact:P.exact,total,ms});EQ.setMisses(set,misses,practice)}
  const pct=Math.floor(P.right/total*100+1e-9),best=EQ&&EQ.getScore(set).a,perfect=pct===100&&P.exact===total;
  const bar=EQ?EQ.bar({right:P.right/total,exact:P.exact/total}):"";
  u("#end-box").innerHTML='<div style="font-size:2.4rem">'+(pct===100?"🏆":practice?"✎":"✦")+'</div><h2>'+(practice?"Øvelsen er færdig":pct===100?"100 % – alle rigtige!":"Du fik "+pct+" %")+'</h2>'+
    '<div class="quiz-end'+(perfect?" perfect":"")+'">'+bar+'<p>'+P.right+' af '+total+' rigtige i første forsøg · <span class="stj">★</span> '+P.exact+' præcise årstal · ⏱ '+quizTime(ms)+'</p></div>'+
    '<div class="muted">'+(practice?"Øvelse tæller ikke med i din procent.":rec?"Ny rekord!":(EQ&&EQ.lastRank()?"Nr. "+EQ.lastRank()+" på din top 5 · ":"")+(best?"Rekord: "+Math.floor(best.right/best.total*100+1e-9)+" %":""))+'</div>'+
    '<div class="end-actions">'+(misses.length?'<button class="btn gold" id="quiz-practice">Øv fejl ('+misses.length+')</button>':'')+'<button class="btn'+(misses.length?'':' gold')+'" id="quiz-again">'+(practice?"Spil hele quizzen":"Spil igen ↻")+'</button>'+timelineButton()+'<button class="btn" id="quiz-home">Til quizsiden</button></div>';
  const go=f=>()=>{ov.classList.remove("show");f()};
  const pr=u("#quiz-practice");if(pr)pr.onclick=go(()=>startQuiz(set,{only:misses}));
  u("#quiz-again").onclick=go(()=>startQuiz(set));
  timelineButtonOn(set);
  u("#quiz-home").onclick=()=>me("home");
  if(EQ&&!practice&&EQ.nameField)EQ.nameField(u("#end-box"));
  ov.classList.add("show");
  if(rec||pct===100){try{wn(120);A("win")}catch(e){}}
};
/* Forlader man et spil, der er startet fra en quizside, kommer man tilbage til quizsiden */
const leaveBase=me;
me=function(t){
  const fromQuiz=t==="home"&&!tilForsiden&&k&&k.settings&&k.settings.fromQuiz;
  tilForsiden=false;
  leaveBase(t);
  if(fromQuiz&&window.EpokeQuiz)window.EpokeQuiz.show("quizset");
};
window.EpokeGame={forlad:()=>askLeave(false),startQuiz,startSurvival,card:Ie,info:openInfo,fit:ne,year:Be,screen:K};

/* ========================================================================
   MUSIK
   Forsiden: "Fiddle De Dee" spiller én gang og fader ind (fortsætter i menuerne).
   Under spillet: "The Old Tower Inn" i løkke. Et kortsæt med egen musik (music i
   sætfilen, fx jul) erstatter den under spillet. Når forsidemusikken er færdig,
   spiller The Old Tower Inn også i menuerne. Styrker står i indstillinger.js.
   ======================================================================== */
const MUSIC_HOME="music/fiddle-de-dee.mp3",MUSIC_GAME="music/the-old-tower-inn.mp3";
const homeAudio=new Audio(MUSIC_HOME),gameAudio=new Audio(MUSIC_GAME);homeAudio.loop=false;homeAudio.volume=0;gameAudio.loop=true;gameAudio.volume=0;
let musicBlocked=false,musicFade=null,musicStarted=false,homeDone=false,homeFade=null,fadingOut=false,homeResume=false;
const GAME_VOL=INDST.musikStyrke??.3,FADE_IN_MS=INDST.musikIndfadningMs??4000,FADE_IN_FROM=INDST.musikStartStyrke??.3;
const HOME_VOL=INDST.forsideMusikStyrke??.23,HOME_FADE_IN_MS=INDST.forsideMusikIndfadningMs??8000,HOME_FADE_FROM=INDST.forsideMusikStartStyrke??.4,
  HOME_FADE_OUT_MS=INDST.forsideMusikUdfadningMs??2500,HOME_START=INDST.forsideMusikStartSek??34.2;
function fadeInGame(){clearInterval(musicFade);const t0=Date.now();gameAudio.volume=GAME_VOL*FADE_IN_FROM;
  musicFade=setInterval(()=>{const f=Math.min(1,(Date.now()-t0)/FADE_IN_MS);gameAudio.volume=GAME_VOL*(FADE_IN_FROM+(1-FADE_IN_FROM)*f);if(f>=1)clearInterval(musicFade)},50)}
// Forsidemusikken: start (med indfadning) og udfadning.
function startHome(){homeDone=true;homeAudio.volume=HOME_VOL*HOME_FADE_FROM;
  const go=()=>{try{homeAudio.currentTime=HOME_START}catch(e){}homeAudio.play().then(()=>{clearInterval(homeFade);const t0=Date.now();
    homeFade=setInterval(()=>{const f=Math.min(1,(Date.now()-t0)/HOME_FADE_IN_MS);homeAudio.volume=HOME_VOL*(HOME_FADE_FROM+(1-HOME_FADE_FROM)*f);if(f>=1)clearInterval(homeFade)},50)
  }).catch(()=>{homeDone=false;musicBlocked=true})};
  homeAudio.readyState>=1?go():homeAudio.addEventListener("loadedmetadata",go,{once:true})}
function fadeOutHome(done){clearInterval(homeFade);const from=homeAudio.volume,t0=Date.now();
  homeFade=setInterval(()=>{const f=Math.min(1,(Date.now()-t0)/HOME_FADE_OUT_MS);homeAudio.volume=Math.max(0,from*(1-f));if(f>=1){clearInterval(homeFade);done()}},50)}
function playCur(cur){
  for(const oth of [gameAudio,...TimelineSets.allMusic()])if(oth!==cur&&!oth.paused){oth.pause();if(oth!==gameAudio)oth.currentTime=0}
  if(cur.paused){const first=cur===gameAudio&&!musicStarted;if(cur!==gameAudio)cur.volume=GAME_VOL;else if(!first&&!musicFade)cur.volume=GAME_VOL;
    cur.play().then(()=>{if(first){musicStarted=true;fadeInGame()}}).catch(()=>{musicBlocked=true})}}
function musicTick(){
  // Musikken holder pause, mens en video i (?)-boksen spiller (js/video.js sætter window.epokeVideoSpiller).
  // Spillede forsidemusikken, da videoen startede, husker vi det, så den kan fortsætte bagefter.
  if(window.epokeVideoSpiller&&!homeAudio.paused&&!homeAudio.ended)homeResume=true;
  if(!ee||musicBlocked||window.epokeVideoSpiller){clearInterval(musicFade);clearInterval(homeFade);fadingOut=false;homeAudio.pause();gameAudio.pause();TimelineSets.pauseAllMusic();return}
  const inGame=!!document.querySelector("#scr-game.show"),onHome=!!document.querySelector("#scr-home.show");
  // Efter en video i menuerne: forsidemusikken fortsætter, hvor den slap.
  if(homeResume){homeResume=false;if(!inGame&&!homeAudio.ended){homeAudio.volume=HOME_VOL;homeAudio.play().catch(()=>{musicBlocked=true});return}}
  if(inGame){
    homeDone=false;
    // Forsidemusikken fader ud, før spillets musik starter.
    if(!homeAudio.paused){if(!fadingOut){fadingOut=true;fadeOutHome(()=>{homeAudio.pause();fadingOut=false;musicTick()})}return}
    playCur(TimelineSets.musicFor(k&&k.settings&&k.settings.set)||gameAudio);return}
  // Menuer: forsidemusikken, hvis den spiller eller skal starte; ellers den almindelige musik.
  if(onHome&&!homeDone&&homeAudio.paused){for(const a of [gameAudio,...TimelineSets.allMusic()])if(!a.paused)a.pause();startHome();return}
  if(!homeAudio.paused){for(const a of [gameAudio,...TimelineSets.allMusic()])if(!a.paused)a.pause();return}
  playCur(gameAudio);
}
const unblockMusic=()=>{if(musicBlocked){musicBlocked=false;musicTick()}};
["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,unblockMusic,true));
const homeSoundBtn=document.getElementById("home-sound");
// Lydknappen i menuerne (øverst til højre) viser samme ikon som spillets lydknap.
function syncHomeSound(){if(!homeSoundBtn)return;homeSoundBtn.textContent=ee?"\u{1F50A}":"\u{1F507}";homeSoundBtn.classList.toggle("on",ee);homeSoundBtn.setAttribute("aria-pressed",String(ee));homeSoundBtn.title=ee?"Slå lyden fra":"Slå lyden til"}
if(homeSoundBtn)homeSoundBtn.onclick=()=>{ee=!ee;E.set("sound",ee);u("#btn-sound").textContent=ee?"\u{1F50A}":"\u{1F507}";if(ee){homeDone=false;musicBlocked=false;A("tick")}syncHomeSound();musicTick()};
setInterval(()=>{syncHomeSound();musicTick()},400);syncHomeSound();musicTick();

/* ========================================================================
   TIL TEST
   window.__game giver adgang til spillets tilstand fra browserens konsol (F12).
   ======================================================================== */
window.__game={get state(){return k},get mode(){return y},music:{home:homeAudio,game:gameAudio,get sets(){return TimelineSets.allMusic()},get jul(){return TimelineSets.musicFor("jul")}},act:B,pcard:Ie,fitCards:ne,BY_ID:x};})();
